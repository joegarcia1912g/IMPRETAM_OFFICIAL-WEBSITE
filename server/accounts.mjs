import { randomUUID } from 'node:crypto'
import { expect, field, json, RequestError, validId } from './responses.js'
import {
  cookie,
  emailOf,
  issue,
  passwordHash,
  sendCode,
  sessionHash,
  throttle,
  verifyCode,
  verifyGoogle,
} from './account-auth.mjs'
import {
  downloadDesign,
  library,
  removeDesign,
  saveDesign,
  saveFavorites,
} from './account-library.mjs'
import { prepareQuote, quotes, removeQuote } from './account-quotes.mjs'

const badLogin = 'El correo o la contraseña no coinciden.'
const signIn = 'Inicia sesión para continuar.'
const duplicate = 'Ya existe una cuenta con ese correo. Usa tu forma de acceso habitual.'
const summary =
  'c.id,c.name,c.email,c.phone,c.verified_email AS verified,c.password_hash IS NOT NULL AS hasPassword'

async function profile(db, row) {
  if (!row) return null
  const { results } = await db
    .prepare(
      'SELECT id,label,name,phone,cp,address FROM customer_addresses WHERE customer_id=? ORDER BY priority DESC,rowid DESC',
    )
    .bind(row.id)
    .all()
  return { ...row, verified: !!row.verified, hasPassword: !!row.hasPassword, addresses: results }
}

export async function getCustomer(db, req) {
  const hash = sessionHash(req)
  if (!hash) return null
  const row = await db
    .prepare(
      'SELECT ' +
        summary +
        ' FROM customers c JOIN customer_sessions s ON s.customer_id=c.id WHERE s.token_hash=? AND s.expires>?',
    )
    .bind(hash, Date.now())
    .first()
  return profile(db, row)
}

function phoneOf(raw, required = false) {
  const phone = field(raw, 24, required)
  expect(
    !phone || (/^[+()\d .-]+$/.test(phone) && /^\d{10,15}$/.test(phone.replace(/\D/g, ''))),
    'Escribe un número de teléfono con 10 a 15 dígitos.',
  )
  return phone
}

async function address(db, customer, body) {
  const id = body.id || randomUUID()
  const values = [
    field(body.label, 45),
    field(body.name, 90),
    phoneOf(body.phone, true),
    field(body.cp, 5),
    field(body.address, 220),
    Date.now(),
  ]
  expect(validId(id) && /^\d{5}$/.test(values[3]), 'Revisa el código postal de cinco dígitos.')
  const query = body.id
    ? 'UPDATE customer_addresses SET label=?,name=?,phone=?,cp=?,address=?,priority=? WHERE customer_id=? AND id=?'
    : 'INSERT INTO customer_addresses(label,name,phone,cp,address,priority,customer_id,id) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM customer_addresses WHERE customer_id=?)<10'
  const result = await db
    .prepare(query)
    .bind(...values, customer, id, ...(body.id ? [] : [customer]))
    .run()
  expect(
    result.meta.changes,
    body.id ? 'No se encontró esa dirección.' : 'Puedes guardar hasta 10 direcciones.',
    body.id ? 404 : 409,
  )
}

// Never claim by email, phone or an ID from the request body. Only transfer
// this browser's guest purchases when its owner explicitly chooses to do so.
function claimGuest(db, guest, id) {
  expect(/^[a-f0-9]{64}$/.test(guest), 'No se encontró la sesión de invitado.', 409)
  return [
    db.prepare('UPDATE models SET user=? WHERE user=?').bind(id, guest),
    db.prepare('UPDATE orders SET user=? WHERE user=?').bind(id, guest),
    db
      .prepare(
        "UPDATE wholesale_lines SET account=? WHERE account=? AND folio IN (SELECT 'IMP-'||upper(id) FROM sales_orders WHERE account=? AND origin='web')",
      )
      .bind(id, guest, guest),
    db
      .prepare("UPDATE sales_orders SET account=? WHERE account=? AND origin='web'")
      .bind(id, guest),
    db.prepare('UPDATE OR IGNORE sales_drafts SET account=? WHERE account=?').bind(id, guest),
  ]
}

