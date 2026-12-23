import { expect } from './responses.js'

const day = 86_400_000
export async function specialPrices(db,account) {
  const {results}=await db.prepare('SELECT sku,cents FROM trade_prices WHERE account=?').bind(account).all()
  return new Map(results.map(row=>[row.sku,row.cents/100]))
}
export const defaultRules = {monthly:3000, annual:36000, pieces:6, days:90, distributor:10000, starter:1000}
export async function tradeRules(db) {
  const row=await db.prepare("SELECT config FROM settings WHERE key='trade-rules'").first()
  return row ? {...defaultRules,...JSON.parse(row.config)} : defaultRules
}
const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Mexico_City' })

function accountId(account) {
  expect(
    typeof account === 'string' && /^[A-Za-z0-9@._:+|/=-]{1,255}$/.test(account),
    'Revisa el identificador del cliente.',
  )
  return account
}

function periods(now) {
  const today = calendar.format(now)
  const start = (days) => new Date(Date.parse(today) - (days - 1) * day).toISOString().slice(0, 10)
  return { today, month: start(30), year: start(365) }
}

// Never count draft orders, demo checkouts or a historical SKU removed from the list.
// The same calculation guards the INSERT, so approval cannot race a cancellation.
const progress = `WITH totals AS (
  SELECT
    coalesce(sum(net_cents) FILTER (WHERE sale_date >= ?1), 0) AS month_net,
    coalesce(sum(quantity) FILTER (WHERE sale_date >= ?1), 0) AS month_qty,
    coalesce(sum(net_cents), 0) AS year_net,
    coalesce(sum(quantity), 0) AS year_qty
  FROM wholesale_lines
  WHERE account = ?2 AND voided_at IS NULL AND sale_date BETWEEN ?3 AND ?4
    AND sku IN (SELECT value FROM json_each(?5))
), review AS (
  SELECT *, month_net >= ?6 AND month_qty >= ?8 AS monthly,
    year_net >= ?7 AND year_qty >= ?8 AS annual
  FROM totals
) `

function progressArgs(account, eligibleSkus, now, rules) {
  const { month, year, today } = periods(now)
  return [month, account, year, today, JSON.stringify([...eligibleSkus]),rules.monthly*100,rules.annual*100,rules.pieces]
}

export async function wholesaleStatus(db, account, eligibleSkus) {
  accountId(account)
  const now = Date.now()
  const rules = await tradeRules(db)
  const row = await db
    .prepare(
      progress +
        `SELECT *, (SELECT expires_at FROM wholesale_reviews
      WHERE account = ?2 ORDER BY id DESC LIMIT 1) AS expires_at FROM review`,
    )
    .bind(...progressArgs(account, eligibleSkus, now, rules))
    .first()
  const qualified = Boolean(row.monthly || row.annual)
  const approved = qualified && row.expires_at > now
  const level=approved ? (row.month_net>=rules.distributor*100?'Distribuidor':'Mayorista') :
    row.month_net>=rules.starter*100?'Emprendedor':'Cliente'
  return {
    rules, level,
    account,
    monthly: { net: row.month_net / 100, qty: row.month_qty, qualified: Boolean(row.monthly) },
    annual: { net: row.year_net / 100, qty: row.year_qty, qualified: Boolean(row.annual) },
    qualified,
    approved,
    expiresAt: row.expires_at,
  }
}

function toCents(net) {
  expect(
    ['string', 'number'].includes(typeof net) && /^\d{1,8}(?:\.\d{1,2})?$/.test(String(net)),
    'Indica el importe neto en MXN con un máximo de dos decimales.',
  )
  const [whole, fraction = ''] = String(net).split('.')
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  expect(cents > 0, 'El importe neto debe ser positivo.')
  return cents
}

async function recordLine(db, input, eligibleSkus, now) {
  const { account, date, sku, qty, net } = input
  const folio = typeof input.folio === 'string' ? input.folio.trim().toUpperCase() : ''
  expect(/^[A-Z0-9][A-Z0-9._/-]{0,79}$/.test(folio), 'Revisa el folio de venta.')
  expect(
    typeof date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0, 10) === date &&
      date <= periods(now).today,
    'Indica una fecha válida hasta hoy.',
  )
  expect(typeof sku === 'string' && eligibleSkus.has(sku), 'Este producto no participa en mayoreo.')
  expect(
    Number.isSafeInteger(qty) && qty > 0 && qty <= 1_000_000,
    'Indica una cantidad entera positiva.',
  )
  const result = await db
    .prepare(
      `INSERT INTO wholesale_lines
      (account, folio, sale_date, sku, quantity, net_cents, recorded_at)
      SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE NOT EXISTS (
        SELECT 1 FROM wholesale_lines WHERE folio = ?2 AND voided_at IS NULL
          AND (account <> ?1 OR sale_date <> ?3 OR sku = ?4)
      )`,
    )
    .bind(account, folio, date, sku, qty, toCents(net), now)
    .run()
  expect(
    result.meta.changes === 1,
    'El folio tiene otra cuenta, otra fecha o el mismo producto.',
    409,
  )
}

// Only the private administrator endpoint may call this function, including "status".
export async function wholesaleAction(db, input, eligibleSkus) {
  const account = accountId(input?.account)
  const now = Date.now()
  switch (input.action) {
    case 'status':
      break
    case 'add':
      await recordLine(db, input, eligibleSkus, now)
      break
    case 'void': {
      expect(Number.isSafeInteger(input.id) && input.id > 0, 'Selecciona una línea válida.')
      const result = await db
        .prepare(
          'UPDATE wholesale_lines SET voided_at=? WHERE id=? AND account=? AND voided_at IS NULL',
        )
        .bind(now, input.id, account)
        .run()
      expect(result.meta.changes === 1, 'No hay una línea activa con ese identificador.', 404)
      break
    }
    case 'approve': {
      const rules = await tradeRules(db)
      const result = await db
        .prepare(
          progress +
            `INSERT INTO wholesale_reviews (account, decision, reviewed_at, expires_at)
          SELECT ?2, 'approve', ?9, ?10 FROM review WHERE monthly OR annual`,
        )
        .bind(...progressArgs(account, eligibleSkus, now, rules), now, now + rules.days * day)
        .run()
      expect(result.meta.changes === 1, 'El cliente aún no cumple los requisitos de mayoreo.', 409)
      break
    }
    case 'revoke':
      await db
        .prepare(
          "INSERT INTO wholesale_reviews (account, decision, reviewed_at) VALUES (?, 'revoke', ?)",
        )
        .bind(account, now)
        .run()
      break
    default:
      expect(false, 'Acción de mayoreo desconocida.')
  }
  const status = await wholesaleStatus(db, account, eligibleSkus)
  const history = await db
    .prepare(
      `SELECT id, folio, sale_date AS date, sku, quantity AS qty,
      net_cents / 100.0 AS net, voided_at AS voided
      FROM wholesale_lines WHERE account=? ORDER BY sale_date DESC, id DESC`,
    )
    .bind(account)
    .all()
  return {
    ...status,
    lines: history.results.map((line) => ({ ...line, voided: line.voided !== null })),
  }
}
