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
function archive(buffer, colors) {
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
        const settings = colors && /^\/?metadata\/(model_settings|project_settings|slic3r_pe_model|slic3r_pe)\.config$/i.test(entry.name)
        if (settings ? entry.originalSize > 2e6 : !/(\.model$|^\/?_rels\/\.rels$)/i.test(entry.name)) return false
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
const hexColor = value => /^#[a-f\d]{6}([a-f\d]{2})?$/i.test(value) ? value.slice(0,7).toUpperCase() : null

// Extruder numbers are one-based and have no inherent colour. Only use a
// palette supplied in this archive. Broken optional metadata is non-fatal.
function filamentSettings(files) {
  const bambu = files.has('metadata/model_settings.config') || files.has('metadata/project_settings.config')
  const config = files.get(bambu ? 'metadata/model_settings.config' : 'metadata/slic3r_pe_model.config')
  const settings = files.get(bambu ? 'metadata/project_settings.config' : 'metadata/slic3r_pe.config')
  if (!config && !settings) return null
  const objects = new Map()
  let palette = [], object, part, volume
  try {
    if (settings) {
      const raw = strFromU8(settings)
      const colors = bambu ? JSON.parse(raw).filament_colour :
        (raw.match(/^;?[ \t]*filament_colour[ \t]*=[ \t]*([^\r\n]+)/im) ||
         raw.match(/^;?[ \t]*extruder_colour[ \t]*=[ \t]*([^\r\n]+)/im))?.[1].split(';', 256)
      if (Array.isArray(colors)) palette = colors.slice(0, 256).map(c => hexColor(String(c).trim()))
    }
  } catch {
    // Still recognise that a model has an extruder assignment without RGB.
  }
  if (!config) return { objects, palette }
  try {
    let records = 0
    scan(config, (name, a) => {
      if (name === 'object') {
        object = { parts: new Map(), ranges: [] }
        objects.set(integer(a.id), object)
      } else if (name === '/object') object = null
      else if (name === 'part') part = integer(a.id)
      else if (name === '/part') part = null
      else if (name === 'volume') volume = [integer(a.firstid), integer(a.lastid)]
      else if (name === '/volume') volume = null
      else if (object && name === 'metadata' && a.key === 'extruder' && ++records <= 4096) {
        const id = integer(a.value)
        if (!id) return
        if (part != null) object.parts.set(part, id)
        else if (volume) object.ranges.push([...volume, id])
        else object.id = id
      }
    })
  } catch {
    objects.clear()
  }
  return { objects, palette }
}

// A compact resource/index key allows forward references and keeps the
// per-triangle data bounded even for a multi-megabyte model.
function property(pid, index) {
  if (!/^\d{1,8}$/.test(pid) || !/^\d{1,3}$/.test(index) || +index >= 256) return -1
  return +pid * 256 + +index
}

// A native mark can encode a subdivided MMU triangle. Only resolve simple
// whole-face marks, never infer the colours of an unsupported subdivision.
function extruderMark(mark) {
  if (mark === '4' || mark === '8') return +mark / 4
  if (/^[0-9A-E]C$/i.test(mark)) return 3 + parseInt(mark[0], 16)
  if (/^[0-9A-E]FC$/i.test(mark)) return 18 + parseInt(mark[0], 16)
  return 0
}

function faceColors(obj, materials, settings, owner, id, info) {
  const palette = info.palette
  const settingsForPart = settings?.objects.get(owner)
  const extruder = settingsForPart?.parts.get(id) ?? settingsForPart?.id
  const ranges = settingsForPart?.ranges || []
  const count = obj.faces.length / 3
  const ids = new Uint32Array(count)
  const slot = color => {
    if (!color) return 0
    const existing = palette.indexOf(color)
    if (existing >= 0) return existing + 1
    if (palette.length < 64) return palette.push(color)
    info.colorPartial = true
    return 0
  }
  if (extruder || ranges.length) info.painted = true
  const base = slot(materials.get(obj.color) || settings?.palette[extruder - 1])
  ids.fill(base)
  let end = -1
  for (const [first,last,tool] of ranges) {
    if (first <= end || last < first || last >= count) {
      info.colorPartial = true
      break
    }
    const color = slot(settings.palette[tool - 1])
    if (color) ids.fill(color, first, last + 1)
    end = last
  }
  if (obj.properties) {
    const lookup = new Map()
    for (let i = 0; i < count; i++) {
      const key = obj.properties[i]
      if (key == null) continue
      if (!lookup.has(key) && (key < -1 || materials.has(key))) {
        const color = key < -1 ? settings?.palette[-key - 2] : materials.get(key)
        lookup.set(key, slot(color))
      }
      if (lookup.get(key)) ids[i] = lookup.get(key)
      else info.colorPartial = true
    }
  }
  if (obj.partial || ((obj.painted || extruder || ranges.length) && ids.includes(0))) info.colorPartial = true
  return ids
}

export function read3MF(buffer, makeSolid, item = -1, info = {}, colors = false) {
  const files = archive(buffer, colors)
  const settings = colors ? filamentSettings(files) : null
  if (colors) info.palette = []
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
    const materials = new Map()
    let resource, colorIndex
    const objects = new Map(),
      build = []
    scan(files.get(path), (name, a) => {
      switch (name) {
        case 'model':
          unit = units.get(a.unit || 'millimeter')
          if (!unit) bad()
          break
        case 'basematerials':
        case 'colorgroup':
          resource = a.id
          colorIndex = 0
          break
        case '/basematerials':
        case '/colorgroup':
          resource = null
          break
        case 'base':
        case 'color':
          if (colors && resource != null && colorIndex < 256 && materials.size < 4096) {
            const key = property(resource, colorIndex++)
            if (key !== -1) materials.set(key, hexColor(a.displaycolor || a.color))
          }
          break
        case 'object': {
          if (++resources > 2000) tooLarge()
          const id = integer(a.id)
          if (object || objects.has(id)) bad()
          object = { pts: [], faces: [], children: [], painted: a.pid != null && a.pindex != null }
          if (colors) {
            object.pid = a.pid
            object.color = property(a.pid, a.pindex)
          }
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
          if (colors) {
            const mark = a.paint_color || a.mmu_segmentation
            const tool = mark && extruderMark(mark)
            if ((mark && !tool && mark !== '0') || (a.p2 != null && a.p2 !== a.p1) ||
                (a.p3 != null && a.p3 !== a.p1)) object.partial = true
            if (a.p1 != null || tool) {
              object.properties ??= []
              object.properties[object.faces.length / 3] = a.p1 != null ? property(a.pid ?? object.pid, a.p1) : -1 - tool
            }
          }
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
    const doc = { objects, build, materials }
    documents.set(path, doc)
    return doc
  }
  let copies = 0,
    printed = 0
  const bodies = [],
    ancestors = new Set()
  function add(ref, transforms, owner = ref.id) {
    if (++copies > 2000 || transforms.length > 32) tooLarge()
    const { objects, materials } = parse(ref.path)
    const obj = objects.get(ref.id)
    if (!obj || ancestors.has(obj) || ancestors.size > 32) bad()
    if (obj.painted) info.painted = true
    ancestors.add(obj)
    const stack = ref.matrix ? [ref.matrix, ...transforms] : transforms
    if (obj.children.length) {
      for (const child of obj.children) add(child, stack, owner)
    } else {
      const { pts, faces } = obj
      if ((printed += faces.length / 3) > maxTriangles)
        tooLarge('Las piezas seleccionadas superan 1 200 000 triángulos.')
      if (bodies.length >= 400) tooLarge()
      if (!pts.length || !faces.length || faces.some((i) => i >= pts.length / 3)) bad()
      if (!obj.solid || (settings && obj.owner !== owner)) {
        const ids = colors ? faceColors(obj, materials, settings, owner, ref.id, info) : undefined
        obj.solid = makeSolid(pts, faces, ids)
        obj.owner = owner
      }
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
