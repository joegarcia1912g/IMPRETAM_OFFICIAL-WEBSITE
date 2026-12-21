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
const code = output.find((item) => item.isEntry).code
const { textModels } = await import(
  'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
)
let checks = 0
for (const id of ['casita', 'hotel', 'medalla', 'estrella', 'flecha', 'horario']) {
  const model = textModels[id]
  assert.ok(model, id)
  const cases = [undefined]
  for (const end of ['min', 'max']) {
    const params = Object.fromEntries(
      model.fields.map((field) => [field.key, field.type === 'range' ? field[end] : field.value]),
    )
    params.texto = 'Éñá'
    if (id === 'flecha') params.direccion = 'izquierda'
    if (id === 'hotel') params.hotel = 'MÉXICO'
    if (id === 'horario') params.horas = 'Sáb 10 a 16'
    cases.push(params)
  }
  for (const params of cases) {
    const group = model.build(params)
    const { size, volume } = analyzeSTL(await stl(group).arrayBuffer())
    assert.ok(volume > 0, id)
    assert.equal(group.children.length, 2, id)
    assert.ok(Math.abs(size[2] - (params ? params.espesor + params.relieve : 4.4)) < 0.001, id)
    checks++
  }
  assert.throws(() => model.build({ texto: ' ' }), /Escribe/)
}
console.log(
  '✓ Letreros, regalos y llaveros ·',
  checks,
  'sólidos con relieve, acentos y medidas límite',
)
