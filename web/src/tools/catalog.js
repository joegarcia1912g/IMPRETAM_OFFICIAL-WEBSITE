import { nfcTools } from '../shared/nfc-tools.js'
import { i, fav } from '../shared/common.js'
export const cats = [
  ['todo', 'Todas', 'LayoutGrid', '#6638e9'],
  ['llaveros', 'Llaveros', 'KeyRound', '#e34284'],
  ['fidgets', 'Fidgets', 'RotateCcw', '#f26837'],
  ['clickers', 'Clickers', 'MousePointer2', '#187c91'],
  ['nombres', 'Nombres y regalos', 'Gift', '#9651ef'],
  ['hogar', 'Decoración', 'House', '#00a584'],
  ['foto', 'Foto a 3D', 'Image', '#357ef7'],
  ['organiza', 'Organización', 'Boxes', '#ee8027'],
  ['negocio', 'Negocios y letreros', 'BriefcaseBusiness', '#137aa9'],
  ['juego', 'Juegos', 'Gamepad2', '#de4996'],
  ['edita', 'Editar 3D', 'Box', '#276ae0'],
  ['calculo', 'Calculadoras', 'Calculator', '#8754e4'],
]
const data = [
  [
    'placa',
    'Llavero de placa de auto',
    'llaveros',
    'Elige tu estado y escribe tu matrícula.',
    'auto mexico coche carro cdmx placas nfc tag',
  ],
  [
    'florero',
    'Florero en espiral',
    'hogar',
    'Combina pétalos, ondas y pliegues con un giro en espiral.',
    'vase jarron macetas flores',
  ],
  [
    'costos',
    'Costo de impresión',
    'calculo negocio',
    'Cotiza piezas en pesos mexicanos.',
    'precios calcular costos ventas dinero mxn vender',
  ],
  [
    'mascota',
    'Placa para mascotas',
    'llaveros nombres',
    'Añade el nombre de tu mascota y un teléfono de contacto.',
    'perro gato hueso collar placa nfc tag redonda huella ovalada telefono',
  ],
  [
    'maceta',
    'Maceta geométrica',
    'hogar',
    'Elige la forma de la maceta y añade orificios de drenaje.',
    'planta jardin suculenta',
  ],
  [
    'nombre',
    'Llavero con nombre',
    'llaveros nombres',
    'Elige las letras, el borde y los colores.',
    'keychain nombres personalizado regalo nfc tag',
  ],
  [
    'letrero',
    'Nombre de escritorio',
    'nombres negocio',
    'Crea letras con soporte para tu mesa.',
    'cartel negocio rotulo señal letrero nombre fiesta',
  ],
  [
    'litofania',
    'Foto a contraluz',
    'foto hogar nombres',
    'Crea una litofanía que revela tu foto al iluminarla por detrás.',
    'imagen fotos foto lampara relieve litofanía litofania',
  ],
  [
    'qr',
    'Código QR en 3D',
    'negocio',
    'Convierte un enlace o texto en una placa.',
    'wifi menus qr links redes',
  ],
  [
    'bloques',
    'Arte con bloques',
    'juego nombres',
    'Dibuja un personaje píxel por píxel.',
    'juego pixel arte ajolote',
  ],
  [
    'lampara',
    'Pantalla para lámpara',
    'hogar',
    'Modela una pantalla acanalada para luz LED.',
    'lamparas luz iluminacion',
  ],
  [
    'separador',
    'Separador de libros',
    'nombres',
    'Diseña un marcapáginas personalizado.',
    'lectura marcador regalo escuela',
  ],
  [
    'organizador',
    'Caja organizadora',
    'organiza hogar',
    'Define las filas y columnas de tu bandeja.',
    'organizador oficina cajon caja bandeja',
  ],
  [
    'cortador',
    'Cortador de figuras',
    'hogar juego',
    'Elige la silueta y ajusta sus medidas.',
    'moldes galletas plastilina estrella corazon flor',
  ],
  [
    'vaso',
    'Portavasos grabado',
    'nombres hogar',
    'Graba un nombre sobre un disco.',
    'coaster taza vasos cocina',
  ],
  [
    'lapicero',
    'Portalápices',
    'organiza',
    'Cambia la altura y el diseño de tu portalápices.',
    'lapicero oficina portalapices escritorio',
  ],
  [
    'ganancia',
    'Ganancia por venta',
    'calculo negocio',
    'Considera comisiones, envíos y empaque.',
    'ganancias ventas precio calcular margen utilidad',
  ],
  [
    'velocidad',
    'Velocidad de impresión',
    'calculo',
    'Calcula la velocidad según el flujo.',
    'flujo filamento velocidad boquilla',
  ],
  [
    'stl',
    'Visor y editor 3D',
    'edita',
    'Mide, gira y escala archivos STL, 3MF u OBJ.',
    'archivo modelo stl 3mf obj zip escala importar visor subir girar modificar makerworld printables enlace',
  ],
  [
    'filamento',
    'Metros de filamento',
    'calculo',
    'Convierte gramos de material en metros.',
    'gramos peso densidad pla abs material bobina metros',
  ],
  [
    'flexi',
    'Creador de flexis',
    'juego fidgets edita',
    'Crea una figura articulada con un ejemplo o con tu propio modelo.',
    'flexi maker stl obj 3mf cargar importar subir archivo bisagras articulated juguete articulado flexitoys articulaciones uniones ajolote dragon tiburon buddy vaso resorte giro twist spring',
  ],
]
const additions = [
  ['kitcard', 'Kit Card', 'juego nombres negocio', 'Convierte un objeto en piezas que se desprenden y encajan.', 'tarjeta armable kit card maqueta montaje encaje avión tiburón dinosaurio objeto 3mf stl'],
  ['imagen', 'Llavero desde imagen', 'llaveros foto', 'Crea un llavero a color a partir de un PNG o JPG.', 'foto logo png jpeg image keychain'],
  ['infinito', 'Cubo infinito', 'fidgets juego', 'Graba un nombre o un símbolo en cada bloque.', 'cubo articulado antiestrés infinity cube nombre iniciales letras patrón corazón estrella'],
  ['vector', 'SVG a 3D', 'foto negocio', 'Crea una placa en relieve a partir de tu logotipo.', 'svg logo vector letrero 3mf'],
  ['anfora', 'Jarrón decorativo', 'hogar', 'Combina seis acabados y ajusta el giro, el cuello y la boca.', 'ánfora florero jarrón decoración vase rombos espiga'],
  ['casita', 'Llavero en forma de casa', 'llaveros nombres organiza', 'Identifica tus llaves con un nombre o el número de tu casa.', 'llave de casa hogar domicilio home house keychain'],
  ['orbita', 'Aros giratorios', 'fidgets juego', 'Elige cuántos aros giran y ajusta el espacio entre ellos.', 'fidget spinner orbita anillos antiestrés'],
  ['clicker', 'Llavero clicker', 'clickers llaveros', 'Elige la forma y el color del botón. Requiere un interruptor mecánico.', 'switch mx keyboard keycap llavero tecla antiestrés'],
  ['arcoiris', 'Arcos decorativos', 'hogar nombres', 'Combina colores en arcos que encajan entre sí.', 'rainbow home decor arcoíris adorno'],
  ['medalla', 'Medalla personalizada', 'nombres', 'Pon el premio en relieve y añade una cinta.', 'nombre regalo premio medal gift name trofeo'],
  ['flecha', 'Señal de dirección', 'negocio', 'Escribe el destino y elige hacia dónde apunta.', 'negocios letreros cartel arrow signs dirección'],
  ['cables', 'Organizador de cables', 'organiza', 'Ajusta las ranuras al grosor de tus cables.', 'peine para cables desk organizing cable holder escritorio'],
  ['hotel', 'Identificador de habitación', 'negocio llaveros', 'Añade el nombre del hotel y el número de cuarto a las llaves.', 'llave de hotel llavero recepción hospedaje cabaña renta alojamiento posada motel negocio keychain'],
  ['riel', 'Deslizador de bolsillo', 'fidgets juego', 'Diseña un botón que se desliza por un riel.', 'fidget slider antiestrés corredera'],
  ['teclado', 'Mini teclado clicker', 'clickers juego', 'Combina de dos a cinco teclas con interruptores mecánicos.', 'keyboard switch mx keycap teclado mecánico antiestrés'],
  ['joyero', 'Joyero floral', 'hogar organiza', 'Ajusta los pétalos y el cono para anillos.', 'decoración home decor bandeja jewelry rings'],
  ['estrella', 'Estrella con nombre', 'nombres hogar', 'Crea un adorno para colgar con un nombre.', 'regalos gifts names navidad star'],
  ['brocas', 'Soporte para brocas', 'organiza', 'Distribuye los huecos por filas y columnas.', 'organizador taller herramientas bits organizing'],
  ['horario', 'Horario de atención', 'negocio', 'Escribe los días y las horas de tu negocio.', 'letrero cartel local business signs abierto'],
  ['revisar-stl', 'Revisor de STL', 'edita', 'Detecta errores en la malla y revisa si cabe en tu impresora.', 'stl 3mf zip makerworld printables enlace verificar malla errores soportes imprimible check mesh'],
]
const previews = import.meta.glob('../assets/tools/*.webp', { eager: true, query: '?url', import: 'default' })
const featured = ['kitcard', 'nombre', 'imagen', 'infinito', 'clicker', 'anfora', 'vector', 'orbita', 'medalla', 'flexi', 'cables']
const directory = [...additions, ...data]
const ordered = [
  ...featured.map(key => directory.find(([id]) => id === key)),
  ...directory.filter(([id]) => !featured.includes(id)),
]
export const apps = ordered.map(([id, title, groups, desc, search]) => ({
  id,
  title,
  groups: groups.split(' '),
  desc,
  img: id,
  search: nfcTools.includes(id) ? search + ' etiqueta tag nfc' : search,
  path: ['revisar-stl', 'costos', 'ganancia', 'velocidad', 'filamento'].includes(id) ? '#' + id : '#crear/' + id,
}))
export const appBy = (id) => apps.find((a) => a.id === id)
// The same image is available in the directory, search and saved projects
// without loading any of the editors or their stylesheets.
export const toolPhoto = id => previews['../assets/tools/' + id + '.webp']
export function picture(id) {
  const src = toolPhoto(id)
  return `<img class="pic toolRender" alt="" loading="lazy" decoding="async" width="450" height="300" src="${src}">`
}
export function card(a) {
  const preview = a.path.startsWith('#crear/') && a.id !== 'stl'
  return `<article class="tool"><a href="${a.path}"><div class="thumb">${picture(a.img)}</div>
    <div class="tooltxt">${preview ? '<span class="toolTag">Personalizable</span>' : ''}
      <h3>${a.title}</h3><p>${a.desc}</p></div></a>
    ${preview ? `<button type="button" data-preview-tool="${a.id}" aria-label="Ver ${a.title} en 3D" aria-haspopup="dialog">${i('Box', 17)} Ver en 3D</button>` : ''}
    ${nfcTools.includes(a.id) ? `<a class="nfcShortcut" href="${a.path}/nfc" aria-label="Personalizar NFC en ${a.title}">NFC</a>` : ''}${fav(a.id)}</article>`
}
export const cards = (list) => '<div class="gallery">' + list.map(card).join('') + '</div>'
export const chips = (active) =>
  cats
    .map(
      ([key, n, ic, c]) =>
        `<button data-cat="${key}" aria-pressed="${key === active}" style="--c:${c}">${i(ic, 16)}${n}</button>`,
    )
    .join('')
