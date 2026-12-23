import { expect, json } from './responses.js'
const day = 86400000
const tz = 'America/Mexico_City'
const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: tz })
export const dateKey = (time) => calendar.format(time)
const all = async (db, sql, ...args) =>
  (
    await db
      .prepare(sql)
      .bind(...args)
      .all()
  ).results

export async function activity(request, db, customer) {
  expect(request.method === 'POST')
  const { type, target } = await request.json()
  if (type === 'wholesale') {
    expect(customer, 'Inicia sesión para solicitar mayoreo.', 401)
    await db
      .prepare(
        `INSERT INTO trade_requests(account,created,status) VALUES (?,?,'pending')
      ON CONFLICT(account) DO UPDATE SET created=excluded.created,status='pending' WHERE status<>'pending'`,
      )
      .bind(customer.id, Date.now())
      .run()
  } else {
    expect(
      ['tool', 'download', 'search', 'product'].includes(type) &&
        typeof target === 'string' &&
        target.length <= 90,
    )
    const value = target.trim().toLowerCase().replace(/\s+/g, ' ')
    // Never store URLs, phone numbers, email addresses or file names from search boxes.
    if (/^[\p{L}\d _-]{2,60}$/u.test(value) && !/\d{7}/.test(value)) {
      const date = dateKey(Date.now())
      await db
        .prepare(
          `INSERT INTO site_hits(day,type,target,total) SELECT ?1,?2,?3,1 WHERE
        EXISTS(SELECT 1 FROM site_hits WHERE day=?1 AND type=?2 AND target=?3)
        OR (SELECT count(*) FROM site_hits WHERE day=?1 AND type=?2)<2000
        ON CONFLICT(day,type,target) DO UPDATE SET total=total+1`,
        )
        .bind(date, type, value)
        .run()
    }
  }
  return json({ ok: true })
}
const paid = "state IN ('paid','ready','sent','done')"
export async function stats(db, { days = 30 } = {}, role = 'admin') {
  expect([1, 7, 30, 90, 365].includes(days))
  // Mexico City uses UTC-6 for the supported reporting dates.
  const since = Date.parse(dateKey(Date.now()) + 'T00:00:00-06:00') - (days - 1) * day
  const data = { days, since }
  if (['admin', 'sales', 'costs'].includes(role)) {
    data.sales = await db
      .prepare(
        `SELECT count(*) AS orders,coalesce(sum(total_cents),0) AS gross,
      coalesce(sum(total_cents-(SELECT sum(net_cents) FROM sales_lines WHERE order_id=sales_orders.id)),0) AS shipping,count(distinct account) AS buyers,
      coalesce(sum(discount_cents),0) AS discounts FROM sales_orders WHERE ${paid} AND paid_at>=?`,
      )
      .bind(since)
      .first()
    data.graph = await all(
      db,
      `SELECT strftime('%Y-%m-%d',paid_at/1000,'unixepoch','-6 hours') date,
      sum(total_cents) total,count(*) n FROM sales_orders WHERE ${paid} AND paid_at>=? GROUP BY date ORDER BY date`,
      since,
    )
    const bySku = await all(
      db,
      `SELECT l.sku, max(l.name) name, sum(l.qty) qty, sum(l.net_cents) total,
      CASE WHEN count(l.cost_cents)=count(*) THEN sum(l.qty*l.cost_cents) END cost
      FROM sales_lines l JOIN sales_orders s ON s.id=l.order_id WHERE ${paid} AND s.paid_at>=? GROUP BY l.sku ORDER BY total DESC`,
      since,
    )
    if (role !== 'sales') {
      data.sales.cost = bySku.some((x) => x.cost == null)
        ? null
        : bySku.reduce((n, x) => n + x.cost, 0)
      const { priceSheet } = await import('./catalog.mjs')
      const sheet = await priceSheet(db)
      const lookup = new Map(sheet.products.map((x) => [x.sku, x.category]))
      const categories = new Map(sheet.categories.map((x) => [x.id, x.label]))
      const totals = new Map()
      for (const row of bySku) {
        const label = categories.get(lookup.get(row.sku)) || 'Sin categoría'
        totals.set(label, (totals.get(label) || 0) + row.total)
      }
      data.categories = Array.from(totals, ([name, total]) => ({ name, total })).sort(
        (a, b) => b.total - a.total,
      )
    }
    data.products = role === 'sales' ? bySku.map(({ cost, ...p }) => p) : bySku
  }
  if (['admin', 'sales'].includes(role)) {
    data.customers = await db.prepare('SELECT count(*) n FROM customers').first('n')
    data.pending = await db
      .prepare(
        "SELECT count(*) n FROM sales_orders WHERE state IN ('pending','paid','ready','sent')",
      )
      .first('n')
    data.requests = await db
      .prepare("SELECT count(*) n FROM trade_requests WHERE status='pending'")
      .first('n')
    data.recent = await all(
      db,
      `SELECT id,created,state,json_extract(details,'$.name') name,total_cents total FROM sales_orders ORDER BY created DESC LIMIT 7`,
    )
    data.customPrints = await all(
      db,
      `SELECT id,created,state,total,json_extract(details,'$.name') name FROM orders ORDER BY created DESC LIMIT 30`,
    )
  }
  if (['admin', 'promos'].includes(role)) {
    data.subscribers = await db.prepare('SELECT count(*) n FROM newsletter').first('n')
    data.hits = await all(
      db,
      `SELECT type,target,sum(total) n FROM site_hits WHERE day>=? GROUP BY type,target ORDER BY n DESC LIMIT 300`,
      dateKey(since),
    )
    data.drafts = await all(
      db,
      `SELECT updated, total_cents total, items FROM sales_drafts d WHERE updated BETWEEN ? AND ? ORDER BY updated DESC LIMIT 100`,
      Math.max(since, Date.now() - day * 30),
      Date.now() - 3600000,
    )
  }
  if (['admin', 'inventory'].includes(role)) {
    const { inventorySummary } = await import('./products.mjs')
    data.inventory = await inventorySummary(db)
  }
  return data
}

