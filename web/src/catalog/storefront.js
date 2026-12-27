import { quoteOnly } from '../shop/pages.js'
const contactPath = import.meta.env.BASE_URL === '/' ? '/contacto' : './contacto.html'
import { whatsapp, phoneLabel } from '../shared/contact.js'
import { $, i, modal, norm, matchesSearch, jump, esc } from '../shared/common.js'
import { apps, picture } from '../tools/catalog.js'
import { loadCatalogPrices } from './catalog-pricing.js'
import { searchProducts } from './store-catalog.js'
import './storefront.css'

import { storeSections } from './store-stock.js'
const routes = () => [
  ...storeSections().map(([id,label,desc,icon])=>['tienda/'+id,label,icon,desc]),
  ['tienda','Catálogo completo','Store','productos tienda'],
  ['mayoreo','Programa de mayoreo','Boxes','mayoristas distribuidores compras por volumen'],
  ['mayoreo/reventa','Paquetes para revender','Store','reventa revendedores emprendimiento emprende emprendedor surtido mayorista mayoreo'],
  ['proyectos','Mis diseños','FolderOpen','mis proyectos'],
  ['archivos','Mis archivos STL','FileBox','guardados'],
  ['pedidos','Mis pedidos','ClipboardList','ordenes compras'],
  ['favoritos','Favoritos','Heart','guardados'],
  ['imprime','Imprime tu modelo','Printer','subir modelo 3mf obj encargar cotizar impresion'],
  ['aprende','Academia 3D','GraduationCap','aprender cursos'],
  ['preguntas','Preguntas frecuentes','CircleHelp','soporte ayuda'],
]
export function findAnything() {
  const d = modal('Buscar en IMPRETAM', `<form class="itSearch" role="search">
    <label>${i('Search',20)}<input type="search" aria-label="Productos y herramientas" placeholder="Producto, modelo o herramienta" autocomplete="off"></label>
    <div class="itHits" aria-live="polite"></div></form>`)
  const input = $('input',d), hits = $('.itHits',d)
  const ready = quoteOnly && loadCatalogPrices({ reuse: true })
  let productResults
  let revision = 0
  async function show() {
    const current = ++revision
    productResults = ''
    const q = norm(input.value.trim()).replaceAll(',', '.')
    const terms = q.split(/\s+/)
    const match = value=>matchesSearch(value,terms)
    const group = (title,rows)=>rows.length ? '<h3>'+title+'</h3>'+rows.join('') : ''
    if (ready) await ready
    if (current !== revision || !d.open || !input.isConnected) return
    const shortcuts = routes().filter(([id,name,,words])=>match([id,name,words].join(' ')))
      .map(([id,name,icon])=>`<a href="#${id}">${i(icon,19)}${esc(name)}</a>`)
    let products = []
    if (q) {
      hits.textContent = 'Buscando…'
      try { products = await searchProducts(q) } catch {
        products = []
      }
      if (current !== revision || !d.open || !input.isConnected) return
    }
    const goods = products.slice(0,6).map(p=>
      `<a href="#tienda/${p.category}/${encodeURIComponent(p.term)}"><img loading="lazy" referrerpolicy="no-referrer" src="${esc(p.img)}" alt=""><span>${esc(p.name)}<small>${esc(p.spec)}</small></span></a>`)
    const tools = apps.filter(a=>match([a.title,a.search,a.desc,...a.groups].join(' '))).map(a=>
      `<a href="${a.path}"><span class="itThumb">${picture(a.img)}</span>${a.title}</a>`)
    productResults = q && goods.length > 1 ? '#tienda/todo/' + encodeURIComponent(q) : ''
    if (products.length > goods.length) goods.push(`<a href="${productResults}">Ver los ${products.length} productos ${i('ChevronRight',16)}</a>`)
    hits.scrollTop = 0
    hits.innerHTML = q ? group('Productos',goods)+group('Secciones',shortcuts)+group('Herramientas',tools)
      || '<p>Sin coincidencias. Prueba con «PLA», «alien» o «costos».</p>'
      : group('Explorar',shortcuts.slice(0,4)) + group('Accesos rápidos',shortcuts.slice(4,9))
  }
  let pending = show()
  input.oninput = () => {
    pending = show()
  }
  input.onkeydown = e => {
    if(e.key === 'ArrowDown' && $('a',hits)) {e.preventDefault(); $('a',hits).focus()}
  }
  $('form',d).onsubmit = async e => {
    e.preventDefault()
    const current = revision
    await pending
    if (current !== revision || !d.open || !input.isConnected) return
    if (productResults) {
      d.close()
      jump(productResults)
    } else $('a',hits)?.click()
  }
  input.focus()
}

export function siteFooter(logo) {
  return `<div class="wrap itFoot"><div>${logo}<p>Taller de impresión 3D · México</p>
    <a href="${whatsapp()}" target="_blank" rel="noopener noreferrer">${i('MessageCircle',17)} WhatsApp${quoteOnly ? ' · ' + phoneLabel : ' del taller'}</a>
    ${quoteOnly ? '<a href="' + contactPath + '">Contacto</a>' : ''}</div>
    <div><strong>Tienda</strong>${storeSections().map(([id,label])=>`<a href="#tienda/${id}">${esc(label)}</a>`).join('')}<a href="#mayoreo">Programa de mayoreo</a><a href="#mayoreo/reventa">Paquetes para revender</a></div>
    <div><strong>Mi espacio</strong><a href="#proyectos">Mis diseños</a><a href="#archivos">Mis archivos STL</a><a href="#pedidos">Mis pedidos</a><a href="#favoritos">Favoritos</a></div>
    <div><strong>Recursos</strong><a href="#apps">Herramientas</a><a href="#revisar-stl">Revisar STL</a><a href="#aprende">Academia 3D</a><a href="#preguntas">Preguntas frecuentes</a><button id="notices">Créditos</button></div>
  </div>`
}
