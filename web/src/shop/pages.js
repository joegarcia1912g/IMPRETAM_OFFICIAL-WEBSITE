// GitHub Pages only serves static files. Quotes stay in this browser.
export const quoteOnly = import.meta.env.MODE === 'production'

export const fileStorage = quoteOnly
  ? 'En Mis archivos puedes abrir modelos de este dispositivo. Aquí no hay almacenamiento de cuenta ni historial de pedidos en línea.'
  : 'Los STL guardados y los pedidos se registran en el servidor para tu sesión de invitado o tu cuenta.'

export const sendQuote = '«Cotizar por WhatsApp» prepara un resumen sin precio confirmado. Adjunta el archivo y envía el mensaje para solicitar la cotización.'

export const pages = {
  tienda: 'Tienda',
  cuenta: 'Mi cuenta',
  mayoreo: 'Programa de mayoreo',
  archivos: 'Mis archivos 3D',
  carrito: 'Carrito',
  checkout: quoteOnly ? 'Cotización' : 'Finalizar pedido',
  pedidos: 'Mis pedidos',
  pedido: 'Detalle del pedido',
  taller: 'Panel del taller',
}
