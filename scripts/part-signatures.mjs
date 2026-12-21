// Desde la raíz, con Node 22+ y Python 3 con Pillow instalado, ejecuta
// node scripts/part-signatures.mjs. Solo las firmas se publican en la tienda.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import parts from '../web/src/catalog/bambu-parts.js'
import { signature } from '../web/src/catalog/visual-signature.js'

const cache = join(tmpdir(), 'impretam-part-thumbnails')
mkdirSync(cache, { recursive: true })
// --models prepara la colección de modelos sin descargar las fotos del taller.
const models = process.argv.includes('--models')
  ? JSON.parse(readFileSync(new URL('./visual-models.json', import.meta.url), 'utf8'))
  : null
const variants = models
  ? models.map((row) => ({ photo: row.id || row.img }))
  : parts.flatMap((part) =>
      (part.options || [part]).map((option) => ({
        sku: option.sku,
        photo: option.photo || part.photo,
      })),
    )
const photos = [...new Set(variants.map((v) => v.photo))]
const files = photos.map((photo) => {
  if (models && /^[a-z0-9-]+$/.test(photo))
    return fileURLToPath(new URL('../web/src/assets/tools/' + photo + '.webp', import.meta.url))
  if (
    models
      ? new URL(photo).origin !== 'https://content.instructables.com'
      : !/^[\w.-]+\?v=\d+$/.test(photo)
  )
    throw Error('Foto inválida ' + photo)
  return join(cache, createHash('sha256').update(photo).digest('hex'))
})

async function download(index) {
  if (existsSync(files[index])) return
  const url = models
    ? photos[index]
    : 'https://cdn.shopify.com/s/files/1/0815/5378/5137/files/' + photos[index] + '&width=192'
  const response = await fetch(url, {
    headers: { Accept: 'image/webp,image/*;q=0.8' },
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/')) {
    throw Error('Foto inaccesible ' + url + ' (' + response.status + ')')
  }
  writeFileSync(files[index], new Uint8Array(await response.arrayBuffer()))
  await delay(200)
}

const queue = photos.keys()
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (const index of queue) await download(index)
  }),
)

// Pillow únicamente decodifica las miniaturas en memoria. La firma usa el mismo
// código que el navegador. El lienzo se rellena en blanco sin deformar la pieza.
const size = 96
const stride = size * size * 4
const pixels = execFileSync(
  process.env.PYTHON || 'python',
  [
    '-c',
    `
from PIL import Image, ImageOps
import sys, json
for path in json.load(sys.stdin):
    with Image.open(path) as photo:
        image = ImageOps.contain(ImageOps.exif_transpose(photo).convert('RGBA'), (${size}, ${size}), Image.Resampling.BOX)
        canvas = Image.new('RGBA', (${size}, ${size}), 'white')
        canvas.alpha_composite(image, ((${size} - image.width)//2, (${size} - image.height)//2))
        sys.stdout.buffer.write(canvas.tobytes())
`,
  ],
  { input: JSON.stringify(files), maxBuffer: stride * files.length + 1 },
)
if (pixels.length !== files.length * stride) throw Error('Faltan miniaturas')
const byPhoto = new Map(
  photos.map((photo, i) => [
    photo,
    signature(pixels.subarray(i * stride, (i + 1) * stride), size, size),
  ]),
)

if (models) {
  const values = models.map((item) => {
    const sig = byPhoto.get(item.id || item.img)
    if (!sig) throw Error('Imagen sin información para ' + item.term)
    return '  ' + JSON.stringify({ ...item, signature: sig })
  })
  const target = new URL('../web/src/catalog/model-signatures.js', import.meta.url)
  writeFileSync(
    target,
    '// Generado por scripts/part-signatures.mjs --models\nexport default [\n' +
      values.join(',\n') +
      '\n]\n',
  )
  console.log(values.length, 'modelos')
} else {
  const entries = variants.map(({ sku, photo }) => {
    const value = byPhoto.get(photo)
    if (!value) throw Error('Sin firma para ' + sku)
    return '  ' + JSON.stringify(sku) + ': ' + JSON.stringify(value) + ','
  })
  const output = new URL('../web/src/catalog/part-signatures.js', import.meta.url)
  writeFileSync(
    output,
    '// Generado por scripts/part-signatures.mjs\nexport default {\n' +
      entries.join('\n') +
      '\n}\n',
  )
  console.log(photos.length, 'fotos para', entries.length, 'códigos')
}
