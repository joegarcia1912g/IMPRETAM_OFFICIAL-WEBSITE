export const starter = { pla: 3, petg: 4, minimum: 45, ship: 150, nfc: 20, active: false }
export function cost(item, rates) {
  const unit = item.mat === 'PETG' ? rates.petg : rates.pla
  const base = Math.max(Math.round(rates.minimum * 100), Math.ceil(item.volume * unit * 100))
  return (base + (item.nfc ? Math.round(rates.nfc * 100) : 0)) * item.qty
}
export function amount(lines, mode, rates) {
  const prints = lines.reduce((n, row) => n + cost(row, rates), 0)
  const ship = mode === 'envio' && lines.length ? Math.round(100 * rates.ship) : 0
  return { prints, ship, total: prints + ship }
}
export const colors = [
  'Como el diseño',
  'Negro',
  'Blanco',
  'Rosa',
  'Azul',
  'Rojo',
  'Verde',
  'Naranja',
  'Morado',
]
export const states = {
  demo: 'Prueba · sin cobro',
  pending: 'Pendiente de pago',
  paid: 'Pago confirmado',
  printing: 'En impresión',
  ready: 'Listo para entregar',
  sent: 'En camino',
  done: 'Entregado',
}
