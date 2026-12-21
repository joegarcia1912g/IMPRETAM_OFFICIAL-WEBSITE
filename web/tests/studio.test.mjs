import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { unzipSync } from 'fflate'
import Module from 'manifold-3d'
import { createEngine, assess, releaseModel, generateBatch } from '../src/engines/studio.js'
import { read3MF } from '../src/flex/import-3mf.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

const [{ output }] = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    lib: {
      entry: fileURLToPath(new URL('../src/engines/image-to-mesh/index.js', import.meta.url)),
      formats: ['es'],
    },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const { imageTools } = await import(
  'data:text/javascript;base64,' +
    Buffer.from(output.find((f) => f.isEntry).code).toString('base64')
)
const M = await Module()
M.setup()
const solid = (vertProperties, triVerts) =>
  new M.Manifold(new M.Mesh({ numProp: 3, vertProperties, triVerts }))
const close = (x, y) => assert.ok(Math.abs(x - y) < 0.001, [x, y].join(' vs '))
for (const [id, tool] of Object.entries(imageTools)) {
  const engine = createEngine(tool)
  const defaults = engine.initialize()
  assert.throws(() => engine.validateInput({ tamano: 0 }))
  assert.throws(() => engine.validateInput({ colores: 4 }))
  assert.throws(() => engine.validateInput({ paleta: 'otra' }))
  for (const resolucion of ['baja', 'media', 'alta']) {
    const p = engine.updateParameters({ resolucion })
    const start = performance.now()
    const model = await engine.generatePreview()
    const elapsed = performance.now() - start
    const profile = assess(model, p)
    assert.equal(profile.errors.length, 0)
    assert.equal(profile.colors.length, 4)
    const stl = await engine.exportSTL(model).arrayBuffer()
    const check = analyzeSTL(stl)
    close(check.size[0], p.tamano + 5 + (id === 'imagen' ? 8 : 0))
    close(check.size[1], (p.tamano * 68) / 96 + 5)
    close(check.size[2], p.espesor + p.relieve)
    const mf = await engine.export3MF(model).arrayBuffer()
    const parts = read3MF(mf, solid)
    try {
      assert.equal(parts.length, 4)
      for (const part of parts) {
        assert.equal(part.status(), 'NoError')
        assert.ok(part.volume() > 0)
      }
      close(parts.reduce((v, m) => v + m.volume(), 0) / 1000, check.volume)
      close(parts[0].boundingBox().max[2], p.espesor)
      for (const part of parts.slice(1)) close(part.boundingBox().min[2], p.espesor)
    } finally {
      parts.forEach((part) => part.delete())
    }
    const xml = new TextDecoder().decode(unzipSync(new Uint8Array(mf))['3D/3dmodel.model'])
    for (const hex of profile.colors) assert.ok(xml.toLowerCase().includes('#' + hex))
    console.log(
      id,
      resolucion,
      check.size.map((n) => n.toFixed(2)).join('×'),
      profile.triangles,
      elapsed.toFixed(1) + ' ms',
    )
    if (process.argv.includes('--samples') && resolucion === 'media') {
      for (const [ext, buf] of [
        ['stl', stl],
        ['3mf', mf],
      ])
        await writeFile(
          new URL('../../examples/studio/' + id + '.' + ext, import.meta.url),
          new Uint8Array(buf),
        )
    }
    releaseModel(model)
  }
  const thin = await engine.generateGeometry({ tamano: 32, resolucion: 'alta' })
  assert.ok(assess(thin, {}, { nozzle: 0.4 }).warnings.length > 0)
  assert.equal(assess(thin, {}, { nozzle: 0.2 }).warnings.length, 0)
  thin.scale.setScalar(10)
  assert.equal(assess(thin, {}).errors.length, 1)
  assert.equal(assess(thin, {}, { printer: 'free' }).errors.length, 0)
  releaseModel(thin)
  await assert.rejects(engine.generateGeometry({ arte: '1:1:AAAAAA==' }), /opacas/)
  const red = await engine.generateGeometry({ arte: '1:1:/wAA/w==' })
  assert.deepEqual(assess(red, {}).colors, [defaults.fondo.slice(1), 'ff0000'])
  releaseModel(red)
  engine.dispose()
}
for (const format of ['stl', '3mf']) {
  const zip = await generateBatch(imageTools.imagen, {}, [{ tamano: 30 }, { tamano: 60 }], format)
  const files = Object.values(unzipSync(new Uint8Array(await zip.arrayBuffer())))
  assert.equal(files.length, 2)
  if (format === 'stl')
    files.forEach((data, i) => close(analyzeSTL(data.buffer).size[0], 43 + 30 * i))
}
await assert.rejects(generateBatch(imageTools.vector, {}, Array(11).fill({}), 'stl'))
await assert.rejects(generateBatch(imageTools.vector, {}, [{ tamano: 13 }], 'stl'), /Variante 1/)

const drawing = (paint) => {
  const data = Buffer.alloc(128 * 128 * 4)
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const i = 4 * (x + 128 * y)
      data[i + (paint(x, y) ? 2 : 0)] = 255
      data[i + 3] = 255
    }
  return '128:128:' + data.toString('base64')
}
const testEngine = createEngine(imageTools.vector)
const cross = drawing((x, y) => x === 32 || y === 32)
for (const resolucion of ['media', 'fino']) {
  const model = await testEngine.generateGeometry({ arte: cross, resolucion })
  assert.ok(assess(model, {}).colors.includes('0000ff'))
  analyzeSTL(await testEngine.exportSTL(model).arrayBuffer())
  releaseModel(model)
}
const stripes = await testEngine.generateGeometry({ arte: drawing((x) => x % 2) })
assert.match(assess(stripes, {}).warnings.join(' '), /color/)
releaseModel(stripes)
const noise = drawing((x, y) => (x + y) % 2)
await assert.rejects(
  testEngine.generateGeometry({ arte: noise, resolucion: 'fino' }),
  /Demasiados detalles/,
)
testEngine.dispose()
const cancelled = new AbortController()
cancelled.abort()
await assert.rejects(generateBatch(imageTools.vector, {}, [{}], '3mf', {}, cancelled.signal), {
  name: 'AbortError',
})
