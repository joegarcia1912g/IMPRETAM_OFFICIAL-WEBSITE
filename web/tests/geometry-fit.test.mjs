import assert from 'node:assert/strict'
import { Box3 } from 'three'
import { releaseModel } from '../src/engines/studio.js'
import { home } from '../src/geometry/home.js'
import { toys } from '../src/geometry/toys.js'
import { parametric } from '../src/engines/parametric/index.js'
import { stl } from '../src/export/export.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.00002, a + ' ≠ ' + b)

// A round part touches the flat edges, not the vertices. Measure the distance
// to every chord in the requested arc or bore, checking the tessellation too.
function gauge(mesh, x, y, z, radius, sides) {
  const points = mesh.geometry.attributes.position
  const ring = []
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i) - x
    const v = points.getY(i) - y
    if (points.getZ(i) === Math.fround(z) && Math.abs(Math.hypot(u, v) - radius) < 0.05)
      ring.push([u, v])
  }
  assert.equal(ring.length, sides)
  for (let i = 1; i < ring.length; i++) {
    const [u, v] = ring[i - 1]
    const [a, b] = ring[i]
    near(Math.abs(u * b - v * a) / Math.hypot(a - u, b - v), radius)
  }
}

for (const diametro of [4, 6.35, 7, 16]) {
  const rack = home.brocas.build({ diametro, columnas: 2, filas: 1 })
  gauge(rack.children[0], -(diametro + 4) / 2, 0, 2.4, diametro / 2, 48)
  releaseModel(rack)
}
for (const diametro of [2, 4.3, 10]) {
  const comb = home.cables.build({ diametro, juego: 1.2, cables: 3 })
  gauge(comb.children[0], 0, 4.5, 0, (diametro + 1.2) / 2, 32)
  releaseModel(comb)
}
for (const orificio of [4, 4.5, 8]) {
  const clicker = toys.clicker.build({ orificio })
  gauge(clicker.children[0], -12 - (orificio + 4) / 2, 11, 0, orificio / 2, 40)
  releaseModel(clicker)
}
for (const holgura of [0.3, 0.45, 0.7]) {
  const orbit = toys.orbita.build({ diametro: 98, aros: 3, ondas: 12, holgura })
  const last = orbit.children[2]
  gauge(last, 0, 0, 1.2, 5 + (2 * 44) / 3 + holgura / 2, 144)
  releaseModel(orbit)
  const slider = toys.riel.build({ ancho: 40, largo: 55, holgura })
  gauge(slider.children[0], 7.5, 0, 1.2, 15, 48)
  gauge(slider.children[0], -7.5, 0, 3.2, 16.6, 48)
  releaseModel(slider)
}

// Mixed limits complement the all-minimum and all-maximum export tests.
const arches = home.arcoiris.build({ arcos: 6, banda: 6, patas: 60, hueco: 16, holgura: 0.6 })
for (const [i, part] of arches.children.entries()) {
  near(new Box3().setFromObject(part).max.x, 8 + (i + 1) * 6 + i * 0.6)
  assert.equal(part.material.color.getHex(), arches.children[i % 3].material.color.getHex())
}
releaseModel(arches)
// Programmatic inputs bypass the editor ranges. Fractional counts previously
// opened the comb and bit rack meshes and generated an extra arch or ring.
for (const [generator, params] of [
  [home.arcoiris, { arcos: 2.25 }],
  [home.joyero, { petalos: 5.25 }],
  [home.cables, { cables: 2.25 }],
  [home.brocas, { filas: 1.25, columnas: 2.25 }],
  [toys.orbita, { aros: 3.25, ondas: 12.25 }],
]) {
  const actual = generator.build(params)
  const integers = Object.entries(params).map(([key, value]) => [key, Math.round(value)])
  const expected = generator.build(Object.fromEntries(integers))
  assert.deepEqual(await stl(actual).arrayBuffer(), await stl(expected).arrayBuffer())
  releaseModel(actual)
  releaseModel(expected)
}
for (const model of [
  home.joyero.build({ diametro: 70, petalos: 18, alto: 95, borde: 9 }),
  toys.teclado.build({ teclas: 5, grosor: 2, ajuste: 0.4, forma: 'redonda', cruz: 0.3 }),
  parametric.anfora.build({ diametro: 65, boca: 65, cuello: 24, giro: 135, acabado: 'rombos', pared: 4 }),
]) {
  assert.ok(analyzeSTL(await stl(model).arrayBuffer()).volume > 0)
  releaseModel(model)
}

// Changing an invisible engraving setting can reuse the exact same solids.
const cache = {}
const cube = async params => {
  const model = await parametric.infinito.build(params, { cache })
  releaseModel(model)
  return cache.cube
}
const unmarked = await cube({})
assert.equal(await cube({ profundidad: 1.2, texto: '   ' }), unmarked)
const named = await cube({ texto: 'IMPRETAM' })
assert.notEqual(named, unmarked)
assert.equal(await cube({ texto: 'impretam', patron: 'estrella' }), named)
assert.notEqual(await cube({ texto: 'IMP ETAM', patron: 'estrella' }), named)
console.log('✓ Pasos de cables, brocas y argolla, guías móviles, límites mixtos y caché del grabado')
