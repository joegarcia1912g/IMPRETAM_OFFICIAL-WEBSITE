import { esc, money, date, icon, empty, table, bind, badge, csv } from './ui.js'
const value = (c) => money(c / 100)
const order = (o) =>
  `<a href="#orders/${esc(o.id)}" class="link">IMP-${esc(o.id.slice(0, 8).toUpperCase())}</a>`
const metric = (label, n, small, glyph, kind = '') =>
  `<div class="metric ${kind}"><div class="metric-title">${label}<span class="square">${icon(glyph, 19)}</span></div><b class="value">${esc(n)}</b><small>${small}</small></div>`
const shortcut = (route, glyph, label, sub, n = '') =>
  `<a class="rowlink" href="#${route}"><span class="square">${icon(glyph)}</span><div><b>${label}</b><small>${esc(sub)}</small></div>${n !== '' ? '<b>' + n + '</b>' : ''}${icon('ChevronRight', 16)}</a>`

function graph(d) {
  const max = Math.max(...d.graph.map((x) => x.total), 100)
  const days = d.days
  const dates = new Map(d.graph.map((row) => [row.date, row.total]))
  const width = 570 / Math.max(days - 1, 1)
  const points = Array.from({ length: days }, (_, i) => {
    const dt = new Date(d.since + i * 86400000).toISOString().slice(0, 10)
    const total = dates.get(dt) || 0
    return { date: dt, x: 70 + i * width, y: 182 - (total / max) * 163, total }
  })
  const line = points.map(({ x, y }) => x + ' ' + y).join(' L')
  const tick = (i) => (i ? money((i * max) / 400).replace('.00', '') : '$0')
  return `<section class="card">
    <div class="toolbar between"><h2>Ventas por día</h2><span class="badge">${d.sales.orders} pedidos pagados</span></div>
    <svg class="chart" viewBox="0 0 650 202" role="img" aria-label="Ventas en pesos mexicanos por día">
      <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".23"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".015"/></linearGradient></defs>
      ${[0, 1, 2, 3, 4].map((i) => `<path d="M70 ${182 - i * 40.75}H640" stroke="var(--line)" stroke-dasharray="4 4"/><text x="58" y="${186 - i * 40.75}" text-anchor="end" font-size="11" fill="var(--muted)">${!d.graph.length && i ? '' : tick(i)}</text>`).join('')}
      ${days > 1 ? `<path d="M70 182 L${line} L640 182Z" fill="url(#area)"/><path d="M${line}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round"/>` : ''}
      ${points.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="${days === 1 ? 6 : p.total && days <= 31 ? 4 : 2}" fill="var(--accent)"><title>${p.date} · ${value(p.total)}</title></circle>`).join('')}
      ${!d.graph.length ? '<text x="355" y="102" fill="var(--muted)" text-anchor="middle" font-size="15">Aún no hay ventas pagadas en este periodo</text>' : ''}
    </svg>
    <div class="legend"><span>${date(d.since)}</span><span>MXN</span><span>${date(Date.now())}</span></div>
    </section>`
}
const hitTable = (rows, type) =>
  table(
    ['Nombre', 'Veces'],
    rows
      .filter((r) => r.type === type)
      .slice(0, 12)
      .map((x) => [esc(x.target), x.n]),
    'Sin actividad en este periodo.',
  )
function inventory(d) {
  const inv = d.inventory
  return `<section class="card"><div class="toolbar between"><h2>Alertas de inventario</h2><a class="link" href="#inventory">Inventario ${icon('ArrowRight', 15)}</a></div>
    ${
      inv.items.length
        ? inv.items
            .slice(0, 6)
            .map((x) =>
              shortcut(
                'inventory/' + encodeURIComponent(x.sku),
                'Package',
                esc(x.name),
                x.sku,
                x.stock > 0 ? x.stock + ' u.' : 'Agotado',
              ),
            )
            .join('')
        : `<p class="empty">Sin alertas de existencias.</p><a class="link" href="#inventory/untracked">Revisar productos sin conteo ${icon('ArrowRight', 14)}</a>`
    }
  </section>`
}
async function dashboard(ctx, days = 30) {
  const { root, quick, api, section, actor } = ctx
  const d = await api('reports/summary', { days })
  const s = d.sales,
    inv = d.inventory
  if (!root.isConnected) return
  quick.innerHTML = `<select id="period" aria-label="Periodo del informe">${[1, 7, 30, 90, 365].map((n) => `<option value="${n}" ${n === days ? 'selected' : ''}>${n === 1 ? 'Hoy' : 'Últimos ' + n + ' días'}</option>`).join('')}</select>
    ${
      section === 'reports'
        ? `<button class="btn primary" id="exportStats">${icon('Download')} Exportar CSV</button>`
        : actor.sections.includes('products')
          ? `<a class="btn primary" href="#products/new">${icon('Plus')} Nuevo producto</a>`
          : ''
    }`
  quick.querySelector('#period').onchange = (e) => dashboard(ctx, Number(e.target.value))
  const cards = []
  if (s) {
    cards.push(metric('Ventas', value(s.gross), 'Pagadas · con envío', 'Wallet', 'main'))
    if ('cost' in s)
      cards.push(
        metric(
          'Ganancia bruta',
          s.cost == null ? 'Faltan costos' : value(s.gross - s.shipping - s.cost),
          s.cost == null ? 'Revisa precios y costos' : 'Sin gastos operativos',
          'TrendingUp',
        ),
      )
    else
      cards.push(
        metric('Ticket promedio', value(s.gross / (s.orders || 1)), 'Por pedido pagado', 'Receipt'),
      )
    cards.push(
      metric(
        d.pending != null ? 'Pedidos abiertos' : 'Pedidos pagados',
        d.pending ?? s.orders,
        d.pending != null ? 'En todas las fechas' : 'Pagados en el periodo',
        'ShoppingBag',
      ),
    )
    if (d.customers != null)
      cards.push(metric('Clientes', d.customers, 'Cuentas registradas', 'Users'))
    else cards.push(metric('Descuentos', value(s.discounts), 'En pedidos pagados', 'TicketPercent'))
  } else if (inv) {
    cards.push(
      metric('Artículos físicos', inv.count, 'Catálogo activo', 'Package', 'main'),
      metric('Agotados', inv.out, 'Requieren reposición', 'CircleAlert'),
      metric('Por agotarse', inv.low, 'Con stock bajo', 'Boxes'),
    )
  } else
    cards.push(
      metric('Suscriptores', d.subscribers, 'Con consentimiento', 'Mail', 'main'),
      metric('Carritos pendientes', d.drafts.length, 'Últimos 30 días como máximo', 'ShoppingCart'),
    )
  const stack = []
  if (d.recent)
    stack.push(`<section class="card"><h2>Por atender</h2>
    ${shortcut('orders', 'ShoppingBag', 'Pedidos abiertos', 'Pendientes o en entrega', d.pending)}
    ${inv ? shortcut('inventory/out', 'PackageX', 'Agotados', inv.low + ' con pocas existencias', inv.out) : ''}
    ${shortcut('wholesale', 'Handshake', 'Solicitudes de mayoreo', 'Pendientes de revisión', d.requests)}
    ${d.drafts ? shortcut('marketing', 'ShoppingCart', 'Carritos pendientes', 'Más de una hora sin pedido', d.drafts.length) : ''}</section>`)
  else if (inv) stack.push(inventory(d))
  else if (!s)
    stack.push(
      `<section class="card"><h2>Herramientas más usadas</h2>${hitTable(d.hits, 'tool')}</section>`,
    )
  const byProduct = s
    ? `<section class="card"><h2>Productos más vendidos</h2>${table(
        ['Producto', 'Uds.', 'Venta', ...('cost' in s ? ['Ganancia'] : [])],
        d.products
          .slice(0, section === 'reports' ? 100 : 6)
          .map((p) => [
            esc(p.name),
            p.qty,
            value(p.total),
            ...('cost' in s
              ? [p.cost == null ? 'Sin costo registrado' : value(p.total - p.cost)]
              : []),
          ]),
        'Aparecerán al confirmar el primer pago.',
      )}</section>`
    : ''
  const recent = d.recent
    ? `<section class="card"><div class="toolbar between"><h2>Pedidos recientes</h2><a class="link" href="#orders">Ver todos ${icon('ArrowRight', 15)}</a></div>${table(
        ['Folio', 'Cliente', 'Fecha', 'Estado', 'Total'],
        d.recent.map((o) => [
          order(o),
          esc(o.name),
          date(o.created),
          badge(o.state),
          value(o.total),
        ]),
        'Tus próximos pedidos aparecerán aquí.',
      )}</section>`
    : ''
  const details = []
  if (d.categories)
    details.push(
      `<section class="card"><h2>Ventas por categoría</h2>${table(
        ['Categoría', 'Venta'],
        d.categories.map((r) => [esc(r.name), value(r.total)]),
      )}</section>`,
    )
  if (d.hits)
    for (const [key, label] of [
      ['search', 'Búsquedas frecuentes'],
      ['tool', 'Herramientas más usadas'],
      ['download', 'Descargas'],
      ['product', 'Productos consultados'],
    ])
      details.push(`<section class="card"><h2>${label}</h2>${hitTable(d.hits, key)}</section>`)
  root.innerHTML = `<div class="metrics">${cards.join('')}</div>
    <div class="${s && stack.length ? 'split' : ''}">${s ? graph(d) : ''}${stack.join('')}</div>
    ${section === 'reports' ? byProduct + '<div class="two">' + details.join('') + '</div>' : recent && inv ? '<div class="split">' + recent + inventory(d) + '</div>' : recent || byProduct || (!inv ? details.slice(0, 1).join('') : '')}
    ${s ? '<p class="muted">Ventas del catálogo en MXN por fecha de pago · Hora de Ciudad de México. Las devoluciones y las cotizaciones de impresión quedan fuera del total.</p>' : ''}`
  bind(quick, '#exportStats', () =>
    csv('reporte-' + days, [
      ['Periodo', date(d.since), date(Date.now())],
      ...(s
        ? [
            ['Fecha', 'Pedidos', 'Ventas MXN'],
            ...d.graph.map((r) => [r.date, r.n, r.total / 100]),
            [],
            ['SKU', 'Nombre', 'Unidades', 'Neto MXN', ...('cost' in s ? ['Costo MXN'] : [])],
            ...d.products.map((r) => [
              r.sku,
              r.name,
              r.qty,
              r.total / 100,
              ...('cost' in s ? [r.cost == null ? '' : r.cost / 100] : []),
            ]),
          ]
        : []),
      ...(d.categories
        ? [[], ['Categoría', 'Neto MXN'], ...d.categories.map((x) => [x.name, x.total / 100])]
        : []),
      ...(d.hits
        ? [[], ['Actividad', 'Detalle', 'Cantidad'], ...d.hits.map((r) => [r.type, r.target, r.n])]
        : []),
    ]),
  )
}
async function customerPage(ctx) {
  const { api, root, quick, dialog } = ctx
  root.innerHTML =
    '<section class="card stack"><input type="search" placeholder="Buscar por nombre, correo, teléfono o identificador" aria-label="Buscar clientes"><div data-list></div></section>'
  quick.innerHTML = '<button class="btn" data-csv>Descargar CSV</button>'
  const input = root.querySelector('input'),
    list = root.querySelector('[data-list]')
  let rev = 0,
    users = [],
    timer
  async function load(offset = 0) {
    const ticket = ++rev
    const result = await api('customers/list', { search: input.value, offset })
    if (ticket !== rev) return
    users = offset ? [...users, ...result] : result
    list.innerHTML =
      table(
        ['Cliente', 'Contacto', 'Pedidos pagados', 'Compras', 'Última compra'],
        users.map((c) => [
          `<button class="link" data-person="${esc(c.id)}">${esc(c.name)}</button>`,
          esc(c.email) + '<br><small>' + esc(c.phone) + '</small>',
          c.orders,
          value(c.spent),
          date(c.last),
        ]),
        'No hay cuentas que coincidan.',
      ) + (result.length === 500 ? '<button class="btn" data-next>Ver más</button>' : '')
    bind(list, '[data-next]', () => load(users.length))
    bind(list, '[data-person]', async (btn) => {
      const { client, sales, prints, items } = await api('customers/detail', {
        id: btn.dataset.person,
      })
      const d = dialog(
        client.name,
        `<div class="stack"><p>${esc(client.email)} · ${esc(client.phone)}<br>Cliente desde ${date(client.created)}</p>
        <a class="btn" href="#wholesale/${encodeURIComponent(client.id)}">${icon('Handshake')} Ver mayoreo y tarifas</a>
        <h3>Compras frecuentes</h3>${table(
          ['Producto', 'Piezas'],
          items.map((x) => [esc(x.name), x.qty]),
        )}
        <h3>Pedidos de tienda</h3>${table(
          ['Folio', 'Fecha', 'Estado', 'Total'],
          sales.map((o) => [order(o), date(o.created), badge(o.state), value(o.total)]),
        )}
        <h3>Pedidos de impresión</h3>${table(
          ['Fecha', 'Folio', 'Estado', 'Importe'],
          prints.map((o) => [
            date(o.created),
            esc(o.id.slice(0, 8)),
            badge(o.state),
            value(o.total),
          ]),
        )}</div>`,
      )
      d.querySelectorAll('a').forEach((a) => (a.onclick = () => d.close()))
    })
  }
  bind(quick, '[data-csv]', () =>
    csv('clientes', [
      ['Nombre', 'Correo', 'Teléfono', 'Pedidos', 'Compras MXN'],
      ...users.map((c) => [c.name, c.email, c.phone, c.orders, c.spent / 100]),
    ]),
  )
  input.oninput = () => {
    clearTimeout(timer)
    timer = setTimeout(() => load(), 180)
  }
  await load()
}
export function reports(ctx) {
  return ctx.section === 'customers' ? customerPage(ctx) : dashboard(ctx)
}
