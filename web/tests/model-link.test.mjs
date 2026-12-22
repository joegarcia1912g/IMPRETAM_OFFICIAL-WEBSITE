import assert from 'node:assert/strict'
import { modelByteLimit } from '../src/tools/model-link.js'
import { hasProjectChoices, rememberProject, sourceProject } from '../src/tools/model-transfer.js'

assert.equal(modelByteLimit('modelo.StL'), 160000000)
assert.equal(modelByteLimit('modelo.3mf'), 80000000)
assert.equal(modelByteLimit('modelo.ZIP'), 180000000)
assert.equal(modelByteLimit('modelo.OBJ'), 24000000)
assert.equal(modelByteLimit('modelo.OBJ.html'), 0)
assert.equal(modelByteLimit('pieza.stl.zip.php'), 0)

const original = new File(['3MF'], 'modelo.3mf')
const onlyPart = new File(['STL'], 'pieza.stl')
const otherPart = new File(['STL'], 'pieza.stl')
rememberProject(onlyPart, original, false)
assert.equal(sourceProject(onlyPart), original)
assert.equal(hasProjectChoices(onlyPart), false)
assert.equal(sourceProject(otherPart), undefined)
assert.equal(hasProjectChoices(otherPart), false)
rememberProject(otherPart, original)
assert.equal(sourceProject(otherPart), original)
assert.equal(hasProjectChoices(otherPart), true)
assert.equal(hasProjectChoices(onlyPart), false)

console.log('Límites locales y referencia al 3MF original correctos.')
