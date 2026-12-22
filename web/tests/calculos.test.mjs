import assert from 'node:assert/strict'
import {
  calculateCost, calculateProfit, calculateSpeed, calculateFilament, cents,
} from '../src/tools/print-calculations.js'
import { bedPlan, usableBed } from '../src/tools/stl-analysis.js'

const near = (actual, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`)

const job = {
  grams: 100, kgPrice: 300, waste: 10, setup: 20, hours: 1, minutes: 30, watts: 100,
  kwh: 2, wearRate: 4, extras: 5, qty: 4, markup: 40,
}
const cost = calculateCost(job)
near(cost.grams, 110)
near(cost.energy * job.qty, 0.6)
near(cost.cost, 49.3)
assert.equal(cost.price, 69.02)
assert.equal(cost.total, 276.08)
assert.equal(cost.setup * job.qty, job.setup)
assert.equal(calculateCost({ ...job, setup: 0, waste: 0 }).price, 57.82)
assert.equal(cents(10.075), 10.08)
assert.equal(cents(-10.075), -10.08)
assert.throws(() => calculateCost({ ...job, qty: 0 }), /cantidad/)
assert.throws(() => calculateCost({ ...job, qty: 1e5, hours: 5000, wearRate: 1e5, markup: 1e4 }), /importe/)

const sale = { qty: 2, unitCost: 35, packing: 5, fee: 10, shipping: 10, other: 0, sale: 100, goal: 20 }
const profit = calculateProfit(sale)
assert.equal(profit.margin, 45)
assert.equal(profit.profit, 90)
assert.equal(profit.minimum, 50)
assert.equal(profit.targetPrice, 64.29)
assert.ok(calculateProfit({ ...sale, sale: profit.targetPrice }).margin >= sale.goal)
assert.equal(calculateProfit({ ...sale, sale: profit.minimum }).profit, 0)
assert.equal(calculateProfit({ ...sale, sale: 0 }).margin, null)
assert.equal(calculateProfit({ ...sale, sale: 0 }).profit, -90)
assert.equal(calculateProfit({ ...sale, goal: 90 }).targetPrice, null)
const tiny = { ...sale, qty: 1, unitCost: 0.04, packing: 0, shipping: 0 }
assert.equal(calculateProfit(tiny).targetPrice, 0.07)
assert.ok(calculateProfit({ ...tiny, sale: 0.07 }).margin >= 20)
assert.throws(() => calculateProfit({ ...sale, fee: 100 }), /comisión/)

const request = { width: 0.45, layer: 0.2, maxFlow: 12, target: 100 }
const speed = calculateSpeed(request)
near(speed.flow, 8.14159265359)
near(speed.limit, 147.391309177)
near(speed.rectangularLimit, 133.333333333)
near(calculateSpeed({ ...request, width: 0.2 }).area, Math.PI / 100)
near(calculateSpeed({ ...request, target: speed.limit }).load, 100)
assert.ok(calculateSpeed({ ...request, target: 150 }).load > 100)
assert.throws(() => calculateSpeed({ ...request, layer: 0.6 }), /altura/)
assert.throws(() => calculateSpeed({ ...request, maxFlow: 0 }), /mayores/)

const stock = { weight: 1000, spool: 200, diameter: 1.75, density: 1.24, reserve: 20, qty: 13, piece: 65 }
const roll = calculateFilament(stock)
near(roll.meters, 261.521223145)
assert.equal(roll.available, 780)
assert.equal(roll.count, 12)
assert.equal(roll.leftover, 0)
assert.equal(roll.missing, 65)
assert.equal(calculateFilament({ ...stock, reserve: 800 }).meters, 0)
assert.equal(calculateFilament({ ...stock, weight: 0.3, spool: 0.1, reserve: 0, piece: 0.1 }).count, 2)
assert.equal(calculateFilament({ ...stock, weight: 999.9999999999, spool: 0, reserve: 0, piece: 100 }).count, 9)
assert.throws(() => calculateFilament({ ...stock, reserve: 801 }), /reserva/)
assert.throws(() => calculateFilament({ ...stock, spool: 1100 }), /carrete/)
assert.throws(() => calculateFilament({ ...stock, diameter: 0 }), /diámetro/)

const bed = usableBed([220, 220, 250], 5)
assert.deepEqual(bed, [210, 210, 250])
assert.equal(bedPlan([210, 210, 250], bed).current, true)
assert.equal(bedPlan([210, 210, 250.00001], bed).current, true)
assert.equal(bedPlan([70, 40, 90], [40, 70, 90]).rotated, true)
const side = bedPlan([210, 250, 210], bed)
assert.deepEqual(side.axes, [0,2,1])
assert.equal(side.percent, 100)
assert.equal(bedPlan([400, 400, 500], bed).percent, 50)
assert.equal(bedPlan([300, 300, 300], [200, 200, 200]).percent, 66.66)
assert.throws(() => usableBed(bed, 105), /margen/)
assert.throws(() => bedPlan([1, 2, NaN], bed), /dimensiones/)
console.log('✓ Costos, ganancia, velocidad, filamento y orientación y escala del STL')
