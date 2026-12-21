// Regenera el inventario de npm sin instalar paquetes ni acceder a la red.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const folder = dirname(fileURLToPath(import.meta.url))
const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const rows = [
  [
    'proyecto',
    'ruta_lock',
    'paquete',
    'versión',
    'alcance',
    'relación',
    'opcional',
    'licencia_lock',
    'licencia_instalada',
    'instalado_local',
    'fuente',
  ],
]
for (const project of ['.', 'web']) {
  const root = join(folder, '..', project)
  const { packages } = read(join(root, 'package-lock.json'))
  const manifest = read(join(root, 'package.json'))
  const direct = { ...manifest.dependencies, ...manifest.devDependencies }
  for (const [path, dep] of Object.entries(packages)) {
    if (path === '') continue
    const name = path.split('node_modules/').at(-1)
    const local = join(root, path, 'package.json')
    const installed = existsSync(local)
    if (installed) {
      const actual = read(local)
      if (
        actual.version !== dep.version ||
        actual.name !== name ||
        actual.license?.toLowerCase() !== dep.license?.toLowerCase()
      ) {
        throw Error('Revisa la instalación de ' + project + '/' + path)
      }
    } else if (!dep.optional) {
      throw Error('Ejecuta npm ci antes de revisar el inventario. Falta ' + path)
    }
    // El identificador BSL del paquete se aclara en la cabecera de clipper.js.
    const license =
      name === 'clipper-lib' && dep.version === '6.4.2' ? 'BSL-1.0 + JSBN' : dep.license
    rows.push([
      project,
      path,
      name,
      dep.version,
      dep.dev ? 'desarrollo' : project === '.' ? 'servidor' : 'árbol web',
      path === 'node_modules/' + name && Object.hasOwn(direct, name) ? 'directa' : 'transitiva',
      dep.optional ? 'sí' : 'no',
      dep.license || 'sin declarar',
      installed ? license : 'sin instalar',
      installed ? 'sí' : 'no',
      dep.resolved,
    ])
  }
}
const inventory = rows.map((row) => row.join('\t')).join('\n') + '\n'
const output = join(folder, 'npm.tsv')
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8').replaceAll('\r\n', '\n') !== inventory) {
    throw Error('El inventario cambió. Comprueba dependencias, avisos y plataforma de instalación.')
  }
} else {
  writeFileSync(output, inventory)
}
console.log(
  rows.length - 1,
  'entradas de ambos archivos de bloqueo en',
  process.platform,
  process.arch,
)
