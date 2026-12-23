const states = {
  pending: 'Por confirmar',
  paid: 'Pago confirmado',
  ready: 'Listo para entregar',
  sent: 'En camino',
  done: 'Entregado',
  cancelled: 'Cancelado',
  refunded: 'Devuelto',
}
const verbs = {
  paid: 'Registrar pago recibido',
  ready: 'Listo para entregar',
  sent: 'Registrar envío',
  done: 'Confirmar entrega',
  cancelled: 'Cancelar pedido',
  refunded: 'Registrar devolución',
}
const modes = { recoger: 'En taller', envio: 'A domicilio', digital: 'Descarga digital' }
const sources = { web: 'Tienda', manual: 'Mostrador', whatsapp: 'WhatsApp' }
const folio = (id) => 'IMP-' + id.slice(0, 8).toUpperCase()
const date = (time) =>
  new Date(time).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })
const today = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Mexico_City' }).format(Date.now())
const status = (state) => `<span class="badge saleState ${state}">${states[state]}</span>`
const option = (value, label, selected) =>
  `<option value="${value}" ${value === selected ? 'selected' : ''}>${label}</option>`
const problem = '<p class="saleProblem" role="alert"></p>'
const showError = (node, error) => {
  node.querySelector('.saleProblem').textContent = error.message
}
const num = (n) => Number(n || 0)
const cents = (n) => Math.round(num(n) * 100)
const data = (form) => Object.fromEntries(new FormData(form))

function orderLines(ctx, order) {
  const { money, esc } = ctx
  return `<div class="saleLines">${order.items
    .map(
      (item) => `<div><span>
    <strong>${item.qty} × ${esc(item.name)}</strong>
    <small>${esc(item.sku)} · ${money(item.unitCents / 100)} c/u</small></span>
    <b>${money(item.netCents / 100)}</b></div>`,
    )
    .join('')}
    <div>Subtotal <b>${money(order.subtotal / 100)}</b></div>
    ${order.ship ? `<div>Envío <b>${money(order.ship / 100)}</b></div>` : ''}
    ${order.coupon ? `<div>Cupón ${esc(order.coupon)} <b>−${money(order.discount / 100)}</b></div>` : ''}
    <div><strong>Total MXN</strong><strong>${money(order.total / 100)}</strong></div>
  </div>`
}

function receiptArea(ctx, order) {
  const { esc, icon } = ctx
  const file = order.receipt
  return `<section class="saleReceipt">
    <h3>Comprobante de pago</h3>
    ${file ? `<small>${file.extension.toUpperCase()} · ${Math.ceil(file.size / 1000)} KB · ${date(file.uploaded)} · ${esc(file.actor)}</small>` : ''}
    <div class="toolbar">
      <input hidden type="file" accept=".pdf,.jpeg,.jpg,.png" aria-label="Comprobante de pago">
      <button type="button" class="btn" data-upload>${icon('upload')} ${file ? 'Reemplazar' : 'Adjuntar'}</button>
      ${file ? `<button class="btn" type="button" data-receipt>${icon('download')} Descargar comprobante</button>` : ''}
    </div>
    <small>PDF, PNG o JPEG de hasta 5 MB. Solo dirección y ventas pueden verlo. Adjuntarlo no confirma el pago.</small>
    ${problem}
  </section>`
}

