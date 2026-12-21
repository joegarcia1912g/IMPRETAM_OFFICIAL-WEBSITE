import Module from 'manifold-3d'
import assert from 'node:assert/strict'
import { anchors } from '../src/flex/extras.js'
import { generate } from '../src/flex/engine.js'
import { makeModel, neutral, pose, palette } from '../src/flex/model.js'
import { stl } from '../src/export/export.js'

const off = { enabled: false }
const examples = [
  [
    'vaso',
    [
      { angle: 160, x: -18, y: 4, height: 21 },
      { angle: 18, x: 19, y: 3, height: 30 },
      { angle: -107, x: -16, y: -10, links: 3 },
      { angle: -75, x: 16, y: -10, links: 1 },
    ],
  ],
  ['dado', [off, { x: 26, y: 6, height: 43 }, off, { angle: -65, x: 11, y: -18, links: 4 }]],
  [
    'manzana',
    [{ x: -23, y: -6, angle: -160, height: 22 }, off, { angle: -100, x: -16, y: -12, links: 1 }, off],
  ],
  [
    'limon',
    [{ angle: 112, x: -13, y: 13, height: 30 }, { angle: 68, x: 13, y: 13, height: 30 }, off, off],
  ],
  ['vaso', [off, off, off, off]],
  ['vaso', [off, off, { x: -17, y: 0, angle: 180, links: 2 }, { x: 17, y: 0, angle: 0, links: 4 }]],
  ['dado', [off, off, { x: -17, y: 13, angle: 90, links: 6 }, { x: 17, y: 13, angle: 90, links: 3 }]],
  ['vaso', [{ x: -23, y: 0, height: 5, angle: 180 }, { x: 23, y: 0, height: 67, angle: 0 }, off, off]],
  [
    'dado',
    [
      { x: -21, y: 0, height: 10, angle: 180 },
      { x: 20, y: 0, height: 32, angle: 0 },
      { x: -18, y: -13, angle: -90 },
      { x: 18, y: -13, angle: -90 },
    ],
  ],
]
for (const [sample, limbs] of examples) {
  try {
    const M = await Module()
    M.setup()
    const p = {
      mode: 'buddy',
      sample,
      scale: 100,
      links: 2,
      gap: 0.4,
      positions: [],
      limbs,
      colors: palette[sample],
    }
    const d = generate(M, p)
    const a = anchors(d.actual, p)
    assert.deepEqual(d.anchors, a)
    assert.equal(d.chains.length, 2)
    assert.equal(d.meshes.length, 1 + d.pivots.length)
    for (const [i, l] of a.entries()) {
      if (i < 2) continue
      const chain = d.chains[i - 2]
      assert.equal(chain.length, l.enabled ? l.links : 0)
      let prev = 0
      for (const k of chain) {
        const [x, y] = d.pivots[k - 1]
        const angle = (l.angle * Math.PI) / 180
        const dx = x - l.x,
          dy = y - l.y
        assert(Math.abs(dx * Math.sin(angle) - dy * Math.cos(angle)) < 1e-6)
        assert(dx * Math.cos(angle) + dy * Math.sin(angle) > 0)
        const dist = Math.hypot(dx, dy)
        if (prev) assert(Math.abs(dist - prev - 18) < 1e-6)
        else assert(Math.abs(dist - Math.max(16, (d.actual.max[1] - d.actual.min[1]) * 0.25 + 9)) < 1e-6)
        prev = dist
      }
    }
    const solids = d.meshes.map(
      ({ pos, ix }) => new M.Manifold(new M.Mesh({ numProp: 3, vertProperties: pos, triVerts: ix })),
    )
    for (const [j, b] of solids.entries()) {
      assert.equal(b.status(), 'NoError')
      assert(Math.abs(b.boundingBox().min[2]) < 1e-6)
      assert.equal(b.decompose().length, 1)
      for (const other of solids.slice(0, j)) {
        assert(b.intersect(other).volume() < 0.0001)
        assert(b.minGap(other, 1) > 0.27)
      }
    }
    const model = makeModel(d, p)
    const before = Buffer.from(await stl(model).arrayBuffer())
    pose(model, d, p, Math.PI, 100)
    const after = Buffer.from(await stl(neutral(model)).arrayBuffer())
    assert(before.equals(after))
    console.log(
      'OK',
      sample,
      d.chains.map((c) => c.length),
      d.gap,
    )
  } catch (e) {
    console.error(sample, JSON.stringify(limbs), e.message, e.stack?.split('\n')[1]?.slice(0, 160))
    process.exitCode = 1
  }
}
