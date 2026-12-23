import assert from 'node:assert/strict'
import {strToU8,zipSync} from 'fflate'
import {BoxGeometry,Mesh,MeshBasicMaterial} from 'three'
import {mf,stl} from '../src/export/export.js'
import {database} from '../../server/database.mjs'
import {productAdmin, productApi, quoteProducts, privateProductFile, stockCommands,
  inventorySummary, siteProducts, availabilityAlerts} from '../../server/products.mjs'
import {priceSheet, catalogView, eligibleSkus, updatePrices} from '../../server/catalog.mjs'
import {wholesaleAction} from '../../server/wholesale.mjs'
import {loadCatalogPrices, catalogState, priceFor, stockError} from '../src/catalog/catalog-pricing.js'

const {DB:db} = database(':memory:')
const actor={email:'admin@example.test',role:'admin'}
const admin=(action,body={},role='admin')=>productAdmin(db,action,body,{...actor,role})
const account='a'.repeat(64)
const stock=async sku=>(await priceSheet(db)).products.find(p=>p.sku===sku).stock
const list=async role=>admin('list',{},role)
const request=(path,body)=>productApi(new Request('https://example.test/api/'+path,body?
  {method:'POST',headers:{'X-Impretam':'1'},body:JSON.stringify(body)}:{}),{DB:db},account)
