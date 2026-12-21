// Server only. 'order' must be the authenticated buyer's server-priced DB row.
// Only provider responses can confirm payment. Redirect parameters are never read.
const stripeSessions = 'https://api.stripe.com/v1/checkout/sessions'
const mpApi = 'https://api.mercadopago.com'
const paymentId = /^[a-z0-9_-]{1,240}$/i
const paymentFailure = () => new Error('No se pudo validar la respuesta del proveedor de pago.')
const paymentNumber = (value) =>
  (typeof value === 'string' && /^[1-9]\d{0,22}$/.test(value)) ||
  (Number.isSafeInteger(value) && value > 0)

function paymentConfig(order, env) {
  if (
    !order ||
    typeof order.id !== 'string' ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(order.id) ||
    !Number.isSafeInteger(order.total) ||
    order.total < 1 ||
    !['stripe', 'mp'].includes(order.provider)
  )
    throw Error('Revisa el pedido antes de pagar.')
  const stripe = order.provider === 'stripe'
  const key = (stripe ? env.STRIPE_SECRET_KEY : env.MP_ACCESS_TOKEN)?.trim()
  if (!key || /\s/.test(key)) throw Error('Este método de pago aún no está disponible.')
  return { key, stripe, test: stripe ? /^(?:sk|rk)_test_/.test(key) : /^TEST-/i.test(key) }
}

async function paymentFetch(url, key, body, headers = {}) {
  // Never forward credentials on a redirect or log gateway bodies.
  try {
    const response = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Bearer ' + key,
        Accept: 'application/json',
        'Cache-Control': 'no-store',
        ...headers,
      },
      body,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) throw paymentFailure()
    const data = await response.json()
    if (!data || typeof data !== 'object') throw paymentFailure()
    return data
  } catch {
    throw Error('No se pudo consultar al proveedor de pago. Revisa tu pedido antes de volver a pagar.')
  }
}

function paymentLink(session, stripe) {
  if (
    !session ||
    typeof session.id !== 'string' ||
    !paymentId.test(session.id) ||
    typeof session.url !== 'string'
  )
    throw paymentFailure()
  let parsed
  try {
    parsed = new URL(session.url)
  } catch {
    throw paymentFailure()
  }
  const domains = stripe
    ? ['checkout.stripe.com']
    : ['www.mercadopago.com.mx', 'www.mercadopago.com', 'mercadopago.com.mx', 'mercadopago.com']
  if (
    parsed.protocol !== 'https:' ||
    parsed.username ||
    parsed.password ||
    parsed.port ||
    !domains.includes(parsed.hostname)
  )
    throw paymentFailure()
  if (!stripe && parsed.searchParams.get('pref_id') !== session.id) throw paymentFailure()
  return session
}

// The same MP amount can be a decimal string or a JSON number. Reject fractions
// of a cent instead of rounding an underpayment up to the order total.
function mpCents(value) {
  if (!['number', 'string'].includes(typeof value)) return null
  const m = /^(\d{1,13})(?:\.(\d{1,2})0*)?$/.exec(String(value))
  if (!m) return null
  return Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0'))
}

async function mpPreference(order, key, returnUrl) {
  const collection = mpApi + '/checkout/preferences'
  // Reuse the persisted preference even if a previous POST succeeded and its
  // response was lost. The caller must also serialize creation per order.
  const found = await paymentFetch(
    collection + '/search?external_reference=' + order.id + '&limit=10',
    key,
  )
  if (!Array.isArray(found.elements)) throw paymentFailure()
  const prior = found.elements.find((pref) => pref.external_reference === order.id)
  if (prior) {
    if (typeof prior.id !== 'string' || !paymentId.test(prior.id)) throw paymentFailure()
    const pref = await paymentFetch(collection + '/' + prior.id, key)
    if (pref.id !== prior.id) throw paymentFailure()
    return pref
  }
  return paymentFetch(
    collection,
    key,
    JSON.stringify({
      items: [
        {
          id: order.id,
          title: 'IMPRETAM · Impresión 3D',
          quantity: 1,
          currency_id: 'MXN',
          unit_price: order.total / 100,
        },
      ],
      external_reference: order.id,
      back_urls: { success: returnUrl, pending: returnUrl, failure: returnUrl },
      auto_return: 'approved',
    }),
    { 'Content-Type': 'application/json', 'X-Idempotency-Key': order.id },
  )
}

