import assert from 'node:assert/strict'
import { database } from '../../server/database.mjs'
import { wholesaleAction, wholesaleStatus } from '../../server/wholesale.mjs'
import { RequestError } from '../../server/responses.js'

const db = database(':memory:').DB
const eligible = new Set(['PLA-N', 'PLA-B'])
const account = 'a'.repeat(64)
const provider = 'auth0|customer-02'
const day = 86_400_000
const date = '2026-12-22'
const clock = Date.now
const now = Date.parse('2026-12-23T01:00:00Z') // December 22 in Mexico City
const daysAgo = (n) => new Date(Date.parse(date) - n * day).toISOString().slice(0, 10)
const admin = (action, input = {}) => wholesaleAction(db, { account, action, ...input }, eligible)
const add = (folio, fields = {}) =>
  admin('add', { folio, date, sku: 'PLA-N', qty: 6, net: '3000.00', ...fields })
const status = (id = account, skus = eligible) => wholesaleStatus(db, id, skus)
const failure = (status) => (error) => error instanceof RequestError && error.status === status

try {
  Date.now = () => now
  const empty = await status()
  assert.deepEqual(empty.monthly, { qty: 0, net: 0, qualified: false })
  assert.equal(empty.approved, false)
  assert.equal(empty.expiresAt, null)
  assert.equal('lines' in empty, false)
  await assert.rejects(admin('approve'), failure(409))
  await assert.rejects(admin('unknown'), failure(400))
  await assert.rejects(wholesaleAction(db, null, eligible), failure(400))
  for (const invalid of [
    { account: '' },
    { account: 'a OR 1=1' },
    { account: ['a'] },
    { account: 'a'.repeat(256) },
    { date: daysAgo(-1) },
    { date: '2026-02-29' },
    { date: '2026-12-00' },
    { sku: 'OTHER' },
    { sku: null },
    { folio: '../x' },
    { folio: '<script>' },
    { qty: -1 },
    { qty: 0.25 },
    { qty: '1' },
    { qty: 0 },
    { qty: Infinity },
    { net: -1 },
    { net: 0 },
    { net: '.01' },
    { net: 22.222 },
    { net: '2e6' },
    { net: true },
  ])
    await assert.rejects(add('invalid', invalid), failure(400))
  assert.deepEqual((await admin('status')).lines, [])

  // Purchases outside the current month cannot provide pieces for the monthly route.
  await add('F-001', { qty: 3 })
  await add('F-002', { qty: 6, date: daysAgo(30) })
  assert.deepEqual((await status()).monthly, { net: 3000, qty: 3, qualified: false })
  assert.deepEqual((await status()).annual, { net: 6000, qty: 9, qualified: false })
  await assert.rejects(admin('approve'), failure(409))
  await assert.rejects(add(' f-001 '), failure(409))
  await assert.rejects(add('F-001', { account: provider, sku: 'PLA-B' }), failure(409))
  await assert.rejects(add('F-001', { date: daysAgo(1), sku: 'PLA-B' }), failure(409))
  const review = await add('F-001', { sku: 'PLA-B', qty: 3, net: 1.01 })
  assert.deepEqual(review.monthly, { net: 3001.01, qty: 6, qualified: true })
  assert.equal(review.qualified, true)
  assert.equal(review.approved, false)
  const active = await admin('approve')
  assert.equal(active.approved, true)
  assert.equal(active.expiresAt, now + 90 * day)
  assert.equal((await status(account, new Set(['PLA-N']))).approved, false)
  assert.equal((await status(provider)).qualified, false)
  const id = active.lines.find((line) => line.sku === 'PLA-B').id
  await assert.rejects(admin('void', { id, account: provider }), failure(404))
  await assert.rejects(admin('void', { id: [id] }), failure(400))
  assert.equal((await status()).approved, true)
  const corrected = await admin('void', { id })
  assert.equal(corrected.approved, false)
  assert.equal(corrected.lines.find((line) => line.id === id).voided, true)
  await assert.rejects(admin('void', { id }), failure(404))
  await admin('revoke')
  const reentered = await add('F-001', { sku: 'PLA-B', qty: 3, net: 0.01 })
  assert.equal(reentered.approved, false)
  assert.equal(reentered.expiresAt, null)
  assert.equal(reentered.lines.length, 4)
  assert.equal((await admin('approve')).approved, true)
  assert.equal((await admin('revoke')).approved, false)

  // An exact one-cent threshold and both date cutoffs.
  await add('B-1', { account: provider, date: daysAgo(365), net: 40000 })
  await add('B-2', { account: provider, date: daysAgo(364), net: 33000, qty: 2 })
  await add('B-3', { account: provider, date: daysAgo(29), net: '2999.99' })
  const below = await status(provider)
  assert.deepEqual(below.monthly, { net: 2999.99, qty: 6, qualified: false })
  assert.deepEqual(below.annual, { net: 35999.99, qty: 8, qualified: false })
  await add('B-4', { account: provider, date: daysAgo(90), net: 0.01, qty: 1 })
  const yearly = await status(provider)
  assert.deepEqual(yearly.annual, { net: 36000, qty: 9, qualified: true })
  assert.equal(yearly.monthly.qualified, false)
  assert.equal(yearly.approved, false)
  assert.equal((await admin('approve', { account: provider })).approved, true)
  Date.now = () => now + day
  assert.equal((await status(provider)).approved, false)
  Date.now = () => now
  await add('B-5', { account: provider, net: 36000 })
  Date.now = () => now + 90 * day - 1
  assert.equal((await status(provider)).approved, true)
  Date.now = () => now + 90 * day
  const expired = await status(provider)
  assert.equal(expired.qualified, true)
  assert.equal(expired.approved, false)
  assert.equal((await status()).approved, false)
  console.log(
    '✓ Mayoreo con ventas verificadas, piezas y neto, aprobación, anulaciones, plazos y aislamiento',
  )
} finally {
  Date.now = clock
  db.close()
}