function receiptActions(ctx, d, order) {
  const area = d.querySelector('.saleReceipt')
  const picker = area.querySelector('input')
  const download = area.querySelector('[data-receipt]')
  const { api, confirm, toast } = ctx
  area.querySelector('[data-upload]').onclick = () => picker.click()
  picker.onchange = async () => {
    const file = picker.files[0]
    picker.value = ''
    if (!file) return
    area.inert = true
    area.querySelector('.saleProblem').textContent = ''
    try {
      if (!file.size || file.size > 5_000_000)
        throw Error('Selecciona un comprobante de hasta 5 MB.')
      if (!/\.(?:pdf|jpe?g|png)$/i.test(file.name)) throw Error('Elige un PDF, PNG o JPEG.')
      if (order.receipt && !(await confirm('¿Sustituir el comprobante anterior de esta venta?')))
        return
      await api('sales/receipt', file, {
        id: order.id,
        name: file.name,
        version: order.receipt?.version || 0,
      })
      if (!area.isConnected || !d.open) return
      const updated = await api('sales/detail', { id: order.id })
      if (!area.isConnected || !d.open) return
      area.outerHTML = receiptArea(ctx, updated)
      receiptActions(ctx, d, updated)
      toast('Comprobante guardado. El estado del pago no cambió.')
    } catch (error) {
      showError(area, error)
    } finally {
      area.inert = false
    }
  }
  if (download)
    download.onclick = async () => {
      download.disabled = true
      try {
        const file = await api('sales/fileAdmin', { id: order.id })
        const link = d.ownerDocument.createElement('a')
        link.href = URL.createObjectURL(file)
        const ext = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' }[file.type]
        link.download = 'Comprobante-' + folio(order.id) + '.' + (ext || order.receipt.extension)
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      } catch (error) {
        showError(area, error)
      } finally {
        download.disabled = false
      }
    }
}

async function showOrder(ctx, id, refresh) {
  const { api, dialog, esc, toast, confirm } = ctx
  const o = await api('sales/detail', { id })
  const { name, phone, cp, address, note } = o.details
  const d = dialog(
    folio(id),
    `<div class="saleDetail">
    <button class="btn salePrintButton" type="button">${ctx.icon('printer')} Imprimir orden de venta</button>
    <section class="salePrintable">
    <h2>IMPRETAM · Orden de venta ${folio(id)}</h2>
    <div class="toolbar">${status(o.state)}<small>${sources[o.origin]} · ${date(o.created)}</small></div>
    <h3>${esc(name)} · ${esc(phone)}</h3>
    <p>${modes[o.mode]} ${address ? ' · ' + esc(address) + ' · CP ' + esc(cp) : ''}</p>
    ${o.tracking ? `<p>${esc(o.carrier)} · Guía ${esc(o.tracking)}</p>` : ''}
    ${note ? `<p>Indicaciones del cliente · ${esc(note)}</p>` : ''}
    ${orderLines(ctx, o)}
    <small class="salePrintFoot">Orden de venta · ${states[o.state]}. Este resumen no es una factura.</small>
    </section>
    ${o.account ? `<small>Cuenta · ${esc(o.account)}</small>` : ''}
    ${receiptArea(ctx, o)}
    <form class="saleForm">
      <label class="field">Acción<select name="state"><option value="">Agregar solo una nota</option>
        ${o.choices.map((s) => option(s, verbs[s])).join('')}</select></label>
      <div class="salePair" data-guide hidden>
        <label class="field">Paquetería<input name="carrier" maxlength="70"></label>
        <label class="field">Número de guía<input name="tracking" maxlength="90"></label>
      </div>
      <label class="field">Nota interna o motivo<textarea name="note" maxlength="300" rows="2"></textarea></label>
      ${problem}<button class="btn primary">Guardar cambio</button>
    </form>
    <h3>Historial</h3>
    <ol class="saleEvents">${o.events
      .slice()
      .reverse()
      .map(
        (e) => `<li><strong>${states[e.state]}</strong>
      <small>${date(e.created)} · ${esc(e.actor)}</small>${e.note ? '<p>' + esc(e.note) + '</p>' : ''}</li>`,
      )
      .join('')}</ol>
  </div>`,
  )
  d.querySelector('.salePrintButton').onclick = () => d.ownerDocument.defaultView.print()
  receiptActions(ctx, d, o)
  const form = d.querySelector('.saleForm')
  const f = form.elements
  f.state.onchange = () => {
    form.querySelector('[data-guide]').hidden = f.state.value !== 'sent'
    f.carrier.required = f.tracking.required = f.state.value === 'sent'
    f.note.required = ['', 'refunded', 'cancelled'].includes(f.state.value)
  }
  f.state.onchange()
  form.onsubmit = async (event) => {
    event.preventDefault()
    if (form.inert) return
    const fields = data(form)
    const prompts = {
      paid: '¿Ya verificaste el pago completo fuera de IMPRETAM? Esta acción registra la venta y habilita sus archivos.',
      cancelled: '¿Cancelar el pedido y devolver las piezas al inventario?',
      refunded:
        '¿Ya recibiste todas las piezas y resolviste el reembolso fuera de IMPRETAM? Se restablecerá el inventario y se cerrarán las descargas.',
    }
    form.inert = true
    try {
      if (prompts[fields.state] && !(await confirm(prompts[fields.state]))) return
      await api('sales/change', { id, version: o.version, ...fields })
      d.close()
      toast('Pedido actualizado')
      await refresh()
      await showOrder(ctx, id, refresh)
    } catch (error) {
      if (d.open) showError(form, error)
      else toast(error.message)
    } finally {
      form.inert = false
    }
  }
}

