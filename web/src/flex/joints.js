// The joint is a captive spool in a C-shaped bearing, not loose slices.
// Two opposite tapered flanges prevent vertical withdrawal. All dimensions are mm.
function section(plane, x, atY) {
  const rings = plane.slice(x).toPolygons()
  let best,
    score = 0
  let top = -Infinity,
    low = Infinity
  const heights = []
  for (const loop of rings)
    for (let i = 0; i < loop.length; i++) {
      const [a, b] = loop[i],
        [c, d] = loop[(i + 1) % loop.length]
      if (atY == null) {
        top = Math.max(top, -a)
        low = Math.min(low, -a)
      } else if (b < atY !== d < atY) heights.push(-a - ((atY - b) * (c - a)) / (d - b))
    }
  if (atY != null) {
    // At a user-selected point, measure a continuous column through the
    // material. A tall spike elsewhere on the cut cannot make a thin wall fit.
    heights.sort((a, b) => a - b)
    for (let i = 1; i < heights.length; i += 2) {
      if (heights[i] - heights[i - 1] > top - low) {
        low = heights[i - 1]
        top = heights[i]
      }
    }
  }
  if (!(top > low)) return
  // Scan horizontal spans, respecting holes in the contour.
  for (let j = 1; j < 24; j++) {
    const h = low + ((top - low) * j) / 24,
      ys = []
    for (const loop of rings)
      for (let i = 0; i < loop.length; i++) {
        const [a, b] = loop[i],
          [c, d] = loop[(i + 1) % loop.length]
        if (a < -h !== c < -h) ys.push(b + ((-h - a) * (d - b)) / (c - a))
      }
    ys.sort((a, b) => a - b)
    for (let j = 1; j < ys.length; j += 2) {
      const w = ys[j] - ys[j - 1],
        y = atY ?? (ys[j] + ys[j - 1]) / 2
      const margin = Math.min(y - ys[j - 1], ys[j] - y)
      if (margin <= 0) continue
      const grade =
        Math.min(2 * margin, (top - low) * 1.38) / (1 + 0.012 * Math.abs(y) + 0.03 * Math.abs(h - 7))
      if (grade > score) {
        score = grade
        best = { width: w, margin, y, low, top }
      }
    }
  }
  return best
}

// Resolve a cut in the coordinate frame of the selected pivot. Rotating the
// cutters back (instead of every mesh) preserves the original mesh precision.
function segmentAt(parts, x, y, angle) {
  let best
  for (let k = 0; k < parts.length; k++) {
    const body = parts[k],
      { min, max } = body.boundingBox()
    if (x < min[0] || x > max[0] || y < min[1] || y > max[1]) continue
    const sectionPlane = body.translate(-x, -y, 0).rotate(0, 0, -angle).rotate(0, -90, 0)
    const spot = section(sectionPlane, 0, 0)
    if (spot && (!best || spot.top > best.spot.top)) best = { body, index: k, spot }
  }
  return best
}

// The cuts can branch, be inserted between existing bearings or run in
// either direction. Traverse the final connectivity tree from a fixed part.
function animationOrder(edges) {
  const order = [],
    seen = new Set([0])
  for (const parent of seen) {
    edges.forEach(([left, right], joint) => {
      if (left !== parent && right !== parent) return
      const child = left === parent ? right : left
      if (seen.has(child)) return
      order.push({ from: parent, to: child, joint })
      seen.add(child)
    })
  }
  return order
}

