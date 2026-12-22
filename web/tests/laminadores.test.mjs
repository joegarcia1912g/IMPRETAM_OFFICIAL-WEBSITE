import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile, unlink, rmdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import { slicerHandler } from '../../scripts/laminadores.mjs'

const project = await readFile(new URL('../../examples/kit-card/tiburon.3mf', import.meta.url))
const solid = await readFile(new URL('../../examples/kit-card/probeta.stl', import.meta.url))
const opened = []
for (const code of [undefined, '12345678']) {
  const handler = slicerHandler({
    code,
    find: async (key) => (key === 'orca' ? undefined : key),
    start: async (key, path) => {
      assert.match(path, /IMPRETAM\.(3mf|stl)$/)
      assert.deepEqual(await readFile(path), key === 'prusa' ? project : solid)
      opened.push(key)
      await unlink(path)
      await rmdir(dirname(path))
    },
  })
  const server = createServer(handler).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  const origin = code ? 'https://joegarcia1912g.github.io' : base
  const post = (path, body, headers = {}) =>
    fetch(base + '/__impretam/laminadores' + path, {
      method: 'POST',
      headers: {
        origin,
        'X-Impretam-Slicer': code || 'local',
        'Content-Type': 'application/octet-stream',
        ...headers,
      },
      body,
    })
  try {
    assert.equal((await post('', undefined, { origin: 'https://example.org' })).status, 403)
    assert.equal((await post('', undefined, { 'X-Impretam-Slicer': 'x' })).status, 403)
    assert.deepEqual((await (await post('')).json()).installed, ['bambu', 'prusa'])
    assert.equal((await post('/orca.3mf', project)).status, 404)
    assert.equal((await post('/prusa.3mf?other', project)).status, 404)
    assert.equal((await post('/prusa.3mf', solid)).status, 422)
    assert.equal((await post('/prusa.3mf', project)).status, 200)
    assert.equal((await post('/bambu.stl', solid)).status, 200)
  } finally {
    server.close()
  }
}
assert.deepEqual(opened, ['prusa', 'bambu', 'prusa', 'bambu'])
console.log(
  'Conector de laminadores · acceso local, autorización, destinos fijos y transferencia sin cambios',
)
