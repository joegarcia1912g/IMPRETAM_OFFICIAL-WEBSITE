import { $, i, toast } from '../shared/common.js'
import { session, saveRates } from './session.js'
import { payment, demo, notice } from './shop-ui.js'

export function adminForm(body, view) {
  const r = session.rates
  body.innerHTML = `<form id="soPrices" class="soCard soForm"><h2>Tarifas de impresión · MXN</h2>
 <p>El precio se calcula con el volumen del STL por pieza. Se aplica el mínimo, después el extra de NFC y al final un envío por pedido.</p>
 <div class="soRates">${Object.entries({
   pla: 'PLA / cm³',
   petg: 'PETG / cm³',
   minimum: 'Mínimo por pieza',
   nfc: 'Extra por NFC',
   ship: 'Envío nacional',
 })
   .map(
     ([k, t]) =>
       `<label>${t}<input type="number" name="${k}" min="0" step=".01" max="100000" value="${r[k]}" required></label>`,
   )
   .join('')}</div>
 <p>${['stripe', 'mp'].map((k) => payment(k) + (session.providers[k] ? ' · configurado' : ' · sin conectar')).join(' &nbsp; / &nbsp; ')}</p>
 <label class="soOption"><input type="checkbox" name="active" ${r.active ? 'checked' : ''} ${!session.providers.stripe && !session.providers.mp ? 'disabled' : ''}>Activar pagos con estas tarifas</label>
 ${r.active ? '' : demo()}<div class="soError" role="alert"></div><button class="btn">${i('Save', 16)}Guardar tarifas</button></form><div class="soTop"><h2>Pedidos del taller</h2></div>`
  const form = $('#soPrices')
  form.onsubmit = async (e) => {
    e.preventDefault()
    const values = Object.fromEntries(Array.from(new FormData(form), ([k, v]) => [k, Number(v)]))
    values.active = form.elements.active.checked
    try {
      await saveRates(values)
      view()
      toast('Tarifas actualizadas')
    } catch (e) {
      notice(form, e)
    }
  }
}