export function joints(M, solid, opt) {
  const S = M.Manifold,
    { positions, gap, radius } = opt
  const { min, max } = solid.boundingBox(),
    L = max[0] - min[0]
  const plane = solid.rotate([0, -90, 0])
  const cuts = positions.map((n) => min[0] + n * L)
  const edits = opt.jointEdits ?? []
  const free = edits.some((e) => e && (e.y != null || e.angle != null || e.radius != null))
  const pivots = [],
    radii = [],
    warnings = [],
    parts = [solid],
    edges = []
  const D = Math.max(80, ...max.map((x, i) => x - min[i])) * 3
  for (let k = 0; k < cuts.length; k++) {
    const x = cuts[k],
      name = 'Unión ' + (k + 1)
    const edit = edits[k] ?? {},
      angle = edit.angle ?? 0,
      requested = edit.radius ?? radius
    if (![x, angle, requested, edit.y ?? 0].every(Number.isFinite) || requested < 2.1)
      throw Error(name + ' con valores inválidos.')
    const automatic = edit.y == null ? section(plane, x) : null
    const y = edit.y ?? automatic?.y
    if (y == null) throw Error(name + ' fuera de la figura. Mueve el centro hacia la pieza.')
    const current = free ? segmentAt(parts, x, y, angle) : { body: parts[k], index: k, spot: automatic }
    if (!current)
      throw Error(name + ' fuera de la pieza o sobre otro corte. Pon el centro en una zona sólida.')
    const { body: remaining, index, spot } = current
    if (spot.top - spot.low < 5 || spot.width < 7)
      throw Error(
        name + ' en una zona muy delgada. Muévela hacia el centro de la pieza o aumenta la escala.',
      )
    const rim = 1.38,
      wall = 1.62,
      clear = gap * 1.38 + 0.035
    const maxOuter = rim + clear + wall
    const normal = (angle * Math.PI) / 180,
      cs = Math.cos(normal),
      sn = Math.sin(normal)
    const projection = ([u, v]) => (u - x) * cs + (v - y) * sn
    const otherAxis = ([u, v]) => (v - y) * cs - (u - x) * sn
    let limit = Math.min(x - (cuts[k - 1] ?? min[0]), (cuts[k + 1] ?? max[0]) - x) * 0.5 - 0.85
    let bearingDistance = Infinity
    if (free) {
      limit = Infinity
      for (let j = 0; j < k; j++) {
        const prior = pivots[j],
          outer = radii[j] + maxOuter
        const separation = Math.hypot(x - prior[0], y - prior[1])
        bearingDistance = Math.min(bearingDistance, separation - outer)
        if (!edges[j].includes(index)) continue
        // Keep the entire old collar on one side of the new tapered cut.
        const distance = Math.abs(projection(prior)) - 0.145 * Math.abs(otherAxis(prior)) - gap * 0.61
        if (distance < (outer + 0.35) * Math.hypot(1, 0.145))
          throw Error(name + ' cortaría la bisagra ' + (j + 1) + '. Gira el corte o separa los centros.')
      }
      limit = bearingDistance - Math.max(1.1, gap + 0.5)
    }
    const r = Math.min(requested, Math.min(spot.width * 0.5 + 0.7, limit) - maxOuter)
    if (r < 2.1)
      throw Error(
        name + ' sin espacio suficiente. Separa los cortes, quita una unión o amplía el modelo.',
      )
    if (r < requested - 0.12)
      warnings.push(name + ' ajustada a ' + (r * 2).toFixed(1) + ' mm de diámetro.')
    const F = r + rim,
      R = F + clear + wall,
      H = Math.max(8, Math.min(14, spot.top * 0.7, 2.8 * r + 2)) + spot.low
    if (free && R > spot.margin + 0.75)
      warnings.push(name + ' cerca del borde. El aro sobresale del contorno.')
    const move = (m) => (angle ? m.rotate(0, 0, angle) : m).translate(x, y, 0)
    // Each half has a tapered shoulder so a bent chain doesn't pinch at its outer edges.
    const side = (k) =>
      move(
        S.extrude(
          [
            [
              [k * gap * 0.61, 0],
              [k * (gap * 0.61 + 0.145 * D), -D],
              [k * D, -D],
              [k * D, D],
              [k * (gap * 0.61 + 0.145 * D), D],
            ],
          ].map((t) => (k < 0 ? t.reverse() : t)),
          D,
        ).translate(0, 0, -1),
      )
    const cylinder = (h, q) => S.cylinder(h, q, q, 48)
    const disk = move(cylinder(D, R + gap + 0.03).translate(0, 0, -0.5))
    let left = remaining.intersect(side(-1)).subtract(disk)
    let right = remaining.intersect(side(1))
    const profile = (dr, dz) =>
      S.revolve(
        [
          [
            [0, -dz],
            [F + dr, -dz],
            [F + dr, 0.95],
            [r + dr, 2.55],
            [r + dr, H - 2.55],
            [F + dr, H - 0.95],
            [F + dr, H + dz],
            [0, H + dz],
          ],
        ],
        48,
      )
    const pin = profile(0, 0),
      neck = Math.max(1.08, 0.31 * r)
    const stemLength = Math.min(R + 3.6, bearingDistance + wall * 0.55)
    const stem = S.cube([stemLength - 0.95, neck * 2, H]).translate(-stemLength, -neck, 0)
    const bearing = cylinder(H + 0.15, R)
    const mouth = S.extrude(
      [
        [
          [0, 0],
          [-R - 2, (R + 2) * 0.66],
          [-R - 2, -(R + 2) * 0.66],
        ],
      ],
      H + 2,
    ).translate(0, 0, -0.5)
    // Reduce the diameter above the spool to close the roof with sloping walls.
    const bore = profile(clear, gap + 0.09).add(
      S.cylinder(F + clear, F + clear, 0, 48).translate(0, 0, H + gap + 0.085),
    )
    left = left.add(move(pin.add(stem)))
    right = right.add(move(bearing)).subtract(move(bore.add(mouth)))
    const single = (body, side) => {
      const pieces = body.decompose().sort((a, b) => b.volume() - a.volume())
      if (!pieces.length || pieces[0].volume() < 1) throw Error(name + ' fuera de la pieza.')
      if (pieces.length > 1) {
        if (pieces[1].volume() > 4)
          throw Error(
            name +
              ' deja una parte suelta ' +
              side +
              '. Desplaza la unión unos milímetros o prueba menos cortes.',
          )
        warnings.push(name + ' generó un fragmento aislado menor de 4 mm³ que se descartó.')
      }
      return pieces[0]
    }
    left = single(left, 'a la izquierda')
    right = single(right, 'a la derecha')
    if (left.intersect(right).volume() > 0.0001)
      throw Error(name + ' con interferencia. Aumenta la distancia entre las uniones.')
    if (free) {
      // An insertion can transfer the old joint to the new right segment.
      for (let j = 0; j < k; j++) {
        const end = edges[j].indexOf(index)
        if (end !== -1 && projection(pivots[j]) > 0) edges[j][end] = parts.length
      }
    }
    edges.push([index, parts.length])
    parts[index] = left
    parts.push(right)
    pivots.push([x, y, H / 2])
    radii.push(r)
  }
  return { parts, pivots, radii, warnings, ...(free ? { hierarchy: animationOrder(edges) } : {}) }
}
