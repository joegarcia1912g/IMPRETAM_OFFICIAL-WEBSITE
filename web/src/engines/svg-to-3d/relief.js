import Clipper from 'clipper-lib'
import { units } from './contours.js'

const { PolyFillType: fill, PolyType: type, ClipType: op } = Clipper

function clip(subject, mask, operation, rule = fill.pftNonZero) {
  const engine = new Clipper.Clipper()
  engine.StrictlySimple = true
  engine.AddPaths(subject, type.ptSubject, true)
  if (mask.length) engine.AddPaths(mask, type.ptClip, true)
  const paths = []
  engine.Execute(operation, paths, rule, fill.pftNonZero)
  if (paths.length > 150 || paths.reduce((sum, ring) => sum + ring.length, 0) > 5000)
    throw Error('Demasiadas intersecciones para el trazado directo.')
  return paths
}

function distance(a, b) {
  let total = 0
  for (const i of [1, 3, 5]) {
    const channel = c => parseInt(c.slice(i, i + 2), 16)
    total += (channel(a) - channel(b)) ** 2
  }
  return total
}

// Apply each object's own fill rule before compositing. Working from front
// to back preserves lower colors through holes without stacking the solids.
export function vectorRelief([w, h, shapes], size, maxColors, separation, contours) {
  const scale = size * 1000 / units
  const point = (x, y) => ({
    X: Math.round((x - w / 2) * scale),
    Y: Math.round((h / 2 - y) * scale),
  })
  const frame = [[point(0, h), point(w, h), point(w, 0), point(0, 0)]]
  const groups = new Map()
  let covered = []
  for (let j = shapes.length - 1; j >= 0; j--) {
    const [color, evenOdd, rings] = shapes[j]
    const paths = rings.map(coords => {
      const ring = []
      for (let i = 0; i < coords.length; i += 2) ring.push(point(coords[i], coords[i + 1]))
      return ring
    })
    const inside = clip(paths, frame, op.ctIntersection, evenOdd ? fill.pftEvenOdd : fill.pftNonZero)
    if (!inside.length) continue
    const visible = covered.length ? clip(inside, covered, op.ctDifference) : inside
    if (!visible.length) continue
    if (!groups.has(color)) groups.set(color, { color, paths: [], area: 0 })
    const group = groups.get(color)
    group.paths.push(...visible)
    for (const ring of visible) group.area += Clipper.Clipper.Area(ring)
    covered = clip(inside, covered, op.ctUnion)
  }

  // Keep exact source colors when possible. If fewer filaments were selected,
  // attach smaller areas to the closest of the largest visible colors.
  const ranked = [...groups.values()].sort((a, b) => b.area - a.area)
  const inks = ranked.slice(0, maxColors)
  for (const { paths, color } of ranked.slice(maxColors)) {
    const closest = inks.reduce((a, b) => distance(a.color, color) <= distance(b.color, color) ? a : b)
    closest.paths.push(...paths)
  }
  const layers = inks.map(({ paths, color }) => ({ color, paths: contours(paths, separation, 0) }))
  const all = layers.flatMap(layer => layer.paths)
  if (!all.length || layers.some(layer => !layer.paths.length) || all.length > 150 ||
      all.reduce((sum, ring) => sum + ring.length, 0) > 5000) return null
  return {
    layers,
    width: w * size / units,
    height: h * size / units,
    vector: true,
    reduced: ranked.length > maxColors,
    removedPixels: 0,
  }
}
