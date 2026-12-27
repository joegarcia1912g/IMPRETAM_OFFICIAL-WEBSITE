// Static Cloudflare Pages target. Never publish the checkout or run the Node server.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, normalizePath } from 'vite'
import config from './vite.config.mjs'
import { manifoldCsp } from './www/manifold-csp.mjs'

const web = dirname(fileURLToPath(import.meta.url))
const root = dirname(web)
const out = join(root, 'dist')
const home = 'https://www.impretam3d.com/'
const read = (name) => readFileSync(join(web, name), 'utf8').replaceAll('\r\n', '\n')
const digest = (data, format = 'hex') => createHash('sha256').update(data).digest(format)
const bundle = new Map()
const photoDir = normalizePath(join(web, 'src/assets/tienda')) + '/'
assert(!existsSync(out), 'Usa una copia limpia sin dist/ en la raíz.')
assert(!existsSync(join(root, 'functions')), 'Revisar Functions antes de desplegar una versión estática.')

// Retain the public permalinks used by the previous release, including shared photos.
const photos = {
  name: 'impretam-public-photos',
  enforce: 'pre',
  load(id) {
    const path = normalizePath(id.split('?')[0])
    if (!path.startsWith(photoDir)) return null
    const name = path.slice(photoDir.length)
    assert.match(name, /^[a-zA-Z0-9_-]+\.(jpg|webp|png)$/)
    const data = readFileSync(path)
    const key = 'fotos/' + digest(data) + '.' + name.split('.').pop()
    bundle.set(key, data)
    return 'export default ' + JSON.stringify('/' + key)
  },
}

const base = config({ command: 'build', mode: 'production' })
const result = await build({
  ...base,
  root: web,
  base: '/',
  mode: 'production',
  configFile: false,
  envFile: false,
  envPrefix: [],
  publicDir: false,
  plugins: [photos, manifoldCsp()],
  worker: { ...base.worker, plugins: () => [manifoldCsp()] },
  build: { ...base.build, write: false, sourcemap: false, outDir: out },
})
for (const item of result.output) {
  assert(item.fileName === 'index.html' ||
    /^generated\/[\w.-]+-[\w-]{8}\.(js|css|wasm|png|webp|svg|jpe?g|ico|ttf|woff2?)$/.test(item.fileName))
  bundle.set(item.fileName, item.type === 'chunk' ? item.code : item.source)
}

const ico = readFileSync(join(web, 'src/assets/favicon.ico'))
const icons = '<link rel="icon" href="/favicon.ico?v=' + digest(ico).slice(0, 12) +
  '" sizes="16x16 24x24 32x32 48x48 64x64 128x128">' +
  '<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">'
const index = bundle.get('index.html').toString().replaceAll('\r\n', '\n')
  .replace(/<link rel="(?:icon|apple-touch-icon)"[^>]*>/g, '')
  .replace('<title>Herramientas 3D gratis', '<title>Diseño e impresión 3D en México')
  .replace('</head>', '<link rel="canonical" href="' + home + '">' + icons + '</head>')
  .replace('https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/', home)
assert(!index.includes('github.io') && index.includes('rel="canonical"'))
const scripts = Array.from(index.matchAll(/<script>([\s\S]*?)<\/script>/g))
assert.equal(scripts.length, 1)
bundle.set('_headers', read('www/headers.txt').replace('{{startup}}', digest(scripts[0][1], 'base64')))
bundle.set('index.html', index)
bundle.set('favicon.ico', ico)
bundle.set('apple-touch-icon.png', readFileSync(join(web, 'src/assets/apple-touch-icon.png')))
for (const page of ['contacto.html', '404.html'])
  bundle.set(page, read('www/' + page).replace('</head>', icons + '</head>'))
for (const file of ['contacto.css', 'contacto.js']) bundle.set(file, read('www/' + file))
bundle.set('contact-channel.js', read('src/shared/contact.js'))
bundle.set('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' + home + '</loc></url></urlset>\n')
// Only the built-in public catalog is approved for www. No private exports or unconfirmed rates.
bundle.set('catalogo.json', '{"version":1,"mode":"builtin"}\n')
bundle.set('precios.json', '{}\n')
mkdirSync(out)
for (const [file, data] of bundle) {
  assert(Buffer.byteLength(data) < 25 * 1024 * 1024, file)
  mkdirSync(dirname(join(out, file)), { recursive: true })
  writeFileSync(join(out, file), data, { flag: 'wx' })
}
console.log('Cloudflare Pages · dist/ ·', bundle.size, 'archivos')