export async function customers(db, action, body) {
  if (action === 'list') {
    const search = String(body.search || '')
      .slice(0, 100)
      .trim()
    return all(
      db,
      `SELECT c.id,c.name,c.email,c.phone,c.created,count(o.id) orders,coalesce(sum(o.total_cents),0) spent,
      max(o.paid_at) last FROM customers c LEFT JOIN sales_orders o ON o.account=c.id AND o.${paid}
      WHERE instr(lower(c.email||' '||c.phone||' '||c.name||' '||c.id),lower(?))>0
      GROUP BY c.id ORDER BY spent DESC,c.created DESC LIMIT 500 OFFSET ?`,
      search,
      Math.max(0, Number(body.offset) || 0),
    )
  }
  expect(action === 'detail' && typeof body.id === 'string')
  const client = await db
    .prepare('SELECT id,name,email,phone,created FROM customers WHERE id=?')
    .bind(body.id)
    .first()
  expect(client, 'Cliente no encontrado.', 404)
  const sales = await all(
    db,
    `SELECT id,created,state,origin,total_cents total,coupon FROM sales_orders WHERE account=? ORDER BY created DESC`,
    body.id,
  )
  const prints = await all(
    db,
    'SELECT id,created,state,total FROM orders WHERE user=? ORDER BY created DESC',
    body.id,
  )
  const items = await all(
    db,
    `SELECT l.name, sum(l.qty) qty FROM sales_lines l JOIN sales_orders s ON s.id=l.order_id
    WHERE s.account=? AND ${paid} GROUP BY l.sku ORDER BY qty DESC LIMIT 8`,
    body.id,
  )
  return { client, sales, prints, items }
}
