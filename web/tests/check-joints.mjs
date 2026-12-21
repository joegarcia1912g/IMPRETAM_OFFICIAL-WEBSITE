// Run with node check-joints.mjs. All dimensions are millimetres.
import assert from 'node:assert/strict'
import Module from 'manifold-3d'
import { generate } from '../src/flex/engine.js'

const base = {
  mode: 'joints',
  sample: 'ajolote',
  auto: false,
  gap: 0.4,
  radius: 3.35,
  trim: 0,
  scale: 100,
  positions: [0.402, 0.512, 0.623, 0.782, 0.887],
}

function checkManual(M, params) {
  const result = generate(M, params)
  const { pivots, radii, meshes, actual, hierarchy } = result
  const length = actual.max[0] - actual.min[0]
  assert.equal(meshes.length, params.positions.length + 1)
  assert.equal(hierarchy.length, params.positions.length)
  assert(result.gap > 0.27)
  const bodies = meshes.map(({ pos, ix }) => {
    const b = new M.Manifold(new M.Mesh({ numProp: 3, vertProperties: pos, triVerts: ix }))
    assert.equal(b.status(), 'NoError')
    assert.equal(b.decompose().length, 1)
    assert(b.volume() > 1)
    return b
  })
  const seen = new Set([0]),
    used = new Set()
  for (const { from, to, joint } of hierarchy) {
    assert(seen.has(from) && !seen.has(to) && !used.has(joint))
    seen.add(to)
    used.add(joint)
    const [x, y] = pivots[joint]
    const edit = params.jointEdits[joint]
    assert(Math.abs(x - (actual.min[0] + params.positions[joint] * length)) < 1e-5)
    if (edit?.y != null) assert.equal(y, edit.y)
    if (edit?.radius != null) assert.equal(radii[joint], edit.radius)
    for (const deg of [-10, 0, 10]) {
      const rotated = bodies[to].translate(-x, -y, 0).rotate(0, 0, deg).translate(x, y, 0)
      assert(
        bodies[from].intersect(rotated).volume() < 0.0001,
        'Interferencia en la bisagra ' + (joint + 1),
      )
    }
  }
  assert.equal(seen.size, meshes.length)
  return result
}

try {
  const M = await Module()
  M.setup()

  // Moving any one of the five existing hinges must not move the others.
  for (let k = 0; k < base.positions.length; ++k) {
    const positions = base.positions.slice(),
      jointEdits = []
    positions[k] += 2 / 163
    jointEdits[k] = { y: 2, angle: k % 2 ? 5 : 11 }
    checkManual(M, { ...base, positions, jointEdits })
  }

  // Horizontal cuts can share X and may point in opposite directions.
  for (const sample of ['vaso', 'dado']) {
    const result = checkManual(M, {
      ...base,
      sample,
      positions: [0.5, 0.5],
      jointEdits: [
        { y: -9, angle: 90 },
        { y: 10, angle: 270, radius: 3 },
      ],
    })
    assert(result.hierarchy.some((e) => e.from !== e.joint || e.to !== e.joint + 1))
  }
  // Insert a joint between two previous joints and branch from the same part.
  const branch = checkManual(M, {
    ...base,
    sample: 'capsula',
    positions: [0.65, 0.32, 0.5],
    jointEdits: [
      { y: 1, angle: 14 },
      { y: 2, angle: 201 },
      { y: -4, angle: -24 },
    ],
  })
  assert.deepEqual(
    branch.hierarchy.map((e) => e.joint),
    [1, 2, 0],
  )
  const single = { ...base, sample: 'dado', positions: [0.5], jointEdits: [{ y: 0, angle: 90 }] }
  const horizontal = checkManual(M, single)
  const points = horizontal.meshes[0].pos
  let maxY = -Infinity
  for (let i = 1; i < points.length; i += 3) maxY = Math.max(maxY, points[i])
  assert(maxY < 6, 'El corte debe ser horizontal')

  // Reject a new cut through an existing collar, or one off the model.
  assert.throws(
    () =>
      generate(M, {
        ...single,
        positions: [0.5, 0.75],
        jointEdits: [
          { y: 0, angle: 0 },
          { y: 0, angle: 90 },
        ],
      }),
    /cortaría la bisagra/,
  )
  assert.throws(() => generate(M, { ...single, jointEdits: [{ y: 70 }] }), /fuera de la pieza/)
  console.log('Posiciones libres, giro, orden de montaje y rechazo de cortes incompatibles verificados.')
} catch (error) {
  console.error(error.stack?.slice(0, 500))
  process.exitCode = 1
}
