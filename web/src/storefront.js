import { $, i, modal, norm, matchesSearch, jump } from './common'
import { appBy, apps, cards, picture } from './catalog'
import { productIndex } from './storeCatalog'
import { designs } from './creations'
import cover from './assets/taller.webp'
import './storefront.css'

const sections = [
  ['filamentos', 'Filamentos', 'Bobinas de PLA', 'Layers'],
  ['repuestos', 'Repuestos', 'Piezas para tu impresora', 'Settings2'],
  ['creaciones', 'Creaciones', 'Llaveros y archivos STL', 'Sparkles'],
]
const routes = [
  ...sections.map(([id,label,desc,icon])=>['tienda/'+id,label,icon,desc]),
  ['tienda','Catálogo completo','Store','productos tienda'],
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
  let productResults
  function show() {
    const q = norm(input.value.trim()).replaceAll(',', '.')
    const terms = q.split(/\s+/)
    const match = value=>matchesSearch(value,terms)
    const group = (title,rows)=>rows.length ? '<h3>'+title+'</h3>'+rows.join('') : ''
    const shortcuts = routes.filter(([id,name,,words])=>match([id,name,words].join(' ')))
      .map(([id,name,icon])=>`<a href="#${id}">${i(icon,19)}${name}</a>`)
    const goods = productIndex.filter(p=>match(p.words)).map(p=>
      `<a href="#tienda/${p.category}/${encodeURIComponent(p.term)}"><img src="${p.img}" alt=""><span>${p.name}<small>${p.spec}</small></span></a>`)
    const tools = apps.filter(a=>match([a.title,a.search,a.desc,...a.groups].join(' '))).map(a=>
      `<a href="${a.path}"><span class="itThumb">${picture(a.img)}</span>${a.title}</a>`)
    productResults = q && goods.length > 1 ? '#tienda/todo/' + encodeURIComponent(q) : ''
    hits.scrollTop = 0
    hits.innerHTML = q ? group('Productos',goods)+group('Secciones',shortcuts)+group('Herramientas',tools)
      || '<p>Sin coincidencias. Prueba con «PLA», «alien» o «costos».</p>'
      : group('Explorar',shortcuts.slice(0,4)) + group('Accesos rápidos',shortcuts.slice(4,9))
  }
  input.oninput = show
  input.onkeydown = e => {
    if(e.key === 'ArrowDown' && $('a',hits)) {e.preventDefault(); $('a',hits).focus()}
  }
  $('form',d).onsubmit = e => {
    e.preventDefault()
    if (productResults) {
      d.close()
      jump(productResults)
    } else $('a',hits)?.click()
  }
  show()
  input.focus()
}

export function storefront(root) {
  const visuals = [
    productIndex.find(p=>p.category==='filamentos').img,
    productIndex.find(p=>p.name.includes('ensamblado')).img,
    designs[0].img,
  ]
  root.innerHTML = `<div class="wrap itFront">
    <section class="itCover">
      <div class="itCopy">
        <h1>Tu taller de <br><span>impresión 3D</span></h1>
        <p>Encuentra filamentos y repuestos, elige un diseño de IMPRETAM o imprime tu propio modelo.</p>
        <div class="itActions"><a href="#tienda" class="btn">Ver catálogo</a>
        <a class="linebtn" href="#imprime">${i('Printer',18)} Imprime tu modelo</a></div>
      </div>
      <img alt="Bobina de filamento, ajolote articulado y florero en espiral" fetchpriority="high" src="${cover}">
    </section>
    <section class="itSection"><div class="itHead"><h2>Compra por categoría</h2></div>
      <div class="itShelves">${sections.map(([id,label,desc],j)=>`
      <a href="#tienda/${id}"><img src="${visuals[j]}" alt=""><span><strong>${label}</strong><small>${desc}</small></span>${i('ChevronRight',20)}</a>`).join('')}</div>
    </section>
    <section class="itSection"><div class="itHead"><h2>Diseña en línea</h2><a href="#apps">Ver herramientas</a></div>
      ${cards(['nombre','flexi','placa','florero'].map(appBy))}
    </section>
    <section class="itSection itQuick">
      <a href="#costos">${i('Calculator',24)}<span><strong>Calcula el costo</strong>Estima material, tiempo y precio.</span></a>
      <a href="#aprende">${i('GraduationCap',25)}<span><strong>Academia 3D</strong>Aprende a preparar tu primera impresión.</span></a>
      <a href="#preguntas">${i('CircleHelp',23)}<span><strong>Preguntas frecuentes</strong>Consulta cómo comprar y pedir una impresión.</span></a>
    </section></div>`
}

export function siteFooter(logo) {
  return `<div class="wrap itFoot"><div>${logo}<p>Taller de impresión 3D · México</p>
    <a href="https://wa.me/528334318725" target="_blank" rel="noopener noreferrer">${i('MessageCircle',17)} WhatsApp del taller</a></div>
    <div><strong>Catálogo</strong>${sections.map(([id,label])=>`<a href="#tienda/${id}">${label}</a>`).join('')}</div>
    <div><strong>Mi espacio</strong><a href="#proyectos">Mis diseños</a><a href="#archivos">Mis archivos STL</a><a href="#pedidos">Mis pedidos</a><a href="#favoritos">Favoritos</a></div>
    <div><strong>Recursos</strong><a href="#apps">Herramientas</a><a href="#aprende">Academia 3D</a><a href="#preguntas">Preguntas frecuentes</a><button id="notices">Créditos</button></div>
  </div>`
}
