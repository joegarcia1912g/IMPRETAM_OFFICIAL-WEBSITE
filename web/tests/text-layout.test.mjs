import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { stl } from '../src/export/export.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

const [{ output }] = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    lib: {
      entry: fileURLToPath(new URL('../src/geometry/text-models.js', import.meta.url)),
      formats: ['es'],
    },
  },
})
const entry = output.find(file => file.isEntry)
const { textModels } = await import('data:text/javascript;base64,' + Buffer.from(entry.code).toString('base64'))
const params = (model, end) => Object.fromEntries(model.fields.map(f => [f.key, f[end] ?? f.value]))
let checks = 0
async function measure(id, changes = {}, end) {
  const model = textModels[id]
  const p = { ...params(model, end), ...changes }
  const group = model.build(p)
  const { volume, size } = analyzeSTL(await stl(group).arrayBuffer())
  assert.ok(volume > 0, id)
  const expected = id === 'vaso' ? p.espesor : p.espesor + p.relieve
  assert.ok(Math.abs(size[2] - expected) < 0.001, id)
  const letters = group.children.find(child => child.name === 'Texto').geometry
  letters.computeBoundingBox()
  const { max, min } = letters.boundingBox
  for (const part of group.children) {
    part.geometry.dispose()
    part.material.dispose()
  }
  checks++
  return { volume, width: max.x - min.x, height: max.y - min.y, size }
}

for (const [id, model] of Object.entries(textModels)) {
  await measure(id)
  for (const end of ['min', 'max']) {
    const text = model.fields.find(f => f.key === 'texto')
    const texto = end === 'min' ? 'Á'.repeat(text.maxLength) : 'Íñigo'
    const extra = { texto, fuente: 'poppins' }
    if (model.fields.some(f => f.key === 'segunda')) extra.segunda = 'Año 2026'
    await measure(id, extra, end)
  }
  assert.throws(() => model.build({ ...params(model), texto: '    ' }), /Escribe/, id)
}

// Secondary lines are optional. Removing one frees space for the main legend.
for (const [id, key] of [['hotel', 'hotel'], ['horario', 'horas'], ['placa', 'estado']]) {
  const original = await measure(id, { texto: '7' })
  const single = await measure(id, { texto: '7', [key]: '   ' })
  assert.notEqual(original.volume, single.volume, id)
  assert.deepEqual(original.size, single.size, id)
}

for (const id of ['medalla', 'casita', 'separador', 'vaso']) {
  const original = await measure(id)
  assert.equal((await measure(id, { segunda: '  ' })).volume, original.volume)
  const custom = await measure(id, { segunda: 'José 2026' })
  assert.notEqual(custom.volume, original.volume, id)
  assert.deepEqual(custom.size, original.size, id)
}

// A cylindrical cut removes base material only. Compare two diameters to
// catch missing holes or an unintended change to the raised text.
for (const id of ['mascota', 'estrella', 'separador', 'horario', 'flecha']) {
  const sign = ['horario', 'flecha'].includes(id)
  const cut = diameter => sign ? { fijacion: String(diameter) } : { orificio: diameter }
  const a = await measure(id, { ...cut(4), espesor: 2 })
  const b = await measure(id, { ...cut(5), espesor: 2 })
  const expected = Math.PI * (2.5 ** 2 - 2 ** 2) * 2 * (sign ? 2 : 1)
  assert.ok(Math.abs((a.volume - b.volume) * 1000 / expected - 1) < 0.005, id)
  if (sign) {
    const plain = await measure(id, { fijacion: 'ninguna', direccion: 'izquierda', espesor: 2 })
    assert.deepEqual(plain.size, b.size)
    assert.ok(plain.volume > b.volume, id)
  }
}

const short = await measure('nombre', { texto: 'Alejandra', anchoMax: 60, aro: 'ninguno' })
assert.ok(short.width <= 60.001 && short.width >= 59.9)
const tall = await measure('letrero', { texto: 'Í', altoMax: 30 })
assert.ok(Math.abs(tall.height - 30) < 0.01)

// Reversing the arrow translates the letters without reflecting their strokes.
function arrowText(direccion) {
  const group = textModels.flecha.build({ direccion, texto: 'F' })
  const positions = group.children.find(child => child.name === 'Texto').geometry.attributes.position
  const coordinates = Array.from({ length: positions.count }, (_, i) => [
    positions.getX(i) - positions.getX(0), positions.getY(i), positions.getZ(i),
  ])
  for (const part of group.children) {
    part.geometry.dispose()
    part.material.dispose()
  }
  return coordinates
}
const left = arrowText('izquierda')
const right = arrowText('derecha')
assert.equal(left.length, right.length)
assert.ok(left.every((v, i) => v.every((n, j) => Math.abs(n - right[i][j]) < 0.001)))
console.log('Personalización de texto y montaje ·', checks, 'sólidos STL verificados')
