import { calculateSpeed } from './print-calculations.js'

export function estimatePrint(info, { height, density, infill, speed }) {
  if (info.problem || !info.volume || !info.area || !info.size[2] ||
    ![height, density, infill, speed].every(Number.isFinite) ||
    height < 0.08 || height > 0.32 || density < 0.1 || density > 10 ||
    infill < 0 || infill > 100 || speed < 1 || speed > 500)
    throw Error('Revisa el perfil de impresión.')
  // Estimated shell = surface area times a nominal 0.9 mm skin.
  // Cap it at the actual solid volume for small or very thin parts.
  const total = info.volume * 1000
  const skin = Math.min(total, info.area * 100 * 0.9)
  const material = skin + (total - skin) * (infill / 100)
  const { flow } = calculateSpeed({ width: 0.45, layer: height, maxFlow: 12, target: speed })
  return {
    layers: Math.max(1, Math.ceil((info.size[2] - 1e-6) / height)),
    grams: material * density / 1000,
    meters: material / (Math.PI * 0.875 ** 2 * 1000),
    minutes: Math.max(1, Math.ceil(material / Math.min(flow, 12) / 60)),
  }
}

export function layerMidpoint(height, index, modelHeight) {
  const low = (index - 1) * height
  if (!Number.isInteger(index) || index < 1 || low >= modelHeight || !(height > 0))
    throw Error('Elige una capa dentro del modelo.')
  return (low + Math.min(modelHeight, index * height)) / 2
}

// One reference per face. An interval belongs to the smallest node that
// covers its height range. Each cut visits one leaf and its ancestors only.
export function slicer(binary, origin, height) {
  const source = new DataView(binary)
  const f = p => source.getFloat32(p, true)
  const min = origin ?? [Infinity, Infinity, Infinity]
  if (!origin) {
    let top = -Infinity
    for (let p = 96; p < binary.byteLength; p += 50) {
      for (let k = 0; k < 9; k++) min[k % 3] = Math.min(min[k % 3], f(p + 4 * k))
      top = Math.max(top, f(p + 8), f(p + 20), f(p + 32))
    }
    height = top - min[2]
  }
  const count = source.getUint32(80, true)
  const buckets = 512
  const heads = new Uint32Array(buckets * 2)
  const next = new Uint32Array(count + 1)
  const bin = z => buckets + Math.max(0, Math.min(buckets - 1, Math.floor((z - min[2]) * buckets / height)))
  for (let i = 1, p = 96; i <= count; i++, p += 50) {
    const a = f(p + 8), b = f(p + 20), c = f(p + 32)
    if (a === b && b === c) continue
    const low = bin(Math.min(a, b, c)), high = bin(Math.max(a, b, c))
    const node = low >>> (32 - Math.clz32(low ^ high))
    next[i] = heads[node]
    heads[node] = i
  }
  return z => {
    const plane = min[2] + z
    let edges = new Float32Array(Math.min(4096, count * 4))
    let used = 0
    const section = new Float64Array(4)
    for (let node = bin(plane); node; node >>= 1) for (let index = heads[node]; index; index = next[index]) {
      const p = 96 + (index - 1) * 50
      const a = f(p + 8), b = f(p + 20), c = f(p + 32)
      if (Math.min(a, b, c) > plane || Math.max(a, b, c) <= plane) continue
      let count = 0
      // Half-open edges prevent duplicates where the plane meets a vertex.
      for (let i = 0; i < 3; i++) {
        const u = p + 12 * i, v = i === 2 ? p : u + 12
        const start = f(u + 8), end = f(v + 8)
        if ((start > plane) === (end > plane)) continue
        const t = (plane - start) / (end - start)
        section[count++] = f(u) + t * (f(v) - f(u)) - min[0]
        section[count++] = f(u + 4) + t * (f(v + 4) - f(u + 4)) - min[1]
      }
      if (section[0] === section[2] && section[1] === section[3]) continue
      if (used === edges.length) {
        const grown = new Float32Array(Math.min(count * 4, used * 2))
        grown.set(edges)
        edges = grown
      }
      edges.set(section, used)
      used += 4
    }
    return edges.subarray(0, used)
  }
}
