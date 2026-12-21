import {
  createElement,
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  RefreshCcw,
  CircleAlert,
} from 'lucide'
import './learn.css'

const icon = (glyph, size = 17) =>
  createElement(glyph, {
    width: size,
    height: size,
    'stroke-width': 2,
    'aria-hidden': 'true',
  }).outerHTML

// Each drawing uses the same geometry on the lesson cover and in the exercise.
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const rounded = (x, y, w, h, r, color) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`
const oval = (x, y, a, b, color) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${color}"/>`
const line = (d, color, width = 2) =>
  `<path d="${d}" stroke="${color}" fill="none" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
const text = (x, y, content, color, size = 16) =>
  `<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${size}" font-weight="800" font-family="inherit">${content}</text>`
const palettes = {
  modelo: ['#efeaff', '#dcd0ff', '#9768ff', '#6233da', '#4520a4'],
  orientacion: ['#e2f9f4', '#bdece3', '#4ccab7', '#188a7f', '#126960'],
  capas: ['#ffefe2', '#ffddc6', '#ff9d59', '#e4672c', '#ab4218'],
  relleno: ['#ffe8f2', '#facbde', '#f574a4', '#cd3d7a', '#97315e'],
  laminado: ['#e3f2ff', '#c4e4ff', '#5fa5ff', '#3176d5', '#1c529f'],
  precio: ['#fff5cc', '#fce6a2', '#ffc244', '#ed9f17', '#9b5c06'],
}

