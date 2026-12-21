import { showFile } from './files.js'
import { expect, field, validId, json, hidden, RequestError } from './responses.js'
import { amount, colors } from '../web/src/shared/tariff.js'
import { initiate, verify } from './payments.js'

function unpack(o) {
  return { ...o, details: JSON.parse(o.details), pay: o.pay ? JSON.parse(o.pay) : null }
}
function showOrder(o) {
  const { id, details, created, state, total, provider } = o
  return { id, details, created, state, total, provider }
}

export async function orders({ env, user, admin, url, resource, id, action, db, post, q, list, uuid, now, payload, providers, loadRates }) {
  expect(resource === 'orders', hidden, 404)
  if (!id && !post) {
    const all = url.searchParams.get('all') === '1'
    expect(!all || admin, 'Solo el taller puede ver todos los pedidos.', 403)
    const rows = await list(
      'SELECT * FROM orders ' + (all ? '' : 'WHERE user=? ') + 'ORDER BY created DESC LIMIT 100',
      ...(all ? [] : [user]),
    )
    return json(rows.map((o) => showOrder(unpack(o))))
  }
  if (!id && post) {
    const p = await payload()
    expect(validId(p.ticket) && ['mp', 'stripe'].includes(p.provider))
    const previous = await q('SELECT * FROM orders WHERE user=? AND ticket=?', user, p.ticket).first()
    if (previous) return json(showOrder(unpack(previous)))
    const rates = await loadRates()
    const test = !rates.active
    expect(
      p.test === test && (test || providers[p.provider]),
      'El estado de la tienda cambió. Actualiza la página.',
      409,
    )
    expect(Array.isArray(p.lines) && p.lines.length > 0 && p.lines.length <= 12)
    const items = []
    for (const l of p.lines) {
      expect(
        l &&
          validId(l.id) &&
          Number.isInteger(l.qty) &&
          l.qty > 0 &&
          l.qty <= 50 &&
          ['PLA', 'PETG'].includes(l.mat) &&
          colors.includes(l.color),
      )
      const row = await q('SELECT * FROM models WHERE user=? AND id=?', user, l.id).first()
      expect(row, 'Vuelve a cargar la pieza que falta en el carrito.', 409)
      items.push({ ...showFile(row), qty: l.qty, color: l.color, mat: l.mat })
    }
    const { mode } = p
    expect(mode === 'envio' || mode === 'recoger')
    const { total, ship } = amount(items, mode, rates)
    expect(
      Number.isSafeInteger(total) && total > 0 && total === p.total,
      'El total cambió. Revisa el carrito antes de continuar.',
      409,
    )
    const phone = field(p.phone, 22).replace(/[\s()+-]/g, '')
    expect(/^(52)?\d{10}$/.test(phone), 'Escribe los 10 dígitos de tu celular.')
    const delivery = mode === 'envio'
    const details = {
      name: field(p.name, 70),
      phone,
      mode,
      address: delivery ? field(p.address, 220) : '',
      cp: delivery ? field(p.cp, 5) : '',
      note: field(p.note, 300, false),
      items,
      ship,
      rates,
    }
    expect(!delivery || /^\d{5}$/.test(details.cp), 'Revisa el código postal.')
    const key = uuid()
    const state = test ? 'demo' : 'pending'
    const ids = [...new Set(items.map((i) => i.id))]
    const search = 'user=? AND id IN (' + ids.map(() => '?').join(',') + ')'
    await db.batch([
      q(
        'UPDATE models SET locked=1 WHERE ' +
          search +
          ' AND (SELECT count(*) FROM models WHERE ' +
          search +
          ')=?',
        user,
        ...ids,
        user,
        ...ids,
        ids.length,
      ),
      q(
        'INSERT INTO orders(id,user,ticket,created,details,total,state,provider) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM models WHERE ' +
          search +
          ')=? ON CONFLICT(user,ticket) DO NOTHING',
        key,
        user,
        p.ticket,
        now,
        JSON.stringify(details),
        total,
        state,
        p.provider,
        user,
        ...ids,
        ids.length,
      ),
    ])
    const saved = await q('SELECT * FROM orders WHERE user=? AND ticket=?', user, p.ticket).first()
    expect(saved, 'Un modelo del carrito ya no está disponible.', 409)
    return json(showOrder(unpack(saved)), 201)
  }
  const raw = await q('SELECT * FROM orders WHERE id=?', id).first()
  expect(raw && (raw.user === user || admin), hidden, 404)
  const order = unpack(raw)
  if (!post) return json(showOrder(order))
  if (action === 'pay' || action === 'verify') {
    expect(
      order.state === 'pending' && providers[order.provider],
      'Este pedido no está pendiente de pago.',
      409,
    )
    if (action === 'pay') {
      expect(order.user === user, 'Solo el comprador puede iniciar el pago.', 403)
      if (order.pay?.url) return json({ url: order.pay.url })
      const hold = JSON.stringify({ inProgress: now })
      expect(
        !order.pay?.inProgress || now - order.pay.inProgress > 90000,
        'Estamos preparando el pago. Intenta de nuevo en un momento.',
        409,
      )
      const lock = await q(
        "UPDATE orders SET pay=? WHERE id=? AND state='pending' AND pay IS ?",
        hold,
        id,
        raw.pay,
      ).run()
      expect(lock.meta.changes === 1, 'Ya se está preparando el pago.', 409)
      let payment
      try {
        payment = await initiate(order, env, url.origin)
      } catch {
        await q('UPDATE orders SET pay=NULL WHERE id=? AND pay=?', id, hold).run()
        throw new RequestError('El proveedor no pudo abrir el pago. Tu pedido sigue pendiente.', 502)
      }
      const upd = await q(
        'UPDATE orders SET pay=? WHERE id=? AND pay=?',
        JSON.stringify(payment),
        id,
        hold,
      ).run()
      expect(upd.meta.changes === 1, 'Revisa el estado de tu pedido.', 409)
      return json({ url: payment.url })
    }
    if (order.pay?.url) {
      let receipt
      try {
        receipt = await verify(order, env)
      } catch {
        throw new RequestError('El proveedor aún no pudo confirmar el pago.', 502)
      }
      if (receipt) {
        const next = order.pay.test ? 'demo' : 'paid'
        await q(
          "UPDATE orders SET receipt=?,state=? WHERE id=? AND state='pending'",
          String(receipt),
          next,
          id,
        ).run()
        order.state = next
      }
    }
  } else if (action === 'status') {
    expect(admin, 'Solo el taller puede actualizar el pedido.', 403)
    const next = {
      paid: 'printing',
      printing: 'ready',
      ready: order.details.mode === 'envio' ? 'sent' : 'done',
      sent: 'done',
    }[order.state]
    expect(next && next === (await payload()).state, 'No se puede realizar este cambio.', 409)
    await q('UPDATE orders SET state=? WHERE id=? AND state=?', next, id, order.state).run()
    order.state = next
  } else throw new RequestError(hidden, 404)
  return json(showOrder(order))

}
