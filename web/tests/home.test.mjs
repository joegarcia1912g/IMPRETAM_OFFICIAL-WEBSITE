import assert from 'node:assert/strict'
import { Box3 } from 'three'
import { home } from '../src/geometry/home.js'
import { stl, mf } from '../src/export/export.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

for (const [id, definition] of Object.entries(home)) {
  const ranges = definition.fields.filter((field) => field.type === 'range')
  for (const limit of ['value', 'min', 'max']) {
    const values = Object.fromEntries(ranges.map((field) => [field.key, field[limit]]))
    const model = definition.build(values)
    const box = new Box3().setFromObject(model)
    assert.equal(box.min.z, 0, id)
    const measured = analyzeSTL(await stl(model).arrayBuffer())
    assert(measured.volume > 0 && measured.size.every((v) => v > 0), id)
    assert.equal(model.children.length, id === 'arcoiris' ? values.arcos : 1)
    assert((await mf(model).arrayBuffer()).byteLength > 100)
  }
  console.log('✓', id, '· STL cerrado y 3MF en valores iniciales y extremos')
}
