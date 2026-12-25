import assert from 'node:assert/strict'
import { businessRequest } from '../src/shop/business-request.js'

const id = '01abcdef'.repeat(8)
const quote = { kind: 'quote', note: '12 llaveros con logotipo' }
const account = { kind: 'account', name: 'Lilí', volume: '8 al mes', note: 'Filamento PLA' }
const reseller = {
  kind: 'reseller', pack: 'Inicio', budget: '$1,500 MXN',
  contents: ['6 × Nave', '2 × Luma'],
}

function request(input) {
  const { message, href } = businessRequest(input)
  const url = new URL(href)
  assert.equal(url.origin, 'https://wa.me')
  assert.equal(url.pathname, '/528333408506')
  assert.equal(url.hash, '')
  assert.deepEqual([...url.searchParams], [['text', message]])
  assert.match(message, /disponibilidad/)
  assert.match(message, /precio final/)
  assert.match(message, /envío/)
  assert.ok(message.length <= 1600 && href.length <= 6000)
  return message
}

const special = 'Muñoz & Cía. #9 + 40%? "O´Neil" &x=2 👋'
const details = request({ ...quote, business: special, city: 'Ciudad de México', postal: '01000' })
assert.ok(details.includes(special))
assert.ok(details.includes('01000'))
assert.ok(details.includes(quote.note))
assert.match(request({ ...quote, note: '  12\n\n  piezas\t en PLA   ' }), /12 piezas en PLA\n/)
assert.match(request({ ...account, account: id }), /solicitar acceso a mayoreo/)
assert.ok(request({ ...account, account: id, volume: 50 }).includes(id))
assert.ok(!request(account).includes('Identificador'))
for (const invalid of ['clave-externa', 'Z'.repeat(64), id + 'a', id.slice(1), [id], null])
  assert.equal(request({ ...account, account: invalid }), request(account))
for (const input of [quote, reseller]) {
  const extras = { account: id, email: 'privado@example.test', wholesaleMXN: 1431, password: 'privada' }
  assert.equal(request({ ...input, ...extras }), request(input))
}
assert.equal(request({ ...quote, ...reseller, ...quote, budget: 'privado' }), request(quote))
const order = request({ ...reseller, channel: 'Tienda física', budget: 2000 })
for (const value of [...reseller.contents, 'Tienda física', '2000', 'Inicio']) assert.ok(order.includes(value))

assert.throws(() => businessRequest())
for (const kind of ['__proto__', 'constructor', 'toString', 'otro', ['quote']])
  assert.throws(() => businessRequest({ ...quote, kind }))
for (const [input, required] of [
  [quote, ['note']], [account, ['name', 'volume', 'note']], [reseller, ['pack', 'budget', 'contents']],
]) {
  for (const key of required)
    for (const missing of [undefined, ' \n\t', '\u200b', null, {}])
      assert.throws(() => businessRequest({ ...input, [key]: missing }))
}
for (const postal of ['0123', '123456', '12a34', '01 00', '１２３４５', 12345])
  assert.throws(() => businessRequest({ ...quote, postal }), /postal/)
for (const contents of [[], [''], [null], [{ wholesaleMXN: 1 }], new Array(2), Array(21).fill('X'), ['x'.repeat(121)]])
  assert.throws(() => businessRequest({ ...reseller, contents }))
for (const budget of [-1, NaN, Infinity]) assert.throws(() => businessRequest({ ...reseller, budget }))
for (const [key, max] of Object.entries({
  name: 80, business: 100, city: 100, note: 500, volume: 80, channel: 80, pack: 100, budget: 80,
})) {
  request({ ...reseller, [key]: 'a'.repeat(max) })
  assert.throws(() => businessRequest({ ...reseller, [key]: 'a'.repeat(max + 1) }))
}
for (const note of ['x\u0000', 'a\u202e', 'b\ud801'])
  assert.throws(() => businessRequest({ ...quote, note }))
assert.throws(() => businessRequest({ ...reseller, contents: Array(20).fill('A'.repeat(100)) }), /Acorta/)
assert.throws(() => businessRequest({ ...reseller, contents: Array(10).fill('🌎'.repeat(50)) }), /Acorta/)
console.log('✓ Solicitudes comerciales · campos, validación, privacidad, codificación y límites')
