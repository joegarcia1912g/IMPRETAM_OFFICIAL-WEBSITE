import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { Color, Path } from 'three'
import { flatten } from '../src/engines/svg-to-3d/contours.js'
import { readPixels } from '../src/engines/svg-to-3d/input.js'
import { vectorize } from '../src/engines/image-to-mesh/vectorize.js'
import { createEngine, releaseModel } from '../src/engines/studio.js'
import { analyzeSTL } from '../src/shared/print-rate.js'

const entry = fileURLToPath(new URL('../src/check-svg.js', import.meta.url)).replaceAll('\\', '/')
const [{ output }] = await build({
  configFile: false, logLevel: 'error',
  plugins: [{
    name: 'svg-project-check',
    resolveId(id) { if (id.endsWith('check-svg.js')) return entry },
    load(id) {
      if (id === entry) return `
        export {imageTools} from './engines/image-to-mesh/index.js'
        export {readProject, packProject, registerEditors} from './editor/project-file.js'
      `
    },
  }],
  build: {
    write: false, target: 'es2022', lib: { entry, formats: ['es'] },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const code = output.find(f => f.isEntry).code
const { imageTools, readProject, packProject, registerEditors } = await import(
  'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
)
registerEditors(imageTools)
const engine = createEngine(imageTools.vector)
const paint = (color, subPaths, style = {}) => ({ color: new Color(color), subPaths, userData: { style } })
const arc = r => new Path().absarc(55, 42, r, 0, 2 * Math.PI)
const rect = new Path().moveTo(-5, -10).lineTo(130, -10).lineTo(130, 100).lineTo(-5, 100)
const box = [5, 2, 100, 80]
const ring = paint('#7040cc', [arc(34), arc(13)], { fillRule: 'evenodd' })
const panel = paint('#ffac07', [rect])
const raster = '1:1:/wAA/w=='
const artwork = paths => raster + '|v1:' + JSON.stringify(flatten(paths, box))
const options = { svg: true, colores: 3, tamano: 100, separacion: 0.1, resolucion: 32 }
const trace = paths => vectorize({ ...options, arte: artwork(paths) })
const shape = trace([ring])
assert.equal(shape.vector, true)
assert.equal(shape.layers[0].paths.length, 2)
for (const path of shape.layers[0].paths) {
  const radii = path.map(({ X, Y }) => Math.hypot(X, Y) / 1000)
  const radius = radii[0] > 20 ? 33.95 : 13.05
  assert.ok(radii.every(r => Math.abs(r - radius) < 0.005))
}
assert.equal(trace([paint('black', [arc(34), arc(13)])]).layers[0].paths.length, 1)
const overlap = trace([panel, ring])
assert.equal(overlap.layers.find(l => l.color === '#ffac07').paths.length, 3)
assert.deepEqual(trace([ring, panel]).layers.map(l => l.color), ['#ffac07'])
const cubic = new Path().moveTo(15, 42).bezierCurveTo(15, 10, 95, 74, 95, 42).lineTo(95, 70).lineTo(15, 70)
const curve = trace([paint('black', [cubic])])
assert.ok(curve.layers[0].paths[0].length > 20)
for (const style of [{ stroke: '#000' }, { opacity: 0.3 }, { fillOpacity: 0.9 }])
  assert.equal(flatten([paint('black', [arc(34)], style)], box), null)

const arte = artwork([panel, ring])
const p = { arte, tamano: 100, paleta: 'manual', tono0: '#008866', tono1: '#333333' }
const file = await packProject({ id: 'vector', p, name: 'Aro' })
const reopened = await readProject(file)
assert.equal(reopened.p.arte, arte)
assert.equal(reopened.p.tono0, p.tono0)
const model = await engine.generateGeometry(reopened.p)
assert.equal(model.userData.vector, true)
assert.equal(model.children[1].material.color.getHexString(), '008866')
assert.deepEqual(model.userData.palette, ['#ffac07', '#7040cc'])
const check = analyzeSTL(await engine.exportSTL(model).arrayBuffer())
assert.deepEqual(check.size.map(n => +n.toFixed(3)), [105, 85, 2.8])
releaseModel(model)
for (const args of [{ arte: raster }, { arte, trazado: 'pixeles' }, { arte, colores: 1 }]) {
  const m = await engine.generateGeometry(args)
  if (args.colores) assert.equal(m.userData.reduced, true)
  else {
    assert.equal(m.userData.fallback, !args.trazado)
    assert.deepEqual(m.userData.palette, ['#ff0000'])
  }
  analyzeSTL(await engine.exportSTL(m).arrayBuffer())
  releaseModel(m)
}
for (const malformed of ['{}', 'null', '[', '[1,1,[]]', '[1000000,500000,[["#000000",true,[[0,0,1,0,0,5000000]]]]]'])
  assert.throws(() => readPixels(raster + '|v1:' + malformed), /proyecto/)
engine.dispose()
console.log('✓ SVG vectorial · curvas, huecos, capas, paleta, recuperación por píxeles y proyecto editable')
