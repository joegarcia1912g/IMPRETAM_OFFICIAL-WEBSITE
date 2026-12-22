import { color, group, meshBuilder, model, range, rounded } from './shapes.js'

const { sin, cos, PI } = Math
const count = (key, label, value, min, max) => range(key, label, value, min, max, 1, '')
const arc = (x, y, radius, from, to, n = 32) =>
  Array.from({ length: n + 1 }, (_, index) => {
    const angle = from + ((to - from) * index) / n
    return [x + radius * cos(angle), y + radius * sin(angle)]
  })

// A bore is measured between the flats of its mesh, not between its vertices.
// Half a step keeps the sides tangent where a semicircle meets a straight slot.
function innerArc(x, y, radius, sides, half = false) {
  const delta = PI / sides
  const r = radius / cos(delta)
  return half
    ? arc(x, y, r, -delta, -PI + delta, sides / 2 - 1)
    : arc(x, y, r, delta, 2 * PI - delta, sides - 1)
}

// Extrude a simple outline. Cap both ends using the exact same rim vertices.
function solid(path, height, name, shade) {
  const g = meshBuilder()
  const base = g.loop(path, 0)
  const top = g.loop(path, height)
  g.cap(base, [], true)
  g.strip(base, top)
  g.cap(top)
  return g.finish(name, shade)
}

// Each arch is a separate part printed flat, with a gap between adjacent arcs.
function rainbow(p) {
  const result = group()
  const gap = p.holgura
  const height = p.patas
  const y = -(height + p.hueco / 2 + p.arcos * p.banda + (p.arcos - 1) * gap) / 2
  const colors = [p.interior, p.centro, p.exterior]
  for (let j = 0; j < p.arcos; j++) {
    const inner = p.hueco / 2 + j * (p.banda + gap)
    const outer = inner + p.banda
    const path = [
      [outer, y],
      ...arc(0, y + height, outer, 0, PI, 64),
      [-outer, y],
      [-inner, y],
      ...arc(0, y + height, inner, PI, 0, 64),
      [inner, y],
    ]
    result.add(solid(path, p.fondo, 'Arco ' + (j + 1), colors[j % 3]))
  }
  return result
}

// Build the dish, rim and central ring cone as one watertight contour stack.
function ringDish(p) {
  const g = meshBuilder()
  const radius = p.diametro / 2
  const height = p.borde
  const n = p.petalos * 24
  const layer = (r, z, depth = 0) =>
    g.loop(
      Array.from({ length: n }, (_, index) => {
        const a = (2 * PI * index) / n
        const distance = r - depth * (1 - cos(p.petalos * a))
        return [distance * cos(a), distance * sin(a)]
      }),
      z,
    )
  const base = layer(radius - 3.5, 0, 1.4)
  g.fan(base, 0, 0, 0, true)
  const levels = [
    base,
    layer(radius - 2.5, 1.4, 1.4),
    layer(radius, height - 0.8, 2),
    layer(radius - 0.6, height, 2),
    layer(radius - 2, height, 2),
    layer(radius - 2.6, height - 0.8, 2),
    layer(radius - 4.5, 3.5, 1.4),
    layer(radius - 6, 2.6, 1.4),
    layer(14, 2.6),
    layer(12, 4),
    layer(11, 6),
    layer(3, p.alto - 2),
    layer(2.4, p.alto - 0.6),
    layer(1.4, p.alto),
  ]
  for (let i = 1; i < levels.length; i++) g.strip(levels[i - 1], levels[i])
  g.fan(levels.at(-1), 0, 0, p.alto)
  return group(g.finish('Joyero floral', p.color))
}

