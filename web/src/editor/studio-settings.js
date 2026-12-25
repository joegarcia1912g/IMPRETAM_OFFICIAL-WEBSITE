import { Box3, OrthographicCamera, Vector3 } from 'three'
import { $, i, esc, modal, store, read, download } from '../shared/common.js'
import { assess, profiles, generateBatch } from '../engines/studio.js'
import { fallback } from './viewer.js'
import './studio-settings.css'

// Reuse a single small CPU canvas. The thumbnail is made from the very mesh
// being exported, so it needs neither a second build nor a WebGL context.
function makeCamera(canvas) {
  const renderer = fallback(canvas)
  renderer.setSize(320, 200)
  const camera = new OrthographicCamera()
  camera.up.set(0, 0, 1)
  function thumbnail(model, { size: [width, depth, height] }) {
    const bounds = new Box3().setFromObject(model)
    const center = bounds.getCenter(new Vector3())
    const radius = Math.max(1, Math.hypot(width, depth, height))
    const flat = height < Math.max(width, depth) * 0.32
    camera.position
      .set(...(flat ? [0, -0.4, 1] : [0.43, -1, 0.72]))
      .normalize()
      .multiplyScalar(radius * 2)
      .add(center)
    camera.lookAt(center)
    camera.updateMatrixWorld()
    const span = bounds.applyMatrix4(camera.matrixWorldInverse).getSize(new Vector3())
    const half = Math.max(span.x / 1.6, span.y) * 0.56 || 1
    camera.left = -half * 1.6
    camera.right = half * 1.6
    camera.top = half
    camera.bottom = -half
    camera.far = 4 * radius
    camera.updateProjectionMatrix()
    renderer.render(model, camera)
    return canvas.toDataURL('image/png')
  }
  return {
    thumbnail,
    dispose() {
      renderer.dispose()
      canvas.width = canvas.height = 0
    },
  }
}

