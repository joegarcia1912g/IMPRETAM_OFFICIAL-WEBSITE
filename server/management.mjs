import { expect, field } from './responses.js'
import { priceSheet, eligibleSkus } from './catalog.mjs'
import { defaultRules, tradeRules, specialPrices, wholesaleAction } from './wholesale.mjs'
import { packs, products } from '../web/src/shop/reseller-packs.js'
import { stats, customers } from './insights.mjs'
import { siteEditor } from './site-content.mjs'
import { marketing, mailReady } from './mail.mjs'

const permissions = {
  dashboard: ['sales', 'inventory', 'costs', 'promos'],
  orders: ['sales'],
  products: ['inventory'],
  inventory: ['inventory'],
  prices: ['costs'],
  categories: ['inventory'],
  designs: ['inventory'],
  customers: ['sales'],
  wholesale: ['sales'],
  coupons: ['promos'],
  appearance: ['promos'],
  marketing: ['promos'],
  reports: ['sales', 'costs', 'promos'],
  team: [],
  settings: [],
  history: [],
}
export const sectionsFor = (role) =>
  Object.keys(permissions).filter((key) => role === 'admin' || permissions[key].includes(role))
const q = (db, sql, ...args) => db.prepare(sql).bind(...args)
const rows = async (...args) => (await q(...args).all()).results
const config = async (db, key, fallback) =>
  JSON.parse(
    (await q(db, 'SELECT config FROM settings WHERE key=?', key).first('config')) || 'null',
  ) ?? fallback
async function set(db, key, value) {
  await q(
    db,
    'INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET config=excluded.config',
    key,
    JSON.stringify(value),
  ).run()
  return { ok: true }
}
async function trade(db, action, b, actor) {
  const admin = actor.role === 'admin'
  expect(
    admin || ['list', 'status'].includes(action),
    'Solo dirección puede aplicar cambios a mayoreo.',
    403,
  )
  if (action === 'rules') {
    expect(admin, 'Solo dirección puede cambiar los requisitos.', 403)
    const value = {}
    for (const key of Object.keys(defaultRules)) {
      expect(
        Number.isSafeInteger(b[key]) && b[key] > 0 && b[key] <= (key === 'days' ? 3650 : 99999999),
        'Revisa los requisitos.',
      )
      value[key] = b[key]
    }
    expect(
      value.starter <= value.monthly && value.monthly <= value.distributor,
      'Revisa los montos por nivel.',
    )
    return set(db, 'trade-rules', value)
  }
  if (action === 'packs') {
    expect(admin, 'Solo dirección puede editar los paquetes.', 403)
    expect(Array.isArray(b.packs) && b.packs.length === packs.length)
    const data = packs.map((p, i) => {
      const pack = b.packs[i]
      expect(
        pack && Number.isSafeInteger(pack.budget) && pack.budget > 0 && pack.budget < 1e7,
        'Revisa los presupuestos.',
      )
      const contents = {}
      for (const { sku } of products) {
        const qty = pack.contents?.[sku] ?? 0
        expect(Number.isInteger(qty) && qty >= 0 && qty <= 9999)
        if (qty) contents[sku] = qty
      }
      expect(Object.keys(contents).length, 'Cada paquete necesita por lo menos un producto.')
      return {
        id: p.id,
        title: field(pack.title, 60),
        description: field(pack.description, 120),
        hint: field(pack.hint, 220),
        budget: pack.budget,
        contents,
      }
    })
    return set(db, 'packs', data)
  }
  const sheet = await priceSheet(db)
  const skus = eligibleSkus(sheet)
  if (action === 'list') {
    const requests = await rows(
      db,
      `SELECT t.*, c.name,c.email FROM trade_requests t LEFT JOIN customers c ON c.id=t.account ORDER BY t.status='pending' DESC, t.created DESC LIMIT 150`,
    )
    return {
      requests,
      rules: await tradeRules(db),
      packs: await config(db, 'packs', packs),
      products,
      options: sheet.products
        .filter((p) => skus.has(p.sku))
        .map((p) => ({ sku: p.sku, name: p.name, wholesale: p.wholesaleMXN })),
    }
  }
  const account = field(b.account, 255)
  if (action === 'special') {
    expect(admin, 'Solo dirección puede negociar precios.', 403)
    const product = sheet.products.find((p) => p.sku === b.sku)
    expect(product && skus.has(b.sku), 'El producto debe tener precio mayorista.')
    if (b.price === null)
      await q(db, 'DELETE FROM trade_prices WHERE account=? AND sku=?', account, b.sku).run()
    else {
      const n = b.price
      expect(
        Number.isFinite(n) && n > 0 && n <= product.wholesaleMXN && Math.round(n * 100) / 100 === n,
        'El precio debe ser positivo y no exceder el de mayoreo.',
      )
      await q(
        db,
        `INSERT INTO trade_prices VALUES(?,?,?) ON CONFLICT(account,sku) DO UPDATE SET cents=excluded.cents`,
        account,
        b.sku,
        Math.round(n * 100),
      ).run()
    }
    return { ok: true }
  }
  if (action === 'void') {
    const line = await q(db, 'SELECT folio FROM wholesale_lines WHERE id=?', b.id).first()
    expect(
      !line?.folio?.startsWith('IMP-'),
      'Actualiza el pedido original para devolver una venta.',
    )
  }
  const data = await wholesaleAction(db, { ...b, account, action }, skus)
  if (['approve', 'revoke'].includes(action))
    await q(
      db,
      `INSERT INTO trade_requests(account,created,status) VALUES(?,?,?)
    ON CONFLICT(account) DO UPDATE SET status=excluded.status`,
      account,
      Date.now(),
      action === 'approve' ? 'approved' : 'revoked',
    ).run()
  return { ...data, special: Object.fromEntries(await specialPrices(db, account)) }
}
async function settings(db, action, b) {
  if (action === 'get')
    return {
      rates: await config(db, 'rates', {}),
      mailer: mailReady(),
      access: !!(
        process.env.ACCESS_TEAM &&
        process.env.ACCESS_AUD &&
        process.env.OFFICE_USERS &&
        process.env.OFFICE_ORIGIN
      ),
      google: !!process.env.IMPRETAM_GOOGLE_CLIENT_ID,
    }
  expect(action === 'save')
  const rates = await config(db, 'rates', {})
  for (const k of ['pla', 'petg', 'nfc', 'minimum', 'ship']) {
    const n = b[k]
    expect(Number.isFinite(n) && n >= 0 && n <= 100000, 'Revisa las tarifas.')
    rates[k] = Math.round(n * 100) / 100
  }
  expect(
    rates.minimum >= 15 && rates.pla > 0 && rates.petg > 0,
    'Mínimo de $15 y materiales con precio positivo.',
  )
  return set(db, 'rates', rates)
}
async function team(db, action, b, actor) {
  const initial = JSON.parse(process.env.OFFICE_USERS || '{}')
  if (action === 'list') {
    const people = new Map(
      Object.entries(initial).map(([email, role]) => [
        email,
        { email, role, enabled: 1, owner: role === 'admin' },
      ]),
    )
    for (const member of await rows(db, 'SELECT * FROM panel_team ORDER BY email'))
      if (!people.get(member.email)?.owner) people.set(member.email, member)
    return [...people.values()]
  }
  expect(action === 'save')
  const email = field(b.email, 254).toLowerCase()
  expect(
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email !== actor.email && initial[email] !== 'admin',
    'Usa un correo válido distinto al del administrador principal.',
  )
  expect(
    ['admin', 'inventory', 'costs', 'sales', 'promos'].includes(b.role) &&
      typeof b.enabled === 'boolean',
  )
  await q(
    db,
    `INSERT INTO panel_team VALUES(?,?,?,?) ON CONFLICT(email) DO UPDATE SET
    role=excluded.role, enabled=excluded.enabled, updated=excluded.updated`,
    email,
    b.role,
    +b.enabled,
    Date.now(),
  ).run()
  return { ok: true }
}

