import { esc, i } from '../shared/common.js'
import { currentMembership } from '../catalog/catalog-pricing.js'
import { quoteOnly } from './pages.js'
import { money } from './shop-ui.js'

export function mountWholesale(body) {
  const member = currentMembership()
  const amount = value => money(Math.round(value * 100))
  const progress = (period, target, label) => `<article>
    <small>${label}</small>
    <strong>${amount(target)} MXN</strong>
    <span>Al menos 6 piezas participantes</span>
    ${period ? `<progress aria-label="${label}" value="${Math.min(period.net,target)}" max="${target}"></progress>
    <p>${amount(period.net)} acumulados · ${period.qty} piezas</p>` : ''}
  </article>`
  const request = 'Hola, IMPRETAM. Quiero solicitar la revisión de mis compras para mayoreo.' +
    (member ? ' Mi identificador es ' + member.account : '') + ' ¿Qué comprobantes necesito?'
  body.innerHTML = `<section class="soCard wholesale">
    <h2>${member?.approved ? 'Tienes acceso a precios de mayoreo' :
      member?.qualified ? 'Ya puedes solicitar tu revisión' : '¿Compras para tu negocio?'}</h2>
    <p>El taller revisa tus compras pagadas. Puedes cumplir cualquiera de estas dos metas.</p>
    <div class="wholesaleGoals">
      ${progress(member?.monthly, 3000, 'Últimos 30 días')}
      ${progress(member?.annual, 36000, 'Últimos 365 días')}
    </div>
    <p>Cuenta el importe neto de los productos físicos participantes. Se excluyen envíos, devoluciones y archivos digitales. La meta anual equivale a $3,000 al mes en promedio.</p>
    <p>IMPRETAM verifica los folios y autoriza el acceso por hasta 90 días, siempre que mantengas los requisitos. Cada producto tiene su propio mínimo de piezas por pedido.</p>
    ${member ? `<details><summary>Tu identificador de cliente</summary><code>${esc(member.account)}</code>
      <p>Está asociado a este navegador. Si cambias de equipo o caduca la sesión, solicita al taller que revise tu historial.</p></details>`
      : `<p>${quoteOnly ? 'En la tienda pública, solicita tu cotización de mayoreo por WhatsApp.' : 'No pudimos consultar tu historial. Intenta de nuevo o contacta al taller.'}</p>`}
    <div class="soActions">${member?.approved ? `<a class="btn" href="#tienda">Ver productos</a><span>Vigente hasta el ${new Date(member.expiresAt).toLocaleDateString('es-MX')}</span>` :
      `<a class="btn" href="https://wa.me/528334318725?text=${encodeURIComponent(request)}" target="_blank" rel="noopener noreferrer">${i('MessageCircle',18)} Solicitar revisión por WhatsApp</a>`}
    </div>
  </section>`
}
