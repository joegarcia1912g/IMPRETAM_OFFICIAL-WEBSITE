import { rasterType, checkSize } from '../engines/svg-to-3d/input.js'

// WebP from a phone, screenshot or catalog. Inspect the container before decoding.
export function photoType(buffer) {
  const view = new DataView(buffer)
  if (
    buffer.byteLength < 30 ||
    view.getUint32(0) !== 0x52494646 ||
    view.getUint32(8) !== 0x57454250
  )
    return rasterType(buffer)
  const codec = view.getUint32(12)
  const invalid = 'Utiliza una imagen WebP estática, PNG o JPEG.'
  if (view.getUint32(4, true) + 8 !== buffer.byteLength) throw Error(invalid)
  if (codec === 0x56503858) {
    if (view.getUint8(20) & 2) throw Error(invalid)
    const size = (offset) => 1 + view.getUint16(offset, true) + view.getUint8(offset + 2) * 65536
    checkSize(size(24), size(27))
  } else if (codec === 0x56503820) {
    checkSize(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff)
  } else if (codec === 0x5650384c && view.getUint8(20) === 0x2f) {
    const packed = view.getUint32(21, true)
    checkSize((packed & 0x3fff) + 1, ((packed >>> 14) & 0x3fff) + 1)
  } else throw Error(invalid)
  return 'image/webp'
}

export async function readPhoto(file) {
  if (!file?.size || file.size > 12_000_000) throw Error('Elige una foto de hasta 12 MB.')
  const buffer = await file.arrayBuffer()
  const type = photoType(buffer)
  const bitmap = await createImageBitmap(new Blob([buffer], { type }))
  try {
    checkSize(bitmap.width, bitmap.height)
    const side = 96
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = side
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, side, side)
    const scale = side / Math.max(bitmap.width, bitmap.height)
    const w = Math.round(bitmap.width * scale),
      h = Math.round(bitmap.height * scale)
    ctx.drawImage(bitmap, Math.floor((side - w) / 2), Math.floor((side - h) / 2), w, h)
    return canvas
  } finally {
    bitmap.close()
  }
}

export function modelSearchLinks(query) {
  const term = encodeURIComponent(query.trim().slice(0, 90))
  return {
    maker: 'https://makerworld.com/en/search/models?keyword=' + term,
    printables: 'https://www.printables.com/search/models?q=' + term,
  }
}