export async function manage(db, scope, action, b, actor) {
  const available = sectionsFor(actor.role)
  expect(available.length, 'Acceso denegado.', 403)
  if (scope === 'user' && action === 'me') return { ...actor, sections: available }
  const section =
    {
      sales: ['saveCoupon', 'coupons'].includes(action) ? 'coupons' : 'orders',
      reports: 'dashboard',
      site: 'appearance',
    }[scope] || scope
  const special =
    scope === 'products' &&
    (actor.role === 'costs' || (actor.role === 'promos' && action === 'upload'))
  expect(available.includes(section) || special, 'No tienes permiso para esta sección.', 403)
  let result
  switch (scope) {
    case 'products':
      result = await (await import('./products.mjs')).productAdmin(db, action, b, actor)
      break
    case 'sales':
      result = await (await import('./sales.mjs')).salesAdmin(db, action, b, actor)
      break
    case 'reports':
      return stats(db, b, actor.role)
    case 'customers':
      return customers(db, action, b)
    case 'site':
      result = await siteEditor(db, action, b, actor)
      break
    case 'wholesale':
      result = await trade(db, action, b, actor)
      break
    case 'team':
      result = await team(db, action, b, actor)
      break
    case 'settings':
      if (action === 'backup') {
        expect(actor.local && actor.role === 'admin', 'Se requiere el panel local.', 403)
        expect(b.confirmed === true, 'Confirma la copia privada.')
        result = await db.snapshot()
      } else result = await settings(db, action, b)
      break
    case 'marketing':
      result = await marketing(db, action, b)
      break
    case 'history':
      return rows(db, 'SELECT * FROM panel_events ORDER BY id DESC LIMIT 250')
    default:
      expect(false, 'Módulo desconocido.', 404)
  }
  if (!['list', 'get', 'detail', 'status', 'coupons', 'drafts', 'download'].includes(action)) {
    const target = String(
      b.sku ||
        b.id ||
        b.account ||
        b.email ||
        b.code ||
        b.meta?.id ||
        b.meta?.name ||
        b.changes?.map((x) => x.sku).join(', ') ||
        result?.id ||
        '',
    ).slice(0, 220)
    await q(
      db,
      'INSERT INTO panel_events(actor,operation,target,created) VALUES (?,?,?,?)',
      actor.email,
      scope + '/' + action,
      target,
      Date.now(),
    ).run()
  }
  return result
}
