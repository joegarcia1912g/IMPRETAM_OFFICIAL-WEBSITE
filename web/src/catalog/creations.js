import { whatsapp } from '../shared/contact.js'
import { i, modal, matchesSearch, esc } from '../shared/common.js'
import { productOffer } from './products.js'
import { catalogSku, originalSku } from './catalog-pricing.js'
import { storeThumbnail } from './store-photos.js'
import { keychainNames } from './catalog-keys.js'
import { addCatalogItem, catalogPrice, quantityAfterAdd } from './cart-controls.js'
import luma from '../assets/creations/Luma.webp'
import nave from '../assets/creations/Nave.webp'
import pixel from '../assets/creations/Pixel.webp'
import './creations.css'

export const designs = [
  {name:keychainNames[0], type:'Alien', size:'34.9 × 43.1', img:luma, terms:'aliens marciano extraterrestre verde'},
  {name:keychainNames[1], type:'OVNI', size:'44.9 × 36.2', img:nave, terms:'platillo volador aliens morado violeta'},
  {name:keychainNames[2], type:'Robot', size:'40.9 × 38.4', img:pixel, terms:'bot naranja'},
]

export const designPreview = d => storeThumbnail(d.name, d.img)
export const designKeywords = d => [
  'llaveros impresos creaciones impretam diseños stl impresion 3d espacial', d.name, d.type, d.terms,
  catalogSku(d, 'pieza'), catalogSku(d, 'stl'),
].join(' ')

// El precio de la pieza impresa y la licencia del archivo STL son independientes.
function designOffer(d, kind = 'pieza', qty = 1) {
  const { delivery } = productOffer(kind === 'stl' ? d.stl ?? {} : d)
  const { price, hint } = catalogPrice(catalogSku(d, kind), qty)
  return [price + (qty > 1 ? ' por pieza' : ''), hint, delivery && 'Entrega en ' + delivery].filter(Boolean).join(' · ')
}

export const visibleDesign = d => ['pieza','stl'].every(kind=>originalSku(catalogSku(d,kind)))
export function creationCards(terms) {
  const matches = designs.filter(d=>visibleDesign(d)&&matchesSearch(designKeywords(d), terms))
  return matches.map(d=>`<article class="crItem" data-design="${d.name}">
      <button class="crPhoto" aria-label="Ver llavero ${d.name}" data-kind="pieza">
        <img loading="lazy" decoding="async" src="${designPreview(d)}" data-full="${d.img}" width="420" height="420" alt="Llavero ${d.type} ${d.name}"><span>${i('ZoomIn',19)}</span>
      </button>
      <div class="crBody">
        <span class="crReady">${i('CircleCheck',15)} Listo para imprimir</span>
        <h3>Llavero ${d.name}</h3><p>${d.type} · ${d.size} mm</p>
        <small class="crQuote">${esc(designOffer(d))}</small>
        <div class="crBtns"><button data-kind="stl" aria-label="Comprar STL de ${d.name}">STL</button>
        <button data-kind="pieza" aria-label="Pedir impreso ${d.name}">Pedir impreso</button></div>
      </div></article>`)
}

export function bindCollection(results) {
  for (const b of results.querySelectorAll('[data-design] [data-kind]')) {
    const d = designs.find(item=>item.name === b.closest('[data-design]').dataset.design)
    b.onclick = () => orderDesign(d,b.dataset.kind)
  }
}

