import { esc, i, modal } from '../shared/common.js'
import { quoteOnly } from './pages.js'
import { businessRequest } from './business-request.js'

const titles = {
  quote:'Cotizar un pedido',
  account:'Solicitar cuenta mayorista',
  reseller:'Cotizar mi paquete',
}

export function contactBusiness(kind, options = {}) {
  const account=kind==='account'
  const pack=kind==='reseller'
  const quote=kind==='quote'
  const title=titles[kind]
  const d=modal(title,`<form class="bizForm">
    ${pack ? `<div class="bizSelection"><b>${esc(options.pack)} · ${options.quantity} unidades</b>
      <p>${options.budget ? 'Presupuesto de ' + esc(options.budget) : 'Por cotizar'}. El taller confirma el precio final.</p></div>` : ''}
    ${account ? `<div class="bizPair">
      <label>Tu nombre<input name="name" maxlength="80" required autocomplete="name"></label>
      <label>Negocio (opcional)<input name="business" maxlength="100" autocomplete="organization"></label>
    </div>
    <label>¿Cuánto compras al mes?<input name="volume" maxlength="80" placeholder="Ej. 15 bobinas" required></label>` : ''}
    ${!pack ? `<label>${quote ? '¿Qué necesitas y cuántas piezas?' : '¿Qué productos compras o quieres vender?'}
      <textarea name="note" rows="3" maxlength="400" required placeholder="Ej. 10 bobinas de PLA negro y 5 de PLA rojo"></textarea></label>` : ''}
    ${!quote ? `<label>¿Dónde vendes? (opcional)
      <select name="channel"><option value="">Elige una opción</option><option>Estoy empezando</option><option>Redes sociales</option><option>Bazares y ferias</option><option>Tienda física</option><option>Tienda en línea</option><option>Taller de impresión</option></select>
    </label>` : ''}
    <div class="bizPair">
      <label>Ciudad (opcional)<input name="city" maxlength="80" autocomplete="address-level2"></label>
      <label>Código postal (opcional)<input name="postal" type="text" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" autocomplete="postal-code" placeholder="00000" title="Escribe 5 dígitos"></label>
    </div>
    ${pack?'<label>Comentarios (opcional)<textarea name="note" rows="2" maxlength="320" placeholder="Ej. Me gustaría recoger en el taller."></textarea></label>':''}
    ${account && options.account ? '<label class="bizId"><input type="checkbox" name="useAccount" checked>Incluir mi identificador para revisar mis compras</label>':''}
    <small>Revisa el mensaje antes de enviarlo desde tu WhatsApp. No se confirma un pedido ni se realiza un cobro.</small>
    <p data-error role="alert"></p>
    <button class="btn" type="submit">Preparar mensaje ${i('ArrowRight',17)}</button>
  </form>
  <div class="bizForm" data-summary hidden>
    <strong>Tu mensaje para el taller</strong>
    <p class="bizMessage"></p>
    <a class="btn" data-send target="_blank" rel="noopener noreferrer">${i('MessageCircle',18)} Continuar a WhatsApp</a>
    <button type="button" class="linebtn" data-edit>Editar datos</button>
  </div>`)
  const form=d.querySelector('form'), summary=d.querySelector('[data-summary]')
  const send=d.querySelector('[data-send]'), preview=d.querySelector('.bizMessage')
  form.onsubmit=e=>{
    e.preventDefault()
    const fields=Object.fromEntries(new FormData(form))
    const error=form.querySelector('[data-error]')
    error.textContent=''
    try {
      const {message,href}=businessRequest({...options,...fields,kind,account:fields.useAccount ? options.account : ''}, quoteOnly)
      preview.textContent=message
      send.href=href
      form.hidden=true
      summary.hidden=false
      d.scrollTop=0
      send.focus({preventScroll:true})
    } catch(err) {error.textContent=err.message}
  }
  d.querySelector('[data-edit]').onclick=()=>{
    summary.hidden=true
    form.hidden=false
    d.scrollTop=0
    form.querySelector('input,textarea,select')?.focus({preventScroll:true})
  }
  d.addEventListener('close',()=>{
    form.reset()
    preview.textContent=''
    send.removeAttribute('href')
  },{once:true})
}
