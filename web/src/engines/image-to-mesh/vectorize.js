import Clipper from 'clipper-lib'
import { quantize } from '../color-quantizer/index.js'
import { readPixels } from '../svg-to-3d/input.js'
import { vectorRelief } from '../svg-to-3d/relief.js'

// An original, editable sample. No external artwork or image requests.
function sample(svg) {
  const width = 96,
    height = 68
  const rgba = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (svg) {
        // Three faces of an isometric sign. Repeated from the example in examples/studio.
        const dx = Math.abs(x + 0.5 - 48),
          dy = y + 0.5
        if (dx < 30 && dy >= 4 + dx / 2 && dy < 64 - dx / 2) {
          rgba.set(
            dy < 34 - dx / 2
              ? [255, 215, 114, 255]
              : x < 48
                ? [71, 220, 193, 255]
                : [242, 114, 102, 255],
            4 * (x + y * width),
          )
        }
        continue
      }
      const hill = y > 0.78 * Math.abs(x - 32) + 18
      const ridge = y > 0.85 * Math.abs(x - 70) + 24
      const sun = (x - 68) ** 2 + (y - 16) ** 2 < 12 ** 2
      if (y < 63 && x > 3 && x < 92 && (hill || ridge || sun))
        rgba.set(
          ridge ? [16, 73, 87, 255] : hill ? [31, 180, 157, 255] : [255, 151, 49, 255],
          4 * (x + y * width),
        )
    }
  return { width, height, rgba }
}
const complexity = () =>
  Error(
    'Demasiados detalles. Reduce la resolución o usa una imagen con áreas de color más grandes.',
  )

// The decoder returns a fresh buffer. Erase only opaque pixels connected to a
// dominant border color. Comparing every pixel to that fixed reference prevents
// a slow gradient from carrying the flood through an entire illustration.
function clearBackground({ width, height, rgba }, threshold) {
  const border = []
  let perimeter = 0
  function visitBorder(n) {
    perimeter++
    if (rgba[n * 4 + 3] >= 128) border.push(n)
  }
  for (let x = 0; x < width; x++) {
    visitBorder(x)
    if (height > 1) visitBorder(x + (height - 1) * width)
  }
  for (let y = 1; y < height - 1; y++) {
    visitBorder(y * width)
    if (width > 1) visitBorder(y * width + width - 1)
  }
  // Preserve images where most edges are already transparent.
  if (border.length < perimeter * 0.6) return 0
  const reference = [0, 1, 2].map(
    (c) => border.map((n) => rgba[n * 4 + c]).sort((a, b) => a - b)[Math.floor(border.length / 2)],
  )
  const matches = (n) =>
    reference.every((value, c) => Math.abs(rgba[n * 4 + c] - value) <= threshold)
  const seeds = border.filter(matches)
  if (seeds.length < perimeter * 0.6)
    throw Error('El borde tiene varios colores. Prueba con tonos similares o conserva el fondo.')
  const queue = new Uint32Array(width * height)
  let count = 0
  function add(n) {
    if (rgba[n * 4 + 3] < 128 || !matches(n)) return
    rgba[n * 4 + 3] = 0
    queue[count++] = n
  }
  seeds.forEach(add)
  for (let i = 0; i < count; i++) {
    const n = queue[i]
    if (n % width) add(n - 1)
    if (n % width < width - 1) add(n + 1)
    if (n >= width) add(n - width)
    if (n + width < queue.length) add(n + width)
  }
  return count
}

// Before offsetting, adjacent regions share corners on the same raster grid.
// Trim each right angle by an equal distance on its two edges to keep the
// shared boundary aligned. Never reach half a pixel, even on thin stems.
function bevel(ring, trim) {
  const outline = []
  for (let i = 0; i < ring.length; i++) {
    const { X, Y } = ring[i]
    for (const j of [i + ring.length - 1, i + 1]) {
      const to = ring[j % ring.length]
      outline.push({ X: X + Math.sign(to.X - X) * trim, Y: Y + Math.sign(to.Y - Y) * trim })
    }
  }
  return outline
}

function contours(paths, gap, trim) {
  const clip = new Clipper.Clipper()
  clip.StrictlySimple = true
  clip.AddPaths(paths, Clipper.PolyType.ptSubject, true)
  const rings = [],
    out = []
  const fill = Clipper.PolyFillType.pftNonZero
  clip.Execute(Clipper.ClipType.ctUnion, rings, fill, fill)
  const offset = new Clipper.ClipperOffset()
  const edges = trim ? rings.map((ring) => bevel(ring, trim)) : rings
  offset.AddPaths(edges, Clipper.JoinType.jtMiter, Clipper.EndType.etClosedPolygon)
  offset.Execute(out, -Math.round(gap * 500))
  return out
}