async function login(req, url, env, account, action, body) {
  const db = env.DB
  let email,
    google,
    password,
    verified = false
  if (action === 'google') {
    await throttle(db, req, 'google')
    google = await verifyGoogle(env, body.credential)
    email = google.email
    verified = true
  } else if (action === 'code') {
    expect(
      typeof env.sendCustomerOTP === 'function',
      'El acceso por código no está disponible.',
      404,
    )
    await throttle(db, req, 'code')
    email = await verifyCode(db, body)
    verified = true
  } else {
    email = emailOf(body.email)
    await throttle(db, req, action, email)
  }
  const find = () =>
    db
      .prepare('SELECT id,password_hash,google_subject,verified_email FROM customers WHERE email=?')
      .bind(email)
      .first()
  if (action === 'register') password = await passwordHash(body.password)
  const existing = await find()
  const changes = []
  if (action === 'login') {
    // Unknown emails follow the same scrypt path as a wrong password.
    const match = await passwordHash(body.password, existing?.password_hash ?? null)
    expect(match && (await find())?.password_hash === existing.password_hash, badLogin, 401)
  } else if (existing) {
    // A matching email alone must never link an identity to an unverified
    // password account. Only its authenticated owner may verify it below.
    if (google) expect(existing.google_subject === google.sub, duplicate, 409)
    else if (action === 'code')
      expect(
        existing.verified_email,
        'Inicia sesión con tu contraseña y verifica el correo en Mi cuenta.',
        409,
      )
    else expect(false, duplicate, 409)
  }
  const id = existing?.id || randomUUID()
  if (!existing) {
    const name = field(
      action === 'register' ? body.name : google?.name || email.split('@')[0].slice(0, 90),
      90,
    )
    const phone = action === 'register' ? phoneOf(body.phone) : ''
    const now = Date.now()
    changes.push(
      db
        .prepare(
          'INSERT INTO customers(id,email,name,phone,password_hash,google_subject,verified_email,created,updated) VALUES (?,?,?,?,?,?,?,?,?)',
        )
        .bind(id, email, name, phone, password || null, google?.sub || null, +verified, now, now),
    )
  }
  if (body.claimGuest === true) changes.push(...claimGuest(db, account, id))
  const result = json({ ok: true, account: id })
  result.headers.set('Set-Cookie', await issue(db, req, url, id, changes))
  return result
}

