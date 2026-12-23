import assert from 'node:assert/strict'
import { database } from '../../server/database.mjs'
import { salesApi, salesAdmin, publishedPromotions } from '../../server/sales.mjs'
import { productAdmin } from '../../server/products.mjs'
import { wholesaleAction } from '../../server/wholesale.mjs'
import { RequestError } from '../../server/responses.js'

const { DB: db } = database(':memory:')
const actor = { role: 'admin', email: 'admin@example.test' }
const customer = 'a'.repeat(64)
const other = 'b'.repeat(64)
const sku = 'PLA-ROJO',
  fileSku = 'LLAVERO-LUMA-STL'
const admin = (action, body = {}, role = 'admin') =>
  salesAdmin(db, action, body, { ...actor, role })
const origin = 'https://example.test'
const api = (path = '', body, account = customer, source = origin) =>
  salesApi(
    new Request(origin + '/api/sales' + (path && !path.startsWith('?') ? '/' : '') + path, {
      method: body ? 'POST' : 'GET',
      headers: { Origin: source, 'X-Impretam': '1' },
      body: body ? JSON.stringify(body) : undefined,
    }),
    { DB: db },
    account,
  )
const call = async (...args) => (await api(...args)).json()
const read = (sql, ...args) =>
  db
    .prepare(sql)
    .bind(...args)
    .first()
const stock = async () => (await read('SELECT stock FROM product_items WHERE sku=?', sku)).stock
const coupon = (code, props = {}) =>
  admin(
    'saveCoupon',
    {
      code,
      title: 'Promoción ' + code,
      starts: '2020-01-01',
      ends: '2099-12-31',
      kind: 'percent',
      value: 10,
      ...props,
    },
    'promos',
  )
const sample = {
  items: [{ sku, qty: 3, unitCents: 1, wholesale: true, digital: true }],
  mode: 'recoger',
  name: 'Cliente',
  phone: '8330000000',
  note: 'Mostrador',
}
const change = (o, state, extras = {}) =>
  admin('change', { id: o.id, version: o.version, state, ...extras }, 'sales')
const ticket = () => crypto.randomUUID()
const noCosts = (value) =>
  assert.doesNotMatch(JSON.stringify(value), /cost(_cents|Cents)|actor|admin@example/i)

