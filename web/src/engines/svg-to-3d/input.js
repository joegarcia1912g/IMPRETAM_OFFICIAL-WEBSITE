import { flatten, validDrawing } from './contours.js'

// Store a small RGBA preview and, when available, bounded numeric outlines.
// No SVG markup, CSS or links are ever saved in a project.
const side = 192
const badPixels = 'La imagen del proyecto está incompleta o tiene dimensiones no válidas.'

export function readPixels(value) {
  if (typeof value !== 'string' || value.length > 8 + (side * side * 4 * 4) / 3)
    throw Error(badPixels)
  let drawing
  const split = value.indexOf('|v1:')
  if (split !== -1) {
    try {
      drawing = JSON.parse(value.slice(split + 4))
    } catch (cause) {
      throw Error(badPixels, { cause })
    }
    if (!validDrawing(drawing)) throw Error(badPixels)
    value = value.slice(0, split)
  }
  const prefix = /^([1-9]\d{0,2}):([1-9]\d{0,2}):/.exec(value)
  if (!prefix) throw Error(badPixels)
  const width = Number(prefix[1]),
    height = Number(prefix[2])
  const count = width * height * 4
  const payload = value.slice(prefix[0].length)
  if (width > side || height > side || payload.length !== 4 * Math.ceil(count / 3))
    throw Error(badPixels)
  let bytes
  try {
    bytes = atob(payload)
  } catch (cause) {
    throw Error(badPixels, { cause })
  }
  if (bytes.length !== count || btoa(bytes) !== payload) throw Error(badPixels)
  const rgba = new Uint8ClampedArray(count)
  for (let i = 0; i < count; i++) rgba[i] = bytes.charCodeAt(i)
  return drawing ? { width, height, rgba, drawing } : { width, height, rgba }
}

function encode(rgba, width, height) {
  let bytes = ''
  for (let n = 0; n < rgba.length; n += 8192)
    bytes += String.fromCharCode(...rgba.subarray(n, n + 8192))
  return width + ':' + height + ':' + btoa(bytes)
}

function fit(width, height, vector, limit = side) {
  const scale = Math.min(vector ? Infinity : 1, limit / Math.max(width, height))
  return [width, height].map((n) => Math.max(1, Math.round(n * scale)))
}

const badRaster = 'Elige una imagen PNG o JPEG válida.'
export function checkSize(width, height) {
  if (!width || !height) throw Error(badRaster)
  if (width > 8192 || height > 8192 || width * height > 16000000)
    throw Error('Reduce la imagen a 16 megapíxeles y 8192 píxeles por eje como máximo.')
}

// Inspect PNG IHDR or JPEG SOF before the browser allocates the decoded bitmap.
// File extensions and the MIME supplied by the OS are not trusted.
export function rasterType(buffer) {
  const view = new DataView(buffer)
  if (buffer.byteLength < 24) throw Error(badRaster)
  if (view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a) {
    if (view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) throw Error(badRaster)
    checkSize(view.getUint32(16), view.getUint32(20))
    for (let p = 8; p + 12 <= buffer.byteLength; p += 12 + view.getUint32(p)) {
      const kind = view.getUint32(p + 4)
      if (kind === 0x6163544c) throw Error('Usa un PNG estático, sin animación.')
      if (kind === 0x49444154) return 'image/png'
    }
  } else if (view.getUint16(0) === 0xffd8) {
    let p = 2
    while (p + 4 <= buffer.byteLength && view.getUint8(p) === 255) {
      while (p < buffer.byteLength && view.getUint8(p) === 255) p++
      if (p + 3 > buffer.byteLength) break
      const code = view.getUint8(p++)
      const length = view.getUint16(p)
      if (length < 2 || p + length > buffer.byteLength || code === 0xda || code === 0xd9) break
      if (code === 0xc0 || code === 0xc1 || code === 0xc2) {
        if (length < 8) break
        checkSize(view.getUint16(p + 5), view.getUint16(p + 3))
        return 'image/jpeg'
      }
      p += length
    }
  }
  throw Error(badRaster)
}

