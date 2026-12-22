import { Inflate } from 'fflate'

function invalid() {
  throw Error('El ZIP o 3MF está dañado, cifrado o usa una compresión incompatible.')
}

async function slice(file, start, length) {
  if (start < 0 || start + length > file.size) invalid()
  return new DataView(await file.slice(start, start + length).arrayBuffer())
}

// Read just the central directory, including when the local headers use
// data descriptors. Skip unrelated resources without ever inflating them.
export async function directory(file) {
  const tail = await slice(file, Math.max(0, file.size - 65557), Math.min(65557, file.size))
  let end = tail.byteLength - 22
  while (end >= 0) {
    if (
      tail.getUint32(end, true) === 0x06054b50 &&
      end + 22 + tail.getUint16(end + 20, true) === tail.byteLength
    )
      break
    end--
  }
  if (end < 0 || tail.getUint32(end + 4, true)) invalid()
  const count = tail.getUint16(end + 10, true)
  const size = tail.getUint32(end + 12, true)
  const start = tail.getUint32(end + 16, true)
  if (count > 4096 || size > 4e6) throw Error('El paquete contiene demasiados archivos.')
  if (start + size > file.size - tail.byteLength + end) invalid()
  const dir = await slice(file, start, size)
  const entries = new Map()
  const decoder = new TextDecoder()
  let i = 0
  for (let n = 0; n < count; n++) {
    if (i + 46 > size || dir.getUint32(i, true) !== 0x02014b50) invalid()
    const len = dir.getUint16(i + 28, true)
    const next = i + 46 + len + dir.getUint16(i + 30, true) + dir.getUint16(i + 32, true)
    if (next > size || len > 2048) invalid()
    const name = decoder
      .decode(new Uint8Array(dir.buffer, i + 46, len))
      .replaceAll('\\', '/')
      .replace(/^\/+|^(\.\/)+/g, '')
    if (name.split('/').includes('..') || /[\p{Cc}:]/u.test(name)) invalid()
    const key = name.toLowerCase()
    if (entries.has(key)) invalid()
    entries.set(key, {
      name,
      key,
      encrypted: dir.getUint16(i + 8, true) & 1,
      method: dir.getUint16(i + 10, true),
      crc: dir.getUint32(i + 16, true),
      compressed: dir.getUint32(i + 20, true),
      bytes: dir.getUint32(i + 24, true),
      offset: dir.getUint32(i + 42, true),
      end: start,
    })
    i = next
  }
  return entries
}

const crcTable = Uint32Array.from({ length: 256 }, (_, c) => {
  for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
  return c
})

export function crc32(bytes, previous = 0) {
  let crc = ~previous
  for (let i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255]
  return ~crc >>> 0
}

// Cap the output of each push as well as the total. Trusting only the
// declared length permits a malformed DEFLATE stream to exhaust memory.
export async function readEntry(file, entry, consume) {
  const { offset, compressed, method, bytes } = entry
  const header = await slice(file, offset, 30)
  if (
    entry.encrypted ||
    header.getUint32(0, true) !== 0x04034b50 ||
    header.getUint16(8, true) !== method ||
    ![0, 8].includes(method)
  )
    invalid()
  const start = offset + 30 + header.getUint16(26, true) + header.getUint16(28, true)
  if (start + compressed > entry.end || (method === 0 && compressed !== bytes)) invalid()
  let total = 0,
    crc = 0
  function accept(part) {
    total += part.length
    if (total > bytes) invalid()
    crc = crc32(part, crc)
    consume(part)
  }
  const inflate = method === 8 && new Inflate(accept)
  for (let n = 0; n < compressed; n += 262144) {
    const chunk = new Uint8Array(
      (await slice(file, start + n, Math.min(compressed - n, 262144))).buffer,
    )
    if (!inflate) accept(chunk)
    else
      for (let i = 0; i < chunk.length; i += 8192) {
        const part = chunk.subarray(i, i + 8192)
        inflate.push(part, n + i + part.length === compressed)
      }
  }
  if (total !== bytes || crc !== entry.crc) invalid()
}
