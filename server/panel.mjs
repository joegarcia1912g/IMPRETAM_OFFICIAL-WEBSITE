import { readFileSync, existsSync } from 'node:fs'
import { RequestError, expect } from './responses.js'
import { manage, sectionsFor } from './management.mjs'

const files = [
  'app.js',
  'sales.js',
  'products.js',
  'reports.js',
  'business.js',
  'customize.js',
  'marketing.js',
  'ui.js',
]
const root = new URL('./admin/', import.meta.url)
const font = (name) =>
  new URL(
    '../web/node_modules/@fontsource-variable/' +
      name +
      '/files/' +
      name +
      '-latin-wght-normal.woff2',
    import.meta.url,
  )
export function panelFile(req, res) {
  const path = req.url.split('?')[0]
  if (req.method !== 'GET') return false
  const name = path.slice('/panel/ui/'.length)
  const send = (type, data) => {
    res.setHeader('Content-Type', type)
    res.end(data)
    return true
  }
  if (['/', '/panel', '/panel/'].includes(path))
    return send('text/html; charset=utf-8', readFileSync(new URL('index.html', root)))
  if (!path.startsWith('/panel/ui/')) return false
  if (name === 'icons.js')
    return send(
      'text/javascript; charset=utf-8',
      readFileSync(new URL('../web/node_modules/lucide/dist/umd/lucide.min.js', import.meta.url)),
    )
  if (name === 'logo.png')
    return send(
      'image/png',
      readFileSync(new URL('../web/src/assets/impretam.png', import.meta.url)),
    )
  if (files.includes(name))
    return send('text/javascript; charset=utf-8', readFileSync(new URL(name, root)))
  if (name === 'admin.css')
    return send(
      'text/css; charset=utf-8',
      ['admin.css', 'products.css', 'sales.css']
        .map((x) => new URL(x, root))
        .filter((x) => existsSync(x))
        .map((file) => readFileSync(file, 'utf8'))
        .join('\n'),
    )
  if (name === 'jakarta.woff2' || name === 'outfit.woff2')
    return send(
      'font/woff2',
      readFileSync(font(name === 'outfit.woff2' ? 'outfit' : 'plus-jakarta-sans')),
    )
  return false
}
export const policy =
  "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; connect-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; form-action 'self'; worker-src 'self' blob:"
export async function teamRole(db, email, original) {
  if (original === 'admin') return 'admin'
  const row = await db
    .prepare('SELECT enabled,role FROM panel_team WHERE email=?')
    .bind(email)
    .first()
  return row ? (row.enabled ? row.role : null) : original
}
export async function panelRequest(db, req, res, actor, origin) {
  const send = (data, status = 200) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(data))
  }
  try {
    expect(
      req.method === 'POST' &&
        req.headers.origin === origin &&
        req.headers['x-impretam'] === 'panel',
      'Vuelve a abrir tu panel.',
      403,
    )
    const route = req.url.match(/^\/panel\/manage\/([A-Za-z0-9-]+)\/([A-Za-z0-9-]+)$/)
    expect(route, 'Operación desconocida.', 404)
    const [, scope, action] = route
    expect(sectionsFor(actor.role).length, 'Acceso denegado.', 403)
    const receipt = scope === 'sales' && action === 'receipt'
    const upload = (scope === 'products' && action === 'upload') || receipt
    expect(
      req.headers['content-type'] === (upload ? 'application/octet-stream' : 'application/json'),
    )
    const limit = receipt ? 5e6 : upload ? 80e6 : 2e6
    expect(Number(req.headers['content-length'] || 0) <= limit, 'Archivo demasiado grande.', 413)
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      expect(size <= limit, 'Archivo demasiado grande.', 413)
      chunks.push(chunk)
    }
    let body
    try {
      const bytes = Buffer.concat(chunks)
      body = upload
        ? { bytes, meta: JSON.parse(decodeURIComponent(req.headers['x-metadata'] || '{}')) }
        : JSON.parse(bytes.toString())
    } catch {
      throw new RequestError('Datos inválidos.')
    }
    expect(body && typeof body === 'object' && !Array.isArray(body))
    const result = await manage(db, scope, action, body, actor)
    if (result instanceof Response) {
      res.writeHead(result.status, {
        'Content-Type': result.headers.get('content-type') || 'application/octet-stream',
        'Content-Disposition': 'attachment',
      })
      return res.end(Buffer.from(await result.arrayBuffer()))
    }
    send(result ?? {})
  } catch (err) {
    if (err instanceof RequestError) return send({ error: err.message }, err.status)
    send({ error: 'No se completó la operación. Comprueba los datos y vuelve a intentar.' }, 500)
  }
}
