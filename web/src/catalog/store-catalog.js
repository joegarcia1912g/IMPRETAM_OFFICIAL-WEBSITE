import {
  rolls,
  loadParts,
  productDetails,
  productOffer,
  quoteLink,
  showcase,
  normalizeProduct,
  findPart,
} from './products.js'
import { i, modal, matchesSearch, esc } from '../shared/common.js'
import { catalogSku, catalogState, originalSku, stockError } from './catalog-pricing.js'
import { customProducts, originalParts, stateText, mountNotify, storeSections, placeholder } from './store-stock.js'
import { addCatalogItem, catalogPrice, quantityAfterAdd } from './cart-controls.js'
import { storePhoto, storeThumbnail } from './store-photos.js'
import './storeCatalog.css'
import { mountVisualSearch } from './visual-search.js'
import { creationCards, bindCollection, designs, designPreview, designKeywords, visibleDesign } from './creations.js'

const categoryList = () => [
  ['todo', 'Todo', 'LayoutGrid'],
  ...storeSections().map(([id, label, , icon]) => [id, label, icon]),
]
const pageSize = 24
function photo(p, option, resolve = storeThumbnail) {
  if (p.dynamic) return (option||p).photos?.[0]||placeholder
  return resolve(catalogSku(p, option)) || placeholder
}

function onImageError(event) {
  const image = event.target
  if (image.tagName !== 'IMG') return
  if (image.dataset.full) {
    image.src = image.dataset.full
    delete image.dataset.full
    return
  }
  const area = image.closest('.scPhoto, .scZoom')
  if (!area) return
  area.classList.add('scNoPhoto')
  if (area.matches('.scZoom')) area.disabled = true
}

function offerLabel(p, option, qty = 1) {
  const row=option||p
  const state = stateText(row)
  if (state === 'Agotado') return '<b class="scOut">Agotado</b>'
  if (row.free) return '<b>Descarga gratuita</b>'
  const { delivery } = productOffer(p, option)
  const { price, hint } = catalogPrice(catalogSku(p, option), qty)
  return `<b>${esc(price)}</b>${state?`<small>${esc(state)}</small>`:''}${qty > 1 ? '<small>por unidad</small>' : ''}${hint ? `<small>${esc(hint)}</small>` : ''}${delivery ? `<small>Entrega · ${esc(delivery)}</small>` : ''}`
}

function supplyLine(p, option, qty) {
  const item = productDetails(p, option)
  return {
    sku: catalogSku(p, option),
    name: [item.name, option?.label].filter(Boolean).join(' · '),
    digital: !!item.digital,
    qty,
  }
}

