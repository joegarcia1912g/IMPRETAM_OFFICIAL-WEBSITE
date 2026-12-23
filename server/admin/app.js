import { icon, esc, money, toast, confirm, dialog, bind } from './ui.js'

const $ = (s) => document.querySelector(s)
const menu = [
  ['dashboard', 'Resumen', 'LayoutDashboard', 'General', 'Tu tienda de un vistazo'],
  ['orders', 'Pedidos', 'ShoppingBag', '', 'Ventas en línea, mostrador y WhatsApp'],
  ['products', 'Productos', 'Package', 'Catálogo', 'Fichas, variantes e imágenes de la tienda'],
  ['inventory', 'Inventario', 'Boxes', '', 'Control de existencias y alertas'],
  ['prices', 'Precios y costos', 'Tags', '', 'Precios públicos, mayoreo y márgenes'],
  ['categories', 'Categorías', 'Shapes', '', 'Orden y visibilidad en la tienda'],
  ['designs', 'Diseños 3D', 'Box', '', 'Archivos digitales y carga por lote'],
  ['customers', 'Clientes', 'Users', 'Relaciones', 'Historial y datos de tus compradores'],
  ['wholesale', 'Mayoreo', 'Handshake', '', 'Requisitos, solicitudes y paquetes para reventa'],
  [
    'coupons',
    'Promociones',
    'TicketPercent',
    'Tienda en línea',
    'Descuentos y códigos promocionales',
  ],
  ['appearance', 'Personalizar sitio', 'PanelsTopLeft', '', 'Contenido de la página de inicio'],
  ['marketing', 'Marketing', 'Mail', '', 'Campañas, suscriptores y avisos de disponibilidad'],
  ['reports', 'Estadísticas', 'ChartColumn', '', 'Resultados y tendencias del negocio'],
  ['team', 'Equipo', 'UserRoundCog', 'Administración', 'Responsabilidades y permisos de acceso'],
  ['history', 'Actividad', 'History', '', 'Registro de cambios en el panel'],
  ['settings', 'Configuración', 'Settings', '', 'Tarifas y conexiones'],
]
const labels = {
  admin: 'Dirección',
  inventory: 'Almacén',
  sales: 'Ventas',
  promos: 'Marketing',
  costs: 'Precios y costos',
}
const local = location.pathname === '/'
if (local && /^#[0-9a-f]{64}$/.test(location.hash)) {
  sessionStorage.setItem('manager', location.hash.slice(1))
  history.replaceState(null, '', '/')
}
async function api(path, data = {}, meta = {}) {
  const upload = data instanceof Blob
  const headers = {
    'X-Impretam': 'panel',
    'Content-Type': upload ? 'application/octet-stream' : 'application/json',
  }
  if (upload) headers['X-Metadata'] = encodeURIComponent(JSON.stringify(meta))
  if (local) headers.Authorization = 'Bearer ' + (sessionStorage.getItem('manager') || '')
  const res = await fetch('/panel/manage/' + path, {
    method: 'POST',
    headers,
    body: upload ? data : JSON.stringify(data),
    redirect: 'error',
    cache: 'no-store',
  })
  if (!res.headers.get('content-type')?.includes('application/json')) {
    if (res.ok) return res.blob()
    throw Error('No se pudo acceder al panel.')
  }
  const result = await res.json()
  if (!res.ok) throw Error(result.error || 'No se pudo guardar el cambio.')
  return result
}
const moduleFor = {
  orders: 'sales',
  coupons: 'sales',
  products: 'products',
  designs: 'products',
  inventory: 'products',
  categories: 'products',
  prices: 'products',
  dashboard: 'reports',
  reports: 'reports',
  customers: 'reports',
  appearance: 'customize',
  marketing: 'marketing',
  team: 'business',
  settings: 'business',
  history: 'business',
  wholesale: 'business',
}
const drawer = (open) => {
  document.body.classList.toggle('open', open)
  $('#veil').hidden = !open
}
const refresh = () => render().catch((err) => toast(err.message))
function navigate(section, key = '') {
  const next = '#' + section + (key ? '/' + encodeURIComponent(key) : '')
  if (location.hash === next) return refresh()
  location.hash = next
}
let actor,
  links,
  version = 0
