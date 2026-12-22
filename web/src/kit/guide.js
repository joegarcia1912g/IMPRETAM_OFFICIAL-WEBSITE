import { designs, round, tones, validate } from './settings.js'

const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c])

function number(n) {
  if (!Number.isFinite(n)) throw Error('Revisa las medidas de la tarjeta.')
  return Math.round(n * 1000) / 1000
}

// Invert Y in the coordinates only, so labels always read upright.
function shape(paths, color, dx = 0, dy = 0) {
  if (!paths?.length) return ''
  const d = paths.map(ring => 'M' + ring.map(([x,y]) =>
    number(x + dx) + ',' + number(-y - dy)).join('L') + 'Z').join('')
  return `<path fill="${color}" fill-rule="evenodd" d="${d}"/>`
}

function piece(part, p, dx, dy) {
  const [base, accent] = tones(p, part.id)
  return shape(part.paths, p.palette[base], dx, dy) + shape(part.accents, p.palette[accent], dx, dy)
}

function bounds(paths) {
  let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity
  for (const ring of paths) for (const [x, y] of ring) {
    left = Math.min(left, x)
    right = Math.max(right, x)
    bottom = Math.min(bottom, y)
    top = Math.max(top, y)
  }
  return { left, right, bottom, top }
}

// Intersect either a horizontal or a vertical scan line with all rings.
function hits(paths, axis, value) {
  const points = []
  for (const ring of paths) {
    let a = ring.at(-1)
    for (const b of ring) {
      if ((a[axis] < value) !== (b[axis] < value)) {
        const t = (value - a[axis]) / (b[axis] - a[axis])
        points.push(a[1-axis] + (b[1-axis] - a[1-axis]) * t)
      }
      a = b
    }
  }
  return points.sort((a, b) => a - b)
}

// Place the number on material rather than in a slot, cutout or concave gap.
function anchor(paths) {
  const { left, right, bottom, top } = bounds(paths)
  let best = 0, at = [(left + right) / 2, (bottom + top) / 2]
  for (let i = 1; i < 20; i++) {
    const y = bottom + (top - bottom) * i / 20
    const xs = hits(paths, 1, y)
    for (let j = 1; j < xs.length; j += 2) {
      const width = xs[j] - xs[j-1]
      const score = width * (1 - Math.abs(i - 10) / 20)
      if (score > best) {
        best = score
        at = [(xs[j] + xs[j-1]) / 2, y]
      }
    }
  }
  return at
}

function marker(id, x, y, r) {
  return `<g transform="translate(${number(x)} ${number(-y)})">
    <circle r="${number(r)}" fill="#fff" stroke="#192038" stroke-width="${number(r / 9)}"/>
    <text y=".35em" text-anchor="middle" font-size="${number(r * 1.18)}" fill="#192038"
      font-family="Arial,sans-serif" font-weight="700">${id+1}</text></g>`
}

function card({width, height, parts, framePaths}, p) {
  const r = Math.max(width, height) / 36
  const labels = []
  const shapes = parts.map(part => {
    const [dx,dy] = part.offset
    const [x,y] = anchor(part.paths)
    labels.push(marker(part.id, x + dx, y + dy, r))
    return piece(part, p, dx, dy)
  })
  return `<svg role="img" aria-label="Tarjeta de ${parts.length} piezas numeradas, antes de girar para imprimir"
      viewBox="${number(-r)} ${number(-height-r)} ${number(width+2*r)} ${number(height+2*r)}">
    <g stroke="#17213a" stroke-opacity=".48" stroke-width="${number(r / 24)}" stroke-linejoin="round">
      ${shape(framePaths, p.palette[p.rail])}${shapes.join('')}
    </g>${labels.join('')}</svg>`
}

function spineDiagram(parts, p) {
  const spine = parts.find(part => part.id === 0)
  const ribs = parts.filter(part => part.id).sort((a,b) => a.station - b.station)
  const { left, right, top, bottom } = bounds(spine.paths)
  const r = (right - left) / 42
  const markers = ribs.map((part, i) => {
    const x = part.station
    const end = hits(spine.paths, 0, x).at(-1) ?? top
    // The markers are spaced independently of slot pitch. Each leader ends
    // at the real join in local spine coordinates, never at a card offset.
    const label = left + (right - left) * (i+1) / (ribs.length+1)
    return `<g data-station="${number(x)}">
      <path d="M${number(label)},${number(-top-2.5*r)} L${number(x)},${number(-top-r)}
        V${number(-end)}" stroke="#3b315b" stroke-width="${number(r / 9)}" fill="none" stroke-dasharray="${number(r / 3)}"/>
      <circle cx="${number(x)}" cy="${number(-end)}" r="${number(0.25*r)}" fill="#38276b" stroke="#fff" stroke-width="${number(r / 12)}"/>
      ${marker(part.id, label, top+3.5*r, r)}
    </g>`
  })
  return `<svg role="img" aria-label="Posiciones sobre el lomo, de izquierda a derecha, piezas ${ribs.map(part => part.id+1).join(', ')}"
    viewBox="${number(left-r)} ${number(-top-5*r)} ${number(right-left+2*r)} ${number(top-bottom+6*r)}">
    <g stroke="#192038" stroke-opacity=".45" stroke-width="${number(r / 28)}">${piece(spine,p,0,0)}</g>
    ${markers.join('')}</svg>`
}

