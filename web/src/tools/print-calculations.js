// Keep estimates unrounded until an amount is charged. Compensate only for
// floating-point noise at a half cent or an exact whole-piece boundary.
function tolerance(value) {
  return Math.abs(value) * Number.EPSILON * 2
}
export function cents(amount) {
  const magnitude = Math.abs(amount * 100)
  const value = Math.round(magnitude + tolerance(magnitude))
  if (!Number.isSafeInteger(value)) throw Error('El importe es demasiado grande. Revisa los precios y la cantidad.')
  return value === 0 ? 0 : Math.sign(amount) * value / 100
}

function quantity(qty) {
  if (!Number.isSafeInteger(qty) || qty < 1) throw Error('Indica una cantidad entera de al menos una pieza.')
}

export function calculateCost(v) {
  quantity(v.qty)
  const duration = v.hours + v.minutes / 60
  const grams = v.grams * (1 + (v.waste ?? 0) / 100)
  const material = (grams / 1000) * v.kgPrice
  const energy = (duration * v.watts) / 1000
  const power = energy * v.kwh
  const wear = duration * v.wearRate
  const setup = (v.setup ?? 0) / v.qty
  const cost = material + power + wear + v.extras + setup
  const price = cents(cost * (1 + v.markup / 100))
  return { material, energy, power, wear, setup, grams, cost, price, total: cents(price * v.qty) }
}

export function calculateProfit(v) {
  quantity(v.qty)
  if (!(v.fee >= 0 && v.fee < 100)) throw Error('La comisión debe ser menor al 100 %.')
  const revenue = cents(v.sale * v.qty)
  const production = cents((v.unitCost + v.packing) * v.qty)
  const commission = cents((revenue * v.fee) / 100)
  const expense = cents(production + v.shipping + v.other)
  const profit = cents(revenue - expense - commission)
  const margin = revenue > 0 ? (profit / revenue) * 100 : null
  function unitPrice(goal) {
    if (v.fee + goal >= 100) return null
    const denominator = v.qty * (100 - v.fee - goal)
    const scaled = (expense * 10000) / denominator
    let value = Math.max(goal > 0 ? 1 : 0, Math.ceil(scaled - tolerance(scaled)))
    if (!Number.isSafeInteger(value * v.qty)) return null
    // A commission rounded up to the cent can put a small sale below its goal.
    // Allow for at most half a cent on the whole order in that case.
    const sales = value * v.qty
    const earned = sales - Math.round(expense * 100) - Math.round(cents(sales * v.fee / 10000) * 100)
    if (earned * 100 < sales * goal) value = Math.ceil((expense * 10000 + 50) / denominator)
    return Number.isSafeInteger(value * v.qty) ? value / 100 : null
  }
  return { revenue, production, commission, profit, margin,
    minimum: unitPrice(0), targetPrice: unitPrice(v.goal ?? 0) }
}

export function calculateSpeed(v) {
  if (![v.width, v.layer, v.maxFlow, v.target].every(n => Number.isFinite(n) && n > 0))
    throw Error('Indica medidas, flujo y velocidad mayores que cero.')
  if (v.layer > v.width) throw Error('Para una línea aplanada, la altura de capa no puede superar el ancho de línea.')
  // Two semicircles of diameter h plus a central rectangle of width w - h.
  const area = v.layer * (v.width - v.layer) + Math.PI * (v.layer / 2) ** 2
  const flow = v.target * area
  const limit = v.maxFlow / area
  return { area, flow, limit, load: (flow / v.maxFlow) * 100,
    rectangularLimit: v.maxFlow / (v.width * v.layer) }
}

export function calculateFilament(v) {
  const qty = v.qty ?? 1
  quantity(qty)
  if (![v.diameter, v.density, v.piece].every(n => Number.isFinite(n) && n > 0))
    throw Error('El diámetro, la densidad y el consumo deben ser mayores que cero.')
  const net = v.weight - v.spool
  if (net < 0) throw Error('El carrete vacío pesa más que el total en la báscula.')
  const reserve = v.reserve ?? 0
  if (reserve < 0 || reserve > net + tolerance(v.weight))
    throw Error('La reserva debe estar entre cero y el peso neto del filamento.')
  const available = Math.max(0, net - reserve)
  // A filament cross section of 1 mm² has a volume of 1 cm³ per meter.
  const massPerMeter = Math.PI * (v.diameter / 2) ** 2 * v.density
  const ratio = available / v.piece
  const count = Math.floor(ratio + tolerance(v.weight) / v.piece)
  const order = qty * v.piece
  return { net, available, massPerMeter, meters: available / massPerMeter,
    count, leftover: Math.max(0, available - count * v.piece), order,
    missing: qty <= count ? 0 : Math.max(0, order - available) }
}
