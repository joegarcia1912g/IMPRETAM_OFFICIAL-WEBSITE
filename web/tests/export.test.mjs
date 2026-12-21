import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { unzipSync, strFromU8 } from 'fflate'
import Module from 'manifold-3d'
import { Group, Mesh, MeshStandardMaterial } from 'three'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { makeModel, neutral, pose } from '../src/flex/model.js'
import { loadBodies } from '../src/flex/import-model.js'
import { generate } from '../src/flex/engine.js'
import { stl, mf, stlZip } from '../src/export/export.js'
import { nfcDefaults } from '../src/geometry/pocket.js'
import { shapes } from '../src/geometry/shapes.js'

const M = await Module()
M.setup()
const [{ output }] = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: fileURLToPath(new URL('../src/geometry/text-models.js', import.meta.url)), formats: ['es'] },
  },
})
const code = output.find((e) => e.isEntry).code
const { textModels } = await import(
  'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
)
const volume = (buf, name) => {
  const pieces = loadBodies(M, buf, name)
  let total = 0
  for (const p of pieces) {
    assert.equal(p.status(), 'NoError')
    total += p.volume()
    p.delete()
  }
  assert(total > 0)
  return total
}
async function verify(name, model, count) {
  const volumeSTL = volume(await stl(model).arrayBuffer(), 'combined.stl')
  const close = (value, where) =>
    assert(Math.abs(value - volumeSTL) <= volumeSTL * 2e-6, `${where}: ${value} vs ${volumeSTL}`)
  const zip = unzipSync(new Uint8Array(await stlZip(model, '../foo').arrayBuffer()))
  assert.equal(Object.keys(zip).length, count, 'Cantidad de piezas en el ZIP')
  let sum = 0
  for (const [key, bytes] of Object.entries(zip)) {
    assert.match(key, /^[\p{L}0-9_-]+\.stl$/u)
    sum += volume(bytes.slice().buffer, key)
  }
  close(sum, 'ZIP de STL')
  for (const slicer of ['bambu', 'orca', 'prusa', 'other']) {
    const blob = mf(model, slicer),
      buf = await blob.arrayBuffer()
    const files = unzipSync(new Uint8Array(buf))
    const doc = strFromU8(files['3D/3dmodel.model'])
    assert.match(doc, /<build><item objectid="2"\/>/)
    assert.match(doc, /<basematerials id="1">/)
    const prusa = slicer === 'prusa'
    assert.equal((doc.match(/<component /g) || []).length, prusa ? 0 : count)
    if (prusa) {
      const meta = strFromU8(files['Metadata/Slic3r_PE_model.config'])
      const ranges = Array.from(meta.matchAll(/<volume firstid="(\d+)" lastid="(\d+)"/g))
      assert.equal(ranges.length, count)
      let start = 0
      for (const [, a, b] of ranges) {
        assert.equal(+a, start)
        assert(+b >= +a)
        start = +b + 1
      }
      assert.equal(start, (doc.match(/<triangle /g) || []).length)
    } else if (slicer !== 'other') {
      const meta = strFromU8(files['Metadata/model_settings.config'])
      const ids = Array.from(meta.matchAll(/<part id="(\d+)"/g))
      assert.equal(ids.length, count)
      for (const [, id] of ids) assert(doc.includes(`<component objectid="${id}"/`))
      assert.equal((meta.match(/key="extruder"/g) || []).length, count)
    }
    close(volume(buf, 'test.3mf'), slicer)
  }
  console.log('✓', name, '·', count, count === 1 ? 'parte' : 'partes', '· ZIP y cuatro variantes de 3MF')
}
try {
  for (const [id, n] of [
    ['nombre', 2],
    ['placa', 4],
    ['mascota', 2],
    ['vaso', 1],
    ['qr', 2],
  ]) {
    const def = textModels[id] || shapes[id]
    const options = Object.fromEntries(def.fields.map((f) => [f.key, f.value]))
    if (['nombre', 'placa', 'mascota'].includes(id))
      Object.assign(options, nfcDefaults, {
        nfc: true,
        nfcTipo: id === 'placa' ? 'adhesivo' : 'interno',
      })
    await verify(id, await def.build(options), n)
    if (id === 'mascota') {
      await verify(
        'Medalla con huella',
        await def.build({
          ...options,
          forma: 'redonda',
          telefono: '555 000 0000',
          texto: 'Cañita',
        }),
        n,
      )
    }
  }
  const p = {
    sample: 'capsula',
    mode: 'joints',
    positions: [0.34, 0.66],
    radius: 3.35,
    gap: 0.4,
    scale: 100,
    auto: true,
    axis: 'auto',
    trim: 0,
    raw: false,
    colors: ['#abcdef', '#123456'],
  }
  const d = generate(M, p)
  const flex = makeModel(d, p)
  pose(flex, d, p, 1, 60)
  const rest = neutral(flex)
  await verify('Flexi', rest, 3)
  const g = new Group()
  const uploaded = new STLLoader().parse(await stl(rest).arrayBuffer())
  g.add(new Mesh(uploaded, new MeshStandardMaterial()))
  await verify('STL importado', g, 3)
} catch (e) {
  console.error((e.stack || e.message).slice(0, 510))
  process.exitCode = 1
}
