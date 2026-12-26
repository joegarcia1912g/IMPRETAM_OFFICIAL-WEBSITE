import { esc, i, iconButton, fav } from '../shared/common.js'
import { manual, chooseBody } from './manual.js'
import { palette } from './model.js'
const assets = import.meta.glob('../assets/flex/*.webp', {
  eager: true,
  import: 'default',
})
const art = (name) => assets['../assets/flex/' + name + '.webp']
export const labels = {
  ajolote: 'Ajolote',
  dragon: 'Dragón',
  tiburon: 'Tiburón',
  capsula: 'Cápsula',
  dado: 'Dado',
  limon: 'Limón',
  manzana: 'Manzana',
  vaso: 'Vaso',
}
export const modes = {
  joints: [
    'Flexi',
    'capsula',
    'Divide una figura alargada en secciones con bisagras.',
    ['ajolote', 'dragon', 'tiburon', 'capsula'],
  ],
  spring: [
    'Resorte',
    'spring',
    'Crea un resorte con un corte en espiral sobre una forma compacta.',
    ['limon', 'dado', 'manzana'],
  ],
  twist: [
    'Giro',
    'twist',
    'Crea dos piezas que se separan al girar el centro.',
    ['manzana', 'limon', 'dado'],
  ],
  buddy: [
    'Buddy',
    'vaso',
    'Agrega brazos con manos y piernas articuladas a tu figura.',
    ['vaso', 'dado', 'limon', 'manzana'],
  ],
}
export function settings(mode, sample = modes[mode][3][0]) {
  const cuts = {
    ajolote: [0.402, 0.512, 0.623, 0.782, 0.887],
    dragon: [0.3, 0.524, 0.624, 0.794, 0.894],
    tiburon: [0.231, 0.569, 0.675, 0.781],
  }
  return {
    mode,
    sample,
    positions: cuts[sample] || [0.28, 0.405, 0.53, 0.655, 0.78],
    gap: 0.4,
    radius: 3.35,
    auto: true,
    scale: 100,
    axis: 'auto',
    flip: false,
    trim: 0,
    turns: 5,
    wall: 2,
    links: 2,
    fins: 6,
    angle: 100,
    colors: palette[sample].slice(),
    filename: '',
    jointEdits: [],
    limbs: [],
    body: -1,
  }
}
export const shell = (logo) => `<div class="fx">
<header class="fxbar">${logo}<a class="fxback" href="#apps">${i('LayoutGrid', 16)} Herramientas</a><h1><span>Creador de </span>flexis</h1>${fav('flexi')}
<div class="fxactions"><a href="#proyectos" aria-label="Mis diseños" title="Mis diseños">${i('FolderOpen')}</a><button class="linebtn" id="openModel" aria-label="Abrir archivo STL, 3MF u OBJ" title="Abrir archivo STL, 3MF u OBJ">${i('FileUp', 17)} Abrir</button><button class="linebtn" id="save" aria-label="Guardar">${i('Save', 17)}<span>Guardar</span></button><button class="linebtn" id="fxBuy" title="Cotizar impresión" aria-label="Cotizar">${i('Printer', 17)}<span>Cotizar</span></button><button class="btn" id="export">${i('Download', 17)} Exportar</button></div></header>
<div class="fxbody workbench"><section class="fxview">
<div class="canvas"><canvas aria-label="Vista 3D del flexi"></canvas></div>
<div id="fxpins"></div>
<div class="fxbar3d"><span id="fxsize"></span>
<div class="fxtabs">${[
  ['Map', 'Plano'],
  ['Box', 'Colocación 3D'],
  ['Play', 'Vista previa'],
]
  .map(([ic, s], j) => `<button data-view="${j}">${i(ic, 16)}${s}</button>`)
  .join('')}</div>
<div class="fxoptions">${iconButton('Grid3x3', 'Mostrar u ocultar cuadrícula', 'fxgrid') + iconButton('RotateCcw', 'Restablecer vista', 'fit') + iconButton('Maximize', 'Ampliar vista', 'full')}</div></div>
<div class="vright">${iconButton('ZoomIn', 'Acercar', 'plus') + iconButton('ZoomOut', 'Alejar', 'minus')}</div>
<div id="fxeditbar"></div><div id="fxfeedback" role="status"></div>
<div id="fxwait" role="status"></div>
<div class="fxdrop" hidden>${i('FileUp', 36)}<strong>Suelta tu modelo aquí</strong>STL, 3MF u OBJ · hasta 24 MB</div>
<div class="fxcontrols"><div class="fxcam"><button data-angle="front">Frente</button><button data-angle="top">Arriba</button><button data-angle="iso">3D</button></div><button class="btn" id="quick"></button></div>
</section>
<aside class="fxside"><div class="fxsteps"></div><div class="fxscroll">
<div class="fxhead"><h2></h2><button class="textbutton" id="reset">${i('RotateCcw', 14)} Reiniciar</button></div>
<div id="fxerror" role="alert"></div>
<div id="fxfields"></div><div id="fxstatus" aria-live="polite"></div>
</div>
<div class="fxnext"><button class="linebtn" id="prev">${i('ArrowLeft', 16)} Atrás</button><button class="btn" id="next"></button></div></aside></div>
<input id="fxfile" type="file" accept=".stl,.3mf,.obj,model/stl,model/3mf,model/obj,application/sla" hidden></div>`
const hint = (t) => `<p class="fxinfo">${i('CircleHelp', 15)}<span>${t}</span></p>`
const check = (key, name, v) =>
  `<label class="fxcheck"><input type="checkbox" data-check="${key}" ${v ? 'checked' : ''}>${name}</label>`