function joint(p) {
  const color = id => p.palette[tones(p,id)[0]]
  return `<svg class="joint" role="img" aria-label="Baja la costilla perpendicular al lomo. Su ranura inferior entra en la superior del lomo."
    viewBox="0 0 280 146">
    <g stroke="#192038" stroke-linejoin="round">
      <path fill="${color(0)}" d="M38 69L135 93V112L145 115V96L242 120V144L38 93Z"/>
      <path fill="${color(1)}" d="M89 27L191 2V35L145 46V28L135 31V49L89 60Z"/>
    </g>
    <g fill="none" stroke="#6038bb" stroke-width="2.5" stroke-linecap="round">
      <path d="M140 54V83M134 77L140 84L146 77"/>
      <path d="M186 76V64H198"/>
    </g>
    <g fill="#27233f" font-family="Arial,sans-serif" font-size="13" font-weight="700">
      <text x="15" y="47">Costilla</text><text x="41" y="120">Lomo</text><text x="202" y="69">90°</text>
    </g></svg>`
}

const styles = `
*{box-sizing:border-box}
body{margin:0;background:#f5f5fb;color:#192038;font:16px/1.45 system-ui,Arial,sans-serif}
main{max-width:1050px;margin:auto;padding:32px;background:#fff}
header,.spec{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
header{font-weight:800;letter-spacing:.12em;font-size:13px;text-transform:uppercase;color:#5631ac}
h1,h2,p{margin:0}
h1{font-size:clamp(26px,4vw,38px);line-height:1.18;letter-spacing:-.035em;overflow-wrap:anywhere;margin:12px 0 20px}
h2{font-size:20px;margin-bottom:6px}
p{color:#424661}
.spec{border-block:1px solid #dddce9;padding:14px 0}
.spec div{font-size:13px;color:#565579}
.spec b{display:block;color:#192038;font-size:17px}
article{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:24px;margin:22px 0}
svg{display:block;width:100%;height:auto}
.card svg{max-height:455px;margin-top:12px}
.steps{background:#f5f3ff;border-radius:16px;padding:18px}
.steps ol{padding-left:22px;margin:0}
.steps li{margin-top:10px}
li::marker{font-weight:800;color:#5631ac}
.joint{max-height:150px}
.slots svg{max-height:295px;margin-top:10px}
footer{border-left:4px solid #6840c4;margin-top:18px;padding-left:14px;font-size:14px}
@media screen and (max-width:720px){
  main{padding:18px} article{grid-template-columns:minmax(0,1fr);gap:16px}
  .spec{display:grid;grid-template-columns:1fr 1fr}
}
@page{size:A4 portrait;margin:10mm}
@media print{
  body{background:white;font-size:10pt;line-height:1.35;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  main{padding:0}
  header,.spec div{font-size:9pt}
  h1{font-size:18pt;margin:2mm 0 3mm}
  h2,.spec b{font-size:12pt}
  .spec{padding:2mm 0}
  article{gap:5mm;margin:5mm 0}
  .card svg{max-height:89mm;margin-top:2mm}
  .steps{padding:3mm}.steps li{margin-top:2mm}.joint{max-height:29mm}
  .slots svg{max-height:62mm;margin-top:2mm}
  footer{margin-top:4mm;font-size:9pt}
  section,footer{break-inside:avoid}
}`

export function kitGuide(result, params, title) {
  const p = validate(params)
  const { width, height, parts } = result
  const name = escape(title || designs[p.preset] || 'Kit Card')
  const html = `<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Guía de montaje de ${name}</title><style>${styles}</style></head>
<body><main>
  <header><span>IMPRETAM</span><span>Kit Card · Guía de montaje</span></header>
  <h1>${name}</h1>
  <div class="spec">
    <div>Piezas<b>${parts.length}</b></div>
    <div>Tarjeta sin girar<b>${round(width)} × ${round(height)} mm</b></div>
    <div>Espesor<b>${round(p.gauge)} mm</b></div>
    <div>Holgura total<b>${round(p.gap)} mm</b></div>
    <div>Ancho de ranura<b>${round(p.gauge + p.gap)} mm</b></div>
  </div>
  <article>
    <section class="card"><h2>Identifica las piezas</h2>
      <p>La pieza 1 es el lomo. Usa los números de la guía para ordenar las costillas.</p>
      ${card(result,p)}
    </section>
    <section class="steps"><h2>Arma el kit</h2>
      ${joint(p)}
      <ol>
        <li>Corta los puentes que unen las piezas al marco. Retira las rebabas y conserva el orden.</li>
        <li>Coloca el lomo con las ranuras hacia arriba, como en el dibujo inferior.</li>
        <li>Empieza por la izquierda. Baja cada costilla a <b>90°</b> y encaja su ranura inferior en la ranura superior del lomo. Avanza hacia la derecha sin forzar.</li>
      </ol>
    </section>
  </article>
  <section class="slots"><h2>Posición de las costillas</h2>
    <p>Sigue cada línea hasta la ranura de la pieza 1. Los dibujos no están a escala de impresión.</p>
    ${spineDiagram(parts,p)}
  </section>
  <footer><b>Comprueba el ajuste antes de imprimir todo el kit</b>
    <p>Imprime la muestra con el mismo material y los mismos ajustes. Inserta la lengüeta de canto en la ranura. Si se atasca, aumenta la holgura.
    Si queda suelta, redúcela. Repite la prueba antes de imprimir la tarjeta.</p>
  </footer>
</main></body></html>`
  return new Blob([html], { type: 'text/html;charset=utf-8' })
}
