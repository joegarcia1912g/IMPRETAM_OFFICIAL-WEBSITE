import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createApi } from '../../server/http.mjs'
import { stl } from '../src/export/export.js'
import { Mesh, BoxGeometry } from 'three'

const dir = mkdtempSync(join(tmpdir(),'impretam-'))
let server, origin, cookie
async function boot() {
  const api = createApi(join(dir,'prueba.sqlite'))
  server = createServer(api.handle)
  server.once('close',api.close)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  origin = 'http://127.0.0.1:' + server.address().port
}
async function request(path, body, status=200, mine=true) {
  const headers = {'X-Impretam':'1', Origin:origin}
  if (mine && cookie) headers.Cookie = cookie
  const r = await fetch(origin+'/api/'+path,{headers,method:body?'POST':'GET',body})
  if (!cookie) cookie = r.headers.get('set-cookie').split(';')[0]
  const data = await r.json()
  assert.equal(r.status,status,JSON.stringify(data).slice(0,100))
  return data
}
async function stop(){
  if (server?.listening) await new Promise(resolve=>server.close(resolve))
}
try {
  await boot()
  const account = await request('shop')
  assert.equal(account.admin,false)
  const model = await request('files?name=Cubo&kind=STL',stl(new Mesh(new BoxGeometry(10,10,10))),201)
  const order = await request('orders',JSON.stringify({
    ticket:crypto.randomUUID(),provider:'mp',test:true,mode:'recoger',
    phone:'5550000000',name:'Prueba local',total:4500,
    lines:[{id:model.id,qty:1,color:'Negro',mat:'PLA'}]
  }),201)
  await stop()
  await boot()
  assert.equal((await request('shop')).account,account.account)
  assert.equal((await request('orders'))[0].id,order.id)
  assert.equal((await request('files'))[0].id,model.id)
  for(const resource of ['files','orders']) assert.deepEqual(await request(resource,undefined,200,false),[])
  console.log('✓ SQLite conserva el pedido y el archivo tras reiniciar y separa las sesiones')
} finally {
  await stop()
  rmSync(dir,{recursive:true,force:true})
}