function showBatch(definition, fields, params, profile, onClose) {
  const dialog = modal(
    'Crear lote',
    `<div class="batchStudio">
    <div class="printSettings">
      <label>Parámetro que cambia<select id="variantKey">${fields.map((f) => `<option value="${esc(f.key)}">${esc(f.label)}</option>`).join('')}</select></label>
      <label>Un valor por línea<textarea rows="5" id="variantList" maxlength="1200" spellcheck="false" aria-describedby="batchRule"></textarea></label>
      <div class="batchMeta"><span id="batchRule"></span><span id="batchCount"></span></div>
      <label>Formato de cada archivo<select id="batchFormat"><option value="3mf">3MF · colores de referencia</option><option value="stl">STL · sin colores</option></select></label>
      <button id="previewBatch" class="linebtn" type="button">${i('Eye', 17)} Vista previa</button>
    </div>
    <div class="batchReview">
      <h3>Revisión del lote</h3>
      <p id="batchProgress" role="status"></p>
      <ol id="batchCards" aria-label="Variantes"></ol>
    </div>
    <div class="batchEnd">
      <p id="batchStatus" role="status"></p>
      <button id="buildBatch" class="btn" type="button" disabled>${i('Download', 17)} Descargar ZIP</button>
    </div>
  </div>`,
  )
  const panel = $('.batchStudio', dialog)
  const key = $('#variantKey', panel)
  const list = $('#variantList', panel)
  const format = $('#batchFormat', panel)
  const preview = $('#previewBatch', panel)
  const save = $('#buildBatch', panel)
  const cards = $('#batchCards', panel)
  const progress = $('#batchProgress', panel)
  const status = $('#batchStatus', panel)
  const field = () => fields.find((f) => f.key === key.value)
  const stamp = () => JSON.stringify([key.value, list.value, format.value])
  let task, archive, reviewed

  function cancel() {
    task?.abort()
    task = archive = reviewed = null
    save.disabled = true
    cards.replaceChildren()
    cards.removeAttribute('aria-busy')
  }
  function rows() {
    return [...list.value.matchAll(/[^\n]+/g)]
      .map((m) => ({ value: m[0].trim(), start: m.index, end: m.index + m[0].length }))
      .filter((row) => row.value)
  }
  function invalidate() {
    cancel()
    const count = rows().length
    $('#batchCount', panel).textContent = count + ' / 10'
    preview.disabled = !count || count > 10
    preview.innerHTML = i('Eye', 17) + ' Vista previa'
    progress.textContent =
      count > 10
        ? 'El límite es de 10 variantes.'
        : !count
          ? 'Escribe al menos un valor para empezar.'
          : 'Genera la vista previa para comprobar cada pieza antes de descargar.'
    cards.innerHTML = `<li class="batchBlank">${i('Layers', 34)}<span>Aquí verás tus variantes a escala individual y sus medidas en milímetros.</span></li>`
    status.textContent = 'Las piezas se calculan en tu dispositivo.'
    status.classList.remove('problem')
  }
  function chooseField() {
    const f = field()
    list.value = params[f.key] ?? f.value
    $('#batchRule', panel).textContent =
      f.type === 'range'
        ? `${f.min} a ${f.max} ${f.unit || ''}`
        : `Hasta ${f.maxLength || 60} caracteres por línea`
    invalidate()
  }
  key.onchange = chooseField
  list.oninput = invalidate
  format.onchange = invalidate
  chooseField()

  function card({ index, issue, image, check }, row) {
    const slot = cards.children[index]
    const warning = check?.warnings.join(' ')
    const size = check?.size.map((mm) => +mm.toFixed(2)).join(' × ')
    slot.className = issue ? 'batchIssue' : ''
    slot.innerHTML = `
      <button type="button" class="batchThumb" ${image ? 'aria-expanded="false"' : 'disabled'} aria-label="Ampliar variante ${index + 1}">
        ${image ? '<img alt="" src="' + image + '">' : i('TriangleAlert', 22)}
      </button>
      <div>
        <strong>${String(index + 1).padStart(2, '0')} · ${esc(row.value)}</strong>
        ${size ? `<small>${size} mm</small>` : ''}
        ${issue || warning ? `<p>${esc(issue || warning)}</p>` : ''}
        <button type="button" class="textbutton batchEdit">${issue ? 'Corregir' : 'Editar valor'}</button>
      </div>`
    $('.batchThumb', slot).onclick = (e) => {
      const open = slot.classList.toggle('expanded')
      e.currentTarget.setAttribute('aria-expanded', String(open))
      e.currentTarget.setAttribute(
        'aria-label',
        (open ? 'Reducir' : 'Ampliar') + ' variante ' + (index + 1),
      )
      slot.scrollIntoView({ block: 'nearest' })
    }
    $('.batchEdit', slot).onclick = () => {
      list.focus()
      list.setSelectionRange(row.start, row.end)
    }
  }

  preview.onclick = async () => {
    if (task) return invalidate()
    cancel()
    const lines = rows()
    const f = field()
    const variants = lines.map(({ value }) => ({
      [f.key]: f.type === 'range' ? Number(value.replace(',', '.')) : value,
    }))
    const active = (task = new AbortController())
    const signature = stamp()
    const current = () =>
      !active.signal.aborted && panel.isConnected && dialog.open && signature === stamp()
    let camera
    cards.innerHTML = lines
      .map(
        (line, index) =>
          `<li class="batchWaiting">${index + 1} · ${esc(line.value)}<small>En espera</small></li>`,
      )
      .join('')
    cards.setAttribute('aria-busy', 'true')
    preview.textContent = 'Cancelar vista previa'
    progress.textContent = 'Calculando las piezas…'
    status.textContent = 'No cierres esta ventana mientras se prepara el lote.'
    let count = 0,
      issues = 0
    try {
      // Let the browser paint the progress state before a synchronous generator runs.
      await new Promise((resolve) => setTimeout(resolve, 0))
      if (!current()) return
      camera = makeCamera(document.createElement('canvas'))
      const zip = await generateBatch(
        definition,
        params,
        variants,
        format.value,
        profile,
        active.signal,
        {
          thumbnail: camera.thumbnail,
          onVariant(result) {
            if (!current()) return
            if (result.issue) issues++
            card(result, lines[result.index])
            progress.textContent = `Revisadas ${++count} de ${lines.length}`
          },
        },
      )
      if (!current()) return
      archive = zip
      reviewed = signature
      save.disabled = false
      preview.disabled = true
      progress.textContent = 'Selecciona una imagen para ampliarla.'
      status.textContent = `${count} ${count === 1 ? 'archivo' : 'archivos'} ${format.value.toUpperCase()} en orden · ${(zip.size / 1048576).toLocaleString('es-MX', { maximumFractionDigits: 2 })} MiB`
    } catch (error) {
      if (!current()) return
      for (const waiting of panel.querySelectorAll('.batchWaiting small'))
        waiting.textContent = 'Sin revisar'
      status.classList.add('problem')
      status.textContent = issues
        ? 'Corrige los valores o reduce el lote y vuelve a generar la vista previa.'
        : error.message
      progress.textContent = issues
        ? `${issues} ${issues === 1 ? 'variante requiere' : 'variantes requieren'} revisión.`
        : 'No se pudo completar la vista previa.'
    } finally {
      camera?.dispose()
      if (task === active) {
        task = null
        cards.removeAttribute('aria-busy')
        preview.innerHTML =
          i(archive ? 'CircleCheck' : 'Eye', 17) +
          (archive ? ' Vista previa lista' : ' Vista previa')
      }
    }
  }
  save.onclick = () => {
    if (!archive || reviewed !== stamp()) return invalidate()
    download(archive, 'IMPRETAM-lote.zip')
    dialog.close()
  }
  function close() {
    cancel()
    dialog.removeEventListener('close', close)
    onClose()
    if (dialog.open && panel.isConnected) dialog.close()
    panel.remove()
  }
  dialog.addEventListener('close', close)
  return close
}

