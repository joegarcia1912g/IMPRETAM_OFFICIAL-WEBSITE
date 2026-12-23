import { createOffice } from './office.mjs'
import { database } from './database.mjs'
import { shopApi } from './api.js'
import { randomBytes, createHash } from 'node:crypto'
import { accountApi, getCustomer } from './accounts.mjs'
import { RequestError } from './responses.js'
import { activity } from './insights.mjs'
import { publicSite } from './site-content.mjs'
import { mailReady, sendCode, unsubscribe } from './mail.mjs'

export function createApi(file) {
  const env = database(file)
  env.IMPRETAM_GOOGLE_CLIENT_ID = process.env.IMPRETAM_GOOGLE_CLIENT_ID
  if (mailReady()) env.sendCustomerOTP = sendCode
  const office = createOffice(env.DB)
  async function handle(req, res, next) {
    if (req.url.split('?')[0].split('/')[1] === 'panel') {
      try {
        return await office(req, res)
      } catch {
        res.writeHead(500)
        return res.end()
      }
    }
    if (!req.url.startsWith('/api/')) return next()
    res.setHeader('Cache-Control', 'private, no-store')
    const fail = (status) => {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Solicitud no válida.' }))
    }
    try {
      const path = req.url.split('?')[0]
      if (path === '/api/unsubscribe') return await unsubscribe(env.DB, req, res)
      const publicFile =
        req.method === 'GET' && /^\/api\/(product-photo|products\/download)\/[^/]+$/.test(path)
      if (
        !['GET', 'POST'].includes(req.method) ||
        (!publicFile && req.headers['x-impretam'] !== '1')
      )
        return fail(403)
      const origin = req.headers.origin
      const host = req.headers.host
      const codeHost =
        process.env.CODESPACE_NAME && process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
      const allowed = ['http://' + host, 'https://' + host]
      if (codeHost)
        allowed.push(
          'https://' + process.env.CODESPACE_NAME + '-' + req.socket.localPort + '.' + codeHost,
        )
      if ((req.method === 'POST' || origin) && !allowed.includes(origin)) return fail(403)
      let token = req.headers.cookie?.match(/(?:^|; *)impretam_session=([a-f0-9]{64})(?:;|$)/)?.[1]
      if (!token) {
        token = randomBytes(32).toString('hex')
        res.setHeader(
          'Set-Cookie',
          'impretam_session=' +
            token +
            '; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000' +
            (codeHost || req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https'
              ? '; Secure'
              : ''),
        )
      }
      const customer = await getCustomer(env.DB, req)
      const account = customer?.id || createHash('sha256').update(token).digest('hex')
      const headers = new Headers({
        'X-Impretam': '1',
        'oai-authenticated-user-id': account,
        'oai-authenticated-user-email': 'guest@example.invalid',
      })
      if (origin) headers.set('Origin', origin)
      if (req.headers['x-model']) headers.set('X-Model', req.headers['x-model'])
      if (req.headers['content-type']) headers.set('Content-Type', req.headers['content-type'])
      const chunks = []
      let size = 0
      const limit =
        path === '/api/files' ? 30000084 : path === '/api/account/design' ? 8_000_000 : 60000
      for await (const chunk of req) {
        size += chunk.length
        if (size > limit) return fail(413)
        chunks.push(chunk)
      }
      headers.set('Content-Length', String(size))
      const request = new Request((origin || 'http://' + host) + req.url, {
        method: req.method,
        headers,
        body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
      })
      const resource = path.split('/')[2]
      let response
      if (resource === 'account') response = await accountApi(request, env, account, customer, req)
      else if (resource === 'sales')
        response = await (await import('./sales.mjs')).salesApi(request, env, account)
      else if (resource === 'products' || resource === 'product-photo')
        response = await (await import('./products.mjs')).productApi(request, env, account)
      else if (path === '/api/activity') response = await activity(request, env.DB, customer)
      else if (path === '/api/site' && req.method === 'GET') response = await publicSite(env.DB)
      else response = await shopApi(request, { ...env, customer })
      const bytes = Buffer.from(await response.arrayBuffer())
      const out = Object.fromEntries(response.headers)
      if (out['set-cookie'] && res.hasHeader('set-cookie'))
        out['set-cookie'] = [res.getHeader('set-cookie'), out['set-cookie']]
      res.writeHead(response.status, out)
      res.end(bytes)
    } catch (error) {
      if (error instanceof RequestError) {
        res.writeHead(error.status, { 'Content-Type': 'application/json' })
        return res.end(JSON.stringify({ error: error.message }))
      }
      if (error instanceof SyntaxError) return fail(400)
      fail(500)
    }
  }
  return { handle, close: () => env.DB.close() }
}
