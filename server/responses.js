class RequestError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}
function expect(value, msg = 'Verifica los datos e intenta de nuevo.', code) {
  if (!value) throw new RequestError(msg, code)
}
function field(value, max = 90, required = true) {
  // eslint-disable-next-line no-control-regex -- Reject or replace C0 controls.
  const s = typeof value === 'string' ? value.trim().replace(/[\u0000-\u001f]/g, ' ') : ''
  expect((s || !required) && s.length <= max, 'Revisa los datos del pedido.')
  return s
}
function validId(s) {
  return (
    typeof s === 'string' && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(s)
  )
}
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex',
}
const json = (data, status = 200) => Response.json(data, { headers, status })
const hidden = 'No se encontró el pedido o el archivo.'

export { RequestError, expect, field, validId, headers, json, hidden }
