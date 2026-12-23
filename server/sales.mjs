import { expect, field, validId, json, hidden, headers, RequestError } from './responses.js'
import { quoteProducts, stockCommands, privateProductFile } from './products.mjs'
import { priceSheet } from './catalog.mjs'
import { receiptFile, receiptInfo, saveReceipt } from './sales-receipts.mjs'
import {
  coupons,
  discountFor,
  publishedPromotions,
  salesDate,
  saveCoupon,
} from './sales-coupons.mjs'
export { publishedPromotions }

const settled = ['paid', 'ready', 'sent', 'done']
const active = ['pending', ...settled]
const states = [...active, 'cancelled', 'refunded']
const stale = 'El pedido cambió. Actualiza el panel para continuar.'
const accountPattern = /^[A-Za-z0-9@._:+|/=-]{1,255}$/
const q = (db, sql, ...args) => db.prepare(sql).bind(...args)
const rows = async (db, sql, ...args) => (await q(db, sql, ...args).all()).results
const folio = (id) => 'IMP-' + id.toUpperCase()
const maxAge = 30 * 86400000

function choices(state, mode) {
  switch (state) {
    case 'pending':
      return ['paid', 'cancelled']
    case 'paid':
      return [mode === 'digital' ? 'done' : 'ready', 'refunded']
    case 'ready':
      return [mode === 'envio' ? 'sent' : 'done', 'refunded']
    case 'sent':
      return ['done', 'refunded']
    case 'done':
      return ['refunded']
    default:
      return []
  }
}

function contact(body, mode) {
  const result = {
    name: field(body.name, 70),
    phone: field(body.phone, 22),
    note: field(body.note, 300, false),
    cp: '',
    address: '',
  }
  expect(
    /^[+0-9 ()-]+$/.test(result.phone) && /^\d{10,15}$/.test(result.phone.replace(/\D/g, '')),
    'Revisa tu celular.',
  )
  if (mode === 'envio') {
    result.cp = field(body.cp, 5)
    result.address = field(body.address, 220)
    expect(
      /^\d{5}$/.test(result.cp) && result.address.length >= 8,
      'Revisa el código postal y la dirección.',
    )
  }
  return result
}

async function price(db, account, body) {
  expect(
    Array.isArray(body.items) && body.items.length && body.items.length <= 100,
    'Elige de 1 a 100 productos.',
  )
  const selected = body.items.map((item) => {
    expect(
      typeof item?.sku === 'string' &&
        /^[a-z0-9._:-]{1,100}$/i.test(item.sku) &&
        Number.isSafeInteger(item.qty) &&
        item.qty > 0 &&
        item.qty <= 1000000,
      'Revisa productos y cantidades.',
    )
    return { sku: item.sku, qty: item.qty }
  })
  expect(
    new Set(selected.map((i) => i.sku)).size === selected.length,
    'Agrupa las cantidades del mismo producto.',
  )
  const items = await quoteProducts(db, account || 'invitado-mostrador', selected)
  let subtotal = 0
  for (const item of items) {
    item.netCents = item.unitCents * item.qty
    subtotal += item.netCents
  }
  expect(
    items.length === selected.length && Number.isSafeInteger(subtotal) && subtotal > 0,
    'Revisa los precios del pedido.',
  )
  const mode = items.every((item) => item.digital) ? 'digital' : body.mode
  expect(
    mode === 'recoger' ||
      mode === 'envio' ||
      (mode === 'digital' && items.every((item) => item.digital)),
    'Selecciona una opción de entrega.',
  )
  const rates = JSON.parse(
    await db.prepare("SELECT config FROM settings WHERE key='rates'").first('config'),
  )
  const ship = mode === 'envio' ? Math.round(rates.ship * 100) : 0
  const { coupon, version, discount } = await discountFor(db, account, body.coupon, items, ship)
  const total = subtotal + ship - discount
  expect(Number.isSafeInteger(total) && total >= 0, 'El importe supera el límite del pedido.')
  return { items, subtotal, mode, ship, coupon, version, discount, total }
}

const safeQuote = ({ items, subtotal, mode, ship, coupon, discount, total }) => ({
  items: items.map(({ sku, qty, unitCents, digital, name, netCents }) => ({
    sku,
    qty,
    unitCents,
    digital,
    name,
    netCents,
  })),
  subtotal,
  mode,
  ship,
  coupon,
  discount,
  total,
})

