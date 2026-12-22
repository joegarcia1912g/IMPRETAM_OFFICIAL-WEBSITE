import { choice, color, group, meshBuilder, model, range, rounded } from './shapes.js'

// Dimensions in mm. Both clickers are laid out upside down: the plate and
// buttons rest flat on the bed and neither socket needs a bridge or support.
const circle = (r, x = 0, y = 0, n = 96, waves = 0) =>
  Array.from({ length: n }, (_, j) => {
    const a = (Math.PI * 2 * j) / n
    const radius = r - 0.45 * (1 - Math.cos(waves * a))
    return [x + radius * Math.cos(a), y + radius * Math.sin(a)]
  })

function join(g, loops) {
  for (let j = 1; j < loops.length; j++) g.strip(loops[j - 1], loops[j])
}

// A shallow dovetail captures both the concentric rings and the sliding puck.
// The 1.6 mm step over 2 mm of height keeps the overhang below 45 degrees.
// The first layer has extra clearance to mitigate elephant's foot.
const track = [
  [0, 0],
  [0.4, 0],
  [1.2, 0],
  [3.2, 1.6],
  [4, 1.6],
  [6, 0],
  [7.2, 0],
]

function orbit(p) {
  const rings = []
  const width = (p.diametro / 2 - 5) / p.aros
  const palette = [p.primario, p.secundario, p.acento]
  const n = p.ondas * 12
  for (let j = 0; j < p.aros; j++) {
    const g = meshBuilder()
    const inner = 5 + j * width
    const outer = inner + width
    const rim = j === p.aros - 1
    const outside = track.map(([z, step]) => {
      const r = rim ? outer : outer + step - p.holgura / 2
      return g.loop(circle(r - (z ? 0 : 0.25), 0, 0, n, rim ? p.ondas : 0), z)
    })
    const inside = track.map(([z, step]) => {
      const r = j === 0 ? inner : inner + step + p.holgura / 2
      // Keep the nominal radial gap as the neighboring polygon turns.
      return g.loop(circle((r + (z ? 0 : 0.25)) / Math.cos(Math.PI / n), 0, 0, n), z)
    })
    const groove = (r, z) => g.loop(circle(r, 0, 0, n), z)
    const middle = (inner + outer) / 2
    join(g, [
      ...outside,
      groove(middle + 0.65, 7.2),
      groove(middle, 6.7),
      groove(middle - 0.65, 7.2),
      ...inside.reverse(),
      outside[0],
    ])
    rings.push(g.finish('Aro ' + (j + 1), palette[j % palette.length]))
  }
  return group(...rings)
}

function slider(p) {
  const frame = meshBuilder()
  const puck = meshBuilder()
  const r = p.ancho / 2 - 5
  const travel = p.largo - p.ancho
  const outline = (z, bevel) =>
    frame.loop(rounded(p.largo - bevel * 2, p.ancho - bevel * 2, r + 4 - bevel), z)
  const outer = [outline(0, 0.45), outline(0.6, 0), outline(6.6, 0), outline(7.2, 0.45)]
  const slot = track.map(([z, step]) => {
    // Tangent semicircles leave the full clearance even at the two travel stops.
    const radius = (r + step + (z ? 0 : 0.25)) / Math.cos(Math.PI / 96)
    const arc = (side) =>
      Array.from({ length: 48 }, (_, i) => {
        const a = Math.PI * ((i + 0.5) / 48 - 0.5)
        return [side * (travel / 2 + radius * Math.cos(a)), side * radius * Math.sin(a)]
      })
    return frame.loop([...arc(1), ...arc(-1)], z)
  })
  join(frame, outer)
  frame.cap(outer[0], [slot[0]], true)
  frame.cap(outer.at(-1), [slot.at(-1)])
  join(frame, slot.reverse())

  const loop = (radius, z) => puck.loop(circle(radius, -travel / 4), z)
  const wall = track.map(([z, step]) => loop(r + step - p.holgura - (z ? 0 : 0.25), z))
  const top = loop(r - 3, 7.2 + p.relieve)
  const inside = loop(r - 3.6, 6.6 + p.relieve)
  join(puck, [...wall, loop(r - 1.5, 7.2), top, inside])
  puck.fan(wall[0], -travel / 4, 0, 0, true)
  puck.fan(inside, -travel / 4, 0, 6.6 + p.relieve)
  return group(frame.finish('Riel', p.marco), puck.finish('Botón móvil', p.boton))
}

