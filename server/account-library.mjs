import { randomUUID, createHash } from 'node:crypto'
import { crc32 } from 'node:zlib'
import { expect, field, headers, json, validId } from './responses.js'

const missing = 'No se encontró ese elemento.'
export async function library(db, customer) {
  const { favorites } = await db
    .prepare('SELECT favorites FROM customers WHERE id=?')
    .bind(customer)
    .first()
  const { results } = await db
    .prepare(
      'SELECT id,name,tool,length(body) AS bytes,created FROM customer_designs WHERE customer_id=? ORDER BY created DESC',
    )
    .bind(customer)
    .all()
  return { favorites: JSON.parse(favorites), designs: results }
}

export async function downloadDesign(db, customer, id) {
  const row =
    validId(id) &&
    (await db
      .prepare('SELECT body FROM customer_designs WHERE customer_id=? AND id=?')
      .bind(customer, id)
      .first())
  expect(row, missing, 404)
  return new Response(row.body, {
    headers: {
      ...headers,
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': 'attachment; filename="proyecto.impretam"',
    },
  })
}

// Validate the portable envelope and its CRC before storing it. The editor
// performs the tool-specific validation again before opening the project.
export async function saveDesign(db, customer, request) {
  const body = Buffer.from(await request.arrayBuffer())
  const error = 'Elige un proyecto .impretam válido de hasta 8 MB.'
  expect(
    body.length <= 8e6 && body.length > 16 && body.subarray(0, 8).toString() === 'IMPRETAM',
    error,
  )
  const size = body.readUInt32LE(8)
  expect(
    size <= 2500000 &&
      size + 16 <= body.length &&
      crc32(body.subarray(16)) === body.readUInt32LE(12),
    error,
  )
  let info
  try {
    info = JSON.parse(body.subarray(16, 16 + size).toString('utf8'))
  } catch {
    expect(false, error)
  }
  expect(
    info?.version === 1 &&
      typeof info.id === 'string' &&
      /^[a-z0-9-]{1,64}$/.test(info.id) &&
      info.params &&
      typeof info.params === 'object' &&
      !Array.isArray(info.params) &&
      typeof info.filename === 'string' &&
      (info.filename
        ? !!(body.length > size + 16 && /\.(3mf|stl|obj)$/i.test(info.filename))
        : body.length === size + 16),
    error,
  )
  const name = field(info.name, 100)
  const digest = createHash('sha256').update(body).digest('hex')
  const result = await db
    .prepare(
      'INSERT INTO customer_designs(id,customer_id,name,tool,digest,body,created) ' +
        'SELECT ?,?,?,?,?,?,? WHERE (SELECT count(*)<24 AND coalesce(sum(length(body)),0)+?<=32000000 FROM customer_designs WHERE customer_id=?) ' +
        'ON CONFLICT(customer_id,digest) DO NOTHING',
    )
    .bind(randomUUID(), customer, name, info.id, digest, body, Date.now(), body.length, customer)
    .run()
  if (!result.meta.changes) {
    const duplicate = await db
      .prepare('SELECT 1 FROM customer_designs WHERE customer_id=? AND digest=?')
      .bind(customer, digest)
      .first()
    expect(
      duplicate,
      'Tu cuenta admite hasta 24 proyectos y 32 MB. Elimina uno para poder guardar otro.',
      409,
    )
  }
  return json({ ok: true, duplicate: !result.meta.changes })
}

export async function removeDesign(db, customer, id) {
  const row =
    validId(id) &&
    (await db
      .prepare('DELETE FROM customer_designs WHERE customer_id=? AND id=?')
      .bind(customer, id)
      .run())
  expect(row?.meta.changes, missing, 404)
}

export async function saveFavorites(db, customer, favorites) {
  expect(
    Array.isArray(favorites) &&
      favorites.length <= 256 &&
      favorites.every((item) => typeof item === 'string' && /^[a-z0-9_-]{1,80}$/i.test(item)),
    'Revisa los favoritos.',
  )
  await db
    .prepare('UPDATE customers SET favorites=?,updated=? WHERE id=?')
    .bind(JSON.stringify([...new Set(favorites)]), Date.now(), customer)
    .run()
}