async function manual(ctx, refresh, initial = {}) {
  const { api, dialog, esc, toast, icon } = ctx
  const products = await api('sales/options', {})
  const ticket = crypto.randomUUID()
  const d = dialog(
    'Registrar pedido',
    `<form class="saleForm" autocomplete="off">
    <label class="field">Canal<select name="origin"><option value="manual">Mostrador</option><option value="whatsapp">WhatsApp</option></select></label>
    <details class="saleLookup"><summary>Vincular una cuenta para historial y mayoreo</summary>
      <div class="saleInline"><input aria-label="Buscar cliente" type="search" placeholder="Nombre, correo o celular"><button class="btn" type="button" data-find>Buscar</button></div>
      <div data-customers></div>
    </details>
    <label class="field">ID de cuenta (opcional)<input name="account" maxlength="255" value="${esc(initial.account || '')}"></label>
    <div class="salePair">
      <label class="field">Nombre<input name="name" required maxlength="70"></label>
      <label class="field">Celular<input name="phone" type="tel" required maxlength="22"></label>
    </div>
    <datalist id="saleSkus">${products.map((p) => `<option value="${esc(p.sku)}">${esc(p.name)}</option>`).join('')}</datalist>
    <div data-items></div>
    <button type="button" class="btn" data-add>${icon('plus')} Agregar producto</button>
    <div class="salePair">
      <label class="field">Entrega<select name="mode"><option value="recoger">En taller o digital</option><option value="envio">A domicilio</option></select></label>
      <label class="field">Cupón (opcional)<input name="coupon" maxlength="32"></label>
    </div>
    <div data-shipping hidden>
      <label class="field">Código postal<input name="cp" maxlength="5" pattern="[0-9]{5}"></label>
      <label class="field">Domicilio<input name="address" minlength="8" maxlength="220"></label>
    </div>
    <label class="field">Nota visible para el cliente<textarea name="note" maxlength="300" rows="2"></textarea></label>
    <div data-preview></div>${problem}
    <button type="submit" class="btn primary">Verificar precios y existencias</button>
    <small>El pedido reserva existencias. Confirma el pago en el detalle cuando lo hayas recibido.</small>
  </form>`,
  )
  const form = d.querySelector('.saleForm'),
    f = form.elements
  const items = form.querySelector('[data-items]'),
    preview = form.querySelector('[data-preview]')
  const submit = form.querySelector('[type=submit]')
  let quote
  function reset() {
    quote = null
    preview.replaceChildren()
    submit.textContent = 'Verificar precios y existencias'
    form.querySelector('.saleProblem').textContent = ''
  }
  function add(line = {}) {
    reset()
    const row = form.ownerDocument.createElement('div')
    row.className = 'saleProduct'
    row.innerHTML = `<label class="field">Producto · SKU<input list="saleSkus" required maxlength="100" value="${esc(line.sku || '')}"></label>
      <label class="field">Cantidad<input type="number" value="${line.qty || 1}" min="1" max="9999" step="1" required></label>
      <button type="button" class="btn" aria-label="Quitar producto">${icon('trash-2')}</button>`
    row.querySelector('button').onclick = () => {
      row.remove()
      reset()
      if (!items.children.length) add()
    }
    items.append(row)
  }
  for (const line of initial.items || [{}]) add(line)
  form.querySelector('[data-add]').onclick = () => add()
  form.querySelector('[data-find]').onclick = async () => {
    const target = form.querySelector('[data-customers]')
    target.replaceChildren()
    try {
      const matches = await api('sales/customers', {
        search: form.querySelector('[type=search]').value,
      })
      if (!matches.length) target.textContent = 'Sin coincidencias'
      for (const customer of matches) {
        const btn = form.ownerDocument.createElement('button')
        btn.type = 'button'
        btn.className = 'btn'
        btn.textContent = customer.name + ' · ' + customer.email
        btn.onclick = () => {
          reset()
          f.account.value = customer.id
          f.namedItem('name').value = customer.name
          f.phone.value = customer.phone
          form.querySelector('details').open = false
        }
        target.append(btn)
      }
    } catch (error) {
      target.textContent = error.message
    }
  }
  f.mode.onchange = () => {
    form.querySelector('[data-shipping]').hidden = f.mode.value !== 'envio'
    f.cp.required = f.address.required = f.mode.value === 'envio'
    f.cp.disabled = f.address.disabled = f.mode.value !== 'envio'
  }
  f.mode.onchange()
  form.oninput = reset
  form.onsubmit = async (event) => {
    event.preventDefault()
    if (form.inert) return
    const body = {
      ...data(form),
      items: [...items.children].map((row) => {
        const [sku, qty] = row.querySelectorAll('input')
        return { sku: sku.value.trim(), qty: qty.valueAsNumber }
      }),
    }
    form.inert = true
    try {
      if (!quote) {
        quote = await api('sales/quote', body)
        preview.innerHTML = orderLines(ctx, quote)
        submit.textContent = 'Registrar pedido sin cobro'
      } else {
        const { id } = await api('sales/create', { ...body, ticket, total: quote.total })
        d.close()
        toast('Pedido registrado')
        await refresh()
        await showOrder(ctx, id, refresh)
      }
    } catch (error) {
      reset()
      if (d.open) showError(form, error)
      else toast(error.message)
    } finally {
      form.inert = false
    }
  }
}

