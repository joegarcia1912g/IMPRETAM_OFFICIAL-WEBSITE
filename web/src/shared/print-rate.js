// Shared by the browser and the checkout worker. Read the same binary STL in
// both places. Geometry is in mm, the quote uses cubic and square centimetres.
export function analyzeSTL(buffer, maxTriangles = 600000) {
  const bad = 'Usa un STL binario completo, con al menos cuatro triángulos.'
  const open = 'La malla tiene bordes abiertos, caras repetidas o invertidas. Repárala antes de cotizar.'
  const invalid = 'No se pudo medir el volumen. Revisa la escala y la orientación de las caras.'
  const limit = 'Para cotizar automáticamente, usa una pieza de hasta 1 000 mm por eje.'
  if (ArrayBuffer.isView(buffer))
    buffer = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength)
  else if (buffer instanceof ArrayBuffer) buffer = new DataView(buffer)
  else throw Error(bad)
  if (buffer.byteLength < 84) throw Error(bad)
  const n = buffer.getUint32(80, true)
  // Only the local inspector opts into the larger working set. The quote
  // and checkout keep the same default, including for untrusted requests.
  const limitFaces = maxTriangles === 3000000 ? 3000000 : 600000
  if (n > limitFaces) throw Error('Simplifica el STL a un máximo de ' +
    (limitFaces === 3000000 ? '3 000 000' : '600 000') + ' triángulos.')
  if (n < 4 || buffer.byteLength !== 84 + 50 * n) throw Error(bad)

  const read = (at) => buffer.getFloat32(at, true)
  const x0 = read(96),
    y0 = read(100),
    z0 = read(104)
  let lowX = Infinity,
    lowY = Infinity,
    lowZ = Infinity,
    highX = -Infinity,
    highY = -Infinity,
    highZ = -Infinity
  let area2 = 0,
    volume6 = 0,
    sumX = 0,
    sumY = 0,
    sumZ = 0
  const signed = new Float64Array(n)
  for (let face = 0, p = 96; face < n; face++, p += 50) {
    // Some exporters use zero normals. Derive winding from the vertices.
    if (!Number.isFinite(read(p - 12) + read(p - 8) + read(p - 4)))
      throw Error('El STL contiene normales no válidas.')
    const ax = read(p),
      ay = read(p + 4),
      az = read(p + 8)
    const bx = read(p + 12),
      by = read(p + 16),
      bz = read(p + 20)
    const cx = read(p + 24),
      cy = read(p + 28),
      cz = read(p + 32)
    lowX = Math.min(lowX, ax, bx, cx)
    lowY = Math.min(lowY, ay, by, cy)
    lowZ = Math.min(lowZ, az, bz, cz)
    highX = Math.max(highX, ax, bx, cx)
    highY = Math.max(highY, ay, by, cy)
    highZ = Math.max(highZ, az, bz, cz)
    if (!(Math.max(highX, highY, highZ, -lowX, -lowY, -lowZ) <= 1e7))
      throw Error('El STL contiene coordenadas fuera de rango o no válidas.')
    const ux = bx - ax,
      uy = by - ay,
      uz = bz - az
    const vx = cx - ax,
      vy = cy - ay,
      vz = cz - az
    const nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx
    const faceArea2 = Math.sqrt(nx * nx + ny * ny + nz * nz)
    if (!faceArea2) throw Error('El STL contiene triángulos sin área. Repara la malla antes de cotizar.')
    area2 += faceArea2
    sumX += nx
    sumY += ny
    sumZ += nz
    // A nearby origin limits cancellation for models far from the build plate.
    signed[face] = (ax - x0) * nx + (ay - y0) * ny + (az - z0) * nz
    volume6 += signed[face]
  }
  const size = [highX - lowX, highY - lowY, highZ - lowZ]
  if (Math.max(...size) > 1000.0001) throw Error(limit)
  if (Math.hypot(sumX, sumY, sumZ) > area2 * 1e-5) throw Error(open)
  const volume = Math.abs(volume6) / 6000,
    area = area2 / 200
  if (!(volume > 1e-8 && volume <= size[0] * size[1] * size[2] * 0.00100001 && area > 0))
    throw Error(invalid)

  // Equal and opposite gaps can pass the area test. Pair the actual oriented
  // edges as well. Store only their byte offsets to keep memory bounded.
  const edges = new Int32Array(2 ** Math.ceil(Math.log2(n * 3)))
  const mask = edges.length - 1
  const parent = new Int32Array(n)
  function root(a) {
    while (parent[a] >= 0) {
      if (parent[parent[a]] >= 0) parent[a] = parent[parent[a]]
      a = parent[a]
    }
    return a
  }
  function join(a, b) {
    a = root(a)
    b = root(b)
    if (a === b) return
    if (parent[a] > parent[b]) [a, b] = [b, a]
    parent[a] += parent[b]
    parent[b] = a
  }
  function mix(h) {
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
    h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
    return h ^ (h >>> 16)
  }
  function closed(snap) {
    // Try exact float32 values first. A second pass tolerates rounding seams
    // down to one ten-thousandth of a millimetre in otherwise closed exports.
    const coord = snap
      ? (p) => Math.round(read(p) * 10000)
      : (p) => (read(p) === 0 ? 0 : buffer.getUint32(p, true))
    const hash = (p) =>
      mix(
        Math.imul(coord(p), 73856093) ^
          Math.imul(coord(p + 4), 19349663) ^
          Math.imul(coord(p + 8), 83492791),
      )
    const same = (a, b) =>
      coord(a) === coord(b) && coord(a + 4) === coord(b + 4) && coord(a + 8) === coord(b + 8)
    parent.fill(-1)
    if (snap) edges.fill(0)
    let matches = 0
    function pair(a, b, hashSum, face) {
      let slot = mix(hashSum) & mask
      for (let step = 1; step <= 80; step++) {
        const entry = edges[slot]
        if (!entry) {
          edges[slot] = a
          return true
        }
        const p = Math.abs(entry)
        const q = (p - 96) % 50 === 24 ? p - 24 : p + 12
        if (same(p, b) && same(q, a)) {
          if (entry < 0) return false
          edges[slot] = -p
          matches++
          join(face, Math.floor((p - 96) / 50))
          return true
        }
        if (same(p, a) && same(q, b)) return false
        slot = (slot + step) & mask
      }
      return false
    }
    for (let face = 0, p = 96; face < n; face++, p += 50) {
      const a = hash(p),
        b = hash(p + 12),
        c = hash(p + 24)
      if (
        !pair(p, p + 12, a + b, face) ||
        !pair(p + 12, p + 24, b + c, face) ||
        !pair(p + 24, p, c + a, face)
      )
        return false
    }
    return matches * 2 === n * 3
  }
  if (!closed(false) && !closed(true)) throw Error(open)

  // Fully reversed models are fine. An inverted shell may subtract material
  // only if enclosed by a larger shell, as in an embedded NFC pocket.
  const shells = new Map()
  for (let face = 0, p = 96; face < n; face++, p += 50) {
    const id = root(face)
    let shell = shells.get(id)
    if (!shell) {
      if (shells.size >= 2000) throw Error('Separa el STL en archivos con menos piezas.')
      shell = { volume: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }
      shells.set(id, shell)
    }
    shell.volume += signed[face] * Math.sign(volume6)
    for (let axis = 0, k = p; axis < 3; axis++, k += 4) {
      const a = read(k),
        b = read(k + 12),
        c = read(k + 24)
      shell.min[axis] = Math.min(shell.min[axis], a, b, c)
      shell.max[axis] = Math.max(shell.max[axis], a, b, c)
    }
  }
  const all = [...shells.values()]
  for (const s of all) {
    if (!s.volume) throw Error(invalid)
    if (
      s.volume < 0 &&
      !all.some(
        (outer) =>
          outer.volume > -s.volume &&
          outer.min.every((min, i) => min < s.min[i] && s.max[i] < outer.max[i]),
      )
    )
      throw Error(invalid)
  }
  return { volume, area, size }
}
