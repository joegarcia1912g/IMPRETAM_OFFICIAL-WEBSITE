import { phoneLabel, whatsapp } from '../web/src/shared/contact.js'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export function contactPage(root, index) {
  const icons = index.match(/<link rel="(?:icon|apple-touch-icon)"[^>]*>/g)
  if (icons?.length !== 2) throw Error('Revisa los iconos de la portada')
  const message = 'Hola, IMPRETAM. Quiero consultar un proyecto de impresión 3D.'
  return readFileSync(join(root, 'web', 'contacto.html'), 'utf8')
    .replace('<!-- icons -->', icons.join('\n    '))
    .replace('{{chat}}', whatsapp() + '?text=' + encodeURIComponent(message))
    .replace('{{phone}}', phoneLabel)
}
