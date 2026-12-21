import { i, modal, matchesSearch } from './common'
import './storeCatalog.css'
import { creationCards, bindCollection, designs, designKeywords } from './creations'

const images = import.meta.glob('./assets/store/*.{jpg,webp}', {
  eager: true, query: '?url', import: 'default',
})
const categories = [
  ['todo', 'Todo', 'LayoutGrid'],
  ['filamentos', 'Filamentos', 'Layers'],
  ['repuestos', 'Repuestos', 'Settings2'],
  ['creaciones', 'Creaciones', 'Sparkles'],
]
const rolls = [
  ['Rojo', '#c82342'], ['Verde', '#36a15d'], ['Negro', '#292934'], ['Blanco', '#fff'],
].map(([color, hex]) => ({
  name: 'PLA Pro · ' + color, hex, file: 'pla-' + color.toLowerCase() + '.jpg',
  category: 'filamentos', spec: 'PLA · 1.75 mm',
  info: 'Para figuras, prototipos y piezas decorativas. Confirma el tono y la presentación de la bobina con el taller.',
}))
const parts = [
  ['Hotend de acero', 'A1 / A1 mini', 'hotend-a1', 'Boquilla de acero endurecido. Indica el diámetro que necesitas al cotizar.'],
  ['Ensamble calefactor', 'A1 / A1 mini', 'calentador', 'Conjunto de calentamiento del hotend. Confirma el modelo de tu impresora antes de pedirlo.'],
  ['Hotend de 0.4 mm', 'P1P / P1S / X1C', 'hotend-p1', 'Boquilla de acero endurecido. Consulta qué accesorios necesitas para instalarla.'],
  ['Hotend de 0.8 mm', 'Serie A1', 'hotend-08', 'Boquilla de mayor diámetro para imprimir líneas anchas. Confirma la versión de tu equipo.'],
  ['Hotend ensamblado', 'X1C · 0.4 mm', 'hotend-x1', 'Conjunto de hotend con boquilla de acero endurecido para la serie X1C.'],
].map(([name, series, file, info]) => ({
  name, spec: 'Bambu Lab ' + series, category: 'repuestos', file: file + '.webp', info,
}))
const products = [...rolls, ...parts]
const photo = p => images['./assets/store/' + p.file]
const contact = p => 'https://wa.me/528334318725?text=' +
  encodeURIComponent('Hola IMPRETAM, ¿qué precio y disponibilidad tienen para ' + p.name + ' (' + p.spec + ')?')
const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll(',', '.')

function preview(rows, index) {
  const d = modal('Vista de producto', '<div class="scViewer"></div>')
  const pane = d.querySelector('.scViewer')
  function show(delta) {
    index = (index + delta + rows.length) % rows.length
    const p = rows[index]
    pane.innerHTML = `<button class="scZoom" aria-label="Ampliar foto" aria-pressed="false">
      <img src="${photo(p)}" alt="${p.name}"><span>${i('ZoomIn',20)}</span></button>
      <div class="scDetails" aria-live="polite"><strong>${p.name}</strong>
      <b>${p.spec}</b><p>${p.info}</p>
      <a class="btn" href="${contact(p)}" target="_blank" rel="noopener noreferrer">Cotizar por WhatsApp</a></div>
      ${rows.length > 1 ? `<div class="scPager"><button class="icon" aria-label="Producto anterior">${i('ChevronLeft')}</button>
      <span>${index+1} de ${rows.length}</span><button class="icon" aria-label="Producto siguiente">${i('ChevronRight')}</button></div>` : ''}`
    const zoom = pane.querySelector('.scZoom')
    zoom.onclick = e => {
      const active = zoom.getAttribute('aria-pressed') !== 'true'
      const rect = zoom.getBoundingClientRect()
      const pos = e.detail && !e.target.closest('span') ? [(e.clientX-rect.left)/rect.width, (e.clientY-rect.top)/rect.height] : [.5,.5]
      zoom.querySelector('img').style.transformOrigin = pos.map(v=>v*100+'%').join(' ')
      zoom.setAttribute('aria-pressed', String(active))
      zoom.setAttribute('aria-label', active ? 'Reducir foto' : 'Ampliar foto')
      zoom.querySelector('span').innerHTML = i(active ? 'Minus' : 'ZoomIn',20)
    }
    const arrows = pane.querySelectorAll('.scPager button')
    arrows.forEach((btn,j)=>btn.onclick=()=>show(j ? 1 : -1))
    if (delta) arrows[delta > 0 ? 1 : 0]?.focus({preventScroll:true})
  }
  pane.onkeydown = e => {
    if (rows.length > 1 && ['ArrowLeft','ArrowRight'].includes(e.key)) show(e.key === 'ArrowLeft' ? -1 : 1)
  }
  show(0)
}

