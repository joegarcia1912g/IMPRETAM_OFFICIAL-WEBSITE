import Clipper from 'clipper-lib'
import { quantize } from '../color-quantizer/index.js'
import { readPixels } from '../svg-to-3d/input.js'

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

function contours(paths, gap) {
  const clip = new Clipper.Clipper()
  clip.StrictlySimple = true
  clip.AddPaths(paths, Clipper.PolyType.ptSubject, true)
  const rings = [],
    out = []
  const fill = Clipper.PolyFillType.pftNonZero
  clip.Execute(Clipper.ClipType.ctUnion, rings, fill, fill)
  const offset = new Clipper.ClipperOffset()
  offset.AddPaths(rings, Clipper.JoinType.jtMiter, Clipper.EndType.etClosedPolygon)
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
export function vectorize({ svg, arte, resolucion, colores, tamano, separacion }) {
  const source = arte ? readPixels(arte) : sample(svg)
  const ratio = Math.min(1, Number(resolucion) / Math.max(source.width, source.height))
  const width = Math.max(1, Math.round(source.width * ratio)),
    height = Math.max(1, Math.round(source.height * ratio))
  const scale = tamano / Math.max(source.width, source.height)
  const w = source.width * scale,
    h = source.height * scale
  const step = Math.min(w / width, h / height)
  if (step - separacion < 0.15) throw Error('Aumenta el tamaño del dibujo o reduce la separación.')
  const { palette, indices, lost } = reduce(source, width, height, colores)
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
  const layers = paths
    .map((layer, i) => ({ paths: contours(layer, separacion), color: palette[i] }))
    .filter((l) => l.paths.length)
  if (!layers.length)
    throw Error(palette.length ? 'No hay trazos visibles. Sube el detalle o engrosa el dibujo.' : 'No encontramos áreas opacas en el dibujo.')
  const rings = layers.flatMap((l) => l.paths)
  if (rings.length > 150 || rings.reduce((n, path) => n + path.length, 0) > 5000) throw complexity()
  return { layers, lost, width: w, height: h, detail: step - separacion }
}