try {
  await productAdmin(
    db,
    'save',
    {
      revision: 0,
      changes: [
        { sku, retailMXN: 350, stock: 22, costMXN: 120, wholesaleMXN: 300, minimum: 3 },
        { sku: fileSku, retailMXN: 25 },
      ],
    },
    actor,
  )
  const bytes = Buffer.alloc(134)
  bytes.writeUInt32LE(1, 80)
  await productAdmin(db, 'upload', { bytes, meta: { name: 'luma.stl', sku: fileSku } }, actor)

  await assert.rejects(admin('list', {}, 'promos'), (e) => e.status === 403)
  await assert.rejects(admin('coupons', {}, 'sales'), (e) => e.status === 403)
  await assert.rejects(admin('saveCoupon', {}, 'inventory'), (e) => e.status === 403)
  await assert.rejects(
    call('create', sample, customer, 'https://other.test'),
    (e) => e.status === 403,
  )
  await assert.rejects(call('quote', sample, ''), (e) => e.status === 401)
  await assert.rejects(
    call('quote', { ...sample, items: [...sample.items, ...sample.items] }),
    RequestError,
  )
  await assert.rejects(call('quote', { ...sample, items: [{ sku, qty: 23 }] }), RequestError)
  await assert.rejects(coupon('INVALID', { value: 101 }), RequestError)
  await assert.rejects(coupon('BAD-SKU', { skus: ['PRODUCTO-QUE-NO-EXISTE'] }), RequestError)
  await assert.rejects(coupon('DATE', { starts: '2026-02-30' }), RequestError)
  await coupon('TRES', { kind: '3x2', published: true, skus: [sku], max_uses: 1 })
  await coupon('PRIMERA', { first_only: true, minimum_cents: 100000 })
  await coupon('AHORRO', { kind: 'amount', value: 505, per_account: 1 })
  await coupon('ENVIO', { kind: 'shipping' })
  await coupon('PAUSA', { enabled: false })
  await coupon('FIN', { ends: '2020-02-01' })
  await assert.rejects(coupon('TRES'), (e) => e.status === 409)
  assert.deepEqual(
    (await publishedPromotions(db)).map((row) => row.code),
    ['TRES'],
  )
  for (const code of ['PAUSA', 'FIN', 'ENVIO', 'FALSO'])
    await assert.rejects(call('quote', { ...sample, coupon: code }), RequestError)
  await assert.rejects(
    call('quote', { items: [{ sku, qty: 1 }], mode: 'recoger', coupon: 'PRIMERA' }),
    /mínimo/,
  )
  const freeShip = await call('quote', { ...sample, mode: 'envio', coupon: 'ENVIO' })
  assert.equal(freeShip.discount, 15000)
  assert.equal(freeShip.total, 105000)
  const mixed = await call('quote', {
    ...sample,
    items: [...sample.items, { sku: fileSku, qty: 1 }],
    coupon: 'AHORRO',
  })
  assert.equal(mixed.total, 107500 - 505)
  assert.equal(
    mixed.items.reduce((sum, l) => sum + l.netCents, 0),
    mixed.total,
  )
  const first = await call('quote', { ...sample, coupon: 'primera', draft: true })
  noCosts(first)
  assert.equal(first.total, 94500)
  assert.equal((await read('SELECT count(*) n FROM sales_drafts')).n, 1)
  await call('clear', {})
  assert.equal((await read('SELECT count(*) n FROM sales_drafts')).n, 0)
  const data = {
    ...sample,
    account: other,
    origin: 'manual',
    state: 'paid',
    coupon: 'TRES',
    ticket: ticket(),
    total: 70000,
  }
  await assert.rejects(call('create', { ...data, total: 1 }), (e) => e.status === 409)
  assert.equal(await stock(), 22)
  await call('quote', { ...data, draft: true })
  const [a, b] = await Promise.all([call('create', data), call('create', data)])
  assert.equal(a.id, b.id)
  assert.equal((await read('SELECT count(*) n FROM sales_drafts')).n, 0)
  assert.equal(await stock(), 19)
  assert.deepEqual(await publishedPromotions(db), [])
  const pending = await call(a.id)
  assert.equal(pending.origin, 'web')
  assert.equal(pending.state, 'pending')
  assert.equal(pending.items[0].netCents, 70000)
  assert.equal((await call()).length, 1)
  assert.deepEqual(await call('?offset=1'), [])
  await assert.rejects(call('?offset=-1'), RequestError)
  noCosts(pending)
  assert.equal((await call('', null, other)).length, 0)
  await assert.rejects(call(a.id, null, other), (e) => e.status === 404)
  await assert.rejects(call('quote', { ...sample, coupon: 'PRIMERA' }), /primera compra/)
  await assert.rejects(call('create', { ...data, ticket: ticket() }, other), RequestError)
  let order = await admin('detail', a, 'sales')
  noCosts(await admin('list', {}, 'sales'))
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a9sAAAAASUVORK5CYII=',
    'base64',
  )
  const upload = { bytes: png, meta: { id: a.id, name: 'captura.png' } }
  await assert.rejects(admin('fileAdmin', a, 'sales'), (e) => e.status === 404)
  await assert.rejects(admin('receipt', upload, 'promos'), (e) => e.status === 403)
  await assert.rejects(
    admin('receipt', { ...upload, bytes: Buffer.alloc(5_000_001) }),
    (e) => e.status === 413,
  )
  await assert.rejects(admin('receipt', { ...upload, bytes: Buffer.from('<html>') }), RequestError)
  await assert.rejects(
    admin('receipt', { ...upload, meta: { ...upload.meta, name: 'falso.pdf' } }),
    RequestError,
  )
  await assert.rejects(
    admin('receipt', { ...upload, meta: { ...upload.meta, id: ticket() } }),
    (e) => e.status === 404,
  )
  await admin('receipt', upload, 'sales')
  await assert.rejects(admin('receipt', upload, 'sales'), (e) => e.status === 409)
  await assert.rejects(admin('fileAdmin', a, 'promos'), (e) => e.status === 403)
  await assert.rejects(api('fileAdmin', a), (e) => e.status === 404)
  const receipt = await admin('fileAdmin', a, 'sales')
  assert.equal(receipt.headers.get('Content-Type'), 'image/png')
  assert.match(receipt.headers.get('Content-Disposition'), /attachment/)
  assert.deepEqual(Buffer.from(await receipt.arrayBuffer()), png)
  const withReceipt = await admin('detail', a)
  assert.equal(withReceipt.receipt.extension, 'png')
  assert.equal(withReceipt.state, 'pending')
  assert.equal(withReceipt.version, order.version)
  assert(!('receipt' in (await call(a.id))))
  assert.equal((await read('SELECT count(*) n FROM wholesale_lines')).n, 0)
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n')
  await admin('receipt', { bytes: pdf, meta: { id: a.id, name: 'comprobante.pdf', version: 1 } })
  assert.equal((await admin('detail', a)).receipt.version, 2)
  assert.deepEqual(Buffer.from(await (await admin('fileAdmin', a)).arrayBuffer()), pdf)
  await assert.rejects(change(order, 'done'), RequestError)
  order = await change(order, 'paid', { note: 'Referencia interna' })
  assert.equal(
    (await read('SELECT net_cents FROM wholesale_lines WHERE account=?', customer)).net_cents,
    70000,
  )
  const publicOrder = await call(a.id)
  assert(!JSON.stringify(publicOrder).includes('Referencia interna'))
  noCosts(publicOrder)
  order = await change(await change(order, 'ready'), 'done')
  const duplicate = await Promise.allSettled(
    [1, 2].map(() => change(order, 'refunded', { note: 'Devolución completa' })),
  )
  assert.equal(duplicate.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal(await stock(), 22)
  assert((await read('SELECT voided_at FROM wholesale_lines WHERE account=?', customer)).voided_at)
  assert.equal((await publishedPromotions(db)).length, 1)

  const manual = {
    ...sample,
    account: other,
    origin: 'whatsapp',
    mode: 'envio',
    cp: '01000',
    address: 'Calle de prueba 12',
    ticket: ticket(),
    items: [{ sku, qty: 9 }],
    total: 330000,
  }
  const made = await admin('create', manual, 'sales')
  let sale = await admin('detail', made, 'sales')
  sale = await change(await change(sale, 'paid'), 'ready')
  await assert.rejects(change(sale, 'sent'), RequestError)
  sale = await change(sale, 'sent', { carrier: 'Envíos', tracking: 'ABC-01' })
  assert.equal((await call(made.id, null, other)).tracking, 'ABC-01')
  await change(sale, 'done')
  await wholesaleAction(db, { action: 'approve', account: other }, new Set([sku]))
  await assert.rejects(call('quote', { ...sample, coupon: 'AHORRO' }, other), /mayoreo/)
  await coupon('MAYOREO', { allow_wholesale: true })
  assert.equal((await call('quote', { ...sample, coupon: 'MAYOREO' }, other)).total, 81000)

  const digital = await call('create', {
    ...sample,
    items: [{ sku: fileSku, qty: 1 }],
    total: 2500,
    ticket: ticket(),
  })
  const request = { ...digital, sku: fileSku }
  await assert.rejects(api('download', request), (e) => e.status === 404)
  const fileOrder = await change(await admin('detail', digital), 'paid')
  assert.equal(fileOrder.mode, 'digital')
  await assert.rejects(api('download', request, other), (e) => e.status === 404)
  assert.deepEqual(Buffer.from(await (await api('download', request)).arrayBuffer()), bytes)
  await change(fileOrder, 'refunded', { note: 'Ajuste' })
  await assert.rejects(api('download', request), (e) => e.status === 404)

  const reserve = () => call('create', { ...data, ticket: ticket() })
  const competing = await Promise.allSettled([reserve(), reserve()])
  assert.equal(competing.filter((x) => x.status === 'fulfilled').length, 1)
  const winner = competing.find((x) => x.status === 'fulfilled').value
  await change(await admin('detail', winner), 'cancelled', { note: 'Cancelación solicitada' })
  assert.equal(await stock(), 13)
  const hold = () =>
    call('create', {
      ...sample,
      ticket: ticket(),
      items: [{ sku, qty: 13 }],
      coupon: 'AHORRO',
      total: 454495,
    })
  const lastStock = await Promise.allSettled([hold(), hold()])
  assert.equal(lastStock.filter((result) => result.status === 'fulfilled').length, 1)
  assert.equal(await stock(), 0)
  assert.equal((await read("SELECT count(*) n FROM sales_orders WHERE coupon='AHORRO'")).n, 1)
  await assert.rejects(
    call('quote', { ...sample, items: [{ sku: fileSku, qty: 1 }], coupon: 'AHORRO' }),
    /límite/,
  )
  console.log(
    '✓ Pedidos, permisos, entrega, stock, promociones, devoluciones, mayoreo, comprobantes y descargas privadas',
  )
} finally {
  db.close()
}
