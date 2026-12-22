import { Matrix4, Vector3 } from 'three'
import { analyzeSTL } from '../shared/print-rate.js'
import { scan, invalid } from './model-archive-xml.js'

const units = new Map([
  ['micron', 0.001],
  ['millimeter', 1],
  ['centimeter', 10],
  ['meter', 1000],
  ['inch', 25.4],
  ['foot', 304.8],
])
const maxTriangles = 3e6

function number(value) {
  if (!value?.trim() || !Number.isFinite(+value) || Math.abs(+value) > 1e9) invalid()
  return +value
}

function integer(value) {
  const n = number(value)
  if (!Number.isInteger(n) || n < 0) invalid()
  return n
}

function pathKey(target, from = '') {
  if (!target || target.length > 2048 || target.includes(':')) invalid()
  const parts = target.startsWith('/') ? [] : from.split('/').slice(0, -1)
  for (const part of target.toLowerCase().replaceAll('\\', '/').split('/')) {
    if (!part || part === '.') continue
    if (part === '..') {
      if (!parts.length) invalid()
      parts.pop()
    } else parts.push(part)
  }
  return parts.join('/')
}

function label(name) {
  return (name || '')
    .slice(0, 100)
    .replaceAll('&amp;', '&')
    .replaceAll('&apos;', "'")
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, ' ')
    .trim()
    .replace(/\.(stl|obj|3mf)$/i, '')
}

function reference(a, path, unit) {
  const matrix = new Matrix4()
  if (a.transform) {
    const values = a.transform.trim().split(/\s+/)
    if (values.length !== 12) invalid()
    const m = values.map(number)
    // 3MF uses a 4x3 row-vector transform. Translation is in the parent's
    // units, independent of the child mesh's unit in its own document.
    matrix.fromArray([
      ...m.slice(0, 3),
      0,
      ...m.slice(3, 6),
      0,
      ...m.slice(6, 9),
      0,
      m[9] * unit,
      m[10] * unit,
      m[11] * unit,
      1,
    ])
    if (!matrix.determinant()) invalid()
  }
  return { path: a.path ? pathKey(a.path, path) : path, id: integer(a.objectid), matrix }
}

// Bambu often keeps display names outside the mesh XML.
async function readNames(file, entries) {
  const names = new Map()
  const entry = entries.get('metadata/model_settings.config')
  if (!entry || entry.bytes > 2e6) return names
  let object, part
  try {
    await scan(file, entry, (tag, a, parent) => {
      if (tag === 'object') object = a.id
      if (tag === 'part') part = a.id
      if (
        tag === 'metadata' &&
        a.key === 'name' &&
        names.size < 4096 &&
        (parent === 'object' || parent === 'part')
      )
        names.set(parent === 'object' ? object : object + '/' + part, label(a.value))
    })
  } catch {
    // Damaged optional slicer settings do not invalidate a printable mesh.
    names.clear()
  }
  return names
}

export async function list3MF(file, entries) {
  let root = '3d/3dmodel.model'
  const rel = entries.get('_rels/.rels')
  if (rel) {
    if (rel.bytes > 2e6) invalid()
    await scan(file, rel, (tag, a) => {
      if (tag === 'relationship' && a.type?.endsWith('/3dmodel')) root = pathKey(a.target)
    })
  } else if (!entries.has(root)) root = [...entries.keys()].find((key) => key.endsWith('.model'))
  const names = await readNames(file, entries)
  const docs = new Map()
  let bytes = 0,
    resources = 0,
    instances = 0
  async function document(path) {
    if (docs.has(path)) return docs.get(path)
    const entry = entries.get(path)
    if (!entry || !path.endsWith('.model')) invalid()
    if ((bytes += entry.bytes) > 480e6) throw Error('La geometría descomprimida supera 480 MB.')
    const objects = new Map(),
      build = []
    let unit = 1,
      object
    await scan(file, entry, (tag, a, parent) => {
      if (tag === 'model') {
        unit = units.get(a.unit || 'millimeter')
        if (!unit) invalid()
      } else if (tag === 'object') {
        const id = integer(a.id)
        if (object || objects.has(id)) invalid()
        object = { path, id, unit, vertices: 0, faces: 0, children: [], name: label(a.name) }
        objects.set(id, object)
        resources++
      } else if (tag === '/object') object = null
      else if (tag === 'vertex' || tag === 'triangle') {
        if (!object) invalid()
        if (tag === 'vertex') object.vertices++
        else object.faces++
      } else if (tag === 'component') {
        if (!object) invalid()
        object.children.push(reference(a, path, unit))
        resources++
      } else if (tag === 'item' && parent === 'build') {
        build.push(reference(a, path, unit))
        resources++
      }
      if (resources > 8192) throw Error('Demasiados objetos o componentes en el 3MF.')
    })
    const doc = { objects, build }
    docs.set(path, doc)
    return doc
  }

  // Resolve only the build graph. Repeated definitions at different positions
  // are real instances. A shared definition at the same position is emitted once.
  const all = new Map(),
    groups = [],
    ancestors = new Set()
  const { build } = await document(root)
  if (!build.length) throw Error('No hay objetos en la plataforma del 3MF.')
  async function expand(ref, parent, group) {
    if (++instances > 4096) throw Error('El 3MF contiene demasiadas instancias.')
    const obj = (await document(ref.path)).objects.get(ref.id)
    if (!obj || ancestors.has(obj) || ancestors.size > 32) invalid()
    const world = parent.clone().multiply(ref.matrix)
    if (!Number.isFinite(world.determinant()) || !world.determinant()) invalid()
    if (obj.children.length) {
      if (obj.faces) invalid()
      ancestors.add(obj)
      for (const child of obj.children) await expand(child, world, group)
      ancestors.delete(obj)
    } else {
      if (!obj.faces || !obj.vertices) invalid()
      const key = obj.path + ':' + obj.id + ':' + world.elements.join(',')
      const name = obj.name || names.get(group.id + '/' + obj.id) || 'Pieza ' + obj.id
      if (!all.has(key)) all.set(key, { ...obj, name, matrix: world.elements })
      group.parts.set(key, all.get(key))
    }
    return obj
  }
  for (const [i, ref] of build.entries()) {
    const group = { id: ref.id, index: i, parts: new Map() }
    const obj = await expand(ref, new Matrix4(), group)
    group.name = obj.name || names.get(String(obj.id)) || 'Objeto ' + (i + 1)
    groups.push(group)
  }

  const options = [],
    emitted = new Set(),
    used = new Set()
  function offer(name, parts, buildItem) {
    const signature = [...parts.keys()].sort().join('|')
    if (emitted.has(signature)) return
    emitted.add(signature)
    const placements = [...parts.values()]
    const count = placements.reduce((n, item) => n + item.faces, 0)
    if (count > maxTriangles || placements.some((p) => p.vertices > 6e6)) return
    let filename = name + '.stl',
      index = 1
    while (used.has(filename)) filename = name + ' (' + ++index + ').stl'
    used.add(filename)
    const item = {
      name: filename,
      format: 'stl',
      bytes: 84 + 50 * count,
      selection: { filename, placements, count },
    }
    if (buildItem !== undefined) item.buildItem = buildItem
    options.push(item)
  }
  if (groups.length > 1 && all.size > 1) offer('Conjunto completo', all, -1)
  for (const group of groups) {
    const prefix = groups.length === 1 && group.parts.size > 1 ? 'Conjunto completo · ' : ''
    offer(prefix + group.name, group.parts, group.index)
  }
  for (const group of groups) {
    if (group.parts.size < 2) continue
    for (const [key, part] of group.parts)
      offer(group.name + ' · ' + part.name, new Map([[key, part]]))
  }
  if (!options.length)
    throw Error('Los objetos superan 3 millones de triángulos o 6 millones de vértices.')
  return options
}

