import { i, esc } from '../shared/common.js'
import { catalogSummary } from '../catalog/cart-lines.js'
import { priceFor } from '../catalog/catalog-pricing.js'
import { catalogItems, saveCatalog } from './session.js'
import { designs } from '../catalog/creations.js'
import { rolls } from '../catalog/products.js'
import { catalogSku } from '../catalog/catalog-keys.js'
import { packs as defaultPacks, products, packSelection, appendPack } from './reseller-packs.js'
import { publishedPacks } from '../site.js'
import { contactBusiness } from './business-dialog.js'

import { quoteOnly } from './pages.js'
import { storePhoto } from '../catalog/store-photos.js'

const photos = new Map([
  ...designs.map(d=>[catalogSku(d,'pieza'),d.img]),
  ...rolls.map(r=>[catalogSku(r),storePhoto(catalogSku(r))]),
])
const previews = {
  inicio:['LLAVERO-NAVE-PIEZA','LLAVERO-PIXEL-PIEZA','LLAVERO-LUMA-PIEZA'],
  filamento:['PLA-NEGRO','PLA-ROJO','PLA-VERDE'],
  mixto:['PLA-ROJO','PLA-NEGRO','LLAVERO-PIXEL-PIEZA'],
}
const money = n=>n.toLocaleString('es-MX',{style:'currency',currency:'MXN',minimumFractionDigits:0})
export function productStack(id,hero=false) {
  return `<span class="bizStack${hero?' bizHeroArt':''}" aria-hidden="true">${previews[id].map(sku=>
    `<img class="${sku.startsWith('PLA-')?'bizSpool':'bizKey'}" src="${photos.get(sku)}" alt="">`).join('')}</span>`
}

function picker(pack) {
  return `<button type="button" data-pack="${pack.id}" class="bizPreset">
    <span class="bizPhoto">${productStack(pack.id)}<span class="bizCheck">${i('Check',16)}</span></span>
    <span class="bizPresetInfo">
      <strong>${esc(pack.title)}</strong>
      <span class="bizUnits">${esc(pack.description)}</span>
      <span class="bizHint">${esc(pack.hint)}</span>
      <span class="bizAmount">${quoteOnly ? 'Por cotizar' : 'Presupuesto sugerido ' + money(pack.budget) + ' MXN'}</span>
    </span>
  </button>`
}

function row(product, qty) {
  const {sku,name,detail}=product
  return `<div class="bizProduct" data-product="${sku}">
    <img src="${photos.get(sku)}" alt="" width="48" height="48">
    <div><b>${name}</b><small>${detail}</small></div>
    <div class="bizStepper">
      <button type="button" data-delta="-1" aria-label="Restar ${name}">${i('Minus',15)}</button>
      <input type="number" inputmode="numeric" min="0" max="9999" step="1" required aria-label="Cantidad de ${name}" value="${qty}">
      <button type="button" data-delta="1" aria-label="Sumar ${name}">${i('Plus',15)}</button>
    </div>
  </div>`
}