async function preview(db, account, body, web) {
  const quote = safeQuote(await price(db, account, body))
  if (web && body.draft === true) {
    const now = Date.now()
    const lines = quote.items.map(({ sku, qty }) => ({ sku, qty }))
    await db.batch([
      q(db, 'DELETE FROM sales_drafts WHERE updated<?', now - maxAge),
      q(
        db,
        `INSERT INTO sales_drafts(account,updated,items,total_cents) VALUES(?,?,?,?)
        ON CONFLICT(account) DO UPDATE SET updated=excluded.updated,items=excluded.items,total_cents=excluded.total_cents`,
        account,
        now,
        JSON.stringify(lines),
        quote.total,
      ),
    ])
  }
  return quote
}

async function create(db, account, body, actor) {
  const origin = actor ? body.origin : 'web'
  expect(!actor || ['manual', 'whatsapp'].includes(origin), 'Elige el origen de la venta.')
  expect(validId(body.ticket), 'Falta el identificador del pedido.')
  const previous = () =>
    q(
      db,
      'SELECT id FROM sales_orders WHERE account=? AND ticket=? AND origin=?',
      account,
      body.ticket,
      origin,
    ).first()
  const retry = await previous()
  if (retry) return retry
  const quote = await price(db, account, body)
  expect(body.total === quote.total, 'El total cambió. Revisa el pedido antes de confirmarlo.', 409)
  const details = contact(body, quote.mode)
  const id = crypto.randomUUID(),
    now = Date.now()
  const commands = [
    q(
      db,
      `INSERT INTO sales_orders(id,account,ticket,origin,created,updated,state,mode,details,
      subtotal_cents,ship_cents,discount_cents,total_cents,coupon,coupon_version)
      VALUES(?,?,?,?,?,?,'pending',?,?,?,?,?,?,?,?)`,
      id,
      account,
      body.ticket,
      origin,
      now,
      now,
      quote.mode,
      JSON.stringify(details),
      quote.subtotal,
      quote.ship,
      quote.discount,
      quote.total,
      quote.coupon,
      quote.version,
    ),
    ...quote.items.map((item) =>
      q(
        db,
        `INSERT INTO sales_lines(order_id,sku,name,qty,digital,unit_cents,cost_cents,net_cents)
      VALUES(?,?,?,?,?,?,?,?)`,
        id,
        item.sku,
        item.name,
        item.qty,
        +item.digital,
        item.unitCents,
        item.costCents ?? null,
        item.netCents,
      ),
    ),
    q(
      db,
      `INSERT INTO sales_events(order_id,version,created,actor,state,note) VALUES(?,1,?,?,'pending','')`,
      id,
      now,
      actor?.email || 'Tienda',
    ),
    ...stockCommands(db, quote.items, -1, id),
  ]
  if (!actor) commands.push(q(db, 'DELETE FROM sales_drafts WHERE account=?', account))
  try {
    await db.batch(commands)
    return { id }
  } catch (error) {
    const existing = await previous()
    if (existing) return existing
    if (error.message.includes('sales_coupon_conflict'))
      throw new RequestError('El cupón cambió o se agotó.', 409)
    if (/constraint|stock|existencias/i.test(error.message))
      throw new RequestError('Revisa las existencias y vuelve a intentarlo.', 409)
    throw error
  }
}

function summary(order, admin) {
  return {
    id: order.id,
    name: JSON.parse(order.details).name,
    state: order.state,
    mode: order.mode,
    origin: order.origin,
    created: order.created,
    updated: order.updated,
    total: order.total_cents,
    ...(admin ? { account: order.account, version: order.version } : {}),
  }
}

async function list(db, account, filter = {}) {
  const clauses = [],
    args = []
  const admin = account === null
  if (!admin) {
    clauses.push('account=?')
    args.push(account)
  } else {
    if (filter.state) {
      expect(states.includes(filter.state))
      clauses.push('state=?')
      args.push(filter.state)
    }
    if (filter.search) {
      const search = field(filter.search, 100).toLowerCase().replace(/^imp-/, '')
      clauses.push(`instr(lower(id || ' ' || details || ' ' || account || ' ' || tracking),?) > 0`)
      args.push(search)
    }
  }
  const offset = filter.offset ?? 0
  expect(Number.isSafeInteger(offset) && offset >= 0)
  const results = await rows(
    db,
    `SELECT * FROM sales_orders ${clauses.length ? 'WHERE ' + clauses.join(' AND ') : ''}
    ORDER BY created DESC,id LIMIT ? OFFSET ?`,
    ...args,
    admin ? 50 : 100,
    offset,
  )
  return results.map((row) => summary(row, admin))
}

