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
  let x = p.nfcX ?? 0,
    y = p.nfcY ?? 0
  const onBody = (a, b) => external.some((q) => inside(q, a, b))
  const clears = (a, b) => holes.every((h) => !inside(h, a, b) && distance(h, a, b) > r + wall)
  const fits = (a, b) => onBody(a, b) && external.every((h) => distance(h, a, b) > r + wall)
  // Find a starting point that clears the eyelet. Manual moves are always literal.
  if (p.nfcX == null && p.nfcY == null) {
    let score = Infinity
    for (let a = -16; a <= 16; a++)
      for (let b = -24; b <= 24; b++) {
        const cost = (a * a + b * b) * 0.25
        if (cost >= score) continue
        const cx = a * 0.5,
          cy = b * 0.5
        if (!clears(cx, cy) || !onBody(cx, cy)) continue
        const total = cost + (fits(cx, cy) ? 0 : p.nfcBase ? 10 : 1e5)
        if (total < score) {
          score = total
          x = cx
          y = cy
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
  else if (!onBody(x, y) && !(p.nfcBase && external.some(path => distance(path, x, y) <= r * 0.6)))
    reason = 'Acerca el centro del NFC a la pieza para que el soporte quede unido.'
  else if (!fits(x, y)) {
    if (!p.nfcBase) reason = 'Falta borde alrededor del tag. Muévelo o activa «Ampliar la base».'
    else {
      const extended = merge([...external, circle(x, y, r + wall + 0.15)]).filter((h) => area(h) > 0)
      if (extended.length !== 1) reason = 'La base quedaría separada. Acerca el tag al centro.'
      else {
        base = extended.concat(holes)
        expanded = true
      }
    }
  }
  const meta = { x, y, r, from, to, limits, expanded, internal, valid: !reason, reason }
  // Circumscribe a regular polygon, keeping at least the requested opening.
  const ring = Array.from({ length: 96 }, (_, k) => {
    const t = (k * Math.PI) / 48,
      d = (r + 0.001) / Math.cos(Math.PI / 96)
    return { X: Math.round(U * (x + d * Math.cos(t))), Y: Math.round(U * (y + d * Math.sin(t))) }
  })
  return { base, ring, meta }
}
