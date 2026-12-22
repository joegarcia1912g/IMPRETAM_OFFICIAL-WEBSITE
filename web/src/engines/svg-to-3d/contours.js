// The project contains only integer coordinates, fill rules and solid colors.
// Coordinates use millionths of the longest side, with the SVG origin at top left.
export const units = 1000000
const limit = 4000
const validNumber = n => Number.isInteger(n) && Math.abs(n) <= 4 * units

export function validDrawing(data) {
  if (!Array.isArray(data) || data.length !== 3) return false
  const [w, h, shapes] = data
  if (!validNumber(w) || !validNumber(h) || Math.max(w, h) !== units || Math.min(w, h) < 1000)
    return false
  let count = 0
  return Array.isArray(shapes) && shapes.length > 0 && shapes.length <= 64 && shapes.every(shape =>
    Array.isArray(shape) && shape.length === 3 &&
    typeof shape[0] === 'string' && /^#[a-f0-9]{6}$/.test(shape[0]) &&
    typeof shape[1] === 'boolean' && Array.isArray(shape[2]) && shape[2].length > 0 &&
    shape[2].every(path => Array.isArray(path) && path.length >= 6 && path.length % 2 === 0 &&
      (count += path.length / 2) <= limit && path.every(validNumber)))
}

// Use SVGLoader's transformed curves. Check both quarters as well as the
// midpoint so an S-shaped cubic is not mistaken for a straight line.
export function flatten(paths, [x, y, width, height]) {
  const scale = units / Math.max(width, height)
  const shapes = []
  let count = 0
  for (const path of paths) {
    const style = path.userData.style
    if (style.stroke && style.stroke !== 'none') return null
    if (style.fill === 'none') continue
    if ((style.opacity ?? 1) !== 1 || (style.fillOpacity ?? 1) !== 1) return null
    const rings = []
    for (const subpath of path.subPaths) {
      if (!subpath.curves.length) continue
      const ring = []
      function append(p) {
        if (++count > limit) throw Error('Demasiados puntos para el trazado directo.')
        ring.push(Math.round((p.x - x) * scale), Math.round((p.y - y) * scale))
      }
      function segment(curve, t0, t1, a, b, depth) {
        if (!curve.isLineCurve && depth < 12) {
          for (const f of [0.5, 0.25, 0.75]) {
            const p = curve.getPoint(t0 + f * (t1 - t0))
            if (Math.hypot(p.x - a.x - (b.x - a.x) * f, p.y - a.y - (b.y - a.y) * f) * scale > 100) {
              const tm = (t0 + t1) / 2, m = curve.getPoint(tm)
              segment(curve, t0, tm, a, m, depth + 1)
              segment(curve, tm, t1, m, b, depth + 1)
              return
            }
          }
        }
        append(b)
      }
      append(subpath.curves[0].getPoint(0))
      for (const c of subpath.curves) segment(c, 0, 1, c.getPoint(0), c.getPoint(1), 0)
      if (ring.length >= 6) rings.push(ring)
    }
    if (rings.length) shapes.push(['#' + path.color.getHexString(), style.fillRule === 'evenodd', rings])
  }
  const result = [Math.round(width * scale), Math.round(height * scale), shapes]
  return validDrawing(result) ? result : null
}
