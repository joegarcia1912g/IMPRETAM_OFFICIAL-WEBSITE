import { nfcTools } from '../shared/nfc-tools.js'
import { i, fav } from '../shared/common.js'
import '../assets/hero.webp'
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
    'Llavero de placa',
    'llaveros',
    'Elige tu estado y escribe tu matrícula.',
    1,
    'auto mexico coche carro cdmx placas nfc tag',
  ],
  [
    'florero',
    'Florero en espiral',
    'hogar',
    'Ajusta las estrías, la altura y el giro.',
    2,
    'vase jarron macetas flores',
  ],
  [
    'costos',
    'Costo de impresión',
    'calculo negocio',
    'Cotiza piezas en pesos mexicanos.',
    3,
    'precios calcular costos ventas dinero mxn vender',
  ],
  [
    'mascota',
    'Placa para mascotas',
    'llaveros nombres',
    'Agrega un nombre y un teléfono.',
    5,
    'perro gato hueso collar placa nfc tag redonda huella ovalada telefono',
  ],
  [
    'maceta',
    'Maceta geométrica',
    'hogar',
    'Crea facetas y añade drenaje.',
    4,
    'planta jardin suculenta',
  ],
  [
    'nombre',
    'Llavero con nombre',
    'llaveros nombres',
    'Elige las letras, el borde y los colores.',
    0,
    'keychain nombres personalizado regalo nfc tag',
  ],
  [
    'letrero',
    'Nombre de escritorio',
    'nombres negocio',
    'Crea letras con soporte para tu mesa.',
    6,
    'cartel negocio rotulo señal letrero nombre fiesta',
  ],
  [
    'litofania',
    'Foto a litofanía',
    'foto hogar nombres',
    'Convierte tu foto en un relieve a contraluz.',
    10,
    'imagen fotos foto lampara relieve litofania',
  ],
  [
    'qr',
    'Código QR en 3D',
    'negocio',
    'Convierte un enlace o texto en una placa.',
    7,
    'wifi menus qr links redes',
  ],
  [
    'bloques',
    'Arte con bloques',
    'juego nombres',
    'Dibuja un personaje píxel por píxel.',
    19,
    'juego pixel arte ajolote',
  ],
  [
    'lampara',
    'Pantalla para lámpara',
    'hogar',
    'Modela una pantalla acanalada para luz LED.',
    8,
    'lamparas luz iluminacion',
  ],
  [
    'separador',
    'Separador de libros',
    'nombres',
    'Diseña un marcapáginas personalizado.',
    11,
    'lectura marcador regalo escuela',
  ],
  [
    'organizador',
    'Caja organizadora',
    'organiza hogar',
    'Define las filas y columnas de tu bandeja.',
    9,
    'organizador oficina cajon caja bandeja',
  ],
  [
    'cortador',
    'Cortador de figuras',
    'hogar juego',
    'Elige la silueta y ajusta sus medidas.',
    12,
    'moldes galletas plastilina estrella corazon flor',
  ],
  [
    'vaso',
    'Portavasos grabado',
    'nombres hogar',
    'Graba un nombre sobre un disco.',
    13,
    'coaster taza vasos cocina',
  ],
  [
    'lapicero',
    'Portalápices',
    'organiza',
    'Personaliza un vaso de escritorio.',
    14,
    'lapicero oficina portalapices escritorio',
  ],
  [
    'ganancia',
    'Ganancia por venta',
    'calculo negocio',
    'Considera comisiones, envíos y empaque.',
    15,
    'ganancias ventas precio calcular margen utilidad',
  ],
  [
    'velocidad',
    'Velocidad de impresión',
    'calculo',
    'Calcula la velocidad según el flujo.',
    16,
    'flujo filamento velocidad boquilla',
  ],
  [
    'stl',
    'Visor y editor 3D',
    'edita',
    'Mide, gira y escala archivos STL, 3MF u OBJ.',
    17,
    'archivo modelo stl 3mf obj escala importar visor subir girar modificar',
  ],
  [
    'filamento',
    'Metros de filamento',
    'calculo',
    'Convierte gramos de material en metros.',
    18,
    'gramos peso densidad pla abs material bobina metros',
  ],
  [
    'flexi',
    'Creador de flexis',
    'juego fidgets edita',
    'Convierte un STL, 3MF u OBJ en una figura articulada.',
    20,
    'flexi maker stl obj 3mf cargar importar subir archivo bisagras articulated juguete articulado flexitoys articulaciones uniones ajolote dragon tiburon buddy vaso resorte giro twist spring',
  ],
]
// An image key links each tool to a render of its default model.
const additions = [
  ['imagen', 'Llavero desde imagen', 'llaveros foto', 'Convierte un PNG o JPG en un llavero a color.', 'foto logo png jpeg image keychain'],
  ['infinito', 'Cubo infinito', 'fidgets juego', 'Ajusta los bloques y la holgura de las bisagras.', 'cubo articulado antiestrés infinity cube'],
  ['vector', 'SVG a 3D', 'foto negocio', 'Crea una placa en relieve a partir de tu logotipo.', 'svg logo vector letrero 3mf'],
  ['anfora', 'Ánfora decorativa', 'hogar', 'Moldea el cuerpo, el cuello y la boca del jarrón.', 'florero jarrón decoracion vase'],
  ['casita', 'Llavero de casa', 'llaveros nombres', 'Añade un nombre o número a la fachada.', 'llaves home house keychain casa'],
  ['orbita', 'Aros giratorios', 'fidgets juego', 'Elige los aros, las ondas y la holgura de giro.', 'fidget spinner orbita anillos antiestrés'],
  ['clicker', 'Llavero clicker', 'clickers llaveros', 'Diseña la base y la tecla para un interruptor MX.', 'switch keyboard keycap llavero'],
  ['arcoiris', 'Arcos decorativos', 'hogar nombres', 'Combina colores en arcos que encajan entre sí.', 'rainbow home decor arcoíris adorno'],
  ['medalla', 'Medalla personalizada', 'nombres', 'Pon el premio en relieve y añade una cinta.', 'nombre regalo premio medal gift name trofeo'],
  ['flecha', 'Señal de dirección', 'negocio', 'Escribe el destino y elige hacia dónde apunta.', 'negocios letreros cartel arrow signs dirección'],
  ['cables', 'Peine para cables', 'organiza', 'Ajusta las ranuras al diámetro de tus cables.', 'desk organizing cable holder escritorio'],
  ['hotel', 'Llavero de hotel', 'llaveros nombres', 'Añade el nombre del hotel y la habitación.', 'retro keychain motel llaves'],
  ['riel', 'Deslizador de bolsillo', 'fidgets juego', 'Configura el riel y su botón móvil.', 'fidget slider antiestrés corredera'],
  ['teclado', 'Mini teclado clicker', 'clickers juego', 'Crea una fila de teclas para interruptores MX.', 'keyboard switch keycap teclado mecánico'],
  ['joyero', 'Joyero floral', 'hogar organiza', 'Ajusta los pétalos y el cono para anillos.', 'decoración home decor bandeja jewelry rings'],
  ['estrella', 'Estrella con nombre', 'nombres hogar', 'Crea un adorno para colgar con un nombre.', 'regalos gifts names navidad star'],
  ['brocas', 'Soporte para brocas', 'organiza', 'Distribuye los huecos por filas y columnas.', 'organizador taller herramientas bits organizing'],
  ['horario', 'Horario de atención', 'negocio', 'Escribe los días y las horas de tu negocio.', 'letrero cartel local business signs abierto'],
  ['revisar-stl', 'Revisor de STL', 'edita', 'Comprueba la malla y el espacio de impresión.', 'stl verificar malla errores soportes imprimible check mesh'],
]
const previews = import.meta.glob('../assets/tools/*.webp', { eager: true, query: '?url', import: 'default' })
const tools = additions.map(([id,title,groups,desc,search]) => [id,title,groups,desc,id,search])
const featured = ['nombre', 'imagen', 'infinito', 'clicker', 'anfora', 'vector', 'orbita', 'medalla', 'flexi', 'cables']
const directory = [...tools, ...data]
const ordered = [
  ...featured.map(key => directory.find(([id]) => id === key)),
  ...directory.filter(([id]) => !featured.includes(id)),
]
export const apps = ordered.map(([id, title, groups, desc, img, search]) => ({
  id,
  title,
  groups: groups.split(' '),
  desc,
  img,
  search: nfcTools.includes(id) ? search + ' etiqueta tag nfc' : search,
  path: ['revisar-stl', 'costos', 'ganancia', 'velocidad', 'filamento'].includes(id) ? '#' + id : '#crear/' + id,
}))
export const appBy = (id) => apps.find((a) => a.id === id)
export function picture(n) {
  if (typeof n === 'string')
    return `<img class="pic toolRender" alt="" loading="lazy" decoding="async" width="540" height="360" src="${previews['../assets/tools/' + n + '.webp']}">`
  if (n === 20) return '<div class="pic flex-art"></div>'
  if (n === 19)
    return `<div class="pic pixel"><svg viewBox="0 0 16 13" fill="none" shape-rendering="crispEdges">${['0000000000000000', '0010000000000100', '0011000000001100', '1001222222221001', '1112232222222111', '0012222222222100', '1112242222422111', '1012522442252101', '0001222222221000', '0000111111110000', '0000212222120000', '0001100000011000'].map((s, y) => [...s].map((v, x) => (v !== '0' ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${['', '#f2347a', '#ff99c0', '#ffcce3', '#372247', '#ff5682'][v]}"/>` : '')).join('')).join('')}</svg></div>`
  if (!n) return '<div class="pic sofia"></div>'
  const idx = (n - 1) % 9
  return `<div class="pic sprite ${n > 9 ? 'two' : 'one'}" style="--x:${(idx % 3) * 50}%;--y:${Math.floor(idx / 3) * 50}%"></div>`
}
export function card(a) {
  return `<article class="tool"><a href="${a.path}"><div class="thumb">${picture(a.img)}</div><div class="tooltxt"><h3>${a.title}</h3><p>${a.desc}</p></div></a>${nfcTools.includes(a.id) ? `<a class="nfcShortcut" href="${a.path}/nfc" aria-label="Personalizar NFC en ${a.title}">NFC</a>` : ''}${fav(a.id)}</article>`
}
export const cards = (list) => '<div class="gallery">' + list.map(card).join('') + '</div>'
export const chips = (active) =>
  cats
    .map(
      ([key, n, ic, c]) =>
        `<button data-cat="${key}" aria-pressed="${key === active}" style="--c:${c}">${i(ic, 16)}${n}</button>`,
    )
    .join('')
