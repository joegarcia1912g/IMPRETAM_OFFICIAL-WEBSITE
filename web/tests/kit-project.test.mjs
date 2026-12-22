import assert from 'node:assert/strict'
import { createBackupQueue } from '../src/editor/autosave-core.js'
import { defaults, designs } from '../src/kit/settings.js'
import { kitProject, readKitProject } from '../src/kit/project.js'

const source = { filename: 'Tiburón 2.stl', buffer: Uint8Array.of(0, 1, 8, 11, 70, 255).buffer }
for (const preset of Object.keys(designs)) {
  const params = { ...defaults(), preset, paint: { 0: [1, 3], 5: [2, 1] } }
  // Switching back to a built-in design must not leak a previous upload.
  const blob = kitProject({ ...params, ignored: 'extra' }, source)
  assert.deepEqual(await readKitProject(blob), { params, file: null })
  assert.ok(blob.size < 1024)
}

const custom = { ...defaults(), preset: 'archivo', axis: 5, count: 12, paint: { 11: [0, 2] } }
for (const filename of ['Tiburón 2.stl', 'modelo.OBJ', 'avión.3mf']) {
  const file = { ...source, filename }
  const saved = kitProject(custom, file)
  const reopened = await readKitProject(saved)
  assert.deepEqual(reopened, { params: custom, file })
  assert.notEqual(reopened.file.buffer, file.buffer)
}
assert.throws(() => kitProject(custom), /24 MB/)
assert.throws(() => kitProject(custom, { ...source, buffer: new ArrayBuffer(0) }), /24 MB/)
assert.throws(() => kitProject(custom, { ...source, buffer: new ArrayBuffer(24000001) }), /24 MB/)
for (const filename of ['a.exe', '../file.stl', 'dir\\a.obj', 'x.png.stl.exe', 'a\0.stl', 'a'.repeat(513) + '.3mf'])
  assert.throws(() => kitProject(custom, { ...source, filename }), /24 MB/)
for (const invalid of [{ count: 13 }, { paint: { 0: [1, 4] } }, { palette: [] },
  { axis: 6 }, { preset: ['tiburon'] }, { preset: 'constructor' }])
  assert.throws(() => kitProject({ ...custom, ...invalid }, source))

const original = kitProject(custom, source)
await assert.rejects(readKitProject(null), /kitcard/)
await assert.rejects(readKitProject(original.slice(0, -1)), /incompleto/)
await assert.rejects(readKitProject(new Blob([original, 'extra'])), /incompleto/)
for (const offset of [0, 8, 12, 16, 20, original.size - 1]) {
  const bytes = new Uint8Array(await original.arrayBuffer())
  bytes[offset] ^= 0xff
  await assert.rejects(readKitProject(new Blob([bytes])), /kitcard/)
}

// Exercise the autosave path at its source limit with the original object intact.
const large = new Uint8Array(24000000)
large[0] = 80
large[large.length - 1] = 255
let draft
const queue = createBackupQueue({
  name: () => 'Prueba', extension: '.kitcard', scope: 'kit-card',
  snapshot: () => kitProject(custom, { filename: 'Modelo.3mf', buffer: large.buffer }),
  writeDraft: entry => { draft = entry },
  notify() {},
})
queue.changed()
await queue.flush()
assert.equal(draft.scope, 'kit-card')
assert.equal(draft.file, 'IMPRETAM-Prueba.kitcard')
assert.ok(draft.blob.size < 24001024)
const reopened = await readKitProject(draft.blob)
assert.deepEqual(reopened.params, custom)
assert.deepEqual(new Uint8Array(reopened.file.buffer), large)
console.log('✓ Kit Card editable · diseños, variantes y pintura, archivos incrustados, daños y borrador de 24 MB')