function drawing(slug, i) {
  const [light, , top, side, deep] = palettes[slug]
  let shape
  if (slug === 'modelo') {
    const scale = (i + 1) * 0.5
    const star = 'M0 -23 7 -8 24 -7 11 5 15 21 0 13 -15 21 -11 5 -24 -7 -7 -8 Z'
    shape = `<g transform="translate(170 91) rotate(-11)">
      <g transform="scale(${scale}) skewX(12)">
        ${repeat(10, (j) => rounded(-85, -25 - j, 170, 68, 22, j < 2 ? deep : side))}
        ${rounded(-85, -35, 170, 68, 22, top)}
        ${oval(-62, 0, 9, 9, deep)}${oval(-62, 2, 8, 7, light)}
        <g transform="translate(14 -3)">
          <path d="${star}" fill="${side}"/><path d="${star}" fill="white" transform="translate(0 -4)"/>
        </g>
      </g>
      <g transform="translate(0 ${48 * scale + 8})">
        ${line(`M${-85 * scale} -4v8m0 -4H${85 * scale}v-4m0 4v4`, deep, 1.35)}
        ${rounded(-32, -11, 64, 22, 11, light)}${text(0, 5, (i + 1) * 25 + ' mm', deep, 13)}
      </g>
    </g>`
  } else if (slug === 'orientacion') {
    const path = i ? 'M-84 -54H84V-20H23V54H-23V-20H-84Z' : 'M-23 -54H23V20H84V54H-84V20H-23Z'
    shape = `<g transform="translate(152 113)">
      <path d="M-123 61H102l54 -28H-69Z" fill="${side}" opacity=".22"/>
      ${
        i
          ? `<g opacity=".85">${repeat(10, (j) => {
              const x = j < 5 ? j * 11 - 78 : 34 + (j - 5) * 11
              return line('M' + x + ' -23v77l28 -14v-70', '#ee8e39', 4)
            })}</g>`
          : ''
      }
      ${repeat(34, (j) => `<path d="${path}" transform="translate(${34 - j} ${(j - 34) * 0.55})" fill="${side}"/>`)}
      <path d="${path}" fill="${top}"/>
      ${
        i
          ? `<path d="M-84 -54H84l34 -19H-50Z" fill="#8ae3d5"/>`
          : '<path d="M-23 -54H23l34 -19H11ZM23 20H84l34 -19H57ZM-84 20H-23V1H-50Z" fill="#8ae3d5"/>'
      }
    </g>`
  } else if (slug === 'capas') {
    const count = [60, 30, 20][i]
    const layers = repeat(count, (j) => {
      const v = j / (count - 1)
      const r = 63 + 23 * Math.sin(v * Math.PI * 1.24)
      const y = 157 - v * 106
      return oval(170, y, r, r * 0.31, side) + oval(170, y - 76 / count, r, r * 0.31, top)
    })
    shape = `${layers}${oval(170, 51 - 76 / count, 47.25, 14.7, '#ffbd83')}${oval(170, 51 - 76 / count, 37, 10, deep)}`
  } else if (slug === 'relleno') {
    const gap = [36, 22, 12][i]
    shape = `<g transform="translate(170 104) scale(.95 .60) rotate(30)">
      ${repeat(25, (j) => rounded(-85 - j * 0.5, -92 - j * 0.866, 194, 154, 24, side))}
      ${rounded(-97, -113, 194, 154, 24, top)}${rounded(-87, -103, 174, 134, 14, deep)}
      <defs><pattern id="mx-cross" patternUnits="userSpaceOnUse" width="${gap}" height="${gap}">
        ${line('M0 0L' + gap + ' ' + gap + 'M0 ' + gap + 'L' + gap + ' 0', '#ffb4d2', 3.4)}
      </pattern></defs>
      ${rounded(-87, -103, 174, 134, 14, 'url(#mx-cross)')}
      <rect x="-91" y="-107" width="182" height="142" rx="19" fill="none" stroke="#ffddeb" stroke-width="2"/>
    </g>`
  } else if (slug === 'laminado') {
    const n = [1, 6, 12][i]
    shape = `<g transform="translate(170 149)">
      ${repeat(
        12,
        (j) => `<g transform="translate(0 ${-j * 9}) scale(${1 - j * 0.047})">
        ${
          j < n
            ? '<path d="M-98 -2 0 28 98 -2V7L0 37 -98 7Z" fill="' +
              side +
              '"/><path d="M0 28 98 -2V7L0 37Z" fill="' +
              deep +
              '"/><path d="M-98 -2 0 -32 98 -2 0 28Z" fill="' +
              top +
              '"/>'
            : '<path d="M-98 -2 0 -32 98 -2 0 28Z" stroke="' +
              side +
              '" stroke-width="1.4" stroke-dasharray="4 4" opacity=".48" fill="none"/>'
        }
        ${j === n - 1 ? line('M-82 -2 0 -27 82 -2 0 23 -82 -2 M-64 -2 0 -22 64 -2 0 18 -64 -2 M-48 -2 0 -17 48 -2 0 13 -48 -2', '#c4e4ff', 2.5) : ''}
      </g>`,
      )}
    </g>`
  } else {
    shape = `<g transform="translate(140 104) rotate(-18)">
      ${oval(35, 0, 51, 70, '#2f3359')}${oval(30, 0, 51, 70, '#434671')}
      ${repeat(35, (j) => oval(32 - j * 2, 0, 39, 54, j % 2 === 0 ? side : top))}
      ${oval(-31, 0, 51, 70, '#2f3359')}${oval(-38, 0, 51, 70, '#494e79')}
      ${oval(-38, 0, 40, 55, '#303659')}${oval(-38, 0, 29, 41, top)}
      ${oval(-38, 0, 15, 21, deep)}${oval(-34, 1, 12, 18, '#191b36')}
    </g>
    <g transform="translate(227 130) rotate(10)">
      ${rounded(-48, -39, 96, 84, 12, side)}${rounded(-48, -44, 96, 84, 12, 'white')}
      ${text(0, -17, [25, 50, 100][i] + ' g', deep)}
      ${line('M-31 -6H31', '#ebd2a5', 1.5)}
      ${text(0, 21, ['$8.00', '$16.00', '$32.00'][i], '#252849', 19)}
    </g>`
  }
  return `<svg viewBox="0 0 340 208" class="mx-diagram" aria-hidden="true">${shape}</svg>`
}

