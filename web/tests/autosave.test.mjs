import assert from 'node:assert/strict'
import { createBackupQueue } from '../src/editor/autosave-core.js'

function fileTarget(name = 'diseno.impretam') {
  return {
    name, version: 0, writes: [], aborted: 0,
    async getFile() { return { size: 1, lastModified: this.version } },
    async createWritable() {
      let next
      return {
        write: async blob => {
          next = await blob.text()
          if (this.conflict) this.version++
        },
        close: async () => {
          this.writes.push(next)
          this.version++
        },
        abort: async () => { this.aborted++ },
      }
    },
  }
}

const drafts = new Map()
let content = 'inicio'
let status, warning
const config = {
  scope: 'designs', extension: '.impretam', name: () => 'prueba/archivo',
  snapshot: () => new Blob([content]),
  writeDraft: async entry => drafts.set(entry.id, entry),
  notify: (state, problem) => { status = state; warning = problem },
}
const queue = createBackupQueue(config)
queue.changed()
content = 'segundo'
queue.changed()
assert.equal(queue.pending, true)
await queue.flush()
assert.equal(queue.pending, false)
assert.equal(drafts.size, 1)
const first = [...drafts.values()][0]
assert.equal(first.file, 'IMPRETAM-prueba_archivo.impretam')
assert.equal(await first.blob.text(), 'segundo')
assert.match(status, /navegador/)
assert.equal(queue.linked, false)
await assert.rejects(queue.connect(fileTarget('carta.pdf')), /extensión/)
const abandoned = fileTarget()
await queue.connect(abandoned, () => false)
assert.equal(queue.linked, false)
assert.equal(abandoned.writes.length, 0)

const handle = fileTarget()
await queue.connect(handle)
assert.equal(queue.linked, true)
assert.deepEqual(handle.writes, ['segundo'])
content = 'tercero'
queue.changed()
queue.flush()
content = 'cuarto'
queue.changed()
await queue.flush()
assert.deepEqual(handle.writes, ['segundo', 'tercero', 'cuarto'])
assert.equal(drafts.size, 1)
assert.equal(await drafts.get(first.id).blob.text(), 'cuarto')
handle.version++ // Changed by another application, same byte length.
content = 'quinto'
queue.changed()
await queue.flush()
assert.equal(queue.linked, false)
assert.match(warning, /cambió/)
assert.equal(await drafts.get(first.id).blob.text(), 'quinto')
assert.equal(handle.writes.length, 3)

const race = fileTarget()
race.conflict = true
await queue.connect(race)
assert.equal(race.aborted, 1)
assert.equal(race.writes.length, 0)
assert.equal(queue.linked, false)
const copy = fileTarget()
await queue.connect(copy)
content = 'antes de cambiar de proyecto'
queue.changed()
queue.reset()
content = 'proyecto nuevo'
queue.changed()
await queue.flush()
assert.equal(queue.linked, false)
assert.equal(copy.writes.at(-1), 'antes de cambiar de proyecto')
assert.equal(drafts.size, 2)

const denied = fileTarget()
denied.createWritable = async () => { throw Error('NotAllowedError') }
await queue.connect(denied)
assert.equal(queue.linked, false)
assert.match(warning, /destino/)
assert.match(status, /Borrador/)
let release
const delayed = new Promise(resolve => { release = resolve })
let value = delayed
const ordered = createBackupQueue({ ...config, snapshot: () => value })
ordered.changed()
const oldWrite = ordered.flush()
value = new Blob(['último'])
ordered.changed()
const newWrite = ordered.flush()
release(new Blob(['primero']))
await Promise.all([oldWrite, newWrite])
assert.equal(await [...drafts.values()].at(-1).blob.text(), 'último')

const unavailable = createBackupQueue({
  ...config, extension: '.kitcard', scope: 'kit-card',
  writeDraft: async () => { throw Error('QuotaExceededError') },
})
const kit = fileTarget('robot.kitcard')
await unavailable.connect(kit)
assert.equal(kit.writes.length, 1)
assert.match(status, /Archivo guardado/)
assert.match(warning, /local/)
unavailable.disconnect()
unavailable.changed()
await unavailable.flush()
assert.match(status, /Sin guardar/)
assert.equal(kit.writes.length, 1)

let captures = 0
const flaky = createBackupQueue({
  ...config, delay: 1, snapshot() {
    captures++
    if (captures === 1) throw Error('Modelo inválido')
    return new Blob(['recuperado'])
  },
})
flaky.changed()
await flaky.flush()
assert.match(warning, /inválido/)
flaky.changed()
flaky.changed()
await new Promise(resolve => setTimeout(resolve, 20))
await flaky.flush()
assert.equal(captures, 2)
assert.match(status, /Borrador/)
console.log('✓ Autoguardado · borradores, cambios simultáneos, permisos, separación de proyectos y recuperación')
