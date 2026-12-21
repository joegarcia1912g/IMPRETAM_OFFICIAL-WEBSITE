// No outbound requests. Every provider response below is synthetic.
import assert from 'node:assert/strict'
import { initiate, verify } from '../../server/payments.js'

const id = 'bb7d196a-b7d7-47c2-8fdf-cb5a18c5d63d'
const total = 13207
const origin = 'https://example.test'
const back = origin + '/pedido/' + id
const sessions = 'https://api.stripe.com/v1/checkout/sessions'
const mp = 'https://api.mercadopago.com'
const prefs = mp + '/checkout/preferences'
const order = (provider) => ({ id, total, provider, pay: null })
const mockEnv = (test) => ({
  STRIPE_SECRET_KEY: ['sk', test ? 'test' : 'live', 'MOCK'].join('_'),
  MP_ACCESS_TOKEN: (test ? 'TEST-' : 'APP_USR-') + 'MOCK',
})
const nativeFetch = globalThis.fetch
const calls = []
let replies = []
globalThis.fetch = async (input, opts) => {
  calls.push({ url: new URL(input), ...opts })
  const result = replies.shift()
  if (!result) throw Error('unexpected mock request')
  if (result instanceof Error) throw result
  return result instanceof Response ? result : Response.json(result)
}
const last = () => calls[calls.length - 1]
const mock = (...responses) => {
  assert.equal(replies.length, 0, 'Unconsumed mock response')
  replies = responses
}
async function stripe(test) {
  const env = mockEnv(test)
  const o = order('stripe')
  const session = {
    id: 'cs_mock_123',
    url: 'https://checkout.stripe.com/c/pay/cs_mock_123#ok',
    client_reference_id: id,
    livemode: !test,
    mode: 'payment',
    currency: 'mxn',
    amount_total: total,
    status: 'open',
  }
  mock(session)
  o.pay = await initiate(o, env, origin)
  assert.deepEqual(o.pay, { id: session.id, url: session.url, test })
  const req = last()
  assert.equal(req.url.href, sessions)
  assert.equal(req.method, 'POST')
  assert.equal(req.headers['Idempotency-Key'], id)
  assert.equal(req.headers.Authorization, 'Bearer ' + env.STRIPE_SECRET_KEY)
  const form = new URLSearchParams(req.body)
  assert.equal(form.get('success_url'), back)
  assert.equal(form.get('cancel_url'), back)
  assert.equal(form.get('client_reference_id'), id)
  assert.equal(form.get('payment_intent_data[metadata][order_id]'), id)
  assert.equal(form.get('line_items[0][price_data][unit_amount]'), String(total))
  assert.equal(form.get('line_items[0][price_data][currency]'), 'mxn')
  assert.equal(await initiate(o, env, origin), o.pay)
  assert.equal(last(), req)
  const charge = { paid: true, captured: true, amount_refunded: 0, disputed: false }
  const pi = {
    id: 'pi_12345',
    currency: 'mxn',
    metadata: { order_id: id },
    status: 'succeeded',
    amount_received: total,
    latest_charge: charge,
  }
  const final = { ...session, payment_status: 'paid', status: 'complete', payment_intent: pi }
  mock(final)
  assert.equal(await verify(o, env), pi.id)
  assert.equal(last().method, 'GET')
  assert.equal(last().url.searchParams.get('expand[]'), 'payment_intent.latest_charge')
  assert.equal(last().url.pathname, '/v1/checkout/sessions/' + o.pay.id)
  for (const change of [
    { id: 'cs_other' },
    { client_reference_id: 'different' },
    { amount_total: total - 1 },
    { currency: 'usd' },
    { payment_status: 'unpaid' },
    { status: 'expired' },
    { mode: 'subscription' },
    { livemode: test },
    { payment_intent: null },
    { payment_intent: { ...pi, amount_received: total - 5 } },
    { payment_intent: { ...pi, metadata: { order_id: 'different' } } },
    { payment_intent: { ...pi, latest_charge: { ...charge, amount_refunded: 1 } } },
    { payment_intent: { ...pi, latest_charge: { ...charge, disputed: true } } },
  ]) {
    mock({ ...final, ...change })
    assert.equal(await verify(o, env), null)
  }
  assert.equal(await verify(o, mockEnv(!test)), null)
  assert.equal(await verify({ ...o, pay: { ...o.pay, test: !test } }, env), null)
  mock({ ...session, url: 'https://checkout.stripe.com.invalid' })
  await assert.rejects(() => initiate(order('stripe'), env, origin))
  mock({ ...session, amount_total: total + 1 })
  await assert.rejects(() => initiate(order('stripe'), env, origin))
}
async function mercado(test) {
  const env = mockEnv(test)
  const o = order('mp')
  const pref = {
    id: '123-abc-456',
    external_reference: id,
    collector_id: 123,
    init_point: 'https://www.mercadopago.com.mx/checkout/v1/redirect?pref_id=123-abc-456',
    back_urls: { success: back, pending: back, failure: back },
    items: [{ quantity: 1, currency_id: 'MXN', unit_price: '132.07' }],
  }
  mock({ elements: [] }, pref)
  o.pay = await initiate(o, env, origin)
  const req = last()
  assert.deepEqual(o.pay, { id: pref.id, url: pref.init_point, collector: '123', test })
  assert.equal(req.method, 'POST')
  assert.equal(req.url.href, prefs)
  assert.equal(req.headers['X-Idempotency-Key'], id)
  assert.equal(req.headers.Authorization, 'Bearer ' + env.MP_ACCESS_TOKEN)
  const body = JSON.parse(req.body)
  assert.equal(body.external_reference, id)
  assert.deepEqual(body.back_urls, pref.back_urls)
  assert.equal(body.items[0].unit_price, 132.07)
  assert.equal(body.items[0].currency_id, 'MXN')
  assert.equal(await initiate(o, env, origin), o.pay)
  assert.equal(last(), req)
  // Lost POST response followed by retry. Do not create a second preference.
  mock({ elements: [{ id: pref.id, external_reference: id }] }, pref)
  assert.deepEqual(await initiate(order('mp'), env, origin), o.pay)
  assert.equal(last().method, 'GET')
  assert.equal(last().url.href, prefs + '/' + pref.id)
  const tx = {
    id: 82719,
    status: 'approved',
    external_reference: id,
    live_mode: !test,
    collector_id: 123,
    captured: true,
    transaction_amount: '132.07',
    currency_id: 'MXN',
    transaction_amount_refunded: 0,
  }
  const merchant = {
    preference_id: pref.id,
    external_reference: id,
    payments: [{ ...tx, transaction_amount: 132.07 }],
  }
  mock({ results: [{ ...tx, status: 'pending' }, tx] }, { elements: [merchant] })
  assert.equal(await verify(o, env), String(tx.id))
  assert.equal(calls.at(-2).url.pathname, '/v1/payments/search')
  assert.equal(calls.at(-2).url.searchParams.get('external_reference'), id)
  assert.equal(last().url.searchParams.get('preference_id'), pref.id)
  assert.equal(last().url.pathname, '/merchant_orders/search')
  for (const change of [
    { status: 'pending' },
    { external_reference: 'other' },
    { live_mode: test },
    { collector_id: 612 },
    { transaction_amount: 132.069 },
    { currency_id: 'USD' },
    { status: 'rejected' },
    { captured: false },
    { transaction_amount_refunded: 1 },
    { transaction_amount: 132.06 },
  ]) {
    mock({ results: [{ ...tx, ...change }] })
    assert.equal(await verify(o, env), null)
  }
  for (const change of [
    { preference_id: 'other' },
    { cancelled: true },
    { payments: [{ ...tx, id: 20 }] },
  ]) {
    mock({ results: [tx] }, { elements: [{ ...merchant, ...change }] })
    assert.equal(await verify(o, env), null)
  }
  assert.equal(await verify(o, mockEnv(!test)), null)
  assert.equal(await verify({ ...o, pay: { ...o.pay, test: !test } }, env), null)
  mock(
    { elements: [] },
    { ...pref, init_point: 'https://www.mercadopago.com.mx@invalid.test/?pref_id=123-abc-456' },
  )
  await assert.rejects(() => initiate(order('mp'), env, origin))
}
try {
  for (const test of [false, true]) {
    await stripe(test)
    await mercado(test)
  }
  const env = mockEnv(false)
  const o = order('stripe')
  await assert.rejects(() => initiate(o, {}, origin))
  await assert.rejects(() => initiate(o, env, 'https://example.test/wrong'))
  await assert.rejects(() => initiate(o, env, 'http://example.test'))
  await assert.rejects(() => initiate({ ...o, provider: 'x' }, env, origin))
  await assert.rejects(() => initiate({ ...o, total: 0 }, env, origin))
  await assert.rejects(() => initiate({ ...o, total: 5.5 }, env, origin))
  await assert.rejects(() => initiate({ ...o, id: '../bad' }, env, origin))
  assert.equal(await verify(o, env), null)
  mock(new Response('private diagnostic', { status: 401 }))
  await assert.rejects(
    () => initiate(o, env, origin),
    (e) => !e.message.includes('private'),
  )
  mock(new Error('private timeout'))
  await assert.rejects(
    () => initiate(o, env, origin),
    (e) => !e.message.includes('private'),
  )
  for (const call of calls) {
    assert.equal(call.redirect, 'error')
    assert.equal(call.url.protocol, 'https:')
    assert.ok(['api.stripe.com', 'api.mercadopago.com'].includes(call.url.hostname))
    assert.equal(call.url.href.includes('MOCK'), false)
    assert.equal(call.body?.includes('MOCK') || false, false)
  }
  assert.equal(replies.length, 0)
  console.log(
    '✓ Checkout hospedado · Stripe y Mercado Pago en ambas modalidades, ' +
      calls.length +
      ' llamadas simuladas y cero solicitudes externas',
  )
} finally {
  globalThis.fetch = nativeFetch
}
