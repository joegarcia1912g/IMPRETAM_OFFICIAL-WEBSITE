import { inspectSTL, maxTriangles, normalizeSTL } from './stl-analysis.js'

const uncertain = 'La reparación es ambigua. Revisa la malla en un editor 3D.'
const open = 'Hay bordes abiertos. Solo se completa un triángulo aislado en una superficie plana.'
const next = e => e % 3 === 2 ? e - 2 : e + 1

function mix(x) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return x ^ (x >>> 16)
}

// All points are byte offsets into the immutable normalized STL. Reuse the
// same bounded hash table for vertex IDs, duplicate faces and paired edges.
function table(count) {
  // A closed mesh has 1.5 edges per face. Refuse unrepairable soups that
  // exhaust the bounded table instead of growing it to fit unique vertices.
  const slots = new Uint32Array(2 ** Math.ceil(Math.log2(2 * count)))
  const mask = slots.length - 1
  return {
    clear: () => slots.fill(0),
    queue: slots,
    intern(value, hash, same) {
      let i = mix(hash) & mask
      for (let step = 1; step <= 96; step++) {
        const previous = slots[i]
        if (!previous) return (slots[i] = value)
        if (same(previous)) return previous
        i = (i + step) & mask
      }
      throw Error(uncertain)
    },
  }
}

function normal(read, a, b, c) {
  const x = read(b) - read(a), y = read(b + 4) - read(a + 4), z = read(b + 8) - read(a + 8)
  const i = read(c) - read(a), j = read(c + 4) - read(a + 4), k = read(c + 8) - read(a + 8)
  return [y * k - z * j, z * i - x * k, x * j - y * i]
}

function clean(view, read, points, index, changes) {
  // CAD seams such as sin(2π) differ from zero by a few floating-point bits.
  // Compare at 10⁻⁸ mm and keep a real input point instead of moving to a grid.
  const coord = at => Math.round(read(at) * 1e8)
  function vertex(p) {
    const x = coord(p), y = coord(p + 4), z = coord(p + 8)
    const hash = mix(x) ^ Math.imul(mix(y), 31) ^ Math.imul(mix(z), 127)
    const id = index.intern(p, hash, q => x === coord(q) && y === coord(q + 4) && z === coord(q + 8))
    if (id !== p && (read(id) !== read(p) || read(id + 4) !== read(p + 4) || read(id + 8) !== read(p + 8)))
      changes.welded++
    return id
  }
  let total = 0
  for (let p = 96; p < view.byteLength; p += 50) {
    const a = vertex(p), b = vertex(p + 12), c = vertex(p + 24)
    const n = normal(read, a, b, c)
    if (!(n[0] || n[1] || n[2])) {
      changes.degenerate++
      continue
    }
    points[total++] = a
    points[total++] = b
    points[total++] = c
  }
  index.clear()
  let kept = 0
  for (let e = 0; e < total; e += 3) {
    const a = points[e], b = points[e + 1], c = points[e + 2]
    const contains = v => v === a || v === b || v === c
    const key = mix(a) ^ mix(b) ^ mix(c)
    const entry = index.intern(kept + 1, key, v =>
      contains(points[v - 1]) && contains(points[v]) && contains(points[v + 1]))
    if (entry !== kept + 1) {
      changes.duplicates++
      continue
    }
    points[kept++] = a
    points[kept++] = b
    points[kept++] = c
  }
  return kept
}

function connect(points, count, links, index) {
  index.clear()
  links.fill(0)
  for (let e = 0; e < count; e++) {
    const a = points[e], b = points[next(e)]
    const k = index.intern(e + 1, mix(a) ^ mix(b), value => {
      const u = points[value - 1], v = points[next(value - 1)]
      return (a === u && b === v) || (a === v && b === u)
    }) - 1
    if (e === k) continue
    if (links[k]) throw Error('Más de dos caras comparten un borde. Se necesita revisión manual.')
    const sign = points[k] === a ? -1 : 1
    links[e] = sign * (Math.floor(k / 3) + 1)
    links[k] = sign * (Math.floor(e / 3) + 1)
  }
  const boundary = []
  for (let e = 0; e < count; e++) {
    if (links[e]) continue
    if (boundary.length === 3) throw Error(open)
    boundary.push(e)
  }
  return boundary
}

