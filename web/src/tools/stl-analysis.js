import { analyzeSTL } from '../shared/print-rate.js'

export const maxBytes = 160000000
export const maxTriangles = 3000000
const asciiMax = 32000000
const asciiFaces = 600000
const invalid =
  'El STL está incompleto o tiene un formato no válido. Vuelve a exportarlo en binario.'
const tooMany = 'El revisor admite hasta 3 000 000 de triángulos en un STL binario.'

// Normalize ASCII to the exact same float32 records used by our binary checkout check.
// Read one token at a time so a corrupt file cannot create millions of line objects.
function asciiRecords(buffer) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  const word = /\s*(\S+)/y
  const header = /\s*solid\b[^\r\n]*(?:\r\n?|\n)/iy
  const footer = /\s*endsolid\b[^\r\n]*/iy
  const number = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i
  let pos = 0
  function consume(pattern) {
    pattern.lastIndex = pos
    const m = pattern.exec(text)
    if (m) pos = pattern.lastIndex
    return m
  }
  function requireToken(expected) {
    const token = consume(word)?.[1]
    if (!token || (expected && token.toLowerCase() !== expected)) throw Error(invalid)
    return token
  }
  const view = new DataView(new ArrayBuffer(84 + Math.min(asciiFaces * 50, buffer.byteLength)))
  function triple(at) {
    for (let axis = 0; axis < 3; axis++) {
      const token = requireToken()
      if (token.length > 64 || !number.test(token)) throw Error(invalid)
      view.setFloat32(at + axis * 4, Number(token), true)
    }
  }
  let count = 0
  while (consume(header)) {
    while (!consume(footer)) {
      if (count === asciiFaces) throw Error('Los STL ASCII admiten hasta 600 000 triángulos. Exporta en binario.')
      const start = 84 + 50 * count++
      requireToken('facet')
      requireToken('normal')
      triple(start)
      requireToken('outer')
      requireToken('loop')
      for (let k = 1; k <= 3; k++) {
        requireToken('vertex')
        triple(start + 12 * k)
      }
      requireToken('endloop')
      requireToken('endfacet')
    }
  }
  if (!count || consume(word)) throw Error(invalid)
  view.setUint32(80, count, true)
  return view.buffer.slice(0, 84 + 50 * count)
}

export function normalizeSTL(buffer) {
  if (buffer.byteLength > maxBytes) throw Error('Elige un STL binario de hasta 160 MB o un ASCII de hasta 32 MB.')
  // Some binary exports start with the ASCII word "solid"; trust the byte count first.
  if (buffer.byteLength >= 84) {
    const n = new DataView(buffer).getUint32(80, true)
    if (84 + n * 50 === buffer.byteLength) {
      if (n > maxTriangles) throw Error(tooMany)
      if (!n) throw Error(invalid)
      return buffer
    }
  }
  if (buffer.byteLength > asciiMax)
    throw Error('El binario está incompleto o es un STL ASCII de más de 32 MB. Exporta de nuevo en binario.')
  try {
    return asciiRecords(buffer)
  } catch (error) {
    if (error instanceof TypeError) throw Error(invalid, { cause: error })
    throw error
  }
}

export function usableBed(bed, edge = 0) {
  if (!Array.isArray(bed) || bed.length !== 3 || !bed.every((n) => Number.isFinite(n) && n > 0))
    throw Error('Indica las tres medidas útiles de tu impresora en milímetros.')
  if (!Number.isFinite(edge) || edge < 0 || 2 * edge >= Math.min(bed[0], bed[1]))
    throw Error('Reduce el margen. Debe quedar espacio útil en ambos lados de la cama.')
  return [bed[0] - 2 * edge, bed[1] - 2 * edge, bed[2]]
}

export function bedFit(size, bed) {
  usableBed(bed)
  if (!Array.isArray(size) || size.length !== 3 || !size.every(n => Number.isFinite(n) && n >= 0))
    throw Error('Revisa las tres dimensiones del modelo.')
  // Tolerate float32 rounding of exact dimensions. Rotation is only about Z.
  const fits = (x, y) => x <= bed[0] + 0.0001 && y <= bed[1] + 0.0001 && size[2] <= bed[2] + 0.0001
  const current = fits(size[0], size[1])
  return { current, rotated: !current && fits(size[1], size[0]) }
}

// The six axis permutations cover quarter-turn orientations of the bounding box.
// Prefer a level base when several orientations fit without shrinking.
export function bedPlan(size, bed) {
  const fit = bedFit(size, bed)
  const options = [[0, 1, 2], [1, 0, 2], [0, 2, 1], [2, 1, 0], [1, 2, 0], [2, 0, 1]]
  let best
  for (const axes of options) {
    const dimensions = axes.map(axis => size[axis])
    const fits = dimensions.every((length, i) => length <= bed[i] + 0.0001)
    const factor = fits ? 1 : Math.min(...dimensions.map((length, i) => length ? bed[i] / length : Infinity))
    if (!best || factor > best.factor) best = { axes, dimensions, factor }
    if (fits) break
  }
  const scaled = best.factor * 10000
  return { ...fit, ...best, percent: Math.floor(scaled + scaled * Number.EPSILON) / 100 }
}

export function inspectSTL(source) {
  const buffer = normalizeSTL(source)
  const data = new DataView(buffer)
  const n = data.getUint32(80, true)
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  const f = (offset) => data.getFloat32(offset, true)
  // Keep useful dimensions even for an open surface that cannot be quoted.
  for (let offset = 96; offset < data.byteLength; offset += 50) {
    for (let k = 0; k < 9; k++) {
      const v = f(offset + k * 4)
      if (!Number.isFinite(v) || Math.abs(v) > 1e7)
        throw Error(
          'El archivo contiene coordenadas no válidas. Revisa la escala y vuelve a exportar.',
        )
      min[k % 3] = Math.min(min[k % 3], v)
      max[k % 3] = Math.max(max[k % 3], v)
    }
  }
  const info = {
    triangles: n,
    format: buffer === source ? 'Binario' : 'ASCII',
    size: max.map((v, k) => v - min[k]),
  }
  try {
    Object.assign(info, analyzeSTL(buffer, maxTriangles))
  } catch (error) {
    info.problem =
      n < 4 ? 'Se requieren al menos cuatro caras para cerrar un sólido.' : error.message
    return { info }
  }
  // Faces at the minimum Z are on the plate. Other sloping faces are only a
  // heuristic: actual support demand depends on bridges, layer height and material.
  let orientation = 0,
    up = 0,
    down = 0,
    contact = 0
  for (let p = 96; p < data.byteLength; p += 50) {
    const ax = f(p),
      ay = f(p + 4),
      az = f(p + 8)
    const ux = f(p + 12) - ax,
      uy = f(p + 16) - ay,
      uz = f(p + 20) - az
    const vx = f(p + 24) - ax,
      vy = f(p + 28) - ay,
      vz = f(p + 32) - az
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx
    const area = Math.hypot(x, y, z) * 0.5
    orientation += (ax - min[0]) * x + (ay - min[1]) * y + (az - min[2]) * z
    if (Math.max(az, az + uz, az + vz) - min[2] <= 0.001) contact += area
    else if (Math.abs(z) > Math.SQRT2 * area) {
      if (z < 0) down += area
      else up += area
    }
  }
  info.overhang = orientation < 0 ? up : down
  info.contact = contact
  info.inverted = orientation < 0
  return { info, origin: min, binary: buffer === source ? undefined : buffer }
}
