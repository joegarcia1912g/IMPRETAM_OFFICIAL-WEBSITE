import assert from 'node:assert/strict'
import { requestProject } from '../src/tools/model-project.js'

const maker = 'https://makerworld.com/es/models/321-carro'
const print = 'https://www.printables.com/es/model/101-ruedas'
function quote(input, plates) {
  const url = new URL(requestProject(input, plates))
  assert.equal(url.origin + url.pathname, 'https://wa.me/528333408506')
  assert.deepEqual([...url.searchParams.keys()], ['text'])
  assert.equal(url.hash, '')
  const lines = url.searchParams.get('text').split('\n')
  assert.equal(lines.length, 4)
  return lines.slice(1, 3)
}
assert.deepEqual(quote(maker + '?private=abc#profileId-42', '1, 3-4'), [maker + '#profileId-42', 'Placas · 1, 3-4'])
assert.deepEqual(quote(maker + '?profileId=70&utm=abc'), [maker + '#profileId-70', 'Placas · Todas'])
assert.deepEqual(quote(maker + '#privado'), [maker, 'Placas · Todas'])
assert.deepEqual(quote(print + '/files?private=abc#profileId-42', 'todas'), [print, 'Placas · Todas'])
for (const plates of ['<a>', '3-1', '1, 0', '1-2-3', '1,', '5\nOtra línea', '1,'.repeat(31) + '1'])
  assert.throws(() => requestProject(maker, plates), /placas/)
for (const bad of [
  '', 'javascript:alert(1)', 'http://makerworld.com/models/5', 'https://example.org/privado.stl',
  'https://usuario:clave@makerworld.com/models/5', 'https://makerworld.com:8090/models/5',
  'https://makerworld.com.ejemplo.org/models/5', 'https://falso.printables.com/model/5',
  'https://makerworld.com/model/5', 'https://printables.com/models/5',
  'https://printables.com/model/archivo.3mf', 'https://makerworld.com/models/5.zip',
  maker + '\nextra', maker + '?' + 'a'.repeat(2048),
]) assert.throws(() => requestProject(bad), /HTTPS/)

console.log('WhatsApp conserva el proyecto y las placas sin compartir parámetros privados.')
