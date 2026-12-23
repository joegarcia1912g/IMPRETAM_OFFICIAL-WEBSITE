import { bind, formSubmit, esc, table, icon, csv } from './ui.js'
const groups = {
  general: 'Todos los suscriptores',
  repeat: 'Clientes frecuentes',
  carts: 'Carritos pendientes',
}
export async function marketing({ root, api, quick, dialog, confirm, refresh, toast }) {
  const { ready, subs, alerts, campaigns, repeat, carts } = await api('marketing/list')
  const date = (n) =>
    new Date(n).toLocaleString('es-MX', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  quick.innerHTML = `<button class="btn" data-csv>${icon('Download')} CSV</button><button class="btn primary" data-new>${icon('Plus')} Nueva campaña</button>`
  root.innerHTML = `<div class="metrics">${[
    ['Suscriptores', subs.length],
    ['Compradores frecuentes', repeat],
    ['Carritos pendientes', carts],
    ['Avisos de reposición', alerts.length],
  ]
    .map(
      ([label, n]) =>
        `<div class="metric"><span class="metric-title">${label}</span><strong class="value">${n}</strong></div>`,
    )
    .join('')}</div>
    ${ready ? '' : '<div class="notice">Puedes preparar campañas y descargar contactos. Para enviar correos configura Resend, el remitente y el dominio en el servidor.</div>'}
    <section class="card stack"><h2>Campañas</h2>
      <p>Solo reciben promociones quienes se suscribieron al boletín. Los segmentos de compradores incluyen cuentas con correo verificado. Un carrito queda pendiente tras una hora sin pedido.</p>
      ${table(
        ['Asunto', 'Destinatarios', 'Estado', ''],
        campaigns.map((c, i) => [
          esc(c.subject),
          groups[c.audience],
          c.sent ? date(c.sent) : '<span class="badge">Borrador</span>',
          `<button class="link" data-preview="${i}">Revisar</button>`,
        ]),
        'Crea tu primera campaña con el botón de arriba.',
      )}</section>
    <section class="card stack"><h2>Productos disponibles otra vez</h2>
      ${table(
        ['Producto', 'Correo', 'Solicitud', ''],
        alerts.map((a, i) => [
          esc(a.name),
          esc(a.email),
          date(a.consentAt),
          `<button class="btn" data-send="${i}" ${!ready ? 'disabled' : ''}>Enviar aviso</button>`,
        ]),
        'Aparecerán los avisos solicitados cuando repongas existencias.',
      )}</section>
    <section class="card stack"><h2>Suscriptores</h2>
      ${table(
        ['Correo', 'Consentimiento', ''],
        subs.map((s, i) => [
          esc(s.email),
          date(s.consent_at),
          `<button class="link" data-remove="${i}">Dar de baja</button>`,
        ]),
      )}</section>`
  bind(quick, '[data-csv]', () =>
    csv('suscriptores', [
      ['Correo', 'Fecha de consentimiento'],
      ...subs.map((x) => [x.email, date(x.consent_at)]),
    ]),
  )
  bind(quick, '[data-new]', () => {
    const d = dialog(
      'Nueva campaña',
      `<form class="stack"><label class="field">Audiencia<select name="audience">${Object.entries(
        groups,
      )
        .map(([k, label]) => `<option value="${k}">${label}</option>`)
        .join('')}</select></label>
      <label class="field">Asunto<input name="subject" required maxlength="170"></label>
      <label class="field">Mensaje<textarea name="message" maxlength="8000" required rows="8"></textarea></label>
      <p>El pie de página incluye el enlace de la tienda y la opción para cancelar la suscripción.</p>
      <button class="btn primary">Guardar borrador</button></form>`,
    )
    formSubmit(d.querySelector('form'), async (b) => {
      await api('marketing/draft', b)
      toast('Borrador guardado')
      refresh()
    })
  })
  bind(root, '[data-preview]', (b) => {
    const c = campaigns[b.dataset.preview]
    const d = dialog(
      c.subject,
      `<div class="stack"><b>${groups[c.audience]}</b><div class="notice" style="white-space:pre-line">${esc(c.message)}</div>
      ${c.sent ? 'Enviado el ' + date(c.sent) : `<button class="btn primary" ${ready ? '' : 'disabled'}>Enviar campaña</button>`}</div>`,
    )
    bind(d, '.primary', async (btn) => {
      if (!(await confirm('¿Enviar la campaña por correo al segmento seleccionado?'))) return
      let remaining
      do {
        const result = await api('marketing/send', { id: c.id, confirmed: true })
        remaining = result.remaining
        btn.textContent = remaining + ' envíos pendientes'
      } while (remaining && d.open)
      toast(remaining ? 'Envío en pausa' : 'Campaña procesada')
      refresh()
    })
  })
  bind(root, '[data-remove]', async (b) => {
    const email = subs[b.dataset.remove].email
    if (await confirm('¿Dar de baja a ' + email + ' del boletín?')) {
      await api('marketing/remove', { email })
      refresh()
    }
  })
  bind(root, '[data-send]', async (b) => {
    const a = alerts[b.dataset.send]
    if (await confirm('¿Enviar el aviso de disponibilidad a ' + a.email + '?')) {
      await api('marketing/notify', { ...a, confirmed: true })
      toast('Aviso enviado')
      refresh()
    }
  })
}
