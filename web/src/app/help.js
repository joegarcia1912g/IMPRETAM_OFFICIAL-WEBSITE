import { i, $, $$, esc, norm } from '../shared/common.js'
import { apps } from '../tools/catalog.js'
const entries = [
  [
    '¿Cómo compro un producto?',
    'En el catálogo, elige Filamentos, Repuestos o Creaciones. Puedes consultar precios por WhatsApp. Para los llaveros, elige el archivo STL o indica cuántas piezas quieres que imprimamos. Confirma precio, pago y entrega con el taller.',
    'tienda',
    'Ver catálogo',
    'catalogo tienda comprar compra filamentos repuestos refacciones alien creaciones llaveros whatsapp',
  ],
  [
    '¿Cómo pido una impresión?',
    'En Imprime tu modelo, abre un archivo de tu dispositivo y revisa las medidas. Si hay varias placas o piezas en un 3MF, elige la que quieres imprimir. Pulsa Cotizar impresión, indica la cantidad y agrega la pieza al carrito. En la página pública, adjunta el archivo en WhatsApp para confirmar precio y entrega. Si ves Modo de prueba, usa datos ficticios. Las pruebas no generan cobros ni pasan a producción.',
    'imprime',
    'Imprime tu modelo',
    'tienda carrito checkout vender compra comprar pago cobro pedido pedidos precios envio comprar',
  ],
  [
    '¿Cómo añado una etiqueta NFC?',
    'Primero personaliza tu llavero o placa. Al final de los ajustes puedes activar NFC. Mide la etiqueta, ajusta el hueco y arrastra el disco en el reverso. Puedes pegarla al terminar o insertarla durante una pausa antes de cerrar el hueco. La descarga incluye la cavidad. Si pides la impresión con NFC, la etiqueta física tiene un costo extra por pieza.',
    'apps/llaveros',
    'Ver llaveros y placas',
    'nfc tag etiqueta encapsular pegar hueco',
  ],
  [
    '¿Cómo le pongo bisagras a mi modelo?',
    'En Flexis, pulsa Abrir y elige un STL, 3MF u OBJ de hasta 24 MB. Elige un sólido cerrado. En Plano toca donde va la bisagra y gira el círculo naranja o escribe el ángulo. Revisa el movimiento antes de exportar.',
    'crear/flexi',
    'Abrir Flexis',
    'flexis flexi bisagras bisagra angulo articulado girar cargar importar subir obj',
  ],
  [
    '¿Cómo descargo mi diseño?',
    'Abre una herramienta, cambia las medidas y pulsa Descargar. Elige STL para obtener la geometría o 3MF para incluir colores de referencia. Revisa la pieza en tu laminador antes de imprimirla.',
    'apps',
    'Ver herramientas',
    'descarga bajar exportar guardar stl 3mf colores descargar color archivo',
  ],
  [
    '¿Cómo convierto una foto en 3D?',
    'Abre Foto a litofanía y sube una imagen. Las zonas oscuras tendrán mayor grosor. Es un relieve plano para ver a contraluz.',
    'crear/litofania',
    'Crear litofanía',
    'imagen fotos foto litofania relieve',
  ],
  [
    '¿Cuánto cobro por una impresión?',
    'Consulta el peso y la duración en tu laminador. Ingresa ambos datos, el costo del kilo de material y tu tarifa de electricidad en la calculadora. Agrega el tiempo de trabajo y el empaque como extras.',
    'costos',
    'Calcular en MXN',
    'precio costos coste venta cotizar pesos cuanto cobro cuesta dinero vender',
  ],
  [
    '¿Dónde se guardan mis proyectos?',
    'Mis diseños conserva los proyectos en este navegador y dispositivo. Si borras los datos del sitio perderás lo guardado. Descarga también una copia del modelo.',
    'proyectos',
    'Mis diseños',
    'proyectos guardados registro cuenta datos historial recuperar diseños',
  ],
  [
    '¿Cómo empiezo a imprimir?',
    'Prueba un llavero corto y revisa el tamaño. Abre el STL en tu laminador, selecciona tu impresora y el filamento y revisa la vista por capas. En la academia puedes practicar paso a paso.',
    'aprende',
    'Ir a la academia',
    'empezar empiezo primera imprimir inicio aprendo aprender laminador capas impresora ayuda',
  ],
  [
    '¿Mis fotos se suben a internet?',
    'Los modelos y las fotos se procesan en tu navegador. Si guardas una litofanía en Mis diseños, la foto reducida queda en tu dispositivo. Solo al guardar un STL en Mis archivos o agregarlo al carrito se sube la geometría a tu cuenta. El taller la recibe cuando confirmas el pedido.',
    'crear/litofania',
    'Probar con una foto',
    'privacidad internet suben nube privado',
  ],
]
export function faq() {
  return `<div class="faq"><h2>Preguntas frecuentes</h2>${entries.map(([q, a, path, t]) => `<details><summary>${q} ${i('ChevronDown', 18)}</summary><p>${a}</p><a class="textbutton" href="#${path}">${t}${i('ArrowRight', 15)}</a></details>`).join('')}</div>`
}
export function help() {
  const host = $('#help')
  host.innerHTML = `<div class="chat" hidden><div class="modal-head"><h2>Ayuda de IMPRETAM</h2><button class="icon exit" aria-label="Cerrar ayuda">${i('X')}</button></div><div class="messages" aria-live="polite"><p>¿Qué quieres hacer? Puedo ayudarte a encontrar herramientas o resolver dudas del taller.</p>${entries
    .slice(0, 3)
    .map(([t], j) => `<button class="starter" data-q="${j}">${t}</button>`)
    .join(
      '',
    )}</div><form><input placeholder="Escribe tu pregunta" aria-label="Tu pregunta" required maxlength="140"><button aria-label="Buscar respuesta">${i('Send', 17)}</button></form></div>
 <button class="helper" aria-label="Ayuda">${i('MessageCircle', 21)} <span>Ayuda</span></button>`
  const chat = $('.chat', host),
    messages = $('.messages', host),
    input = $('input', chat)
  $('.helper', host).onclick = () => {
    chat.hidden = !chat.hidden
    if (!chat.hidden) input.focus()
  }
  $('.exit', host).onclick = () => (chat.hidden = true)
  const answer = (s, k) => {
    const words = norm(s)
      .replace(/[^\p{L}\d ]/gu, '')
      .split(/\s+/)
      .filter((w) => w.length > 2)
    const entry =
      k !== undefined ? entries[k] : entries.find((e) => words.some((w) => e[4].split(' ').includes(w)))
    const list = apps
      .filter((a) => words.some((w) => norm([a.title, a.id, a.search].join(' ')).split(' ').includes(w)))
      .slice(0, 3)
    messages.insertAdjacentHTML(
      'beforeend',
      `<div class="ask">${esc(s)}</div><p>${entry ? entry[1] : list.length ? 'Prueba estas herramientas.' : 'Prueba con «llavero», «costos» o «descargar». También puedes consultar las preguntas frecuentes.'}</p>${entry ? `<a href="#${entry[2]}">${entry[3]} ↗</a>` : list.length ? list.map((a) => `<a href="${a.path}">${a.title} ↗</a>`).join('') : '<a href="#preguntas">Ver preguntas frecuentes ↗</a>'}`,
    )
    messages.scrollTop = messages.scrollHeight
    input.value = ''
  }
  $$('.starter', host).forEach((b) => (b.onclick = () => answer(b.textContent, +b.dataset.q)))
  $('form', chat).onsubmit = (e) => {
    e.preventDefault()
    if (input.value.trim()) answer(input.value.trim())
  }
}
