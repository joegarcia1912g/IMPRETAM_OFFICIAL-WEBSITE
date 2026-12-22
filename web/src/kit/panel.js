import { i, fav } from '../shared/common.js'
import { axes, designs, fields, palettes } from './settings.js'

const symbols = {
  tiburon: '<path d="M3 7 18 15 34 13 31 3Q41 5 47 12Q65 11 77 21L66 23 71 25Q62 30 45 29L31 36 33 28 18 24 6 32 10 21Z"/><path fill="#f9c673" d="M19 22Q44 24 66 22L69 25Q57 30 42 28Z"/><circle fill="white" cx="63" cy="18" r="2.2"/>',
  avion: '<path d="M3 18 9 17 5 9 12 9 21 16 37 15 26 1 35 1 54 15Q72 14 78 20 72 25 54 25L35 39 26 39 37 25 21 24 12 31 5 31 9 23 3 22Z"/><path fill="#ffab60" d="M55 17H65L69 20 65 23H55Z"/>',
  dino: '<path d="M1 23 19 19 17 13 25 16 24 9 31 12 33 4 39 9 44 2 49 10 57 6 59 13 66 11 66 17 76 19 79 25 66 26 58 24 56 36 49 36 48 29 33 28 30 36 23 36 27 24Z"/><path fill="#fc9950" d="M16 20 33 14 47 12 65 18 55 17 34 18Z"/><circle cx="71" cy="21" r="1.5" fill="white"/>',
}
function field(key,slider=false) {
  const [label,min,max,step,unit] = fields[key]
  const attrs = `min="${min}" max="${max}" step="${step}"`
  return `<div class="kcField"><label for="kc-${key}">${label}</label>
    <div class="kcNumber"><input id="kc-${key}" data-number="${key}" type="number" inputmode="decimal" ${attrs} required><span>${unit}</span></div>
    ${slider?`<input type="range" data-range="${key}" aria-label="Ajustar ${label}" ${attrs}>`:''}</div>`
}
export function panel() {
  return `<section class="wrap page kc">
    <div class="kcHeading"><div class="kcTitle"><a class="back" href="#apps" aria-label="Volver a herramientas">${i('ArrowLeft',20)}</a><h1>Kit Card</h1>${fav('kitcard')}</div>
    <div class="kcActions">
    <button class="linebtn" data-open>${i('FolderOpen',17)} Abrir</button>
    <button class="linebtn" data-save>${i('Save',17)} Guardar</button>
    <button class="btn" id="export" disabled>${i('Download',17)} Exportar kit</button></div></div>
    <input type="file" id="kcFile" hidden accept=".stl,.obj,.3mf,.kitcard">
    <div class="kcStudio">
    <section class="kcPanel">
      <div class="kcTabs" role="group" aria-label="Ajustes del kit">
       ${[['design','SlidersHorizontal','Diseño'],['colors','Layers','Colores'],['bed','Printer','Impresora']].map(([k,icon,name])=>`<button data-tab="${k}">${i(icon,16)}${name}</button>`).join('')}
      </div>
      <div class="kcPane" data-pane="design">
        <div class="kcRow"><h2>Objeto</h2><button class="kcLink" data-reset>${i('RotateCcw',14)} Restablecer</button></div>
        <div class="kcPresets">${Object.entries(designs).map(([id,label])=>`<button data-design="${id}"><svg viewBox="0 0 80 40" fill="currentColor" aria-hidden="true">${symbols[id]}</svg>${label}</button>`).join('')}</div>
        <button class="kcUpload" data-open>${i('Upload',19)}<span><b id="kcName">Subir mi objeto 3D</b><small>STL, OBJ o 3MF · hasta 24 MB</small></span></button>
        <div id="kcImport" hidden>
          <label>Orientación del corte<select id="kcAxis"><option value="-1">Automática</option>${axes.map((a,j)=>`<option value="${j}">${a}</option>`).join('')}</select></label>
          <label hidden>Cuerpo del archivo<select id="kcBody"></select></label>
          <p>El kit conserva la silueta y secciones del objeto. Puedes recolorearlas en Colores.</p>
        </div>
        ${field('count',true)}${field('length',true)}
        <div class="kcPair">${field('gauge')}${field('gap')}</div>
        <div class="kcFit">${i('Scale',18)}<span id="kcSlot"></span><button data-test class="kcLink" disabled>Probar ajuste</button></div>
      </div>
      <div class="kcPane" data-pane="colors" hidden>
        <h2>Filamentos</h2>
        <p>Cuatro colores para toda la tarjeta. Pulsa un color para cambiarlo en todas las piezas.</p>
        <div class="kcPalette">${[0,1,2,3].map(j=>`<label><input type="color" data-ink="${j}" aria-label="Filamento ${j+1}"><span></span></label>`).join('')}</div>
        <div class="kcRow kcThemes">${palettes.map((row,j)=>`<button data-theme="${j}" aria-label="Paleta ${j+1}">${row.map(c=>`<b style="background:${c}"></b>`).join('')}</button>`).join('')}</div>
        <label>Selecciona una pieza<select id="kcPiece"></select></label>
        <div class="kcSwatches"></div>
        <p>También puedes seleccionar la pieza directamente en la vista 3D. Para un solo tono elige el mismo filamento dos veces.</p>
        <button class="kcLink" id="kcRepaint">${i('RotateCcw',14)} Recuperar colores iniciales</button>
      </div>
      <div class="kcPane" data-pane="bed" hidden>
        <h2>Área de impresión</h2>
        <div class="kcBeds">${[180,220,256].map(n=>`<button data-bed="${n}">${n} × ${n}</button>`).join('')}</div>
        <div class="kcPair">${field('bedX')}${field('bedY')}</div>
        ${field('margin',true)}
        <div class="kcPlan"><div><b></b></div><span></span></div>
        ${field('bridge',true)}
        <p>Los puentes sujetan las piezas al marco. Un puente fino facilita separarlas. Prueba el encaje antes de imprimir toda la tarjeta.</p>
        <button class="linebtn" data-test disabled>${i('Download',16)} Probeta de encaje</button>
      </div>
    </section>
    <div class="kcResult">
      <div class="kcStage">
        <div class="kcMode" role="group" aria-label="Vista del kit">${[['card','Grid3x3','Tarjeta'],['assembled','Box','Armado'],['apart','Layers','Despiece']].map(([k,ic,text])=>`<button data-mode="${k}">${i(ic,16)}${text}</button>`).join('')}</div>
        <div class="kcScene"><canvas aria-label="Vista giratoria del kit en 3D"></canvas></div>
        <div class="kcView"><button data-zoom="1.22" aria-label="Acercar">${i('ZoomIn',19)}</button><button data-zoom="0.82" aria-label="Alejar">${i('ZoomOut',19)}</button><button data-center aria-label="Centrar">${i('Scan',19)}</button><button data-top aria-label="Vista superior">${i('Grid3x3',18)}</button></div>
        <div class="kcNote" role="status">Preparando la tarjeta…</div>
        <div class="kcFoot"><span id="kcMeasure"></span><button id="kcFits" disabled></button></div>
      </div>
      <div class="kcReadout">
        <div class="kcStat"><small>En la tarjeta</small><b id="kcCount">—</b></div>
        <div class="kcStat"><small>Colores por capa</small><b id="kcInks">—</b></div>
        <button class="linebtn" data-guide disabled>${i('BookOpen',17)} Guía de armado</button>
      </div>
      <div class="kcWarn" role="status" hidden></div>
      <div class="kcHint">${i('Hand',16)} Arrastra para girar · Toca una pieza para cambiar su color</div>
    </div>
    </div>
    <div class="kcFiles"><div id="kcBackup"></div><div id="kcDrafts"></div></div>
  </section>`
}
