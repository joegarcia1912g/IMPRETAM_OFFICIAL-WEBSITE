import Clipper from 'clipper-lib'

export const nfcDefaults = {
  nfc: false,
  nfcDiametro: 20,
  nfcHolgura: 0.2,
  nfcFondo: 0.8,
  nfcBase: true,
  nfcTipo: 'adhesivo',
  nfcX: null,
  nfcY: null,
}
const U = 1000
const area = Clipper.Clipper.Area
const inside = (ring, x, y) => Clipper.Clipper.PointInPolygon({ X: x * U, Y: y * U }, ring) !== 0
function distance(ring, x, y) {
  let best = Infinity,
    prev = ring[ring.length - 1]
  for (const q of ring) {
    const X = prev.X / U,
      Y = prev.Y / U,
      dx = q.X / U - X,
      dy = q.Y / U - Y
    const u = Math.max(0, Math.min(1, ((x - X) * dx + (y - Y) * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, (X + u * dx - x) ** 2 + (Y + u * dy - y) ** 2)
    prev = q
  }
  return Math.sqrt(best)
}
export function pocket(paths, params, merge, circle) {
  const p = { ...nfcDefaults, ...params }
  const external = paths.filter((r) => area(r) > 0),
    holes = paths.filter((r) => area(r) < 0)
  const outlines = Clipper.Clipper.GetBounds(external)
  const limits = [outlines.left / U, outlines.right / U, outlines.top / U, outlines.bottom / U]
  const internal = p.nfcTipo === 'interno'
  const from = internal ? 0.8 : 0,
    to = +(from + p.nfcFondo).toFixed(3)
  const r = +(p.nfcDiametro * 0.5 + p.nfcHolgura).toFixed(3)
  const wall = 1.35
  // Use the original outline, including the eyelet. A new circular pad must
  // never redefine the origin when the user drags it to an edge.
  const centerX = +((limits[0] + limits[1]) / 2).toFixed(3)
  const centerY = +((limits[2] + limits[3]) / 2).toFixed(3)
  let x = p.nfcX ?? centerX,
    y = p.nfcY ?? centerY
  const onBody = (a, b) => external.some((q) => inside(q, a, b))
  const clears = (a, b) => holes.every((h) => !inside(h, a, b) && distance(h, a, b) > r + wall)
  const fits = (a, b) => onBody(a, b) && external.every((h) => distance(h, a, b) > r + wall)
  const connected = (a, b) =>
    onBody(a, b) || (p.nfcBase && external.some((path) => distance(path, a, b) <= r * 0.6))
  const usable = (a, b) => clears(a, b) && (p.nfcBase ? connected(a, b) : fits(a, b))
  let adjusted = false
  // An automatic centre can coincide with a hole, notably on pet tags.
  // Search outwards only in that case. Never alter a manual coordinate.
  if (p.nfcX == null && p.nfcY == null && r > 0 && r <= 25 && !usable(x, y)) {
    const inset = p.nfcBase ? -r * 0.6 : r + wall
    const spanX = (limits[1] - limits[0]) / 2 - inset
    const spanY = (limits[3] - limits[2]) / 2 - inset
    if (spanX > 0 && spanY > 0) {
      const max = Math.min(40, Math.hypot(spanX, spanY))
      search: for (let d = 0.5; d <= max; d += 0.5) {
        const count = 4 * Math.ceil(Math.PI * d)
        for (let i = 0; i < count; i++) {
          const angle = (i * Math.PI * 2) / count
          const dx = d * Math.sin(angle),
            dy = -d * Math.cos(angle)
          if (Math.abs(dx) > spanX || Math.abs(dy) > spanY) continue
          const cx = +(centerX + dx).toFixed(3),
            cy = +(centerY + dy).toFixed(3)
          if (!usable(cx, cy)) continue
          x = cx
          y = cy
          adjusted = true
          break search
        }
      }
    }
  }
  let reason = '',
    expanded = false,
    base = paths
  if (![x, y, r, to].every(Number.isFinite) || r < 3 || r > 25 || to <= from)
    reason = 'Revisa las medidas del tag NFC.'
  else if (p.espesor - to < 0.799)
    reason = 'Sube el grosor de la base a ' + (to + 0.8).toFixed(2) + ' mm o reduce la profundidad.'
  else if (!clears(x, y))
    reason = 'El tag invade el espacio de la argolla. Aléjalo o aumenta el tamaño del llavero.'
  // A manual offset may extend beyond the silhouette if the enlarged pad
  // still overlaps it substantially. Never bridge a gap or close an eyelet.
  else if (!connected(x, y))
    reason = 'Acerca el centro del NFC a la pieza para que el soporte quede unido.'
  else if (!fits(x, y)) {
    if (!p.nfcBase) reason = 'Falta borde alrededor del tag. Muévelo o activa «Ampliar la base».'
    else {
      const extended = merge([...external, circle(x, y, r + wall + 0.15)]).filter(
        (h) => area(h) > 0,
      )
      if (extended.length !== 1) reason = 'La base quedaría separada. Acerca el tag al centro.'
      else {
        base = extended.concat(holes)
        expanded = true
      }
    }
  }
  const meta = {
    x,
    y,
    centerX,
    centerY,
    adjusted,
    r,
    from,
    to,
    limits,
    expanded,
    internal,
    valid: !reason,
    reason,
  }
  // Circumscribe a regular polygon, keeping at least the requested opening.
  const ring = Array.from({ length: 96 }, (_, k) => {
    const t = (k * Math.PI) / 48,
      d = (r + 0.001) / Math.cos(Math.PI / 96)
    return { X: Math.round(U * (x + d * Math.cos(t))), Y: Math.round(U * (y + d * Math.sin(t))) }
  })
  return { base, ring, meta }
}