function editCoupon(ctx, refresh, c = {}) {
  const { dialog, esc, api, toast } = ctx
  const kinds = {
    percent: 'Porcentaje',
    amount: 'Monto fijo',
    shipping: 'Envío gratis',
    '3x2': '3×2 por producto',
  }
  const kindsOptions = Object.entries(kinds)
    .map(([k, label]) => option(k, label, c.kind))
    .join('')
  const checks = [
    ['first_only', 'Solo primera compra'],
    ['allow_wholesale', 'Combinar con mayoreo'],
    ['published', 'Anunciar en el inicio'],
    ['enabled', 'Cupón habilitado'],
  ]
  const d = dialog(
    c.code ? 'Editar ' + c.code : 'Crear cupón',
    `<form class="saleForm">
    <div class="salePair">
      <label class="field">Código<input name="code" maxlength="32" pattern="[A-Za-z0-9_\\-]{2,32}" required value="${esc(c.code || '')}" ${c.code ? 'readonly' : ''} placeholder="VERANO10"></label>
      <label class="field">Título<input name="title" maxlength="90" required value="${esc(c.title || '')}"></label>
    </div>
    <div class="salePair">
      <label class="field">Beneficio<select name="kind">${kindsOptions}</select></label>
      <label class="field" data-value><span></span><input name="value" type="number" value="${c.kind === 'amount' ? c.value / 100 : c.value || 10}"></label>
    </div>
    <div class="salePair">
      <label class="field">Inicio<input type="date" name="starts" value="${c.starts || today()}" required></label>
      <label class="field">Último día<input type="date" name="ends" value="${c.ends || ''}" required></label>
    </div>
    <small>Fechas inclusivas en horario de Ciudad de México. Un cupón por pedido.</small>
    <label class="field">Mínimo en productos participantes (MXN)<input type="number" name="minimum" min="0" step="0.01" value="${(c.minimum_cents || 0) / 100}"></label>
    <div class="salePair">
      <label class="field">Usos totales<input type="number" name="max_uses" min="0" max="1000000" value="${c.max_uses || 0}"></label>
      <label class="field">Usos por cuenta<input type="number" name="per_account" min="0" max="1000000" value="${c.per_account || 0}"></label>
    </div>
    <small>Usa 0 para dejar un límite abierto. Un pedido pendiente reserva el uso.</small>
    <label class="field">Códigos SKU separados por coma<textarea name="skus" rows="2" placeholder="Vacío para todo el catálogo">${esc(c.skus?.join(', ') || '')}</textarea></label>
    <div class="salePair">${checks
      .map(
        ([key, label]) => `<label class="saleCheck"><input type="checkbox" name="${key}"
      ${(c[key] ?? key === 'enabled') ? 'checked' : ''}>${label}</label>`,
      )
      .join('')}</div>
    ${problem}<button class="btn primary" type="submit">Guardar cupón</button>
  </form>`,
  )
  const form = d.querySelector('.saleForm'),
    f = form.elements
  f.kind.onchange = () => {
    const percent = f.kind.value === 'percent'
    const visible = percent || f.kind.value === 'amount'
    form.querySelector('[data-value]').hidden = !visible
    form.querySelector('[data-value] span').textContent = percent
      ? 'Porcentaje (%)'
      : 'Descuento (MXN)'
    const amount = f.namedItem('value')
    amount.disabled = !visible
    amount.required = visible
    amount.min = amount.step = percent ? '1' : '0.01'
    amount.max = percent ? '100' : '9999999.99'
  }
  f.kind.onchange()
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (form.inert) return
    form.inert = true
    const a = data(form)
    try {
      await api('sales/saveCoupon', {
        code: a.code,
        title: a.title,
        kind: a.kind,
        starts: a.starts,
        ends: a.ends,
        value: a.kind === 'amount' ? cents(a.value) : num(a.value),
        minimum_cents: cents(a.minimum),
        max_uses: num(a.max_uses),
        per_account: num(a.per_account),
        skus: a.skus
          .trim()
          .split(/[\s,]+/)
          .filter(Boolean),
        version: c.version || 0,
        ...Object.fromEntries(checks.map(([key]) => [key, f[key].checked])),
      })
      d.close()
      toast('Cupón guardado')
      await refresh()
    } catch (error) {
      if (d.open) showError(form, error)
      else toast(error.message)
    } finally {
      form.inert = false
    }
  }
}

