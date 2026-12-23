import { bind, formSubmit, esc, table, money, date, icon, badge } from './ui.js'
const roles = {
  admin: 'Administración',
  inventory: 'Almacén',
  costs: 'Precios y costos',
  sales: 'Ventas',
  promos: 'Marketing',
}
const input = (name, title, value, attr = '') =>
  `<label class="field">${title}<input name="${name}" value="${esc(value)}" ${attr} required></label>`
const mxn = (key, label, val) => input(key, label, val, 'type="number" min="0" step="0.01"')
async function team({ root, quick, api, dialog, toast, refresh, confirm }) {
  const rows = await api('team/list')
  quick.innerHTML = `<button class="btn primary">${icon('UserPlus')} Agregar persona</button>`
  root.innerHTML = `<div class="card stack"><h2>Acceso al panel</h2><p>El personal entra con el correo autorizado en Cloudflare Access. Guarda su permiso aquí y habilita su correo en la política de acceso de tu dominio. El acceso local sigue siendo exclusivo de dirección.</p>
    ${table(
      ['Correo', 'Perfil', 'Acceso', ''],
      rows.map((p, i) => [
        esc(p.email),
        roles[p.role],
        p.enabled ? 'Activo' : 'Suspendido',
        p.owner ? 'Principal' : `<button class="link" data-index="${i}">Editar</button>`,
      ]),
      'No se han agregado colaboradores.',
    )}</div>
    <section class="card stack"><h2>Permisos por perfil</h2>${table(
      ['Perfil', 'Puede gestionar'],
      [
        ['Administración', 'Todos los módulos, equipo y configuración'],
        ['Almacén', 'Productos, inventario, categorías y diseños'],
        ['Precios y costos', 'Precios, costos y reportes de venta'],
        ['Ventas', 'Clientes, pedidos e historial de mayoreo'],
        ['Marketing', 'Cupones, página, boletín y actividad de la tienda'],
      ],
    )}</section>`
  function edit(p = {}) {
    const d = dialog(
      p.email ? 'Editar permiso' : 'Agregar persona',
      `<form class="stack">${input('email', 'Correo de trabajo', p.email || '', 'type="email" ' + (p.email ? 'readonly' : ''))}
      <label class="field">Perfil<select name="role">${Object.entries(roles)
        .map(
          ([k, label]) =>
            `<option value="${k}" ${(p.role || 'sales') === k ? 'selected' : ''}>${label}</option>`,
        )
        .join('')}</select></label>
      <label><input type="checkbox" name="enabled" ${p.enabled !== 0 ? 'checked' : ''}> Acceso activo</label>
      <button class="btn primary">Guardar permiso</button></form>`,
    )
    formSubmit(d.querySelector('form'), async (b) => {
      if (
        b.role === 'admin' &&
        b.enabled &&
        !(await confirm(
          'Esta persona tendrá acceso a costos, clientes y todos los permisos. ¿Continuar?',
        ))
      )
        return
      await api('team/save', { ...b, enabled: !!b.enabled })
      d.close()
      toast('Permiso guardado')
      await refresh()
    })
  }
  bind(root, '[data-index]', (b) => edit(rows[b.dataset.index]))
  bind(quick, 'button', () => edit())
}
async function settings({ root, api, actor, toast, confirm }) {
  const data = await api('settings/get')
  root.innerHTML = `<div class="split">
    <form class="card stack"><h2>Tarifas de cotización</h2>
      <p>Precios en MXN para impresiones personalizadas y entregas.</p>
      <div class="two">${Object.entries({
        pla: 'PLA por cm³',
        petg: 'PETG por cm³',
        minimum: 'Mínimo por pieza',
        nfc: 'Adicional NFC',
        ship: 'Envío nacional',
      })
        .map(([k, title]) => mxn(k, title, data.rates[k]))
        .join('')}</div>
      <div><button class="btn primary">Guardar tarifas</button></div>
      <p class="notice">Las ventas del catálogo se confirman manualmente. Aquí puedes ajustar importes sin activar cobros.</p>
    </form>
    <aside class="card stack"><h2>Servicios</h2>
      ${[
        ['Acceso de empleados', data.access],
        ['Correos y códigos', data.mailer],
        ['Acceso con Google', data.google],
      ]
        .map(
          ([name, ready]) =>
            `<div class="toolbar between"><b>${name}</b><span class="badge ${ready ? 'success' : 'warning'}">${ready ? 'Configurado' : 'Sin configurar'}</span></div>`,
        )
        .join('')}
      <p>Las claves se configuran en el servidor y nunca se muestran en este panel.</p>
      ${actor.local ? '<a class="link" href="/precios" target="_self">Herramientas de precios y exportación anterior →</a>' : ''}
    </aside></div>
    ${
      actor.local
        ? `<section class="card stack"><h2>Respaldo privado</h2>
      <p>Crea una copia de los clientes, pedidos, archivos y ajustes en este equipo. Contiene información privada. Guárdala en un lugar protegido fuera del repositorio.</p>
      <div><button class="btn" data-backup>${icon('DatabaseBackup')} Crear respaldo</button></div>
      <p role="status" data-result style="overflow-wrap:anywhere"></p></section>`
        : ''
    }`
  bind(root, '[data-backup]', async () => {
    if (
      !(await confirm(
        '¿Crear una copia privada en esta computadora? El archivo contiene datos de tus clientes.',
      ))
    )
      return
    const status = root.querySelector('[data-result]')
    status.textContent = 'Preparando y verificando la copia…'
    try {
      const { path } = await api('settings/backup', { confirmed: true })
      status.textContent = 'Copia verificada y guardada en ' + path
    } catch (e) {
      status.textContent =
        'No se completó el respaldo. Revisa el espacio y los permisos de la carpeta.'
      throw e
    }
  })
  formSubmit(root.querySelector('form'), async (b) => {
    await api(
      'settings/save',
      Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Number(v)])),
    )
    toast('Tarifas actualizadas')
  })
}
async function trade(ctx) {
  const { actor, key, quick, root, api, toast, dialog, navigate, confirm } = ctx
  const { requests, rules, packs, products, options } = await api('wholesale/list')
  const admin = actor.role === 'admin'
  if (admin)
    quick.innerHTML =
      '<button class="btn" data-packs>Paquetes de reventa</button><button class="btn primary" data-rules>Editar requisitos</button>'
  const client = (id) => `<a class="link" href="#wholesale/${encodeURIComponent(id)}">Revisar</a>`
  const ruleNames = {
    starter: 'Emprendedor · MXN al mes',
    monthly: 'Mayorista · MXN en 30 días',
    annual: 'Mayorista · MXN en 365 días',
    pieces: 'Mínimo de piezas',
    distributor: 'Distribuidor · MXN en 30 días',
    days: 'Vigencia en días',
  }
  root.innerHTML = `<section class="card stack">
    <div class="toolbar between"><h2>Revisar una cuenta</h2><a href="#customers" class="link">Buscar cliente ${icon('ArrowRight', 16)}</a></div>
    <form class="toolbar"><input style="flex:1" aria-label="ID de cliente" placeholder="Identificador del cliente" required value="${esc(key)}" name="account"><button class="btn primary">Consultar</button></form>
    <small>${money(rules.monthly)} en 30 días o ${money(rules.annual)} en 365 días · ${rules.pieces} piezas participantes · ${rules.days} días de vigencia</small>
  </section><div id="review"></div><section class="card"><h2>Solicitudes de clientes</h2>${table(
    ['Cliente', 'Correo', 'Fecha', 'Estado', ''],
    requests.map((r) => [
      esc(r.name || r.account),
      esc(r.email),
      date(r.created),
      badge(r.status),
      client(r.account),
    ]),
    'No hay solicitudes por revisar.',
  )}</section>`
  formSubmit(root.querySelector('form'), (b) => navigate('wholesale', b.account.trim()))
  bind(quick, '[data-rules]', () => {
    const d = dialog(
      'Requisitos de mayoreo',
      `<form class="stack"><p>El nivel describe el volumen de compra. Los precios privados requieren autorización y el mínimo por producto.</p>
      <div class="two">${Object.entries(ruleNames)
        .map(([k, t]) => input(k, t, rules[k], 'type="number" min="1"'))
        .join(
          '',
        )}</div><p class="notice">Los cambios se aplican al consultar el catálogo y pueden afectar la elegibilidad de cuentas ya aprobadas. La vigencia se aplica a nuevas aprobaciones.</p>
      <button class="btn primary">Guardar requisitos</button></form>`,
    )
    formSubmit(d.querySelector('form'), async (b) => {
      await api(
        'wholesale/rules',
        Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Number(v)])),
      )
      d.close()
      toast('Requisitos actualizados')
      ctx.refresh()
    })
  })
  bind(quick, '[data-packs]', () => {
    const d = dialog(
      'Paquetes de reventa',
      `<form class="stack">${packs
        .map(
          (
            p,
            i,
          ) => `<details ${i === 0 ? 'open' : ''}><summary>${esc(p.title)}</summary><div class="stack">
      ${input('title' + i, 'Nombre', p.title)}${input('description' + i, 'Contenido anunciado', p.description)}${input('hint' + i, 'Descripción', p.hint)}
      ${input('budget' + i, 'Presupuesto sugerido en MXN', p.budget, 'type="number" min="1"')}
      <div class="two">${products.map((x) => input(i + x.sku, esc(x.name), p.contents[x.sku] || 0, 'type="number" min="0" max="9999"')).join('')}</div>
      </div></details>`,
        )
        .join('')}<button class="btn primary">Actualizar paquetes</button></form>`,
    )
    formSubmit(d.querySelector('form'), async (b) => {
      await api('wholesale/packs', {
        packs: packs.map((p, i) => ({
          title: b['title' + i],
          description: b['description' + i],
          hint: b['hint' + i],
          budget: Number(b['budget' + i]),
          contents: Object.fromEntries(products.map((x) => [x.sku, Number(b[i + x.sku])])),
        })),
      })
      d.close()
      toast('Paquetes publicados')
      ctx.refresh()
    })
  })
  if (!key) return
  const data = await api('wholesale/status', { account: key })
  const target = root.querySelector('#review')
  const selector = `<label class="field">Producto participante<select name="sku" required>${options.map((p) => `<option value="${esc(p.sku)}">${esc(p.sku)} · ${esc(p.name)} · ${money(p.wholesale)}</option>`).join('')}</select></label>`
  target.innerHTML = `<section class="card stack">
    <div class="toolbar between"><h2>${esc(data.level)}</h2><span class="badge ${data.approved ? 'success' : ''}">${data.approved ? 'Autorizado hasta ' + date(data.expiresAt) : data.qualified ? 'Cumple requisitos' : 'Meta pendiente'}</span></div>
    <p>30 días · ${money(data.monthly.net)} en ${data.monthly.qty} piezas<br>365 días · ${money(data.annual.net)} en ${data.annual.qty} piezas</p>
    ${
      admin
        ? `<div class="toolbar"><button class="btn primary" data-act="approve" ${!data.qualified ? 'disabled' : ''}>${data.approved ? 'Renovar' : 'Autorizar'}</button><button class="btn" data-act="revoke">Revocar</button>
      <button class="btn" data-add>Registrar compra anterior</button><button class="btn" data-special>Negociar precio</button></div>`
        : ''
    }
    ${Object.entries(data.special)
      .map(
        ([k, n]) =>
          `<div class="toolbar">${esc(k)} · ${money(n)} ${admin ? `<button data-remove="${esc(k)}" class="link">Quitar tarifa</button>` : ''}</div>`,
      )
      .join('')}
    ${table(
      ['Fecha', 'Folio', 'SKU', 'Piezas', 'Neto', ''],
      data.lines.map((r) => [
        esc(r.date),
        esc(r.folio),
        esc(r.sku),
        r.qty,
        money(r.net),
        r.voided
          ? 'Anulada'
          : !r.folio.startsWith('IMP-') && admin
            ? `<button data-void="${r.id}" class="link">Anular</button>`
            : 'Pedido',
      ]),
    )}</section>`
  const submit = async (action, payload = {}) => {
    await api('wholesale/' + action, { ...payload, account: key })
    toast('Cuenta actualizada')
    ctx.refresh()
  }
  bind(target, '[data-act]', async (b) => {
    if (await confirm('¿Confirmas el cambio de acceso a los precios de mayoreo?'))
      await submit(b.dataset.act)
  })
  bind(target, '[data-void]', async (b) => {
    if (await confirm('¿Anular esta línea de mayoreo?'))
      await submit('void', { id: Number(b.dataset.void) })
  })
  bind(target, '[data-remove]', async (b) => {
    if (await confirm('¿Quitar esta tarifa especial?'))
      await submit('special', { sku: b.dataset.remove, price: null })
  })
  bind(target, '[data-add],[data-special]', (b) => {
    if (!options.length) return toast('Primero define precios de mayoreo en el catálogo.')
    const special = b.hasAttribute('data-special')
    const d = dialog(
      special ? 'Precio especial' : 'Registrar compra anterior',
      `<form class="stack">${selector}
      ${special ? mxn('price', 'Precio negociado por pieza', '') : input('folio', 'Folio', '') + input('date', 'Fecha', '', 'type="date"') + input('qty', 'Cantidad', 1, 'type="number" min="1"') + mxn('net', 'Importe neto en MXN', '')}
      <small>${special ? 'Aplicable con autorización vigente y el mínimo de piezas del producto.' : 'Solo se suma al historial de mayoreo. No afecta existencias, ingresos ni comprobantes.'}</small>
      <button class="btn primary">Guardar</button></form>`,
    )
    formSubmit(d.querySelector('form'), (b) =>
      special
        ? submit('special', { ...b, price: Number(b.price) })
        : submit('add', { ...b, qty: Number(b.qty) }),
    )
  })
}
export async function business(ctx) {
  if (ctx.section === 'team') return team(ctx)
  if (ctx.section === 'settings') return settings(ctx)
  if (ctx.section === 'wholesale') return trade(ctx)
  const rows = await ctx.api('history/list')
  const names = {
    products: 'Catálogo',
    sales: 'Ventas',
    wholesale: 'Mayoreo',
    marketing: 'Marketing',
    team: 'Equipo',
    site: 'Sitio',
    settings: 'Configuración',
  }
  const verbs = {
    publish: 'Publicar',
    save: 'Guardar',
    saveCoupon: 'Editar cupón',
    create: 'Crear',
    change: 'Actualizar pedido',
    upload: 'Cargar archivo',
    rules: 'Requisitos',
    packs: 'Paquetes',
    category: 'Editar categoría',
    add: 'Agregar',
    void: 'Anular',
    approve: 'Autorizar',
    revoke: 'Revocar',
    special: 'Negociar',
    draft: 'Borrador',
    restore: 'Restaurar',
    send: 'Enviar',
    notify: 'Avisar',
    remove: 'Dar de baja',
  }
  ctx.root.innerHTML =
    '<section class="card">' +
    table(
      ['Fecha', 'Responsable', 'Sección', 'Acción', 'Referencia'],
      rows.map((r) => {
        const [scope, verb] = r.operation.split('/')
        return [
          new Date(r.created).toLocaleString('es-MX'),
          esc(r.actor),
          esc(names[scope] || scope),
          esc(verbs[verb] || verb),
          esc(r.target),
        ]
      }),
      'Todavía no se registran cambios.',
    ) +
    '</section>'
}
