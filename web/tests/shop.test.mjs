// Node 22.13+ or 24. Run with no credentials and no network.
// All generated files and orders exist only for the lifetime of this process.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { BoxGeometry, Mesh } from 'three'
import { stl } from '../src/export/export.js'
import { shopApi } from '../../server/api.js'
import { starter, colors, amount } from '../src/shared/tariff.js'
import { database } from '../../server/database.mjs'

const env = { ...database(':memory:'), SHOP_OWNER: 'owner@example.test' }
const originalFetch = globalThis.fetch
let outbound = 0
globalThis.fetch = async () => {
  outbound++
  throw new Error('Prueba sin conexión')
}
const origin = 'https://tienda.example.test'
const owner = 'owner',
  client = 'comprador-1',
  other = 'comprador-2'
const json = 'application/json',
  binary = 'application/octet-stream'
let counter = 0

async function api(user, path, input = undefined, status = 200, extra = {}) {
  const post = input !== undefined
  const headers = { 'X-Impretam': '1', Origin: origin }
  if (user)
    Object.assign(headers, {
      'oai-authenticated-user-id': user,
      'oai-authenticated-user-email': user + '@example.test',
    })
  let body
  if (post) {
    const raw = input instanceof ArrayBuffer
    body = raw ? input : JSON.stringify(input)
    headers['Content-Type'] = raw ? binary : json
    headers['Content-Length'] = String(raw ? input.byteLength : Buffer.byteLength(body))
  }
  const request = new Request(origin + '/api/' + path, {
    method: post ? 'POST' : 'GET',
    headers: { ...headers, ...extra },
    body,
  })
  const res = await shopApi(request, env)
  const file = res.headers.get('Content-Type') === binary
  const result = file ? await res.arrayBuffer() : await res.json()
  assert.equal(
    res.status,
    status,
    `${request.method} ${path} · ${user} · ${res.status} · ${result.error || ''}`,
  )
  assert.match(res.headers.get('Cache-Control'), /no-store/)
  if (status >= 400) assert.equal(typeof result.error, 'string')
  if (file) assert.match(res.headers.get('Content-Disposition'), /attachment/)
  counter++
  return result
}
const fileUrl = (name, nfc = false) =>
  'files?' +
  new URLSearchParams({
    name,
    kind: 'Modelo 3D',
    nfc: nfc ? '1' : '0',
    finish: 'Prueba local con acentos',
  })