export function studioSettings(root, definition, getParams, onChange) {
  // A machine choice applies only to this design. Keep old nozzle preferences
  // without inheriting a previously implicit printer or colour restriction.
  const profile = { printer: 'free', nozzle: read('printProfile', {})?.nozzle === 0.2 ? 0.2 : 0.4 }
  const fields = definition.fields
    .filter((f) => ['text', 'range'].includes(f.type))
    .sort((a, b) => Number(b.type === 'text') - Number(a.type === 'text'))
  const allowBatch = fields.length && !definition.fields.some((f) => f.type === 'file')
  root.innerHTML = `<div class="profileLine">
    <button type="button" id="profileChoice">${i('SlidersHorizontal', 15)} Ajustes de impresión</button>
    ${allowBatch ? '<button class="textbutton" id="variants" type="button">' + i('Layers', 15) + ' Crear lote</button>' : ''}
    </div><div class="printSpec"></div><div class="printSignals" role="status"></div>`
  const choice = $('#profileChoice', root),
    batch = $('#variants', root),
    signals = $('.printSignals', root),
    spec = $('.printSpec', root)
  let latest, cancel
  function report(model) {
    latest = assess(model, getParams(), profile)
    spec.textContent = model.userData.printNote || ''
    const notes = [...latest.errors, ...latest.warnings]
    signals.textContent = notes.join(' ')
    signals.classList.toggle('problem', !!latest.errors.length)
    return latest.errors.length > 0
  }
  choice.onclick = () => {
    const dialog = modal(
      'Ajustes de impresión',
      `<div class="printSettings">
    <label>Perfil opcional<select id="machine">${Object.entries(profiles)
      .map(([value, name]) => `<option value="${value}">${name}</option>`)
      .join('')}</select></label>
    <label>Boquilla<select id="nozzle"><option value="0.4">0.4 mm · estándar</option><option value="0.2">0.2 mm · detalle fino</option></select></label>
    <p id="profileHelp"></p>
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
    <button class="btn" id="applyProfile">Aplicar ajustes</button></div>`,
    )
    const machine = $('#machine', dialog),
      nozzle = $('#nozzle', dialog)
    machine.value = profile.printer
    nozzle.value = profile.nozzle
    machine.onchange = () => {
      $('#profileHelp', dialog).textContent =
        (machine.value === 'free'
          ? 'Sin restricciones de tamaño ni de colores por impresora. Comprueba las medidas en tu laminador.'
          : 'Volumen de impresión de 256 × 256 × 256 mm. ' +
            (machine.value === 'ams' ? 'Hasta cuatro colores.' : 'Un solo filamento.')) +
        ' El perfil se aplica al diseño abierto. Se recuerda la boquilla.'
    }
    machine.onchange()
    $('#applyProfile', dialog).onclick = () => {
      profile.printer = machine.value
      profile.nozzle = Number(nozzle.value)
      store('printProfile', { nozzle: profile.nozzle })
      dialog.close()
      onChange()
    }
  }
  if (batch)
    batch.onclick = () => {
      cancel?.()
      const activeFields = fields.filter((f) => !$('[data-field="' + f.key + '"]')?.hidden)
      cancel = showBatch(definition, activeFields, { ...getParams() }, { ...profile }, () => {
        cancel = null
      })
    }
  return {
    report,
    exportDetails() {
      if (!latest) return ''
      const colors = latest.colors.length
      const formats = colors > 1
        ? `${colors} colores de referencia. El laminador puede usar otros tonos al abrir el 3MF. El STL no incluye color.`
        : ''
      return [spec.textContent, formats, ...latest.warnings]
        .filter(Boolean).map(note => '<p class="small">' + esc(note) + '</p>').join('')
    },
    lock(value) {
      // Preserve the space while typing so nearby controls stay put.
      signals.style.visibility = spec.style.visibility = value ? 'hidden' : ''
      if (value) latest = null
      if (value) cancel?.()
      if (batch) batch.disabled = value
    },
    close() {
      cancel?.()
    },
  }
}