// No extrapolated vertices. The only allowed patch is a single triangle
// continuing a coplanar neighbor across its shared edge, on the opposite side.
function patch(points, boundary, read, count) {
  const corners = [...new Set(boundary.flatMap(e => [points[e], points[next(e)]]))]
  if (boundary.length !== 3 || corners.length !== 3) throw Error(open)
  const planar = boundary.some(e => {
    const a = points[e], b = points[next(e)], outside = points[next(next(e))]
    const inside = corners.find(p => p !== a && p !== b)
    const u = normal(read, a, b, inside), v = normal(read, a, b, outside)
    const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
    return dot < 0 && -dot >= (1 - 1e-12) * Math.hypot(...u) * Math.hypot(...v)
  })
  if (!planar) throw Error(open)
  points.set(corners, count)
}

function orient(links, count, queue) {
  const direction = new Int8Array(count)
  for (let seed = 0; seed < count; seed++) {
    if (direction[seed]) continue
    queue[0] = seed
    direction[seed] = 1
    let tail = 1, flipped = 0
    for (let head = 0; head < tail; head++) {
      const face = queue[head]
      if (direction[face] < 0) flipped++
      for (let e = face * 3; e < face * 3 + 3; e++) {
        const neighbor = Math.abs(links[e]) - 1
        const sign = direction[face] * Math.sign(links[e])
        if (!direction[neighbor]) {
          queue[tail++] = neighbor
          direction[neighbor] = sign
        } else if (direction[neighbor] !== sign) throw Error(uncertain)
      }
    }
    // Preserve the majority direction of each shell, including interior voids.
    if (flipped * 2 === tail && tail !== count) throw Error(uncertain)
    if (flipped * 2 > tail) for (let j = 0; j < tail; j++) direction[queue[j]] *= -1
  }
  return direction
}

function topology(view, read, info, changes) {
  const points = new Uint32Array(3 * (info.triangles + 1))
  const links = new Int32Array(points.length)
  const index = table(info.triangles + 1)
  let count = clean(view, read, points, index, changes)
  if (count < 9) throw Error(uncertain)
  const boundary = connect(points, count, links, index)
  if (boundary.length) {
    patch(points, boundary, read, count)
    changes.patched++
    count += 3
    if (connect(points, count, links, index).length) throw Error(open)
  }
  const triangles = count / 3
  if (triangles > maxTriangles) throw Error('La copia supera el límite de 3 000 000 de triángulos.')
  return { triangles, points, direction: orient(links, triangles, index.queue) }
}

// The worker supplies the result it already computed for this exact input.
// No topology graph is required to reverse an otherwise valid mesh.
export function repairSTL(source, info = inspectSTL(source).info) {
  if (!info.problem && !info.inverted) throw Error('La malla ya pasa las comprobaciones.')
  if (info.size.some(v => v > 1000.0001)) throw Error('Revisa la escala antes de intentar la reparación.')
  const view = new DataView(normalizeSTL(source))
  const read = p => view.getFloat32(p, true)
  const changes = { duplicates: 0, degenerate: 0, patched: 0, reversed: 0, welded: 0 }
  const { triangles, points, direction } = info.problem
    ? topology(view, read, info, changes) : { triangles: info.triangles }
  const output = new DataView(new ArrayBuffer(84 + triangles * 50))
  output.setUint32(80, triangles, true)
  function write(sign) {
    changes.reversed = 0
    for (let face = 0, p = 96; face < triangles; face++, p += 50) {
      const e = face * 3, flip = sign * (direction ? direction[face] : -1) < 0
      if (flip && face < triangles - changes.patched) changes.reversed++
      const a = points ? points[e] : p
      const b = points ? points[e + (flip ? 2 : 1)] : p + (flip ? 24 : 12)
      const c = points ? points[e + (flip ? 1 : 2)] : p + (flip ? 12 : 24)
      const n = normal(read, a, b, c), length = Math.hypot(n[0], n[1], n[2])
      for (let axis = 0; axis < 3; axis++) {
        const i = axis * 4
        output.setFloat32(p + i - 12, n[axis] / length, true)
        output.setFloat32(p + i, read(a + i), true)
        output.setFloat32(p + i + 12, read(b + i), true)
        output.setFloat32(p + i + 24, read(c + i), true)
      }
    }
    return inspectSTL(output.buffer)
  }
  let result = write(1)
  if (result.info.inverted) result = write(-1)
  const checked = result.info
  if (checked.problem || checked.inverted || checked.size.some((v, i) => Math.abs(v - info.size[i]) > 1e-8))
    throw Error(uncertain)
  return { binary: output.buffer, changes, info: checked, origin: result.origin }
}
