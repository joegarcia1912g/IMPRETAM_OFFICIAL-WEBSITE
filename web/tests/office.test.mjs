import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { generateKeyPair, SignJWT } from 'jose'
import { createOffice } from '../../server/office.mjs'
import { database } from '../../server/database.mjs'
import { shopApi } from '../../server/api.js'
const env = database(':memory:')
for (const path of [
  'shop//oops',
  'orders//oops',
  'files//remove',
  'orders/',
  'shop/abc',
  'orders/123/verify',
]) {
  const response = await shopApi(
    new Request('http://localhost/api/' + path, {
      headers: {
        'X-Impretam': '1',
        'oai-authenticated-user-id': 'abc',
        'oai-authenticated-user-email': 'guest@example.invalid',
      },
    }),
    env,
  )
  assert.ok([400, 404].includes(response.status), path)
}
const { publicKey, privateKey } = await generateKeyPair('RS256')
const sign = (email, aud = 'office', expiration = '5m') =>
  new SignJWT({ email })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer('https://taller.cloudflareaccess.com')
    .setAudience(aud)
    .setSubject('staff')
    .setExpirationTime(expiration)
    .sign(privateKey)
const admin = await sign('admin@example.org'),
  clerk = await sign('stock@example.org')
const config = {
  ACCESS_TEAM: 'taller',
  ACCESS_AUD: 'office',
  OFFICE_USERS: JSON.stringify({ 'admin@example.org': 'admin', 'stock@example.org': 'inventory' }),
}
let handle
const server = createServer((req, res) => handle(req, res))
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const host = '127.0.0.1:' + server.address().port
config.OFFICE_ORIGIN = 'https://' + host
handle = createOffice(env.DB, config, publicKey)
async function call(path, token, status, data, origin = config.OFFICE_ORIGIN) {
  const res = await fetch('http://' + host + '/panel' + path, {
    headers: {
      'Cf-Access-Jwt-Assertion': token,
      origin,
      'Content-Type': 'application/json',
      'X-Impretam': 'panel',
    },
    method: data ? 'POST' : 'GET',
    body: JSON.stringify(data),
  })
  assert.equal(res.status, status, path)
  assert.match(res.headers.get('cache-control'), /no-store/)
  return res
}
try {
  await call('', '', 404)
  await call('/app.js', 'invalid', 403)
  await call('', await sign('admin@example.org', 'wrong'), 403)
  await call('', await sign('admin@example.org', 'office', 1), 403)
  await call('', await sign('other@example.org'), 403)
  await call('', admin, 200)
  const me = await (await call('/manage/user/me', admin, 200, {})).json()
  assert.ok(me.sections.includes('team') && me.sections.includes('orders'))
  const storekeeper = await (await call('/manage/user/me', clerk, 200, {})).json()
  assert.ok(storekeeper.sections.includes('inventory') && !storekeeper.sections.includes('prices'))
  await call('/manage/team/list', clerk, 403, {})
  await call('/manage/settings/backup', admin, 403, { confirmed: true })
  await call('/manage/team/list', admin, 403, {}, 'https://invalid.example')
  assert.deepEqual((await (await call('/me', clerk, 200)).json()).allowed, ['inventory'])
  const row = { name: 'PLA', value: 20, revision: 0 }
  await call('/costs', clerk, 403)
  await call('/promos', clerk, 403, row)
  await call('/inventory', admin, 403, row, 'https://invalid.example')
  await call('/inventory', clerk, 200, row)
  await call('/inventory', admin, 409, row)
  await call('/inventory', admin, 200, { ...row, revision: 1, value: 12 })
  const { rows } = await (await call('/inventory', clerk, 200)).json()
  assert.equal(rows.length, 1)
  assert.equal(rows[0].value, 12)
  await call('/promos', admin, 400, { ...row, value: 101 })
  await call('/promos', admin, 200, row)
  await call('/costs', admin, 200, row)
  console.log('✓ Rutas, identidad, permisos, origen, historial y conflictos')
} finally {
  server.close()
  env.DB.close()
}