export async function initiate(order, env, origin) {
  const { key, stripe, test } = paymentConfig(order, env)
  if (order.pay?.url) return paymentLink(order.pay, stripe)
  if (typeof origin !== 'string' || !origin.startsWith('https://') || new URL(origin).origin !== origin)
    throw Error('La tienda necesita una dirección HTTPS válida.')
  const returnUrl = origin + '/pedido/' + order.id
  if (stripe) {
    const body = new URLSearchParams({
      mode: 'payment',
      client_reference_id: order.id,
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': 'mxn',
      'line_items[0][price_data][unit_amount]': String(order.total),
      'line_items[0][price_data][product_data][name]': 'IMPRETAM · Impresión 3D',
      'metadata[order_id]': order.id,
      'payment_intent_data[metadata][order_id]': order.id,
      'adaptive_pricing[enabled]': 'false',
      success_url: returnUrl,
      cancel_url: returnUrl,
      locale: 'es-419',
    })
    const checkout = await paymentFetch(stripeSessions, key, body.toString(), {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Idempotency-Key': order.id,
    })
    if (
      checkout.client_reference_id !== order.id ||
      checkout.currency !== 'mxn' ||
      checkout.amount_total !== order.total ||
      checkout.livemode !== !test ||
      checkout.mode !== 'payment' ||
      checkout.status !== 'open' ||
      !checkout.id?.startsWith('cs_')
    )
      throw paymentFailure()
    return paymentLink({ id: checkout.id, url: checkout.url, test }, true)
  }
  const pref = await mpPreference(order, key, returnUrl)
  const item = pref.items?.[0]
  if (
    pref.external_reference !== order.id ||
    pref.preference_expired ||
    !paymentNumber(pref.collector_id) ||
    pref.items?.length !== 1 ||
    item?.currency_id !== 'MXN' ||
    item.quantity !== 1 ||
    mpCents(item.unit_price) !== order.total ||
    !['success', 'pending', 'failure'].every((k) => pref.back_urls?.[k] === returnUrl)
  )
    throw paymentFailure()
  return paymentLink(
    { id: pref.id, url: pref.init_point, collector: String(pref.collector_id), test },
    false,
  )
}

export async function verify(order, env) {
  const { key, stripe, test } = paymentConfig(order, env)
  const pay = order.pay
  if (!pay || (pay.test === true) !== test || typeof pay.id !== 'string' || !paymentId.test(pay.id))
    return null
  if (stripe) {
    if (!pay.id.startsWith('cs_')) return null
    const session = await paymentFetch(
      stripeSessions + '/' + pay.id + '?expand[]=payment_intent.latest_charge',
      key,
    )
    const pi = session.payment_intent
    const charge = pi?.latest_charge
    if (
      session.id !== pay.id ||
      session.client_reference_id !== order.id ||
      session.mode !== 'payment' ||
      session.livemode !== !test ||
      session.status !== 'complete' ||
      session.payment_status !== 'paid' ||
      session.currency !== 'mxn' ||
      session.amount_total !== order.total ||
      pi?.metadata?.order_id !== order.id ||
      pi.status !== 'succeeded' ||
      pi.currency !== 'mxn' ||
      pi.amount_received !== order.total ||
      !/^pi_[a-z0-9]+$/i.test(pi.id) ||
      !charge?.paid ||
      !charge.captured ||
      charge.amount_refunded !== 0 ||
      charge.disputed
    )
      return null
    return pi.id
  }
  if (!paymentNumber(pay.collector)) return null
  const search = await paymentFetch(
    mpApi +
      '/v1/payments/search?external_reference=' +
      order.id +
      '&sort=date_created&criteria=desc&limit=50',
    key,
  )
  if (!Array.isArray(search.results)) throw paymentFailure()
  const matches = search.results.filter(
    (p) =>
      paymentNumber(p.id) &&
      p.external_reference === order.id &&
      p.status === 'approved' &&
      p.live_mode === !test &&
      p.captured !== false &&
      String(p.collector_id) === pay.collector &&
      p.currency_id === 'MXN' &&
      mpCents(p.transaction_amount) === order.total &&
      mpCents(p.transaction_amount_refunded) === 0,
  )
  if (!matches.length) return null
  // external_reference identifies our order, not an individual Checkout Pro
  // preference. Cross-check the approved payment against its merchant order.
  const orders = await paymentFetch(
    mpApi +
      '/merchant_orders/search?preference_id=' +
      pay.id +
      '&external_reference=' +
      order.id +
      '&limit=50',
    key,
  )
  if (!Array.isArray(orders.elements)) throw paymentFailure()
  for (const merchant of orders.elements) {
    if (
      merchant.preference_id !== pay.id ||
      merchant.external_reference !== order.id ||
      merchant.cancelled ||
      !Array.isArray(merchant.payments)
    )
      continue
    for (const transaction of merchant.payments) {
      if (
        transaction.status === 'approved' &&
        transaction.currency_id === 'MXN' &&
        mpCents(transaction.transaction_amount) === order.total &&
        matches.some((p) => String(p.id) === String(transaction.id))
      )
        return String(transaction.id)
    }
  }
  return null
}
