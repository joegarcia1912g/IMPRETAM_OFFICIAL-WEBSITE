import { whatsapp } from '../shared/contact.js'
import { api } from './session.js'
import { quoteOnly } from './pages.js'
import { i } from '../shared/common.js'
import './newsletter.css'

export function newsletter() {
  return `<section class="wrap bulletin" aria-labelledby="bulletinTitle">
    <div><h2 id="bulletinTitle">Novedades de IMPRETAM</h2>
      <p>Recibe nuevos diseños, lanzamientos y promociones por correo.</p>
      <small>Puedes pedir la baja al <a target="_blank" rel="noopener noreferrer" href="${whatsapp()}?text=Quiero%20darme%20de%20baja%20del%20bolet%C3%ADn">WhatsApp del taller</a>.</small>
    </div>
    <form id="newsletter">
      <div><input name="email" aria-label="Correo electrónico" type="email" autocomplete="email" required maxlength="254" placeholder="tu@correo.com">
        <button type="submit" class="btn">${quoteOnly ? 'Solicitar por WhatsApp' : 'Suscribirme'} ${i('ArrowRight',16)}</button>
      </div>
      <label><input name="consent" type="checkbox" required> Acepto recibir correos de IMPRETAM.</label>
      <small role="status">${quoteOnly ? 'Envía el mensaje en WhatsApp para solicitar el alta.' : ''}</small>
    </form>
  </section>`
}

export function bindNewsletter() {
  const form = document.getElementById('newsletter')
  const button = form.querySelector('button')
  const status = form.querySelector('[role=status]')
  form.onsubmit = async e => {
    e.preventDefault()
    if (button.disabled || !form.reportValidity()) return
    const email = form.elements.email.value.trim()
    if (quoteOnly) {
      const text = 'Hola, deseo suscribirme al boletín de IMPRETAM. Acepto recibir novedades y promociones en ' + email
      window.open(whatsapp() + '?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer')
      return
    }
    button.disabled = true
    try {
      await api('newsletter', { email, consent: form.elements.consent.checked })
      form.reset()
      status.textContent = '¡Listo! Tu correo quedó registrado en el boletín.'
    } catch (e) {
      status.textContent = e.message || 'No pudimos registrar tu correo. Inténtalo de nuevo.'
    } finally { button.disabled = false }
  }
}
