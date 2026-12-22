import { copyFileSync, cpSync, readdirSync, unlinkSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, 'web', 'dist')
const target = join(root, 'generated')
const assets = join(output, 'generated')
const current = new Set(readdirSync(assets))
cpSync(assets, target, { recursive: true })
copyFileSync(join(output, 'index.html'), join(root, 'index.html'))
copyFileSync(join(root, 'precios.json'), join(output, 'precios.json'))
// Only prune stale files with Vite's hash suffix inside the dedicated output folder.
for (const file of readdirSync(target)) {
  if (!current.has(file) && /-[\w-]{8}\.[a-z0-9]+$/i.test(file)) unlinkSync(join(target,file))
}
