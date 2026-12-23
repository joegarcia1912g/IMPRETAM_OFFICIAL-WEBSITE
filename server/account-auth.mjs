import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { expect } from './responses.js'

const derive = promisify(scrypt)
const digest = (value) => createHash('sha256').update(value).digest('hex')
const secret = () => randomBytes(32).toString('hex')
const days30 = 2592000
const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
let running = 0

export function emailOf(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : ''
  expect(
    email.length <= 254 && /^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+\.[^\s@\p{Cc}]+$/u.test(email),
    'Escribe un correo válido.',
  )
  return email
}

export async function passwordHash(password, stored) {
  expect(
    typeof password === 'string' && password.length >= 12 && password.length <= 128,
    'Usa una contraseña de 12 a 128 caracteres.',
  )
  const [, salt, hash] = stored?.split('$') ?? []
  const nonce = salt || randomBytes(16).toString('hex')
  expect(running < 4, 'Hay varias solicitudes en curso. Inténtalo en un momento.', 429)
  running++
  try {
    const result = await derive(password, nonce, 32, {
      N: 32768,
      r: 8,
      p: 3,
      maxmem: 64 * 1024 * 1024,
    })
    if (stored !== undefined)
      return !!hash && hash.length === 64 && timingSafeEqual(result, Buffer.from(hash, 'hex'))
    return 'scrypt$' + nonce + '$' + result.toString('hex')
  } finally {
    running--
  }
}

// Use server-side counters so restarting or switching browsers cannot reset
// throttling. Do not persist raw IP addresses or attempted email addresses.
export async function throttle(db, req, action, email) {
  const now = Date.now(),
    otp = action === 'otp'
  const insert = db.prepare(
    'INSERT INTO customer_limits(key,hits,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits',
  )
  const limits = [[req.socket?.remoteAddress || 'local', otp ? 12 : 60]]
  if (email) limits.push([email, otp ? 3 : 10])
  const results = await db.batch([
    db.prepare('DELETE FROM customer_limits WHERE expires<=?').bind(now),
    ...limits.map(([value], i) =>
      insert.bind(digest(action + '/' + i + '/' + value), now + 900000),
    ),
  ])
  expect(
    limits.every(([, max], i) => results[i + 1].results[0].hits <= max),
    'Demasiados intentos. Espera 15 minutos y vuelve a intentarlo.',
    429,
  )
}

export function sessionHash(req) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)imp_cliente=([a-f0-9]{64})(?:;|$)/)?.[1]
  return token ? digest(token) : ''
}

export function cookie(req, url, token = '') {
  const secure =
    url.protocol === 'https:' ||
    req.socket?.encrypted ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.CODESPACE_NAME
  return (
    'imp_cliente=' +
    token +
    '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
    (token ? days30 : 0) +
    (secure ? '; Secure' : '')
  )
}

export async function issue(db, req, url, customer, changes = []) {
  const token = secret(),
    now = Date.now()
  await db.batch([
    ...changes,
    db
      .prepare('DELETE FROM customer_sessions WHERE expires<=? OR token_hash=?')
      .bind(now, sessionHash(req)),
    db
      .prepare(
        'INSERT INTO customer_sessions(token_hash,customer_id,created,expires) VALUES(?,?,?,?)',
      )
      .bind(digest(token), customer, now, now + days30 * 1000),
    db
      .prepare(
        'DELETE FROM customer_sessions WHERE token_hash IN (SELECT token_hash FROM customer_sessions WHERE customer_id=? ORDER BY created DESC,rowid DESC LIMIT -1 OFFSET 10)',
      )
      .bind(customer),
  ])
  return cookie(req, url, token)
}

export async function sendCode(env, email) {
  const db = env.DB,
    now = Date.now()
  expect(typeof env.sendCustomerOTP === 'function', 'El acceso por código no está disponible.', 404)
  const code = String(randomInt(1000000)).padStart(6, '0')
  const challenge = secret()
  await db.batch([
    db.prepare('DELETE FROM customer_codes WHERE expires<=? OR email=?').bind(now, email),
    db
      .prepare('INSERT INTO customer_codes(challenge_hash,email,code_hash,expires) VALUES(?,?,?,?)')
      .bind(digest(challenge), email, digest(challenge + code), now + 600000),
  ])
  try {
    await env.sendCustomerOTP(email, code)
  } catch {
    await db
      .prepare('DELETE FROM customer_codes WHERE challenge_hash=?')
      .bind(digest(challenge))
      .run()
    expect(false, 'No se pudo enviar el código. Inténtalo más tarde.', 503)
  }
  return { challenge }
}

export async function verifyCode(db, { challenge, code }) {
  const error = 'El código no es válido o ya venció.'
  expect(
    typeof challenge === 'string' &&
      /^[a-f0-9]{64}$/.test(challenge) &&
      typeof code === 'string' &&
      /^\d{6}$/.test(code),
    error,
    401,
  )
  const key = digest(challenge)
  // Atomically count the attempt and consume the challenge exactly once.
  const [, result] = await db.batch([
    db.prepare('UPDATE customer_codes SET attempts=attempts+1 WHERE challenge_hash=?').bind(key),
    db
      .prepare(
        'DELETE FROM customer_codes WHERE challenge_hash=? AND code_hash=? AND attempts<=5 AND expires>? RETURNING email',
      )
      .bind(key, digest(challenge + code), Date.now()),
  ])
  expect(result.results.length, error, 401)
  return result.results[0].email
}

export async function verifyGoogle(env, token) {
  const audience = env.IMPRETAM_GOOGLE_CLIENT_ID
  expect(audience, 'El acceso con Google no está disponible.', 404)
  try {
    const { payload } = await jwtVerify(token, env.customerGoogleKeys ?? googleKeys, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience,
      algorithms: ['RS256'],
      requiredClaims: ['iat', 'exp', 'sub', 'email'],
      maxTokenAge: '10m',
    })
    if (
      payload.email_verified !== true ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      payload.sub.length > 255 ||
      (payload.azp && payload.azp !== audience)
    )
      throw Error()
    return { email: emailOf(payload.email), sub: payload.sub, name: payload.name }
  } catch {
    expect(false, 'No pudimos verificar el acceso con Google.', 401)
  }
}
