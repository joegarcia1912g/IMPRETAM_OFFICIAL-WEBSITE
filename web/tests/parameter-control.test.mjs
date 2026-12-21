import assert from 'node:assert/strict'
import { parameterProgress, parameterValue } from '../src/editor/parameter-control.js'

const gap = { min: 0.04, max: 0.3, step: 0.02 }
let amount = gap.min
for (let i = 0; i < 8; i++) amount = parameterValue(gap, amount + gap.step)
assert.equal(amount, 0.2)
assert.equal(parameterValue(gap, 0.23), 0.24)
assert.equal(parameterValue(gap, 0), 0.04)
assert.equal(parameterValue(gap, 0.7), 0.3)
const rotation = { min: -180, max: 180, step: 5 }
assert.equal(parameterValue(rotation, -87), -85)
assert.equal(parameterValue(rotation, -90), -90)
assert.equal(parameterValue({ min: 0, max: 10, step: 3 }, 10), 9)
assert.equal(parameterValue({ min: 5, max: 400 }, 501), 400)
assert.equal(parameterProgress(rotation, -180), '0%')
assert.equal(parameterProgress(rotation, 0), '50%')
assert.equal(parameterProgress(rotation, 180), '100%')
assert.equal(parameterProgress({ min: 1.2, max: 4 }, 2), '28.571%')
console.log('✓ Parámetros · límites, giro, holguras decimales y escala')
