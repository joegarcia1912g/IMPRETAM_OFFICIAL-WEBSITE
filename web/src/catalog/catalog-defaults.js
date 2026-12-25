import { rolls, loadParts, partPhoto } from './products.js'
import { catalogSku, keychainNames } from './catalog-keys.js'

let inventory

export async function catalogDefaults() {
  if (inventory) return inventory
  const rows = rolls.map((p) => ({
    sku: catalogSku(p),
    name: p.name,
    category: p.category,
    basePhoto: p.file,
    spec: p.spec,
    info: p.info,
  }))
  for (const name of keychainNames)
    for (const kind of ['pieza', 'stl'])
      rows.push({
        sku: catalogSku({ name }, kind),
        name: 'Llavero ' + name + (kind === 'stl' ? ' · Archivo STL' : ' · Impreso'),
        category: 'creaciones',
        digital: kind === 'stl',
        basePhoto: name + '.webp',
      })
  for (const part of await loadParts()) {
    for (const option of part.options.length ? part.options : [null])
      rows.push({
        sku: catalogSku(part, option),
        name: part.name + (option ? ' · ' + option.label : ''),
        category: 'repuestos',
        spec: part.spec,
        info: part.info,
        basePhoto: partPhoto(part, option),
      })
  }
  inventory = rows
  return rows
}
