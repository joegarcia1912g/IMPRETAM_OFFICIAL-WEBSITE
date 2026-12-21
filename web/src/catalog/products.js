export const sections = [
  ['filamentos', 'Filamentos', 'Bobinas de PLA', 'Layers'],
  ['repuestos', 'Repuestos', 'Refacciones Bambu Lab', 'Settings2'],
  ['creaciones', 'Creaciones', 'Llaveros y archivos STL', 'Sparkles'],
]

export const rolls = [
  ['Rojo', '#c82342'],
  ['Verde', '#36a15d'],
  ['Negro', '#292934'],
  ['Blanco', '#fff'],
].map(([color, hex]) => ({
  name: 'PLA Pro · ' + color,
  hex,
  file: 'pla-' + color.toLowerCase() + '.jpg',
  category: 'filamentos',
  spec: 'PLA · 1.75 mm',
  info: 'Para figuras, prototipos y piezas decorativas. Confirma el tono y la presentación de la bobina con el taller.',
}))

const localPhotos = {
  FAH019: 'hotend-a1.webp',
  FAH012: 'calentador.webp',
  'FAH001-N-1': 'hotend-p1.webp',
  FAH021: 'hotend-08.webp',
  FAH001: 'hotend-x1.webp',
}

const cdn = 'https://cdn.shopify.com/s/files/1/0815/5378/5137/files/'
const aliases = {
  'Hotends y boquillas': 'nozzle boquilla hotend',
  'Placas de impresión': 'cama placa build plate',
  'Accesorios AMS': 'alimentador filamento',
  'Extrusores y engranes': 'extrusor engranaje',
  'Ventilación y filtros': 'enfriamiento',
}

export function partPhoto(part, option, width = 384) {
  const ref = option || part
  return localPhotos[ref.sku] || cdn + ref.photo + '&width=' + width
}

export const normalizeProduct = (value) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll(',', '.')
    .replace(/(\d)\s*mm\b/g, '$1 mm')
    .replace(/\b(a1|ams)(mini|lite)\b/g, '$1 $2')

export function preparePart(part) {
  const { name, family, models, info, sku, options = [] } = part
  const spec = 'Bambu Lab · ' + (models.length ? models.join(' / ') : 'Proyectos Maker')
  const base = normalizeProduct(
    [name, family, aliases[family], spec, info, 'repuestos refacciones', sku].join(' '),
  )
  const variants = options.map((v) => normalizeProduct(v.sku + ' ' + v.label))
  return {
    ...part,
    options,
    spec,
    category: 'repuestos',
    term: sku || options[0].sku,
    base,
    variants,
  }
}

// Match a query against one variant at a time. For example, an inox 0.2 mm
// option and a hardened 0.4 mm option do not constitute an inox 0.4 mm part.
export function findPart(part, terms) {
  if (terms.length === 1 && references.has(terms[0])) {
    if (part.sku?.toLowerCase() === terms[0]) return 0
    return part.options.findIndex((o) => o.sku.toLowerCase() === terms[0])
  }
  if (terms.includes('pla') && !/\bpla\b/.test(part.base)) return -1
  const remaining = terms.filter((t) => !part.base.includes(t))
  if (!remaining.length) return 0
  return part.variants.findIndex((v) => remaining.every((t) => v.includes(t)))
}

export function quoteLink(p, option) {
  const sku = option?.sku || p.sku
  const details = [p.spec, option?.label, sku && 'Ref. ' + sku].filter(Boolean).join(' · ')
  return (
    'https://wa.me/528334318725?text=' +
    encodeURIComponent(
      'Hola IMPRETAM, ¿qué precio y disponibilidad tienen para ' + p.name + ' (' + details + ')?',
    )
  )
}

let catalog
const references = new Set()
export function loadParts() {
  // Keep this separate from the tools gallery, the editor and the filament page.
  return (catalog ??= import('./bambu-parts.js')
    .then(({ default: rows }) =>
      rows.map((row) => {
        for (const ref of row.options ?? [row]) references.add(ref.sku.toLowerCase())
        return preparePart(row)
      }),
    )
    .catch((error) => {
      catalog = null
      throw error
    }))
}
