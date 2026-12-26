import assert from 'node:assert/strict'
import { packs, products, packSelection, appendPack } from '../src/shop/reseller-packs.js'
import { catalogSummary, catalogLines } from '../src/catalog/cart-lines.js'
import { businessRequest } from '../src/shop/business-request.js'

assert.equal(products.length,7)
assert.equal(new Set(products.map(p=>p.sku)).size,products.length)
assert.deepEqual(packs.map(p=>p.budget),[1000,3000,6000])
const unset = packSelection(packs[0].contents, null, true)
assert.equal(unset.budget, null)
assert.throws(() => packSelection(packs[0].contents, null))
assert.throws(() => packSelection(packs[0].contents, -1, true))
const inquiry = { kind: 'reseller', pack: packs[0].title, contents: unset.contents }
assert.doesNotMatch(businessRequest(inquiry, true).message, /Presupuesto|MXN/)
assert.throws(() => businessRequest(inquiry))
const existing=[{name:'Archivo',sku:'LLAVERO-PIXEL-STL',digital:true,qty:1}]
for (const [index,pack] of packs.entries()) {
  const selection=packSelection(pack.contents,pack.budget)
  assert.equal(selection.quantity,[12,8,40][index])
  assert.equal(selection.rows.length,Object.keys(pack.contents).length)
  assert(selection.rows.every(row=>!row.digital && !row.sku.endsWith('-STL')))
  assert.deepEqual(catalogLines(selection.rows),selection.rows)
  const cart=appendPack(existing,selection)
  assert.equal(cart.length,1+selection.rows.length)
  assert.equal(appendPack(cart,selection)[1].qty,selection.rows[0].qty*2)
  assert.equal(catalogSummary(selection.rows,()=>({priceMXN:null})).unknown,selection.rows.length)
  assert.equal(catalogSummary(selection.rows,()=>({priceMXN:10})).subtotal,selection.quantity*1000)
  const {message}=businessRequest({kind:'reseller',pack:pack.title,budget:pack.budget+' MXN',contents:selection.contents})
  assert(message.includes(pack.title) && message.includes(pack.budget+' MXN'))
  for(const row of selection.rows) assert(message.includes(row.sku) && message.includes(row.qty+' × '+row.name))
}
assert.equal(existing.length,1)
for(const budget of [0, -1, Infinity, NaN, 10.5, 10000000]) assert.throws(()=>packSelection(packs[0].contents,budget))
for(const qty of [0, -1, Infinity, NaN, 0.5, 10000, '2']) assert.throws(()=>packSelection({'PLA-ROJO':qty},2000))
assert.throws(()=>packSelection({'LLAVERO-PIXEL-STL':5},2000))
assert.throws(()=>appendPack([{sku:'PLA-ROJO',qty:Number.MAX_SAFE_INTEGER}],packSelection({'PLA-ROJO':1},3000)))
console.log('✓ Paquetes de reventa, cantidades, presupuesto, solicitud y carrito físico')