const upload=(name,bytes,role)=>admin('upload',{bytes,meta:{name}},role)
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZChsAAAAASUVORK5CYII=','base64')
const model=Buffer.alloc(134)
model.writeUInt32LE(1,80)
const getPublic=async()=>catalogView(db,account)
const sku='PLA-NEGRO'
const originalFetch=globalThis.fetch
try {
  const initial=await list()
  assert.ok(initial.products.length>540)
  assert.equal(initial.revision,0)
  await assert.rejects(list('sales'),e=>e.status===403)
  await assert.rejects(admin('save',{revision:0,changes:[{sku,costMXN:0}]},'inventory'),e=>e.status===403)
  await assert.rejects(admin('save',{revision:0,changes:[{sku,stock:1}]},'costs'),e=>e.status===403)
  await assert.rejects(upload('modelo.stl',model,'promos'),e=>e.status===403)
  await assert.rejects(upload('fake.jpg',model),/formato/)
  await assert.rejects(upload('bad.zip',zipSync({'../pieza.stl':model})),/ZIP/)
  await assert.rejects(upload('fake.3mf',zipSync({'fake.stl':model})),/3MF/)
  const cover=await upload('logo.png',png,'promos')
  const zip=zipSync({'llave.stl':model,'llave.png':png,'copia.stl':model,'readme.txt':strToU8('texto')})
  const batch=await upload('pedido.zip',zip)
  assert.equal(batch.assets.length,3)
  assert.equal(batch.duplicates.length,2)
  assert.equal(batch.assets[1].id,cover.assets[0].id)
  const fileId=batch.assets[0].id
  const photoId=batch.assets[1].id
  assert.equal((await request('product-photo/'+fileId)).status,404)
  const image=await request('product-photo/'+photoId)
  assert.equal(image.headers.get('Content-Type'),'image/png')
  assert.deepEqual(Buffer.from(await image.arrayBuffer()),png)
  assert.equal(batch.proposals.find(p=>p.sku==='LLAVE').photos[0],photoId)
  assert.equal((await request('product-photo/pla-rojo.jpg')).status,200)
  const embedded=zipSync({'3D/3dmodel.model':strToU8('<model/>'),'Metadata/thumbnail.png':png})
  assert.equal((await upload('plato.3mf',embedded)).proposals[0].photos[0],photoId)
  const cube=new Mesh(new BoxGeometry(12,8,20),new MeshBasicMaterial())
  const source=zipSync({'uno.stl':new Uint8Array(await stl(cube).arrayBuffer()),
    'dos.3mf':new Uint8Array(await mf(cube,'orca').arrayBuffer()),'incompleto.stl':model})
  const thumbs=await upload('sin-fotos.zip',source)
  assert.equal(thumbs.proposals.length,3)
  for(const product of thumbs.proposals){
    if(product.sku==='INCOMPLETO'){assert.equal(product.photos.length,0);continue}
    assert.equal(product.generated,true)
    const png=Buffer.from(await (await request('product-photo/'+product.photos[0])).arrayBuffer())
    assert.ok(png.length>500)
    assert.equal(png.readUInt32BE(16),256)
  }

  const category={id:'maker',label:'Piezas y figuras',position:2,visible:true}
  await admin('category',{revision:0,...category})
  const initialRows=[
    {sku,stock:3,lowStock:1,costMXN:132.25,retailMXN:250,wholesaleMXN:200,minimum:2},
    {sku:'PLA-BLANCO',state:'preorder',stock:0,retailMXN:250},
    {sku:'PLA-ROJO',state:'hidden',retailMXN:287},
    {sku:'LLAVE',name:'Llave',category:'maker',digital:true,assetId:fileId,photos:[photoId],retailMXN:32},
    ...['ROJO','VERDE'].map(variant=>({sku:'CAJA-'+variant,name:'Caja pequeña',category:'maker',
      stock:4,retailMXN:12.5,family:'Cajas',variant,featured:true,photos:[photoId]})),
  ]
  await admin('save',{revision:1,changes:initialRows})
  await assert.rejects(admin('save',{revision:1,changes:initialRows}),e=>e.status===409)
  await assert.rejects(admin('save',{revision:2,changes:[{sku,stock:999},{sku:'PLA-BLANCO',stock:-1}]}))
  await assert.rejects(admin('save',{revision:2,changes:[{sku,photos:[fileId]}]}),/archivos/)
  await assert.rejects(admin('save',{revision:2,changes:[{sku:'LLAVE',assetId:photoId}]}),/archivo/)
  await assert.rejects(admin('save',{revision:2,changes:[{sku:'CAJA-ROJO',variant:'VERDE'}]}),/variante/)
  assert.equal(await stock(sku),3)
  assert.doesNotMatch(JSON.stringify(await list('inventory')),/costMXN|132\.25/)
  const visible=await getPublic()
  assert.doesNotMatch(JSON.stringify(visible),/costMXN|wholesaleMXN|assetId|132\.25|\.stl/i)
  assert.ok(!visible.items.find(p=>p.sku==='PLA-ROJO'))
  assert.ok(!visible.prices.find(p=>p.sku==='PLA-ROJO'))
  assert.equal(visible.categories[0].id,'maker')
  assert.equal((await siteProducts(db)).items.filter(p=>p.featured).length,2)
  assert.equal((await request('products/download/LLAVE')).status,404)
  assert.deepEqual(Buffer.from((await privateProductFile(db,'LLAVE')).body),model)
  await assert.rejects(admin('download',{sku:'LLAVE'},'costs'),e=>e.status===403)
  await assert.rejects(quoteProducts(db,account,[{sku:'PLA-ROJO',qty:1}]))
  await assert.rejects(quoteProducts(db,account,[{sku:'LLAVE',qty:2}]))
  const [item]=await quoteProducts(db,account,[{sku,qty:1,unitCents:1},{sku,qty:1}])
  assert.deepEqual([item.qty,item.unitCents,item.costCents,item.wholesale],[2,25000,13225,false])
  const [preorder]=await quoteProducts(db,account,[{sku:'PLA-BLANCO',qty:5}])
  await db.batch(stockCommands(db,[preorder],-1,'preventa'))
  assert.equal(await stock('PLA-BLANCO'),0)
  await db.batch(stockCommands(db,[item],-1,'venta-1'))
  assert.equal(await stock(sku),1)
  assert.equal((await inventorySummary(db)).low,1)
  await assert.rejects(db.batch(stockCommands(db,[item],-1,'venta-2')),/constraint/i)
  assert.equal(await stock(sku),1)
  assert.equal((await admin('movements',{sku})).filter(m=>m.reference==='venta-2').length,0)
  await db.batch(stockCommands(db,[{...item,qty:1}],-1,'venta-2'))
  assert.equal((await inventorySummary(db)).out,1)
  const alert={sku,email:'test@example.com',consent:true}
  assert.equal((await request('products/notify',{...alert,consent:false})).status,400)
  assert.equal((await request('products/notify',alert)).status,200)
  assert.equal((await request('products/notify',alert)).status,200)
  assert.equal((await availabilityAlerts(db)).length,0)
  globalThis.fetch=async()=>Response.json(await getPublic())
  await loadCatalogPrices()
  assert.equal(catalogState().categories[0].id,'maker')
  assert.equal(stockError(sku,1),'Agotado')
  assert.equal(stockError('PLA-BLANCO',1),'')
  assert.ok(stockError('PLA-ROJO',1))
  assert.equal(priceFor(sku).priceMXN,250)
  await db.batch(stockCommands(db,[item],1,'venta-1'))
  await assert.rejects(db.batch(stockCommands(db,[item],1,'venta-1')),/UNIQUE/)
  assert.equal(await stock(sku),2)
  assert.equal((await availabilityAlerts(db)).length,1)
  const eligible = eligibleSkus(await priceSheet(db))
  assert.ok(eligible.has(sku))
  const date = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City'}).format(Date.now())
  await wholesaleAction(db,{action:'add',account,sku,date,qty:20,net:'3500',folio:'IMP-TEST'},eligible)
  await wholesaleAction(db,{action:'approve',account},eligible)
  await db.prepare('INSERT INTO trade_prices(account,sku,cents) VALUES(?,?,?)').bind(account,sku,18500).run()
  assert.equal((await getPublic()).prices.find(p=>p.sku===sku).wholesaleMXN,185)
  assert.equal((await quoteProducts(db,account,[{sku,qty:2}]))[0].unitCents,18500)
  assert.equal((await quoteProducts(db,account,[{sku,qty:1}]))[0].unitCents,25000)
  const sheet=await list()
  await updatePrices(db,{revision:sheet.revision,changes:[{sku,retailMXN:215,wholesaleMXN:180,minimum:2}]})
  assert.equal((await quoteProducts(db,account,[{sku,qty:2}]))[0].unitCents,18000)
  await admin('save',{revision:sheet.revision+1,changes:[{sku:'LLAVE',free:true,retailMXN:null}]})
  const free=await request('products/download/LLAVE')
  assert.deepEqual(Buffer.from(await free.arrayBuffer()),model)
  await admin('category',{...category,visible:false,revision:sheet.revision+2})
  assert.equal((await request('products/download/LLAVE')).status,404)
  assert.ok(!(await getPublic()).items.some(p=>p.category==='maker'))
  console.log('✓ Productos, permisos, inventario atómico, variantes, ZIP, archivos privados y avisos de disponibilidad')
}finally{globalThis.fetch=originalFetch;db.close()}