async function promotions(ctx) {
  const { root, api, esc, icon } = ctx
  const list = await api('sales/coupons', {})
  const day = today()
  const condition = (c) =>
    !c.enabled
      ? 'Pausado'
      : c.starts > day
        ? 'Programado'
        : c.ends < day
          ? 'Finalizado'
          : c.max_uses && c.uses >= c.max_uses
            ? 'Agotado'
            : 'Activo'
  root.innerHTML = `<section class="salePanel">
    <div class="toolbar"><div><h2>Promociones del catálogo</h2><p>El descuento se aplica al confirmar el pedido.</p></div>
      <button class="btn primary" data-new>${icon('plus')} Crear cupón</button></div>
    <div class="saleCoupons">${list
      .map(
        (c, j) => `<article class="card">
      <div class="toolbar"><b>${esc(c.code)}</b><span class="badge">${condition(c)}</span></div>
      <h3>${esc(c.title)}</h3><p>${esc(c.description)}</p>
      <small>${c.starts} a ${c.ends} · ${c.published ? 'Anuncio en inicio' : 'Código privado'}</small>
      <div class="toolbar"><span>${c.uses}${c.max_uses ? ' / ' + c.max_uses : ''} usos</span>
        <button class="btn" data-edit="${j}">Editar</button></div>
    </article>`,
      )
      .join('')}</div>
    ${list.length ? '' : '<div class="card empty">Crea el primer cupón para ofrecer un descuento o envío gratis.</div>'}
  </section>`
  const refresh = () => promotions(ctx)
  root.querySelector('[data-new]').onclick = () => editCoupon(ctx, refresh)
  for (const b of root.querySelectorAll('[data-edit]'))
    b.onclick = () => editCoupon(ctx, refresh, list[b.dataset.edit])
}

