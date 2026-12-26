import { esc, i } from '../shared/common.js'
import { quoteOnly } from './pages.js'
import { currentMembership } from '../catalog/catalog-pricing.js'
import { money } from './shop-ui.js'
import { contactBusiness } from './business-dialog.js'
import { mountReseller, productStack } from './reseller.js'
import './business.css'

function eligibility(member, approved) {
  const rules=member?.rules || {pieces:6,monthly:3000,annual:36000,days:90}
  const amount=value=>money(Math.round(value*100))
  const progress=(period,target,label)=>`<article>
    <small>${label}</small><strong>${amount(target)} MXN</strong>
    <span>Al menos ${rules.pieces} piezas participantes</span>
    ${period ? `<progress aria-label="${label}" value="${Math.min(period.net,target)}" max="${target}"></progress>
      <p>${amount(period.net)} acumulados · ${period.qty} piezas</p>` : ''}
  </article>`
  return `<div class="bizQuestions">
    <details ${member?.qualified || approved ? 'open':''}><summary>${member ? 'Mi avance y requisitos de mayoreo' : '¿Cómo obtengo precios de mayoreo?'}</summary>
      <p>Solicita la revisión de tus compras pagadas al cumplir una de estas metas.</p>
      <div class="wholesaleGoals">
        ${progress(member?.monthly,rules.monthly,'Últimos 30 días')}
        ${progress(member?.annual,rules.annual,'Últimos 365 días')}
      </div>
      <p>Contamos el importe neto de productos físicos participantes. Excluimos envíos, devoluciones y archivos digitales. La meta anual equivale a ${amount(rules.annual/12)} MXN al mes en promedio.</p>
      <p>El taller verifica los folios y autoriza el acceso por hasta ${rules.days} días mientras mantengas los requisitos. Cada producto tiene su propio mínimo por pedido.</p>
      ${member?.level ? '<p>Nivel actual · <strong>'+esc(member.level)+'</strong></p>' : ''}
      ${member ? `<p>Identificador de cliente</p><code>${esc(member.account)}</code><p>Si cambias de navegador o caduca tu sesión, pide al taller que revise tu historial.</p>` : ''}
    </details>
    <details><summary>¿Puedo pedir una cotización en mi primera compra?</summary>
      <p>Sí. Indica productos, cantidades y código postal. El taller confirma precios, disponibilidad, entrega y envío por WhatsApp. Puedes pedir una cotización sin cuenta mayorista.</p>
    </details>
    <details><summary>¿Comprar un paquete me convierte en mayorista?</summary>
      <p>Los paquetes te permiten empezar a revender productos físicos. El acceso a precios de mayoreo requiere una revisión por separado.</p>
    </details>
  </div>`
}

export function mountWholesale(body, key) {
  const reseller=key==='reventa'
  body.innerHTML=`<div class="biz">
    <nav class="bizNav" aria-label="Compras para negocios">
      <a href="#tienda">${i('ArrowLeft',16)} Tienda</a>
      <div><a href="#mayoreo" ${!reseller?'aria-current="page"':''}>${i('Boxes',17)} Mayoreo</a>
      <a href="#mayoreo/reventa" ${reseller?'aria-current="page"':''}>${i('Store',17)} Paquetes de reventa</a></div>
    </nav>
    <div data-business></div></div>`
  const host=body.querySelector('[data-business]')
  if(reseller) return mountReseller(host)
  const member=currentMembership()
  const approved=member?.approved && member.expiresAt>Date.now()
  host.innerHTML=`<section class="bizHero">
    <div>
      <div class="bizKicker">IMPRETAM / MAYOREO</div>
      <h1>Compra por volumen para tu negocio.</h1>
      <p>Filamentos, refacciones y piezas impresas para talleres, granjas de impresión y distribuidores.</p>
      <a class="textbutton" href="#mayoreo/reventa">Quiero empezar a revender ${i('ArrowRight',18)}</a>
    </div>
    ${productStack('filamento',true)}
  </section>
  <div class="bizOptions">
    <section class="bizCard"><div class="bizIcon">${i('Package',25)}</div>
      <h2>Quiero cotizar un pedido</h2>
      <p>Desde tu primera compra. Dinos qué necesitas, cuántas piezas buscas y tu código postal.</p>
      <button class="btn" data-quote>${i('MessageCircle',18)} Cotizar por WhatsApp</button>
    </section>
    <section class="bizCard"><div class="bizIcon">${i('Store',25)}</div>
      <h2>${quoteOnly ? 'Consulta las condiciones de mayoreo' : approved ? 'Tu cuenta de mayoreo está activa' : member?.qualified ? 'Ya puedes solicitar tu revisión' : 'Compro seguido o revendo'}</h2>
      ${approved ? `<p>Acceso vigente hasta el ${new Date(member.expiresAt).toLocaleDateString('es-MX')}. Revisa el mínimo de cada producto en la tienda.</p>
        <a class="linebtn" href="#tienda">Ver productos ${i('ArrowRight',17)}</a>`
        : `<p>Cuéntanos qué productos compras y con qué frecuencia. Revisaremos qué precios aplican a tu negocio.</p>
        <button class="linebtn" data-account>${quoteOnly ? 'Consultar condiciones' : member?.qualified ? 'Solicitar revisión':'Solicitar cuenta mayorista'} ${i('ArrowRight',17)}</button>`}
    </section>
  </div>
  ${quoteOnly ? '' : eligibility(member,approved)}`
  host.querySelector('[data-quote]').onclick=()=>contactBusiness('quote')
  const account=host.querySelector('[data-account]')
  if (account) account.onclick=()=>contactBusiness('account',{account:member?.account})
}
