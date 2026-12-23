import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { expect, field, headers, hidden, json, RequestError, validId } from './responses.js'
import { priceSheet, validatePrices, priceCommand, eligibleSkus } from './catalog.mjs'
import { specialPrices, wholesaleStatus } from './wholesale.mjs'
import { ingestAssets, suggestedProducts, checkAssets } from './product-assets.mjs'

const stale = 'El catálogo cambió. Recarga la lista y revisa tus cambios.'
const attributes = ['name','spec','info','family','variant','photos','digital','free','featured','state']
const controls = ['sku','category','stock','lowStock','assetId', ...attributes]
const pricing = ['sku','retailMXN','wholesaleMXN','minimum','costMXN']
const columns = (item, keys) => Object.fromEntries(keys.filter(k => Object.hasOwn(item,k)).map(k => [k,item[k]]))
const count = value => Number.isSafeInteger(value) && value >= 0 && value <= 10_000_000
const photoUrl = id => '/api/product-photo/' + id
const photo = row => row.photos?.[0] ? photoUrl(row.photos[0]) :
  row.basePhoto?.startsWith('https://') ? row.basePhoto : row.basePhoto ? photoUrl(row.basePhoto) : null
const out = p => p.state === 'soldout' || (p.stock === 0 && p.state !== 'preorder')
const low = p => p.stock !== null && p.stock > 0 && p.stock <= p.lowStock && !out(p)
const cleanName = p => (p.name + (p.variant ? ' · ' + p.variant : '')).slice(0,160)

function normalize(source, old, role, categories) {
  const allowed = role === 'inventory' ? controls : role === 'costs' ? pricing : [...controls,...pricing]
  expect(Object.keys(source).every(k => allowed.includes(k)), 'No puedes cambiar estos campos.', 403)
  const sku = source.sku
  expect(old || (typeof sku === 'string' && /^[A-Z0-9][A-Z0-9._:-]{0,79}$/.test(sku)), 'Usa un código de producto único en mayúsculas.')
  expect(old || role !== 'costs', 'Solo puedes editar precios de productos existentes.', 403)
  const p = { retailMXN:null, wholesaleMXN:null, minimum:null, costMXN:null, category:'creaciones',
    state:'active', digital:false, featured:false, free:false, photos:[], assetId:null, stock:null, lowStock:0, ...old, ...source }
  expect(!old || p.digital === old.digital, 'No cambies el tipo de un código existente. Crea otro producto.')
  expect(role === 'admin' || (!Object.hasOwn(source,'free') && (!old?.free || p.assetId === old.assetId)),
    'Solo administración puede habilitar descargas gratuitas.', 403)
  expect(categories.some(c => c.id === p.category), 'Elige una categoría existente.')
  p.name = field(p.name,120)
  for (const [key,max] of [['info',1800],['spec',220],['variant',100],['family',90]]) p[key] = field(p[key],max,false)
  expect(!p.family || p.variant, 'Indica el nombre de la variante.')
  expect(['active','hidden','preorder','soldout'].includes(p.state),'Revisa el estado de venta.')
  expect(['free','digital','featured'].every(k => typeof p[k] === 'boolean'), 'Revisa el tipo de producto.')
  expect((p.stock === null || count(p.stock)) && count(p.lowStock), 'Las existencias y el mínimo deben ser enteros sin signo.')
  expect(!p.digital || (p.stock === null && p.lowStock === 0), 'Los productos digitales no llevan conteo físico.')
  expect(!p.assetId || (p.digital && validId(p.assetId)), 'El diseño debe ser un STL o 3MF privado.')
  expect(!p.free || (p.digital && p.assetId && ['active','hidden'].includes(p.state)),
    'Sube el diseño y selecciona En venta u Oculto antes de habilitar la descarga gratuita.')
  expect(Array.isArray(p.photos) && p.photos.length <= 8 && p.photos.every(validId), 'Elige hasta ocho fotos distintas.')
  p.photos = [...new Set(p.photos)]
  expect(p.costMXN === null || (Number.isFinite(p.costMXN) && p.costMXN >= 0 && p.costMXN <= 9999999.99 &&
    Math.round(p.costMXN * 100) / 100 === p.costMXN), 'Revisa el costo unitario de ' + sku)
  validatePrices(p)
  return p
}