export async function accountApi(request, env, account, customer, req) {
  try {
    const db = env.DB,
      url = new URL(request.url)
    const match = url.pathname.match(/^\/api\/account(?:\/([a-z-]+)(?:\/([a-f0-9-]+))?)?$/)
    expect(match, 'Ruta incorrecta.', 404)
    const [, action, id] = match
    const post = request.method === 'POST'
    expect(post || request.method === 'GET', 'Método no disponible.', 405)
    expect(
      request.headers.get('X-Impretam') === '1' &&
        (!post || request.headers.get('Origin') === url.origin),
      'Solicitud no válida.',
      403,
    )
    const signed = !!customer && customer.id === account
    if (!post && !action) {
      return json({
        customer: signed ? customer : null,
        googleClientId: env.IMPRETAM_GOOGLE_CLIENT_ID || null,
        otp: typeof env.sendCustomerOTP === 'function',
        ...(signed ? { ...(await library(db, account)), quotes: await quotes(db, account) } : {}),
      })
    }
    if (action === 'design') {
      expect(signed, signIn, 401)
      if (!post) return await downloadDesign(db, account, id)
      expect(!id, 'Ruta incorrecta.', 404)
      return await saveDesign(db, account, request)
    }
    expect(post && action && !id, 'Ruta incorrecta.', 404)
    const text = await request.text()
    expect(Buffer.byteLength(text) <= 60000, 'El formulario supera el tamaño permitido.', 413)
    const body = JSON.parse(text || '{}')
    expect(body && typeof body === 'object' && !Array.isArray(body), 'Formulario inválido.')
    if (action === 'logout') {
      await db
        .prepare('DELETE FROM customer_sessions WHERE token_hash=?')
        .bind(sessionHash(req))
        .run()
      const response = json({ ok: true })
      response.headers.set('Set-Cookie', cookie(req, url))
      return response
    }
    if (action === 'otp') {
      const email = signed ? customer.email : emailOf(body.email)
      await throttle(db, req, 'otp', email)
      return json(await sendCode(env, email))
    }
    if (['register', 'login', 'google', 'code'].includes(action)) {
      expect(!customer, 'Cierra tu sesión antes de cambiar de cuenta.', 409)
      return await login(req, url, env, account, action, body)
    }
    expect(signed, signIn, 401)
    if (action === 'quote') return json(await prepareQuote(db, account, body))
    if (action === 'remove-quote') await removeQuote(db, account, body.id)
    else if (action === 'profile') {
      await db
        .prepare('UPDATE customers SET name=?,phone=?,updated=? WHERE id=?')
        .bind(field(body.name, 90), phoneOf(body.phone), Date.now(), account)
        .run()
    } else if (action === 'verify-email') {
      expect(!customer.verified, 'Tu correo ya está verificado.', 409)
      expect(
        typeof env.sendCustomerOTP === 'function' &&
          (await verifyCode(db, body)) === customer.email,
        'Código no válido.',
        401,
      )
      const response = json({ ok: true })
      response.headers.set(
        'Set-Cookie',
        await issue(db, req, url, account, [
          db
            .prepare('UPDATE customers SET verified_email=1,updated=? WHERE id=?')
            .bind(Date.now(), account),
          db.prepare('DELETE FROM customer_sessions WHERE customer_id=?').bind(account),
        ]),
      )
      return response
    } else if (action === 'password') {
      await throttle(db, req, 'password', customer.email)
      const current = await db
        .prepare('SELECT password_hash FROM customers WHERE id=?')
        .bind(account)
        .first('password_hash')
      expect(await passwordHash(body.current, current), 'Revisa la contraseña actual.', 401)
      const value = await passwordHash(body.password)
      const fresh = await getCustomer(db, req)
      expect(fresh?.id === account, signIn, 401)
      const response = json({ ok: true })
      response.headers.set(
        'Set-Cookie',
        await issue(db, req, url, account, [
          db
            .prepare('UPDATE customers SET password_hash=?,updated=? WHERE id=?')
            .bind(value, Date.now(), account),
          db.prepare('DELETE FROM customer_sessions WHERE customer_id=?').bind(account),
        ]),
      )
      return response
    } else if (action === 'address') await address(db, account, body)
    else if (action === 'remove-address') {
      const result =
        validId(body.id) &&
        (await db
          .prepare('DELETE FROM customer_addresses WHERE customer_id=? AND id=?')
          .bind(account, body.id)
          .run())
      expect(result?.meta.changes, 'No se encontró esa dirección.', 404)
    } else if (action === 'favorites') await saveFavorites(db, account, body.favorites)
    else if (action === 'remove-design') await removeDesign(db, account, body.id)
    else expect(false, 'Ruta incorrecta.', 404)
    return json({ ok: true })
  } catch (error) {
    if (error instanceof RequestError) return json({ error: error.message }, error.status)
    if (error instanceof SyntaxError) return json({ error: 'Formulario inválido.' }, 400)
    if (error.message?.includes('UNIQUE constraint failed: customers.'))
      return json({ error: duplicate }, 409)
    return json({ error: 'No se pudo actualizar la cuenta. Inténtalo más tarde.' }, 500)
  }
}
