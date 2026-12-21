import { i, modal, matchesSearch } from '../shared/common.js'
import luma from '../assets/creations/Luma.webp'
import nave from '../assets/creations/Nave.webp'
import pixel from '../assets/creations/Pixel.webp'
import './creations.css'

export const designs = [
  {name:'Luma', type:'Alien', size:'34.9 × 43.1', img:luma, terms:'aliens marciano extraterrestre verde'},
  {name:'Nave', type:'OVNI', size:'44.9 × 36.2', img:nave, terms:'platillo volador aliens morado violeta'},
  {name:'Pixel', type:'Robot', size:'40.9 × 38.4', img:pixel, terms:'bot naranja'},
]

export const designKeywords = d => [
  'llaveros impresos creaciones impretam diseños stl impresion 3d espacial', d.name, d.type, d.terms,
].join(' ')

export function creationCards(terms) {
  const matches = designs.filter(d=>matchesSearch(designKeywords(d), terms))
  return matches.map(d=>`<article class="crItem" data-design="${d.name}">
      <button class="crPhoto" aria-label="Ver llavero ${d.name}" data-kind="pieza">
        <img src="${d.img}" alt="Llavero ${d.type} ${d.name}"><span>${i('ZoomIn',19)}</span>
      </button>
      <div class="crBody"><h3>${d.name}</h3><p>Llavero · ${d.type}</p>
        <div class="crBtns"><button data-kind="stl" aria-label="Comprar STL de ${d.name}">STL</button>
        <button data-kind="pieza" aria-label="Pedir impreso ${d.name}">Impreso</button></div>
      </div></article>`)
}

export function bindCollection(results) {
  for (const b of results.querySelectorAll('[data-design] [data-kind]')) {
    const d = designs.find(item=>item.name === b.closest('[data-design]').dataset.design)
    b.onclick = () => orderDesign(d,b.dataset.kind)
  }
}

function orderDesign(d,kind) {
  const dialog = modal('Llavero ' + d.name, `<div class="scViewer crOrder">
    <button class="scZoom" aria-label="Ampliar foto" aria-pressed="false">
      <img src="${d.img}" alt="Llavero ${d.type}"><span>${i('ZoomIn',20)}</span></button>
    <div class="crOptions"><b>${d.type} · ${d.size} × 5 mm</b>
      <div class="crBtns" role="group" aria-label="Forma de compra">
        <button data-kind="stl">${i('FileBox',18)} Archivo STL</button>
        <button data-kind="pieza">${i('Printer',18)} Pieza impresa</button>
      </div>
      <p data-info></p>
      <label>Cantidad de piezas<input type="number" min="1" step="1" required value="1" inputmode="numeric"></label>
      <p class="crError" role="alert" hidden>Indica una cantidad entera de al menos una pieza.</p>
      <a class="btn" target="_blank" rel="noopener noreferrer">${i('MessageCircle',18)} Continuar por WhatsApp</a>
      <small>Confirma el precio, el pago y la entrega con IMPRETAM.</small>
    </div></div>`)
  const zoom = dialog.querySelector('.scZoom')
  zoom.onclick = () => {
    const enlarge = zoom.getAttribute('aria-pressed') !== 'true'
    zoom.setAttribute('aria-pressed',String(enlarge))
    zoom.setAttribute('aria-label',enlarge ? 'Reducir foto' : 'Ampliar foto')
    zoom.querySelector('span').innerHTML = i(enlarge ? 'ZoomOut' : 'ZoomIn',20)
  }
  const qty = dialog.querySelector('input')
  const link = dialog.querySelector('a')
  const variants = dialog.querySelectorAll('[data-kind]')
  function update() {
    const digital = kind === 'stl'
    variants.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind === kind)))
    qty.closest('label').hidden = digital
    dialog.querySelector('[data-info]').textContent = digital
      ? 'Archivo digital para imprimir por tu cuenta. No incluye la pieza física. Consulta las condiciones de uso y venta de impresiones.'
      : 'Imprimimos tu llavero en el taller. Elige cuántos necesitas y acuerda el color y la entrega por WhatsApp.'
    const n = qty.valueAsNumber
    const valid = digital || (qty.validity.valid && Number.isSafeInteger(n))
    dialog.querySelector('.crError').hidden = valid
    link.setAttribute('aria-disabled', String(!valid))
    if (!valid) return link.removeAttribute('href')
    const msg = digital
      ? `Quiero comprar el archivo STL del llavero ${d.name}. ¿Me confirman el precio, la entrega digital y las condiciones para vender piezas impresas?`
      : `Quiero pedir ${n} ${n === 1 ? 'pieza impresa' : 'piezas impresas'} del llavero ${d.name}. ¿Me confirman el total, los colores y el plazo de entrega?`
    link.href = 'https://wa.me/528334318725?text=' + encodeURIComponent('Hola, IMPRETAM. ' + msg)
  }
  variants.forEach(b=>b.onclick=()=>{kind=b.dataset.kind;update()})
  qty.oninput = update
  update()
}
