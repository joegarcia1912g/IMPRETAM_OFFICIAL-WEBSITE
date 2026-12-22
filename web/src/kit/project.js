import { validate } from './settings.js'

// KITCARD1, metadata length, source length, and CRC32 of metadata + raw source.
// All three integers are unsigned little-endian. The source is never unpacked here.
const magic = new TextEncoder().encode('KITCARD1')
const prefix = 20
const maxMetadata = 8192
const maxSource = 24000000
const invalid = 'Elige un proyecto .kitcard válido de IMPRETAM.'
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0)
  return n
})

function checksum(bytes, start = 0, crc = 0xffffffff) {
  for (let i = start; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8)
  return crc
}

function settings(input) {
  if (typeof input?.preset !== 'string' || Array.isArray(input) ||
      (input.paint != null && (typeof input.paint !== 'object' || Array.isArray(input.paint))))
    throw Error(invalid)
  return validate(input)
}

function checkSource(params, filename, length) {
  if (params.preset !== 'archivo') {
    if (filename !== '' || length !== 0) throw Error(invalid)
    return
  }
  if (typeof filename !== 'string' || filename.length > 512 || !/^.+\.(stl|obj|3mf)$/i.test(filename) ||
      /[\\/:]/.test(filename) || [...filename].some(c => c.charCodeAt(0) < 32) ||
      length < 1 || length > maxSource)
    throw Error('El proyecto necesita un STL, OBJ o 3MF de hasta 24 MB.')
}

export function kitProject(params, file) {
  const clean = settings(params)
  const source = clean.preset === 'archivo' ? file : null
  const filename = source?.filename ?? ''
  const bytes = source?.buffer instanceof ArrayBuffer ? new Uint8Array(source.buffer) : new Uint8Array()
  checkSource(clean, filename, bytes.length)
  const metadata = new TextEncoder().encode(JSON.stringify({ params: clean, filename }))
  if (metadata.length > maxMetadata) throw Error(invalid)
  const header = new Uint8Array(prefix)
  header.set(magic)
  const view = new DataView(header.buffer)
  view.setUint32(8, metadata.length, true)
  view.setUint32(12, bytes.length, true)
  view.setUint32(16, checksum(bytes, 0, checksum(metadata)) ^ 0xffffffff, true)
  return new Blob([header, metadata, bytes], { type: 'application/octet-stream' })
}

export async function readKitProject(blob) {
  if (!(blob instanceof Blob) || blob.size <= prefix || blob.size > prefix + maxMetadata + maxSource)
    throw Error(invalid)
  const buffer = await blob.arrayBuffer()
  const data = new Uint8Array(buffer)
  if (!magic.every((b, i) => b === data[i])) throw Error(invalid)
  const view = new DataView(buffer)
  const length = view.getUint32(8, true)
  const size = view.getUint32(12, true)
  const end = prefix + length
  if (!length || length > maxMetadata || size > maxSource || end + size !== data.length)
    throw Error('El proyecto .kitcard está incompleto o excede los límites.')
  if ((checksum(data, prefix) ^ 0xffffffff) >>> 0 !== view.getUint32(16, true))
    throw Error('El proyecto .kitcard está dañado. Abre otra copia.')
  let metadata
  try {
    metadata = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(prefix, end)))
  } catch {
    throw Error(invalid)
  }
  const params = settings(metadata?.params)
  const filename = metadata.filename
  checkSource(params, filename, size)
  return { params, file: size ? { filename, buffer: buffer.slice(end) } : null }
}
