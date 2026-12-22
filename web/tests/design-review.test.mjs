import assert from 'node:assert/strict'
import { shapes } from '../src/geometry/shapes.js'
import { blocks } from '../src/geometry/blocks.js'
import { stl } from '../src/export/export.js'
import { assess, releaseModel } from '../src/engines/studio.js'
import { analyzeSTL } from '../src/shared/print-rate.js'
import { targetScale } from '../src/editor/size-target.js'

async function check(definition, params, pattern) {
  const model = await definition.build(params)
  try {
    const report = assess(model, params, {printer:'free'})
    const mesh = analyzeSTL(await stl(model).arrayBuffer())
    assert.ok(mesh.volume > 0)
    report.size.forEach((x, i) => assert.ok(Math.abs(x - mesh.size[i]) < 0.01))
    assert.match(model.userData.printNote, pattern)
    return { ...model.userData, ...report, volume:mesh.volume }
  } finally { releaseModel(model) }
}

assert.throws(() => shapes.qr.build({texto:'  '}), /Escribe un enlace/)
const qr = await check(shapes.qr, {texto:'México 3D'}, /módulos/)
assert.equal(qr.qr.matrix[0].slice(0, 7), '1111111')
assert.equal(qr.qr.matrix[1].slice(0, 7), '1000001')
assert.ok(Math.abs(qr.qr.module * (qr.qr.matrix.length + 8) - 70) < 1e-6)
assert.equal(qr.warnings.length, 0)
const dark = await check(shapes.qr, {tinta:'#000000',color:'#111111'}, /margen/)
assert.ok(dark.warnings.some(text => text.includes('difícil')))
const dense = await check(shapes.qr, {tamano:50,texto:'á'.repeat(120)}, /módulos/)
assert.ok(dense.warnings.some(text => text.includes('fino')))

for (const id of ['florero','lapicero','lampara']) {
  const result = await check(shapes[id], {alto:90, diametro:80}, /Ø [1-9]/)
  assert.equal(result.size[2], 90)
}
const drainage = {diametro:50, pared:3.6, lados:6, desague:18}
const closed = await check(shapes.maceta, {...drainage, drenaje:'no'}, /sin drenaje/)
const open = await check(shapes.maceta, drainage, /drenaje Ø 18 mm/)
assert.ok(closed.volume > open.volume)
await check(shapes.organizador, {ancho:100, fondo:80, alto:30, filas:2, columnas:2, pared:2},
  /4 huecos de 47 × 37 mm · profundidad 28 mm/)
for (const forma of ['circulo','corazon','estrella','flor'])
  await check(shapes.cortador, {forma, tamano:40, pared:1.2, agarre:1, filo:1.2}, /filo 1.2 mm/)
const low = await check(shapes.litofania, {contraste:25}, /Foto 100 × 80 mm/)
const high = await check(shapes.litofania, {contraste:200}, /marco de 3 mm/)
assert.notEqual(low.volume, high.volume)
assert.deepEqual(low.size, high.size)
const flat = await check(blocks, {pixels:'.'.repeat(324) + '/' + '1'.repeat(324)}, /0 de 324/)
assert.ok(flat.warnings.some(text => text.includes('Solo queda la base')))
assert.equal(targetScale(40,100,25),62.5)
assert.equal(targetScale(30,75,80),200)
assert.equal(targetScale(61,100,50),81.97)
for (const value of [0,NaN,-3,1,4000]) assert.throws(() => targetScale(40,100,value))
assert.throws(() => targetScale(0,100,20))
console.log('✓ Impresión · medidas útiles, escala uniforme, drenaje, relieve, contraste y QR')
