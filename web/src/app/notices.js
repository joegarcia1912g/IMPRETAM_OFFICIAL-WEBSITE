import main from './licenses.txt?raw'
import poppins from '../typography/OFL-poppins.txt?raw'
import righteous from '../typography/OFL-righteous.txt?raw'
import supplement from '../../../third-party/browser-supplement.txt?raw'
import image from '../../../third-party/licenses/img2keychain.txt?raw'
import profiles from '../../../third-party/licenses/openscad-examples.txt?raw'
import cube from '../../../third-party/licenses/sturdy-infinity-cube.txt?raw'
import jose from '../../../third-party/licenses/jose-6.3.1-MIT.txt?raw'

const notices = [
  ['Bibliotecas y tipografías del navegador', [main, supplement].join('\n\n')],
  ['Poppins Bold', poppins],
  ['Righteous', righteous],
  [
    'Colores de imágenes · img2keychain',
    'ArkDouglas/img2keychain\nhttps://github.com/ArkDouglas/img2keychain/tree/aa57444a836d0d861e6f2d1b70ea2130ff02d6d5\n' +
      'Adaptación de la reducción de colores de imágenes para IMPRETAM.\n\n' +
      image,
  ],
  ['Perfiles de revolución · OpenSCAD Examples', profiles],
  ['Cubo articulado · Sturdy Infinity Cube', cube],
  ['Servidor · jose 6.3.1', jose],
]

export function showNotices(container) {
  const intro = document.createElement('p')
  intro.textContent =
    'Estos avisos identifican el código y las fuentes utilizados en IMPRETAM. Cada modelo, fotografía o diseño conserva sus propios derechos de uso.'
  container.replaceChildren(intro)
  for (const [label, text] of notices) {
    const section = document.createElement('details')
    const title = document.createElement('summary')
    const license = document.createElement('pre')
    title.textContent = label
    license.textContent = text
    section.append(title, license)
    container.append(section)
  }
}