// During extraction retain vertices of one mesh only. Write transformed
// triangles directly into final binary STL slots for each instance.
export async function extract3MF(file, entries, { filename, placements, count }) {
  const data = new ArrayBuffer(84 + count * 50)
  const out = new DataView(data)
  out.setUint32(80, count, true)
  const paths = new Map()
  let offset = 84
  for (const p of placements) {
    if (!paths.has(p.path)) paths.set(p.path, new Map())
    const objects = paths.get(p.path)
    if (!objects.has(p.id)) objects.set(p.id, { ...p, copies: [] })
    const matrix = new Matrix4().fromArray(p.matrix)
    objects.get(p.id).copies.push({ matrix, offset, mirror: matrix.determinant() < 0 })
    offset += p.faces * 50
  }
  const [a, b, c, normal, edge] = Array.from({ length: 5 }, () => new Vector3())
  function write(i, v) {
    if (
      !Number.isFinite(v.x + v.y + v.z) ||
      Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) > 1e9
    )
      invalid()
    out.setFloat32(i, v.x, true)
    out.setFloat32(i + 4, v.y, true)
    out.setFloat32(i + 8, v.z, true)
  }
  for (const [path, objects] of paths) {
    let mesh, xyz, vertices, faces
    await scan(
      file,
      entries.get(path),
      (tag, attrs) => {
        if (tag === 'object') {
          mesh = objects.get(integer(attrs.id))
          if (!mesh) return
          vertices = faces = 0
          xyz = new Float32Array(mesh.vertices * 3)
        } else if (!mesh) return
        else if (tag === '/object') {
          if (faces !== mesh.faces || vertices !== mesh.vertices) invalid()
          objects.delete(mesh.id)
          mesh = xyz = undefined
        } else if (tag === 'vertex') {
          if (vertices >= mesh.vertices) invalid()
          const i = vertices++ * 3
          xyz[i] = number(attrs.x) * mesh.unit
          xyz[i + 1] = number(attrs.y) * mesh.unit
          xyz[i + 2] = number(attrs.z) * mesh.unit
        } else if (tag === 'triangle') {
          const i = integer(attrs.v1),
            j = integer(attrs.v2),
            k = integer(attrs.v3)
          if (faces >= mesh.faces || Math.max(i, j, k) >= vertices) invalid()
          for (const { matrix, offset, mirror } of mesh.copies) {
            a.fromArray(xyz, i * 3).applyMatrix4(matrix)
            b.fromArray(xyz, (mirror ? k : j) * 3).applyMatrix4(matrix)
            c.fromArray(xyz, (mirror ? j : k) * 3).applyMatrix4(matrix)
            normal.subVectors(b, a).cross(edge.subVectors(c, a)).normalize()
            const pos = offset + faces * 50
            write(pos, normal)
            write(pos + 12, a)
            write(pos + 24, b)
            write(pos + 36, c)
          }
          faces++
        }
      },
      true,
    )
    if (objects.size) invalid()
  }
  let result = data
  if (placements.length > 1 && count < 200000) {
    try {
      analyzeSTL(data)
    } catch (error) {
      if (error.message.includes('bordes abiertos')) {
        try {
          const { unionContacts } = await import('./model-archive-union.js')
          result = await unionContacts(data, placements)
        } catch {
          // Keep the original triangles for inspection if any part is
          // invalid, WASM is unavailable or the union is not watertight.
        }
      }
    }
  }
  return new File([result], filename, { type: 'model/stl' })
}