const firstPrint = 'https://help.prusa3d.com/es/article/primera-impresion-con-prusaslicer-_1753'
const lessons = [
  {
    id: 'modelo',
    title: 'Tu primer archivo STL',
    summary: 'Comprueba el tamaño de un llavero antes de imprimir.',
    intro:
      'El archivo STL describe la forma de la pieza. Ábrelo en tu laminador y compara las medidas en milímetros con las del diseño.',
    detail:
      'Si cambias la escala de manera uniforme, también cambian el grosor y el tamaño del orificio para la argolla. Mide ambos antes de aceptar el ajuste.',
    control: 'Escala del llavero',
    options: ['50 %', '100 %', '150 %'],
    start: 1,
    captions: [
      'La pieza de 50 mm ahora mide 25 mm de largo. El orificio también mide la mitad.',
      'El llavero conserva sus 50 mm de largo y 20 mm de ancho.',
      'El largo aumenta a 75 mm y el ancho a 30 mm.',
    ],
    question: 'Un orificio de 4 mm se escala al 150 %. ¿Cuánto mide ahora?',
    answers: ['2 mm', '4 mm', '6 mm'],
    correct: 2,
    reason: 'La escala multiplica cada medida por 1.5. Un diámetro de 4 mm pasa a 6 mm.',
    hint: 'Multiplica el diámetro original por 150 y divide entre 100.',
    action: ['#crear/stl', 'Abrir el visor STL'],
    source: [firstPrint, 'Importar un modelo en PrusaSlicer'],
  },
  {
    id: 'orientacion',
    title: 'Orientación y soportes',
    summary: 'Gira una pieza para reducir el material de soporte.',
    intro:
      'La impresora deposita filamento sobre la cama o sobre capas anteriores. Una zona que sobresale sin apoyo se llama voladizo.',
    detail:
      'En esta pieza con forma de T, coloca la cara más ancha sobre la cama y vuelve a laminar. Compara cuánto soporte necesita cada posición antes de elegir.',
    control: 'Posición de la cara ancha',
    options: ['Abajo', 'Arriba'],
    start: 1,
    captions: [
      'La cara ancha se apoya en la cama. El resto de la pieza crece sobre una base continua.',
      'Los extremos sobresalen. Las columnas naranjas muestran dónde podrías necesitar soporte.',
    ],
    question: '¿Qué cambiarías primero para reducir los soportes en esta T?',
    answers: ['Colocaría la cara ancha abajo', 'Subiría la velocidad', 'Aumentaría el relleno'],
    correct: 0,
    reason: 'Con la cara ancha abajo, los extremos descansan directamente sobre la cama.',
    hint: 'Observa qué posición deja menos zonas en el aire.',
    action: ['#crear/florero', 'Explorar un florero'],
    source: ['https://help.prusa3d.com/es/article/material-de-soporte_1698', 'Soportes en PrusaSlicer'],
  },
  {
    id: 'capas',
    title: 'Altura de capa',
    summary: 'Explora cómo cambia el detalle de una curva.',
    intro:
      'Cada capa añade una pequeña altura a la pieza. Las capas más delgadas suelen suavizar las curvas en el eje vertical y aumentar el tiempo de impresión.',
    detail:
      'Divide la altura del modelo entre la de cada capa para estimar cuántas necesitas. Este ejemplo usa 6 mm de altura y capas uniformes, incluida la primera.',
    control: 'Altura de cada capa',
    options: ['0.10 mm', '0.20 mm', '0.30 mm'],
    start: 1,
    captions: [
      '60 capas. Los escalones entre capas se ven menos.',
      '30 capas. El mismo modelo usa la mitad de capas que a 0.10 mm.',
      '20 capas. Observa los escalones más marcados en la curva.',
    ],
    question: '¿Cuántas capas uniformes de 0.20 mm forman una pieza de 10 mm?',
    answers: ['20 capas', '50 capas', '100 capas'],
    correct: 1,
    reason: '10 mm divididos entre 0.20 mm por capa dan 50 capas.',
    hint: 'En cada milímetro caben cinco capas de 0.20 mm.',
    action: ['#crear/florero', 'Crear un florero'],
    source: [
      'https://help.prusa3d.com/es/article/capas-y-perimetros-_1748',
      'Capas y perímetros en PrusaSlicer',
    ],
  },
  {
    id: 'relleno',
    title: 'Paredes y relleno',
    summary: 'Mira por dentro una pieza y cambia su densidad.',
    intro:
      'Las paredes forman el contorno de la pieza. La estructura interior, o relleno, ayuda a sostener las capas superiores.',
    detail:
      'Prueba dos densidades en el laminador sin cambiar las paredes. Compara los gramos y el tiempo. Duplicar el relleno no duplica el peso total porque el exterior sigue igual.',
    control: 'Densidad de relleno',
    options: ['10 %', '20 %', '40 %'],
    start: 1,
    captions: [
      'El patrón deja huecos grandes entre las líneas de apoyo.',
      'Las líneas interiores se acercan. Observa que las paredes conservan su grosor.',
      'Hay más material por dentro. Las capas superiores tienen menos distancia que cubrir entre apoyos.',
    ],
    question: '¿Qué se mantiene igual si solo cambias el relleno de 10 % a 40 %?',
    answers: ['La distancia entre líneas interiores', 'El peso total', 'El grosor de las paredes'],
    correct: 2,
    reason: 'El grosor de las paredes se configura por separado del porcentaje de relleno.',
    hint: 'Compara el contorno exterior de los tres dibujos.',
    action: ['#crear/nombre', 'Probar con un llavero'],
    source: ['https://help.prusa3d.com/es/article/relleno_42', 'Relleno en PrusaSlicer'],
  },
  {
    id: 'laminado',
    title: 'Vista previa del laminado',
    summary: 'Lee los recorridos de la impresora antes de empezar.',
    intro:
      'El laminador convierte el modelo en instrucciones para tu equipo. Elige los perfiles de impresora, boquilla y filamento que correspondan a tu configuración.',
    detail:
      'Después de laminar, recorre la vista previa capa por capa. Revisa la base, los voladizos y los detalles pequeños. Anota la duración y el peso estimados para tu cotización.',
    control: 'Recorrido por capas',
    options: ['Primera', 'Mitad', 'Última'],
    start: 1,
    captions: [
      'La primera capa muestra la huella de la pieza sobre la cama.',
      'A mitad del recorrido ya se distinguen las paredes escalonadas.',
      'La última capa cierra la figura. Comprueba que aparezcan los detalles que diseñaste.',
    ],
    question: '¿Dónde comprobarías si una letra pequeña desapareció al laminar?',
    answers: ['En la vista previa de capas', 'En el nombre del archivo', 'En el precio del rollo'],
    correct: 0,
    reason: 'La vista previa muestra los recorridos que generó el laminador para cada capa.',
    hint: 'Busca la herramienta que te permite ver una sola capa a la vez.',
    action: ['#crear/nombre', 'Diseñar un llavero'],
    source: [firstPrint, 'Laminar en PrusaSlicer'],
  },
  {
    id: 'precio',
    title: 'De gramos a pesos',
    summary: 'Calcula cuánto filamento consumes y arma una cotización.',
    intro:
      'Si un kilo de filamento cuesta $320 MXN, cada gramo cuesta $0.32. Multiplica ese valor por los gramos que calcula tu laminador, incluidos los soportes.',
    detail:
      'Suma electricidad, desgaste de la máquina, mano de obra y empaque. Después aplica el recargo sobre el costo. La calculadora permite ajustar esos importes para cada pedido.',
    control: 'Filamento utilizado',
    options: ['25 g', '50 g', '100 g'],
    start: 1,
    captions: [
      '25 g × $0.32 por gramo dan $8 MXN de material.',
      '50 g × $0.32 por gramo dan $16 MXN de material.',
      '100 g × $0.32 por gramo dan $32 MXN de material.',
    ],
    question: '¿Cuánto cuesta usar 75 g de un rollo de $320 MXN por kilo?',
    answers: ['$16 MXN', '$24 MXN', '$32 MXN'],
    correct: 1,
    reason: '75 g × $0.32 por gramo dan $24 MXN. Aún falta añadir los demás gastos.',
    hint: 'Suma el costo de 25 g y el de 50 g en el ejemplo.',
    action: ['#costos', 'Calcular una cotización'],
    source: [
      'https://blog.prusa3d.com/es/calculadora-precio-impresion-3d_38905/',
      'Costos de impresión con Prusa',
    ],
  },
]

