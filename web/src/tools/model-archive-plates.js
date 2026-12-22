import { scan } from './model-archive-xml.js'
import { crc32, readEntry } from './model-archive-zip.js'

function assign(target, key, value) {
  // A conflicting attribute and metadata value are not a reliable ID.
  if (value === undefined) return
  target[key] = target[key] === undefined || target[key] === value ? value : null
}

function id(value) {
  return /^\d{1,9}$/.test(value?.trim()) ? Number(value) : undefined
}

// Optional Bambu Studio / OrcaSlicer settings. The assembly view can have
// its own transforms. Only the 3MF build gives the actual print placements.
export async function readSettings(file, entries, label) {
  const names = new Map(),
    plates = []
  const entry = entries.get('metadata/model_settings.config')
  if (!entry || entry.bytes > 2e6) return { names, plates }
  let object,
    part,
    plate,
    instance,
    links = 0
  try {
    await scan(file, entry, (tag, a, parent) => {
      if (tag === 'object') object = a.id
      if (tag === 'part') part = a.id
      if (tag === 'plate') {
        if (parent !== 'config' || plates.length >= 1024) throw Error()
        plate = { instances: [], name: label(a.name) }
        assign(plate, 'number', a.id)
        assign(plate, 'number', a.plate_id)
        assign(plate, 'number', a.plater_id)
        plates.push(plate)
      } else if (tag === 'model_instance') {
        if (parent !== 'plate' || ++links > 4096) throw Error()
        instance = { object: a.object_id, index: a.instance_id }
        plate.instances.push(instance)
      } else if (tag === 'metadata') {
        if (parent === 'plate') {
          if (a.key === 'plater_id' || a.key === 'plate_id') assign(plate, 'number', a.value)
          if (['plater_name', 'plate_name', 'name'].includes(a.key)) plate.name = label(a.value)
        } else if (parent === 'model_instance') {
          if (a.key === 'object_id') assign(instance, 'object', a.value)
          if (a.key === 'instance_id') assign(instance, 'index', a.value)
        } else if (
          a.key === 'name' &&
          names.size < 4096 &&
          (parent === 'object' || parent === 'part')
        ) {
          names.set(parent === 'object' ? object : object + '/' + part, label(a.value))
        }
      }
    })
  } catch {
    // A broken slicer configuration must not prevent opening the model.
    names.clear()
    plates.length = 0
  }
  return { names, plates }
}

export function matchPlates(plates, groups) {
  const byObject = new Map(),
    ambiguous = new Set(),
    numbers = new Map(),
    owners = new Map()
  for (const group of groups) {
    if (!byObject.has(group.id)) byObject.set(group.id, [])
    const copies = byObject.get(group.id)
    if (copies.length && group.path !== copies[0].path) ambiguous.add(group.id)
    copies.push(group)
  }
  for (const plate of plates) {
    plate.number = id(plate.number)
    numbers.set(plate.number, (numbers.get(plate.number) || 0) + 1)
    plate.members = new Set()
    plate.valid = !!plate.number && plate.instances.length > 0
    for (const { object, index } of plate.instances) {
      // instance_id is zero-based per object, not an index into all items.
      // An omitted index is safe only for a single occurrence of the object.
      const copies = byObject.get(id(object))
      const ordinal = index === undefined && copies?.length === 1 ? 0 : id(index)
      const group = copies?.[ordinal]
      if (!group || ambiguous.has(group.id)) {
        plate.valid = false
        continue
      }
      const previous = owners.get(group)
      if (previous && previous !== plate) previous.valid = plate.valid = false
      owners.set(group, plate)
      plate.members.add(group)
    }
  }
  const complete = plates.filter((p) => p.valid && numbers.get(p.number) === 1)
  for (const p of complete) {
    p.parts = new Map()
    for (const g of p.members) {
      g.plate = p.number
      for (const [key, part] of g.parts) p.parts.set(key, part)
    }
  }
  return complete.sort((a, b) => a.number - b.number)
}

function png(bytes) {
  const view = new DataView(bytes.buffer)
  if (
    bytes.length < 57 ||
    view.getUint32(0) !== 0x89504e47 ||
    view.getUint32(4) !== 0x0d0a1a0a ||
    view.getUint32(8) !== 13 ||
    view.getUint32(12) !== 0x49484452
  )
    return false
  const width = view.getUint32(16),
    height = view.getUint32(20)
  if (!width || width > 1536 || !height || height > 1536) return false
  let image = false
  for (let i = 8; i + 12 <= bytes.length;) {
    const length = view.getUint32(i),
      type = view.getUint32(i + 4)
    if (
      i + 12 + length > bytes.length ||
      crc32(bytes.subarray(i + 4, i + 8 + length)) !== view.getUint32(i + 8 + length)
    )
      return false
    if (type === 0x6163544c || (i > 8 && type === 0x49484452)) return false // acTL or second IHDR
    if (type === 0x49444154 && length) image = true // IDAT
    if (type === 0x49454e44) return image && !length && i + 12 === bytes.length // IEND
    i += 12 + length
  }
  return false
}

export async function addPreviews(file, entries, options) {
  let remaining = 3e6
  for (const item of options) {
    if (!item.isPlate) continue
    for (const suffix of ['_small.png', '.png']) {
      const entry = entries.get('metadata/plate_' + item.plate + suffix)
      if (
        !entry ||
        entry.bytes < 57 ||
        entry.bytes > 400000 ||
        Math.max(entry.compressed, entry.bytes) > remaining ||
        entry.compressed > 410000
      )
        continue
      remaining -= Math.max(entry.compressed, entry.bytes)
      try {
        const bytes = new Uint8Array(entry.bytes)
        let pos = 0
        await readEntry(file, entry, (part) => {
          bytes.set(part, pos)
          pos += part.length
        })
        if (!png(bytes)) continue
        const preview = new Blob([bytes], { type: 'image/png' })
        if (typeof createImageBitmap === 'function') (await createImageBitmap(preview)).close()
        item.preview = preview
        break
      } catch {
        // Optional thumbnails are independent of the printable mesh.
      }
    }
  }
}
