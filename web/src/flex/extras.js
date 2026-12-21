import { joints } from './joints.js'
function single(body, message) {
  const parts = body.decompose().sort((a, b) => b.volume() - a.volume())
  if (!parts.length || parts.slice(1).some((p) => Math.abs(p.volume()) > 0.2)) throw Error(message)
  return parts[0]
}
function slicer(M, z0, h, r, turns, gap) {
  const count = Math.ceil(64 * turns)
  const v = [],
    f = []
  for (let n = 0; n <= count; n++) {
    const a = (2 * Math.PI * turns * n) / count,
      z = z0 + (n * h) / count
    for (const [s, t] of [
      [0.12, 0],
      [r, 0],
      [r, gap],
      [0.12, gap],
    ])
      v.push(s * Math.cos(a), s * Math.sin(a), z + t)
    if (n > 0)
      for (let j = 0; j < 4; j++) {
        const u = (n - 1) * 4 + j,
          w = (n - 1) * 4 + ((j + 1) % 4)
        f.push(u, u + 4, w, w, u + 4, w + 4)
      }
  }
  const e = count * 4
  f.push(0, 1, 2, 0, 2, 3, e, e + 2, e + 1, e, e + 3, e + 2)
  return new M.Manifold(
    new M.Mesh({ numProp: 3, vertProperties: new Float32Array(v), triVerts: new Uint32Array(f) }),
  )
}
export function coil(M, solid, opt) {
  const { min, max } = solid.boundingBox(),
    [w, d, h] = max.map((x, i) => x - min[i])
  const { turns, gap, wall } = opt
  if ((h * 0.68) / turns - gap < 1.45 || Math.min(w, d, h) < wall * 5)
    throw Error('Falta espacio para las espiras. Reduce las vueltas o aumenta el tamaño.')
  const r = Math.hypot(w, d)
  const inner = solid
    .translate(0, 0, -h / 2)
    .scale([1 - (2 * wall) / w, 1 - (2 * wall) / d, 1 - (2 * wall) / h])
    .translate(0, 0, h / 2)
  const shell = solid.subtract(inner)
  const sweep = slicer(M, h * 0.16, h * 0.68, r, turns, gap)
  const part = single(
    shell.subtract(sweep),
    'El resorte se separa en varias partes. Prueba un cuerpo redondeado y macizo.',
  )
  if ((shell.volume() - part.volume()) / shell.volume() < 0.013)
    throw Error('El corte es insuficiente. Centra la pieza o cambia el eje vertical.')
  return {
    parts: [part],
    warnings: ['El espesor varía con el contorno. Revisa los puentes y las espiras en tu laminador.'],
  }
}
export function twist(M, solid, opt) {
  const S = M.Manifold,
    C = M.CrossSection,
    { min, max } = solid.boundingBox()
  const [w, d, h] = max.map((x, i) => x - min[i]),
    r = Math.min(w, d) * 0.312
  if (r < 7 || h < 10) throw Error('Amplía el objeto para poder encajar las aletas.')
  const { fins, angle, gap } = opt
  const cut = solid
    .trimByPlane([0, 0, 1], h * 0.12)
    .trimByPlane([0, 0, -1], -h * 0.88)
    .translate(0, 0, -h * 0.12)
  const height = h * 0.76
  const sections = [C.circle(0.52 * r, 48)]
  for (let i = 0; i < fins; i++) {
    const a = (Math.PI * 0.38) / fins
    sections.push(
      new C([
        [
          [0, 0],
          [r * Math.cos(a), -r * Math.sin(a)],
          [r, 0],
          [r * Math.cos(a), r * Math.sin(a)],
        ],
      ]).rotate((i * 360) / fins),
    )
  }
  const profile = C.union(sections)
  const gapXY = gap * Math.hypot(1, (r * angle * Math.PI) / 180 / height)
  const cutter = (p) =>
    S.extrude(p, height + 2, Math.max(32, Math.ceil(angle / 2)), angle).translate(0, 0, -1)
  const core = cutter(profile),
    hole = cutter(profile.offset(gapXY, 'Round', 2, 24))
  const msg = 'La carcasa queda separada. Usa una forma compacta sin huecos y aumenta el tamaño.'
  const parts = [single(cut.intersect(core), msg), single(cut.subtract(hole), msg)]
  if (parts[0].volume() <= 1 || parts[1].volume() <= 1) throw Error(msg)
  return {
    parts,
    twistRate: angle / (height + 2),
    warnings: [
      'Se recortan los extremos para dejar libre el eje helicoidal. Las dos piezas se separan al girarlas.',
    ],
  }
}
// Shared by the editor and the worker. Coordinates are in the body frame, before
// adding limbs; moving an extremity never shifts another marker.
export function anchors({ min, max }, opt = {}) {
  const [w, d, h] = max.map((x, i) => x - min[i])
  const cx = (min[0] + max[0]) / 2,
    cy = (min[1] + max[1]) / 2
  const hip = Math.min(w * 0.45, Math.max(13, Math.min(w * 0.235, 27)))
  const number = (value, fallback) => (Number.isFinite(value) ? value : fallback)
  const links = number(opt.links, 2)
  return [180, 0, -90, -90].map((angle, i) => {
    const arm = i < 2,
      edit = opt.limbs?.[i] || {}
    const shoulder = number(edit.height, Math.min(35, h * 0.46))
    return {
      x: number(edit.x, cx + (i % 2 ? 1 : -1) * (arm ? w * 0.38 : hip)),
      y: number(edit.y, cy - (arm ? 0 : d * 0.25)),
      angle: number(edit.angle, angle),
      height: arm ? Math.max(5, Math.min(h - 1, shoulder)) : 0,
      links: arm ? 0 : Math.max(1, Math.min(8, Math.round(number(edit.links, links)))),
      enabled: edit.enabled !== false,
    }
  })
}

