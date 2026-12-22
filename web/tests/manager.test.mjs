import assert from 'node:assert/strict'
import { once } from 'node:events'
import { database } from '../../server/database.mjs'
import { createManager } from '../../server/manager.mjs'
import { shopApi } from '../../server/api.js'

const env = database(':memory:')
const manager = createManager(env.DB)
manager.server.listen(0, '127.0.0.1')
await once(manager.server, 'listening')
const {origin, hash} = new URL(manager.url())
const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'America/Mexico_City'}).format(new Date())
async function admin(path, payload = {}, status = 200, headers = {}) {
  const r = await fetch(origin + '/' + path, {
    method:'POST',
    headers:{ Origin:origin, 'Content-Type':'application/json', Authorization:'Bearer ' + hash.slice(1), ...headers },
    body:JSON.stringify(payload),
  })
  const result = await r.json()
  assert.equal(r.status, status, result.error || path)
  return result
}
async function shop(account, path = 'catalog', payload, status = 200) {
  const r = await shopApi(new Request(origin + '/api/' + path, {
    method:payload ? 'POST' : 'GET',
    headers:{Origin:origin,'X-Impretam':'1','oai-authenticated-user-id':account,
      'oai-authenticated-user-email':'guest@example.invalid'},
    body:payload && JSON.stringify(payload),
  }), env)
  assert.equal(r.status, status)
  assert.match(r.headers.get('cache-control'), /no-store/)
  return r.json()
}
try {
  await admin('prices', {}, 403, {Authorization:''})
  await admin('save', {}, 403, {Origin:'https://example.test'})
  await admin('subscribers', {}, 403, {Authorization:'Bearer guest'})
  await shop('guest','wholesale',{action:'approve'},404)
  await shop('guest','newsletter',null,404)
  const {products,revision} = await admin('prices')
  assert.equal(products.length,new Set(products.map(p=>p.sku)).size)
  assert.ok(products.length > 540)
  const row = {sku:'PLA-ROJO', retailMXN:399.99,wholesaleMXN:283.21,minimum:4}
  for (const invalid of [{minimum:0},{minimum:1.5},{wholesaleMXN:400},{retailMXN:399.999},{sku:'missing'}])
    await admin('save',{revision,changes:[{...row,...invalid}]},400)
  await admin('save',{revision,changes:[row]})
  await admin('save',{revision,changes:[row]},409)
  const published = await admin('export')
  assert.equal(published[row.sku],row.retailMXN)
  assert.ok(Object.values(published).every(n => typeof n === 'number'))
  const price = async id => (await shop(id)).prices.find(p=>p.sku===row.sku)
  const guest = {sku:row.sku,retailMXN:row.retailMXN}
  assert.deepEqual(await price('a'),guest)
  await admin('wholesale',{action:'add',account:'a',folio:'TEST',date:today,sku:row.sku,net:3200,qty:8})
  assert.equal((await shop('a')).membership.qualified,true)
  assert.deepEqual(await price('a'),guest)
  await admin('wholesale',{action:'approve',account:'a'})
  assert.deepEqual(await price('a'),row)
  assert.deepEqual(await price('b'),guest)
  await admin('wholesale',{action:'revoke',account:'a'})
  assert.deepEqual(await price('a'),guest)
  const email = 'prueba@example.test'
  await shop('guest','newsletter',{email},400)
  await shop('guest','newsletter',{email:'no-email',consent:true},400)
  await shop('guest','newsletter',{email,consent:true})
  await shop('guest','newsletter',{email:email.toUpperCase(),consent:true})
  assert.equal((await admin('subscribers')).length,1)
  assert.equal((await admin('subscribers',{remove:email})).length,0)
  console.log('✓ Panel privado, precios por SKU, autorización individual y altas del boletín')
} finally {
  manager.server.close()
  env.DB.close()
}
