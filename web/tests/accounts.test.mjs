import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { crc32 } from 'node:zlib'
import { generateKeyPair, SignJWT } from 'jose'
import { database } from '../../server/database.mjs'
import { accountApi, getCustomer } from '../../server/accounts.mjs'

const env = database(':memory:')
const db = env.DB
const url = 'https://impretam.example'
const guest = 'a'.repeat(64)
const password = 'café-arábica con leche'
const credentials = { email: 'Prueba@example.test', password, name: 'Cliente de prueba' }
function browser() {
  const req = { socket: { remoteAddress: '127.0.0.1' }, headers: {} }
  return {
    req,
    customer: () => getCustomer(db, req),
    async call(route = '', body, status = 200, origin = url) {
      const request = new Request(url + '/api/account' + (route ? '/' + route : ''), {
        method: body === undefined ? 'GET' : 'POST',
        headers: { 'X-Impretam': '1', Origin: origin },
        body: body instanceof Uint8Array ? body : JSON.stringify(body),
      })
      const customer = await getCustomer(db, req)
      const response = await accountApi(request, env, customer?.id || guest, customer, req)
      const cookie = response.headers.get('Set-Cookie')
      if (cookie) {
        assert.match(cookie, /HttpOnly; SameSite=Lax; Max-Age=\d+; Secure/)
        req.headers.cookie = cookie.split(';')[0]
      }
      if (response.status !== status)
        assert.fail(route + ' got ' + response.status + ' ' + (await response.text()))
      assert.match(response.headers.get('Cache-Control'), /no-store/)
      return response.headers.get('Content-Type').includes('application/json')
        ? response.json()
        : Buffer.from(await response.arrayBuffer())
    },
  }
}