function preview(rows, index, position) {
  const d = modal('Vista de producto', '<div class="scViewer scSupply"></div>')
  const pane = d.querySelector('.scViewer')
  pane.addEventListener('error', onImageError, true)
  function show(delta) {
    index = (index + delta + rows.length) % rows.length
    const p = rows[index]
    const initial = position(p)
    let choice = p.options?.[initial]
    const initialItem = productDetails(p, choice)
    const ref = choice?.sku || p.sku
    const options = choice
      ? `<label class="scOption">Elige una opción<select>
      ${p.options.map((o, n) => `<option value="${n}" ${initial === n ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
      </select></label>`
      : ''
    pane.innerHTML = `<button class="scZoom" aria-label="Ampliar foto" aria-pressed="false">
      <img referrerpolicy="no-referrer" src="${esc(photo(p, choice, storePhoto))}" alt="${esc(initialItem.name)}"><span>${i('ZoomIn', 20)}</span></button>
      <div class="scDetails" aria-live="polite">
      ${p.family ? `<small>${esc(p.family)}</small>` : ''}
      <strong data-name>${esc(initialItem.name)}</strong>
      <b data-spec>${esc(initialItem.spec)}</b><p data-info>${esc(initialItem.info)}</p>
      ${options}
      <div class="scGallery"></div>
      ${ref ? `<small>Referencia <code>${esc(ref)}</code></small>` : ''}
      ${p.note ? `<p class="scWarning">${esc(p.note)}</p>` : ''}
      <label class="scUnits" ${p.digital?'hidden':''}>Cantidad<input type="number" min="1" step="1" inputmode="numeric" value="1" required></label>
      <div class="scNotify"></div>
      <small data-cart-error role="alert"></small>
      </div>
      <div class="scBuy">
        <div class="scOffer" aria-live="polite"></div>
        <button class="btn" type="button" data-add>${i('ShoppingCart', 18)} Agregar al carrito</button>
        <a class="btn" data-download hidden>Descargar archivo</a>
        <a class="textbutton" target="_blank" rel="noopener noreferrer">${i('MessageCircle', 17)} Consultar por WhatsApp</a>
      </div>
      ${
        rows.length > 1
          ? `<div class="scPager"><button class="icon" aria-label="Producto anterior">${i('ChevronLeft')}</button>
      <span>${index + 1} de ${rows.length}</span><button class="icon" aria-label="Producto siguiente">${i('ChevronRight')}</button></div>`
          : ''
      }`
    const zoom = pane.querySelector('.scZoom')
    const qty = pane.querySelector('.scUnits input')
    const add = pane.querySelector('[data-add]')
    function updatePrice() {
      const valid = qty.validity.valid && Number.isSafeInteger(qty.valueAsNumber)
      const sku = catalogSku(p, choice)
      const item=choice||p
      const total = p.digital ? 1 : quantityAfterAdd(sku, valid ? qty.valueAsNumber : 1)
      const message=stockError(sku,total)
      add.disabled = !valid || !!message
      add.hidden = !!item.free || message==='Agotado'
      const download=pane.querySelector('[data-download]')
      download.hidden=!item.free || item.state!=='active'
      if(!download.hidden)download.href='/api/products/download/'+encodeURIComponent(sku)
      pane.querySelector('.scUnits').hidden=!!p.digital||message==='Agotado'
      pane.querySelector('[data-cart-error]').textContent = valid ? add.hidden?'':message : 'Indica una cantidad entera de al menos 1.'
      pane.querySelector('.scOffer').innerHTML = offerLabel(p, choice, total)
      const link = pane.querySelector('.scBuy .textbutton')
      if (!valid) return link.removeAttribute('href')
      const query = new URL(quoteLink(p, choice))
      query.searchParams.set('text', query.searchParams.get('text') +
        ` Necesito ${qty.valueAsNumber} ${qty.valueAsNumber === 1 ? 'unidad' : 'unidades'}.`)
      link.href = query.href
    }
    qty.oninput = updatePrice
    add.onclick = () => addCatalogItem(supplyLine(p, choice, qty.valueAsNumber), d)
    updatePrice()
    function setZoom(active) {
      zoom.setAttribute('aria-pressed', String(active))
      zoom.setAttribute('aria-label', active ? 'Reducir foto' : 'Ampliar foto')
      zoom.querySelector('span').innerHTML = i(active ? 'Minus' : 'ZoomIn', 20)
    }
    if (choice)
      pane.querySelector('select').onchange = (e) => {
        choice = p.options[Number(e.target.value)]
        setZoom(false)
        zoom.disabled = false
        zoom.classList.remove('scNoPhoto')
        zoom.querySelector('img').src = photo(p, choice, storePhoto)
        pane.querySelector('code').textContent = choice.sku
        updatePrice()
      }
    zoom.onclick = (e) => {
      const rect = zoom.getBoundingClientRect()
      const pos =
        e.detail && !e.target.closest('span')
          ? [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height]
          : [0.5, 0.5]
      zoom.querySelector('img').style.transformOrigin = pos.map((v) => v * 100 + '%').join(' ')
      setZoom(zoom.getAttribute('aria-pressed') !== 'true')
    }
    if(p.dynamic){
      const details=()=>{
        const item = productDetails(p, choice)
        zoom.querySelector('img').alt = item.name
        pane.querySelector('[data-name]').textContent = item.name
        pane.querySelector('[data-spec]').textContent = item.spec
        pane.querySelector('[data-info]').textContent = item.info
        const gallery=pane.querySelector('.scGallery')
        gallery.innerHTML=item.photos.length>1?item.photos.map((src,n)=>`<button type="button" aria-label="Ver foto ${n+1}"><img src="${esc(src)}" alt=""></button>`).join(''):''
        gallery.querySelectorAll('button').forEach((b,n)=>b.onclick=()=>{
          setZoom(false);zoom.querySelector('img').src=item.photos[n]
        })
        mountNotify(pane.querySelector('.scNotify'),item)
      }
      details()
      pane.querySelector('select')?.addEventListener('change',details)
    }
    const arrows = pane.querySelectorAll('.scPager button')
    arrows.forEach((btn, j) => (btn.onclick = () => show(j ? 1 : -1)))
    if (delta) arrows[delta > 0 ? 1 : 0]?.focus({ preventScroll: true })
  }
  pane.onkeydown = (e) => {
    if (e.target.matches('select, input')) return
    if (rows.length > 1 && ['ArrowLeft', 'ArrowRight'].includes(e.key))
      show(e.key === 'ArrowLeft' ? -1 : 1)
  }
  show(0)
}

const rollKeywords = (p) => [catalogSku(p), p.name, p.spec, p.category, p.info].join(' ')
const productIndex = [
  ...designs.map((d) => ({
    design: d,
    name: d.name,
    category: 'creaciones',
    term: d.name,
    img: designPreview(d),
    spec: 'Llavero · ' + d.type,
    words: designKeywords(d),
  })),
  ...rolls.map((p) => ({ ...p, term: p.name, img: photo(p), words: rollKeywords(p) })),
]

export async function searchProducts(query) {
  const terms = normalizeProduct(query).split(/\s+/)
  const hits = productIndex.filter((p) => (p.design ? visibleDesign(p.design) : originalSku(catalogSku(p))) && matchesSearch(p.words, terms))
  // Keep locally bundled matches available if the parts chunk cannot load.
  const parts = [...customProducts(), ...originalParts(await loadParts().catch(() => []))]
  for (const p of parts) {
    const option = findPart(p, terms)
    if (option < 0) continue
    const selected = p.options[option]
    const item = productDetails(p, selected)
    hits.push({
      name: item.name,
      category: p.category,
      term: selected?.sku || p.term,
      img: photo(p, selected),
      spec: item.spec,
    })
  }
  return hits
}

export function shopShortcut(categories) {
  const defaults = [
    ['filamentos', 'Filamentos', 'Bobinas de PLA', photo(rolls[0])],
    ['repuestos', 'Refacciones y accesorios', 'Piezas para impresoras', storePhoto('FAH001')],
    ['creaciones', 'Diseños', 'Llaveros y archivos STL', designPreview(designs[0])],
  ]
  const available=storeSections()
  const links=(categories||defaults.map(d=>d[0])).flatMap(id=>{
    const entry=available.find(s=>s[0]===id)
    if(!entry)return []
    const base=defaults.find(row=>row[0]===id)
    const featured=[...(catalogState()?.items.values()||[])].find(p=>p.category===id&&p.photos?.length)
    return [[id, catalogState()?.categories?entry[1]:base?.[1]||entry[1],base?.[2]||entry[2],featured?.photos[0]||base?.[3]||placeholder]]
  })
  return `<nav class="shopShortcut" aria-label="Accesos a la tienda">
    <a class="shopIntro" href="#tienda"><strong>¿Buscas algo más?</strong>
      <span>Ver toda la tienda ${i('ArrowRight', 16)}</span></a>
    ${links.map(([id, label, desc, image]) => `<a class="shopCategory" href="#tienda/${id}">
      <img src="${esc(image)}" width="56" height="56" alt="">
      <span><strong>${esc(label)}</strong><small>${esc(desc)}</small></span>${i('ChevronRight', 17)}
    </a>`).join('')}
  </nav>`
}

function supplyCard(p, idx, option) {
  const choice = p.options?.[option]
  const ref = choice?.sku || p.sku
  const item = productDetails(p, choice)
  const preview = photo(p, choice)
  const full = photo(p, choice, storePhoto)
  const label = esc(item.name)
  const spec = esc(item.spec)
  const cta = !choice && (p.free || stateText(p)==='Agotado')
    ? `<button class="scChoose" data-product="${idx}">${stateText(p)==='Agotado'?(p.digital || import.meta.env.MODE === 'production'?'Consultar':'Solicitar aviso'):'Descargar'}</button>`
    : choice
    ? `<button class="scChoose" data-product="${idx}" aria-label="Elegir opción de ${label}">Ver ${p.options.length} opciones ${i('ChevronRight', 16)}</button>`
    : `<button class="scChoose" data-add-supply="${idx}" aria-label="Agregar ${label} al carrito">${i('ShoppingCart', 16)} Agregar</button>`
  return `<article class="scCard">
      <button data-product="${idx}" aria-label="Ver ${label}, ${spec}">
        <span class="scPhoto"><img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${esc(preview)}"${preview !== full ? ` data-full="${esc(full)}"` : ''} alt="${label}"><span>${i('ZoomIn', 16)}</span></span>
        ${ref ? `<small class="scRef">${esc(ref)}${choice ? ' · ' + esc(choice.label) : ''}</small>` : ''}
        <strong>${p.hex ? `<span class="scColor" style="background:${p.hex}"></span>` : ''}${label}</strong>
        <span class="scSpec">${spec}</span>
        <span class="scOffer">${offerLabel(p, choice)}</span>
      </button>${cta}
    </article>`
}

function partFilters(box, parts, reset) {
  const options = (values) =>
    [...new Set(values)]
      .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
      .map((value) => `<option>${esc(value)}</option>`)
      .join('')
  box.innerHTML = `<label>Modelo de impresora o AMS
    <select id="scModel"><option value="">Todos los modelos</option>${options(parts.flatMap((p) => p.models))}</select></label>
    <label>Tipo de pieza<select id="scFamily"><option value="">Todos los tipos</option>${options(parts.map((p) => p.family))}</select></label>
    <div id="visualPartSearch"></div>
    <button class="textbutton" type="button">${i('RotateCcw', 16)} Limpiar filtros</button>`
  mountVisualSearch(box.querySelector('#visualPartSearch'), 'parts')
  box.querySelector('.textbutton').onclick = reset
}

export function mountCatalog(body, key, term) {
  if (catalogState()?.unavailable) {
    body.innerHTML = '<p role="alert">No se pudo cargar el catálogo. Vuelve a intentarlo.</p><button class="linebtn">Recargar</button>'
    body.querySelector('button').onclick = () => location.reload()
    return
  }
  const categories=categoryList()
  if (key === 'impresiones') key = 'creaciones'
  const category = categories.find(([id]) => id === key)?.[0] || 'todo'
  const own = category === 'creaciones'
  const partsOnly = category === 'repuestos'
  const includeParts = category === 'todo' || partsOnly
  body.innerHTML = `<div class="scBar"><nav aria-label="Categorías del catálogo">${categories
      .map(
        ([id, label, icon]) =>
          `<a href="#tienda${id === 'todo' ? '' : '/' + id}" ${id === category ? 'aria-current="page"' : ''}>${i(icon, 18)}${esc(label)}</a>`,
      )
      .join('')}</nav>
    <label>${i('Search', 19)}<input type="search" aria-label="Buscar productos" placeholder="${own ? 'Buscar llaveros' : partsOnly ? 'Pieza, modelo o código' : 'Buscar productos'}"></label></div>
    ${partsOnly ? '<div class="scFilters"></div>' : ''}
    ${includeParts ? '<div class="scLoadError" hidden></div>' : ''}
    <section class="scResults" aria-label="Productos"><p role="status">Cargando catálogo…</p></section>`
  const input = body.querySelector('.scBar input')
  if (term) {
    try {
      input.value = decodeURIComponent(term)
    } catch {}
  }
  const results = body.querySelector('.scResults')
  const filters = body.querySelector('.scFilters')
  const title = category!=='todo' && catalogState()?.categories ? categories.find(([id])=>id===category)[1] : own
    ? 'Galería de llaveros'
    : partsOnly
      ? 'Refacciones y accesorios'
      : category === 'todo'
        ? 'Todos los productos'
        : 'Filamentos'
  let parts = []
  results.addEventListener('error', onImageError, true)
  function reset() {
    input.value = ''
    filters?.querySelectorAll('select').forEach((s) => (s.value = ''))
    draw()
    input.focus()
  }
  function draw(page = 0) {
    const terms = normalizeProduct(input.value.trim()).split(/\s+/)
    const model = filters?.querySelector('#scModel')?.value
    const family = filters?.querySelector('#scFamily')?.value
    const position = (p) => (p.options ? findPart(p, terms) : 0)
    const rows =
      category === 'todo' || category === 'filamentos'
        ? rolls.filter((p) => originalSku(catalogSku(p)) && matchesSearch(rollKeywords(p), terms))
        : []
    for (const p of parts) {
      if (
        (!model || p.models.includes(model)) &&
        (!family || p.family === family) &&
        position(p) >= 0
      )
        rows.push(p)
    }
    const originals = own || category === 'todo' ? creationCards(terms) : []
    const count = originals.length + rows.length
    const pages = Math.ceil(count / pageSize)
    const start = page * pageSize
    const marked=rows.filter(p=>p.featured)
    const picks = category === 'todo' && !input.value.trim()
      ? marked.length ? { title:'Productos destacados', products:marked.slice(0,4) } : showcase(rows)
      : { products: [] }
    const featured = picks.products
    const products = featured.length ? [...featured, ...rows.filter(p => !featured.includes(p))] : rows
    const first = Math.max(featured.length, start - originals.length)
    const last = start + pageSize - originals.length
    const cards = originals.slice(start, start + pageSize)
    if (last > first)
      cards.push(...products.slice(first, last).map((p, n) => supplyCard(p, first + n, position(p))))
    const spotlight = !page && featured.length
      ? `<section class="scSpotlight"><div class="scTitle"><h2>${picks.title}</h2></div>
        <div class="scGrid">${featured.map((p, n) => supplyCard(p, n, position(p))).join('')}</div></section>`
      : ''
    results.innerHTML = count
      ? `${spotlight}<div class="scTitle"><h2>${esc(title)}</h2><span role="status">${count} ${count === 1 ? 'producto' : 'productos'}</span></div>
      <div class="scGrid">${cards.join('')}</div>
      ${
        pages > 1
          ? `<nav class="scPager scPages" aria-label="Páginas del catálogo">
        <button class="linebtn" ${page === 0 ? 'disabled' : ''}>${i('ChevronLeft', 16)} Anterior</button>
        <span>Página ${page + 1} de ${pages}</span>
        <button class="linebtn" ${page + 1 === pages ? 'disabled' : ''}>Siguiente ${i('ChevronRight', 16)}</button></nav>`
          : ''
      }`
      : '<div class="soCard soEmpty"><p role="status">No hay productos con estos filtros.</p><button class="linebtn">Limpiar búsqueda</button></div>'
    results
      .querySelectorAll('[data-product]')
      .forEach((b) => (b.onclick = () => preview(products, Number(b.dataset.product), position)))
    results.querySelectorAll('[data-add-supply]').forEach((b) => {
      b.onclick = () => addCatalogItem(supplyLine(products[Number(b.dataset.addSupply)], null, 1))
    })
    results.querySelectorAll('.scPages button').forEach(
      (b, j) =>
        (b.onclick = () => {
          draw(page + (j ? 1 : -1))
          results.scrollIntoView({ block: 'start' })
          results.querySelector('.scTitle h2').tabIndex = -1
          results.querySelector('.scTitle h2').focus({ preventScroll: true })
        }),
    )
    if (originals.length && !page) bindCollection(results)
    if (!count) results.querySelector('button').onclick = reset
  }
  function display(items) {
    parts = [...customProducts().filter(p=>category==='todo'||p.category===category), ...originalParts(items)]
    if (filters) {
      partFilters(filters, parts, reset)
      filters.onchange = () => draw()
    }
    input.oninput = () => draw()
    draw()
  }
  if (!includeParts) return display([])
  loadParts().then(display, () => {
    if (partsOnly) results.innerHTML = ''
    else display([])
    const error = body.querySelector('.scLoadError')
    error.hidden = false
    error.innerHTML =
      '<p role="alert">No se pudo cargar el catálogo de repuestos.</p><button class="linebtn">Volver a intentar</button>'
    error.querySelector('button').onclick = () =>
      mountCatalog(body, key, encodeURIComponent(input.value))
  })
}
