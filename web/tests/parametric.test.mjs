import assert from 'node:assert/strict'
import Module from 'manifold-3d'
import { parametric } from '../src/engines/parametric/index.js'
import { shapes } from '../src/geometry/shapes.js'
import { mf, stl } from '../src/export/export.js'
import { read3MF } from '../src/flex/import-3mf.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

const M = await Module()
M.setup()
const close = (value, expected) =>
  assert.ok(Math.abs(value - expected) < 1e-4, [value, expected].join(' / '))
const solid = (vertProperties, triVerts) =>
  new M.Manifold(new M.Mesh({ numProp: 3, vertProperties, triVerts }))

const finishes = ['liso', 'petalos', 'pliegues', 'olas', 'rombos', 'espiga']

function section(part, z, expected) {
  const slice = part.slice(z)
  try {
    const rings = slice.toPolygons()
    assert.equal(rings.length, expected, 'Contornos en Z = ' + z)
    assert.ok(slice.area() > 0)
    return rings
  } finally {
    slice.delete()
  }
}

function checkVessel(part, p, flowerVase) {
  const floor = flowerVase ? Math.max(2, p.pared) : p.pared
  // A solid floor below this level, a single continuous hollow above it.
  section(part, floor - 0.05, 1)
  section(part, floor + 0.05, 2)
  const lip = section(part, p.alto - 0.0001, 2)
  if (!flowerVase) {
    const radii = lip
      .map((loop) => Math.max(...loop.map(([x, y]) => Math.hypot(x, y))))
      .sort((a, b) => b - a)
    close(radii[0], p.boca / 2)
    close(radii[0] - radii[1], p.pared)
  }
  // Compare physical profiles at fixed heights and angles rather than mesh
  // indices. A different triangulation alone is not a different finish.
  return [0.29, 0.54, 0.75]
    .flatMap((level) => {
      const points = section(part, p.alto * level, 2).flat()
      return [0, 0.12, 0.27, 0.57, 0.95].map((angle) => {
        const u = Math.cos(angle),
          v = Math.sin(angle)
        return Math.max(...points.map(([x, y]) => u * x + v * y)).toFixed(4)
      })
    })
    .join('/')
}