const svgNS = 'http://www.w3.org/2000/svg'
const badSvg =
  'Usa un SVG simple con rellenos o trazos. Convierte texto y símbolos en curvas y quita enlaces, efectos e imágenes externas.'
const geometry = {
  g: [],
  path: ['d'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  line: ['x1', 'x2', 'y1', 'y2'],
  polygon: ['points'],
  polyline: ['points'],
}
const paint = new Set(['fill', 'stroke', 'color'])
const styleRules = {
  'stroke-width': /^[\d.]+(?:px|%)?$/,
  'stroke-linejoin': /^(round|bevel|miter)$/,
  'stroke-linecap': /^(butt|square|round)$/,
  'fill-rule': /^(nonzero|evenodd)$/,
  'fill-opacity': /^[\d.]+%?$/,
  'stroke-opacity': /^[\d.]+%?$/,
  opacity: /^[\d.]+%?$/,
}

function presentation(element, key, value) {
  if (paint.has(key)) {
    if (
      value !== 'none' &&
      (!/^(?:#[0-9a-f]{3,8}|[a-z]+|(?:rgb|hsl)a?\([\d.,%+\- /]+\))$/i.test(value) ||
        !CSS.supports('color', value))
    )
      throw Error(badSvg)
  } else if (!Object.hasOwn(styleRules, key) || !styleRules[key].test(value)) throw Error(badSvg)
  element.setAttribute(key, value)
}

function attributes(source, target, root) {
  let inline
  for (const { name, value: raw } of source.attributes) {
    const value = raw.trim()
    if (root && ['xmlns', 'xmlns:xlink', 'version', 'viewBox', 'width', 'height'].includes(name))
      continue
    if (name === 'id') continue // No IDs or references survive the conversion.
    if (name === 'style') {
      inline = value
    } else if (name === 'transform' && !root) {
      if (
        value.length > 512 ||
        !/^(?:(?:matrix|translate|rotate|scale|skewX|skewY)\s*\([\d.eE, +-]+\)[,\s]*)+$/.test(value)
      )
        throw Error(badSvg)
      target.setAttribute(name, value)
    } else if (!root && geometry[source.localName].includes(name)) {
      const allowed = name === 'd' ? /^[MmZzLlHhVvCcSsQqTtAa\d.,+\-eE\s]+$/ : /^[\d.,+\-eE\s%]+$/
      if (!allowed.test(value)) throw Error(badSvg)
      target.setAttribute(name, value)
    } else presentation(target, name, value)
  }
  // Convert a limited set of presentation properties to attributes. Do not copy CSS.
  if (inline)
    for (const pair of inline.split(';')) {
      if (!pair.trim()) continue
      const fields = pair.split(':')
      if (fields.length !== 2) throw Error(badSvg)
      presentation(target, fields[0].trim(), fields[1].trim())
    }
}

async function svgBlob(buffer) {
  let text
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch (cause) {
    throw Error(badSvg, { cause })
  }
  // Discard comments in a single pass, including the common editor signature.
  const parts = []
  let pos = 0
  for (let from = text.indexOf('<!--'); from >= 0; from = text.indexOf('<!--', pos)) {
    const end = text.indexOf('-->', from + 4)
    if (end < 0 || parts.length >= 4000) throw Error(badSvg)
    parts.push(text.slice(pos, from))
    pos = end + 3
  }
  parts.push(text.slice(pos))
  const source = parts.join(' ').replace(/^\s*<\?xml\s[^?]*\?>/i, '')
  // Reject doctypes, entities, processing instructions and excessive complexity
  // before parsing. A fresh tree is the only input to the browser's image decoder.
  if (/[&]|<!|<\?/.test(source) || source.split('<', 4002).length > 4001) throw Error(badSvg)
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
  const svg = doc.documentElement
  if (
    svg.nodeName !== 'svg' ||
    (svg.namespaceURI && svg.namespaceURI !== svgNS) ||
    doc.querySelector('parsererror')
  )
    throw Error(badSvg)
  const viewport = svg.getAttribute('viewBox')
  const box = viewport
    ? viewport
        .trim()
        .split(/[,\s]+/)
        .map(Number)
    : [0, 0, ...['width', 'height'].map((k) => Number(svg.getAttribute(k)?.replace(/px$/, '')))]
  if (
    box.length !== 4 ||
    !box.every((n) => Number.isFinite(n) && Math.abs(n) <= 1e6) ||
    box[2] < 0.001 ||
    box[3] < 0.001
  )
    throw Error('Añade un viewBox o medidas de ancho y alto en píxeles al SVG.')
  const [width, height] = fit(box[2], box[3], true)
  const clean = document.createElementNS(svgNS, 'svg')
  clean.setAttribute('viewBox', box.join(' '))
  clean.setAttribute('width', String(width))
  clean.setAttribute('height', String(height))
  attributes(svg, clean, true)
  function copy(parent, output, depth) {
    if (depth > 24) throw Error(badSvg)
    for (const child of parent.children) {
      const name = child.localName
      if (child.namespaceURI !== svg.namespaceURI || child.prefix) throw Error(badSvg)
      if (
        (name === 'title' || name === 'desc') &&
        !child.children.length &&
        !child.attributes.length
      )
        continue
      if (!Object.hasOwn(geometry, name)) throw Error(badSvg)
      const target = document.createElementNS(svgNS, name)
      attributes(child, target, false)
      if (child.children.length && name !== 'g') throw Error(badSvg)
      copy(child, target, depth + 1)
      output.append(target)
    }
  }
  copy(svg, clean, 0)
  if (!clean.querySelector('path,rect,circle,ellipse,line,polygon,polyline')) throw Error(badSvg)
  const xml = new XMLSerializer().serializeToString(clean)
  const blob = new Blob([xml], { type: 'image/svg+xml' })
  // Use the sanitized tree for both paths. Paint effects, alpha and relative
  // units need the browser renderer. Keep the more expensive parser bounded.
  if (xml.length > 64000 || xml.includes('%') || clean.querySelectorAll('*').length > 96)
    return { blob }
  try {
    const { SVGLoader } = await import('three/examples/jsm/loaders/SVGLoader.js')
    const { Color } = await import('three')
    for (const el of [clean, ...clean.querySelectorAll('*')]) {
      for (const attr of ['opacity', 'fill-opacity'])
        if (el.hasAttribute(attr) && Number(el.getAttribute(attr)) !== 1) return { blob }
      const fill = el.getAttribute('fill')?.toLowerCase()
      if (fill && fill !== 'none' && !/^#(?:[a-f\d]{3}|[a-f\d]{6})$/.test(fill) &&
          !/^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/.test(fill) &&
          !Object.hasOwn(Color.NAMES, fill)) return { blob }
    }
    return { blob, drawing: flatten(new SVGLoader().parse(xml).paths, box) }
  } catch {
    return { blob }
  }
}

export async function readArtwork(file, svgBoolean) {
  if (!file?.size || file.size > (svgBoolean ? 1000000 : 12000000))
    throw Error(svgBoolean ? 'Elige un SVG de hasta 1 MB.' : 'Elige un PNG o JPEG de hasta 12 MB.')
  const buffer = await file.arrayBuffer()
  const { blob, drawing } = svgBoolean
    ? await svgBlob(buffer)
    : { blob: new Blob([buffer], { type: rasterType(buffer) }) }
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    checkSize(img.naturalWidth, img.naturalHeight)
    const [width, height] = fit(img.naturalWidth, img.naturalHeight, svgBoolean, drawing ? 128 : side)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, width, height)
    const raster = encode(ctx.getImageData(0, 0, width, height).data, width, height)
    return drawing ? raster + '|v1:' + JSON.stringify(drawing) : raster
  } catch (cause) {
    throw Error(svgBoolean ? badSvg : badRaster, { cause })
  } finally {
    URL.revokeObjectURL(url)
  }
}