async function box(x, y, z) {
  const mesh = new Mesh(new BoxGeometry(x, y, z))
  mesh.position.z = z / 2
  const buffer = await stl(mesh).arrayBuffer()
  assert.equal(buffer.byteLength, 84 + 12 * 50)
  return buffer
}
async function run() {
  await api(null, 'shop', undefined, 401)
  await api(client, 'shop', undefined, 400, { 'X-Impretam': '' })
  await api(owner, 'shop', starter, 403, { Origin: 'https://otro.example.test' })
  const store = await api(client, 'shop')
  assert.equal(store.admin, false)
  assert.deepEqual(store.rates, starter)
  assert.deepEqual(store.providers, { mp: false, stripe: false })
  assert.equal((await api(owner, 'shop')).admin, true)
  await api(client, 'shop', starter, 403)
  await api(owner, 'shop', { ...starter, active: true }, 400)
  await api(owner, 'shop', { ...starter, minimum: 0 }, 400)
  const rates = { pla: 3.25, petg: 4.5, minimum: 45, nfc: 20, ship: 139.99, active: false }
  assert.deepEqual((await api(owner, 'shop', rates)).rates, rates)
  assert.deepEqual((await api(other, 'shop')).rates, rates)
  console.log('✓ Tarifas autorizadas y modo de prueba sin pasarela')

  const a = await box(25, 25, 4),
    b = await box(20, 40, 25)
  await api(client, fileUrl('Incompleto'), b.slice(0, -50), 400)
  await api(client, fileUrl('Medida incorrecta'), b, 400, { 'Content-Length': '750' })
  assert.deepEqual(await api(client, 'files'), [])
  const discarded = await api(client, fileUrl('Borrador'), a, 201)
  await api(other, 'files/' + discarded.id + '/remove', {}, 404)
  await api(client, 'files/' + discarded.id + '/remove', {})
  await api(client, 'files/' + discarded.id, undefined, 404)
  assert.equal(await env.BUCKET.get('orders/' + discarded.id), null)
  const f = await api(client, fileUrl('Etiqueta de prueba', true), a, 201)
  const g = await api(client, fileUrl('Caja de prueba'), b, 201)
  const h = await api(other, fileUrl('Segundo cliente'), b, 201)
  assert.deepEqual(f.size, [25, 25, 4])
  assert.equal(f.volume, 2.5)
  assert.equal(f.nfc, true)
  assert.equal(f.locked, false)
  assert.equal(g.volume, 20)
  assert.equal(g.nfc, false)
  assert.deepEqual(await api(client, 'files/' + f.id), a)
  assert.deepEqual(await api(other, 'files/' + h.id), b)
  assert.deepEqual(await api(owner, 'files'), [])
  assert.deepEqual(
    (await api(other, 'files')).map((r) => r.id),
    [h.id],
  )
  assert.equal((await api(client, 'files')).length, 2)
  for (const user of [other, owner]) await api(user, 'files/' + f.id, undefined, 404)
  console.log('✓ STL binario medido, recuperado y eliminado. Archivos privados por cuenta')

  const lines = [
    { id: f.id, qty: 2, mat: 'PLA', color: colors[0] },
    { id: g.id, qty: 1, mat: 'PETG', color: colors[1] },
  ]
  const quote = amount(
    [
      { ...f, ...lines[0] },
      { ...g, ...lines[1] },
    ],
    'envio',
    rates,
  )
  assert.deepEqual(quote, { total: 35999, prints: 22000, ship: 13999 })
  const order = {
    ticket: randomUUID(),
    provider: 'mp',
    test: true,
    lines,
    mode: 'envio',
    total: quote.total,
    phone: '+52 (555) 000-0000',
    name: 'Cliente de prueba',
    cp: '01234',
    address: 'Dirección de prueba',
    note: 'Solo prueba',
  }
  for (const [patch, status] of [
    [{ test: false }, 409],
    [{ ticket: 'sin-folio' }, 400],
    [{ provider: 'otro' }, 400],
    [{ total: order.total - 1 }, 409],
    [{ name: '' }, 400],
    [{ phone: '555' }, 400],
    [{ cp: '1234' }, 400],
    [{ address: '' }, 400],
    [{ mode: 'otro' }, 400],
    [{ lines: [] }, 400],
    [{ lines: [{ ...lines[0], qty: 0 }] }, 400],
    [{ lines: [{ ...lines[0], color: 'Sin definir' }] }, 400],
    [{ lines: [{ ...lines[0], mat: 'Otro' }] }, 400],
    [{ lines: [{ ...lines[0], id: h.id }] }, 409],
  ])
    await api(client, 'orders', { ...order, ...patch }, status)
  await api(other, 'orders', order, 409)
  assert.equal(
    (await api(client, 'files')).every((file) => !file.locked),
    true,
  )
  assert.deepEqual(await api(client, 'orders'), [])
  const saved = await api(client, 'orders', order, 201)
  assert.equal(saved.state, 'demo')
  assert.equal(saved.provider, 'mp')
  assert.equal(saved.total, quote.total)
  assert.equal(saved.details.ship, quote.ship)
  assert.equal(saved.details.phone, '525550000000')
  assert.equal(saved.details.cp, '01234')
  assert.equal(saved.details.items.length, 2)
  assert.deepEqual(saved.details.rates, rates)
  assert.deepEqual(await api(client, 'orders', order), saved)
  assert.deepEqual(await api(client, 'orders'), [saved])
  assert.deepEqual(await api(client, 'orders/' + saved.id), saved)
  assert.deepEqual(await api(owner, 'orders/' + saved.id), saved)
  assert.deepEqual(await api(other, 'orders'), [])
  await api(other, 'orders/' + saved.id, undefined, 404)
  await api(client, 'orders?all=1', undefined, 403)
  assert.equal(
    (await api(client, 'files')).every((file) => file.locked),
    true,
  )
  assert.deepEqual(await api(owner, 'files/' + g.id), b)
  await api(other, 'files/' + g.id, undefined, 404)
  await api(owner, 'files/' + g.id + '/remove', {}, 409)
  await api(client, 'files/' + g.id + '/remove', {}, 409)
  for (const action of ['pay', 'verify']) await api(client, 'orders/' + saved.id + '/' + action, {}, 409)
  await api(client, 'orders/' + saved.id + '/status', { state: 'printing' }, 403)
  await api(owner, 'orders/' + saved.id + '/status', { state: 'printing' }, 409)
  console.log(
    '✓ Envío y NFC, recálculo del total, reintento sin duplicado, control del acceso tras el pedido',
  )

  const pickup = {
    ...order,
    mode: 'recoger',
    provider: 'stripe',
    lines: [{ ...lines[1], id: h.id }],
    total: 9000,
    phone: '5550000001',
    cp: '',
    address: '',
  }
  const second = await api(other, 'orders', pickup, 201)
  assert.notEqual(second.id, saved.id)
  assert.equal(second.details.ship, 0)
  assert.equal(second.details.cp, '')
  assert.equal(second.state, 'demo')
  assert.equal(second.provider, 'stripe')
  assert.deepEqual(await api(other, 'orders'), [second])
  assert.deepEqual(await api(client, 'orders'), [saved])
  assert.equal((await api(owner, 'orders?all=1')).length, 2)
  await api(client, 'orders/' + second.id, undefined, 404)
  await api(other, 'orders/' + second.id + '/pay', {}, 409)
  assert.equal(outbound, 0)
  console.log('✓ Recolección sin costo de envío y separación de pedidos por cliente')

  // Seed paid fixtures ONLY inside this disposable in-memory SQLite database.
  // This covers the workshop's fulfillment UI without starting any payment.
  for (const [record, steps] of [
    [saved, ['printing', 'ready', 'sent', 'done']],
    [second, ['printing', 'ready', 'done']],
  ]) {
    await env.DB.prepare("UPDATE orders SET state='paid' WHERE id=?").bind(record.id).run()
    const path = 'orders/' + record.id + '/status'
    await api(owner, path, { state: 'done' }, 409)
    for (const state of steps) assert.equal((await api(owner, path, { state })).state, state)
    await api(owner, path, { state: 'printing' }, 409)
  }
  assert.equal(outbound, 0)
  console.log(
    '✓ Seguimiento con registros ficticios en SQLite. ' +
      counter +
      ' solicitudes locales, cero conexiones de red',
  )
}
try {
  await run()
} finally {
  globalThis.fetch = originalFetch
  env.DB.close()
}