for (const [id, tool] of Object.entries({ ...parametric, florero: shapes.florero })) {
  const cube = id === 'infinito'
  const flowerVase = id === 'florero'
  const values = (end) =>
    Object.fromEntries(tool.fields.filter((f) => f.type === 'range').map((f) => [f.key, f[end]]))
  const tests = [undefined, values('min'), values('max')]
  const variants = finishes.map((acabado) => ({ acabado, canales: 12, giro: 65, relieve: 1.6 }))
  const profiles = new Set()
  if (cube)
    tests.push(
      { lado: 26, separacion: 1.2, holgura: 0.35 },
      { texto: 'IMPRETAM' },
      { texto: 'A   7' },
      { texto: 'ÉÑ 8', patron: 'corazon', profundidad: 1.2, holgura: 0.55 },
      { texto: '0 X', patron: 'estrella', lado: 32, profundidad: 0.4 },
      { patron: 'puntos', separacion: 0.8, holgura: 0.3 },
    )
  else {
    assert.deepEqual(
      tool.fields
        .find((f) => f.key === 'acabado')
        ?.options.map((o) => o.value)
        .sort(),
      [...finishes].sort(),
    )
    if (flowerVase) {
      assert.equal(values('min').relieve, 0.4)
      assert.equal(values('max').relieve, 2.7)
      tests.push({
        alto: 70,
        diametro: 50,
        pared: 3.6,
        canales: 40,
        giro: -150,
        relieve: 2.7,
        acabado: 'rombos',
      })
    } else {
      const extremes = {
        alto: 90,
        diametro: 120,
        cuello: 24,
        boca: 65,
        pared: 4,
        canales: 32,
        giro: -135,
        relieve: 3.6,
      }
      tests.push(extremes, { ...extremes, acabado: 'espiga' })
    }
    tests.push(...variants)
  }
  let referenceVolume
  for (const settings of tests) {
    const p = { ...values('value'), ...settings }
    const start = performance.now()
    const model = await tool.build(settings)
    const elapsed = performance.now() - start
    const metrics = analyzeSTL(await stl(model).arrayBuffer())
    assert.ok(metrics.volume > 0)
    if (cube) {
      const expected = [4 * p.lado + 3 * p.separacion, 2 * p.lado + p.separacion, p.lado]
      expected.forEach((v, i) => close(metrics.size[i], v))
    } else {
      close(metrics.size[2], p.alto)
      assert.ok(Math.max(...metrics.size.slice(0, 2)) <= p.diametro + 1e-4)
      if (!flowerVase && (!p.acabado || p.acabado === 'liso')) {
        close(metrics.size[0], p.diametro)
        close(metrics.size[1], p.diametro)
      }
      const positions = model.children[0].geometry.attributes.position
      let outerRadius = 0
      for (let i = 0; i < positions.count; i++)
        outerRadius = Math.max(outerRadius, Math.hypot(positions.getX(i), positions.getY(i)))
      assert.ok(outerRadius <= p.diametro / 2 + 1e-4, 'Relieve fuera del diámetro exterior')
    }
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
        if (!settings) referenceVolume = metrics.volume
        if (p.texto === 'IMPRETAM') assert.ok(metrics.volume < referenceVolume)
        if (p.texto || p.patron) {
          const floor = Math.fround(p.lado - p.profundidad)
          const vertices = model.children[0].geometry.attributes.position
          const marked = new Set()
          const pitch = p.lado + p.separacion
          for (let k = 0; k < vertices.count; k++) {
            if (vertices.getZ(k) !== floor) continue
            const x = vertices.getX(k),
              y = vertices.getY(k)
            const back = y > p.lado
            const margin = back ? pitch + p.lado - y : y
            assert.ok(margin > 2 && margin < p.lado - 8.55)
            marked.add(Math.floor(x / pitch) + (back ? 0 : 4))
          }
          if (p.texto === 'A   7') assert.deepEqual(marked, new Set([0, 4]))
          else assert.equal(marked.size, 8)
        }
      } else {
        const profile = checkVessel(parts[0], p, flowerVase)
        if (variants.includes(settings)) {
          assert.ok(!profiles.has(profile), id + ' repite un acabado en ' + p.acabado)
          profiles.add(profile)
        }
      }
      const printed = read3MF(await mf(model).arrayBuffer(), solid)
      try {
        assert.ok(printed.every((part) => part.status() === 'NoError' && part.volume() > 0))
        close(
          printed.reduce((sum, part) => sum + part.volume() / 1000, 0),
          metrics.volume,
        )
      } finally {
        printed.forEach((part) => part.delete())
      }
      console.log(
        '✓',
        id,
        p.acabado || '',
        metrics.size.map((n) => +n.toFixed(2)).join(' × '),
        'mm',
        Math.round(elapsed),
        'ms',
      )
    } finally {
      parts.forEach((part) => part.delete())
      model.children.forEach((part) => {
        part.material.dispose()
        part.geometry.dispose()
      })
    }
  }
  if (!cube) assert.equal(profiles.size, finishes.length)
}
assert.throws(() => parametric.infinito.build({ lado: 15 }), /medida/)
assert.throws(() => parametric.infinito.build({ holgura: 0 }), /medida/)
assert.throws(() => parametric.infinito.build({ texto: '123456789' }), /ocho/)
assert.throws(() => parametric.infinito.build({ texto: 'DA!' }), /ocho/)
assert.throws(() => parametric.infinito.build({ patron: 'invalido' }), /patrón/)
assert.throws(() => parametric.infinito.build({ profundidad: 1.3 }), /medida/)
assert.throws(() => parametric.anfora.build({ pared: NaN }), /medida/)