// MX plate mount: 14 mm nominal opening, 1.5 mm clip ledge; leave the
// underside open for the contacts and to release the tabs during disassembly.
function plate(p, centers, keyring, y) {
  const g = meshBuilder()
  const span = centers.at(-1) - centers[0]
  const extra = keyring ? p.orificio + 4 : 0
  const outside = (z) => g.loop(rounded(span + 24 + extra, 24, p.esquina, -extra / 2, y), z)
  const bottom = outside(0)
  const top = outside(p.alto)
  g.strip(bottom, top)
  const cutouts = centers.map((x) => {
    const d = (14 + p.ajuste) / 2
    const square = [
      [x - d, y - d],
      [x + d, y - d],
      [x + d, y + d],
      [x - d, y + d],
    ]
    const low = g.loop(square, 0)
    const high = g.loop(square, 1.5)
    g.strip(high, low)
    return { low, high }
  })
  const cavity = rounded(span + 18, 18, 1.5, 0, y)
  const roof = g.loop(cavity, 1.5)
  const rim = g.loop(cavity, p.alto)
  g.strip(rim, roof)
  // Join adjacent sockets with two triangles, then triangulate a single
  // contour. Multiple collinear holes can leave T-junctions in a cap.
  function window(side) {
    const row = cutouts.map((hole) => hole[side])
    for (let j = 1; j < row.length; j++) {
      const [, a, d] = row[j - 1]
      const [b, , , c] = row[j]
      const [u, v] = side === 'low' ? [d, b] : [b, d]
      g.face(a, u, c)
      g.face(a, c, v)
    }
    const lower = row.flatMap(([a, b]) => [a, b])
    const upper = row.flatMap(([, , c, d]) => [d, c])
    return lower.concat(upper.reverse())
  }
  g.cap(roof, [window('high')])
  const baseHoles = [window('low')]
  const rimHoles = [rim]
  if (keyring) {
    const bore = circle(p.orificio / (2 * Math.cos(Math.PI / 40)), -12 - extra / 2, y, 40)
    baseHoles.push(g.loop(bore, 0))
    rimHoles.push(g.loop(bore, p.alto))
    g.strip(rimHoles.at(-1), baseHoles.at(-1))
  }
  g.cap(bottom, baseHoles, true)
  g.cap(top, rimHoles)
  return g.finish('Placa para interruptores', p.base)
}

function keycap(p, x, y, index) {
  const g = meshBuilder()
  const outline = (z, inset) => {
    const side = 17 - inset * 2
    const points =
      p.forma === 'redonda' ? circle(side / 2, x, y, 48) : rounded(side, side, 3 - inset, x, y)
    return g.loop(points, z)
  }
  const face = outline(0, 0.65)
  const back = outline(p.grosor, 0.35)
  const socket = (z) => g.loop(circle(2.8, x, y, 48), z)
  const foot = socket(p.grosor)
  const lip = socket(p.grosor + 4)
  join(g, [face, outline(0.7, 0), outline(p.grosor - 0.4, 0), back])
  g.fan(face, x, y, 0, true)
  g.cap(back, [foot])
  g.strip(foot, lip)
  // The horizontal arm is slightly thicker on a traditional MX stem.
  const a = (1.1 + p.cruz) / 2
  const b = (1.3 + p.cruz) / 2
  const d = (4 + p.cruz) / 2
  const cross = [
    [d, b],
    [a, b],
    [a, d],
    [-a, d],
    [-a, b],
    [-d, b],
    [-d, -b],
    [-a, -b],
    [-a, -d],
    [a, -d],
    [a, -b],
    [d, -b],
  ].map(([u, v]) => [x + u, y + v])
  const opening = g.loop(cross, p.grosor + 4)
  const floor = g.loop(cross, p.grosor)
  g.cap(lip, [opening])
  g.strip(opening, floor)
  g.cap(floor)
  return g.finish('Tecla ' + (index + 1), index % 2 ? p.alterna : p.tecla)
}

function clicker(keyring) {
  return model(
    [
      keyring
        ? range('orificio', 'Orificio para la argolla', 5, 4, 8, 0.5)
        : range('teclas', 'Número de teclas', 3, 2, 5, 1, ''),
      choice(
        'forma',
        'Forma de la tecla',
        keyring
          ? { redonda: 'Redonda', cuadrada: 'Cuadrada' }
          : { cuadrada: 'Cuadrada', redonda: 'Redonda' },
      ),
      range('alto', 'Altura de la base', 11, 10, 16),
      range('esquina', 'Radio de esquina', 5, 2, 6),
      range('grosor', 'Grosor de la tecla', 3, 2, 5, 0.2),
      range('ajuste', 'Holgura del interruptor', 0.1, 0, 0.4, 0.05),
      range('cruz', 'Holgura del vástago en cruz', 0.1, 0, 0.3, 0.05),
      color(keyring ? '#5724bd' : '#192d52', 'base', 'Base'),
      color(keyring ? '#ffb523' : '#3ed4c1', 'tecla', 'Tecla'),
      ...(keyring ? [] : [color('#a79cf9', 'alterna', 'Teclas alternas')]),
    ],
    (p) => {
      const count = keyring ? 1 : Math.round(p.teclas)
      const centers = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * 19.05)
      return group(plate(p, centers, keyring, 11), ...centers.map((x, i) => keycap(p, x, -13, i)))
    },
  )
}

const clearance = () => range('holgura', 'Holgura lateral', 0.45, 0.3, 0.7, 0.05)
export const toys = {
  orbita: model(
    [
      range('diametro', 'Diámetro nominal exterior', 72, 60, 98),
      range('aros', 'Número de aros', 4, 3, 5, 1, ''),
      range('ondas', 'Ondas exteriores', 24, 12, 32, 1, ''),
      clearance(),
      color('#6638e9', 'primario', 'Aros 1 y 4'),
      color('#ff9138', 'secundario', 'Aros 2 y 5'),
      color('#f3659a', 'acento', 'Tercer aro'),
    ],
    orbit,
  ),
  riel: model(
    [
      range('largo', 'Longitud', 72, 55, 98),
      range('ancho', 'Ancho', 30, 24, 40),
      range('relieve', 'Altura del botón', 2, 1, 4, 0.2),
      clearance(),
      color('#273468', 'marco', 'Riel'),
      color('#72deac', 'boton', 'Botón'),
    ],
    slider,
  ),
  clicker: clicker(true),
  teclado: clicker(false),
}