const supplyKeywords = p => [p.name,p.spec,p.category,p.info,p.hex?'':'refacciones'].join(' ')
export const productIndex = [
  ...designs.map(d=>({ name:d.name, category:'creaciones', term:d.name,
    img:d.img, spec:'Llavero · '+d.type, words:designKeywords(d) })),
  ...products.map(p=>({ name:p.name, category:p.category, term:p.name, img:photo(p),
    spec:p.spec, words:supplyKeywords(p) })),
]

export function mountCatalog(body, key, term) {
  if (key === 'impresiones') key = 'creaciones'
  const category = categories.find(([id])=>id === key)?.[0] || 'todo'
  const own = category === 'creaciones'
  body.innerHTML = `<div class="scBar"><nav aria-label="Categorías del catálogo">${categories.map(([id,label,icon]) =>
    `<a href="#tienda${id === 'todo' ? '' : '/'+id}" ${id === category ? 'aria-current="page"' : ''}>${i(icon,18)}${label}</a>`).join('')}</nav>
    <label>${i('Search',19)}<input type="search" aria-label="Buscar productos" placeholder="${own ? 'Buscar llaveros' : 'Buscar productos'}"></label></div>
    <section class="scResults" aria-label="Productos"></section>
    <p class="scCredit">Fotos de filamentos y repuestos de <a href="https://www.mexicomakers.com.mx/" target="_blank" rel="noopener noreferrer">México Makers</a>.</p>`
  const input = body.querySelector('.scBar input')
  if (term) {
    try { input.value = decodeURIComponent(term) } catch {}
  }
  const results = body.querySelector('.scResults')
  function draw() {
    const terms = normalize(input.value.trim()).split(/\s+/)
    const rows = products.filter(p => (category === 'todo' || category === p.category) &&
      matchesSearch(supplyKeywords(p), terms))
    const originals = own || category === 'todo' ? creationCards(terms) : []
    const supplies = rows.map((p,idx)=>`<article class="scCard">
      <button data-product="${idx}" aria-label="Ver ${p.name}, ${p.spec}">
        <span class="scPhoto"><img src="${photo(p)}" alt="${p.name}"><span>${i('ZoomIn',16)}</span></span>
        <strong>${p.hex ? `<span class="scColor" style="background:${p.hex}"></span>` : ''}${p.name}</strong>
        <span class="scSpec">${p.spec}</span>
      </button>
      <a href="${contact(p)}" target="_blank" rel="noopener noreferrer" aria-label="Cotizar ${p.name} por WhatsApp">${i('MessageCircle',16)} Cotizar</a>
    </article>`)
    const cards = [...originals,...supplies]
    const title = own ? 'Creaciones IMPRETAM' : category === 'todo' ? 'Todos los productos' : categories.find(([id])=>id===category)[1]
    body.querySelector('.scCredit').hidden = !rows.length
    results.innerHTML = cards.length ? `<div class="scTitle"><h2>${title}</h2><span>${cards.length} ${cards.length===1?'producto':'productos'}</span></div>
      <div class="scGrid">${cards.join('')}</div>
      ${originals.length ? '<p class="crNote">Elige el archivo STL o pide el llavero impreso. Confirma precio y entrega por WhatsApp.</p>' : ''}`
      : '<div class="soCard soEmpty"><p>Sin resultados en esta categoría.</p><button class="linebtn">Limpiar búsqueda</button></div>'
    results.querySelectorAll('[data-product]').forEach(b=>b.onclick=()=>preview(rows,Number(b.dataset.product)))
    bindCollection(results)
    if (!cards.length) results.querySelector('button').onclick=()=>{input.value=''; draw(); input.focus()}
  }
  input.oninput = draw
  draw()
}
