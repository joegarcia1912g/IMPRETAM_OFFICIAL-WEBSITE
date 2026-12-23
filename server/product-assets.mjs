import { createHash, randomUUID } from 'node:crypto'
import { directory, readEntry } from '../web/src/tools/model-archive-zip.js'
import { expect, RequestError } from './responses.js'
import { thumbnailWorker } from './product-thumbnails.mjs'

const maxBatch = 80_000_000
const images = /\.(png|jpe?g|webp)$/i
const models = /\.(3mf|stl)$/i
const basename = name => name.split(/[\\/]/).pop()
const slug = value => value.normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toUpperCase().slice(0,72)

async function extract(file, entry, limit) {
  expect(entry.bytes > 0 && entry.bytes <= limit, 'Revisa el tamaño de ' + entry.name)
  const bytes = Buffer.alloc(entry.bytes)
  let at = 0
  await readEntry(file, entry, part => { bytes.set(part,at); at += part.length })
  return bytes
}

function photoMime(name, bytes) {
  expect(bytes.length > 16 && bytes.length <= 10e6, 'Cada foto debe pesar hasta 10 MB.')
  if (/\.png$/i.test(name) && bytes.subarray(0,8).toString('hex') === '89504e470d0a1a0a' &&
    bytes.toString('ascii',12,16) === 'IHDR') return 'image/png'
  if (/\.jpe?g$/i.test(name) && bytes.readUIntBE(0,3) === 0xffd8ff) return 'image/jpeg'
  if (/\.webp$/i.test(name) && bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP') return 'image/webp'
  throw new RequestError('La foto no coincide con el formato JPG, PNG o WebP. Revisa ' + name)
}

async function modelThumbnail(name, data) {
  if (/\.stl$/i.test(name)) {
    const binary = data.length >= 134 && data.readUInt32LE(80)*50 + 84 === data.length
    const ascii = /^\s*solid\b/i.test(data.toString('ascii',0,100)) &&
      /\bfacet\b/i.test(data.toString('ascii',0,4096)) && /endsolid/i.test(data.toString('ascii', Math.max(0,data.length-4096)))
    expect(binary || ascii, 'Revisa el archivo STL ' + name)
    return
  }
  const file = new Blob([data])
  const entries = await directory(file)
  const model = [...entries.values()].find(e => /^3d\/.*\.model$/i.test(e.name))
  expect(model && !model.encrypted && model.bytes > 0 && model.bytes <= 160e6, 'El 3MF no contiene un modelo compatible.')
  const photo = [...entries.values()].find(e => /^(metadata|thumbnails)\/(thumbnail|plate_1|preview)\.(png|jpe?g|webp)$/i.test(e.name))
  if (photo && photo.bytes <= 10e6) {
    try {
      const bytes = await extract(file, photo, 10e6)
      const filename = name.slice(0,-4) + '.' + photo.name.split('.').pop()
      photoMime(filename,bytes)
      return { filename, bytes, generated:true }
    } catch {
      // A damaged preview should not prevent importing a valid design.
    }
  }
}

// Validate the entire archive before writing anything. ZIP paths are never
// materialised on disk and designs never share the public photo endpoint.
async function unpack(name, bytes) {
  if (!/\.zip$/i.test(name)) return [{ filename: basename(name), bytes }]
  const file = new Blob([bytes])
  const entries = await directory(file)
  const chosen = [...entries.values()].filter(e => !e.key.startsWith('__macosx/') && (models.test(e.name) || images.test(e.name)))
  expect(chosen.length && chosen.length <= 150, 'El ZIP debe incluir de 1 a 150 fotos o diseños.')
  expect(chosen.reduce((sum,e) => sum + e.bytes,0) <= maxBatch, 'El ZIP descomprimido supera 80 MB.')
  const files = []
  for (const entry of chosen) files.push({
    filename: basename(entry.name), bytes: await extract(file,entry,images.test(entry.name) ? 10e6 : maxBatch),
  })
  return files
}

export async function ingestAssets(db, body, photosOnly = false) {
  const name = body?.meta?.name
  expect(typeof name === 'string' && name.length <= 180 && body.bytes instanceof Uint8Array &&
    body.bytes.length > 0 && body.bytes.length <= maxBatch, 'Sube archivos de hasta 80 MB.')
  expect(!photosOnly || images.test(name), 'Solo puedes subir imágenes.', 403)
  const assets = [], duplicates = [], commands = [], seen = new Map()
  const thumbs=thumbnailWorker()
  try {
    const files = await unpack(name, Buffer.from(body.bytes.buffer, body.bytes.byteOffset, body.bytes.length))
    const photoNames=new Set(files.filter(f=>images.test(f.filename)).map(f=>slug(f.filename.replace(images,''))))
    for (const file of files) {
      const { filename, bytes } = file
      expect(filename && filename.length <= 180 && !/[\p{Cc}"]/u.test(filename) &&
        (models.test(filename) || images.test(filename)), 'Usa fotos JPG, PNG o WebP, diseños STL o 3MF, o un ZIP con estos archivos.')
      const photo = images.test(filename)
      const mime = photo ? photoMime(filename,bytes) : 'application/octet-stream'
      const digest = createHash('sha256').update(bytes).digest('hex')
      const duplicate = seen.get(digest) || await db.prepare('SELECT id FROM product_assets WHERE digest=?').bind(digest).first('id')
      const id = duplicate || randomUUID()
      if (!photo) {
        const embedded=await modelThumbnail(filename,bytes)
        const stem=slug(filename.replace(models,''))
        if(!photoNames.has(stem)){
          const thumbnail=embedded||await thumbs.draw(filename,bytes).catch(()=>null)
          if(thumbnail){files.push(thumbnail);photoNames.add(stem)}
        }
      }
      if (duplicate) {
        if(!file.generated)duplicates.push(filename)
      } else {
        commands.push(db.prepare(`INSERT INTO product_assets(id,kind,digest,filename,mime,body,created_at)
          VALUES(?,?,?,?,?,?,?)`).bind(id,photo ? 'photo':'design',digest,filename,mime,bytes,Date.now()))
        seen.set(digest,id)
      }
      assets.push({ id, filename, type: photo ? 'photo' : 'design', duplicate: !!duplicate, generated:!!file.generated,
        url: photo ? '/api/product-photo/' + id : null })
    }
  } catch (error) {
    if (error instanceof RequestError) throw error
    throw new RequestError('No se pudo verificar el ZIP o 3MF. Comprueba que esté completo y sin contraseña.')
  } finally { thumbs.stop() }
  if (commands.length) await db.batch(commands)
  return { assets, duplicates }
}

export function suggestedProducts(assets, current) {
  const lookup = new Map(current.map(p => [p.sku.toUpperCase(), p]))
  const byFile = new Map(current.filter(p => p.assetId).map(p => [p.assetId,p]))
  const groups = new Map()
  const stems = new Set(assets.map(a=>slug(a.filename.replace(/\.[^.]+$/,''))))
  // Match explicit model names and exact SKUs first. A suffix such as
  // SKU-foto2 denotes another photo in that item's gallery.
  for (const a of [...assets].sort((a,b) => Number(a.type==='photo') - Number(b.type==='photo'))) {
    const name = a.filename.replace(/\.[^.]+$/,'')
    let sku = slug(name)
    if (a.type === 'photo' && !lookup.has(sku) && !groups.has(sku)) {
      const key = sku.replace(/-(?:FOTO|IMG|VISTA)?-?\d+$/,'')
      if (groups.has(key) || lookup.has(key) || stems.has(key)) sku = key
    }
    if (byFile.has(a.id)) sku = byFile.get(a.id).sku
    if (!sku) continue
    const row = groups.get(sku) || { sku, name: name.slice(0,120), photos: [], existing: lookup.has(sku), conflict: false }
    if (a.type === 'photo') {
      if (!row.photos.includes(a.id) && row.photos.length < 8) row.photos.push(a.id)
      row.generated ||= !!a.generated
    } else {
      if (row.assetId && row.assetId !== a.id) row.conflict = true
      row.assetId = a.id
      row.digital = true
      row.duplicate ||= !!a.duplicate
      row.filename = a.filename
      if (lookup.has(sku) && !lookup.get(sku).digital) row.conflict = true
    }
    groups.set(sku,row)
  }
  return [...groups.values()]
}

export async function checkAssets(db, rows) {
  const kinds = new Map()
  for (const row of rows) {
    for (const id of row.photos || []) kinds.set(id,'photo')
    if (row.assetId) {
      expect(!kinds.has(row.assetId) || kinds.get(row.assetId) === 'design', 'El archivo de diseño no es una foto.')
      kinds.set(row.assetId,'design')
    }
  }
  if (!kinds.size) return
  const records = await db.prepare('SELECT id,kind FROM product_assets WHERE id IN (SELECT value FROM json_each(?))')
    .bind(JSON.stringify([...kinds.keys()])).all()
  expect(records.results.length === kinds.size &&
    records.results.every(a => kinds.get(a.id) === a.kind) &&
    rows.every(p => (p.photos || []).every(id => kinds.get(id) === 'photo')), 'Revisa los archivos y las fotos vinculadas.')
}