// Preserve flat colors rather than blending adjacent filaments. Vote by the
// exact covered area in the source grid. Break ties in favour of small motifs.
function reduce(source, width, height, colores) {
  const { palette, indices: raw } = quantize(source.rgba, colores)
  if (width === source.width && height === source.height)
    return { palette, indices: raw, lost: false }
  const freq = new Uint32Array(256),
    result = new Uint32Array(256)
  for (const k of raw) freq[k]++
  const indices = new Uint8Array(width * height)
  const votes = new Uint32Array(256)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const left = x * source.width,
        right = left + source.width
      const top = y * source.height,
        bottom = top + source.height
      votes.fill(0)
      let best = 255
      for (let j = Math.floor(top / height); j * height < bottom; j++) {
        const dy = Math.min(bottom, (j + 1) * height) - Math.max(top, j * height)
        for (let i = Math.floor(left / width); i * width < right; i++) {
          const dx = Math.min(right, (i + 1) * width) - Math.max(left, i * width)
          const k = raw[j * source.width + i]
          votes[k] += dx * dy
          if (
            votes[k] > votes[best] ||
            (votes[k] === votes[best] && k !== 255 && (best === 255 || freq[k] < freq[best]))
          )
            best = k
        }
      }
      indices[y * width + x] = best
      result[best]++
    }
  const lost = palette.some((_, k) => result[k] * raw.length < 0.65 * freq[k] * indices.length)
  return { palette, indices, lost }
}

// Collapse consecutive cells before union. Integer micrometres match the relief builder.
export function vectorize({
  svg,
  arte,
  trazado,
  resolucion,
  colores,
  tamano,
  separacion,
  recorte,
  contorno,
}) {
  const source = arte ? readPixels(arte) : sample(svg)
  if (svg && source.drawing && trazado !== 'pixeles') {
    try {
      const result = vectorRelief(source.drawing, tamano, colores, separacion, contours)
      if (result) return result
    } catch {
      // The worker still has a bounded preview if polygon clipping failed.
    }
  }
  const threshold = recorte === 'suave' ? 14 : recorte === 'amplio' ? 42 : 0
  const removedPixels = !svg && threshold ? clearBackground(source, threshold) : 0
  const ratio = Math.min(1, Number(resolucion) / Math.max(source.width, source.height))
  const width = Math.max(1, Math.round(source.width * ratio)),
    height = Math.max(1, Math.round(source.height * ratio))
  const scale = tamano / Math.max(source.width, source.height)
  const w = source.width * scale,
    h = source.height * scale
  const step = Math.min(w / width, h / height)
  if (step - separacion < 0.15 - 1e-8) {
    const minimum = Math.ceil((separacion + 0.15) * tamano / step - 1e-8)
    throw Error(minimum <= 150
      ? `Aumenta el tamaño del dibujo a ${minimum} mm o más, o baja el detalle o la separación.`
      : 'El dibujo es muy estrecho. Reduce el detalle o la separación, o recorta la imagen.')
  }
  const { palette, indices, lost } = reduce(source, width, height, colores)
  if (removedPixels && !palette.length)
    throw Error('El recorte quitaría toda la imagen. Elige «Conservar el fondo».')
  const paths = palette.map(() => [])
  const X = (x) => Math.round((x / width - 0.5) * w * 1000)
  const Y = (y) => Math.round((0.5 - y / height) * h * 1000)
  let runs = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width;) {
      const start = x,
        k = indices[y * width + x++]
      while (x < width && indices[y * width + x] === k) x++
      if (k === 255) continue
      if (++runs > 1500) throw complexity()
      paths[k].push([
        { X: X(start), Y: Y(y + 1) },
        { X: X(x), Y: Y(y + 1) },
        { X: X(x), Y: Y(y) },
        { X: X(start), Y: Y(y) },
      ])
    }
  }
  const trim = !svg && contorno === 'suavizar' ? Math.min(850, Math.floor(step * 450)) : 0
  const layers = paths
    .map((layer, i) => ({ paths: contours(layer, separacion, trim), color: palette[i] }))
    .filter((l) => l.paths.length)
  if (!layers.length)
    throw Error(
      palette.length
        ? 'No hay trazos visibles. Sube el detalle o engrosa el dibujo.'
        : 'No encontramos áreas opacas en el dibujo.',
    )
  const rings = layers.flatMap((l) => l.paths)
  if (rings.length > 150 || rings.reduce((n, path) => n + path.length, 0) > 5000) throw complexity()
  return {
    layers, lost: lost || layers.length < palette.length, width: w, height: h, detail: step - separacion,
    removedPixels, fallback: !!(svg && arte && trazado !== 'pixeles'),
  }
}
