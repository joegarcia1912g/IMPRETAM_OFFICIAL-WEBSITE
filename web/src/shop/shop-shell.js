import { $, i, esc } from '../shared/common.js'
import { mountCatalog } from '../catalog/store-catalog.js'
import { session } from './session.js'
import { path } from './shop-ui.js'
import { pages } from './pages.js'
import './shop.css'

// The public catalog needs the shop layout, but not model import or the 3D editor.
export function mountStore(root, key, term) {
  const { body, nav, fail } = shopShell(root, 'tienda')
  nav()
  try {
    mountCatalog(body, key, term)
  } catch (error) {
    fail(error)
  }
}

export function shopShell(root, page) {
  const loading = page === 'tienda' ? '' : '<p>Abriendo el taller…</p>'
  root.innerHTML = `<div class="wrap page soWrap"><a class="back" href="#inicio">${i('ArrowLeft', 16)} Inicio</a><div class="soTop"><h1>${pages[page]}</h1><nav id="shopNav"></nav></div><div id="soBody">${loading}</div></div>`
  const body = $('#soBody')
  function nav() {
    const routes = [
      ['tienda', 'Catálogo', 'Store'],
      ...(page === 'tienda' ? [['mayoreo/reventa', 'Emprende', 'Store']] : []),
      ['mayoreo', 'Mayoreo', 'Boxes'],
      ['archivos', 'Mis archivos', 'FileUp'],
      ['carrito', 'Carrito', 'ShoppingCart'],
      ['pedidos', 'Mis pedidos', 'ClipboardList'],
      ['cuenta', 'Mi cuenta', 'KeyRound'],
    ]
    if (session?.admin) routes.push(['taller', 'Taller', 'Settings2'])
    $('#shopNav').innerHTML = routes
      .filter(([p]) => p !== page && (p !== 'mayoreo' || page === 'tienda') &&
        !(page === 'tienda' && ['archivos', 'carrito'].includes(p)))
      .map((a) => path(...a))
      .join('')
  }
  function fail(e) {
    body.innerHTML = `<div class="soCard"><p>${esc(e.message)}</p><button type="button" class="btn" id="retryShop">Reintentar</button> <a class="linebtn" href="#tienda">Abrir catálogo</a></div>`
    $('#retryShop', body).onclick = () => location.reload()
  }
  return { body, nav, fail }
}
