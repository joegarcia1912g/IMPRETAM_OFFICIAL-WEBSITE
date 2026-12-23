import { whatsapp as contactUrl } from '../shared/contact.js'
import { $, esc, i } from '../shared/common.js'
import { money } from './shop-ui.js'
import { api } from './session.js'

function summary(q) {
  return [
    q.name,
    q.qty + (q.qty === 1 ? ' pieza' : ' piezas'),
    q.size.join(' × ') + ' mm',
    q.mat,
    q.color,
    q.finish,
    q.nfc ? 'Con NFC' : '',
    'Estimado ' + money(q.estimate) + ' MXN',
  ]
    .filter(Boolean)
    .join(' · ')
}

function whatsapp(q) {
  const text = 'Hola, IMPRETAM. Quiero confirmar precio, entrega y disponibilidad. ' + summary(q)
  return `<a class="linebtn" href="${contactUrl()}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener noreferrer">${i('MessageCircle', 17)} Abrir WhatsApp</a>`
}

export function quoteHistory(rows = []) {
  return `<section class="soCard"><h2>Mis cotizaciones</h2>
    <p>${
      rows.length
        ? 'Son solicitudes preparadas. El taller confirma el precio al recibir tu mensaje y el archivo.'
        : 'Al preparar una cotización de impresión, aquí aparecerá su resumen privado.'
    }</p>
    ${rows
      .map(
        (q) => `<details><summary>${esc(q.name)} · ${money(q.estimate)}</summary>
      <small>Preparada el ${new Date(q.created).toLocaleString('es-MX')}</small>
      <p>${esc(summary(q))}</p><div class="acActions">${whatsapp(q)}
      <button type="button" data-action="remove-quote" class="textbutton" data-id="${esc(q.id)}">Eliminar</button></div>
      </details>`,
      )
      .join('')}</section>`
}

export function bindQuote(form, item) {
  const button = $('#prepareQuote', form)
  if (!button) return
  const out = $('#preparedQuote', form)
  let revision = 0
  form.addEventListener('input', () => {
    revision++
    button.hidden = false
    out.replaceChildren()
  })
  button.onclick = async () => {
    if (!form.reportValidity()) return
    const current = revision
    button.disabled = true
    try {
      const { name, qty, size, volume, mat, color, finish, nfc } = item
      const q = await api('account/quote', {
        name: name.slice(0, 100),
        qty,
        size,
        volume,
        mat,
        color,
        finish,
        nfc: !!nfc,
      })
      if (current !== revision) return
      button.hidden = true
      out.innerHTML = `<p>Guardada en Mis cotizaciones. Para enviarla, revisa el mensaje y adjunta tu modelo.</p>${whatsapp(q)}`
    } catch (error) {
      out.textContent = error.message
    } finally {
      button.disabled = false
    }
  }
}