const key = 'forma.academia.v1'
const completed = new Set()
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(saved))
      for (const lesson of lessons) if (saved.includes(lesson.id)) completed.add(lesson.id)
  } catch {
    /* Keep progress for this visit even with storage disabled. */
  }
}
function finish(id) {
  restore()
  completed.add(id)
  try {
    localStorage.setItem(key, JSON.stringify([...completed]))
  } catch {
    /* in-memory fallback */
  }
}
function figure(lesson) {
  const [a, b] = palettes[lesson.id]
  return `<div class="mx-figure" style="--la:${a};--lb:${b}">${drawing(lesson.id, lesson.start)}</div>`
}
const path = (lesson) => '#aprende/' + lesson.id
const number = (n) => String(n + 1).padStart(2, '0')
const mark = (lesson, n) =>
  completed.has(lesson.id)
    ? `<span class="mx-done">${icon(CheckCircle2, 15)} Completada</span>`
    : `<span>Lección ${number(n)}</span>`
const back = () => '<a href="#inicio">' + icon(ArrowLeft, 16) + ' Inicio</a>'
function overview() {
  const count = completed.size
  const next = lessons.find((l) => !completed.has(l.id))
  return `<div class="mx-learn">
    <nav class="mx-trail" aria-label="Ruta">${back()}</nav>
    <div class="mx-learn-banner">
      <div><h1>Academia 3D</h1>
      <p>Seis lecciones interactivas para preparar y cotizar tu primera impresión con filamento.</p></div>
      <aside class="mx-progress">
        <div><b>${count} de ${lessons.length} lecciones</b>
          ${next ? `<a href="${path(next)}">${count ? 'Continuar' : 'Empezar'} ${icon(ArrowRight, 15)}</a>` : icon(CheckCircle2)}
        </div>
        <progress value="${count}" max="${lessons.length}" aria-label="Lecciones completadas"></progress>
      </aside>
    </div>
    <div class="mx-lessons">${lessons
      .map(
        (lesson, n) => `
      <a class="mx-lesson" href="${path(lesson)}">
        ${figure(lesson)}
        <div class="mx-lesson-copy">
          <div class="mx-lesson-tag">${mark(lesson, n)} ${icon(ArrowRight, 18)}</div>
          <h2>${lesson.title}</h2>
          <p>${lesson.summary}</p>
        </div>
      </a>`,
      )
      .join('')}
    </div>
  </div>`
}
function study(lesson, n) {
  const next = lessons[n + 1]
  return `<div class="mx-learn">
    <nav class="mx-trail" aria-label="Ruta">${back()}
      ${icon(ChevronRight, 14)} <a href="#aprende">Academia 3D</a>
    </nav>
    <div class="mx-lesson-top">
      <div class="mx-lesson-tag" data-mark>${mark(lesson, n)}</div>
      <div class="mx-steps">
        ${lessons
          .map(
            (item, index) => `<a href="${path(item)}" aria-label="${item.title}" title="${item.title}"
          ${item.id === lesson.id ? 'aria-current="step"' : ''} class="${completed.has(item.id) ? 'mx-visited' : ''}">
          ${completed.has(item.id) ? icon(Check, 15) : index + 1}</a>`,
          )
          .join('')}
      </div>
    </div>
    <h1>${lesson.title}</h1>
    <div class="mx-study">
      <section class="mx-study-pane">
        ${figure(lesson)}
        <div class="mx-study-foot">
          <h2>${lesson.control}</h2>
          <div class="mx-variants" role="group" aria-label="${lesson.control}">
            ${lesson.options.map((option, i) => `<button type="button" aria-pressed="${i === lesson.start}">${option}</button>`).join('')}
          </div>
          <p aria-live="polite" data-caption>${lesson.captions[lesson.start]}</p>
        </div>
      </section>
      <div class="mx-learn-side">
        <p>${lesson.intro}</p>
        <p>${lesson.detail}</p>
        <section class="mx-quiz">
          <h2>${lesson.question}</h2>
          <div class="mx-answers">
            ${lesson.answers
              .map(
                (ans, i) => `<button type="button" data-answer="${i}">
              <span>${'ABC'[i]}</span> ${ans}</button>`,
              )
              .join('')}
          </div>
          <div role="status" class="mx-feedback"></div>
        </section>
        <div class="mx-study-links">
          <a href="${lesson.action[0]}">${lesson.action[1]} ${icon(ArrowRight, 15)}</a>
          <a href="${lesson.source[0]}" target="_blank" rel="noopener noreferrer">${lesson.source[1]} ${icon(ExternalLink, 14)}</a>
        </div>
      </div>
    </div>
    <nav class="mx-lesson-nav" aria-label="Lecciones">
      <a href="${n ? path(lessons[n - 1]) : '#aprende'}">${icon(ArrowLeft)} ${n ? 'Anterior' : 'Todas las lecciones'}</a>
      <a href="${next ? path(next) : '#aprende'}">${next ? 'Siguiente lección' : 'Ver mi progreso'} ${icon(ArrowRight)}</a>
    </nav>
  </div>`
}

