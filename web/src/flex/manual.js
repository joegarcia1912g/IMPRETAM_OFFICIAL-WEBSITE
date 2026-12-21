import { i } from '../shared/common.js'
import { range } from './controls.js'
import { limbNames } from './placement.js'
const decimal = (v) => +v.toFixed(2)
const entry = (name, title, val, unit, min, max, step = 0.1) =>
  `<label>${title}<span><input type="number" inputmode="decimal" data-exact="${name}" step="${step}" min="${decimal(min)}" max="${decimal(max)}" value="${decimal(val)}" aria-label="${title}">${unit}</span></label>`
export function manual(p, which, placing, items, bounds) {
  const joints = p.mode === 'joints',
    n = p.positions.length
  const top = joints
    ? `<div class="fxaddbar"><button id="add" class="${placing === 'add' ? 'btn' : 'linebtn'}" aria-pressed="${placing === 'add'}" ${n >= 16 ? 'disabled' : ''}>${i(placing === 'add' ? 'MousePointer2' : 'Plus', 16)}${placing === 'add' ? 'Toca la pieza' : 'Añadir bisagra'}</button>
 <button id="wipe" class="textbutton" ${!n ? 'disabled' : ''}>${i('Trash2', 14)} Quitar todas</button></div>
 <div class="fxlist">${items.map((h, k) => `<button data-joint="${k}" aria-pressed="${which === k}">${k + 1}</button>`).join('')}</div>`
    : `<div class="fxlist limbs">${items.map((a, j) => `<button data-joint="${j}" aria-pressed="${which === j}" class="${a.enabled === false ? 'off' : ''}">${limbNames[j]}</button>`).join('')}</div>`
  const a = items[which]
  if (!a)
    return (
      top +
      (bounds
        ? `<p class="fxinfo">Toca el modelo para colocar la primera bisagra. También puedes comenzar con un corte al centro.</p><button class="linebtn" id="centerCut">${i('Plus', 16)} Colocar en el centro</button>`
        : '')
    )
  const { min, max } = bounds
  const angleName = joints ? 'Ángulo de corte' : 'Dirección'
  return (
    top +
    `
 <div class="fxrow"><strong>${a.name}</strong>
 ${joints ? `<button id="remove" class="textbutton">${i('Trash2', 14)} Quitar</button>` : `<label class="fxcheck"><input type="checkbox" data-check="limb" ${a.enabled === false ? '' : 'checked'}>Visible</label>`}</div>
 ${
   a.enabled === false
     ? ''
     : `
 <div class="fxexact">
 ${entry('x', 'X', a.x, 'mm', min[0], max[0])}
 ${entry('y', 'Y', a.y, 'mm', min[1], max[1])}
 ${entry('angle', angleName, a.angle, '°', -360, 360, 0.1)}
 </div>
 <div class="fxsweep"><button data-nudge="-1" aria-label="Restar un grado">−</button>${range('orient', 'Girar', -180, 180, 1, a.angle, '°')}<button data-nudge="1" aria-label="Sumar un grado">+</button></div>
 <div class="fxpresets">${[0, 45, 90, -45, -90, 180].map((num) => `<button data-deg="${num}" aria-pressed="${a.angle === num}">${num}°</button>`).join('')}</div>
 <button id="place" class="textbutton" aria-pressed="${placing === 'move'}">${i('Move', 16)} ${placing === 'move' ? 'Toca el nuevo centro' : 'Mover con un toque'}</button>
 <p class="fxsub fxhelp">Arrastra el número para mover el centro. Gira con el círculo naranja o escribe los grados. ${joints ? 'A 0° el corte es vertical en el plano.' : ''}</p>
 ${joints ? range('pin', 'Radio de esta bisagra', 2.1, 6, 0.05, a.radius, ' mm') : which < 2 ? range('shoulder', 'Altura del hombro', 5, Math.max(5.1, max[2] - 1), 0.1, a.height, ' mm') : range('leg', 'Bisagras de esta pierna', 1, 6, 1, a.links)}
 `
 }`
  )
}
export function chooseBody(info, p) {
  if (!p.filename || !(info?.bodies > 1)) return ''
  const all = p.body < 0 || p.body == null
  return `<div class="field fxbodychoice"><label>Tu archivo tiene ${info.bodies} cuerpos<select id="bodyChoice">
 <option value="-1" ${all ? 'selected' : ''}>Ver conjunto completo</option>
 ${info.bodySizes.map((d, j) => `<option value="${j}" ${p.body === j ? 'selected' : ''}>Cuerpo ${j + 1} · ${d.map((n) => +n.toFixed(1)).join(' × ')} mm</option>`).join('')}
 </select></label><p class="fxsub">${all ? 'Toca una pieza del conjunto o elígela arriba para editarla.' : 'Se editará y exportará únicamente esta pieza.'}</p></div>`
}