async function commit(db, sheet, commands) {
  try {
    await db.batch([priceCommand(db,sheet.revision,sheet.products),...commands])
  } catch (e) {
    if (e.message.includes('settings.config')) throw new RequestError(stale,409)
    if (e.message.includes('UNIQUE constraint failed')) throw new RequestError('El código o nombre ya existe.',409)
    throw e
  }
  return {revision:sheet.revision + 1}
}

async function save(db, sheet, body, actor) {
  expect(body.revision === sheet.revision, stale,409)
  expect(Array.isArray(body.changes) && body.changes.length && body.changes.length <= 3000,'Selecciona de 1 a 3000 artículos.')
  const items = new Map(sheet.products.map(p => [p.sku,p]))
  const changed = new Map(), commands = []
  const reference = randomUUID()
  for (const row of body.changes) {
    expect(row && typeof row.sku === 'string' && !changed.has(row.sku), 'Se repite un código de producto.')
    const old = items.get(row.sku)
    const p = normalize(row,old,actor.role,sheet.categories)
    changed.set(p.sku,p)
    items.set(p.sku,p)
    commands.push(db.prepare(`INSERT INTO product_items(sku,category,details,cost_cents,stock,low_stock,asset_id)
      VALUES (?,?,?,?,?,?,?) ON CONFLICT(sku) DO UPDATE SET category=excluded.category,
        details=excluded.details, cost_cents=excluded.cost_cents,stock=excluded.stock,
        low_stock=excluded.low_stock, asset_id=excluded.asset_id,version=product_items.version+1`)
      .bind(p.sku,p.category,JSON.stringify(columns(p,attributes)),
        p.costMXN === null ? null : Math.round(100*p.costMXN),p.stock,p.lowStock,p.assetId))
    if ((old?.stock ?? null) !== p.stock)
      commands.push(db.prepare(`INSERT INTO product_movements(sku,reference,direction,quantity,actor,created_at)
        VALUES (?,?,0,?,?,?)`).bind(p.sku,reference,(p.stock ?? 0) - (old?.stock ?? 0),actor.email,Date.now()))
  }
  const variants = new Set()
  for (const item of items.values()) {
    if (!item.family) continue
    const key = JSON.stringify([item.category,item.family,item.variant]).toLowerCase()
    expect(!variants.has(key),'La variante ya existe en ese grupo. Revisa ' + item.sku)
    variants.add(key)
  }
  await checkAssets(db,[...changed.values()])
  sheet.products = [...items.values()]
  return commit(db,sheet,commands)
}

function list(sheet, role) {
  const fields = [...controls, ...pricing.filter(k => role !== 'inventory' || k !== 'costMXN'), 'builtin','visible']
  return { revision:sheet.revision, categories:sheet.categories, products:sheet.products.map(p =>
    ({...columns(p,fields), photo:photo(p), out:out(p), low:low(p) })) }
}

export async function siteProducts(db) {
  const sheet = await priceSheet(db)
  return { categories:sheet.categories.filter(c => c.visible).map(({id,label}) => ({id,label})),
    items:sheet.products.filter(p => p.visible).map(p =>
      ({sku:p.sku, name:cleanName(p),category:p.category,photo:photo(p),featured:!!p.featured})) }
}

export async function inventorySummary(db) {
  const items = (await priceSheet(db)).products.filter(p => !p.digital && p.state !== 'hidden')
  const attention = items.filter(p => out(p) || low(p)).sort((a,b) => Number(out(b)) - Number(out(a)) || a.stock-b.stock)
  return { count:items.length, low:items.filter(low).length, out:items.filter(out).length,
    items:attention.slice(0,20).map(p => ({sku:p.sku,name:cleanName(p),stock:p.stock})) }
}