try {
  const a = browser(),
    b = browser(),
    other = browser()
  assert.equal((await a.call()).customer, null)
  assert.equal((await a.call()).otp, false)
  await a.call('profile', { name: 'test' }, 401)
  await a.call('register', credentials, 403, 'https://elsewhere.example')
  await a.call('register', { ...credentials, password: 'débil' }, 400)
  await a.call('otp', { email: credentials.email }, 404)
  await a.call('google', { credential: 'forged' }, 404)
  const model = randomUUID(),
    order = randomUUID()
  await db
    .prepare("INSERT INTO models(id,user,info,bytes,created) VALUES(?,?,'{}',120,0)")
    .bind(model, guest)
    .run()
  await db
    .prepare(
      "INSERT INTO orders(id,user,ticket,created,details,total,state,provider) VALUES(?,?,?,0,'{}',900,'pending','')",
    )
    .bind(order, guest, randomUUID())
    .run()
  const { account } = await a.call('register', { ...credentials, claimGuest: true, admin: true })
  assert.equal((await a.customer()).id, account)
  assert.equal((await a.customer()).email, 'prueba@example.test')
  assert.ok(!(await a.customer()).admin)
  assert.equal(
    await db.prepare('SELECT user FROM models WHERE id=?').bind(model).first('user'),
    account,
  )
  assert.equal(
    await db.prepare('SELECT user FROM orders WHERE id=?').bind(order).first('user'),
    account,
  )
  const raw = await db.prepare('SELECT * FROM customers WHERE id=?').bind(account).first()
  assert.match(raw.password_hash, /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{64}$/)
  assert.ok(!JSON.stringify(await a.call()).includes(raw.password_hash))
  const token = await db.prepare('SELECT token_hash FROM customer_sessions').first('token_hash')
  assert.ok(!a.req.headers.cookie.includes(token))
  await b.call('register', { ...credentials, email: 'prueba@example.test' }, 409)
  await b.call('login', { ...credentials, password: 'incorrect password' }, 401)
  assert.equal(await b.customer(), null)
  await b.call('login', credentials)
  assert.equal((await b.customer()).id, account)
  assert.notEqual(a.req.headers.cookie, b.req.headers.cookie)
  await other.call('register', { ...credentials, email: 'dos@example.test' })
  assert.notEqual((await other.customer()).id, account)
  await a.call('profile', { name: 'Ana Pérez', phone: '833 555 0000', email: 'admin@example.test' })
  const address = {
    name: 'Ana',
    label: 'Casa',
    phone: '833 555 0000',
    cp: '01234',
    address: 'Taller 1, Madero',
  }
  await a.call('address', { ...address, cp: '123' }, 400)
  await a.call('address', address)
  const details = await b.customer(),
    id = details.addresses[0].id
  assert.equal(details.name, 'Ana Pérez')
  assert.equal(details.email, 'prueba@example.test')
  assert.deepEqual(details.addresses, [{ ...address, id }])
  await other.call('address', { ...address, id }, 404)
  await other.call('remove-address', { id }, 404)
  await b.call('address', { ...address, id, label: 'Oficina' })
  assert.equal((await a.customer()).addresses[0].label, 'Oficina')
  await b.call('remove-address', { id })
  assert.equal((await a.customer()).addresses.length, 0)
  await a.call('favorites', { favorites: ['qr', 'qr', 'nombre'] })
  assert.deepEqual((await b.call()).favorites, ['qr', 'nombre'])
  assert.deepEqual((await other.call()).favorites, [])
  await b.call('favorites', { favorites: ['<script>'] }, 400)
  const estimate = {
    name: 'Placa',
    qty: 3,
    size: [25, 16, 3],
    volume: 0.5,
    mat: 'PLA',
    color: 'Como el diseño',
    finish: '#123ABC',
  }
  await browser().call('quote', estimate, 401)
  await b.call('quote', { ...estimate, qty: 51 }, 400)
  const q = await a.call('quote', {
    ...estimate,
    estimate: 1,
    status: 'paid',
    source: 'no guardar',
  })
  assert.equal(q.estimate, 13500)
  assert.equal(q.status, undefined)
  assert.equal(q.source, undefined)
  assert.deepEqual((await b.call()).quotes, [q])
  assert.deepEqual((await other.call()).quotes, [])
  assert.equal(await db.prepare('SELECT count(*) n FROM orders').first('n'), 1)
  await other.call('remove-quote', { id: q.id }, 404)
  await b.call('remove-quote', { id: q.id })
  assert.deepEqual((await a.call()).quotes, [])
  const info = Buffer.from(
    JSON.stringify({ id: 'nombre', name: 'Mi placa', filename: '', version: 1, params: {} }),
  )
  const data = Buffer.concat([Buffer.alloc(16), info])
  data.write('IMPRETAM')
  data.writeUInt32LE(info.length, 8)
  data.writeUInt32LE(crc32(info), 12)
  await a.call('design', Buffer.from('test'), 400)
  await a.call('design', data)
  assert.ok((await a.call('design', data)).duplicate)
  const docs = (await b.call()).designs
  assert.equal(docs.length, 1)
  assert.deepEqual(await b.call('design/' + docs[0].id), data)
  await other.call('design/' + docs[0].id, undefined, 404)
  await other.call('remove-design', { id: docs[0].id }, 404)
  await b.call('remove-design', { id: docs[0].id })
  assert.equal((await a.call()).designs.length, 0)
  const changed = 'otra contraseña larga'
  await a.call('password', { current: password, password: changed })
  assert.equal(await b.customer(), null)
  const old = a.req.headers.cookie
  await a.call('logout', {})
  a.req.headers.cookie = old
  assert.equal(await a.customer(), null)
  await a.call('login', credentials, 401)
  await a.call('login', { ...credentials, password: changed })
  await db.prepare('UPDATE customer_sessions SET expires=0 WHERE customer_id=?').bind(account).run()
  assert.equal(await a.customer(), null)

  // The OTP transport is local to this test. Never send a message.
  const mail = []
  env.sendCustomerOTP = async (email, code) => mail.push({ email, code })
  const otp = browser(),
    email = 'codigo@example.test'
  const challenge = (await otp.call('otp', { email })).challenge
  const code = mail.at(-1).code
  assert.match(code, /^\d{6}$/)
  const wrong = code === '000000' ? '000001' : '000000'
  for (let n = 0; n < 5; n++) await otp.call('code', { challenge, code: wrong }, 401)
  await otp.call('code', { challenge, code }, 401)
  const next = (await otp.call('otp', { email })).challenge
  const proof = { challenge: next, code: mail.at(-1).code }
  await otp.call('code', proof)
  assert.ok((await otp.customer()).verified)
  await b.call('code', proof, 401)
  const third = (await b.call('otp', { email })).challenge
  await db.prepare('UPDATE customer_codes SET expires=0').run()
  await b.call('code', { challenge: third, code: mail.at(-1).code }, 401)
  await b.call('otp', { email }, 429)
  const pair = await generateKeyPair('RS256')
  env.customerGoogleKeys = pair.publicKey
  env.IMPRETAM_GOOGLE_CLIENT_ID = 'local-test'
  const googleProof = async (aud, mail, verified = true) =>
    new SignJWT({ email: mail, email_verified: verified })
      .setProtectedHeader({ alg: 'RS256' })
      .setIssuer('https://accounts.google.com')
      .setAudience(aud)
      .setSubject('local-sub')
      .setIssuedAt()
      .setExpirationTime('3m')
      .sign(pair.privateKey)
  await b.call('google', { credential: await googleProof('wrong', email) }, 401)
  await b.call('google', { credential: await googleProof('local-test', email, false) }, 401)
  await b.call('google', { credential: await googleProof('local-test', email) }, 409)
  const unverified = { ...credentials, email: 'sin-verificar@example.test' }
  const primary = browser(),
    second = browser()
  await primary.call('register', unverified)
  await second.call('login', unverified)
  const blocked = (await b.call('otp', { email: unverified.email })).challenge
  await b.call('code', { challenge: blocked, code: mail.at(-1).code }, 409)
  await b.call('google', { credential: await googleProof('local-test', unverified.email) }, 409)
  assert.equal(await b.customer(), null)
  assert.equal((await primary.customer()).verified, false)
  const before = primary.req.headers.cookie
  const own = (await primary.call('otp', {})).challenge
  await primary.call('verify-email', { challenge: own, code: mail.at(-1).code })
  assert.equal((await primary.customer()).verified, true)
  assert.notEqual(primary.req.headers.cookie, before)
  assert.equal(await second.customer(), null)
  const confirmed = (await second.call('otp', { email: unverified.email })).challenge
  await second.call('code', { challenge: confirmed, code: mail.at(-1).code })
  assert.equal((await second.customer()).id, (await primary.customer()).id)
  await b.call('google', { credential: await googleProof('local-test', 'oauth@example.test') })
  assert.equal((await b.customer()).email, 'oauth@example.test')
  console.log(
    '✓ Cuentas, invitados, sesiones, perfiles, direcciones, favoritos, proyectos, códigos y Google sin red',
  )
} finally {
  db.close()
}
