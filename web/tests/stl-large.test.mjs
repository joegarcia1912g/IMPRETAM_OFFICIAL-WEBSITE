// Opt-in only. Run each size in a separate process to return all memory to
// the OS before creating the next model. Nothing is uploaded or saved.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { freemem } from 'node:os'
import { fileURLToPath } from 'node:url'
import { analyzeSTL } from '../src/shared/print-rate.js'
import { inspectSTL, maxTriangles } from '../src/tools/stl-analysis.js'
import { repairSTL } from '../src/tools/stl-repair.js'
import { slicer } from '../src/tools/stl-layers.js'

const MiB = 1024 ** 2
const sections = 500
const height = 180

// Closed, fluted solid with a twisting profile, a base and a lid. Two rings
// suffice to write the binary triangles directly, without a parallel JS mesh.
function makeModel(count) {
  const view = new DataView(new ArrayBuffer(84 + count * 50))
  view.setUint32(80, count, true)
  const levels = count / (2 * sections) - 1
  let offset = 96
  function face(a, b, c) {
    for (let k = 0; k < 3; k++) {
      view.setFloat32(offset + 4 * k, a[k], true)
      view.setFloat32(offset + 12 + 4 * k, b[k], true)
      view.setFloat32(offset + 24 + 4 * k, c[k], true)
    }
    offset += 50
  }
  let last = Array.from({ length: sections }, () => new Float32Array(3))
  let row = Array.from({ length: sections }, () => new Float32Array(3))
  const bottom = [0, 0, 0], top = [0, 0, height]
  for (let j = 0; j <= levels; j++) {
    for (let i = 0; i < sections; i++) {
      const a = 2 * Math.PI * i / sections
      const radius = 35 + 4 * Math.sin(12 * a + 6 * j / levels)
      row[i][0] = radius * Math.cos(a)
      row[i][1] = radius * Math.sin(a)
      row[i][2] = height * j / levels
    }
    for (let i = 0; i < sections; i++) {
      const k = (i + 1) % sections
      if (j === 0) face(bottom, row[k], row[i])
      else {
        face(last[i], last[k], row[k])
        face(last[i], row[k], row[i])
        if (j === levels) face(top, row[i], row[k])
      }
    }
    const prior = last
    last = row
    row = prior
  }
  assert.equal(offset, view.byteLength + 12)
  return view.buffer
}

function peak() {
  return Math.round(process.resourceUsage().maxRSS / 1024)
}

function sampleCuts(input, origin, metrics) {
  const prepare = performance.now()
  const slice = slicer(input, origin, height)
  metrics.indexMs = Math.round(performance.now() - prepare)
  const times = []
  for (let i = 0; i < 120; i++) {
    const at = performance.now()
    const edges = slice(height * (i + 0.321) / 120)
    times.push(performance.now() - at)
    assert.equal(edges.length, sections * 2 * 4)
    assert.ok(edges.every(Number.isFinite))
  }
  times.sort((a, b) => a - b)
  metrics.sectionP95Ms = +times[113].toFixed(2)
}

function run(millions) {
  const count = millions * 1_000_000
  assert.ok(freemem() > (300 + 220 * millions) * MiB, 'Memoria libre insuficiente para esta prueba opcional.')
  const metrics = { triangles: count }
  const input = makeModel(count)
  metrics.bytes = input.byteLength
  assert.throws(() => analyzeSTL(input), /600 000/)
  globalThis.gc()
  const start = performance.now()
  const { info, origin } = inspectSTL(input)
  metrics.inspectMs = Math.round(performance.now() - start)
  metrics.inspectPeakMiB = peak()
  assert.equal(info.problem, undefined)
  assert.equal(info.inverted, false)
  assert.equal(info.triangles, count)
  assert.equal(info.size[2], height)
  const expected = Math.PI * height * (35 * 35 + 4 * 4 / 2) / 1000
  assert.ok(Math.abs(info.volume / expected - 1) < 0.001)
  globalThis.gc()
  sampleCuts(input, origin, metrics)
  globalThis.gc()
  // Reverse one wall triangle. No extra source buffer is needed for the test.
  const pair = new Uint8Array(input, 96 + 50 * (count / 2), 24)
  const original = new Uint8Array(input, pair.byteOffset, 36).slice()
  pair.copyWithin(0, 12)
  pair.set(original.subarray(0, 12), 12)
  const damaged = inspectSTL(input).info
  assert.ok(damaged.problem)
  globalThis.gc()
  const repair = performance.now()
  const copy = repairSTL(input, damaged)
  metrics.repairMs = Math.round(performance.now() - repair)
  metrics.peakMiB = peak()
  assert.equal(copy.changes.reversed, 1)
  assert.equal(copy.info.problem, undefined)
  assert.equal(copy.info.triangles, count)
  assert.ok(Math.abs(copy.info.volume - info.volume) < 1e-6)
  assert.deepEqual(copy.info.size, info.size)
  assert.deepEqual(pair.subarray(0, 12), original.subarray(12, 24))
  // Reversing A-B-C twice may output B-C-A, the same oriented triangle.
  const result = new Uint8Array(copy.binary, pair.byteOffset, 36)
  assert.deepEqual(result.subarray(0, 24), original.subarray(12))
  assert.deepEqual(result.subarray(24), original.subarray(0, 12))
  console.log(JSON.stringify(metrics))
}

const [mode, value] = process.argv.slice(2)
if (mode === '--run') {
  for (const n of value ? [Number(value)] : [1, 2, 3]) {
    assert.ok([1, 2, 3].includes(n))
    const args = ['--expose-gc', fileURLToPath(import.meta.url), '--child', String(n)]
    const result = spawnSync(process.execPath, args, { stdio: 'inherit' })
    if (result.error) throw result.error
    if (result.status !== 0) process.exit(result.status ?? 1)
  }
} else if (mode === '--child') {
  assert.ok([1, 2, 3].includes(Number(value)))
  run(Number(value))
} else {
  console.log('Prueba opcional de hasta ' + maxTriangles + ' triángulos. Usa --run o --run 1, 2 o 3.')
}
