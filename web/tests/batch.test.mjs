import assert from 'node:assert/strict'
import { unzipSync } from 'fflate'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three'
import { generateBatch } from '../src/engines/studio.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

// The reviewed model and the one written into the ZIP must be identical.
// Duplicate inputs still create separate numbered files, without a second build.
{
  let builds = 0,
    disposed = 0
  const definition = {
    fields: [{ key: 'side', label: 'Lado', type: 'range', min: 1, max: 300, value: 20 }],
    build({ side }) {
      builds++
      const geometry = new BoxGeometry(side, 12, 2)
      geometry.addEventListener('dispose', () => disposed++)
      return new Group().add(new Mesh(geometry, new MeshBasicMaterial()))
    },
  }
  const results = []
  const review = {
    thumbnail(model) {
      return model.children[0].geometry.parameters.width
    },
    onVariant(result) {
      results.push(result)
    },
  }
  const options = [{ side: 25 }, { side: 80 }, { side: 25 }]
  const zip = await generateBatch(definition, {}, options, 'stl', { printer: 'free' }, null, review)
  const files = Object.values(unzipSync(new Uint8Array(await zip.arrayBuffer())))
  assert.equal(builds, 2)
  assert.equal(disposed, builds)
  assert.deepEqual(
    results.map((r) => r.image),
    [25, 80, 25],
  )
  assert.equal(files.length, 3)
  for (const [i, data] of files.entries()) {
    assert.deepEqual(analyzeSTL(data).size, results[i].check.size)
  }
  results.length = 0
  const invalid = [{ side: -8 }, { side: 275 }, { side: 45 }]
  await assert.rejects(
    generateBatch(definition, {}, invalid, 'stl', { printer: 'a1' }, null, review),
    /Variante 1/,
  )
  assert.match(results[0].issue, /Lado/)
  assert.match(results[1].issue, /256/)
  assert.equal(results[1].image, 275)
  assert.equal(results[2].image, 45)
  const active = new AbortController()
  const before = builds
  await assert.rejects(
    generateBatch(definition, {}, options, 'stl', {}, active.signal, {
      onVariant() {
        active.abort()
      },
    }),
    { name: 'AbortError' },
  )
  assert.equal(builds, before + 1)
  assert.equal(disposed, builds)
  // Closing while an asynchronous generator is still working must not
  // publish a stale thumbnail and must dispose the late model.
  const late = new AbortController()
  const pending = generateBatch(
    { ...definition, build: async (params) => definition.build(params) },
    {},
    options,
    '3mf',
    {},
    late.signal,
    { onVariant: () => assert.fail('Stale thumbnail') },
  )
  late.abort()
  await assert.rejects(pending, { name: 'AbortError' })
  assert.equal(disposed, builds)
  const huge = {
    ...definition,
    build(params) {
      const model = definition.build(params)
      model.children[0].geometry.index.count = 500001 * 3
      return model
    },
  }
  await assert.rejects(
    generateBatch(huge, {}, options, 'stl', {}, null, {
      thumbnail: () => assert.fail('Oversized geometry reached the renderer'),
      onVariant: ({ issue }) => assert.match(issue, /500 000/),
    }),
    /500 000/,
  )
  assert.equal(disposed, builds)
  console.log('✓ Lotes · miniaturas, dimensiones, errores, caché, liberación y cancelación')
}
