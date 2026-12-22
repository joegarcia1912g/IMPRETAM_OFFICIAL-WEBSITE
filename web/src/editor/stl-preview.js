// Keep the original File untouched. Only models outside the print path
// use this viewer, and only the reduced mesh crosses the worker boundary.
export const stlQuoteFaces = 600000
const maxFaces = 3000000
const maxBytes = 160000000
const incomplete = 'El STL está incompleto. Vuelve a exportarlo en binario.'

export async function previewFaces(file) {
  if (file.size > maxBytes) throw Error('El visor admite STL binarios de hasta 160 MB.')
  if (file.size < 84) throw Error(incomplete)
  const header = await file.slice(0, 84).arrayBuffer()
  const faces = new DataView(header).getUint32(80, true)
  if (84 + 50 * faces !== file.size) {
    if (new Uint8Array(header).includes(0) || !/^\s*solid\b/i.test(new TextDecoder().decode(header)))
      throw Error(incomplete)
    if (file.size > 32000000) throw Error('El STL binario está incompleto o es un STL ASCII de más de 32 MB.')
    return 0
  }
  if (!faces) throw Error(incomplete)
  if (faces > maxFaces) throw Error('El visor admite hasta 3 000 000 de triángulos en STL binario.')
  return faces > stlQuoteFaces ? faces : 0
}

// Two streaming passes. File.slice() bounds the read buffer even on phones.
async function scan(file, faces, visit, progress) {
  const chunk = 40000
  for (let base = 0; base < faces; base += chunk) {
    const count = Math.min(chunk, faces - base)
    const start = 84 + 50 * base
    const view = new DataView(await file.slice(start, start + count * 50).arrayBuffer())
    for (let i = 12; i < view.byteLength; i += 50) if (visit(view, i) === false) return false
    progress((base + count) / faces)
  }
  return true
}

export async function stlPreview(file, faces, lowPower = false, progress = () => {}) {
  if (!Number.isInteger(faces) || faces < 1 || faces > maxFaces || file.size !== 84 + faces * 50)
    throw Error(incomplete)
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  await scan(file, faces, (v, start) => {
    for (let i = 0; i < 9; i++) {
      const n = v.getFloat32(start + 4 * i, true)
      if (!Number.isFinite(n)) throw Error('El STL contiene coordenadas no válidas.')
      const axis = i % 3
      min[axis] = Math.min(min[axis], n)
      max[axis] = Math.max(max[axis], n)
    }
  }, n => progress(Math.round(n * 40)))
  const size = max.map((n, i) => n - min[i])
  const extent = Math.max(...size)
  if (!extent) throw Error('La malla no tiene dimensiones.')

  // Collapse adjacent vertices into cells. Use the first real vertex in each
  // cell, not the cell centre, to retain flat surfaces. Face indices refer to
  // cells until compaction so even highly fragmented files stay bounded.
  let grid = lowPower ? 54 : 144
  const limit = lowPower ? 18000 : 150000
  const step = grid + 1
  const indices = new Uint32Array(3 * limit)
  const samples = new Float32Array(9 * limit)
  const recent = new Uint32Array(262144)
  const xyz = new Float64Array(9)
  const keys = new Uint32Array(3)
  let count = 0, stride = 1, seen = 0, percent = 40
  function collect(v, start) {
    for (let i = 0; i < 3; i++) {
      let key = 0
      for (let j = 0; j < 3; j++) {
        const k = 3 * i + j
        const n = xyz[k] = v.getFloat32(start + 4 * k, true)
        key = key * step + Math.round((n - min[j]) * grid / extent)
      }
      keys[i] = key
    }
    const a = keys[0], b = keys[1], c = keys[2]
    if (a === b || a === c || b === c) return
    // A collision in the small cache only evicts an old entry, never a face.
    const hash = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) & 262143
    const at = recent[hash] - 1
    if (at >= 0 && indices[at] === a && indices[at+1] === b && indices[at+2] === c) return
    // A coarser grid keeps adjacent surfaces joined. Only resort to sampling
    // for very fragmented triangle soups still over budget on a coarse grid.
    if (count === limit) {
      if (grid > (lowPower ? 20 : 48)) return false
      stride *= 2
      for (let i = 0; i < limit / 2; i++) {
        indices.copyWithin(3*i, 6*i, 6*i+3)
        samples.copyWithin(9*i, 18*i, 18*i+9)
      }
      count /= 2
      recent.fill(0)
    }
    if (seen++ % stride) return
    recent[hash] = 3 * count + 1
    indices.set(keys, 3 * count)
    for (let i = 0; i < 9; i++) samples[9*count+i] = xyz[i] - min[i % 3] - size[i % 3] / 2
    count++
  }
  function update(n) {
    const next = 40 + Math.round(n * 60)
    if (next > percent) progress(percent = next)
  }
  while (!(await scan(file, faces, collect, update))) {
    grid = Math.floor(grid * 0.68)
    recent.fill(0)
    count = seen = 0
  }
  if (!count) throw Error('No encontramos caras visibles. Revisa la escala o simplifica una copia del modelo.')
  const cells = new Uint32Array(step ** 3)
  let vertices = 0
  for (let i = 0; i < 3 * count; i++) {
    const cell = indices[i]
    if (!cells[cell]) {
      samples.copyWithin(3 * vertices, 3 * i, 3 * i + 3)
      cells[cell] = ++vertices
    }
    indices[i] = cells[cell] - 1
  }
  return { size, faces, position: samples.slice(0, 3 * vertices), index: indices.slice(0, 3 * count) }
}