export function range(key, name, min, max, inc, value, unit = '') {
  return `<div class="field"><label>${name}<output>${+value.toFixed(2)}${unit}</output><input data-range="${key}" data-unit="${unit}" type="range" style="--pct:${(100 * (value - min)) / (max - min)}%" min="${min}" max="${max}" step="${inc}" value="${value}"></label></div>`
}
export function first(p, info) {
  const [, , desc, examples] = modes[p.mode]
  return `<button id="upload" class="fxupload">${i('FileUp', 22)}<span>${p.filename ? 'Cambiar archivo' : 'Abrir STL, 3MF u OBJ'}<small>${esc(p.filename) || 'Toca aquí o arrastra tu modelo · 24 MB'}</small></span></button>
 ${chooseBody(info, p)}
 <div class="fxtiles fxmodes">${Object.entries(modes)
   .map(
     ([key, [name, src]]) =>
       `<button data-mode="${key}" aria-pressed="${key === p.mode}"><img alt="" src="${art(src)}"><span>${name}</span>${i('Check', 17)}</button>`,
   )
   .join('')}</div>
 ${hint(desc)}
 ${p.mode === 'joints' && !p.filename ? '<button class="linebtn fxzero" id="fromZero">' + i('MousePointer2', 16) + ' Colocar desde cero</button>' : ''}<h3>Modelos de ejemplo</h3><div class="fxtiles fxmodels">${examples
   .map((key) => {
     const src = p.mode === 'twist' || p.mode === 'spring' ? p.mode : key
     return `<button data-sample="${key}" aria-pressed="${!p.filename && p.sample === key}"><img alt="" src="${art(src + '-' + key) || art(src)}"><span>${labels[key]}</span>${i('Check', 17)}</button>`
   })
   .join('')}</div>
 ${base(p)}<p class="fxsub">Tu archivo se procesa en este dispositivo. Se importa la geometría de sólidos cerrados de hasta 1 200 000 triángulos en 3MF y 300 000 en STL u OBJ.</p>`
}
function base(p) {
  const orient = p.filename && p.mode !== 'buddy'
  return `${range('scale', 'Escala', p.filename ? 0.1 : 20, p.filename ? Math.max(350, p.scale) : 350, p.filename ? 0.1 : 1, p.scale, '%')}
 ${p.filename ? `<label class="fxscale">Escala exacta<span><input type="number" inputmode="decimal" id="fxscale" value="${p.scale}" min="0.1" max="10000" step="0.1"> %</span></label>` : ''}
 ${orient ? `<div class="field"><label>Orientación<select id="fxaxis">${['auto', 'x', 'y', 'z'].map((s, j) => `<option value="${s}" ${p.axis === s ? 'selected' : ''}>${j ? (s === (p.mode === 'joints' ? 'x' : 'z') ? 'Original' : 'Eje ' + s.toUpperCase()) : 'Automática'}</option>`).join('')}</select></label></div>${check('flip', 'Invertir orientación', p.flip)}` : ''}
 ${p.filename ? range('trim', 'Recortar base', 0, 35, 1, p.trim, '%') : ''}`
}
export function second(p, index, placing, items, bounds, info) {
  if (p.filename && info?.bodies > 1 && p.body < 0)
    return `<button id="replaceFile" class="textbutton">${i('FileUp', 15)} ${esc(p.filename)} · Cambiar</button>${chooseBody(info, p)}`
  let choices
  if (p.mode === 'joints' || p.mode === 'buddy') {
    choices = manual(p, index, placing, items, bounds)
  } else if (p.mode === 'spring') {
    choices =
      range('turns', 'Vueltas', 2, 12, 1, p.turns) +
      range('wall', 'Pared nominal', 1.2, 5, 0.1, p.wall, ' mm')
  } else {
    choices =
      range('fins', 'Aletas', 3, 10, 1, p.fins) +
      range('angle', 'Ángulo de giro', 30, 200, 5, p.angle, '°')
  }
  return `${p.filename ? `<button id="replaceFile" class="textbutton">${i('FileUp', 15)} ${esc(p.filename)} · Cambiar</button>` : ''}${chooseBody(info, p)}${choices}${range('gap', 'Holgura', 0.2, 0.9, 0.05, p.gap, ' mm')}${base(p)}${check('raw', 'Ver modelo sin cortes', false)}`
}
export function third(p, strength) {
  return `<div class="fxplay"><button id="play" class="linebtn"></button><button id="neutral" class="textbutton">${i('RotateCcw', 15)} Reposo</button></div>
 ${range('strength', 'Movimiento', 0, 100, 1, strength, '%')}
 ${hint('El movimiento es ilustrativo. El archivo se exporta en reposo, con la base en la cama de impresión.')}
 <h3>Colores de referencia</h3><div class="fxcolors">${p.colors
   .slice(0, p.mode === 'spring' ? 1 : 2)
   .map(
     (c, j) =>
       `<label><input type="color" value="${c}" data-color="${j}">${j ? (p.mode === 'buddy' ? 'Piernas' : 'Contraste') : 'Principal'}</label>`,
   )
   .join('')}</div>
 <p class="fxsub">El STL se descarga sin color. El 3MF incluye colores de referencia. Verifica el filamento de cada pieza en tu laminador.</p>`
}
