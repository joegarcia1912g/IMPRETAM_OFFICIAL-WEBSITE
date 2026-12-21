import assert from 'node:assert/strict'
import Module from 'manifold-3d'
import { parametric } from '../src/engines/parametric/index.js'
import { mf, stl } from '../src/export/export.js'
import { read3MF } from '../src/flex/import-3mf.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

const M = await Module()
M.setup()
const close = (value, expected) =>
  assert.ok(Math.abs(value - expected) < 1e-4, [value, expected].join(' / '))
const solid = (vertProperties, triVerts) =>
  new M.Manifold(new M.Mesh({ numProp: 3, vertProperties, triVerts }))

for (const [id, tool] of Object.entries(parametric)) {
  const cube = id === 'infinito'
  const values = (end) =>
    Object.fromEntries(tool.fields.filter((f) => f.type === 'range').map((f) => [f.key, f[end]]))
  const tests = [
    undefined,
    values('min'),
    values('max'),
    cube
      ? { lado: 26, separacion: 1.2, holgura: 0.35 }
      : { alto: 90, diametro: 120, cuello: 24, boca: 65, pared: 4 },
  ]
  for (const settings of tests) {
    const p = { ...values('value'), ...settings }
    const start = performance.now()
    const model = await tool.build(settings)
    const elapsed = performance.now() - start
    const metrics = analyzeSTL(await stl(model).arrayBuffer())
    const expected = cube
      ? [4 * p.lado + 3 * p.separacion, 2 * p.lado + p.separacion, p.lado]
      : [p.diametro, p.diametro, p.alto]
    expected.forEach((v, i) => close(metrics.size[i], v))
    const parts = model.children.map(({ geometry }) =>
      solid(geometry.attributes.position.array, geometry.index.array),
    )
    try {
      for (const part of parts) {
        assert.equal(part.status(), 'NoError')
        const shells = part.decompose()
        try {
          assert.equal(shells.length, cube ? 8 : 1)
          assert.ok(shells.every((shell) => shell.volume() > 0))
        } finally {
          shells.forEach((s) => s.delete())
        }
      }
      close(parts[0].boundingBox().min[2], 0)
      if (cube) {
        // The small integral bridging ledges leave a single 0.2 mm layer of air.
        close(parts[0].minGap(parts[1], 1), 0.2)
      } else {
        const lip = parts[0].slice(p.alto - 0.0001)
        try {
          const rings = lip.toPolygons()
          assert.equal(rings.length, 2)
          const radii = rings
            .map((loop) => Math.max(...loop.map(([x, y]) => Math.hypot(x, y))))
            .sort((a, b) => b - a)
          close(radii[0] - radii[1], p.pared)
        } finally {
          lip.delete()
        }
      }
      const printed = read3MF(await mf(model).arrayBuffer(), solid)
      try {
        assert.ok(printed.every((part) => part.status() === 'NoError'))
        close(
          printed.reduce((sum, part) => sum + part.volume() / 1000, 0),
          metrics.volume,
        )
      } finally {
        printed.forEach((part) => part.delete())
      }
      console.log('✓', id, expected.join(' × '), 'mm', Math.round(elapsed), 'ms')
    } finally {
      parts.forEach((part) => part.delete())
      model.children.forEach((part) => {
        part.material.dispose()
        part.geometry.dispose()
      })
    }
  }
}
assert.throws(() => parametric.infinito.build({ lado: 15 }), /medida/)
assert.throws(() => parametric.infinito.build({ holgura: 0 }), /medida/)
assert.throws(() => parametric.anfora.build({ pared: NaN }), /medida/)
