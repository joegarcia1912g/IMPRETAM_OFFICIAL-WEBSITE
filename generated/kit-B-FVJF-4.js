import{i as k,z as Ce,$ as se,b as re,u as le,v as ce,e as de,d as W}from"./index--TFIUGZC.js";import{f as Ae,r as J,c as Pe,m as Ee,a as Te,s as Be}from"./viewer-frxdIcMq.js";import{v as ge,d as oe,r as O,t as Y,a as De,p as he,f as _,b as Q,c as pe,k as me}from"./generate-D0tFxJPM.js";import{W as Re,O as Fe,a as Ie,S as Oe,D as ue,H as Ue,P as Ve,M as He,b as Ze,c as Xe,d as Ne,B as Ye,V as fe,R as qe}from"./three-BdRnXkqH.js";import"./vendor-BNdamfUl.js";import"./model-vendor-DepaL9mr.js";function Ge(i,t){const o=i.querySelector("canvas"),e=o.getContext("webgl2",{alpha:!0,antialias:!0,preserveDrawingBuffer:!0}),r=e?new Re({canvas:o,context:e,alpha:!0,antialias:!0,preserveDrawingBuffer:!0}):Ae(o),n=new Fe(-1,1,1,-1,.01,5e3);n.up.set(0,0,1);const l=new Ie(n,o);l.enablePan=!1,l.minZoom=.35,l.maxZoom=6,l.maxPolarAngle=Math.PI*.98;const c=new Oe,d=new ue(16775660,2.32);d.position.set(-140,-270,440);const v=new ue(15069183,1.15);v.position.set(180,230,150),c.add(new Ue(16776191,12896492,1.6),d,v);let m;e&&(r.setPixelRatio(Math.min(window.devicePixelRatio,2)),r.shadowMap.enabled=!0,r.shadowMap.type=Ve,d.castShadow=!0,d.shadow.mapSize.set(1536,1536),d.shadow.normalBias=.1,d.shadow.bias=-12e-5,m=new He(new Ze(2600,2600),new Xe({opacity:.19,color:1780553})),m.receiveShadow=!0,c.add(m));let f,h,$,z,P;const U=()=>{z||!f||(z=requestAnimationFrame(()=>{z=0,r.render(c,n)}))};function L(){const g=i.clientWidth,x=i.clientHeight;if(!$||!g||!x)return;n.updateMatrixWorld();const S=n.matrixWorldInverse.elements,w=R=>Math.abs(S[R])*$.x+Math.abs(S[R+4])*$.y+Math.abs(S[R+8])*$.z,T=h==="card"?1.16:1.12,M=Math.max(w(0)*x/g,w(1),$.length()*.38)*T/2;Object.assign(n,{left:-M*g/x,right:M*g/x,top:M,bottom:-M}),n.updateProjectionMatrix(),r.setSize(g,x,!1),U()}function E(g=!1){$&&(n.position.set(...g?[0,-1e-5,1]:h==="card"?[.08,-.34,1]:[.48,-1,.42]).normalize().multiplyScalar(1100),n.zoom=1,l.update(),L())}function D(g,x,S){const w=!f||x!==h;f&&(c.remove(f),J(f)),f=g,h=x;const T=new Ye().setFromObject(g);if($=T.getSize(new fe),g.position.sub(T.getCenter(new fe)),m){m.position.z=-$.z/2-(h==="card"?3:.5),m.visible=n.position.z>=0;const M=$.length()*.66;Object.assign(d.shadow.camera,{left:-M,right:M,top:M,bottom:-M,far:2e3}),d.shadow.camera.updateProjectionMatrix()}return c.add(f),w||S?E():L(),$.toArray()}function A(g){if(!f||!P||Math.hypot(g.clientX-P[0],g.clientY-P[1])>5)return;const x=o.getBoundingClientRect(),S=new qe;S.setFromCamera({x:(g.clientX-x.x)/x.width*2-1,y:1-(g.clientY-x.y)/x.height*2},n);const w=S.intersectObject(f)[0];w&&t(w.object.userData.part)}o.onpointerdown=g=>{P=[g.clientX,g.clientY]},o.onpointerup=A,l.addEventListener("change",U);const C=new ResizeObserver(L);return C.observe(i),{show:D,reset:E,zoom(g){n.zoom=Ne.clamp(n.zoom*g,l.minZoom,l.maxZoom),n.updateProjectionMatrix(),U()},close(){C.disconnect(),cancelAnimationFrame(z),l.dispose(),J(f),m?.geometry.dispose(),m?.material.dispose(),d.shadow.dispose(),r.dispose()}}}const ve=new TextEncoder().encode("KITCARD1"),H=20,ee=8192,te=24e6,Z="Elige un proyecto .kitcard válido de IMPRETAM.",Ke=Uint32Array.from({length:256},(i,t)=>{for(let o=0;o<8;o++)t=t>>>1^(t&1?3988292384:0);return t});function ae(i,t=0,o=4294967295){for(let e=t;e<i.length;e++)o=Ke[(o^i[e])&255]^o>>>8;return o}function ke(i){if(typeof i?.preset!="string"||Array.isArray(i)||i.paint!=null&&(typeof i.paint!="object"||Array.isArray(i.paint)))throw Error(Z);return ge(i)}function $e(i,t,o){if(i.preset!=="archivo"){if(t!==""||o!==0)throw Error(Z);return}if(typeof t!="string"||t.length>512||!/^.+\.(stl|obj|3mf)$/i.test(t)||/[\\/:]/.test(t)||[...t].some(e=>e.charCodeAt(0)<32)||o<1||o>te)throw Error("El proyecto necesita un STL, OBJ o 3MF de hasta 24 MB.")}function be(i,t){const o=ke(i),e=o.preset==="archivo"?t:null,r=e?.filename??"",n=e?.buffer instanceof ArrayBuffer?new Uint8Array(e.buffer):new Uint8Array;$e(o,r,n.length);const l=new TextEncoder().encode(JSON.stringify({params:o,filename:r}));if(l.length>ee)throw Error(Z);const c=new Uint8Array(H);c.set(ve);const d=new DataView(c.buffer);return d.setUint32(8,l.length,!0),d.setUint32(12,n.length,!0),d.setUint32(16,ae(n,0,ae(l))^4294967295,!0),new Blob([c,l,n],{type:"application/octet-stream"})}async function We(i){if(!(i instanceof Blob)||i.size<=H||i.size>H+ee+te)throw Error(Z);const t=await i.arrayBuffer(),o=new Uint8Array(t);if(!ve.every((m,f)=>m===o[f]))throw Error(Z);const e=new DataView(t),r=e.getUint32(8,!0),n=e.getUint32(12,!0),l=H+r;if(!r||r>ee||n>te||l+n!==o.length)throw Error("El proyecto .kitcard está incompleto o excede los límites.");if((ae(o,H)^4294967295)>>>0!==e.getUint32(16,!0))throw Error("El proyecto .kitcard está dañado. Abre otra copia.");let c;try{c=JSON.parse(new TextDecoder("utf-8",{fatal:!0}).decode(o.subarray(H,l)))}catch{throw Error(Z)}const d=ke(c?.params),v=c.filename;return $e(d,v,n),{params:d,file:n?{filename:v,buffer:t.slice(l)}:null}}const Qe=i=>String(i).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t]);function u(i){if(!Number.isFinite(i))throw Error("Revisa las medidas de la tarjeta.");return Math.round(i*1e3)/1e3}function ie(i,t,o=0,e=0){if(!i?.length)return"";const r=i.map(n=>"M"+n.map(([l,c])=>u(l+o)+","+u(-c-e)).join("L")+"Z").join("");return`<path fill="${t}" fill-rule="evenodd" d="${r}"/>`}function xe(i,t,o,e){const[r,n]=Y(t,i.id);return ie(i.paths,t.palette[r],o,e)+ie(i.accents,t.palette[n],o,e)}function we(i){let t=1/0,o=-1/0,e=1/0,r=-1/0;for(const n of i)for(const[l,c]of n)t=Math.min(t,l),o=Math.max(o,l),e=Math.min(e,c),r=Math.max(r,c);return{left:t,right:o,bottom:e,top:r}}function ye(i,t,o){const e=[];for(const r of i){let n=r.at(-1);for(const l of r){if(n[t]<o!=l[t]<o){const c=(o-n[t])/(l[t]-n[t]);e.push(n[1-t]+(l[1-t]-n[1-t])*c)}n=l}}return e.sort((r,n)=>r-n)}function Je(i){const{left:t,right:o,bottom:e,top:r}=we(i);let n=0,l=[(t+o)/2,(e+r)/2];for(let c=1;c<20;c++){const d=e+(r-e)*c/20,v=ye(i,1,d);for(let m=1;m<v.length;m+=2){const h=(v[m]-v[m-1])*(1-Math.abs(c-10)/20);h>n&&(n=h,l=[(v[m]+v[m-1])/2,d])}}return l}function je(i,t,o,e){return`<g transform="translate(${u(t)} ${u(-o)})">
    <circle r="${u(e)}" fill="#fff" stroke="#192038" stroke-width="${u(e/9)}"/>
    <text y=".35em" text-anchor="middle" font-size="${u(e*1.18)}" fill="#192038"
      font-family="Arial,sans-serif" font-weight="700">${i+1}</text></g>`}function _e({width:i,height:t,parts:o,framePaths:e},r){const n=Math.max(i,t)/36,l=[],c=o.map(d=>{const[v,m]=d.offset,[f,h]=Je(d.paths);return l.push(je(d.id,f+v,h+m,n)),xe(d,r,v,m)});return`<svg role="img" aria-label="Tarjeta de ${o.length} piezas numeradas, antes de girar para imprimir"
      viewBox="${u(-n)} ${u(-t-n)} ${u(i+2*n)} ${u(t+2*n)}">
    <g stroke="#17213a" stroke-opacity=".48" stroke-width="${u(n/24)}" stroke-linejoin="round">
      ${ie(e,r.palette[r.rail])}${c.join("")}
    </g>${l.join("")}</svg>`}function et(i,t){const o=i.find(m=>m.id===0),e=i.filter(m=>m.id).sort((m,f)=>m.station-f.station),{left:r,right:n,top:l,bottom:c}=we(o.paths),d=(n-r)/42,v=e.map((m,f)=>{const h=m.station,$=ye(o.paths,0,h).at(-1)??l,z=r+(n-r)*(f+1)/(e.length+1);return`<g data-station="${u(h)}">
      <path d="M${u(z)},${u(-l-2.5*d)} L${u(h)},${u(-l-d)}
        V${u(-$)}" stroke="#3b315b" stroke-width="${u(d/9)}" fill="none" stroke-dasharray="${u(d/3)}"/>
      <circle cx="${u(h)}" cy="${u(-$)}" r="${u(.25*d)}" fill="#38276b" stroke="#fff" stroke-width="${u(d/12)}"/>
      ${je(m.id,z,l+3.5*d,d)}
    </g>`});return`<svg role="img" aria-label="Posiciones sobre el lomo, de izquierda a derecha, piezas ${e.map(m=>m.id+1).join(", ")}"
    viewBox="${u(r-d)} ${u(-l-5*d)} ${u(n-r+2*d)} ${u(l-c+6*d)}">
    <g stroke="#192038" stroke-opacity=".45" stroke-width="${u(d/28)}">${xe(o,t,0,0)}</g>
    ${v.join("")}</svg>`}function tt(i){const t=o=>i.palette[Y(i,o)[0]];return`<svg class="joint" role="img" aria-label="Baja la costilla perpendicular al lomo. Su ranura inferior entra en la superior del lomo."
    viewBox="0 0 280 146">
    <g stroke="#192038" stroke-linejoin="round">
      <path fill="${t(0)}" d="M38 69L135 93V112L145 115V96L242 120V144L38 93Z"/>
      <path fill="${t(1)}" d="M89 27L191 2V35L145 46V28L135 31V49L89 60Z"/>
    </g>
    <g fill="none" stroke="#6038bb" stroke-width="2.5" stroke-linecap="round">
      <path d="M140 54V83M134 77L140 84L146 77"/>
      <path d="M186 76V64H198"/>
    </g>
    <g fill="#27233f" font-family="Arial,sans-serif" font-size="13" font-weight="700">
      <text x="15" y="47">Costilla</text><text x="41" y="120">Lomo</text><text x="202" y="69">90°</text>
    </g></svg>`}const at=`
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
}`;function it(i,t,o){const e=ge(t),{width:r,height:n,parts:l}=i,c=Qe(o||oe[e.preset]||"Kit Card"),d=`<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Guía de montaje de ${c}</title><style>${at}</style></head>
<body><main>
  <header><span>IMPRETAM</span><span>Kit Card · Guía de montaje</span></header>
  <h1>${c}</h1>
  <div class="spec">
    <div>Piezas<b>${l.length}</b></div>
    <div>Tarjeta sin girar<b>${O(r)} × ${O(n)} mm</b></div>
    <div>Espesor<b>${O(e.gauge)} mm</b></div>
    <div>Holgura total<b>${O(e.gap)} mm</b></div>
    <div>Ancho de ranura<b>${O(e.gauge+e.gap)} mm</b></div>
  </div>
  <article>
    <section class="card"><h2>Identifica las piezas</h2>
      <p>La pieza 1 es el lomo. Usa los números de la guía para ordenar las costillas.</p>
      ${_e(i,e)}
    </section>
    <section class="steps"><h2>Arma el kit</h2>
      ${tt(e)}
      <ol>
        <li>Corta los puentes que unen las piezas al marco. Retira las rebabas y conserva el orden.</li>
        <li>Coloca el lomo con las ranuras hacia arriba, como en el dibujo inferior.</li>
        <li>Empieza por la izquierda. Baja cada costilla a <b>90°</b> y encaja su ranura inferior en la ranura superior del lomo. Avanza hacia la derecha sin forzar.</li>
      </ol>
    </section>
  </article>
  <section class="slots"><h2>Posición de las costillas</h2>
    <p>Sigue cada línea hasta la ranura de la pieza 1. Los dibujos no están a escala de impresión.</p>
    ${et(l,e)}
  </section>
  <footer><b>Comprueba el ajuste antes de imprimir todo el kit</b>
    <p>Imprime la muestra con el mismo material y los mismos ajustes. Inserta la lengüeta de canto en la ranura. Si se atasca, aumenta la holgura.
    Si queda suelta, redúcela. Repite la prueba antes de imprimir la tarjeta.</p>
  </footer>
</main></body></html>`;return new Blob([d],{type:"text/html;charset=utf-8"})}const ot={tiburon:'<path d="M3 7 18 15 34 13 31 3Q41 5 47 12Q65 11 77 21L66 23 71 25Q62 30 45 29L31 36 33 28 18 24 6 32 10 21Z"/><path fill="#f9c673" d="M19 22Q44 24 66 22L69 25Q57 30 42 28Z"/><circle fill="white" cx="63" cy="18" r="2.2"/>',avion:'<path d="M3 18 9 17 5 9 12 9 21 16 37 15 26 1 35 1 54 15Q72 14 78 20 72 25 54 25L35 39 26 39 37 25 21 24 12 31 5 31 9 23 3 22Z"/><path fill="#ffab60" d="M55 17H65L69 20 65 23H55Z"/>',dino:'<path d="M1 23 19 19 17 13 25 16 24 9 31 12 33 4 39 9 44 2 49 10 57 6 59 13 66 11 66 17 76 19 79 25 66 26 58 24 56 36 49 36 48 29 33 28 30 36 23 36 27 24Z"/><path fill="#fc9950" d="M16 20 33 14 47 12 65 18 55 17 34 18Z"/><circle cx="71" cy="21" r="1.5" fill="white"/>'};function B(i,t=!1){const[o,e,r,n,l]=_[i],c=`min="${e}" max="${r}" step="${n}"`;return`<div class="kcField"><label for="kc-${i}">${o}</label>
    <div class="kcNumber"><input id="kc-${i}" data-number="${i}" type="number" inputmode="decimal" ${c} required><span>${l}</span></div>
    ${t?`<input type="range" data-range="${i}" aria-label="Ajustar ${o}" ${c}>`:""}</div>`}function nt(){return`<section class="wrap page kc">
    <div class="kcHeading"><div class="kcTitle"><a class="back" href="#apps" aria-label="Volver a herramientas">${k("ArrowLeft",20)}</a><h1>Kit Card</h1>${Ce("kitcard")}</div>
    <div class="kcActions">
    <button class="linebtn" data-open>${k("FolderOpen",17)} Abrir</button>
    <button class="linebtn" data-save>${k("Save",17)} Guardar</button>
    <button class="btn" id="export" disabled>${k("Download",17)} Exportar kit</button></div></div>
    <input type="file" id="kcFile" hidden accept=".stl,.obj,.3mf,.kitcard">
    <div class="kcStudio">
    <section class="kcPanel">
      <div class="kcTabs" role="group" aria-label="Ajustes del kit">
       ${[["design","SlidersHorizontal","Diseño"],["colors","Layers","Colores"],["bed","Printer","Impresora"]].map(([i,t,o])=>`<button data-tab="${i}">${k(t,16)}${o}</button>`).join("")}
      </div>
      <div class="kcPane" data-pane="design">
        <div class="kcRow"><h2>Objeto</h2><button class="kcLink" data-reset>${k("RotateCcw",14)} Restablecer</button></div>
        <div class="kcPresets">${Object.entries(oe).map(([i,t])=>`<button data-design="${i}"><svg viewBox="0 0 80 40" fill="currentColor" aria-hidden="true">${ot[i]}</svg>${t}</button>`).join("")}</div>
        <button class="kcUpload" data-open>${k("Upload",19)}<span><b id="kcName">Subir mi objeto 3D</b><small>STL, OBJ o 3MF · hasta 24 MB</small></span></button>
        <div id="kcImport" hidden>
          <label>Orientación del corte<select id="kcAxis"><option value="-1">Automática</option>${De.map((i,t)=>`<option value="${t}">${i}</option>`).join("")}</select></label>
          <label hidden>Cuerpo del archivo<select id="kcBody"></select></label>
          <p>El kit conserva la silueta y secciones del objeto. Puedes recolorearlas en Colores.</p>
        </div>
        ${B("count",!0)}${B("length",!0)}
        <div class="kcPair">${B("gauge")}${B("gap")}</div>
        <div class="kcFit">${k("Scale",18)}<span id="kcSlot"></span><button data-test class="kcLink" disabled>Probar ajuste</button></div>
      </div>
      <div class="kcPane" data-pane="colors" hidden>
        <h2>Filamentos</h2>
        <p>Cuatro colores para toda la tarjeta. Pulsa un color para cambiarlo en todas las piezas.</p>
        <div class="kcPalette">${[0,1,2,3].map(i=>`<label><input type="color" data-ink="${i}" aria-label="Filamento ${i+1}"><span></span></label>`).join("")}</div>
        <div class="kcRow kcThemes">${he.map((i,t)=>`<button data-theme="${t}" aria-label="Paleta ${t+1}">${i.map(o=>`<b style="background:${o}"></b>`).join("")}</button>`).join("")}</div>
        <label>Selecciona una pieza<select id="kcPiece"></select></label>
        <div class="kcSwatches"></div>
        <p>También puedes seleccionar la pieza directamente en la vista 3D. Para un solo tono elige el mismo filamento dos veces.</p>
        <button class="kcLink" id="kcRepaint">${k("RotateCcw",14)} Recuperar colores iniciales</button>
      </div>
      <div class="kcPane" data-pane="bed" hidden>
        <h2>Área de impresión</h2>
        <div class="kcBeds">${[180,220,256].map(i=>`<button data-bed="${i}">${i} × ${i}</button>`).join("")}</div>
        <div class="kcPair">${B("bedX")}${B("bedY")}</div>
        ${B("margin",!0)}
        <div class="kcPlan"><div><b></b></div><span></span></div>
        ${B("bridge",!0)}
        <p>Los puentes sujetan las piezas al marco. Un puente fino facilita separarlas. Prueba el encaje antes de imprimir toda la tarjeta.</p>
        <button class="linebtn" data-test disabled>${k("Download",16)} Probeta de encaje</button>
      </div>
    </section>
    <div class="kcResult">
      <div class="kcStage">
        <div class="kcMode" role="group" aria-label="Vista del kit">${[["card","Grid3x3","Tarjeta"],["assembled","Box","Armado"],["apart","Layers","Despiece"]].map(([i,t,o])=>`<button data-mode="${i}">${k(t,16)}${o}</button>`).join("")}</div>
        <div class="kcScene"><canvas aria-label="Vista giratoria del kit en 3D"></canvas></div>
        <div class="kcView"><button data-zoom="1.22" aria-label="Acercar">${k("ZoomIn",19)}</button><button data-zoom="0.82" aria-label="Alejar">${k("ZoomOut",19)}</button><button data-center aria-label="Centrar">${k("Scan",19)}</button><button data-top aria-label="Vista superior">${k("Grid3x3",18)}</button></div>
        <div class="kcNote" role="status">Preparando la tarjeta…</div>
        <div class="kcFoot"><span id="kcMeasure"></span><button id="kcFits" disabled></button></div>
      </div>
      <div class="kcReadout">
        <div class="kcStat"><small>En la tarjeta</small><b id="kcCount">—</b></div>
        <div class="kcStat"><small>Colores por capa</small><b id="kcInks">—</b></div>
        <button class="linebtn" data-guide disabled>${k("BookOpen",17)} Guía de armado</button>
      </div>
      <div class="kcWarn" role="status" hidden></div>
      <div class="kcHint">${k("Hand",16)} Arrastra para girar · Toca una pieza para cambiar su color</div>
    </div>
    </div>
    <div class="kcFiles"><div id="kcBackup"></div><div id="kcDrafts"></div></div>
  </section>`}function mt(i){i.innerHTML=nt();const t=a=>se(a,i),o=a=>re(a,i);let e=Q(),r=null,n,l="card",c=0,d,v,m=!1,f=!1,h=0;const $=t(".kcNote"),z=t(".kcWarn"),P=()=>r?.filename.replace(/\.[^.]+$/,"")||oe[e.preset],U=()=>"IMPRETAM-Kit-"+P().replace(/[^\p{L}\d_-]/gu,"_").slice(0,50),L=Pe({scope:"kit-card",extension:".kitcard",name:U,snapshot:()=>be(e,r),canSave:()=>f});L.mount(t("#kcBackup")),Ee(t("#kcDrafts"),"kit-card",R);const E=Ge(t(".kcScene"),a=>{f&&(c=a,C(),D("colors"))});function D(a){o("[data-tab]").forEach(p=>p.setAttribute("aria-pressed",String(p.dataset.tab===a))),o("[data-pane]").forEach(p=>p.hidden=p.dataset.pane!==a)}function A(){o("[data-design]").forEach(a=>a.setAttribute("aria-pressed",String(a.dataset.design===e.preset))),t("#kcName").textContent=r?.filename||"Subir mi objeto 3D",t("#kcImport").hidden=!r,t("#kcAxis").value=e.axis,o("[data-bed]").forEach(a=>a.setAttribute("aria-pressed",String(+a.dataset.bed===e.bedX&&e.bedX===e.bedY)));for(const a of o("[data-number]"))a.value=e[a.dataset.number];for(const a of o("[data-range]"))a.value=e[a.dataset.range],a.style.setProperty("--kc-pct",100*(a.value-a.min)/(a.max-a.min)+"%");t("#kcSlot").textContent="Ranura de "+O(e.gauge+e.gap)+" mm"}function C(){c>=e.count&&(c=0);const a=t("#kcPiece");a.replaceChildren(new Option("Marco y puentes","-1"),...Array.from({length:e.count},(s,b)=>new Option(b+1+" · "+(b?"Costilla "+b:"Lomo central"),b))),a.value=c,o("[data-ink]").forEach((s,b)=>{s.value=e.palette[b],s.parentNode.style.setProperty("--kc-ink",s.value),s.nextElementSibling.textContent=s.value.toUpperCase()});const p=c<0?[e.rail]:Y(e,c);t(".kcSwatches").innerHTML=p.map((s,b)=>`<p>${b?"Detalle":"Principal"}</p><div>${e.palette.map((y,j)=>`<button data-slot="${b}" data-tone="${j}" style="background:${y}" aria-pressed="${j===s}" aria-label="${b?"Detalle":"Principal"} · Filamento ${j+1}"></button>`).join("")}</div>`).join("")}function g(a=!1){const p=me(n,e,l),s=E.show(p,l,a);t("#kcMeasure").textContent=s.map(V=>+V.toFixed(1)).join(" × ")+" mm";const b=new Set([e.palette[e.rail]]);for(const V of n.parts)for(const Le of Y(e,V.id).slice(0,V.parts.length))b.add(e.palette[Le]);t("#kcInks").innerHTML=[...b].map(V=>`<span style="background:${V}"></span>`).join("")+" "+b.size+" / 4",t("#kcCount").textContent=e.count+" piezas";const{fits:y,size:j,rotate:X}=n.bed,N=t("#kcFits");N.classList.toggle("tooBig",!y),N.innerHTML=k(y?"CircleCheck":"TriangleAlert",16)+(y?X?"Cabe con giro de 90°":"Cabe en tu cama":"Excede la cama");const K=t(".kcPlan div");K.style.aspectRatio=e.bedX+"/"+e.bedY,K.style.width=Math.min(115,105*e.bedX/e.bedY)+"px",K.classList.toggle("tooBig",!y);const ne=K.firstElementChild;ne.style.width=Math.min(105,100*j[0]/e.bedX)+"%",ne.style.height=Math.min(105,100*j[1]/e.bedY)+"%",t(".kcPlan span").innerHTML=`<b>${y?"Cabe en la cama":"Fuera del área útil"}</b><br>Tarjeta · ${j.join(" × ")} mm<br>Útil · ${e.bedX-2*e.margin} × ${e.bedY-2*e.margin} mm`;const I=[];y||I.push("La tarjeta mide "+j.join(" × ")+" mm. Reduce el largo o cambia la cama de impresión."),n.bodies>1&&I.push("Se usa el cuerpo "+(e.body+1)+" de "+n.bodies+" del archivo."),n.fragments&&I.push("Se omitieron "+n.fragments+" secciones sueltas que no podían unirse al lomo. Revisa el armado."),n.moved&&I.push("Se ajustaron "+n.moved+" de los cortes para evitar puntas o uniones frágiles."),e.gap<.1&&I.push("Un encaje tan estrecho puede atascarse. Imprime la probeta primero."),z.innerHTML=I.map(de).join(" ")+(!y&&e.length>75?' <button type="button" data-shrink class="kcLink">Ajustar a la cama</button>':""),z.hidden=!I.length}function x(a){f=a,t("#export").disabled=!a||!n.bed.fits,o("[data-guide],[data-save],[data-test],#kcFits").forEach(p=>p.disabled=!a),t(".kcScene").classList.toggle("kcBusy",!a),t(".kcFoot").hidden=t(".kcReadout").hidden=!a,a||(z.hidden=!0)}function S(a){x(!1),$.classList.add("kcError"),$.textContent=a.message||"No pudimos crear el kit. Revisa el objeto y los ajustes."}function w(a=!0,p=!1){const s=++h;clearTimeout(d),v?.abort();const b=v=new AbortController;x(!1),$.classList.remove("kcError"),$.textContent=p?"Ajustando a tu impresora…":"Preparando la tarjeta…",d=setTimeout(async()=>{try{let y=await pe(e,r,b.signal);for(let X=0;p&&!y.bed.fits&&e.length>75&&X<5;X++)e.length=Math.max(75,Math.min(e.length-1,Math.floor(e.length*y.bed.factor)-2)),A(),y=await pe(e,r,b.signal);if(m||s!==h)return;n=y;const j=t("#kcBody");j.parentNode.hidden=n.bodies<2,j.replaceChildren(...Array.from({length:n.bodies},(X,N)=>new Option("Cuerpo "+(N+1),N))),j.value=e.body,g(),x(!0),$.textContent="",a&&L.changed()}catch(y){s===h&&!m&&S(y)}},a&&!p?135:0)}function T(a){l=a,o("[data-mode]").forEach(p=>p.setAttribute("aria-pressed",String(p.dataset.mode===l))),f&&g(!0)}function M(){C(),f&&(g(),L.changed())}async function R(a){if(!a)return;const p=++h;clearTimeout(d),v?.abort(),x(!1),$.textContent="Leyendo el archivo…";try{const s=/\.kitcard$/i.test(a.name);if(!s&&(!/\.(stl|obj|3mf)$/i.test(a.name)||a.size>24e6))throw Error("Elige un STL, OBJ o 3MF de hasta 24 MB, o un proyecto .kitcard.");const b=s?await We(a):{params:{...Q(),preset:"archivo",bedX:e.bedX,bedY:e.bedY,margin:e.margin},file:{filename:a.name,buffer:await a.arrayBuffer()}};if(p!==h||m)return;L.reset(),e=b.params,r=b.file,c=0,A(),C(),D("design"),T("card"),w(!s)}catch(s){if(p!==h||m)return;le(s.message),w(!1)}}function Me(a){if(!f)return;const p=U();if(a==="guide")return W(it(n,e,P()),p+"-armado.html");if(a==="project")return W(be(e,r),p+".kitcard");if(a!=="sample"&&!n.bed.fits)return;const s=me(n,e,a==="sample"?"sample":a==="stl"?"single":"card");try{W(a==="3mf"?Te(s,"bambu"):Be(s),p+(a==="sample"?"-probeta.stl":"."+a))}finally{J(s)}}function q(a){try{Me(a)}catch(p){le(p.message||"No se pudo generar el archivo.")}}function ze(){const a=ce("Prueba de encaje",`<p>Imprime la ranura de ${O(e.gauge+e.gap)} mm y la lengüeta de ${e.gauge} mm con los ajustes del kit, al 100 %.</p>
    <p>Coloca la lengüeta de canto. Si se atora, aumenta la holgura. Si baila, redúcela. Prueba en pasos de 0.05 mm.</p>
    <button class="btn" data-coupon>${k("Download")} Descargar probeta STL</button>`);se("[data-coupon]",a).onclick=()=>{q("sample"),a.close()}}function Se(){if(!f||!n.bed.fits)return;const a=ce("Exportar Kit Card",`<div class="kcDownloads"><p>${de(P())} · ${e.count} piezas · ${n.bed.size.join(" × ")} × ${e.gauge} mm</p>
    <p>Usa la escala 100 % en tu laminador y revisa los puentes. Asigna los filamentos del 3MF antes de imprimir.</p>
    ${[["3mf","Tarjeta 3MF","Colores y piezas · Bambu Studio"],["stl","Tarjeta STL","Todo unido en un solo material"],["guide","Guía de armado","Ilustrada e imprimible · HTML"],["project","Proyecto editable","Incluye el objeto original · .kitcard"]].map(([p,s,b])=>`<button data-format="${p}">${k(p==="guide"?"BookOpen":p==="project"?"Save":"Box",21)}<span><b>${s}</b><small>${b}</small></span>${k("Download",18)}</button>`).join("")}</div>`);for(const p of re("[data-format]",a))p.onclick=()=>q(p.dataset.format)}for(const a of o("[data-range],[data-number]")){const p=a.dataset.range||a.dataset.number,[s,b,y]=_[p];a.oninput=()=>{if(!a.validity.valid){clearTimeout(d),v?.abort(),h++,S(Error(s+" debe estar entre "+b+" y "+y+" con pasos de "+_[p][3]+"."));return}e[p]=+a.value;const j=a.value;A(),a.value=j,C(),w()},a.onblur=()=>{a.validity.valid||(A(),w())}}for(const a of o("[data-ink]"))a.oninput=()=>{e.palette[+a.dataset.ink]=a.value,M()};t("#kcAxis").onchange=a=>{e.axis=+a.target.value,w()},t("#kcBody").onchange=a=>{e.body=+a.target.value,w()},t("#kcPiece").onchange=a=>{c=+a.target.value,C()};const G=t("#kcFile");G.onchange=()=>{R(G.files[0]),G.value=""};const F=t(".kcStudio");return F.ondragover=a=>{a.preventDefault(),F.classList.add("kcDrop")},F.ondragleave=a=>{F.contains(a.relatedTarget)||F.classList.remove("kcDrop")},F.ondrop=a=>{a.preventDefault(),a.stopPropagation(),F.classList.remove("kcDrop"),R(a.dataTransfer.files[0])},t(".kc").onclick=a=>{const p=a.target.closest("button");if(!p||p.disabled)return;const s=p.dataset;if(s.tab&&D(s.tab),s.mode&&T(s.mode),s.zoom&&E.zoom(+s.zoom),"center"in s&&E.reset(),"top"in s&&E.reset(!0),"open"in s&&G.click(),"save"in s&&q("project"),"guide"in s&&q("guide"),"test"in s&&ze(),"shrink"in s&&w(!0,!0),(s.design||"reset"in s)&&(s.design&&e.preset!==s.design&&L.reset(),s.design?(r=null,e={...e,preset:s.design,body:0,axis:-1,paint:{}}):e={...Q(),preset:e.preset},c=0,A(),C(),w()),(s.theme||p.id==="kcRepaint")&&(e.palette=[...he[+s.theme||0]],p.id==="kcRepaint"&&(e.paint={},e.rail=0),M()),s.tone){if(c===-1)e.rail=+s.tone;else{const b=[...Y(e,c)];b[+s.slot]=+s.tone,e.paint[c]=b}M()}s.bed&&(e.bedX=e.bedY=+s.bed,A(),w()),p.id==="export"&&Se(),p.id==="kcFits"&&D("bed")},D("design"),A(),C(),T("card"),w(!1),()=>{m=!0,h++,v?.abort(),clearTimeout(d),E.close(),L.dispose()}}export{mt as kitCard};
