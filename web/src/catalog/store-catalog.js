import cover from '../assets/taller.webp'
import { products, sections } from './products.js'
import { i, modal, matchesSearch } from '../shared/common.js'
import './storeCatalog.css'
import { creationCards, bindCollection, designs, designKeywords } from './creations.js'

const images = import.meta.glob('../assets/store/*.{jpg,webp}', {
  eager: true, query: '?url', import: 'default',
})
const categories = [
  ['todo', 'Todo', 'LayoutGrid'],
  ...sections.map(([id, label, , icon]) => [id, label, icon]),
]
const photo = p => images['../assets/store/' + p.file]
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
  ...products.map(p=>({ name:p.name, category:p.category, term:p.name, img:photo(p), featured:p.featured,
    spec:p.spec, words:supplyKeywords(p) })),
]

function categoryShelves() {
  const categoryImage = id => productIndex.find(p => p.category === id && p.featured)?.img
    ?? productIndex.find(p => p.category === id)?.img
    ?? cover
  return `<section class="itSection"><div class="itHead"><h2>Compra por categoría</h2></div>
      <div class="itShelves">${sections.map(([id,label,desc])=>`
      <a href="#tienda/${id}"><img src="${categoryImage(id)}" alt=""><span><strong>${label}</strong><small>${desc}</small></span>${i('ChevronRight',20)}</a>`).join('')}</div>
    </section>`
}

export function mountCatalog(body, key, term) {
  if (key === 'impresiones') key = 'creaciones'
  const category = categories.find(([id])=>id === key)?.[0] || 'todo'
  const own = category === 'creaciones'
  body.innerHTML = `${category === 'todo' && !term ? categoryShelves() : ''}
    <div class="scBar"><nav aria-label="Categorías del catálogo">${categories.map(([id,label,icon]) =>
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
    const shelves = body.querySelector(".itSection")
    if (shelves) shelves.hidden = !!input.value.trim()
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