async function detail(db, id, account) {
  expect(validId(id), hidden, 404)
  const order = await q(db, 'SELECT * FROM sales_orders WHERE id=?', id).first()
  const admin = account === null
  expect(order && (admin || order.account === account), hidden, 404)
  const items = await rows(
    db,
    `SELECT sku,name,qty,digital,unit_cents AS unitCents,net_cents AS netCents
    FROM sales_lines WHERE order_id=? ORDER BY rowid`,
    id,
  )
  const events = await rows(
    db,
    'SELECT created,state,actor,note FROM sales_events WHERE order_id=? ORDER BY version',
    id,
  )
  return {
    ...summary(order, admin),
    details: JSON.parse(order.details),
    subtotal: order.subtotal_cents,
    ship: order.ship_cents,
    coupon: order.coupon,
    discount: order.discount_cents,
    carrier: order.carrier,
    tracking: order.tracking,
    items,
    ...(admin
      ? { choices: choices(order.state, order.mode), events, receipt: await receiptInfo(db, id) }
      : {
          events: events
            .filter((e, j) => e.state !== events[j - 1]?.state)
            .map(({ state, created }) => ({ state, created })),
        }),
  }
}

async function change(db, body, actor) {
  const order = await detail(db, body.id, null)
  expect(body.version === order.version, stale, 409)
  const note = field(body.note, 300, false)
  const next = body.state || order.state
  const moved = next !== order.state
  expect(
    moved ? order.choices.includes(next) : note,
    'Cambio no permitido. Escribe una nota o elige otro estado.',
    409,
  )
  let { carrier, tracking } = order
  if (moved && next === 'sent') {
    carrier = field(body.carrier, 70)
    tracking = field(body.tracking, 90)
  }
  const returned = moved && (next === 'cancelled' || next === 'refunded')
  const paid = moved && next === 'paid'
  expect(!returned || note, 'Indica el motivo de la cancelación o devolución.')
  const now = Date.now()
  const commands = [
    // Unique event versions serialize concurrent transitions, including stock reversals.
    q(
      db,
      `INSERT INTO sales_events(order_id,version,created,actor,state,note) VALUES(?,?,?,?,?,?)`,
      order.id,
      order.version + 1,
      now,
      actor.email,
      next,
      note,
    ),
    q(
      db,
      `UPDATE sales_orders SET version=version+1,updated=?,state=?,carrier=?,tracking=?,
      paid_at=CASE WHEN ?=1 THEN ? ELSE paid_at END WHERE id=? AND version=?`,
      now,
      next,
      carrier,
      tracking,
      +paid,
      now,
      order.id,
      order.version,
    ),
  ]
  if (paid && order.account) {
    commands.push(
      q(
        db,
        `INSERT INTO wholesale_lines(account,folio,sale_date,sku,quantity,net_cents,recorded_at)
      SELECT account,?,?,sku,qty,net_cents,? FROM sales_lines JOIN sales_orders ON sales_orders.id=order_id
      WHERE order_id=? AND digital=0 AND net_cents>0 AND account<>''`,
        folio(order.id),
        salesDate(now),
        now,
        order.id,
      ),
    )
  }
  if (returned) {
    commands.push(...stockCommands(db, order.items, 1, order.id))
    if (next === 'refunded')
      commands.push(
        q(
          db,
          `UPDATE wholesale_lines SET voided_at=?
      WHERE folio=? AND voided_at IS NULL`,
          now,
          folio(order.id),
        ),
      )
  }
  try {
    await db.batch(commands)
  } catch (error) {
    if (/constraint|stock/i.test(error.message)) throw new RequestError(stale, 409)
    throw error
  }
  return detail(db, order.id, null)
}

