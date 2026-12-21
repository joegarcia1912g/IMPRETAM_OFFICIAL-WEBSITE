import { i, fav } from '../shared/common.js'
import '../assets/hero.webp'
export const cats = [
  ['todo', 'Todas', 'LayoutGrid', '#6638e9'],
  ['llaveros', 'Llaveros', 'KeyRound', '#e34284'],
  ['nombres', 'Nombres y regalos', 'Gift', '#9651ef'],
  ['hogar', 'Hogar', 'House', '#00a584'],
  ['foto', 'Foto a 3D', 'Image', '#357ef7'],
  ['organiza', 'Organización', 'Boxes', '#ee8027'],
  ['negocio', 'Negocios', 'BriefcaseBusiness', '#137aa9'],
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
    'juego edita',
    'Convierte un STL, 3MF u OBJ en una figura articulada.',
    20,
    'flexi maker stl obj 3mf cargar importar subir archivo bisagras articulated juguete articulado flexitoys articulaciones uniones ajolote dragon tiburon buddy vaso resorte giro twist spring',
  ],
]
export const apps = data.map(([id, title, groups, desc, img, search]) => ({
  id,
  title,
  groups: groups.split(' '),
  desc,
  img,
  search,
  path: ['costos', 'ganancia', 'velocidad', 'filamento'].includes(id) ? '#' + id : '#crear/' + id,
}))
export const appBy = (id) => apps.find((a) => a.id === id)
export function picture(n) {
  if (n === 20) return '<div class="pic flex-art"></div>'
  if (n === 19)
    return `<div class="pic pixel"><svg viewBox="0 0 16 13" fill="none" shape-rendering="crispEdges">${['0000000000000000', '0010000000000100', '0011000000001100', '1001222222221001', '1112232222222111', '0012222222222100', '1112242222422111', '1012522442252101', '0001222222221000', '0000111111110000', '0000212222120000', '0001100000011000'].map((s, y) => [...s].map((v, x) => (v !== '0' ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${['', '#f2347a', '#ff99c0', '#ffcce3', '#372247', '#ff5682'][v]}"/>` : '')).join('')).join('')}</svg></div>`
  if (!n) return '<div class="pic sofia"></div>'
  const idx = (n - 1) % 9
  return `<div class="pic sprite ${n > 9 ? 'two' : 'one'}" style="--x:${(idx % 3) * 50}%;--y:${Math.floor(idx / 3) * 50}%"></div>`
}
export function card(a) {
  return `<article class="tool"><a href="${a.path}"><div class="thumb">${picture(a.img)}</div><div class="tooltxt"><h3>${a.title}</h3><p>${a.desc}</p></div></a>${fav(a.id)}</article>`
}
export const cards = (list) => '<div class="gallery">' + list.map(card).join('') + '</div>'
export const chips = (active) =>
  cats
    .map(
      ([key, n, ic, c]) =>
        `<button data-cat="${key}" aria-pressed="${key === active}" style="--c:${c}">${i(ic, 16)}${n}</button>`,
    )
    .join('')