export function mountReseller(host) {
  const packs=publishedPacks()||defaultPacks
  const q=selector=>host.querySelector(selector)
  host.innerHTML=`<header class="bizIntro">
      <h1>Paquetes para revender</h1>
      <p>Elige un surtido, ajusta las cantidades y dinos cuánto quieres invertir. Te cotizamos antes de que compres.</p>
    </header>
    <div class="bizPresets" role="group" aria-label="Paquetes para reventa">${packs.map(picker).join('')}</div>
    <div class="bizBuilder">
      <section class="bizCard bizContents">
        <div class="bizLine"><h2>Arma tu paquete</h2><button class="textbutton" data-reset type="button">${i('RotateCcw',15)} Restablecer</button></div>
        <div data-rows></div>
        <details class="bizMore"><summary>Agregar otros productos</summary><div data-extra></div></details>
      </section>
      <aside class="bizCard bizSummary">
        <div class="bizLine"><h2 data-title></h2><span data-qty></span></div>
        <label for="bizBudget">Tu presupuesto${quoteOnly ? ' (opcional)' : ''}</label>
        <div class="bizBudget"><span>$</span><input type="number" id="bizBudget" inputmode="numeric" ${quoteOnly ? '' : 'required'} min="1" max="9999999" step="1"><span>MXN</span></div>
        <div aria-live="polite" data-estimate></div>
        <p class="bizQuiet">El presupuesto es una referencia. Confirmamos precio, existencias y envío por WhatsApp.</p>
        <p data-error role="alert"></p>
        <button type="button" class="btn" data-contact>${i('MessageCircle',18)} Cotizar mi paquete</button>
        <button type="button" class="linebtn" data-cart>${i('ShoppingCart',18)} Agregar al carrito</button>
        <p data-added role="status" hidden>Productos agregados. <a href="#carrito">Ver carrito →</a></p>
        <small>Al carrito solo se agregan los productos y sus cantidades.</small>
      </aside>
    </div>
    <div class="bizQuestions">
      <details><summary>¿Necesito una impresora o una cuenta mayorista?</summary><p>Puedes empezar con llaveros físicos que imprimimos por ti. Los paquetes se cotizan desde tu primer pedido. No incluyen archivos STL ni licencias para fabricar copias.</p></details>
      <details><summary>¿Puedo cambiar el surtido?</summary><p>Usa los botones para cambiar las cantidades o deja en cero lo que no quieres. Agrega otros productos al paquete y escribe cualquier detalle especial al cotizar.</p></details>
      <details><summary>¿Cómo calculo mi ganancia?</summary><p>Cuando tengas la cotización, incluye el costo por unidad, envío, empaque y comisiones en la <a href="#ganancia">calculadora de ganancia</a>. Tú decides tu precio de venta.</p></details>
      <details><summary>¿Qué pasa si vuelvo a comprar?</summary><p>Las compras participantes pueden contar para tu historial. Revisa los requisitos y <a href="#mayoreo">solicita una cuenta mayorista</a> si ya compras con frecuencia.</p></details>
    </div>`

  let active, selection
  const budget=q('#bizBudget'), more=q('.bizMore')
  const cart=q('[data-cart]'), contact=q('[data-contact]'), error=q('[data-error]')
  function update() {
    q('[data-added]').hidden=true
    const contents={}
    for(const line of host.querySelectorAll('[data-product]')) {
      const input=line.querySelector('input')
      const value=input.valueAsNumber
      contents[line.dataset.product]=value
      input.setAttribute('aria-invalid',String(!input.validity.valid))
      line.querySelector('[data-delta="-1"]').disabled=value<=0
      line.querySelector('[data-delta="1"]').disabled=value>=9999
    }
    budget.setAttribute('aria-invalid',String(!budget.validity.valid))
    error.textContent=''
    selection=undefined
    try {
      const optional = quoteOnly && !budget.value && !budget.validity.badInput
      selection=packSelection(contents, optional ? null : budget.valueAsNumber, quoteOnly)
    } catch (err) {error.textContent=err.message}
    cart.disabled=contact.disabled=!selection
    q('[data-qty]').textContent=selection ? selection.quantity+' '+(selection.quantity===1?'unidad':'unidades') : ''
    const estimate=q('[data-estimate]')
    estimate.textContent=''
    if (!selection) return
    const summary=catalogSummary(selection.rows,priceFor)
    if (summary.unknown) {
      estimate.textContent='Precio por cotizar'
    } else {
      estimate.textContent='Referencia del catálogo · '+money(summary.subtotal/100)+' MXN'
      if (selection.budget!==null && summary.subtotal>selection.budget*100) estimate.textContent+=' · Supera tu presupuesto'
    }
  }

  function choose(pack) {
    active=pack
    for (const button of host.querySelectorAll('[data-pack]')) {
      button.setAttribute('aria-pressed',String(button.dataset.pack===pack.id))
    }
    budget.value=quoteOnly ? '' : pack.budget
    q('[data-title]').textContent=pack.title
    q('[data-rows]').innerHTML=products.filter(p=>pack.contents[p.sku]).map(p=>row(p,pack.contents[p.sku])).join('')
    const extras=products.filter(p=>!pack.contents[p.sku])
    more.hidden=!extras.length
    more.open=false
    q('[data-extra]').innerHTML=extras.map(p=>row(p,0)).join('')
    update()
  }

  host.oninput=update
  host.onclick=event=>{
    const button=event.target.closest('button')
    if (!button) return
    const key=button.dataset
    if (key.pack) {
      if (key.pack!==active.id) choose(packs.find(p=>p.id===key.pack))
      if (window.matchMedia('(max-width: 720px)').matches)
        q('.bizBuilder').scrollIntoView({block:'start'})
    }
    if (key.reset!==undefined) choose(active)
    if (key.delta) {
      const input=button.parentElement.querySelector('input')
      const start=Number.isSafeInteger(input.valueAsNumber) ? input.valueAsNumber : 0
      input.value=Math.max(0,Math.min(9999,start+Number(key.delta)))
      update()
    }
    if (button===cart && selection && !cart.disabled) {
      try {
        saveCatalog(appendPack(catalogItems(),selection))
        q('[data-added]').hidden=false
        cart.disabled=true
      } catch (err) {error.textContent=err.message}
    }
    if (button===contact && selection) contactBusiness('reseller',{
      pack:active.title, quantity:selection.quantity, budget:selection.budget===null?'':money(selection.budget)+' MXN',contents:selection.contents,
    })
  }
  choose(packs[0])
}
