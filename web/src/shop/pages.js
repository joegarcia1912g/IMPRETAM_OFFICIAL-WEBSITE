// GitHub Pages only serves static files. Quotes stay in this browser.
export const quoteOnly = import.meta.env.MODE === 'production'

export const pages = {
  tienda: 'Tienda',
  cuenta: 'Mi cuenta',
  mayoreo: 'Programa de mayoreo',
  archivos: 'Mis archivos 3D',
  carrito: 'Carrito',
  checkout: 'Finalizar pedido',
  pedidos: 'Mis pedidos',
  pedido: 'Detalle del pedido',
  taller: 'Panel del taller',
}
