import { createOffice } from './office.mjs'
import { database } from './database.mjs'
import { shopApi } from './api.js'
import { randomBytes, createHash } from 'node:crypto'

export function createApi(file) {
  const env = database(file)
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
      if (!['GET', 'POST'].includes(req.method) || req.headers['x-impretam'] !== '1')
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
      const account = createHash('sha256').update(token).digest('hex')
      const headers = new Headers({
        'X-Impretam': '1',
        'oai-authenticated-user-id': account,
        'oai-authenticated-user-email': 'guest@example.invalid',
      })
      if (origin) headers.set('Origin', origin)
      if (req.headers['x-model']) headers.set('X-Model', req.headers['x-model'])
      const chunks = []
      let size = 0
      const limit = req.url.split('?')[0] === '/api/files' ? 30000084 : 60000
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
      const response = await shopApi(request, env)
      const bytes = Buffer.from(await response.arrayBuffer())
      res.writeHead(response.status, Object.fromEntries(response.headers))
      res.end(bytes)
    } catch {
      fail(500)
    }
  }
  return { handle, close: () => env.DB.close() }
}
