import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { database } from '../../server/database.mjs'
import { createManager } from '../../server/manager.mjs'
import { manage } from '../../server/management.mjs'
import { teamRole } from '../../server/panel.mjs'
import { publicSite } from '../../server/site-content.mjs'
import { catalogView } from '../../server/catalog.mjs'
import { activity } from '../../server/insights.mjs'

const tempDir = mkdtempSync(join(tmpdir(), 'impretam-backup-'))
const { DB: db } = database(':memory:', tempDir)
const panel = createManager(db)
panel.server.listen(0, '127.0.0.1')
await once(panel.server, 'listening')
const { origin, hash } = new URL(panel.url())
const headers = {
  Origin: origin,
  Authorization: 'Bearer ' + hash.slice(1),
  'Content-Type': 'application/json',
  'X-Impretam': 'panel',
}
async function call(route, b = {}, status = 200, override = {}) {
  const res = await fetch(origin + '/panel/manage/' + route, {
    method: 'POST',
    headers: { ...headers, ...override },
    body: JSON.stringify(b),
  })
  const data = await res.json()
  assert.equal(res.status, status, route + ' ' + (data?.error || ''))
  return data
}
try {
  assert.equal((await fetch(origin)).status, 200)
  await call('user/me', {}, 403, { Authorization: '' })
  await call('user/me', {}, 403, { Origin: 'https://another.example' })
  assert.equal((await call('user/me')).role, 'admin')
  const user = 'user@example.test'
  await call('team/save', { email: user, role: 'sales', enabled: true })
  assert.equal(await teamRole(db, user, null), 'sales')
  await call('team/save', { email: user, role: 'sales', enabled: false })
  assert.equal(await teamRole(db, user, 'sales'), null)
  assert.equal(await teamRole(db, user, 'admin'), 'admin')
  for (const [role, part, action] of [
    ['sales', 'settings', 'get'],
    ['promos', 'customers', 'list'],
    ['inventory', 'marketing', 'list'],
    ['costs', 'products', 'category'],
    ['sales', 'wholesale', 'approve'],
  ]) {
    await assert.rejects(
      manage(db, part, action, {}, { role, email: user }),
      (e) => e.status === 403,
    )
  }
  const site = await call('site/get')
  const content = {
    ...site.content,
    announcement: 'Descuento de prueba',
    title: 'Novedades',
    slides: [{ title: 'Nuevos diseños', subtitle: '', image: '', label: 'Ver', href: '#tienda' }],
  }
  await call('site/save', { revision: 0, content })
  assert.equal((await (await publicSite(db)).json()).content, null)
  await call('site/publish', { revision: 0, content }, 409)
  await call('site/publish', { revision: 1, content: { ...content, logo: 'javascript:bad' } }, 400)
  await call('site/publish', { revision: 1, content })
  await call('site/save', { revision: 2, content: site.content })
  assert.deepEqual((await (await publicSite(db)).json()).content, content)
  await call('site/restore', { revision: 3, id: 1 })
  assert.equal((await call('site/get')).revision, 4)
  assert.equal((await call('site/get')).live, 2)
  const sku = 'PLA-ROJO'
  await call('products/save', {
    revision: 0,
    changes: [{ sku, retailMXN: 350, stock: 20, costMXN: 120, wholesaleMXN: 300, minimum: 3 }],
  })
  const account = crypto.randomUUID()
  await db
    .prepare('INSERT INTO customers(id,name,email,created,updated) VALUES(?,?,?,?,?)')
    .bind(account, 'Cliente de prueba', user, Date.now(), Date.now())
    .run()
  const req = (body) =>
    new Request('https://example.test/api/activity', { method: 'POST', body: JSON.stringify(body) })
  await activity(req({ type: 'wholesale' }), db, { id: account })
  await activity(req({ type: 'tool', target: 'Nombres' }), db, null)
  await activity(req({ type: 'search', target: 'private@email.test' }), db, null)
  const first = await call('wholesale/list')
  assert.equal(first.requests[0].account, account)
  const made = await call('sales/create', {
    account,
    origin: 'whatsapp',
    mode: 'recoger',
    name: 'Prueba',
    phone: '8331234567',
    ticket: crypto.randomUUID(),
    items: [{ sku, qty: 6 }],
    total: 210000,
  })
  const sale = await call('sales/detail', { id: made.id })
  await call('sales/change', { id: made.id, version: sale.version, state: 'paid' })
  await call('wholesale/approve', { account }, 409)
  await call('wholesale/rules', { ...first.rules, monthly: 2000 })
  await call('wholesale/approve', { account })
  await call('wholesale/special', { account, sku, price: 281 })
  const item = async (account) => (await catalogView(db, account)).prices.find((r) => r.sku === sku)
  assert.equal((await item(account)).wholesaleMXN, 281)
  assert.equal((await item('guest')).wholesaleMXN, undefined)
  const data = await call('reports/summary')
  assert.equal(data.sales.cost, 72000)
  assert.equal(data.sales.gross, 210000)
  assert.equal(data.hits.length, 1)
  assert.equal(data.inventory.count > 0, true)
  assert.equal((await call('customers/list'))[0].spent, 210000)
  assert.equal((await call('customers/detail', { id: account })).items[0].qty, 6)
  for (const role of ['sales', 'promos', 'inventory']) {
    const report = await manage(db, 'reports', 'summary', {}, { role })
    assert.equal(report.sales?.cost, undefined)
    assert.equal(report.products?.[0].cost, undefined)
  }
  await call('marketing/draft', { subject: 'Prueba', message: 'Hola', audience: 'general' })
  assert.equal((await call('marketing/list')).campaigns.length, 1)
  await call('settings/backup', {}, 400)
  const { path } = await call('settings/backup', { confirmed: true })
  const { DB: copy } = database(path)
  try {
    assert.equal(await copy.prepare('SELECT COUNT(*) AS n FROM campaigns').first('n'), 1)
  } finally {
    copy.close()
    unlinkSync(path)
    rmdirSync(tempDir)
  }
  assert.ok((await call('history/list')).length >= 10)
  console.log(
    'Panel verificado · permisos, versiones, informes, solicitudes, tarifas, campañas y ventas.',
  )
} finally {
  await new Promise((resolve) => panel.server.close(resolve))
  db.close()
}