async function render() {
  const stamp = ++version
  drawer(false)
  $('#sheet').close()
  const [anchor, k] = location.hash.slice(1).split('/')
  const [section, title, , , hint] = links.find((i) => i[0] === anchor) || links[0]
  document.title = title + ' · IMPRETAM'
  for (const a of $('#nav').querySelectorAll('a'))
    a.setAttribute('aria-current', a.hash === '#' + section ? 'page' : 'false')
  $('#heading').innerHTML =
    `<div><h1>${title}</h1><p>${hint}</p></div><div id="quick" class="toolbar"></div>`
  const root = document.createElement('div')
  root.className = 'page ' + section
  $('#content').replaceChildren(root)
  root.innerHTML = '<div class="loading" role="status">Cargando…</div>'
  const key = decodeURIComponent(k || '')
  const ctx = {
    root,
    key,
    section,
    actor,
    api,
    esc,
    money,
    toast,
    navigate,
    dialog,
    confirm,
    icon,
    refresh,
    quick: $('#quick'),
  }
  try {
    const module = moduleFor[section],
      view = await import('./' + module + '.js')
    if (stamp !== version) return
    await view[module](ctx)
    if (stamp === version) window.scrollTo(0, 0)
  } catch (error) {
    root.innerHTML = `<div class="card"><h2>No se pudo abrir la sección</h2><p>${esc(error.message)}</p><button class="btn retry">Reintentar</button></div>`
    root.querySelector('.retry').onclick = refresh
  }
}
function search() {
  const d = dialog(
    'Ir a una sección',
    `<input id="lookup" type="search" placeholder="Buscar en el panel" aria-label="Buscar una sección"><div class="stack"></div>`,
  )
  const field = d.querySelector('input')
  field.oninput = () => {
    const normalize = (v) => v.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    d.querySelector('.stack').innerHTML = links
      .filter((i) => normalize(i.join(' ')).includes(normalize(field.value)))
      .map(
        ([id, label, glyph]) =>
          `<a class="rowlink" href="#${id}">${icon(glyph)} ${label} ${icon('ArrowRight', 16)}</a>`,
      )
      .join('')
    d.querySelectorAll('a').forEach((a) => (a.onclick = () => d.close()))
  }
  field.onkeydown = (e) => {
    if (e.key === 'Enter') d.querySelector('a')?.click()
  }
  field.oninput()
  field.focus()
}
function theme(dark) {
  document.documentElement.classList.toggle('dark', dark)
  $('#theme').innerHTML = icon(dark ? 'Sun' : 'Moon', 20)
  localStorage.setItem('impretamAdminTheme', dark ? 'dark' : 'light')
}
async function init() {
  actor = await api('user/me')
  links = menu.filter(([key]) => actor.sections.includes(key))
  let group = ''
  $('#nav').innerHTML = menu
    .map(([key, label, glyph, g]) => {
      if (g) group = g
      if (!actor.sections.includes(key)) return ''
      const heading = group ? '<small>' + group + '</small>' : ''
      group = ''
      return heading + `<a href="#${key}">${icon(glyph, 19)}${label}</a>`
    })
    .join('')
  $('#who').innerHTML =
    `<span class="avatar">${esc(actor.email[0].toUpperCase())}</span><div><b>${labels[actor.role]}</b><small title="${esc(actor.email)}">${esc(actor.email)}</small></div><button class="icon" aria-label="Salir">${icon('LogOut')}</button>`
  $('#who button').onclick = () => {
    if (local) {
      sessionStorage.removeItem('manager')
      location.replace('/')
    } else location.assign('/cdn-cgi/access/logout')
  }
  $('#shop').href = local ? actor.preview + '#tienda' : '/#tienda'
  if (local && !actor.preview) $('#shop').hidden = true
  $('#shop').innerHTML = icon('Store', 17) + '<span>Ver tienda</span>' + icon('ArrowUpRight', 15)
  $('#hamb').innerHTML = icon('Menu', 22)
  $('#hamb').onclick = () => drawer(true)
  $('#veil').onclick = () => drawer(false)
  $('#find').innerHTML = icon('Search') + '<span>Buscar sección</span><kbd>Ctrl K</kbd>'
  $('#find').onclick = search
  $('#theme').onclick = () => theme(!document.documentElement.classList.contains('dark'))
  theme(localStorage.getItem('impretamAdminTheme') === 'dark')
  $('#refresh').innerHTML = icon('RefreshCw')
  $('#refresh').onclick = refresh
  $('#nav').onclick = () => drawer(false)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') drawer(false)
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      if (!$('#sheet').open) search()
    }
  })
  window.addEventListener('hashchange', refresh)
  await render()
}
window.addEventListener('unhandledrejection', (e) =>
  toast(e.reason?.message || 'La operación no pudo completarse.'),
)
init().catch((e) => {
  $('#content').innerHTML =
    `<div class="card"><h1>Acceso privado</h1><p>${esc(e.message)}</p><p>${local ? 'Abre Administrar IMPRETAM.cmd en el equipo del taller.' : 'Entra con tu cuenta de trabajo autorizada.'}</p></div>`
})
