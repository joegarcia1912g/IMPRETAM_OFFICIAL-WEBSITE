import Clipper from 'clipper-lib'
import { quantize } from '../color-quantizer/index.js'
import { readPixels } from '../svg-to-3d/input.js'

// An original, editable sample. No external artwork or image requests.
function sample() {
  const width = 96,
    height = 68
  const rgba = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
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

// Collapse consecutive cells before union. Integer micrometres match the relief builder.
export function vectorize({ arte, resolucion, colores, tamano, separacion }) {
  const source = arte ? readPixels(arte) : sample()
  const ratio = Math.min(1, Number(resolucion) / Math.max(source.width, source.height))
  const width = Math.max(1, Math.round(source.width * ratio)),
    height = Math.max(1, Math.round(source.height * ratio))
  const scale = tamano / Math.max(source.width, source.height)
  const w = source.width * scale,
    h = source.height * scale
  const step = Math.min(w / width, h / height)
  if (step - separacion < 0.15) throw Error('Aumenta el tamaño del dibujo o reduce la separación.')
  const data = new Uint8ClampedArray(4 * width * height)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i =
        4 *
        (Math.floor(((y + 0.5) * source.height) / height) * source.width +
          Math.floor(((x + 0.5) * source.width) / width))
      data.set(source.rgba.subarray(i, i + 4), 4 * (y * width + x))
    }
  const { palette, indices } = quantize(data, colores)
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
  if (!layers.length) throw Error('No encontramos áreas opacas en el dibujo.')
  const rings = layers.flatMap((l) => l.paths)
  if (rings.length > 150 || rings.reduce((n, path) => n + path.length, 0) > 5000) throw complexity()
  return { layers, width: w, height: h, detail: step - separacion }
}
