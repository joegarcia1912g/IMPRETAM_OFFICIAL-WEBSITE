import { randomUUID } from 'node:crypto'
import { colors, cost, starter } from '../web/src/shared/tariff.js'
import { expect, field, validId } from './responses.js'

// Private estimates only. Never create orders, reserve stock or credit sales.
export async function quotes(db, owner) {
  const rows = await db
    .prepare(
      'SELECT id,created,summary FROM customer_quotes WHERE customer_id=? ORDER BY created DESC LIMIT 50',
    )
    .bind(owner)
    .all()
  return rows.results.map(({ id, created, summary }) => ({ id, created, ...JSON.parse(summary) }))
}

export async function prepareQuote(db, owner, body) {
  const { size, volume, qty, mat, color } = body
  expect(
    Array.isArray(size) &&
      size.length === 3 &&
      size.every((n) => Number.isFinite(n) && n > 0 && n <= 1001) &&
      Number.isFinite(volume) &&
      volume > 0 &&
      volume <= 1000001 &&
      Number.isInteger(qty) &&
      qty >= 1 &&
      qty <= 50 &&
      ['PLA', 'PETG'].includes(mat) &&
      colors.includes(color),
    'Revisa las medidas y opciones de la cotización.',
  )
  const settings = await db.prepare("SELECT config FROM settings WHERE key='rates'").first('config')
  const rates = settings ? JSON.parse(settings) : starter
  const item = {
    name: field(body.name, 100),
    finish: field(body.finish, 210, false),
    nfc: body.nfc === true,
    size: size.map((n) => +n.toFixed(2)),
    mat,
    color,
    qty,
  }
  const summary = { ...item, estimate: cost({ ...item, volume }, rates) }
  const id = randomUUID(),
    created = Date.now()
  const result = await db
    .prepare(
      'INSERT INTO customer_quotes(id,customer_id,summary,created) ' +
        'SELECT ?,?,?,? WHERE (SELECT count(*) FROM customer_quotes WHERE customer_id=?)<50',
    )
    .bind(id, owner, JSON.stringify(summary), created, owner)
    .run()
  expect(
    result.meta.changes,
    'Ya tienes 50 cotizaciones. Elimina una desde Mi cuenta para guardar otra.',
    409,
  )
  return { id, created, ...summary }
}

export async function removeQuote(db, owner, id) {
  const result =
    validId(id) &&
    (await db
      .prepare('DELETE FROM customer_quotes WHERE id=? AND customer_id=?')
      .bind(id, owner)
      .run())
  expect(result?.meta.changes, 'No se encontró esa cotización.', 404)
}