export function buddy(M, solid, opt) {
  const S = M.Manifold,
    bounds = solid.boundingBox(),
    { min, max } = bounds
  const [w, d, h] = max.map((x, i) => x - min[i])
  const mounts = anchors(bounds, opt)
  const parts = [],
    pivots = [],
    chains = [[], []],
    warnings = []
  const ball = (x, y, z, a, b = a, c = b) => S.sphere(1, 24).scale([a, b, c]).translate(x, y, z)
  const link = (a, b) => S.hull([ball(...a), ball(...b)])
  const flat = (m) => m.trimByPlane([0, 0, 1], 0)
  if (Math.min(w, d) < 12 || h < 6) {
    throw Error(
      'Aumenta la escala del cuerpo de Buddy hasta tener al menos 12 mm de ancho y fondo y 6 mm de altura.',
    )
  }

  function arm(shoulder, wrist, left) {
    // Make the palm and fingers on the bed first, before transforming in XY.
    const root = [0, 0, shoulder, 4.9]
    const mid = [1 + wrist / 2, -1, shoulder * 0.55 + 2, 4.35]
    const joint = [wrist, -3, 4, 4.45]
    const palm = [wrist + 5, -3, 2, 6.7, 7.7, 4.2]
    const fingers = [
      [1.5, -8.3, 9, -14],
      [7, -8.2, 16, -10.8],
      [9, -3.5, 19, -4.1],
      [8, 1.5, 16, 4.3],
    ]
    const m = flat(
      S.union([
        link(root, mid),
        link(mid, joint),
        link(joint, palm),
        ...fingers.map(([x, y, tx, ty]) => link([wrist + x, y, 2.1, 2.8], [wrist + tx, ty, 1.55, 2.35])),
      ]),
    )
    return left ? m.mirror([0, 1, 0]) : m
  }

  // Identical left/right shanks can share a solid even after changing angles.
  const cache = new Map()
  function leg(first, back, links) {
    const key = [first, back, links].join(',')
    if (cache.has(key)) return cache.get(key)
    const distal = first + 18 * links
    const sole = S.revolve(
      [
        [
          [0, 0],
          [9.7, 0],
          [10.5, 0.8],
          [10.5, 2.4],
          [9.6, 3.3],
          [0, 3.3],
        ],
      ],
      48,
    )
      .rotate(0, 90, 0)
      .scale([1, 1, 1.53])
      .translate(distal + 8, 0, 11.5)
    const shoe = S.hull([
      ball(distal + 2, 0, 6, 8, 10, 11),
      ball(distal + 4, 0, 17, 5, 9.2, 9.8),
      ball(distal + 8.2, 0, 11.5, 1.8, 10, 15.6),
    ])
    const shank = link([-back, 0, 4.2, 7.2, 7.2, 7.4], [distal, 0, 4.2, 7.2, 7.2, 7.4])
    const shape = flat(S.union([shank, shoe, sole]))
    const box = shape.boundingBox()
    const positions = Array.from(
      { length: links },
      (_, j) => (first + 18 * j - box.min[0]) / (box.max[0] - box.min[0]),
    )
    const chain = joints(M, shape, { positions, radius: 3.25, gap: opt.gap })
    cache.set(key, chain)
    return chain
  }

  const names = ['El brazo izquierdo', 'El brazo derecho', 'La pierna izquierda', 'La pierna derecha']
  const fixed = [solid]
  for (const [i, { x, y, angle, height, links, enabled }] of mounts.entries()) {
    if (!enabled) continue
    const radians = (angle * Math.PI) / 180,
      c = Math.cos(radians),
      s = Math.sin(radians)
    const at = (m) => m.rotate(0, 0, angle).translate(x, y, 0)
    const attach = (m) => {
      if (solid.intersect(m).volume() < 0.3) {
        throw Error(
          names[i] +
            ' queda fuera del cuerpo. Acerca su anclaje al centro' +
            (i < 2 ? ' o cambia la altura del hombro.' : '.'),
        )
      }
      fixed.push(m)
    }
    // Keep the hand and first bearing at fixed offsets from their anchors, so
    // a 2 mm drag moves the actual part by 2 mm, even towards the body.
    if (i < 2) {
      attach(at(arm(height, Math.max(12, w * 0.12 + 10), i === 0)))
      continue
    }
    const back = Math.min(d * 0.25, Math.max(0, x * c + y * s))
    const seg = leg(Math.max(16, d * 0.25 + 9), back, links)
    attach(at(seg.parts[0]))
    for (let k = 1; k < seg.parts.length; k++) {
      parts.push(at(seg.parts[k]))
      const [px, py, pz] = seg.pivots[k - 1]
      pivots.push([x + c * px - s * py, y + s * px + c * py, pz])
      chains[i - 2].push(parts.length)
    }
  }
  const torso = single(S.union(fixed), 'Alguna extremidad quedó suelta. Acerca los anclajes al cuerpo.')
  if (!parts.length)
    warnings.push('Sin piernas activas, la figura se descarga como una sola pieza fija.')
  return { parts: [torso, ...parts], pivots, chains, anchors: mounts, warnings }
}
