import assert from 'node:assert/strict'
import Module from 'manifold-3d'
import { BoxGeometry, BufferAttribute, BufferGeometry, Mesh } from 'three'
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js'
import { generateKit } from '../src/kit/engine.js'
import { defaults } from '../src/kit/settings.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

const M = await Module()
M.setup()
const C = M.CrossSection
const binary = geometry => new STLExporter().parse(new Mesh(geometry), { binary: true }).buffer
function inspect({ pos, ix }) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(pos, 3))
  geometry.setIndex(new BufferAttribute(ix, 1))
  return analyzeSTL(binary(geometry))
}
const near = (a, b, tolerance = 0.0001) =>
  assert.ok(Math.abs(a - b) < tolerance, `${a} ≠ ${b}`)
const section = paths => C.ofPolygons(paths, 'EvenOdd')

function verify(options, file) {
  const p = { ...defaults(), ...options }
  const result = generateKit(M, p, file)
  if (!file) assert.equal(result.fragments, 0)
  const { width, height, parts, single, framePaths, bed } = result
  near(inspect(parts[0].whole).size[0], p.length)
  const kit = inspect(single)
  near(kit.size[0], width)
  near(kit.size[1], height)
  near(kit.size[2], p.gauge)
  near(kit.volume, result.volume)
  assert.equal(parts.length, p.count)
  assert.deepEqual(bed.size, bed.rotate ? [height, width] : [width, height])
  assert.equal(bed.fits, bed.size[0] <= p.bedX - 2*p.margin && bed.size[1] <= p.bedY - 2*p.margin)

  const frame = section(framePaths)
  const profiles = [frame]
  // The calibration gauge has a 24 × 15 plate with a 9 mm deep slot plus an 18 × 12 tongue.
  const slot = p.gauge + p.gap
  near(inspect(result.sample).volume, (24*15 - 9*slot + 18*12)*p.gauge/1000)
  let volume = inspect(result.frame).volume
  for (const piece of parts) {
    const placed = section(piece.paths).translate(piece.offset)
    profiles.push(placed)
    const whole = inspect(piece.whole)
    near(whole.size[2], p.gauge)
    volume += whole.volume
    near(piece.parts.reduce((sum, mesh) => sum + inspect(mesh).volume, 0), whole.volume)

    // The frame excludes the part's area. Expand just 0.1 mm to expose both contacts.
    near(frame.intersect(placed).area(), 0)
    const contacts = frame.intersect(placed.offset(0.1, 'Round', 2, 12)).decompose()
    assert.equal(contacts.length, 2, `${p.preset} ${p.count}, pieza ${piece.id}`)
    for (const contact of contacts) {
      const { min, max } = contact.bounds()
      near(max[0] - min[0], p.bridge)
      if (piece.id && max[1] < piece.offset[1]+piece.seam)
        assert.ok(Math.abs((max[0]+min[0])/2-piece.offset[0]) >= (slot+p.bridge)/2+0.54)
    }
    if (!piece.id) continue
    // Check both inner corners of the mating slots and the clearance at their seams.
    for (const sign of [-1, 1]) {
      const x = sign * slot / 2
      const corner = (part, cx, cy) => part.paths.some(path =>
        path.some(([px, py]) => Math.hypot(px - cx, py - cy) < 0.0001))
      assert.ok(corner(parts[0], piece.station + x, piece.seam - p.gap / 2))
      assert.ok(corner(piece, x, piece.seam + p.gap / 2))
    }
  }
  assert.equal(C.union(profiles).decompose().length, 1)
  near(volume, result.volume)
  return result
}

for (const preset of ['tiburon', 'avion', 'dino'])
  for (const count of [3, 6, 10]) verify({ preset, count })
verify({ preset: 'tiburon', length: 200, count: 12 })
verify({ preset: 'tiburon', length: 280, count: 12 })

const turned = verify({ bedX: 145, bedY: 180, margin: 4 })
assert.ok(turned.bed.fits && turned.bed.rotate)
const small = verify({ bedX: 80, bedY: 80, margin: 20 })
assert.ok(!small.bed.fits && small.bed.factor < 1)
verify({ gauge: 1.2, gap: 0, bridge: 0.6 })
verify({ gauge: 3.2, gap: 0.6, bridge: 1.6 })

for (const bad of [{ palette: ['#000000'] }, { palette: [...defaults().palette, '#cccccc'] },
  { paint: { 0: [0, 4] } }, { gap: 0.125 }, { gauge: 1.3 }, { count: 13 }])
  assert.throws(() => generateKit(M, { ...defaults(), ...bad }))

// Distinct lengths catch swapped axes. The longest dimension is Z, so automatic selects Z/Y.
const file = { filename: 'prueba.stl', buffer: binary(new BoxGeometry(50, 65, 85)) }
const upload = { preset: 'archivo', count: 3, length: 100, bedX: 500, bedY: 500 }
const dimensions = [[50, 65, 85], [65, 50, 85], [50, 85, 65], [85, 50, 65], [65, 85, 50], [85, 65, 50]]
for (const axis of [-1, 0, 1, 2, 3, 4, 5]) {
  const result = verify({ ...upload, axis }, file)
  assert.equal(result.axis, axis === -1 ? 3 : axis)
  const [length, width, height] = dimensions[result.axis]
  const scale = upload.length / length
  const [spine, rib] = result.parts.map(part => inspect(part.whole).size)
  near(spine[0], upload.length)
  near(spine[1], height * scale)
  near(rib[0], width * scale)
  near(rib[1], height * scale)
}
assert.throws(() => generateKit(M, { ...defaults(), ...upload, body: 1 }, file), /cuerpo/)
console.log('✓ Kit Card · 11 combinaciones, puentes, holgura, cierre, orientación de cama y seis ejes de STL')
