import { whatsapp } from '../shared/contact.js'
import { $, i, esc, toast, modal, download } from '../shared/common.js'
import { analyzeSTL } from '../shared/print-rate.js'
import { cost, starter } from '../shared/tariff.js'
import { quoteOnly } from './pages.js'
import { extrusionTime } from './estimate.js'
import { stl, mf } from '../export/export.js'
import { api, getSession, items, save, session } from './session.js'
import { bindQuote } from './account-quotes.js'
import { money, metric, mini, thumbnail, demo, buying, notice, go } from './shop-ui.js'

async function upload(blob, meta) {
  const qs = new URLSearchParams({
    name: meta.name.slice(0, 88),
    kind: meta.kind,
    nfc: meta.nfc ? '1' : '0',
    finish: (meta.finish || '').slice(0, 210),
  })
  return api('files', blob, false, qs)
}
export async function orderPrint(model, meta) {
  try {
    const blob = stl(model)
    const data = analyzeSTL(await blob.arrayBuffer())
    const palette = new Set()
    model.traverse((m) => {
      if (m.isMesh && m.material?.color && palette.size < 8)
        palette.add('#' + m.material.color.getHexString())
    })
    selectPrint(
      {
        ...data,
        ...meta,
        preview: thumbnail(),
        finish: [meta.finish, ...palette].filter(Boolean).join(' · ').slice(0, 210),
      },
      blob,
      palette.size > 1 ? () => mf(model, 'bambu') : null,
    )
  } catch (e) {
    modal(
      'Revisa tu modelo',
      `<p>${esc(e.message)}</p><a class="btn" href="#archivos">Abrir archivos</a>`,
    )
  }
}
export async function selectPrint(meta, blob, makeColorFile) {
  const original = meta.finish?.startsWith('Color del archivo original')
  const colorButton = makeColorFile
    ? '<button class="linebtn" id="savePrintColors" type="button">Descargar 3MF a color</button>'
    : ''
  const baseName = meta.name.replace(/\.(3mf|stl|obj|svg|png|jpe?g)$/i, '').replace(/[^\p{L}\d_-]/gu, '_')
  function attachColors(container) {
    if (!makeColorFile) return
    $('#savePrintColors', container).onclick = () => {
      try {
        download(makeColorFile(), baseName + '.3mf')
      } catch (e) {
        toast(e.message || 'Revisa el modelo antes de descargar.')
      }
    }
  }
  const d = modal(quoteOnly ? 'Cotizar impresión' : 'Pedir impresión', `<p id="calculatingPrint">Calculando tu impresión…</p>`)
  const loading = $('#calculatingPrint', d)
  let r
  try {
    r = quoteOnly ? starter : (await getSession(true)).rates
  } catch (e) {
    if (!loading.isConnected || !d.open) return
    loading.textContent = 'No se pudo conectar con el taller. ' + e.message
    loading.insertAdjacentHTML('afterend', '<button class="btn" id="retryPrint">Reintentar</button>')
    $('#retryPrint', d).onclick = () => selectPrint(meta, blob, makeColorFile)
    return
  }
  if (!d.open || !loading.isConnected) return
  const fixed = original || makeColorFile || meta.kind !== 'stl'
  const f = { ...meta, mat: meta.mat === 'PETG' ? 'PETG' : 'PLA',
    color: fixed ? 'Como el diseño' : 'Negro', qty: 1 }
  const form = document.createElement('form')
  form.className = 'soPrint'
  form.innerHTML = `<div class="soHead">${mini(f)}<div><b>${esc(f.name)}</b><small>${metric(f)}</small>${f.nfc ? '<small>Con tag NFC</small>' : ''}</div></div>
 ${buying(f, r)}
 <details class="soFine"><summary id="duration"></summary>Tiempo de extrusión para piezas macizas a 9 mm³/s. Puede variar con el relleno, los soportes y los cambios de color. El taller confirma la fecha de entrega.</details>
 ${quoteOnly ? `<p class="soFine">Precio de ejemplo. El taller confirma el total por WhatsApp. El carrito guarda la referencia en este dispositivo, sin subir el archivo.</p>
 <p>${original ? 'Adjunta el original en WhatsApp para conservar los colores. Para OBJ, incluye el MTL y las texturas en un ZIP.' : makeColorFile ? 'Descarga el 3MF y adjúntalo en WhatsApp para conservar los colores.' : 'Descarga el STL y adjúntalo en WhatsApp al solicitar tu cotización.'}</p>
 ${colorButton}<button type="button" class="linebtn" id="saveForPrint">Descargar STL</button>` :
 `<details class="colorReview" ${original || makeColorFile ? 'open' : ''}>
   <summary>${original ? 'Comparte el archivo original' : makeColorFile ? 'Envía el 3MF para conservar los colores' : 'Cómo enviar un modelo multicolor'}</summary>
   <p>${makeColorFile ? 'Descarga el 3MF y adjúntalo por WhatsApp.' : 'Adjunta el original por WhatsApp. Para OBJ, incluye el MTL y las texturas en un ZIP.'} El STL del pedido solo guarda la forma.</p>
   ${colorButton}
   ${session?.customer ? '' : `<a class="linebtn" href="${whatsapp()}?text=${encodeURIComponent('Hola, IMPRETAM. Quiero cotizar una impresión con los colores de mi diseño.')}" target="_blank" rel="noopener noreferrer">${i('MessageCircle',17)} WhatsApp</a>`}
 </details>
 ${session?.customer ? `<div class="soFine"><button type="button" class="linebtn" id="prepareQuote">${i('MessageCircle',17)} Preparar cotización</button>
   <div role="status" id="preparedQuote"></div>
   Guardamos el resumen en Mi cuenta sin subir tu modelo, enviar mensajes ni crear un pedido.</div>` : ''}
 ${r.active ? '' : demo()}<p class="soFine">${blob ? 'El STL se guarda en tu cuenta. ' : ''}El taller lo recibe al confirmar tu pedido.</p>`}
 <div class="soError" role="alert"></div><div class="end">${blob && !quoteOnly ? `<button type="button" id="soSave" class="linebtn">${i('CloudUpload', 17)} Solo guardar STL</button>` : ''}<button class="btn">${i('ShoppingCart', 17)} Agregar al carrito</button></div>`
  loading.replaceWith(form)
  if (quoteOnly) $('#saveForPrint', d).onclick = () => download(blob, baseName + '.stl')
  attachColors(form)
  bindQuote(form,f)
  const el = (k) => form.elements.namedItem(k)
  function update() {
    if (el('mat')) f.mat = el('mat').value
    if (el('color')) f.color = el('color').value
    f.qty = Number(el('qty').value)
    const valid = form.checkValidity()
    $('#sub', d).textContent = valid ? money(cost(f, r)) : '—'
    $('#duration', d).textContent = 'Extrusión estimada · ' + (valid ? extrusionTime(f.volume, f.qty) : '—')
    $('#formula', d).textContent =
      money((f.mat === 'PLA' ? r.pla : r.petg) * 100) +
      '/cm³ · Mínimo ' +
      money(r.minimum * 100) +
      ' por pieza' +
      (f.nfc ? ' · NFC +' + money(r.nfc * 100) : '')
  }
  form.oninput = update
  update()
  let done = meta.id
  async function confirm(add) {
    if (form.inert) return
    form.inert = true
    $('.soError', d).textContent = !quoteOnly && blob && !done ? 'Guardando tu archivo…' : ''
    try {
      if (add && items().length >= 12) throw Error('Puedes pedir hasta 12 modelos distintos a la vez.')
      if (!quoteOnly && !done) done = (await upload(blob, f)).id
      if (add) save([...items(), { ...f, id: done }])
      d.close()
      if (!add) {
        go('archivos')
        toast('STL guardado en Mis archivos')
      } else {
        go('carrito')
        toast('Agregado al carrito')
      }
    } catch (e) {
      notice(d, e)
    } finally {
      form.inert = false
    }
  }
  if (blob && !quoteOnly) $('#soSave', d).onclick = () => confirm(false)
  form.onsubmit = (e) => {
    e.preventDefault()
    confirm(true)
  }
}
