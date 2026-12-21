import assert from 'node:assert/strict'
import { unzipSync } from 'fflate'
import Module from 'manifold-3d'
import { clickerPreview } from '../src/editor/clicker-preview.js'
import { releaseModel } from '../src/engines/studio.js'
import { toys } from '../src/geometry/toys.js'
import { analyzeSTL } from '../src/shared/print-rate.js'
import { loadBodies } from '../src/flex/import-model.js'
import { mf, stl, stlZip } from '../src/export/export.js'

const M = await Module()
M.setup()
function solid({ geometry }) {
  const shape = new M.Manifold(
    new M.Mesh({
      numProp: 3,
      vertProperties: geometry.attributes.position.array,
      triVerts: Uint32Array.from(geometry.index.array),
    }),
  )
  assert.equal(shape.status(), 'NoError')
  assert.ok(shape.volume() > 0)
  assert.equal(shape.boundingBox().min[2], 0)
  return shape
}

const clearance = (a, b) => assert.ok(a.intersect(b).isEmpty(), 'Unexpected interference')
const stop = (a, b) => assert.ok(a.intersect(b).volume() > 0, 'Missing retaining shoulder')
const cube = (x, y, z) => M.Manifold.cube([x, y, z], true)
function checkMotion(id, parts, p) {
  const [base, ...keys] = parts
  if (id === 'orbita') {
    for (const [i, ring] of keys.entries()) {
      const neighbor = parts[i].rotate(0, 0, 13.75)
      clearance(ring, neighbor)
      stop(ring, neighbor.translate(0, 0, 2.5))
    }
  } else if (id === 'riel') {
    const travel = (p.largo - p.ancho) / 4
    for (const offset of [-travel, 0, travel, 3 * travel]) {
      clearance(base, keys[0].translate(offset, 0, 0))
    }
    stop(base, keys[0].translate(0, 0, 2.5))
  } else {
    for (const [i, key] of keys.entries()) {
      const x = (i - (keys.length - 1) / 2) * 19.05
      clearance(base, cube(13.98, 13.98, 5).translate(x, 11, 2))
      stop(base, cube(14.6, 14.6, 5).translate(x, 11, 2))
      // The plug fits the recess, but cannot pass through the face.
      const plug = cube(3.98, 1.28, 3.8).add(cube(1.08, 3.98, 3.8))
      clearance(key, plug.translate(x, -13, p.grosor + 2))
      stop(key, plug.translate(x, -13, p.grosor))
    }
  }
}

for (const [id, generator] of Object.entries(toys)) {
  for (const variant of ['value', 'min', 'max']) {
    const params = Object.fromEntries(generator.fields.map((f) => [f.key, f[variant] ?? f.value]))
    if (variant === 'min' && params.forma)
      params.forma = generator.fields.find((f) => f.key === 'forma').options[1].value
    const model = variant === 'value' ? generator.build() : generator.build(params)
    const parts = model.children.map(solid)
    const measured = analyzeSTL(await stl(model).arrayBuffer())
    assert.ok(
      Math.abs(measured.volume * 1000 - parts.reduce((sum, s) => sum + s.volume(), 0)) < 0.01,
    )
    checkMotion(id, parts, params)
    if (id === 'clicker' || id === 'teclado') {
      const original = await stl(model).arrayBuffer()
      const count = params.teclas ?? 1
      for (const mode of ['ready', 'parts', 'print']) {
        const { display, keys, size } = clickerPreview(model, params, mode)
        assert.equal(keys.length, mode === 'print' ? 0 : count)
        assert.equal(display.children.length, 1 + count * (mode === 'print' ? 1 : 2))
        assert.notEqual(display.children[0].geometry, model.children[0].geometry)
        assert.deepEqual(size.map(Math.round), measured.size.map(Math.round))
        if (mode === 'print') assert.deepEqual(await stl(display).arrayBuffer(), original)
        else keys[0].mesh.position.z -= 2
        releaseModel(display)
        assert.deepEqual(await stl(model).arrayBuffer(), original)
      }
    }
    if (variant === 'value') {
      const archive = unzipSync(new Uint8Array(await stlZip(model).arrayBuffer()))
      assert.equal(Object.keys(archive).length, parts.length)
      for (const bytes of Object.values(archive)) assert.ok(analyzeSTL(bytes).volume > 0)
      for (const format of [undefined, 'bambu', 'orca', 'prusa']) {
        const file = await mf(model, format).arrayBuffer()
        assert.equal(loadBodies(M, file).length, parts.length)
      }
    }
  }
  console.log('✓ ' + id + ' · Geometría, holguras, STL, ZIP y 3MF')
}