export function mountLearn(root, initial = '') {
  restore()
  const n = lessons.findIndex((lesson) => lesson.id === initial)
  if (n < 0) {
    root.innerHTML = overview()
    return
  }
  const lesson = lessons[n]
  root.innerHTML = study(lesson, n)
  const controls = root.querySelectorAll('.mx-variants button')
  controls.forEach((button, i) =>
    button.addEventListener('click', () => {
      controls.forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
      root.querySelector('.mx-figure').innerHTML = drawing(lesson.id, i)
      root.querySelector('[data-caption]').textContent = lesson.captions[i]
    }),
  )
  const answers = root.querySelectorAll('[data-answer]')
  const status = root.querySelector('.mx-feedback')
  function evaluate(index) {
    const ok = index === lesson.correct
    answers.forEach((button, i) => {
      button.classList.toggle('mx-right', ok && i === index)
      button.classList.toggle('mx-wrong', !ok && i === index)
      button.disabled = ok
    })
    if (index < 0) {
      status.innerHTML = ''
      answers[0].focus()
      return
    }
    if (ok) {
      finish(lesson.id)
      root.querySelector('[data-mark]').innerHTML = mark(lesson, n)
      const step = root.querySelector('[aria-current="step"]')
      step.classList.add('mx-visited')
      step.innerHTML = icon(Check, 15)
    }
    status.innerHTML = `<div class="${ok ? 'mx-right' : 'mx-wrong'}">
        ${icon(ok ? CheckCircle2 : CircleAlert)}
        <span><b>${ok ? '¡Correcto!' : 'Intenta otra vez.'}</b> ${ok ? lesson.reason : lesson.hint}</span>
      </div>
      ${ok ? `<button type="button">${icon(RefreshCcw, 14)} Repetir pregunta</button>` : ''}`
    status.querySelector('button')?.addEventListener('click', () => evaluate(-1))
  }
  answers.forEach((button, i) => button.addEventListener('click', () => evaluate(i)))
  if (completed.has(lesson.id)) evaluate(lesson.correct)
}
