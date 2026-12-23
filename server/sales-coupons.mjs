import { expect, field } from './responses.js'
import { priceSheet } from './catalog.mjs'

const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Mexico_City' })
export const salesDate = (time) => localDate.format(time)
const expired = 'El cupón no está disponible o ya alcanzó su límite.'
const usage = `(SELECT count(*) FROM sales_orders s WHERE s.coupon=c.code
                AND s.state NOT IN ('cancelled','refunded'))`
const pesos = (cents) =>
  (cents / 100).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })

function integer(n, min = 0, max = 1_000_000) {
  expect(
    Number.isSafeInteger(n) && n >= min && n <= max,
    'Revisa los importes y los límites del cupón.',
  )
  return n
}

function validDate(value) {
  expect(
    typeof value === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value,
    'Revisa las fechas del cupón.',
  )
  return value
}

function normalize(value) {
  const code = field(value, 32).toUpperCase()
  expect(/^[A-Z0-9_-]{2,32}$/.test(code), 'Usa de 2 a 32 letras, números, guiones o guiones bajos.')
  return code
}

function description(row) {
  const types = {
    percent: row.value + '% de descuento',
    amount: pesos(row.value) + ' de descuento',
    shipping: 'Envío gratis',
    '3x2': '3×2 en piezas del mismo producto',
  }
  return [
    types[row.kind],
    row.minimum_cents && 'desde ' + pesos(row.minimum_cents),
    JSON.parse(row.skus).length && 'en productos seleccionados',
    row.first_only && 'primera compra',
    !row.allow_wholesale && 'sin combinar con mayoreo',
  ]
    .filter(Boolean)
    .join(' · ')
}

export async function publishedPromotions(db) {
  const today = salesDate(Date.now())
  const rows = (
    await db
      .prepare(
        `SELECT c.* FROM sales_coupons c
    WHERE enabled=1 AND published=1 AND starts<=? AND ends>=?
    AND (max_uses=0 OR max_uses>${usage}) ORDER BY ends, updated DESC LIMIT 12`,
      )
      .bind(today, today)
      .all()
  ).results
  return rows.map((row) => ({
    code: row.code,
    title: row.title,
    ends: row.ends,
    description: description(row),
  }))
}

export async function coupons(db) {
  const rows = (
    await db
      .prepare(`SELECT c.*, ${usage} AS uses FROM sales_coupons c ORDER BY updated DESC`)
      .all()
  ).results
  return rows.map((row) => ({ ...row, skus: JSON.parse(row.skus), description: description(row) }))
}

export async function saveCoupon(db, body, actor) {
  const { kind, skus = [], version = 0 } = body
  const code = normalize(body.code)
  const starts = validDate(body.starts)
  const ends = validDate(body.ends)
  expect(starts <= ends, 'La fecha final debe ser igual o posterior al inicio.')
  expect(['percent', 'amount', 'shipping', '3x2'].includes(kind), 'Elige un beneficio.')
  expect(
    Array.isArray(skus) &&
      skus.length <= 100 &&
      skus.every((s) => typeof s === 'string' && /^[a-z0-9._:-]{1,100}$/i.test(s)),
    'Revisa los códigos de producto.',
  )
  if (skus.length && body.enabled !== false) {
    const products = new Set((await priceSheet(db)).products.map((p) => p.sku))
    const unknown = skus.find((s) => !products.has(s))
    expect(!unknown, 'No se encontró el código de producto ' + unknown + '.')
  }
  const value =
    kind === 'percent'
      ? integer(body.value, 1, 100)
      : kind === 'amount'
        ? integer(body.value, 1, 999999999)
        : 0
  const args = [
    field(body.title, 90),
    kind,
    value,
    starts,
    ends,
    integer(body.minimum_cents ?? 0, 0, 999999999),
    integer(body.max_uses ?? 0),
    integer(body.per_account ?? 0),
    JSON.stringify([...new Set(skus)]),
    +(body.first_only === true),
    +(body.allow_wholesale === true),
    +(body.published === true),
    +(body.enabled !== false),
    actor.email,
    Date.now(),
    code,
  ]
  const result =
    version === 0
      ? await db
          .prepare(
            `INSERT INTO sales_coupons(title,kind,value,starts,ends,minimum_cents,max_uses,
        per_account,skus,first_only,allow_wholesale,published,enabled,actor,updated,code)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(code) DO NOTHING`,
          )
          .bind(...args)
          .run()
      : await db
          .prepare(
            `UPDATE sales_coupons SET title=?,kind=?,value=?,starts=?,ends=?,minimum_cents=?,
        max_uses=?,per_account=?,skus=?,first_only=?,allow_wholesale=?,published=?,enabled=?,actor=?,
        updated=?,version=version+1 WHERE code=? AND version=?`,
          )
          .bind(...args, integer(version, 1))
          .run()
  expect(result.meta.changes, 'El código ya existe o se modificó. Actualiza el panel.', 409)
  return { code }
}

