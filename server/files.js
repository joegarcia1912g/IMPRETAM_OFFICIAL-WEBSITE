import { expect, field, headers, json, hidden, RequestError } from './responses.js'
import { analyzeSTL } from '../web/src/shared/print-rate.js'

export const showFile = (f) => ({
  ...JSON.parse(f.info),
  id: f.id,
  created: f.created,
  bytes: f.bytes,
  locked: !!f.locked,
})

export async function files({ request, h, user, admin, url, id, action, bucket, post, q, list, uuid, now }) {
  if (!id && !post)
    return json(
      (await list('SELECT * FROM models WHERE user=? ORDER BY created DESC LIMIT 100', user)).map(
        showFile,
      ),
    )
  if (!id && post) {
    const bytes = +h.get('content-length')
    expect(bytes > 84 && bytes <= 30000084, 'La pieza debe tener entre 1 y 600 000 triángulos.')
    const { n, b } = await q(
      'SELECT count(*) n, coalesce(sum(bytes),0) b FROM models WHERE user=? AND locked=0',
      user,
    ).first()
    const stored = await q(
      'SELECT count(*) n, coalesce(sum(bytes),0) b FROM models WHERE user=?',
      user,
    ).first()
    expect(
      stored.n < 100 && stored.b + bytes <= 500000000,
      'Límite de archivos guardados. Contacta al taller para revisar tu espacio.',
    )
    expect(
      n < 45 && bytes + b <= 180000000,
      'Libera espacio eliminando modelos sin pedido en Mis archivos.',
    )
    const upload = await request.arrayBuffer()
    expect(upload.byteLength === bytes)
    let measurement
    try {
      measurement = analyzeSTL(upload)
    } catch (e) {
      throw new RequestError(e.message)
    }
    const meta = h.get('X-Model') ? new URLSearchParams(h.get('X-Model')) : url.searchParams
    const name = field(meta.get('name'), 88)
    const kind = field(meta.get('kind'), 30)
    const finish = field(meta.get('finish'), 210, false)
    const f = {
      id: uuid(),
      bytes,
      info: JSON.stringify({ ...measurement, name, kind, finish, nfc: meta.get('nfc') === '1' }),
      created: now,
    }
    await bucket.put('orders/' + f.id, upload, {
      httpMetadata: { contentType: 'application/octet-stream' },
    })
    try {
      await q(
        'INSERT INTO models(id,user,info,bytes,created) VALUES(?,?,?,?,?)',
        f.id,
        user,
        f.info,
        bytes,
        now,
      ).run()
    } catch (e) {
      await bucket.delete('orders/' + f.id)
      throw e
    }
    return json(showFile(f), 201)
  }
  const f = await q('SELECT * FROM models WHERE id=?', id).first()
  expect(f && (user === f.user || (admin && f.locked)), hidden, 404)
  if (post && action === 'remove') {
    expect(user === f.user && !f.locked, 'Este archivo pertenece a un pedido.', 409)
    const r = await q('DELETE FROM models WHERE id=? AND user=? AND locked=0', id, user).run()
    expect(r.meta.changes === 1, 'El modelo pertenece a un pedido.', 409)
    await bucket.delete('orders/' + id)
    return json({ ok: true })
  }
  expect(!post)
  const obj = await bucket.get('orders/' + id)
  expect(obj, hidden, 404)
  return new Response(obj.body, {
    headers: {
      ...headers,
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': 'attachment; filename="impretam.stl"',
    },
  })

}
