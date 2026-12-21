import { $, i, esc, modal, store, read, download } from '../shared/common.js'
import { assess, profiles, generateBatch } from '../engines/studio.js'
import './studio-settings.css'

export function studioSettings(root, definition, getParams, onChange) {
  const saved = read('printProfile', {})
  const initial = definition.fields.some((f) => f.type === 'custom') ? 'free' : 'ams'
  const profile = {
    printer: Object.hasOwn(profiles, saved.printer) ? saved.printer : initial,
    nozzle: saved.nozzle === 0.2 ? 0.2 : 0.4,
  }
  const fields = definition.fields
    .filter((f) => ['text', 'range'].includes(f.type))
    .sort((a, b) => Number(b.type === 'text') - Number(a.type === 'text'))
  const allowBatch = fields.length && !definition.fields.some((f) => f.type === 'file')
  root.innerHTML = `<div class="profileLine">
    <button type="button" id="profileChoice">${i('Printer', 16)}<span></span>${i('ChevronRight', 14)}</button>
    ${allowBatch ? '<button class="textbutton" id="variants" type="button">Crear lote</button>' : ''}
    </div><div class="printSignals" role="status"></div>`
  const choice = $('#profileChoice', root),
    batch = $('#variants', root),
    signals = $('.printSignals', root)
  function label() {
    $('span', choice).textContent =
      { ams: 'A1 + AMS Lite', a1: 'Bambu Lab A1', free: 'Libre' }[profile.printer] +
      ' · ' +
      profile.nozzle +
      ' mm'
  }
  label()
  let latest, cancel
  function report(model) {
    latest = assess(model, getParams(), profile)
    const notes = [...latest.errors, ...latest.warnings]
    signals.textContent = notes.join(' ')
    signals.classList.toggle('problem', !!latest.errors.length)
    return latest.errors.length > 0
  }
  choice.onclick = () => {
    const dialog = modal(
      'Perfil de impresión',
      `<div class="printSettings">
    <label>Impresora<select id="machine">${Object.entries(profiles)
      .map(([value, name]) => `<option value="${value}">${name}</option>`)
      .join('')}</select></label>
    <label>Boquilla<select id="nozzle"><option value="0.4">0.4 mm · estándar</option><option value="0.2">0.2 mm · detalle fino</option></select></label>
    <p>La A1 admite hasta 256 × 256 × 256 mm. Con AMS Lite, usa hasta cuatro colores. Esta revisión es orientativa. Confirma las paredes y tolerancias en el laminador.</p>
    ${
      latest
        ? `<div class="profileInks">${latest.colors
            .slice(0, 12)
            .map((c) => `<span style="background:#${c}" title="#${c}"></span>`)
            .join(
              '',
            )} ${latest.colors.length} ${latest.colors.length === 1 ? 'color' : 'colores'}</div>`
        : ''
    }
    <button class="btn" id="applyProfile">Aplicar perfil</button></div>`,
    )
    const machine = $('#machine', dialog),
      nozzle = $('#nozzle', dialog)
    machine.value = profile.printer
    nozzle.value = profile.nozzle
    $('#applyProfile', dialog).onclick = () => {
      profile.printer = machine.value
      profile.nozzle = Number(nozzle.value)
      store('printProfile', profile)
      label()
      dialog.close()
      onChange()
    }
  }
  if (batch)
    batch.onclick = () => {
      const dialog = modal(
        'Generar por lotes',
        `<div class="printSettings">
    <label>Parámetro que cambia<select id="variantKey">${fields.map((f) => `<option value="${f.key}">${esc(f.label)}</option>`).join('')}</select></label>
    <label>Un valor por línea · máximo 10<textarea rows="5" id="variantList" maxlength="1200"></textarea></label>
    <label>Archivo por variante<select id="batchFormat"><option value="3mf">3MF · Bambu Studio</option><option value="stl">STL · sin colores</option></select></label>
    <p>El resto del diseño se conserva. Se descarga un ZIP con los archivos numerados en orden.</p>
    <div class="printSignals problem" role="alert"></div>
    <button id="buildBatch" class="btn">Descargar lote</button></div>`,
      )
      const key = $('#variantKey', dialog),
        list = $('#variantList', dialog),
        btn = $('#buildBatch', dialog)
      const params = { ...getParams() }
      key.onchange = () => {
        list.value = params[key.value] ?? ''
      }
      key.onchange()
      const active = (cancel = new AbortController())
      dialog.addEventListener('close', () => active.abort(), { once: true })
      btn.onclick = async () => {
        const f = fields.find((field) => field.key === key.value)
        const variants = list.value
          .split(/\r?\n/)
          .map((v) => v.trim())
          .filter(Boolean)
          .map((v) => ({ [f.key]: f.type === 'range' ? Number(v.replace(',', '.')) : v }))
        const message = $('.printSignals', dialog)
        message.textContent = ''
        btn.disabled = true
        btn.textContent = 'Generando…'
        try {
          const data = await generateBatch(
            definition,
            params,
            variants,
            $('#batchFormat', dialog).value,
            profile,
            active.signal,
          )
          if (!active.signal.aborted) {
            download(data, 'ImpreTam-lote.zip')
            dialog.close()
          }
        } catch (e) {
          message.textContent = e.message
        } finally {
          btn.disabled = false
          btn.textContent = 'Descargar lote'
        }
      }
    }
  return {
    report,
    lock(value) {
      if (batch) batch.disabled = value
    },
    close() {
      cancel?.abort()
    },
  }
}
