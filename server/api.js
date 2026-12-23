import { starter } from '../web/src/shared/tariff.js'
import { RequestError, expect, validId, json } from './responses.js'
import { files } from './files.js'
import { orders } from './orders.js'
import { catalogView } from './catalog.mjs'
import { subscribe } from './newsletter.mjs'

const login = 'Recarga el taller para renovar tu sesión.'
export async function shopApi(request, env) {
  try {
    const h = request.headers,
      user = h.get('oai-authenticated-user-id'),
      email = h.get('oai-authenticated-user-email')
    expect(user && email, login, 401)
    const admin = email.trim().toLowerCase() === env.SHOP_OWNER?.trim().toLowerCase()
    const url = new URL(request.url)
    const segments = url.pathname.split('/')
    const [, prefix, resource, id, action] = segments
    expect(
      prefix === 'api' && segments.length <= 5 && segments.slice(1).every(Boolean),
      'Ruta incorrecta.',
      404,
    )
    const { DB: db, BUCKET: bucket } = env
    expect(db && bucket, 'La tienda aún no está disponible.', 503)
    const post = request.method === 'POST'
    expect(request.method === 'GET' || post, 'Método no disponible.', 405)
    expect((!id || validId(id)) && h.get('X-Impretam') === '1', 'Solicitud incorrecta.')
    if (post) expect(h.get('Origin') === url.origin, 'Sesión no válida.', 403)
    if (id) {
      const actions = { orders: ['pay', 'verify', 'status'], files: ['remove'] }
      expect(
        Object.hasOwn(actions, resource) && (post ? actions[resource].includes(action) : !action),
        'Ruta incorrecta.',
        404,
      )
    }
    const q = (sql, ...args) => (args.length ? db.prepare(sql).bind(...args) : db.prepare(sql))
    const list = async (...args) => (await q(...args).all()).results
    const uuid = () => crypto.randomUUID()
    const now = Date.now()
    const payload = async () => {
      expect(+h.get('content-length') < 60000, 'Solicitud demasiado grande.')
      const s = await request.text()
      expect(s.length < 60000, 'Solicitud demasiado grande.')
      try {
        const value = JSON.parse(s)
        expect(value && typeof value === 'object' && !Array.isArray(value))
        return value
      } catch {
        throw new RequestError('Datos incompletos.')
      }
    }
    const providers = { mp: !!env.MP_ACCESS_TOKEN, stripe: !!env.STRIPE_SECRET_KEY }
    const loadRates = async () => {
      const s = await q("SELECT config FROM settings WHERE key='rates'").first()
      return s ? JSON.parse(s.config) : starter
    }
    if (resource === 'catalog' && !id && !post) return json(await catalogView(db, user))
    if (resource === 'newsletter' && !id && post) return json(await subscribe(db, await payload()))
    if (resource === 'shop' && !id) {
      if (post) {
        expect(admin, 'Solo el taller puede cambiar las tarifas.', 403)
        const input = await payload(),
          prices = { active: input.active === true }
        for (const k of ['pla', 'petg', 'minimum', 'nfc', 'ship']) {
          const val = input[k]
          expect(Number.isFinite(val) && val >= 0 && val <= 100000, 'Revisa los importes.')
          prices[k] = Math.round(val * 100) / 100
        }
        expect(
          prices.pla > 0 && prices.petg > 0 && prices.minimum >= 15,
          'Define las dos tarifas y un mínimo de al menos $15.',
        )
        expect(
          !prices.active || providers.mp || providers.stripe,
          'Conecta una cuenta de pago antes de activar los cobros.',
        )
        await q(
          "INSERT INTO settings(key,config) VALUES('rates',?) ON CONFLICT(key) DO UPDATE SET config=excluded.config",
          JSON.stringify(prices),
        ).run()
      }
      return json({
        admin,
        providers,
        rates: await loadRates(),
        account: user,
        customer: env.customer || null,
      })
    }
    const context = { user, admin, url, id, action, post, q, list, uuid, now }
    if (resource === 'files') return await files({ ...context, request, h, bucket })
    return await orders({ ...context, env, resource, db, payload, providers, loadRates })
  } catch (e) {
    return json(
      {
        error:
          e instanceof RequestError
            ? e.message
            : 'No se pudo completar la operación. Intenta de nuevo.',
      },
      e instanceof RequestError ? e.status : 500,
    )
  }
}
