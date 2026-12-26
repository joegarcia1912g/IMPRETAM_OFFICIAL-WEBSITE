import { catalogSku, keychainNames } from '../catalog/catalog-keys.js'
import { rolls } from '../catalog/products.js'
import { catalogLines } from '../catalog/cart-lines.js'

// Budgets are starting points for a quote. They never set unit prices or unlock membership.
export const packs = [
  {
    id: 'inicio', title: 'Primeras ventas', budget: 1000,
    description: '12 llaveros impresos', hint: 'Para vender en bazares o por redes, sin impresora.',
    contents: { 'LLAVERO-LUMA-PIEZA': 4, 'LLAVERO-NAVE-PIEZA': 4, 'LLAVERO-PIXEL-PIEZA': 4 },
  },
  {
    id: 'filamento', title: 'Tienda maker', budget: 3000,
    description: '8 bobinas de PLA Pro', hint: 'Para surtir filamento en cuatro colores.',
    contents: { 'PLA-NEGRO': 2, 'PLA-BLANCO': 2, 'PLA-ROJO': 2, 'PLA-VERDE': 2 },
  },
  {
    id: 'mixto', title: 'Surtido mixto', budget: 6000,
    description: '30 llaveros y 10 bobinas', hint: 'Para ofrecer impresiones e insumos en un solo pedido.',
    contents: {
      'LLAVERO-LUMA-PIEZA': 10, 'LLAVERO-NAVE-PIEZA': 10, 'LLAVERO-PIXEL-PIEZA': 10,
      'PLA-NEGRO': 3, 'PLA-BLANCO': 3, 'PLA-ROJO': 2, 'PLA-VERDE': 2,
    },
  },
]

export const products = [
  ...keychainNames.map(name => ({
    sku: catalogSku({name},'pieza'), name: 'Llavero '+name, detail: 'Pieza impresa',
  })),
  ...rolls.map(roll => ({ sku: catalogSku(roll), name: roll.name, detail: 'Bobina · 1.75 mm' })),
]

export function packSelection(contents, budget, optionalBudget = false) {
  if (!(optionalBudget && budget === null) && (!Number.isSafeInteger(budget) || budget < 1 || budget > 9999999))
    throw Error('Indica un presupuesto en pesos enteros de 1 a 9,999,999.')
  const rows = products.flatMap(({sku,name,detail}) => {
    const qty = contents[sku] ?? 0
    if (!Number.isSafeInteger(qty) || qty < 0 || qty > 9999)
      throw Error('Usa cantidades enteras de 0 a 9,999 por producto.')
    return qty ? [{sku, name: name+' · '+detail, qty, digital:false}] : []
  })
  if (!rows.length) throw Error('Agrega al menos una pieza para preparar tu pedido.')
  return {
    budget, rows,
    quantity: rows.reduce((n,row)=>n+row.qty,0),
    contents: rows.map(row=>row.qty+' × '+row.name+' ('+row.sku+')'),
  }
}

export function appendPack(current,selection) {
  const lines = catalogLines(current)
  for (const row of selection.rows) {
    const previous = lines.find(line=>line.sku===row.sku)
    if (!Number.isSafeInteger((previous?.qty || 0)+row.qty))
      throw Error('Revisa las cantidades del carrito antes de agregar este paquete.')
  }
  return catalogLines([...lines,...selection.rows])
}
