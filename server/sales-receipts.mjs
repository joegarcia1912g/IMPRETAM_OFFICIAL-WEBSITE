import { expect, headers, hidden, validId } from './responses.js'

const types = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg' }

function extensionFor(name, bytes) {
  const match = typeof name === 'string' && name.match(/\.(pdf|png|jpe?g)$/i)
  const ext = match && match[1].toLowerCase().replace('jpeg', 'jpg')
  if (
    ext === 'png' &&
    bytes.length >= 57 &&
    bytes.subarray(0, 16).toString('hex') === '89504e470d0a1a0a0000000d49484452' &&
    bytes.readUInt32BE(16) &&
    bytes.readUInt32BE(20) &&
    bytes.subarray(-12).toString('hex') === '0000000049454e44ae426082'
  )
    return ext
  if (
    ext === 'jpg' &&
    bytes.length >= 32 &&
    bytes.readUInt16BE(0) === 0xffd8 &&
    bytes[2] === 0xff &&
    bytes.includes(Buffer.from([0xff, 0xda])) &&
    bytes.readUInt16BE(bytes.length - 2) === 0xffd9
  )
    return ext
  if (
    ext === 'pdf' &&
    /^%PDF-[12]\.\d/.test(bytes.subarray(0, 8).toString('latin1')) &&
    bytes.includes(Buffer.from('endobj')) &&
    /%%EOF\s*$/.test(bytes.subarray(-128).toString('latin1'))
  )
    return ext
  expect(false, 'El archivo no coincide con un documento PDF, PNG o JPEG.')
}

export async function saveReceipt(db, body, actor) {
  const { id, name, version = 0 } = body.meta || {}
  expect(validId(id) && Number.isSafeInteger(version) && version >= 0)
  expect(
    body.bytes instanceof Uint8Array && body.bytes.byteLength > 0,
    'Elige un comprobante con contenido.',
  )
  expect(body.bytes.byteLength <= 5_000_000, 'El comprobante supera 5 MB.', 413)
  const bytes = Buffer.from(body.bytes.buffer, body.bytes.byteOffset, body.bytes.byteLength)
  const ext = extensionFor(name, bytes)
  expect(await db.prepare('SELECT 1 FROM sales_orders WHERE id=?').bind(id).first(), hidden, 404)
  // Replace only the receipt shown to the operator. No payment status is inferred.
  const now = Date.now()
  const result =
    version === 0
      ? await db
          .prepare(
            `INSERT INTO sales_receipts(order_id,version,extension,body,actor,uploaded)
      VALUES(?,1,?,?,?,?) ON CONFLICT(order_id) DO NOTHING`,
          )
          .bind(id, ext, bytes, actor.email, now)
          .run()
      : await db
          .prepare(
            `UPDATE sales_receipts SET version=version+1,extension=?,body=?,actor=?,uploaded=?
      WHERE order_id=? AND version=?`,
          )
          .bind(ext, bytes, actor.email, now, id, version)
          .run()
  expect(result.meta.changes, 'El comprobante cambió. Vuelve a abrir el pedido.', 409)
  return { id, version: version + 1 }
}

export async function receiptInfo(db, id) {
  return db
    .prepare(
      `SELECT version,extension,uploaded,actor,length(body) AS size FROM sales_receipts
    WHERE order_id=?`,
    )
    .bind(id)
    .first()
}

export async function receiptFile(db, id) {
  expect(validId(id), hidden, 404)
  const file = await db
    .prepare('SELECT extension,body FROM sales_receipts WHERE order_id=?')
    .bind(id)
    .first()
  expect(file, hidden, 404)
  return new Response(file.body, {
    headers: {
      ...headers,
      'Content-Type': types[file.extension],
      'Content-Disposition': `attachment; filename="comprobante-${id}.${file.extension}"`,
    },
  })
}
