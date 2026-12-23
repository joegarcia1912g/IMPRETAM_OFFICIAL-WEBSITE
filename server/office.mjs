import { createRemoteJWKSet, jwtVerify } from 'jose'
import { readFileSync } from 'node:fs'
import { panelFile, panelRequest, teamRole, policy } from './panel.mjs'
const page = readFileSync(new URL('./office.html', import.meta.url))
const areas = ['inventory', 'costs', 'promos']
export function createOffice(db, config = process.env, testKeys) {
  const {
    ACCESS_TEAM: team,
    ACCESS_AUD: audience,
    OFFICE_USERS: users,
    OFFICE_ORIGIN: origin,
  } = config
  const issuer = 'https://' + team + '.cloudflareaccess.com'
  const keys =
    team &&
    /^[a-z0-9-]+$/.test(team) &&
    (testKeys || createRemoteJWKSet(new URL(issuer + '/cdn-cgi/access/certs')))
  const accounts = JSON.parse(users || '{}')
  return async function office(req, res) {
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Content-Security-Policy', policy)
    res.setHeader('X-Content-Type-Options', 'nosniff')
    function send(status, data = {}, type = 'application/json') {
      res.writeHead(status, { 'Content-Type': type })
      res.end(Buffer.isBuffer(data) ? data : JSON.stringify(data))
    }
    const token = req.headers['cf-access-jwt-assertion']
    if (
      !keys ||
      !audience ||
      !origin ||
      !token ||
      !origin.startsWith('https://') ||
      origin !== 'https://' + req.headers.host
    )
      return send(404)
    let email
    try {
      const { payload } = await jwtVerify(token, keys, {
        issuer,
        audience,
        algorithms: ['RS256'],
        requiredClaims: ['exp', 'email', 'sub'],
      })
      email = payload.email.trim().toLowerCase()
    } catch {
      return send(403)
    }
    const role = await teamRole(db, email, Object.hasOwn(accounts, email) ? accounts[email] : null)
    if (!['admin', 'inventory', 'costs', 'promos', 'sales'].includes(role)) return send(403)
    if (panelFile(req, res)) return
    if (req.url.startsWith('/panel/manage/'))
      return panelRequest(db, req, res, { email, role, local: false }, origin)
    const allowed = areas.filter((area) => role === 'admin' || role === area)
    if (!allowed.length) return send(403)
    const path = req.url.split('?')[0]
    if (req.method === 'GET') {
      if (path === '/panel/registros') return send(200, page, 'text/html; charset=utf-8')
      if (path === '/panel/app.js') return send(200, script, 'text/javascript; charset=utf-8')
      if (path === '/panel/me') return send(200, { allowed, email })
    }
    const area = path.slice('/panel/'.length)
    if (!path.startsWith('/panel/') || !allowed.includes(area)) return send(403)
    if (req.method === 'GET') {
      const params = new URL(req.url, origin).searchParams
      const rows = await db
        .prepare(
          'SELECT name,value,revision,updated FROM office_history h WHERE area=? AND name>? AND revision=(SELECT max(revision) FROM office_history WHERE area=h.area AND name=h.name) ORDER BY name LIMIT 51',
        )
        .bind(area, params.get('after') || '')
        .all()
      return send(200, { rows: rows.results.slice(0, 50), more: rows.results.length > 50 })
    }
    if (
      req.method !== 'POST' ||
      req.headers.origin !== origin ||
      req.headers['content-type'] !== 'application/json'
    )
      return send(403)
    let body = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      body += chunk
      if (body.length > 2048) return send(413)
    }
    let input
    try {
      input = JSON.parse(body)
    } catch {
      return send(400)
    }
    const { name, value, revision } = input || {}
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      name !== name.trim() ||
      name.length > 80 ||
      !Number.isSafeInteger(value) ||
      value < 0 ||
      value > (area === 'promos' ? 100 : 1e9) ||
      !Number.isSafeInteger(revision) ||
      revision < 0
    )
      return send(400)
    const result = await db
      .prepare(
        'INSERT INTO office_history SELECT ?,?,?,?,?,? WHERE (SELECT coalesce(max(revision),0) FROM office_history WHERE area=? AND name=?)=?',
      )
      .bind(area, name, revision + 1, value, email, Date.now(), area, name, revision)
      .run()
    return send(result.meta.changes ? 200 : 409, { revision: revision + 1 })
  }
}
const script = readFileSync(new URL('./office-client.js', import.meta.url))
