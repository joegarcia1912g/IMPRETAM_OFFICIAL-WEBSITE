import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { priceSheet, updatePrices, publicPrices, eligibleSkus } from './catalog.mjs'
import { wholesaleAction } from './wholesale.mjs'
import { RequestError, expect } from './responses.js'
import { panelFile, panelRequest, policy } from './panel.mjs'

// This listener is separate from the store and never binds to a network interface.
export function createManager(db, preview = 'http://127.0.0.1:5173/') {
  const secret = randomBytes(32).toString('hex')
  const assets = new Map(['manager.html', 'manager-client.js', 'manager.css', 'prices-client.js', 'prices.css']
    .map(name => [name === 'manager.html' ? '/precios' : '/' + name, name]))
  const types = { html: 'text/html', css: 'text/css', js: 'text/javascript' }
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Content-Security-Policy', policy)
    res.setHeader('X-Content-Type-Options', 'nosniff')
    const send = (data, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    try {
      const host = '127.0.0.1:' + server.address().port
      expect(req.headers.host === host, 'Acceso denegado.', 403)
      if (panelFile(req,res)) return
      if(req.method==='GET' && /^\/api\/product-photo\/[\w.-]+$/.test(req.url)){
        const {productApi}=await import('./products.mjs')
        const result=await productApi(new Request('http://'+host+req.url),{DB:db},null)
        res.writeHead(result.status,{'Content-Type':result.headers.get('content-type')})
        return res.end(Buffer.from(await result.arrayBuffer()))
      }
      if (req.url.startsWith('/panel/manage/')) {
        expect(req.headers.authorization==='Bearer '+secret,'Vuelve a abrir Administrar IMPRETAM.cmd.',403)
        return panelRequest(db,req,res,{email:'Administrador local',role:'admin',local:true,preview},'http://'+host)
      }
      if (req.method === 'GET' && assets.has(req.url)) {
        const name = assets.get(req.url)
        const file = readFileSync(new URL(name, import.meta.url))
        res.writeHead(200, { 'Content-Type': types[name.split('.').pop()] + '; charset=utf-8' })
        return res.end(file)
      }
      expect(req.method === 'POST' && req.headers.origin === 'http://' + host &&
        req.headers.authorization === 'Bearer ' + secret && req.headers['content-type'] === 'application/json',
        'Abre de nuevo Administrar IMPRETAM.cmd para acceder.', 403)
      let body = ''
      req.setEncoding('utf8')
      for await (const part of req) {
        body += part
        expect(body.length <= 150000, 'Archivo demasiado grande.', 413)
      }
      let input
      try { input = JSON.parse(body) } catch { throw new RequestError('JSON inválido.') }
      expect(input && typeof input === 'object' && !Array.isArray(input))
      switch (req.url) {
        case '/prices': return send(await priceSheet(db))
        case '/save': return send(await updatePrices(db, input))
        case '/export': return send(publicPrices(await priceSheet(db)))
        case '/wholesale': return send(await wholesaleAction(db, input, eligibleSkus(await priceSheet(db))))
        case '/subscribers':
          if (input.remove) {
            expect(typeof input.remove === 'string')
            await db.prepare('DELETE FROM newsletter WHERE email=?').bind(input.remove).run()
          }
          return send((await db.prepare('SELECT email,consent_at FROM newsletter ORDER BY consent_at DESC').all()).results)
        default: return send({error:'Ruta no disponible.'}, 404)
      }
    } catch (e) {
      if (e instanceof RequestError) return send({error:e.message}, e.status)
      send({error:'No se pudo completar la operación.'}, 500)
    }
  })
  return { server, url: () => 'http://127.0.0.1:' + server.address().port + '/#' + secret }
}
