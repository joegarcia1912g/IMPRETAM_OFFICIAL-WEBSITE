import { strFromU8, unzipSync } from 'fflate'

// The parser runs in a Web Worker. Only geometry within this ZIP is read.
// No DOM, network resources, scripts, DTDs, or entity declarations.
const bad = () => {
  throw Error(
    'El paquete 3MF está incompleto o su geometría no es compatible. Exporta la pieza como STL o 3MF de geometría.',
  )
}
const maxTriangles = 1200000
const tooLarge = (reason = 'El archivo supera los límites de memoria, piezas o componentes.') => {
  throw Error(
    reason + ' Exporta solo la pieza a editar desde tu laminador.',
  )
}
const units = new Map([
  ['micron', 0.001],
  ['millimeter', 1],
  ['centimeter', 10],
  ['meter', 1000],
  ['inch', 25.4],
  ['foot', 304.8],
])
function pathKey(path, parent = '') {
  const absolute = path.startsWith('/')
  const items = absolute ? [] : parent.split('/').slice(0, -1)
  for (const part of path.toLowerCase().replaceAll('\\', '/').split('/')) {
    if (!part || part === '.') continue
    if (part === '..') {
      if (!items.length) bad()
      items.pop()
    } else items.push(part)
  }
  return items.join('/')
}
function archive(buffer) {
  let entries,
    bytes = 0,
    total = 0,
    limit = false
  try {
    entries = unzipSync(new Uint8Array(buffer), {
      filter(entry) {
        if (++total > 1500) {
          limit = true
          tooLarge()
        }
        if (!/(\.model$|^\/?_rels\/\.rels$)/i.test(entry.name)) return false
        bytes += Math.max(entry.originalSize, entry.size)
        if (!Number.isSafeInteger(bytes) || bytes > 144000000) {
          limit = true
          tooLarge()
        }
        return true
      },
    })
  } catch {
    if (limit) tooLarge()
    bad()
  }
  const files = new Map()
  for (const [name, data] of Object.entries(entries)) {
    const key = pathKey(name)
    if (files.has(key)) bad()
    files.set(key, data)
  }
  return files
}
function scan(bytes, tag) {
  if (!bytes) bad()
  const xml = strFromU8(bytes)
  const names = []
  const attr = /\s+([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/y
  let cursor = 0
  while (cursor < xml.length) {
    const start = xml.indexOf('<', cursor)
    if (start < 0) break
    const ignored = xml.startsWith('<!--', start)
      ? '-->'
      : xml.startsWith('<?', start)
        ? '?>'
        : xml.startsWith('<![CDATA[', start)
          ? ']]>'
          : null
    if (ignored) {
      const end = xml.indexOf(ignored, start + 2)
      if (end < 0) bad()
      cursor = end + ignored.length
      continue
    }
    const end = xml.indexOf('>', start + 1)
    if (end < 0 || end - start > 65536 || xml[start + 1] === '!') bad()
    cursor = end + 1
    const raw = xml.slice(start + 1, end).trimEnd()
    if (raw[0] === '/') {
      if (names.pop() !== raw.slice(1)) bad()
      tag('/' + raw.slice(1).split(':').pop().toLowerCase(), null)
      continue
    }
    const full = raw.match(/^[\w.:-]+/)?.[0]
    if (!full || names.length > 48) bad()
    const name = full.split(':').pop().toLowerCase()
    const empty = raw.endsWith('/')
    const attrs = Object.create(null)
    let idx = full.length
    while (idx < raw.length - (empty ? 1 : 0)) {
      attr.lastIndex = idx
      const m = attr.exec(raw)
      if (!m) {
        if (raw.slice(idx).trim() === '/') break
        bad()
      }
      const key = m[1].split(':').pop().toLowerCase()
      attrs[key] = m[2] ?? m[3]
      idx = attr.lastIndex
    }
    tag(name, attrs)
    if (empty) tag('/' + name, null)
    else names.push(full)
  }
  if (names.length) bad()
}
function number(n) {
  if (!n || !Number.isFinite(+n) || Math.abs(+n) > 1e7) bad()
  return +n
}
function integer(n) {
  const i = number(n)
  if (!Number.isInteger(i) || i < 0) bad()
  return i
}
function reference(a, path, unit) {
  let matrix
  if (a.transform) {
    const m = a.transform.trim().split(/\s+/).map(number)
    if (m.length !== 12) bad()
    // 3MF uses an affine 4x3 matrix in row-vector notation.
    matrix = [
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
    ]
  }
  return { path: a.path ? pathKey(a.path, path) : path, id: integer(a.objectid), matrix }
}
export function read3MF(buffer, makeSolid, item = -1, info = {}) {
  const files = archive(buffer)
  let root = '3d/3dmodel.model'
  if (files.has('_rels/.rels')) {
    scan(files.get('_rels/.rels'), (name, a) => {
      if (name === 'relationship' && a.type?.endsWith('/3dmodel') && a.target) root = pathKey(a.target)
    })
  }
  if (!files.has(root)) root = [...files.keys()].find((x) => x.endsWith('.model'))
  if (!root) bad()
  // Only parse parts referenced by the build; never extract files to disk.
  const documents = new Map()
  let vertices = 0,
    triangles = 0,
    resources = 0
  function parse(path) {
    if (documents.has(path)) return documents.get(path)
    let unit = 1,
      object = null
    const objects = new Map(),
      build = []
    scan(files.get(path), (name, a) => {
      switch (name) {
        case 'model':
          unit = units.get(a.unit || 'millimeter')
          if (!unit) bad()
          break
        case 'object': {
          if (++resources > 2000) tooLarge()
          const id = integer(a.id)
          if (object || objects.has(id)) bad()
          object = { pts: [], faces: [], children: [], painted: a.pid != null && a.pindex != null }
          objects.set(id, object)
          break
        }
        case 'vertex':
          if (!object) bad()
          if (++vertices > 1800000) tooLarge()
          object.pts.push(number(a.x) * unit, number(a.y) * unit, number(a.z) * unit)
          break
        case 'triangle':
          if (!object) bad()
          if (a.paint_color || a.mmu_segmentation || a.p1 != null) object.painted = true
          if (++triangles > maxTriangles) tooLarge('El 3MF supera 1 200 000 triángulos.')
          object.faces.push(integer(a.v1), integer(a.v2), integer(a.v3))
          break
        case 'component':
          if (!object) bad()
          if (++resources > 2000) tooLarge()
          object.children.push(reference(a, path, unit))
          break
        case '/object':
          if (!object) bad()
          object.pts = Float32Array.from(object.pts)
          object.faces = Uint32Array.from(object.faces)
          object = null
          break
        case 'item':
          if (++resources > 2000) tooLarge()
          build.push(reference(a, path, unit))
          break
      }
    })
    files.delete(path)
    const doc = { objects, build }
    documents.set(path, doc)
    return doc
  }
  let copies = 0,
    printed = 0
  const bodies = [],
    ancestors = new Set()
  function add(ref, transforms) {
    if (++copies > 2000 || transforms.length > 32) tooLarge()
    const obj = parse(ref.path).objects.get(ref.id)
    if (!obj || ancestors.has(obj) || ancestors.size > 32) bad()
    if (obj.painted) info.painted = true
    ancestors.add(obj)
    const stack = ref.matrix ? [ref.matrix, ...transforms] : transforms
    if (obj.children.length) {
      for (const child of obj.children) add(child, stack)
    } else {
      const { pts, faces } = obj
      if ((printed += faces.length / 3) > maxTriangles)
        tooLarge('Las piezas seleccionadas superan 1 200 000 triángulos.')
      if (bodies.length >= 400) tooLarge()
      if (!pts.length || !faces.length || faces.some((i) => i >= pts.length / 3)) bad()
      obj.solid ??= makeSolid(pts, faces)
      let part = obj.solid
      for (const t of stack) part = part.transform(t)
      bodies.push(part)
    }
    ancestors.delete(obj)
  }
  const doc = parse(root)
  if (!doc.build.length) bad()
  if (item === 'ask' && doc.build.length > 1) {
    const error = new Error('Selecciona una pieza del 3MF.')
    error.buildItems = doc.build.map(entry => entry.id)
    throw error
  }
  if (item === 'ask' || item === -1) {
    for (const entry of doc.build) add(entry, [])
  } else {
    if (!Number.isInteger(item) || !doc.build[item]) bad()
    add(doc.build[item], [])
  }
  if (!bodies.length) bad()
  return bodies
}
