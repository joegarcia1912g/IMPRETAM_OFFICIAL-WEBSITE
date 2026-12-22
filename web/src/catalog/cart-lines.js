// Catalog quotes are public selections, independent of uploaded print jobs.
// Whitelist fields on every read and write. Prices are never part of a selection.
export function catalogLines(value) {
  const merged = new Map()
  if (!Array.isArray(value)) return []
  for (const line of value) {
    const { sku, qty, name, digital } = line || {}
    if (typeof sku !== 'string' || !/^[a-z0-9._:-]{1,100}$/i.test(sku)) continue
    if (!Number.isSafeInteger(qty) || qty < 1) continue
    const current = merged.get(sku)
    const total = (current?.qty || 0) + qty
    if (!Number.isSafeInteger(total)) continue
    merged.set(sku, {
      sku,
      qty: digital === true ? 1 : total,
      name: typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 160) || sku : sku,
      digital: digital === true,
    })
  }
  return [...merged.values()]
}

export function catalogSummary(rows, priceFor) {
  let subtotal = 0
  let unknown = 0
  const lines = catalogLines(rows).map((line) => {
    const offer = priceFor(line.sku, line.qty)
    const amount = Math.round(offer.priceMXN * 100) * line.qty
    const cents = amount > 0 && Number.isSafeInteger(subtotal + amount) ? amount : null
    if (cents == null) unknown++
    else subtotal += cents
    return { ...line, offer, cents }
  })
  return { lines, subtotal, unknown }
}

export function catalogRequest(rows) {
  return {
    version: 1,
    type: 'catalog-quote',
    lines: catalogLines(rows).map(({ sku, qty }) => ({ sku, qty })),
  }
}
