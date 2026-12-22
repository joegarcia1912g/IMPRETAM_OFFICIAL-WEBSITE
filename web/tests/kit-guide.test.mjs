import assert from 'node:assert/strict'
import Module from 'manifold-3d'
import { kitGuide } from '../src/kit/guide.js'
import { generateKit } from '../src/kit/engine.js'
import { defaults, designs, palettes } from '../src/kit/settings.js'

const M = await Module()
M.setup()
let cases = 0
for (const preset of Object.keys(designs)) {
  for (const count of [3, 6, 12]) {
    const p = { ...defaults(), preset, count, palette: palettes[1], paint: { 0: [2, 1], 1: [0, 3] }, rail: 3 }
    const result = generateKit(M, p)
    const guide = kitGuide(result, p)
    assert.ok(guide instanceof Blob)
    assert.equal(guide.type, 'text/html;charset=utf-8')
    const html = await guide.text()
    assert.ok(html.includes(designs[preset]))
    assert.ok(html.includes(`${result.width} × ${result.height} mm`))
    assert.match(html, /Ancho de ranura<b>2 mm/)
    assert.match(html, /@media print/)
    assert.match(html, /90°/)
    assert.match(html, /sin forzar/)
    assert.doesNotMatch(html, /(?:<script|<iframe|\bsrc=|\bhref=|https?:|NaN|undefined|Infinity)/i)
    const images = [...html.matchAll(/<svg\b[\s\S]*?<\/svg>/g)].map(match => match[0])
    assert.equal(images.length, 3)
    const [card, , map] = images
    assert.ok(card.includes(`fill="${p.palette[p.rail]}"`))
    assert.ok(map.includes(`fill="${p.palette[2]}"`))
    const labels = svg => [...svg.matchAll(/<text [^>]*>(\d+)<\/text>/g)].map(match => Number(match[1]))
    assert.deepEqual(labels(card), result.parts.map(part => part.id + 1))
    const ribs = result.parts.slice(1).sort((a,b) => a.station - b.station)
    assert.deepEqual(labels(map), ribs.map(part => part.id + 1))
    const slots = [...map.matchAll(/data-station="([^"]+)"/g)].map(match => Number(match[1]))
    assert.deepEqual(slots, ribs.map(part => Math.round(part.station * 1000) / 1000))
    cases++
  }
}

// Unequal offsets and reversed input order distinguish world coordinates
// from local slot coordinates. Markup in a filename stays literal text.
const paths = [[[1, 2], [10, 2], [10, 12], [1, 12]]]
const parts = [0, 2, 1].map(id => ({ id, paths, accents: [], station: 3*id, offset: [4 + id*10, 18] }))
const result = { width: 40, height: 36, parts, framePaths: [] }
const html = await kitGuide(result, { ...defaults(), count: 3 }, 'A&B</title><script>alert(1)</script>').text()
assert.doesNotMatch(html, /<script>/)
assert.match(html, /A&amp;B&lt;\/title&gt;&lt;script&gt;/)
assert.match(html, /M5,-20L14,-20L14,-30L5,-30Z/)
assert.match(html, /M1,-2L10,-2L10,-12L1,-12Z/)
assert.match(html, /data-station="3"[\s\S]*data-station="6"/)
assert.throws(() => kitGuide(result, { ...defaults(), palette: ['bad'] }), /filamentos/)
console.log('✓ Guías de montaje de Kit Card ·', cases, 'kits, posiciones, colores y título seguro')