// Allocate by cumulative subtotal. The sum of line discounts must equal the
// order discount exactly, including 1-cent remainders and large quantities.
function distribute(items, subtotal, discount) {
  let sum = 0,
    allocated = 0
  for (const item of items) {
    sum += item.netCents
    const next = Number((BigInt(sum) * BigInt(discount)) / BigInt(subtotal))
    item.netCents -= next - allocated
    allocated = next
  }
}

export async function discountFor(db, account, input, items, ship) {
  if (input == null || input === '') return { coupon: null, version: null, discount: 0 }
  const code = normalize(input)
  const today = salesDate(Date.now())
  const row = await db
    .prepare(
      `SELECT c.*, ${usage} AS uses,
    (SELECT count(*) FROM sales_orders WHERE account=? AND state NOT IN ('cancelled','refunded')) AS previous,
    (SELECT count(*) FROM sales_orders WHERE account=? AND coupon=c.code
     AND state NOT IN ('cancelled','refunded')) AS personal
    FROM sales_coupons c WHERE code=? AND enabled=1 AND starts<=? AND ends>=?`,
    )
    .bind(account, account, code, today, today)
    .first()
  expect(row && (!row.max_uses || row.uses < row.max_uses), expired)
  expect(
    account || !(row.first_only || row.per_account),
    'Este cupón requiere una cuenta de cliente.',
  )
  expect(!row.first_only || !row.previous, 'Cupón exclusivo para la primera compra en el catálogo.')
  expect(!row.per_account || row.personal < row.per_account, 'Alcanzaste el límite de este cupón.')
  const skus = new Set(JSON.parse(row.skus))
  const eligible = items.filter(
    (item) =>
      (!skus.size || skus.has(item.sku)) &&
      (row.allow_wholesale || !item.wholesale) &&
      (row.kind !== 'shipping' || !item.digital),
  )
  const subtotal = eligible.reduce((sum, x) => sum + x.netCents, 0)
  expect(subtotal > 0, 'El cupón no aplica a estos productos o precios de mayoreo.')
  expect(
    subtotal >= row.minimum_cents,
    'El mínimo en productos participantes es ' + pesos(row.minimum_cents) + '.',
  )
  let discount = 0
  if (row.kind === 'shipping') {
    expect(ship > 0, 'Selecciona envío a domicilio para usar este cupón.')
    discount = ship
  } else if (row.kind === '3x2') {
    for (const item of eligible) {
      const free = Math.floor(item.qty / 3) * item.unitCents
      item.netCents -= free
      discount += free
    }
    expect(
      discount > 0,
      'Para el 3×2 agrega al menos tres unidades del mismo producto participante.',
    )
  } else {
    discount =
      row.kind === 'amount'
        ? Math.min(row.value, subtotal)
        : Number((BigInt(subtotal) * BigInt(row.value) + 50n) / 100n)
    expect(discount > 0, 'El importe es demasiado bajo para aplicar el cupón.')
    distribute(eligible, subtotal, discount)
  }
  return { coupon: code, version: row.version, discount }
}