async function download(db, account, body) {
  expect(validId(body.id) && typeof body.sku === 'string', hidden, 404)
  const model = await q(
    db,
    `SELECT o.state FROM sales_orders o JOIN sales_lines l ON l.order_id=o.id
    WHERE o.id=? AND o.account=? AND l.sku=? AND l.digital=1`,
    body.id,
    account,
    body.sku,
  ).first()
  expect(model && settled.includes(model.state), hidden, 404)
  const file = await privateProductFile(db, body.sku)
  expect(file, 'El taller debe facilitarte este archivo. Consulta tu pedido por WhatsApp.', 404)
  const suffix = file.filename.split('.').pop().toLowerCase()
  const type = { stl: 'model/stl', '3mf': 'model/3mf', zip: 'application/zip' }[suffix]
  expect(typeof type === 'string', hidden, 404)
  return new Response(file.body, {
    headers: {
      ...headers,
      'Content-Type': type,
      'Content-Disposition': `attachment; filename="${body.sku.replace(/[^a-z0-9_-]/gi, '_')}.${suffix}"`,
    },
  })
}

export async function salesAdmin(db, action, body = {}, actor) {
  const promo = ['coupons', 'saveCoupon'].includes(action)
  expect(
    ['admin', promo ? 'promos' : 'sales'].includes(actor?.role),
    'No tienes permiso para esta operación.',
    403,
  )
  expect(body && typeof body === 'object' && !Array.isArray(body))
  switch (action) {
    case 'coupons':
      return coupons(db)
    case 'saveCoupon':
      return saveCoupon(db, body, actor)
    case 'list':
      return list(db, null, body)
    case 'detail':
      return detail(db, body.id, null)
    case 'receipt':
      return saveReceipt(db, body, actor)
    case 'fileAdmin':
      return receiptFile(db, body.id)
    case 'change':
      return change(db, body, actor)
    case 'options': {
      const sheet = await priceSheet(db)
      return sheet.products
        .filter((p) => p.visible && !p.free && p.retailMXN > 0)
        .map(({ sku, name, digital }) => ({ sku, name, digital }))
    }
    case 'customers': {
      const search = field(body.search, 120).toLowerCase()
      expect(search.length >= 3, 'Escribe al menos tres caracteres.')
      return rows(
        db,
        `SELECT id,name,email,phone FROM customers
        WHERE instr(lower(name || ' ' || email || ' ' || phone),?) > 0 ORDER BY name LIMIT 12`,
        search,
      )
    }
    case 'drafts': {
      const drafts = await rows(
        db,
        `SELECT account,updated,items,total_cents AS total FROM sales_drafts
        WHERE updated>=? AND updated<=? ORDER BY updated DESC LIMIT 100`,
        Date.now() - maxAge,
        Date.now() - 3600000,
      )
      return drafts.map((row) => ({ ...row, items: JSON.parse(row.items) }))
    }
    case 'quote':
    case 'create': {
      const account = field(body.account, 255, false)
      expect(!account || accountPattern.test(account), 'Revisa el identificador del cliente.')
      return action === 'quote'
        ? preview(db, account, body, false)
        : create(db, account, body, actor)
    }
    default:
      throw new RequestError('Acción de ventas desconocida.', 404)
  }
}

export async function salesApi(request, env, account) {
  const url = new URL(request.url)
  const db = env.DB
  const path = url.pathname.match(/^\/api\/sales(?:\/([^/]+))?$/)
  expect(path, hidden, 404)
  const action = path[1]
  expect(request.headers.get('X-Impretam') === '1', 'Solicitud incorrecta.')
  if (request.method === 'GET' && action === 'promotions')
    return json(await publishedPromotions(db))
  expect(
    typeof account === 'string' && accountPattern.test(account),
    'Se requiere una sesión válida.',
    401,
  )
  if (request.method === 'GET') {
    const offset = Number(url.searchParams.get('offset') || 0)
    return json(action ? await detail(db, action, account) : await list(db, account, { offset }))
  }
  expect(request.method === 'POST', 'Método no disponible.', 405)
  expect(request.headers.get('Origin') === url.origin, 'Sesión no válida.', 403)
  expect(Number(request.headers.get('content-length')) < 60000, 'Solicitud demasiado grande.')
  const raw = await request.text()
  expect(raw.length < 60000, 'Solicitud demasiado grande.')
  let body
  try {
    body = JSON.parse(raw)
  } catch {
    throw new RequestError('Datos incompletos.')
  }
  expect(body && typeof body === 'object' && !Array.isArray(body))
  switch (action) {
    case 'quote':
      return json(await preview(db, account, body, true))
    case 'create':
      return json(await create(db, account, body, null))
    case 'download':
      return download(db, account, body)
    case 'clear':
      await q(db, 'DELETE FROM sales_drafts WHERE account=?', account).run()
      return json({ ok: true })
    default:
      throw new RequestError(hidden, 404)
  }
}
