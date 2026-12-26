import { businessPhone } from '../web/src/shared/contact.js'
import { expect, field, json } from './responses.js'

export const defaults = {
  title: 'Herramientas 3D',
  subtitle: 'Personaliza y descarga gratis en STL o 3MF. También imprimimos en México.',
  announcement: '',
  accent: '#6542e9',
  phone: businessPhone,
  instagram: '',
  facebook: '',
  logo: '',
  sections: ['banners', 'intro', 'shop', 'tools'],
  categories: [],
  slides: [],
  faq: [],
  shipping: '',
  returns: '',
}
function clean(x) {
  expect(x && typeof x === 'object')
  const copy = {}
  for (const key of [
    'title',
    'subtitle',
    'announcement',
    'accent',
    'phone',
    'instagram',
    'facebook',
    'shipping',
    'returns',
  ])
    copy[key] = field(
      x[key],
      ['shipping', 'returns'].includes(key) ? 4000 : key === 'title' ? 95 : 320,
      ['title', 'accent', 'phone'].includes(key),
    )
  expect(/^#[0-9a-f]{6}$/i.test(copy.accent), 'Selecciona un color.')
  expect(/^\d{10,15}$/.test(copy.phone), 'Escribe el número con código de país, sin espacios.')
  for (const network of ['instagram', 'facebook'])
    expect(
      !copy[network] ||
        new RegExp('^https://(www\\.)?' + network + '\\.com/[^\\s]+$', 'i').test(copy[network]),
      'Verifica el enlace de ' + network + '.',
    )
  const image = (url) => {
    expect(
      typeof url === 'string' && (!url || /^\/api\/product-photo\/[\w-]{1,100}$/.test(url)),
      'Elige una imagen subida al panel.',
    )
    return url
  }
  copy.logo = image(x.logo)
  expect(
    Array.isArray(x.sections) &&
      x.sections.length > 0 &&
      x.sections.every((k) => defaults.sections.includes(k)),
    'Activa al menos una sección de inicio.',
  )
  copy.sections = [...new Set(x.sections)]
  expect(
    Array.isArray(x.categories) &&
      x.categories.length <= 100 &&
      x.categories.every((c) => typeof c === 'string' && /^[\w-]{1,90}$/.test(c)),
  )
  copy.categories = [...new Set(x.categories)]
  expect(
    Array.isArray(x.slides) && x.slides.length <= 10 && Array.isArray(x.faq) && x.faq.length <= 30,
  )
  copy.slides = x.slides.map((s) => {
    expect(
      s && typeof s.href === 'string' && /^#[\p{L}0-9_./%-]{1,160}$/u.test(s.href),
      'El botón del banner debe apuntar a una sección, por ejemplo #tienda.',
    )
    return {
      title: field(s.title, 100),
      subtitle: field(s.subtitle, 240, false),
      label: field(s.label, 45),
      href: s.href,
      image: image(s.image),
    }
  })
  copy.faq = x.faq.map((s) => ({
    question: field(s?.question, 180),
    answer: field(s?.answer, 1800),
  }))
  return copy
}
const latest = async (db, live = false) =>
  db
    .prepare(
      'SELECT * FROM site_edits ' + (live ? 'WHERE published=1 ' : '') + 'ORDER BY id DESC LIMIT 1',
    )
    .first()
export async function siteEditor(db, action, body, actor) {
  const current = await latest(db)
  if (action === 'save' || action === 'publish' || action === 'restore') {
    let config = body.content
    if (action === 'restore') {
      const old = await db.prepare('SELECT config FROM site_edits WHERE id=?').bind(body.id).first()
      expect(old, 'No existe esa versión.', 404)
      config = JSON.parse(old.config)
    }
    expect(Number.isSafeInteger(body.revision))
    const result = await db
      .prepare(
        `INSERT INTO site_edits(config,actor,created,published)
      SELECT ?,?,?,? WHERE (SELECT coalesce(max(id),0) FROM site_edits)=?`,
      )
      .bind(
        JSON.stringify(clean(config)),
        actor.email,
        Date.now(),
        +(action === 'publish'),
        body.revision,
      )
      .run()
    expect(
      result.meta.changes === 1,
      'Otra persona editó la página. Recarga y revisa los cambios.',
      409,
    )
    return { revision: result.meta.last_row_id }
  }
  expect(action === 'get')
  const { siteProducts } = await import('./products.mjs')
  const { categories } = await siteProducts(db)
  const history = (
    await db
      .prepare('SELECT id,actor,created,published FROM site_edits ORDER BY id DESC LIMIT 30')
      .all()
  ).results
  return {
    revision: current?.id || 0,
    live: (await latest(db, true))?.id || 0,
    content: current ? JSON.parse(current.config) : defaults,
    history,
    categories,
  }
}
export async function publicSite(db) {
  const row = await latest(db, true)
  const { publishedPromotions } = await import('./sales.mjs')
  const pack = await db.prepare("SELECT config FROM settings WHERE key='packs'").first()
  return json({
    content: row ? JSON.parse(row.config) : null,
    promotions: await publishedPromotions(db),
    packs: pack ? JSON.parse(pack.config) : null,
  })
}