function orderDesign(d, kind) {
  const dialog = modal('Llavero ' + d.name, `<div class="scViewer crOrder">
    <div class="crGallery">
      <button class="scZoom" aria-label="Ampliar foto" aria-pressed="false">
        <img src="${d.img}" alt="Llavero ${d.type} ${d.name}"><span>${i('ZoomIn',20)}</span></button>
      <div class="crThumbs" role="group" aria-label="Modelos de llavero">
        ${designs.map((item, index) => !visibleDesign(item)?'':`<button data-thumb="${index}" aria-label="Ver llavero ${item.name}"
          aria-pressed="${item === d}"><img src="${item.img}" alt=""></button>`).join('')}
      </div>
    </div>
    <div class="crOptions"><b data-size>${d.type} · ${d.size} × 5 mm</b>
      <div class="crBtns" role="group" aria-label="Forma de compra">
        <button data-kind="pieza">${i('Printer',18)} Pieza impresa</button>
        <button data-kind="stl">${i('FileBox',18)} Archivo STL</button>
      </div>
      <p data-info></p>
      <div class="crQty">
        <label for="crCount">Cantidad</label>
        <div>
          <button aria-label="Quitar una pieza" data-less>${i('Minus',16)}</button>
          <input id="crCount" type="number" min="1" step="1" required value="1" inputmode="numeric" aria-describedby="crError">
          <button aria-label="Agregar una pieza" data-more>${i('Plus',16)}</button>
        </div>
      </div>
      <p class="crError" id="crError" role="alert" hidden>Indica una cantidad entera de al menos una pieza.</p>
      <small data-cart-error role="alert"></small>
    </div>
    <div class="crAction">
      <small data-quote aria-live="polite"></small>
      <button class="btn" data-add>${i('ShoppingCart',18)} Agregar al carrito</button>
      <a class="textbutton" target="_blank" rel="noopener noreferrer">${i('MessageCircle',18)} Consultar por WhatsApp</a>
    </div>
  </div>`)
  const zoom = dialog.querySelector('.scZoom')
  function setZoom(enlarge) {
    zoom.setAttribute('aria-pressed',String(enlarge))
    zoom.setAttribute('aria-label',enlarge ? 'Reducir foto' : 'Ampliar foto')
    zoom.querySelector('span').innerHTML = i(enlarge ? 'ZoomOut' : 'ZoomIn',20)
  }
  zoom.onclick = () => setZoom(zoom.getAttribute('aria-pressed') !== 'true')
  const thumbs = dialog.querySelectorAll('[data-thumb]')
  for (const thumb of thumbs) {
    thumb.onclick = () => {
      d = designs[thumb.dataset.thumb]
      thumbs.forEach(b => b.setAttribute('aria-pressed', String(b === thumb)))
      dialog.querySelector('.modal-head h2').textContent = 'Llavero ' + d.name
      dialog.querySelector('[data-size]').textContent = `${d.type} · ${d.size} × 5 mm`
      const image = zoom.querySelector('img')
      image.src = d.img
      image.alt = `Llavero ${d.type} ${d.name}`
      setZoom(false)
      update()
    }
  }
  const qty = dialog.querySelector('input')
  const less = dialog.querySelector('[data-less]')
  const more = dialog.querySelector('[data-more]')
  const link = dialog.querySelector('a')
  const add = dialog.querySelector('[data-add]')
  add.onclick = () => {
    const digital = kind === 'stl'
    addCatalogItem({
      sku: catalogSku(d, kind),
      name: 'Llavero ' + d.name + (digital ? ' · Archivo STL' : ' · Pieza impresa'),
      digital,
      qty: digital ? 1 : qty.valueAsNumber,
    }, dialog)
  }
  const variants = dialog.querySelectorAll('[data-kind]')
  function update() {
    const digital = kind === 'stl'
    variants.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind === kind)))
    qty.closest('.crQty').hidden = digital
    dialog.querySelector('[data-info]').textContent = digital
      ? 'Archivo digital para imprimir por tu cuenta. No incluye la pieza física. Consulta las condiciones de uso y venta de impresiones.'
      : 'Lo imprimimos con los colores de la foto. Solo elige cuántos necesitas.'
    const n = qty.valueAsNumber
    const valid = digital || (qty.validity.valid && Number.isSafeInteger(n))
    const total = digital ? 1 : quantityAfterAdd(catalogSku(d, kind), valid ? n : 1)
    dialog.querySelector('[data-quote]').textContent = designOffer(d, kind, total)
    dialog.querySelector('[data-cart-error]').textContent = ''
    add.disabled = !valid
    less.disabled = !(n > 1)
    qty.setAttribute('aria-invalid', String(!valid))
    dialog.querySelector('.crError').hidden = valid
    link.setAttribute('aria-disabled', String(!valid))
    if (!valid) return link.removeAttribute('href')
    const msg = digital
      ? `Quiero comprar el archivo STL del llavero ${d.name}. ¿Me confirman el precio, la entrega digital y las condiciones para vender piezas impresas?`
      : `Quiero pedir ${n} ${n === 1 ? 'pieza impresa' : 'piezas impresas'} del llavero ${d.name}, con los colores de la foto. ¿Me confirman el total y el plazo de entrega?`
    link.href = whatsapp() + '?text=' + encodeURIComponent('Hola, IMPRETAM. ' + msg)
  }
  variants.forEach(b=>b.onclick=()=>{kind=b.dataset.kind;update()})
  less.onclick = () => { qty.stepDown(); update() }
  more.onclick = () => { qty.stepUp(); update() }
  qty.oninput = update
  update()
}
