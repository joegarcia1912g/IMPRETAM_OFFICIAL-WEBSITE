import { readPixels } from '../engines/svg-to-3d/input.js'
import { nfcTools } from '../shared/nfc-tools.js'
import { $, i, jump, download, toast } from '../shared/common.js'
import { modes, settings } from '../flex/controls.js'
import { nfcDefaults } from '../geometry/pocket.js'

// Portable documents are bounded and uncompressed. After the magic word,
// a little-endian header holds the JSON length and a CRC of JSON + original
// mesh. Reusing the source avoids baking in a transformation or hinge twice.
const MAGIC = 'IMPRETAM'
const prefixSize = 16
const maxJson = 2500000
const maxBytes = 32000000
const encode = new TextEncoder()
const decode = new TextDecoder('utf-8', { fatal: true })
const table = Uint32Array.from({ length: 256 }, (_, i) => {
  for (let j = 0; j < 8; j++) i = (i >>> 1) ^ (i & 1 ? 0xedb88320 : 0)
  return i
})
function checksum(...chunks) {
  let c = 0xffffffff
  for (const bytes of chunks)
    for (let i = 0; i < bytes.length; i++) c = table[(c ^ bytes[i]) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
let editors = {}
export function registerEditors(schemas) {
  editors = schemas
}
const failMessage = 'El proyecto está incompleto o tiene ajustes no válidos.'
function requireValid(test, message = failMessage) {
  if (!test) throw Error(message)
}
const number = (v, low, high) => Number.isFinite(v) && v >= low && v <= high
const whole = (v, low, high) => Number.isInteger(v) && number(v, low, high)
  // eslint-disable-next-line no-control-regex -- Reject or replace C0 controls.
const text = (v, len) => typeof v === 'string' && v.length <= len && !/[\u0000-\u001f]/.test(v)
const color = (v) => typeof v === 'string' && /^#[\da-fA-F]{6}$/.test(v)
const record = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const flag = (v) => typeof v === 'boolean'
function generatorParams(id, input) {
  requireValid(Object.hasOwn(editors, id), 'Ese editor no está disponible en esta versión.')
  const clean = {}
  if (id === 'stl' && input.buildItem !== undefined) {
    requireValid(Number.isInteger(input.buildItem) && number(input.buildItem, -1, 1999))
    clean.buildItem = input.buildItem
  }
  for (const f of editors[id].fields) {
    if (f.type === 'file') continue
    const v = Object.hasOwn(input, f.key) ? input[f.key] : f.value
    let ok = false
    switch (f.type) {
      case 'text':
        ok = text(v, f.maxLength || 60)
        break
      case 'color':
        ok = color(v)
        break
      case 'select':
        ok = f.options.some((item) => item.value === v)
        break
      case 'range':
        ok = number(v, f.min, f.max) && (f.step < 1 || Number.isInteger(v))
        break
      case 'custom':
        ok = typeof v === 'string' && /^[.kwbrspoygtcl]{324}\/[123]{324}$/.test(v)
        break
      case 'artwork':
        ok = v === '' || !!readPixels(v)
        break
      case 'image':
        // cleanImg in common.js normalizes uploads to a small inline JPEG.
        ok =
          v === '' ||
          (typeof v === 'string' && /^data:image\/jpeg;base64,\/9j\/[a-zA-Z\d+/]+={0,2}$/.test(v))
        break
    }
    requireValid(ok, 'Revisa el campo «' + f.label + '» del proyecto.')
    clean[f.key] = v
  }
  if (nfcTools.includes(id)) {
    for (const [k, fallback] of Object.entries(nfcDefaults))
      clean[k] = Object.hasOwn(input, k) ? input[k] : fallback
    requireValid(
      flag(clean.nfc) && flag(clean.nfcBase) && ['adhesivo', 'interno'].includes(clean.nfcTipo),
    )
    requireValid(
      number(clean.nfcDiametro, 8, 40) &&
        number(clean.nfcHolgura, 0, 1) &&
        number(clean.nfcFondo, 0.2, 4),
    )
    requireValid([clean.nfcX, clean.nfcY].every((v) => v === null || number(v, -160, 160)))
  }
  return clean
}

function edits(list, max, allowed) {
  requireValid(Array.isArray(list) && list.length <= max)
  return list.map((value) => {
    if (value == null) return null
    requireValid(record(value))
    const result = {}
    for (const [k, v] of Object.entries(value)) {
      if (v === undefined) continue
      requireValid(Object.hasOwn(allowed, k) && allowed[k](v))
      result[k] = v
    }
    return result
  })
}
function flexParams(input, filename) {
  const { mode, sample } = input
  requireValid(typeof mode === 'string' && Object.hasOwn(modes, mode) && modes[mode][3].includes(sample))
  const p = settings(mode, sample)
  for (const key of Object.keys(p)) if (Object.hasOwn(input, key)) p[key] = input[key]
  requireValid(p.filename === filename && ['auto', 'x', 'y', 'z'].includes(p.axis))
  requireValid(flag(p.flip) && flag(p.auto) && whole(p.body, -1, 399))
  requireValid(number(p.scale, 0.1, 10000) && number(p.trim, 0, 35) && number(p.gap, 0.2, 0.9))
  requireValid(whole(p.turns, 2, 12) && number(p.wall, 1.2, 5) && whole(p.links, 1, 6))
  requireValid(whole(p.fins, 3, 10) && number(p.angle, 30, 200) && number(p.radius, 2.1, 6))
  requireValid(Array.isArray(p.colors) && p.colors.length === 2 && p.colors.every(color))
  requireValid(
    Array.isArray(p.positions) && p.positions.length <= 16 && p.positions.every((v) => number(v, 0, 1)),
  )
  const point = (v) => number(v, -2600, 2600)
  const angle = (v) => number(v, -360, 360)
  p.jointEdits = edits(p.jointEdits, 16, {
    y: point,
    angle,
    radius: (v) => number(v, 2.1, 6),
    enabled: flag,
  })
  p.limbs = edits(p.limbs, 4, {
    x: point,
    y: point,
    angle,
    height: (v) => number(v, 0, 2600),
    links: (v) => whole(v, 1, 6),
    enabled: flag,
  })
  return p
}

function checked(id, params, filename, size) {
  requireValid(typeof id === 'string' && record(params) && text(filename, 512))
  if (filename) {
    requireValid((id === 'stl' || id === 'flexi') && /\.(stl|3mf|obj)$/i.test(filename))
    requireValid(size > 0 && size <= (id === 'stl' && /\.stl$/i.test(filename) ? maxBytes : 24000000))
  } else requireValid(id !== 'stl' && size === 0)
  return id === 'flexi' ? flexParams(params, filename) : generatorParams(id, params)
}
export async function packProject({ id, p, source, name }) {
  const filename = source?.name || (id === 'flexi' ? p.filename : '') || ''
  const params = checked(id, p, filename, source?.size ?? source?.byteLength ?? 0)
  const metadata = encode.encode(
    JSON.stringify({ version: 1, id, name: String(name || id).slice(0, 100), filename, params }),
  )
  requireValid(metadata.length <= maxJson, 'La imagen del proyecto es demasiado grande.')
  const bytes = new Uint8Array(source instanceof Blob ? await source.arrayBuffer() : source || 0)
  const header = new Uint8Array(prefixSize)
  header.set(encode.encode(MAGIC))
  const view = new DataView(header.buffer)
  view.setUint32(8, metadata.length, true)
  view.setUint32(12, checksum(metadata, bytes), true)
  return new Blob([header, metadata, bytes], { type: 'application/octet-stream' })
}

export async function readProject(file) {
  requireValid(
    file?.size > prefixSize && file.size <= maxBytes + maxJson + prefixSize,
    'Elige un proyecto .impretam de hasta 34.5 MB.',
  )
  const bytes = new Uint8Array(await file.arrayBuffer())
  const header = new DataView(bytes.buffer)
  const end = prefixSize + header.getUint32(8, true)
  requireValid(
    encode.encode(MAGIC).every((value, k) => bytes[k] === value),
    'Elige un archivo de proyecto .impretam.',
  )
  requireValid(end <= bytes.length && end <= maxJson + prefixSize)
  requireValid(
    checksum(bytes.subarray(prefixSize)) === header.getUint32(12, true),
    'El proyecto está dañado. Descarga una copia nueva.',
  )
  let data
  try {
    data = JSON.parse(decode.decode(bytes.subarray(prefixSize, end)))
  } catch {
    throw Error(failMessage)
  }
  requireValid(record(data) && data.version === 1, 'Esta versión de proyecto no es compatible.')
  const { id, filename, name, params } = data
  requireValid(text(name, 100))
  const p = checked(id, params, filename, bytes.length - end)
  const source = filename ? new File([bytes.subarray(end)], filename) : null
  return { id, p, name, source }
}

let queued
let serial = 0
// Pass the design to the next editor in memory, without putting names in the URL.
export function startDesign(id, params) {
  const p = generatorParams(id, params)
  queued = { id, p, uid: 'nuevo-' + ++serial }
  jump('#crear/' + id + '/' + queued.uid)
}
export function takeProject(id, uid) {
  if (!queued || id !== queued.id || uid !== queued.uid) return null
  const current = queued
  queued = undefined
  return current
}
function report(message) {
  const status = $('#dialog[open] #projectState')
  if (status) status.textContent = message
  else toast(message)
}
export async function openProject(file) {
  if (!file) return false
  const ticket = ++serial
  try {
    const doc = await readProject(file)
    if (ticket !== serial) return false
    queued = { ...doc, uid: 'archivo-' + ticket }
    jump('#crear/' + doc.id + '/' + queued.uid)
    return true
  } catch (err) {
    report(err.message || failMessage)
    return false
  }
}

export function pickProject() {
  const input = document.createElement('input')
  input.type = 'file'
  input.hidden = true
  if (!matchMedia('(pointer: coarse)').matches) input.accept = '.impretam'
  input.oncancel = () => input.remove()
  input.onchange = () => {
    const file = input.files[0]
    input.remove()
    openProject(file)
  }
  ;($('#dialog[open]') || document.body).append(input)
  input.click()
}

export function projectOptions(getState) {
  const container = $('#projectOptions')
  if (!container) return
  container.innerHTML =
    '<h3>Proyecto editable</h3><div style="display:flex;align-items:stretch;gap:8px;flex-wrap:wrap"><button class="linebtn" type="button" id="projectDownload" style="flex:1;min-height:42px;padding:8px;font-size:13px">' +
    i('Download', 17) +
    ' Descargar proyecto</button><button class="linebtn" type="button" id="projectOpen" style="flex:1;min-height:42px;padding:8px;font-size:13px">' +
    i('FolderOpen', 17) +
    ' Abrir proyecto</button></div><p id="projectState" role="status" class="small">El archivo .impretam conserva los ajustes y el modelo para editarlo en otro dispositivo.</p>'
  $('#projectOpen').onclick = pickProject
  const button = $('#projectDownload')
  button.onclick = async () => {
    button.disabled = true
    try {
      const state = getState()
      const blob = await packProject(state)
      const name = (state.name || state.id).replace(/[^\p{L}0-9_-]/gu, '_').slice(0, 52)
      download(blob, 'IMPRETAM-' + name + '.impretam')
      report('Proyecto descargado. Usa Abrir proyecto para continuar después.')
    } catch (err) {
      report(err.message || 'No se pudo descargar el proyecto.')
    } finally {
      button.disabled = false
    }
  }
}