export async function quoteProducts(db,account,items) {
  expect(Array.isArray(items) && items.length && items.length <= 250, 'Revisa la cantidad de artículos.')
  const sheet = await priceSheet(db)
  const member = await wholesaleStatus(db, account,eligibleSkus(sheet))
  const specials = member.approved ? await specialPrices(db,account) : null
  const quantities = new Map()
  for (const line of items) {
    expect(line && typeof line.sku === 'string' && count(line.qty) && line.qty > 0, 'Cantidad de producto incorrecta.')
    quantities.set(line.sku, (quantities.get(line.sku) || 0) + line.qty)
  }
  return [...quantities].map(([sku,qty]) => {
    const p = sheet.products.find(item => item.sku === sku)
    expect(p?.visible && !p.free && p.retailMXN > 0,'Producto no disponible para venta en línea. Confirma el precio con el taller.',409)
    expect(qty <= 9999 && (!p.digital || qty === 1),'Revisa la cantidad de ' + p.name)
    expect(!out(p) && (p.state === 'preorder' || p.stock === null || qty <= p.stock),'Existencias insuficientes para ' + p.name,409)
    const wholesale = !!(member.approved && p.minimum && qty >= p.minimum && p.wholesaleMXN)
    return {sku,name:cleanName(p),qty,digital:p.digital,wholesale,
      unitCents:Math.round(100*(wholesale ? Math.min(p.wholesaleMXN,specials.get(sku) ?? Infinity) : p.retailMXN)),
      costCents:p.costMXN === null ? null : Math.round(100*p.costMXN)}
  })
}

// Statements are executed in the same transaction as the order. The stock
// check and movement uniqueness prevent two checkouts selling the last unit.
export function stockCommands(db,items,direction,reference) {
  expect([-1,1].includes(direction) && typeof reference === 'string' && reference.length > 0, 'Movimiento no válido.')
  const commands = []
  for (const {sku,qty,digital} of items) {
    if (digital) continue
    expect(typeof sku === 'string' && count(qty) && qty > 0)
    commands.push(db.prepare(`INSERT INTO product_movements(sku,reference,direction,quantity,actor,created_at)
        SELECT ?,?,?,CASE WHEN ?=1 THEN
          coalesce((SELECT quantity FROM product_movements WHERE sku=? AND reference=? AND direction=-1),0)
        ELSE CASE WHEN EXISTS (SELECT 1 FROM product_items WHERE sku=? AND stock IS NOT NULL
          AND json_extract(details,'$.state') != 'preorder') THEN ? ELSE 0 END END,'pedido',?`)
      .bind(sku,reference,direction,direction,sku,reference,sku,qty,Date.now()))
    commands.push(db.prepare(`UPDATE product_items SET stock=stock + ?*(SELECT quantity FROM product_movements
      WHERE sku=? AND reference=? AND direction=?),version=version+1 WHERE sku=? AND stock IS NOT NULL`)
      .bind(direction,sku,reference,direction,sku))
  }
  if (commands.length) commands.push(db.prepare(`UPDATE settings SET config=json_set(config,'$.revision',
    json_extract(config,'$.revision')+1) WHERE key='catalog-v1'`))
  return commands
}

export async function privateProductFile(db,sku) {
  return db.prepare(`SELECT a.filename,a.body FROM product_items p JOIN product_assets a ON a.id=p.asset_id
    WHERE p.sku=? AND a.kind='design'`).bind(sku).first()
}