export async function sales(ctx) {
  if (ctx.section === 'coupons') return promotions(ctx)
  const { root, api, esc, money, icon, toast } = ctx
  root.innerHTML = `<section class="salePanel">
    <div class="toolbar"><h2>Pedidos del catálogo</h2>
      <button class="btn primary" data-new>${icon('plus')} Registrar pedido</button></div>
    <form class="toolbar saleFilter">
      <input type="search" name="search" placeholder="Folio, nombre, teléfono o guía" aria-label="Buscar pedido" maxlength="100">
      <select name="state" aria-label="Estado"><option value="">Todos los estados</option>
        ${Object.entries(states)
          .map(([key, label]) => option(key, label))
          .join('')}</select>
      <button class="btn">Buscar</button>
      <button type="button" class="btn" data-drafts>Carritos pendientes</button>
    </form>
    ${problem}<div class="card" data-orders></div><div class="toolbar" data-pages></div>
  </section>`
  const form = root.querySelector('.saleFilter')
  const table = root.querySelector('[data-orders]')
  const pages = root.querySelector('[data-pages]')
  let offset = 0,
    version = 0
  const guarded = (run) => () => run().catch((error) => toast(error.message))
  async function refresh() {
    const current = ++version
    const orders = await api('sales/list', { ...data(form), offset })
    if (version !== current) return
    table.innerHTML = orders.length
      ? `<div class="table-wrap"><table>
      <thead><tr><th>Folio y fecha</th><th>Cliente</th><th>Entrega</th><th>Estado</th><th>Total</th><th></th></tr></thead>
      <tbody>${orders
        .map(
          (o) => `<tr>
        <td><b>${folio(o.id)}</b><small>${date(o.created)}</small></td>
        <td>${esc(o.name)}<small>${sources[o.origin]}</small></td><td>${modes[o.mode]}</td>
        <td>${status(o.state)}</td><td>${money(o.total / 100)}</td>
        <td><button class="btn" data-open="${o.id}">Ver pedido</button></td>
      </tr>`,
        )
        .join('')}</tbody></table></div>`
      : '<div class="empty">No hay pedidos con estos filtros.</div>'
    for (const b of table.querySelectorAll('[data-open]'))
      b.onclick = guarded(() => showOrder(ctx, b.dataset.open, refresh))
    pages.innerHTML =
      (offset ? '<button class="btn" data-prev>Anterior</button>' : '') +
      (orders.length === 50 ? '<button class="btn" data-next>Siguiente</button>' : '')
    for (const b of pages.querySelectorAll('button'))
      b.onclick = guarded(() => {
        offset += b.hasAttribute('data-prev') ? -50 : 50
        return refresh()
      })
  }
  root.querySelector('[data-new]').onclick = guarded(() => manual(ctx, refresh))
  form.onsubmit = (e) => {
    e.preventDefault()
    offset = 0
    guarded(refresh)()
  }
  form.elements.state.onchange = () => form.requestSubmit()
  root.querySelector('[data-drafts]').onclick = guarded(async () => {
    const drafts = await api('sales/drafts', {})
    const d = ctx.dialog(
      'Carritos pendientes',
      `<div class="saleDetail">
      <p>Carritos que llegaron al resumen hace más de una hora, sin confirmar. Se muestran hasta 30 días.</p>
      ${
        drafts
          .map(
            (draft, j) => `<div class="saleLines">
        <strong>${date(draft.updated)} · ${money(draft.total / 100)}</strong>
        <p>${draft.items.map((line) => line.qty + ' × ' + esc(line.sku)).join(' · ')}</p>
        <button class="btn" data-copy="${j}">Preparar pedido</button></div>`,
          )
          .join('') || '<p>Sin carritos pendientes.</p>'
      }</div>`,
    )
    for (const b of d.querySelectorAll('[data-copy]'))
      b.onclick = guarded(() => {
        d.close()
        return manual(ctx, refresh, drafts[b.dataset.copy])
      })
  })
  await refresh()
  if (ctx.key) await showOrder(ctx, ctx.key, refresh)
}
