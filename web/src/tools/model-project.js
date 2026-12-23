import { whatsapp } from '../shared/contact.js'
// Only a public project page and its numeric profile can enter the message.
function projectUrl(input) {
  const invalid = Error('Escribe el enlace HTTPS de un modelo de MakerWorld o Printables.')
  const raw = input.trim()
  if (raw.length > 2048 || !/^https:\/\/[^/]/i.test(raw) || /[\\\s\p{Cc}]/u.test(raw)) throw invalid
  let url
  try {
    url = new URL(raw)
  } catch {
    throw invalid
  }
  if (url.username || url.password || url.port) throw invalid
  const maker = /^(www\.)?makerworld\.com$/.test(url.hostname)
  const printables = /^(www\.)?printables\.com$/.test(url.hostname)
  const path = url.pathname.match(/^\/(?:[\w-]+\/)?(models?)\/\d+(?:-[\w%.~-]+)?(?=\/|$)/i)
  if (!path || !(maker || printables) || path[1].toLowerCase() !== (maker ? 'models' : 'model')) throw invalid
  const profile = maker && (url.hash.match(/^#profileId-(\d{1,14})$/i)?.[1] || url.searchParams.get('profileId'))
  url.pathname = path[0]
  url.search = ''
  url.hash = profile && /^\d{1,14}$/.test(profile) ? 'profileId-' + profile : ''
  return url.href
}

export function requestProject(input, plates = '') {
  const href = projectUrl(input)
  const selection = plates.trim().replace(/^todas$/i, '')
  if (selection) {
    const validRange = (range) => {
      const match = range.trim().match(/^(\d{1,4})(?: *- *(\d{1,4}))?$/)
      return match && Number(match[1]) > 0 && (!match[2] || Number(match[2]) >= Number(match[1]))
    }
    if (selection.length > 60 || !selection.split(',').every(validRange))
      throw Error('Indica las placas con números, por ejemplo 1, 3 o 2-5.')
  }
  const text = [
    'Hola, IMPRETAM. ¿Pueden revisar este modelo y cotizar la impresión?',
    href,
    'Placas · ' + (selection || 'Todas'),
    '¿Está disponible el archivo para imprimirlo?',
  ].join('\n')
  return whatsapp() + '?text=' + encodeURIComponent(text)
}
