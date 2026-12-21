import { markBlocks } from './cube-marks.js'

// Adapted from Jan Pieper's Sturdy Infinity Cube, MIT, 2020 and 2021.
// See third-party/licenses/sturdy-infinity-cube.txt and docs/engines/audit-scad.md.
// Positions and twin cone pivots follow the SCAD design. Here the exposed
// supports are split at the block seam and stop one 0.2 mm layer below each link.
export function buildCube(M, params) {
  const { lado: side, separacion: space, holgura: gap } = params
  const S = M.Manifold
  const owned = []
  const keep = (shape) => {
    owned.push(shape)
    return shape
  }
  const move = (shape, delta) => keep(shape.translate(delta))
  const rotate = (shape, angles) => keep(shape.rotate(angles))
  const placed = (shape, origin, rotation) => move(rotate(shape, rotation), origin)
  const combine = (shapes) => keep(S.union(shapes))
  const box = (origin, size) => move(keep(S.cube(size)), origin)
  const save = (shape) => {
    if (shape.isEmpty() || shape.status() !== 'NoError')
      throw Error('Revisa las dimensiones del cubo.')
    const result = shape.getMesh()
    return { pos: result.vertProperties.slice(), ix: result.triVerts.slice() }
  }
  const pitch = side + space
  const half = side / 2
  const quarter = side / 4
  // The 4 x 2 folding pattern connects four pairs below, two across the
  // outside edges and two on top. All link geometry is drawn in local XZ.
  const positions = []
  for (const x of [side - 8.5, 2 * pitch + side - 8.5]) {
    for (const y of [quarter, pitch + quarter])
      positions.push([
        [x, y, 0],
        [0, 0, 0],
      ])
  }
  positions.push(
    [[pitch + side - 8.5, pitch + side, quarter], [90, 0, 0], 'rear'],
    [[pitch + side - 8.5, 0, side - quarter], [-90, 0, 0], 'front'],
    [[quarter, side - 8.5, side], [180, 0, 90], 'top'],
    [[3 * pitch + quarter, side - 8.5, side], [180, 0, 90], 'top'],
  )

  try {
    const corners = []
    for (const x of [0, side])
      for (const y of [0, side])
        for (const z of [0, side]) {
          for (let axis = 0; axis < 3; axis++) {
            corners.push([x, y, z].map((d, i) => (i === axis ? d : d ? side - 2 : 2)))
          }
        }
    const block = keep(S.hull(corners))
    const grid = []
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) grid.push(move(block, [pitch * i, pitch * j, 0]))
    const centers = [4.5, 12.5 + space]
    // Capsule in XZ with a flat opening on the outside of the cut.
    function capsule(radius, margin, open) {
      const points = []
      for (const y of [margin, half - margin]) {
        for (const [k, x] of centers.entries()) {
          for (let j = 0; j <= 20; j++) {
            const angle = Math.PI * (j / 20 + (k === 0 ? 0.5 : -0.5))
            points.push([x + radius * Math.cos(angle), y, 4 + radius * Math.sin(angle)])
          }
          if (open) points.push([x + (k ? radius : -radius), y, -1])
        }
      }
      return keep(S.hull(points))
    }
    const cut = capsule(4 + gap, 0, true)
    const pins = [],
      sockets = []
    for (const x of centers)
      for (const sign of [1, -1]) {
        function cone(depth, radius) {
          const overlap = 0.25
          const taper = radius + overlap / depth
          const cone = keep(S.cylinder(depth + overlap, taper, radius - 1, 40))
          return placed(cone, [x, (sign === 1 ? 0 : half) - sign * overlap, 4], [-90 * sign, 0, 0])
        }
        pins.push(cone(3.9, 2))
        sockets.push(cone(3.9 + gap, 2 + gap))
      }
    const link = keep(S.difference([capsule(4, gap, false), ...sockets]))
    const cuts = [],
      links = [],
      extras = []
    for (const [origin, rotation, face] of positions) {
      const place = (item) => placed(item, origin, rotation)
      links.push(place(link))
      cuts.push(place(cut))
      extras.push(...pins.map(place))
      if (face === 'top') {
        for (const x of [7.5, 9.5 + space])
          extras.push(place(box([x, quarter - 2, 8.2], [0.4, 4, 1])))
      } else if (face) {
        const y = face === 'rear' ? -0.25 : half - gap + 0.2
        for (const x of [0.5, 9 + space])
          extras.push(place(box([x, y, 3.8], [7.5, gap + 0.05, 0.4])))
      }
    }
    cuts.push(...markBlocks(params, box))
    const carved = keep(S.difference([keep(S.compose(grid)), ...cuts]))
    const blocks = keep(combine([carved, ...extras]).simplify(0.001))
    const connectors = keep(S.compose(links))
    if (blocks.minGap(connectors, 1) < 0.18)
      throw Error('Se requiere más espacio para las bisagras.')
    return { blocks: save(blocks), links: save(connectors) }
  } finally {
    for (let i = owned.length - 1; i >= 0; i--) owned[i].delete()
  }
}
