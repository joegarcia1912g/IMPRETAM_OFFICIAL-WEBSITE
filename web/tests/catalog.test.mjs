import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

// Load the real Vite glob with no editor CSS, as on a fresh landing.
const [{ output }] = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    lib: {
      entry: fileURLToPath(new URL('../src/tools/catalog.js', import.meta.url)),
      formats: ['es'],
    },
  },
})
const source = output.find((file) => file.isEntry).code
const { apps, appBy, picture } = await import(
  'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
)
const seen = new Set()
for (const app of apps) {
  const markup = picture(app.img)
  const match = markup.match(/<img [^>]*src="data:image\/webp;base64,([^"]+)"/)
  assert.ok(match, app.id)
  assert.match(markup, /loading="lazy"/)
  const bytes = Buffer.from(match[1], 'base64')
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', app.id)
  assert.ok(!seen.has(match[1]), app.id)
  seen.add(match[1])
}
assert.ok(appBy('flexi'))
assert.ok(['negocio', 'llaveros'].every((k) => appBy('hotel').groups.includes(k)))
assert.ok(appBy('casita').groups.includes('llaveros'))
assert.ok(appBy('anfora').search.includes('ánfora'))
for (const id of ['teclado', 'clicker']) assert.doesNotMatch(appBy(id).desc, /\bMX\b/)
console.log('✓', apps.length, 'herramientas con imágenes WebP diferentes en la portada')
