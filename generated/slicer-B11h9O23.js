import{aA as I}from"./vendor-CstkZxI5.js";import{i as C,$ as o,b as q,r as R,k as B,d as _,m as D,e as k}from"./index-BNdP8sQg.js";const S=[["bambu","Bambu Studio","Boxes"],["orca","OrcaSlicer","Layers"],["prusa","PrusaSlicer","Box"]],c=location.origin==="https://joegarcia1912g.github.io",N=["localhost","127.0.0.1","[::1]"].includes(location.hostname),O=(c?"http://127.0.0.1:38761":"")+"/__impretam/laminadores";let E="";async function z(){const[{default:e},{strToU8:t,zipSync:i}]=await Promise.all([I(()=>import("./laminadores-DLDMYQK1.js"),[],import.meta.url),I(()=>import("./model-vendor-ClJ5tEtF.js").then(n=>n.b),[],import.meta.url)]),h={"laminadores.mjs":t(e),"Conectar IMPRETAM.cmd":t(`@echo off\r
cd /d "%~dp0"\r
node laminadores.mjs\r
pause\r
`),"Instrucciones.txt":t(`IMPRETAM · Conexión local

Necesitas Node.js 22 o posterior (https://nodejs.org/) y tu laminador instalado.
Extrae el ZIP. En Windows abre Conectar IMPRETAM.cmd. En macOS o Linux ejecuta node laminadores.mjs en esta carpeta.
Escribe el código solo en https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/ y deja la ventana abierta.
Cierra con Ctrl+C al terminar. El código cambia al reiniciar.
El conector solo escucha en 127.0.0.1. Guarda una copia temporal del 3MF o STL en este equipo. Guarda tus cambios con otro nombre desde el laminador.
`)};_(new Blob([i(h)],{type:"application/zip"}),"IMPRETAM-laminadores.zip")}async function L(e,t,i,h){let n;try{n=await fetch(O+e,{method:"POST",redirect:"error",credentials:"omit",referrerPolicy:"no-referrer",headers:{"X-Impretam-Slicer":t,"Content-Type":"application/octet-stream"},body:i,signal:h})}catch{throw Error("No se pudo conectar. Comprueba que el conector esté abierto y permite el acceso local en el navegador.")}if(n.status===403)throw Error("Comprueba el código de sesión y vuelve a intentarlo.");if(n.status===409)throw Error("Espera a que termine de abrirse el otro archivo.");if(n.status===413)throw Error("El conector admite hasta 80 MB en 3MF o 160 MB en STL. Usa la descarga para archivos mayores.");if(!n.ok||!n.headers.get("Content-Type")?.includes("application/json"))throw Error("No se pudo abrir el laminador. Puedes descargar el archivo y abrirlo desde el programa.");return n.json()}function G(e,{getFile:t,original:i,onSelect:h,format:n="3mf",onlyFile:T=!1}){const x=T?S:[...S,["other","Otro laminador","Settings2"]];e.innerHTML=`
    <h3>Laminador</h3>
    <div class="exportSlicers" role="group" aria-label="Laminador">
      ${x.map(([r,s,y])=>`<button type="button" data-slicer="${r}">${C(y,18)}${s}</button>`).join("")}
    </div>
    ${i?`<label class="slicerProject">Archivo para el laminador
      <select data-version>
        <option value="original">3MF original · todas las placas y colores</option>
        <option value="edited">Copia editada · vista actual</option>
      </select></label>`:""}
    <p data-slicer-hint></p>
    <button class="linebtn launchSlicer" type="button" data-launch>${C("ArrowUpRight",18)}<span></span></button>
    ${c?`<div data-connect hidden>
        <b>Conecta tu computadora</b>
        <p>Con Node.js 22 o superior, descomprime el conector y abre <strong>Conectar IMPRETAM.cmd</strong> en Windows. En Mac o Linux ejecuta <code>node laminadores.mjs</code>. Deja la ventana abierta.</p>
        <button type="button" data-connector class="textbutton">${C("Download",16)} Descargar conector ZIP</button>
        <label>Código de sesión<input type="text" inputmode="numeric" maxlength="8" autocomplete="off" data-code placeholder="8 dígitos"></label>
        <p>El archivo se abre en tu equipo. También puedes descargarlo sin conectar.</p>
      </div>`:""}
    <p data-slicer-status role="status"></p>`;const b=o("[data-launch]",e),l=o("[data-slicer-status]",e),p=o("[data-connect]",e),g=o("[data-code]",e),v=o("[data-version]",e),M=q("[data-slicer]",e);let a,d;const j=()=>v?.value==="original"?i:t(a);function A(r){const s=x.find(m=>m[0]===r)||x[0];a=s[0],d=s[1];for(const m of M)m.setAttribute("aria-pressed",m.dataset.slicer===a);const y=a!=="other"&&(N||c)&&!/Android|iPhone|iPad|iPod/i.test(navigator.userAgent),f=v?.value==="original";o("[data-slicer-hint]",e).textContent=f?"Se abre el proyecto completo con su pintura y ajustes originales, sin los cambios del visor.":T?"":a==="other"?"3MF estándar. El color depende del programa que uses.":(i?"Solo se incluyen las piezas y colores de la vista actual. ":"")+"Abre el 3MF como proyecto y revisa la asignación de filamentos en "+d+".",l.textContent="",b.hidden=!y,p&&(p.hidden=!0),o("span",b).textContent=(c&&!E?"Conectar con ":"Abrir en ")+d,h?.(a,f)}A(R("slicer","bambu")),v&&(v.onchange=()=>A(a));for(const r of M)r.onclick=()=>{A(r.dataset.slicer),B("slicer",a)};return p&&(o("[data-connector]",e).onclick=()=>z().catch(()=>{l.textContent="No se pudo preparar el conector. Recarga e inténtalo de nuevo."})),b.onclick=async()=>{if(c&&!E&&p.hidden){p.hidden=!1,o("span",b).textContent="Abrir en "+d,g.focus();return}const r=c?E||g.value.trim():"local";if(c&&!/^\d{8}$/.test(r)){l.textContent="Escribe los 8 dígitos que aparecen en la ventana del conector.",g.focus();return}const s=new AbortController,y=setTimeout(()=>s.abort(),6e4),f=e.closest("dialog"),m=()=>s.abort();f.addEventListener("close",m,{once:!0});const w=[b,...M,v,g].filter(Boolean);w.forEach(u=>u.disabled=!0),l.textContent="Buscando "+d+" en tu equipo…";try{const{installed:u}=await L("",r,void 0,s.signal);if(c&&(E=r,p.hidden=!0,g.value="",o("span",b).textContent="Abrir en "+d),!u?.includes(a)){const $=S.filter(([P])=>u?.includes(P)).map(([,P])=>P);l.textContent="No encontramos "+d+" en su carpeta habitual. "+($.length?"Disponible en tu equipo · "+$.join(", ")+".":"Descarga el archivo y ábrelo desde tu laminador.");return}if(!e.isConnected||!f.open)return;l.textContent="Preparando archivo…";const F=j();if((await L("/"+a+"."+n,r,F,s.signal)).started!==a)throw Error("Comprueba que el laminador se haya abierto.");l.textContent="Se inició "+d+". Guarda una copia allí si quieres conservar tus cambios."}catch(u){c&&(E="",p.hidden=!1),l.textContent=u.message}finally{clearTimeout(y),f.removeEventListener("close",m),w.forEach(u=>u.disabled=!1)}},{file:j,active:()=>a}}function V(e){const t=/\.3mf$/i.test(e.name),i=D("Abrir en laminador",`<div class="exportPanel">
    <div class="exportInfo"><p>${k(e.name)}</p></div>
    <p>${t?"Se conserva el 3MF completo con su pintura, piezas y placas originales. Elige «Abrir como proyecto» en el laminador.":"El STL contiene la geometría de la pieza sin colores de filamento."}</p>
    <div data-laminador></div>
    <button type="button" data-save-file class="btn">${C("Download",18)} Descargar ${t?"3MF original":"STL"}</button>
  </div>`);G(o("[data-laminador]",i),{getFile:()=>e,format:t?"3mf":"stl",onlyFile:!0}),o("[data-save-file]",i).onclick=()=>_(e,e.name)}export{G as m,V as o};