function download(file) {
  expect(file,hidden,404)
  return new Response(file.body,{headers:{...headers,'Content-Type':'application/octet-stream',
    'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(file.filename)}})
}

export async function productAdmin(db,action,body,actor) {
  const role = actor?.role
  expect(['admin','inventory','costs'].includes(role) || (action==='upload' && role==='promos'), 'Sin acceso al catálogo.',403)
  if (action === 'upload' && role === 'promos') return ingestAssets(db,body,true)
  const sheet = await priceSheet(db)
  if (action === 'list') return list(sheet,role)
  if (action === 'save') return save(db,sheet,body,actor)
  expect(role !== 'costs','Esta cuenta solo administra costos y precios.',403)
  if (action === 'category') {
    expect(body.revision === sheet.revision,stale,409)
    const {id,visible,position} = body
    expect(typeof id === 'string' && /^[a-z][a-z0-9-]{0,49}$/.test(id) && !['todo','impresiones'].includes(id), 'Revisa el código de la categoría.')
    expect(typeof visible === 'boolean' && count(position), 'Revisa el orden y la visibilidad.')
    return commit(db,sheet,[db.prepare(`INSERT INTO product_categories(id,label,position,visible) VALUES(?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET label=excluded.label, position=excluded.position,visible=excluded.visible`)
      .bind(id,field(body.label,48),position,Number(visible))])
  }
  if (action === 'upload') {
    const upload = await ingestAssets(db,body)
    if (body.meta.sku) {
      const product = sheet.products.find(p => p.sku === body.meta.sku)
      expect(product,'Código desconocido.')
      const photos = upload.assets.filter(a=>a.type==='photo').map(a=>a.id)
      const models = upload.assets.filter(a=>a.type==='design')
      expect(models.length <= 1,'Sube solo un modelo por código.')
      const change = {sku:product.sku,photos:[...new Set([...(product.photos || []),...photos])]}
      if (models.length) change.assetId = models[0].id
      Object.assign(upload,await save(db,sheet,{revision:body.meta.revision ?? sheet.revision, changes:[change]},actor))
    }
    return {...upload, proposals:suggestedProducts(upload.assets,sheet.products)}
  }
  if (action === 'plan') {
    expect(Array.isArray(body.assets) && body.assets.length <= 300, 'Selecciona hasta 300 elementos por lote.')
    const assets = body.assets.map(a => {
      expect(a && validId(a.id) && ['design','photo'].includes(a.type))
      return {id:a.id,filename:field(a.filename,180),type:a.type,generated:!!a.generated,duplicate:!!a.duplicate}
    })
    return suggestedProducts(assets,sheet.products)
  }
  if (action === 'download') return download(await privateProductFile(db,field(body.sku,100)))
  if (action === 'movements') return (await db.prepare(`SELECT reference,direction,quantity,actor,created_at FROM product_movements
    WHERE sku=? ORDER BY id DESC LIMIT 80`).bind(field(body.sku,100)).all()).results
  throw new RequestError('Operación desconocida.',404)
}

export async function availabilityAlerts(db) {
  const rows = (await db.prepare('SELECT sku,email,consent_at AS consentAt FROM product_alerts WHERE notified_at IS NULL').all()).results
  const ready = new Map((await priceSheet(db)).products.filter(p=>p.visible && !out(p) && p.state==='active' && p.stock>0)
    .map(p=>[p.sku,cleanName(p)]))
  return rows.filter(row=>ready.has(row.sku)).map(row=>({...row,name:ready.get(row.sku)}))
}

export async function productApi(request,env) {
  const db = env.DB
  try {
    const path = new URL(request.url).pathname
    if (request.method === 'GET' && path.startsWith('/api/product-photo/')) {
      const id = path.slice('/api/product-photo/'.length)
      if (/^(?:pla-(?:rojo|verde|negro|blanco)\.jpg|(?:hotend-(?:08|a1|x1|p1)|calentador|Luma|Nave|Pixel)\.webp)$/.test(id)) {
        const collection = /^[A-Z]/.test(id) ? 'creations':'store'
        const bytes = await readFile(new URL('../web/src/assets/'+collection+'/'+id,import.meta.url))
        return new Response(bytes,{headers:{...headers,'Content-Type':id.endsWith('.jpg') ? 'image/jpeg':'image/webp'}})
      }
      const asset = await db.prepare("SELECT body,mime FROM product_assets WHERE kind='photo' AND id=?").bind(id).first()
      expect(asset,hidden,404)
      return new Response(asset.body,{headers:{...headers,'Content-Type':asset.mime,'Content-Security-Policy':"default-src 'none'"}})
    }
    if (request.method === 'GET' && path.startsWith('/api/products/download/')) {
      const sku = decodeURIComponent(path.slice('/api/products/download/'.length))
      const p = (await priceSheet(db)).products.find(r => r.sku === sku)
      expect(p?.visible && p.free && p.digital && p.state === 'active',hidden,404)
      return download(await privateProductFile(db,sku))
    }
    if (request.method === 'POST' && path === '/api/products/notify') {
      expect(request.headers.get('x-impretam') === '1','Solicitud no válida.',403)
      const body = await request.json().catch(()=>null)
      const email = field(body?.email,200).toLowerCase()
      expect(body.consent === true && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),'Confirma el correo y autoriza el aviso.')
      const p = (await priceSheet(db)).products.find(r => r.sku === body.sku)
      expect(p?.visible && out(p) && !p.digital,'El producto ya no está agotado.',409)
      await db.prepare(`INSERT INTO product_alerts(sku,email,consent_at) VALUES(?,?,?)
        ON CONFLICT(sku,email) DO UPDATE SET consent_at=excluded.consent_at, notified_at=NULL`).bind(p.sku,email,Date.now()).run()
      return json({success:true})
    }
    throw new RequestError(hidden,404)
  } catch (error) {
    if (error instanceof RequestError) return json({error:error.message},error.status)
    if (error instanceof URIError) return json({error:hidden},404)
    throw error
  }
}
