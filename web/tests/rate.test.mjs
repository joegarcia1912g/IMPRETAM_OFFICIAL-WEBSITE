import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { BoxGeometry, Mesh } from 'three'
import Module from 'manifold-3d'
import { analyzeSTL } from '../src/shared/print-rate.js'
import { stl } from '../src/export/export.js'
import { nfcDefaults } from '../src/geometry/pocket.js'
import { home } from '../src/geometry/home.js'
import { toys } from '../src/geometry/toys.js'
import { shapes } from '../src/geometry/shapes.js'
import { blocks } from '../src/geometry/blocks.js'
import { generate } from '../src/flex/engine.js'
import { makeModel } from '../src/flex/model.js'
import { printEstimate, extrusionTime } from '../src/shop/estimate.js'

assert.equal(extrusionTime(0), '')
assert.equal(extrusionTime(1), '2 min')
assert.equal(extrusionTime(16.2, 2), '1 h')
assert.match(printEstimate(new Mesh(new BoxGeometry(10, 10, 10))), /45\.00 MXN/)
assert.equal(printEstimate(new Mesh(new BoxGeometry(0, 10, 10))), '')
for (const width of [0, 10]) {
  const preview = printEstimate(new Mesh(new BoxGeometry(width, 10, 10)), true)
  assert.match(preview, /Por cotizar/)
  assert.doesNotMatch(preview, /MXN|\$/)
}

const toSTL = (mesh) => stl(mesh).arrayBuffer()
const box = (x, y, z, offset = 0) =>
  toSTL(new Mesh(new BoxGeometry(x, y, z).translate(offset, offset, offset)))
const cube = await box(10, 10, 10)
assert.deepEqual(analyzeSTL(cube), { volume: 1, area: 6, size: [10, 10, 10] })
assert.deepEqual(analyzeSTL(new Uint8Array(await box(20, 25, 40, 100000))), {
  volume: 20,
  area: 46,
  size: [20, 25, 40],
})

function flip(buffer, count = Infinity) {
  const result = new Uint8Array(buffer.slice(0))
  for (let p = 96; p < result.length && count > 0; p += 50, count--) {
    const tmp = result.slice(p, p + 12)
    result.copyWithin(p, p + 12, p + 24)
    result.set(tmp, p + 12)
  }
  return result.buffer
}
function combine(...geometries) {
  const bytes = new Uint8Array(84 + geometries.reduce((acc, g) => acc + g.byteLength - 84, 0))
  let p = 84
  for (const g of geometries) {
    bytes.set(new Uint8Array(g, 84), p)
    p += g.byteLength - 84
  }
  new DataView(bytes.buffer).setUint32(80, (p - 84) / 50, true)
  return bytes.buffer
}
assert.deepEqual(analyzeSTL(flip(cube)), analyzeSTL(cube))
const half = await box(5, 5, 5)
assert.equal(analyzeSTL(combine(cube, flip(half))).volume, 0.875)
assert.equal(analyzeSTL(combine(cube, await box(5, 5, 5, 30))).volume, 1.125)
const rounded = cube.slice(0)
new DataView(rounded).setFloat32(96, new DataView(cube).getFloat32(96, true) + 1e-6, true)
assert(Math.abs(analyzeSTL(rounded).volume - 1) < 1e-5)
const invalid = [
  null,
  new ArrayBuffer(0),
  new ArrayBuffer(84),
  cube.slice(0, -1),
  flip(cube, 1),
  combine(cube, cube),
  combine(cube, flip(await box(5, 5, 5, 30))),
  await box(2000, 100, 100),
]
// Remove two opposing faces. This passes a normal-sum check but is open.
const open = cube.slice(0, cube.byteLength - 200)
new DataView(open).setUint32(80, 8, true)
invalid.push(open)
for (const [offset, value] of [
  [84, Infinity],
  [96, NaN],
  [120, Infinity],
  [100, 1e15],
]) {
  const broken = cube.slice(0)
  new DataView(broken).setFloat32(offset, value, true)
  invalid.push(broken)
}
const tooMany = cube.slice(0)
new DataView(tooMany).setUint32(80, 600001, true)
invalid.push(tooMany)
for (const [i, file] of invalid.entries())
  assert.throws(() => analyzeSTL(file), Error, 'Caso inválido ' + i)
console.log('✓ Medidas, cavidades y orientación. Rechazados', invalid.length, 'archivos inválidos.')

const [bundle] = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: fileURLToPath(new URL('../src/geometry/text-models.js', import.meta.url)), formats: ['es'] },
  },
})
const code = bundle.output.find((f) => f.type === 'chunk' && f.isEntry).code
const { textModels } = await import(
  'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
)
const M = await Module()
M.setup()

// Independently compare volume, surface and bounds against the solid geometry kernel.
async function verify(model, label) {
  const file = await toSTL(model)
  const { volume, area, size } = analyzeSTL(file)
  const data = new DataView(file)
  const count = data.getUint32(80, true)
  const verts = new Float32Array(count * 9)
  for (let face = 0; face < count; face++)
    for (let d = 0; d < 9; d++) verts[face * 9 + d] = data.getFloat32(96 + 50 * face + 4 * d, true)
  const mesh = new M.Mesh({
    numProp: 3,
    vertProperties: verts,
    triVerts: Uint32Array.from({ length: count * 3 }, (_, i) => i),
  })
  mesh.merge()
  const solid = new M.Manifold(mesh)
  assert.equal(solid.status(), 'NoError', label)
  assert(Math.abs(volume - solid.volume() / 1000) < 1e-5, label + ' volumen')
  assert(Math.abs(area - solid.surfaceArea() / 100) < 1e-4, label + ' área')
  const bounds = solid.boundingBox()
  assert(
    size.every((n, i) => Math.abs(n - (bounds.max[i] - bounds.min[i])) < 1e-4),
    label + ' dimensiones',
  )
  solid.delete()
}
const generators = { ...textModels, ...shapes, ...home, ...toys, bloques: blocks }
for (const [id, generator] of Object.entries(generators)) {
  const params = Object.fromEntries(generator.fields.map((f) => [f.key, f.value]))
  try {
    await verify(await generator.build(params), id)
    if (['nombre', 'placa', 'mascota'].includes(id)) {
      for (const nfcTipo of ['adhesivo', 'interno']) {
        const model = await generator.build({ ...params, ...nfcDefaults, nfc: true, nfcTipo })
        await verify(model, id + ' NFC ' + nfcTipo)
      }
    }
  } catch (err) {
    console.error('Falló la medición de', id, err.message)
    process.exitCode = 1
  }
}
const parameters = {
  mode: 'joints',
  sample: 'ajolote',
  positions: [0.402, 0.512, 0.623, 0.782, 0.887],
  radius: 3.35,
  gap: 0.4,
  scale: 100,
  auto: true,
  axis: 'auto',
  colors: ['#ff8fb1', '#f76096'],
}
await verify(makeModel(generate(M, parameters), parameters), 'ajolote')
if (!process.exitCode)
  console.log(`✓ Medidas de ${Object.keys(generators).length} generadores, 6 alojamientos NFC y el ajolote articulado.`)