// Scalloped open edge. The cable slides in from the side, without threading a plug.
function comb(p) {
  const r = (p.diametro + p.juego) / 2
  const pitch = 2 * r + p.espacio
  const halfWidth = (pitch * p.cables + 4) / 2
  const halfDepth = (p.base + 2 * r + 3) / 2
  const path = [
    ...arc(-halfWidth + 2, -halfDepth + 2, 2, PI, 1.5 * PI, 10),
    ...arc(halfWidth - 2, -halfDepth + 2, 2, 1.5 * PI, 2 * PI, 10),
    ...arc(halfWidth - 2, halfDepth - 2, 2, 0, PI / 2, 10),
  ]
  for (let j = 0; j < p.cables; j++) {
    const x = ((p.cables - 1) / 2 - j) * pitch
    const y = halfDepth - r - 3
    path.push(
      [x + r + 0.8, halfDepth],
      [x + r, halfDepth - 0.8],
      ...innerArc(x, y, r, 64, true),
      [x - r, halfDepth - 0.8],
      [x - r - 0.8, halfDepth],
    )
  }
  path.push(...arc(-halfWidth + 2, halfDepth - 2, 2, PI / 2, PI, 10))
  return group(solid(path, p.grosor, 'Peine para cables', p.color))
}

// Blind sockets stop above the base. A chamfer guides bits into each socket.
function rack(p) {
  const r = p.diametro / 2
  const pitch = p.diametro + 4
  const w = p.columnas * pitch + 6
  const d = p.filas * pitch + 6
  const g = meshBuilder()
  const base = g.loop(rounded(w - 1.2, d - 1.2, 3.4), 0)
  const edge = g.loop(rounded(w, d, 4), 0.6)
  const shoulder = g.loop(rounded(w, d, 4), p.alto - 1)
  const top = g.loop(rounded(w - 2, d - 2, 3), p.alto)
  g.fan(base, 0, 0, 0, true)
  g.strip(base, edge)
  g.strip(edge, shoulder)
  g.strip(shoulder, top)
  const holes = []
  for (let row = 0; row < p.filas; row++) {
    for (let col = 0; col < p.columnas; col++) {
      const x = (col - (p.columnas - 1) / 2) * pitch
      const y = (row - (p.filas - 1) / 2) * pitch
      const ring = (radius, z) => g.loop(innerArc(x, y, radius, 48), z)
      const lip = ring(r + 0.7, p.alto)
      const neck = ring(r, p.alto - 0.7)
      const floor = ring(r, 2.4)
      g.strip(lip, neck)
      g.strip(neck, floor)
      g.fan(floor, x, y, 2.4)
      holes.push(lip)
    }
  }
  g.cap(top, holes)
  return group(g.finish('Base para herramientas', p.color))
}

export const home = {
  arcoiris: model(
    [
      count('arcos', 'Número de arcos', 4, 2, 6),
      range('banda', 'Ancho de cada arco', 11, 6, 14),
      range('hueco', 'Apertura central', 28, 16, 48),
      range('patas', 'Altura recta', 28, 10, 60),
      range('fondo', 'Profundidad', 18, 10, 30),
      range('holgura', 'Separación entre arcos', 1.2, 0.6, 3, 0.2),
      color('#e67458', 'interior', 'Arcos 1 y 4'),
      color('#f6c77e', 'centro', 'Arcos 2 y 5'),
      color('#4dafa6', 'exterior', 'Arcos 3 y 6'),
    ],
    rainbow,
  ),
  joyero: model(
    [
      range('diametro', 'Diámetro nominal de la bandeja', 104, 70, 170),
      range('alto', 'Altura total hasta la punta', 66, 36, 95),
      range('borde', 'Altura del borde', 13, 9, 24),
      count('petalos', 'Pétalos', 12, 5, 18),
      color('#dc89a7'),
    ],
    ringDish,
  ),
  cables: model(
    [
      count('cables', 'Número de cables', 5, 2, 12),
      range('diametro', 'Diámetro del cable', 4, 2, 10, 0.1),
      range('juego', 'Holgura total', 0.6, 0.2, 1.2, 0.1),
      range('espacio', 'Separación entre ranuras', 5, 3, 10),
      range('base', 'Margen para fijar', 12, 7, 22),
      range('grosor', 'Grosor', 8, 4, 15),
      color('#159b89'),
    ],
    comb,
  ),
  brocas: model(
    [
      count('columnas', 'Columnas', 6, 2, 9),
      count('filas', 'Filas', 3, 1, 5),
      range('diametro', 'Diámetro útil del orificio', 7, 4, 16, 0.05),
      range('alto', 'Altura', 16, 8, 42),
      color('#6075c9'),
    ],
    rack,
  ),
}
