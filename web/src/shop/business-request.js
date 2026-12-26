import { whatsapp } from '../shared/contact.js'
const contact = () => whatsapp() + '?text='
const introductions = {
  quote: 'Quiero cotizar un pedido para mi negocio.',
  account: 'Quiero solicitar acceso a mayoreo. ¿Pueden revisar mis compras e indicarme qué comprobantes necesitan?',
  reseller: 'Quiero cotizar un paquete para reventa.',
}

// Only plain text from the public form belongs in the request. Never stringify
// product, customer or pricing records, and keep each field on a single line.
function field(value, limit, label) {
  if (typeof value !== 'string') throw Error('Revisa el campo de ' + label + '.')
  const text = value.replace(/\u200b/gu, '').replace(/\s+/gu, ' ').trim()
  if (/[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(text)) throw Error('Revisa el campo de ' + label + '.')
  if (text.length > limit) throw Error('Usa hasta ' + limit + ' caracteres en ' + label + '.')
  return text
}

function amount(value, label) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) throw Error('Revisa el campo de ' + label + '.')
    return String(value)
  }
  return field(value, 80, label)
}

export function businessRequest({
  kind, name = '', business = '', city = '', postal = '', note = '', volume = '',
  channel = '', account = '', pack = '', budget = '', contents = [],
} = {}, optionalBudget = false) {
  if (typeof kind !== 'string' || !Object.hasOwn(introductions, kind))
    throw Error('Elige el tipo de solicitud.')
  const customer = field(name, 80, 'nombre')
  const company = field(business, 100, 'negocio')
  const location = field(city, 100, 'ciudad')
  const cp = field(postal, 5, 'código postal')
  const details = field(note, 500, 'productos o comentarios')
  const units = amount(volume, 'volumen')
  const method = field(channel, 80, 'canal')
  if (cp && !/^[0-9]{5}$/.test(cp)) throw Error('Escribe un código postal de 5 dígitos.')
  if (kind === 'quote' && !details) throw Error('Indica qué productos necesitas y cuántas piezas.')
  if (kind === 'account') {
    if (!customer) throw Error('Escribe tu nombre para solicitar la revisión.')
    if (!units) throw Error('Indica tu volumen de compra.')
    if (!details) throw Error('Indica qué productos te interesan.')
  }

  const lines = ['Hola, IMPRETAM. ' + introductions[kind]]
  if (customer) lines.push('Nombre · ' + customer)
  if (company) lines.push('Negocio · ' + company)
  if (location) lines.push('Ciudad · ' + location)
  if (cp) lines.push('Código postal · ' + cp)
  if (units) lines.push('Volumen de compra · ' + units)
  if (method) lines.push('Canal · ' + method)
  if (kind === 'account' && typeof account === 'string' && /^[a-f\d]{64}$/i.test(account))
    lines.push('Identificador de cliente · ' + account)
  if (kind === 'reseller') {
    const selection = field(pack, 100, 'paquete')
    const limit = amount(budget, 'presupuesto')
    if (!selection || (!optionalBudget && !limit)) throw Error('Elige el paquete y el presupuesto para reventa.')
    if (!Array.isArray(contents) || !contents.length || contents.length > 20)
      throw Error('Incluye entre 1 y 20 productos en el paquete.')
    lines.push('Paquete · ' + selection)
    if (limit) lines.push('Presupuesto · ' + limit)
    for (const item of contents) {
      const line = field(item, 120, 'producto')
      if (!line) throw Error('Revisa los productos del paquete.')
      lines.push('• ' + line)
    }
  }
  if (details) lines.push((kind === 'reseller' ? 'Comentarios · ' : 'Productos · ') + details)
  lines.push('¿Me confirman disponibilidad, precio final, costo de envío y plazo de entrega?')
  const message = lines.join('\n')
  const href = contact() + encodeURIComponent(message).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16))
  if (message.length > 1600 || href.length > 6000)
    throw Error('Acorta la solicitud para abrirla en WhatsApp.')
  return { message, href }
}
