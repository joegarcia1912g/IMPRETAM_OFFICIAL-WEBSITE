import assert from 'node:assert/strict'
import { strToU8, zipSync } from 'fflate'
import { downloadModel, modelByteLimit, parseModelLink } from '../src/tools/model-link.js'
import { mountModelLink } from '../src/tools/model-link-form.js'

const direct = 'https://example.org/mis%20piezas/privado.STL?token=privado#pieza'
const project = 'https://makerworld.com/es/models/123?file=modelo.stl'
assert.equal(parseModelLink(direct).format, 'stl')
assert.equal(parseModelLink('https://example.org/pieza%2EOBJ').format, 'obj')
for (const page of [project, 'https://bambulab.com/es#pieza.3mf', 'https://example.org/abc']) {
  assert.equal(parseModelLink(page).format, undefined)
}
for (const bad of [
  '', '/pieza.stl', 'javascript:alert(1)', 'data:text/html,x', 'http://example.org/uno.obj',
  'https://usuario:clave@example.org/x.3mf', 'https://127.1/x.obj', 'https://[::1]/x.stl',
  'https://impresora.local/x.obj', 'https://localhost/x.stl', 'https://example.org/%ZZ.stl',
]) assert.throws(() => parseModelLink(bad), /HTTPS/)
assert.equal(modelByteLimit('modelo.StL'), 160000000)
assert.equal(modelByteLimit('modelo.3mf'), 80000000)
assert.equal(modelByteLimit('modelo.ZIP'), 180000000)
assert.equal(modelByteLimit('modelo.OBJ'), 24000000)
assert.equal(modelByteLimit('modelo.OBJ.html'), 0)

const obj = '# triángulo\nv 0 0 0\nv 1 0 0\nv 0 1 0\nf 1/1 2/2 3/3\n'
const ascii = 'solid pieza\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid pieza'
const binary = new Uint8Array(134)
const view = new DataView(binary.buffer)
view.setUint32(80, 1, true)
for (const offset of [92, 108, 124]) view.setFloat32(offset, 1, true)
const mf = zipSync({
  '3D/3dmodel.model': strToU8('<model><resources><object id="1"><mesh><vertices>' +
    '<vertex x="0" y="0" z="0"/><vertex x="1" y="0" z="0"/><vertex x="0" y="1" z="0"/>' +
    '</vertices><triangles><triangle v1="0" v2="1" v3="2"/></triangles></mesh></object>' +
    '</resources><build><item objectid="1"/></build></model>'),
})

const oldFetch = globalThis.fetch
const signal = new AbortController().signal
try {
  let requests = 0
  let respond
  globalThis.fetch = async (href, options) => {
    requests++
    assert.equal(options.mode, 'cors')
    assert.equal(options.credentials, 'omit')
    assert.equal(options.cache, 'no-store')
    assert.equal(options.referrerPolicy, 'no-referrer')
    assert.equal(options.redirect, 'error')
    return respond(href, options.signal)
  }
  await assert.rejects(downloadModel(project, signal), /enlace/)
  await assert.rejects(downloadModel(direct, AbortSignal.abort()), { name: 'AbortError' })
  assert.equal(requests, 0)
  for (const [format, bytes] of [['stl', binary], ['stl', ascii], ['obj', obj], ['3mf', mf]]) {
    const href = format === 'stl' ? direct : 'https://example.org/x.' + format
    respond = (url, incoming) => {
      assert.equal(url, href)
      assert.equal(incoming, signal)
      return new Response(bytes)
    }
    const file = await downloadModel(href, signal)
    assert.equal(file.name, 'modelo.' + format)
    assert.equal(file.type, 'model/' + format)
    assert.deepEqual(new Uint8Array(await file.arrayBuffer()), typeof bytes === 'string' ? strToU8(bytes) : bytes)
  }
  for (const [extension, content, init] of [
    ['stl', ''], ['stl', binary.slice(0, -1)], ['stl', binary, { status: 404 }],
    ['stl', ascii, { headers: { 'content-type': 'text/html' } }],
    ['obj', '<!doctype html><title>Inicia sesión</title>'], ['obj', 'v 1 2 3\nf 1 2 3'],
    ['3mf', binary], ['3mf', zipSync({ 'no-es-modelo.txt': strToU8('hola') })],
  ]) {
    respond = () => new Response(content, init)
    await assert.rejects(downloadModel('https://example.org/x.' + extension, signal), /válido/)
  }
  let cancelled = false
  respond = () => new Response(new ReadableStream({ cancel() { cancelled = true } }), {
    headers: { 'content-length': '160000001' },
  })
  await assert.rejects(downloadModel(direct, signal), /160 MB/)
  assert.ok(cancelled)
  cancelled = false
  const chunk = new Uint8Array(12000001)
  respond = () => new Response(new ReadableStream({
    start(stream) { stream.enqueue(chunk); stream.enqueue(chunk) },
    cancel() { cancelled = true },
  }), { headers: { 'content-length': '42' } })
  await assert.rejects(downloadModel('https://example.org/test.obj', signal), /24 MB/)
  assert.ok(cancelled)

  // Exercise the same lifecycle as the print page without contacting a site.
  globalThis.window = new EventTarget()
  const input = { removeAttribute() {}, setAttribute() {}, focus() {} }
  const source = { removeAttribute(key) { delete this[key] } }
  const targets = {
    input, a: source, '[type="submit"]': {}, '[type="button"]': {},
    '[role="status"]': {}, '.linkActions': {},
  }
  const form = {
    querySelector: key => targets[key],
    reset() { this.onreset(); input.value = '' },
  }
  const imported = []
  let chosen = false
  const close = mountModelLink(form, file => imported.push(file), () => { chosen = true })
  const submit = () => form.onsubmit({ preventDefault() {} })
  const before = requests
  input.value = project
  await submit()
  assert.equal(requests, before)
  assert.equal(source.href, project)
  targets['[type="button"]'].onclick()
  assert.ok(chosen)
  input.value = direct
  input.oninput()
  assert.equal(source.href, undefined)
  respond = () => { throw TypeError('CORS blocked ' + direct) }
  await submit()
  assert.equal(source.href, direct)
  assert.doesNotMatch(targets['[role="status"]'].textContent, /privado/)
  respond = () => new Response(binary)
  await submit()
  assert.equal(imported.length, 1)
  assert.equal(input.value, '')
  assert.equal(source.href, undefined)
  for (const stop of [submit, input.oninput, () => globalThis.window.dispatchEvent(new Event('pagehide')), close]) {
    let pendingSignal
    cancelled = false
    respond = (_, live) => {
      pendingSignal = live
      return new Response(new ReadableStream({ cancel() { cancelled = true } }))
    }
    input.value = direct
    const task = submit()
    await new Promise(resolve => setImmediate(resolve))
    stop()
    await task
    assert.ok(pendingSignal.aborted)
    assert.ok(cancelled)
    assert.equal(imported.length, 1)
    assert.equal(source.href, undefined)
  }
} finally {
  globalThis.fetch = oldFetch
  delete globalThis.window
}
console.log('Enlaces públicos de modelos, límites y cancelación verificados.')
