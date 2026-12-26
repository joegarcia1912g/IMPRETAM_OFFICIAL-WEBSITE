import { createServer } from 'node:http'
import { readFileSync, readdirSync, createReadStream, statSync } from 'node:fs'
import { extname } from 'node:path'
import { createApi } from './http.mjs'
const dist = new URL('../web/dist/', import.meta.url)
const index = readFileSync(new URL('index.html', dist))
const assets = new Map()
const types = {
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
}
for (const name of readdirSync(new URL('generated/', dist))) {
  const path = 'generated/' + name
  assets.set('/' + path, new URL(path, dist))
}
const api = createApi()
const port = Number(process.env.PORT || 3000)
const server = createServer((req, res) =>
  api.handle(req, res, () => {
    const path = req.url.split('?')[0]
    const file = assets.get(path)
    if (!['GET', 'HEAD'].includes(req.method) || (!file && path !== '/')) {
      res.writeHead(404)
      return res.end()
    }
    res.writeHead(200, {
      'Content-Type': file
        ? types[extname(path)] || 'application/octet-stream'
        : 'text/html; charset=utf-8',
      'Content-Length': file ? statSync(file).size : index.length,
      'Cache-Control': file ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    if (req.method === 'HEAD') return res.end()
    if (!file) return res.end(index)
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
  }),
)
server.once('close', api.close)
server.listen(port, process.env.HOST || '127.0.0.1', () => console.log('IMPRETAM · puerto ' + port))
