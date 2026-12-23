import { createHash, randomUUID } from 'node:crypto'
import { expect, field } from './responses.js'
const { RESEND_API_KEY: key, IMPRETAM_FROM: from, IMPRETAM_PUBLIC_ORIGIN: origin } = process.env
export const mailReady = () => !!(key && from)
const campaignsReady = () => mailReady() && /^https:\/\/[a-z\d.-]+$/i.test(origin || '')
async function deliver(to, subject, text, id) {
  expect(mailReady(), 'Falta configurar el envío de correos.', 503)
  const result = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + key,
      'Content-Type': 'application/json',
      'Idempotency-Key': id,
    },
    body: JSON.stringify({ from, to: [to], subject, text }),
    signal: AbortSignal.timeout(12000),
  })
  expect(
    result.ok,
    'El proveedor no aceptó el correo. Revisa la configuración e inténtalo de nuevo.',
    502,
  )
}
export async function sendCode(email, code) {
  return deliver(
    email,
    'Tu código de acceso a IMPRETAM',
    'Tu código para entrar a IMPRETAM es ' +
      code +
      '. No lo compartas. Si no lo solicitaste, ignora este mensaje.',
    randomUUID(),
  )
}
export async function unsubscribe(db, req, res) {
  const key = new URL(req.url, 'http://localhost').searchParams.get('id')
  expect(key && /^[a-f0-9-]{36}$/.test(key))
  const row = await db.prepare('SELECT email FROM mail_preferences WHERE token=?').bind(key).first()
  expect(row, 'No se encontró el enlace.', 404)
  if (req.method === 'POST') {
    await db.batch([
      db.prepare('DELETE FROM newsletter WHERE email=?').bind(row.email),
      db.prepare('UPDATE mail_preferences SET stopped=? WHERE token=?').bind(Date.now(), key),
    ])
  } else expect(req.method === 'GET')
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; form-action 'self'; frame-ancestors 'none'",
  })
  res.end(
    '<meta name="viewport" content="width=device-width"><title>IMPRETAM</title><h1>IMPRETAM</h1>' +
      (req.method === 'POST'
        ? '<p>Te dimos de baja de las promociones.</p>'
        : '<form method="post"><button>Dejar de recibir promociones</button></form>'),
  )
}
async function audience(db, group) {
  const filter = {
    general: '',
    repeat:
      "AND (SELECT count(*) FROM sales_orders s WHERE s.account=c.id AND s.state IN ('paid','ready','sent','done'))>=2",
    carts:
      'AND EXISTS(SELECT 1 FROM sales_drafts d WHERE d.account=c.id AND d.updated BETWEEN unixepoch()*1000-2592000000 AND unixepoch()*1000-3600000)',
  }
  expect(Object.hasOwn(filter, group))
  return (
    await db
      .prepare(
        `SELECT DISTINCT n.email,n.consent_at FROM newsletter n LEFT JOIN customers c ON n.email=c.email AND c.verified_email=1
      WHERE 1=1 ${filter[group]} ORDER BY n.consent_at DESC`,
      )
      .all()
  ).results
}
export async function marketing(db, action, body) {
  if (action === 'list') {
    const { availabilityAlerts } = await import('./products.mjs')
    const subs = await audience(db, 'general')
    const campaigns = (
      await db.prepare('SELECT * FROM campaigns ORDER BY created DESC LIMIT 50').all()
    ).results
    const alerts = await availabilityAlerts(db)
    return {
      subs,
      campaigns,
      alerts,
      ready: campaignsReady(),
      repeat: (await audience(db, 'repeat')).length,
      carts: (await audience(db, 'carts')).length,
    }
  }
  if (action === 'remove') {
    await db.prepare('DELETE FROM newsletter WHERE email=?').bind(field(body.email, 254)).run()
    return { ok: true }
  }
  if (action === 'draft') {
    expect(['general', 'repeat', 'carts'].includes(body.audience))
    const id = randomUUID()
    const message = typeof body.message === 'string' ? body.message.trim() : ''
    expect(message && message.length <= 8000, 'Revisa el contenido de la campaña.')
    await db
      .prepare('INSERT INTO campaigns(id,audience,subject,message,created) VALUES (?,?,?,?,?)')
      .bind(id, body.audience, field(body.subject, 170), message, Date.now())
      .run()
    return { id }
  }
  expect(campaignsReady(), 'Configura un remitente y el dominio de IMPRETAM para enviar.', 503)
  expect(body.confirmed === true, 'Confirma el envío.')
  if (action === 'notify') {
    const { availabilityAlerts } = await import('./products.mjs')
    const row = (await availabilityAlerts(db)).find(
      (a) => a.email === body.email && a.sku === body.sku,
    )
    expect(row, 'Esta solicitud ya no está disponible.', 409)
    const alertId = createHash('sha256')
      .update(JSON.stringify([row.email, row.sku, row.consentAt]))
      .digest('hex')
    await deliver(
      row.email,
      'Ya está disponible en IMPRETAM',
      row.name + ' volvió a estar disponible. Consulta el catálogo en ' + origin + '/#tienda',
      'stock-' + alertId,
    )
    await db
      .prepare('UPDATE product_alerts SET notified_at=? WHERE sku=? AND email=?')
      .bind(Date.now(), row.sku, row.email)
      .run()
    return { ok: true }
  }
  expect(action === 'send')
  const campaign = await db
    .prepare('SELECT * FROM campaigns WHERE id=?')
    .bind(field(body.id, 36))
    .first()
  expect(campaign && !campaign.sent, 'Elige un borrador pendiente de envío.', 409)
  const list = await audience(db, campaign.audience)
  expect(list.length, 'No hay contactos suscritos para este segmento.')
  const already = new Set(
    (
      await db
        .prepare('SELECT recipient FROM campaign_deliveries WHERE campaign=?')
        .bind(campaign.id)
        .all()
    ).results.map((x) => x.recipient),
  )
  const pending = list.filter((x) => !already.has(x.email))
  for (const { email } of pending.slice(0, 10)) {
    await db
      .prepare('INSERT OR IGNORE INTO mail_preferences(token,email) VALUES (?,?)')
      .bind(randomUUID(), email)
      .run()
    const token = await db
      .prepare(
        'SELECT token FROM mail_preferences WHERE email=? AND EXISTS(SELECT 1 FROM newsletter WHERE email=?)',
      )
      .bind(email, email)
      .first('token')
    if (!token) continue
    const footer =
      '\n\nIMPRETAM · ' +
      origin +
      '\nCancelar suscripción · ' +
      origin +
      '/api/unsubscribe?id=' +
      token
    await deliver(email, campaign.subject, campaign.message + footer, campaign.id + '-' + token)
    await db
      .prepare('INSERT OR IGNORE INTO campaign_deliveries VALUES(?,?,?)')
      .bind(campaign.id, email, Date.now())
      .run()
    await new Promise((resolve) => setTimeout(resolve, 550))
  }
  const remaining = Math.max(0, pending.length - 10)
  if (!remaining)
    await db.prepare('UPDATE campaigns SET sent=? WHERE id=?').bind(Date.now(), campaign.id).run()
  return { remaining }
}
