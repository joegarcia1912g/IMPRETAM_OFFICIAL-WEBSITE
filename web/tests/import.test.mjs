import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { zipSync, strToU8 } from 'fflate'
import Module from 'manifold-3d'
import { read3MF } from '../src/flex/import-3mf.js'
import { generate } from '../src/flex/engine.js'
import { loadBodies } from '../src/flex/import-model.js'

const M = await Module()
M.setup()
const p = {
  scale: 100,
  axis: 'auto',
  mode: 'joints',
  positions: [0.5],
  radius: 3.35,
  gap: 0.4,
  raw: true,
  body: -1,
}
function packet(main, extras = {}) {
  return zipSync({
    '_rels/.rels': strToU8(
      '<Relationships><Relationship Type="http://example.test/3dmodel" Target="/3D/Main.model"/></Relationships>',
    ),
    '3D/Main.model': strToU8(main),
    ...extras,
  }).buffer
}
function box(a, b, c) {
  const { triVerts, vertProperties } = M.Manifold.cube([a, b, c]).getMesh()
  let vertices = '',
    triangles = ''
  for (let n = 0; n < vertProperties.length; n += 3)
    vertices +=
      '<vertex x="' +
      vertProperties[n] +
      '" y="' +
      vertProperties[n + 1] +
      '" z="' +
      vertProperties[n + 2] +
      '"/>'
  for (let n = 0; n < triVerts.length; n += 3)
    triangles +=
      '<triangle v1="' + triVerts[n] + '" v2="' + triVerts[n + 1] + '" v3="' + triVerts[n + 2] + '" />'
  return '<mesh><vertices>' + vertices + '</vertices><triangles>' + triangles + '</triangles></mesh>'
}
function test() {
  const prism = (left = 0) => {
    const end = left + 90
    return [
      '# OBJ • sólido de prueba',
      'mtllib omitted.mtl',
      'v ' + left + ' 0 0',
      'v ' + end + ' 0 0',
      'v ' + end + ' 30 0',
      'v ' + left + ' 30 0',
      'v ' + left + ' 0 20',
      'v ' + end + ' 0 20',
      'v ' + end + ' 30 20',
      'v ' + left + ' 30 20',
      'vt 0 0',
      'vn 0 0 -1',
      'f -8/1/1 -5/1/1 -6/1/1 -7/1/1',
      'f -4 -3 -2 -1',
      'f -8 -7 -3 -4',
      'f -7 -6 -2 -3',
      'f -6 -5 -1 -2',
      'f -5 -8 -4 -1',
    ].join('\r\n')
  }
  const file = (text) => strToU8(text).buffer
  const obj = { ...p, axis: 'x', filename: 'ejemplo.OBJ' }
  const input = file(prism())
  assert.equal(loadBodies(M, input)[0].volume(), 54000)
  const original = generate(M, obj, input)
  assert.deepEqual(original.bodySizes, [[90, 30, 20]])
  assert.equal(original.actual.max[0] - original.actual.min[0], 90)
  assert.equal(generate(M, { ...obj, scale: 150 }, input).actual.max[2], 30)
  assert.equal(generate(M, { ...obj, raw: false }, input).meshes.length, 2)
  const pair = file(prism() + '\n' + prism(120))
  assert.equal(generate(M, obj, pair).bodies, 2)
  assert.equal(generate(M, { ...obj, raw: false, body: 1 }, pair).meshes.length, 2)
  assert.throws(() => generate(M, obj, file(prism().replace('f -5 -8 -4 -1', ''))), /cerrada/)
  assert.throws(() => generate(M, obj, file(prism().replace('f -5 -8 -4 -1', 'f 0 1 2'))), /inválida/)
  assert.throws(() => generate(M, obj, file(prism().replace('v 0 0 0', 'v 0 NAN 0'))), /inválida/)
  assert.equal(
    generate(M, obj, file('v 0 0 0\nv 1 0 0\nv 0 1 0\nv 0 0 1\nf 1 3 2\nf 1 2 4\nf 2 3 4\nf 3 1 4'))
      .bodies,
    1,
  )
  console.log('✓ OBJ, polígonos, referencias relativas, selección, escala, cortes y errores')
  const group = (dx = 100) =>
    '<model xmlns:p="http://example.test/production"><resources><object id="1"><components><component p:path="/3D/Objects/Sub.model" objectid="2"/><component p:path="/3D/Objects/Sub.model" objectid="3" transform="1 0 0 0 1 0 0 0 1 ' +
    dx +
    ' 0 0"/></components></object></resources><build><item objectid="1" transform="0 1 0 -1 0 0 0 0 1 300 100 0" /></build></model>'
  const extras = {
    '3D/Objects/Sub.model': strToU8(
      '<?xml version="1.0"?><model unit="centimeter"><resources><object id="2">' +
        box(6, 3, 2) +
        '</object><object id="3">' +
        box(3, 3, 2) +
        '</object></resources></model>',
    ),
  }
  for (const painted of [false, true]) {
    const attrs = painted ? 'pid="5" pindex="0"' : ''
    const archive = packet('<model><resources><object id="1" ' + attrs + '>' +
      box(3, 3, 2) + '</object></resources><build><item objectid="1"/></build></model>')
    const result = generate(M, { ...p, raw: true, filename: 'test.3mf' }, archive)
    assert.equal(!!result.painted, painted)
  }
  // Count instanced faces without allocating a million-triangle solid.
  const repeated = copies => packet('<model><resources><object id="1"><mesh><vertices>' +
    '<vertex x="0" y="0" z="0"/>'.repeat(3) + '</vertices><triangles>' +
    '<triangle v1="0" v2="1" v3="2"/>'.repeat(4000) +
    '</triangles></mesh></object></resources><build>' +
    '<item objectid="1"/>'.repeat(copies) + '</build></model>')
  assert.equal(read3MF(repeated(300), () => ({})).length, 300)
  assert.throws(() => read3MF(repeated(301), () => ({})), /1 200 000/)
  const multi = packet('<model><resources><object id="1">' + box(2, 2, 2) +
    '</object><object id="2">' + box(3, 3, 3) +
    '</object></resources><build><item objectid="1"/><item objectid="2"/></build></model>')
  assert.throws(() => loadBodies(M, multi, 'multi.3mf', 'ask'), { buildItems: [1, 2] })
  assert.equal(loadBodies(M, multi, 'multi.3mf', 1)[0].volume(), 27)
  assert.throws(() => loadBodies(M, multi, 'multi.3mf', 2))
  const bytes = packet(group(), extras)
  const loaded = loadBodies(M, bytes)
  assert.equal(loaded.length, 2)
  assert.deepEqual(loaded[0].boundingBox().min, [270, 100, 0])
  assert.deepEqual(loaded[1].boundingBox().max, [300, 230, 20])
  const preview = generate(M, p, bytes)
  assert.equal(preview.meshes.length, 2)
  assert.deepEqual(preview.bodySizes, [
    [30, 60, 20],
    [30, 30, 20],
  ])
  assert.equal(preview.actual.max[0] - preview.actual.min[0], 130)
  assert.throws(() => generate(M, { ...p, raw: false }, bytes), /varios cuerpos/)
  assert.equal(generate(M, { ...p, body: 0, raw: false }, bytes).meshes.length, 2)
  assert.equal(generate(M, { ...p, body: 1 }, bytes).meshes.length, 1)
  assert.throws(() => generate(M, { ...p, body: 2 }, bytes), /Selecciona/)
  const overlap = loadBodies(M, packet(group(50), extras))
  assert.equal(overlap.length, 1)
  assert(Math.abs(overlap[0].volume() - 80 * 30 * 20) < 0.001)
  assert.throws(() => loadBodies(M, packet('<!DOCTYPE foo>' + group(), extras)), /3MF/)
  assert.throws(
    () =>
      loadBodies(
        M,
        packet(
          '<model><object id="1"><components><component objectid="1"/></components></object><build><item objectid="1"/></build></model>',
        ),
      ),
    /3MF/,
  )
  console.log('✓ 3MF multiparte por referencia, transformaciones, unidades, unión, selección y cortes')
  for (const [f, n] of [
    ['IMPRETAM-Flexi-Ajolote.stl', 6],
    ['IMPRETAM-Buddy-Vaso.3mf', 5],
  ]) {
    const location = new URL('../../outputs/' + f, import.meta.url)
    if (!existsSync(location)) continue
    const data = Uint8Array.from(readFileSync(location)).buffer
    const all = generate(M, p, data)
    assert.equal(all.bodies, n)
    assert.equal(all.meshes.length, n)
    for (const body of [0, n - 1]) {
      const selected = generate(M, { ...p, body }, data)
      assert.equal(selected.meshes.length, 1)
      assert.equal(selected.bodies, n)
      assert.equal(selected.meshes[0].ix.length, all.meshes[body].ix.length)
    }
    console.log('✓', f, '·', n, 'cuerpos')
  }
}
try {
  test()
} catch (e) {
  console.error(e.message, e.stack?.split('\n').slice(1, 4).join('\n'))
  process.exitCode = 1
}
