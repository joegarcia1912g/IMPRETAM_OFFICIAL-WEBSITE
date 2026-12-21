const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./workshop-BPqMUgBP.js","./three-BxvvEKTV.js","./model-vendor-Brn0qoGK.js","./typefaces-DN9zvfMU.js","./vendor-BNdamfUl.js","./workshop-BewXiLDw.css","./stl-check-BWfa9qwe.js","./stl-check-CtszdUYH.css"])))=>i.map(i=>d[i]);
import{c as K,C as J,A as Ir,F as Or,T as Le,a as vr,L as Ar,P as Rr,b as wr,d as Sr,S as Nr,e as ke,f as Lr,g as Cr,h as Fr,i as Hr,j as ce,k as xe,M as $r,B as Mr,l as Dr,m as Pr,n as kr,o as xr,p as Ur,E as Wr,q as Br,r as jr,s as Q,G as Gr,t as qr,u as Yr,v as Ue,w as We,Z as Vr,x as _r,H as zr,y as Xr,I as Kr,z as Jr,D as Qr,J as Zr,K as et,N as rt,O as tt,Q as ot,R as nt,U as at,X as it,V as st,W as lt,Y as ct,_ as dt,$ as ut,a0 as pt,a1 as ht,a2 as Be,a3 as mt,a4 as ft,a5 as je,a6 as gt,a7 as bt,a8 as yt,a9 as Tt,aa as Et,ab as It,ac as Ot,ad as vt,ae as At,af as Ge,ag as Rt,ah as qe,ai as wt,aj as St,ak as Nt,al as Ye,am as Lt,an as Ve,ao as Ct,ap as x,aq as Z,ar as Ft,as as Ht,at as $t,au as Mt,av as Dt,aw as Pt,ax as kt,ay as Ce,az as xt,aA as Ut,aB as Wt,aC as pe,aD as Bt,aE as jt,aF as Gt}from"./vendor-BNdamfUl.js";(function(){const r=document.createElement("link").relList;if(r&&r.supports&&r.supports("modulepreload"))return;for(const n of document.querySelectorAll('link[rel="modulepreload"]'))o(n);new MutationObserver(n=>{for(const a of n)if(a.type==="childList")for(const i of a.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&o(i)}).observe(document,{childList:!0,subtree:!0});function t(n){const a={};return n.integrity&&(a.integrity=n.integrity),n.referrerPolicy&&(a.referrerPolicy=n.referrerPolicy),n.crossOrigin==="use-credentials"?a.credentials="include":n.crossOrigin==="anonymous"?a.credentials="omit":a.credentials="same-origin",a}function o(n){if(n.ep)return;n.ep=!0;const a=t(n);fetch(n.href,a)}})();const qt="modulepreload",Yt=function(e,r){return new URL(e,r).href},Fe={},_e=function(r,t,o){let n=Promise.resolve();if(t&&t.length>0){let i=function(d){return Promise.all(d.map(p=>Promise.resolve(p).then(h=>({status:"fulfilled",value:h}),h=>({status:"rejected",reason:h}))))};const s=document.getElementsByTagName("link"),c=document.querySelector("meta[property=csp-nonce]"),l=c?.nonce||c?.getAttribute("nonce");n=i(t.map(d=>{if(d=Yt(d,o),d in Fe)return;Fe[d]=!0;const p=d.endsWith(".css"),h=p?'[rel="stylesheet"]':"";if(!!o)for(let g=s.length-1;g>=0;g--){const N=s[g];if(N.href===d&&(!p||N.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${d}"]${h}`))return;const y=document.createElement("link");if(y.rel=p?"stylesheet":qt,p||(y.as="script"),y.crossOrigin="",y.href=d,l&&y.setAttribute("nonce",l),document.head.appendChild(y),p)return new Promise((g,N)=>{y.addEventListener("load",g),y.addEventListener("error",()=>N(new Error(`Unable to preload CSS for ${d}`)))})}))}function a(i){const s=new Event("vite:preloadError",{cancelable:!0});if(s.payload=i,window.dispatchEvent(s),!s.defaultPrevented)throw i}return n.then(i=>{for(const s of i||[])s.status==="rejected"&&a(s.reason);return r().catch(a)})},ne={tienda:"Tienda",archivos:"Mis archivos 3D",carrito:"Carrito",checkout:"Finalizar pedido",pedidos:"Mis pedidos",pedido:"Detalle del pedido",taller:"Panel del taller"},Vt={ArrowLeft:Z,ArrowRight:x,ArrowUpRight:Ct,Box:Ve,Boxes:Lt,Calculator:Ye,Camera:Nt,ChevronDown:St,ChevronLeft:wt,ChevronRight:qe,CircleHelp:Rt,Download:Ge,FolderOpen:At,Gift:vt,GraduationCap:Ot,Heart:It,House:Et,Image:Tt,KeyRound:yt,Layers:bt,Menu:gt,MessageCircle:je,Moon:ft,Plus:mt,RotateCcw:Be,Save:ht,Search:pt,Send:ut,SlidersHorizontal:dt,Sparkles:ct,Sun:lt,Trash2:Le,Upload:st,X:it,Flame:at,Lightbulb:nt,Gamepad2:ot,LayoutGrid:tt,BookOpen:rt,BriefcaseBusiness:et,Maximize:Zr,Minimize:Qr,Scan:Jr,ImagePlus:Kr,Scale:Xr,Hand:zr,ZoomIn:_r,ZoomOut:Vr,ChartNoAxesCombined:We,Gauge:Ue,Play:Yr,Pause:qr,Grid3x3:Gr,Check:Q,Move:jr,Minus:Br,Eye:Wr,Map:Ur,Settings2:xr,TriangleAlert:kr,FileBox:Pr,FileUp:Dr,BadgeCheck:Mr,MousePointer2:$r,ShoppingCart:xe,Store:ce,Truck:Hr,Package:Fr,Printer:Cr,CloudUpload:Lr,ClipboardList:ke,ShieldCheck:Nr,CreditCard:Sr,LoaderCircle:wr,Pencil:Rr,Lock:Ar,ChevronsRight:vr,Trash:Le,FileDown:Or,Archive:Ir,CircleCheck:J},f=(e,r=19)=>{let t=K(Vt[e]||Ve);return t.setAttribute("width",r),t.setAttribute("height",r),t.setAttribute("aria-hidden","true"),t.setAttribute("stroke-width",1.9),t.outerHTML},u=(e,r=document)=>r.querySelector(e),F=(e,r=document)=>[...r.querySelectorAll(e)];function U(e){return String(e??"").replace(/[&<>"']/g,r=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[r])}const W=e=>e.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");function he(e,r){const t=W(e);return r.every(o=>o==="pla"?/\bpla\b/.test(t):t.includes(o))}function me(e,r){try{return localStorage.setItem("forma."+e,JSON.stringify(r)),!0}catch{return!1}}function fe(e,r){try{return JSON.parse(localStorage.getItem("forma."+e))??r}catch{return r}}let He;function ge(e){const r=u("#toast");r.textContent=e,r.classList.add("on"),clearTimeout(He),He=setTimeout(()=>r.classList.remove("on"),2900)}function V(e,r){let t=u("#dialog");return t.innerHTML='<div class="modal-head"><h2>'+U(e)+'</h2><button type="button" class="icon" aria-label="Cerrar" id="close">'+f("X")+"</button></div>"+r,u("#close").onclick=()=>t.close(),t.onclick=o=>{if(o.target===t){let n=t.getBoundingClientRect();(o.clientX<n.left||o.clientX>n.right||o.clientY<n.top||o.clientY>n.bottom)&&t.close()}},t.showModal(),t}function Fn(e,r){let t=URL.createObjectURL(e),o=document.createElement("a");o.href=t,o.download=r,document.body.append(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(t),6e4)}const z=()=>fe("fav",[]),_t=(e,r,t,o="icon")=>`<button class="${o}" id="${t}" aria-label="${r}" title="${r}">${f(e)}</button>`;function zt(e){return`<button class="icon fav ${z().includes(e)?"liked":""}" data-fav="${e}" title="Favoritos" aria-label="Favoritos" aria-pressed="${z().includes(e)}">${f("Heart",18)}</button>`}function ee(e){location.hash===e?window.dispatchEvent(new Event("hashchange")):location.hash=e}const ze=async e=>{if(!e||!/^image\/(png|jpeg|webp|bmp|gif)$/i.test(e.type))throw Error("Elige una imagen JPG, PNG o WebP.");if(e.size>24e6)throw Error("Usa una imagen de menos de 24 MB.");const r=await createImageBitmap(e).catch(()=>{throw Error("No pudimos leer la foto. Prueba otra imagen.")}),t=document.createElement("canvas"),o=Math.max(r.width,r.height),n=Math.min(1,900/o);t.width=Math.max(1,Math.round(r.width*n)),t.height=Math.max(1,Math.round(r.height*n));const a=t.getContext("2d");return a.fillStyle="#fff",a.fillRect(0,0,t.width,t.height),a.drawImage(r,0,0,t.width,t.height),r.close(),t.toDataURL("image/jpeg",.9)},Xt=""+new URL("arcoiris-bi-qdEOQ.webp",import.meta.url).href,Kt=""+new URL("brocas-ypABDPHm.webp",import.meta.url).href,Jt=""+new URL("cables-CVy9_jIb.webp",import.meta.url).href,Qt=""+new URL("casita-D357zYKt.webp",import.meta.url).href,Zt=""+new URL("clicker-CijKbBuK.webp",import.meta.url).href,eo=""+new URL("estrella-92qkfLNb.webp",import.meta.url).href,ro=""+new URL("flecha-DfdH0zSs.webp",import.meta.url).href,to=""+new URL("horario-SiaD98ei.webp",import.meta.url).href,oo=""+new URL("hotel-BcAVAsnp.webp",import.meta.url).href,no=""+new URL("joyero-DAfdCema.webp",import.meta.url).href,ao=""+new URL("medalla-5Tok5ULH.webp",import.meta.url).href,io=""+new URL("orbita-DZ-daYib.webp",import.meta.url).href,so=""+new URL("revisar-stl-CQSAX7GZ.webp",import.meta.url).href,lo=""+new URL("riel-HOVKffm1.webp",import.meta.url).href,co=""+new URL("teclado-Ch5MeqDK.webp",import.meta.url).href,re=[["todo","Todas","LayoutGrid","#6638e9"],["llaveros","Llaveros","KeyRound","#e34284"],["fidgets","Fidgets","RotateCcw","#f26837"],["clickers","Clickers","MousePointer2","#187c91"],["nombres","Nombres y regalos","Gift","#9651ef"],["hogar","Decoración","House","#00a584"],["foto","Foto a 3D","Image","#357ef7"],["organiza","Organización","Boxes","#ee8027"],["negocio","Negocios y letreros","BriefcaseBusiness","#137aa9"],["juego","Juegos","Gamepad2","#de4996"],["edita","Editar 3D","Box","#276ae0"],["calculo","Calculadoras","Calculator","#8754e4"]],uo=[["placa","Llavero de placa","llaveros","Elige tu estado y escribe tu matrícula.",1,"auto mexico coche carro cdmx placas nfc tag"],["florero","Florero en espiral","hogar","Ajusta las estrías, la altura y el giro.",2,"vase jarron macetas flores"],["costos","Costo de impresión","calculo negocio","Cotiza piezas en pesos mexicanos.",3,"precios calcular costos ventas dinero mxn vender"],["mascota","Placa para mascotas","llaveros nombres","Agrega un nombre y un teléfono.",5,"perro gato hueso collar placa nfc tag redonda huella ovalada telefono"],["maceta","Maceta geométrica","hogar","Crea facetas y añade drenaje.",4,"planta jardin suculenta"],["nombre","Llavero con nombre","llaveros nombres","Elige las letras, el borde y los colores.",0,"keychain nombres personalizado regalo nfc tag"],["letrero","Nombre de escritorio","nombres negocio","Crea letras con soporte para tu mesa.",6,"cartel negocio rotulo señal letrero nombre fiesta"],["litofania","Foto a litofanía","foto hogar nombres","Convierte tu foto en un relieve a contraluz.",10,"imagen fotos foto lampara relieve litofania"],["qr","Código QR en 3D","negocio","Convierte un enlace o texto en una placa.",7,"wifi menus qr links redes"],["bloques","Arte con bloques","juego nombres","Dibuja un personaje píxel por píxel.",19,"juego pixel arte ajolote"],["lampara","Pantalla para lámpara","hogar","Modela una pantalla acanalada para luz LED.",8,"lamparas luz iluminacion"],["separador","Separador de libros","nombres","Diseña un marcapáginas personalizado.",11,"lectura marcador regalo escuela"],["organizador","Caja organizadora","organiza hogar","Define las filas y columnas de tu bandeja.",9,"organizador oficina cajon caja bandeja"],["cortador","Cortador de figuras","hogar juego","Elige la silueta y ajusta sus medidas.",12,"moldes galletas plastilina estrella corazon flor"],["vaso","Portavasos grabado","nombres hogar","Graba un nombre sobre un disco.",13,"coaster taza vasos cocina"],["lapicero","Portalápices","organiza","Personaliza un vaso de escritorio.",14,"lapicero oficina portalapices escritorio"],["ganancia","Ganancia por venta","calculo negocio","Considera comisiones, envíos y empaque.",15,"ganancias ventas precio calcular margen utilidad"],["velocidad","Velocidad de impresión","calculo","Calcula la velocidad según el flujo.",16,"flujo filamento velocidad boquilla"],["stl","Visor y editor 3D","edita","Mide, gira y escala archivos STL, 3MF u OBJ.",17,"archivo modelo stl 3mf obj escala importar visor subir girar modificar"],["filamento","Metros de filamento","calculo","Convierte gramos de material en metros.",18,"gramos peso densidad pla abs material bobina metros"],["flexi","Creador de flexis","juego fidgets edita","Convierte un STL, 3MF u OBJ en una figura articulada.",20,"flexi maker stl obj 3mf cargar importar subir archivo bisagras articulated juguete articulado flexitoys articulaciones uniones ajolote dragon tiburon buddy vaso resorte giro twist spring"]],po=[["casita","Llavero de casa","llaveros nombres","Añade un nombre o número a la fachada.","llaves home house keychain casa"],["orbita","Aros giratorios","fidgets juego","Elige los aros, las ondas y la holgura de giro.","fidget spinner orbita anillos antiestrés"],["clicker","Llavero clicker","clickers llaveros","Diseña la base y la tecla para un interruptor MX.","switch keyboard keycap llavero"],["arcoiris","Arcos decorativos","hogar nombres","Combina colores en arcos que encajan entre sí.","rainbow home decor arcoíris adorno"],["medalla","Medalla personalizada","nombres","Pon el premio en relieve y añade una cinta.","nombre regalo premio medal gift name trofeo"],["flecha","Señal de dirección","negocio","Escribe el destino y elige hacia dónde apunta.","negocios letreros cartel arrow signs dirección"],["cables","Peine para cables","organiza","Ajusta las ranuras al diámetro de tus cables.","desk organizing cable holder escritorio"],["hotel","Llavero de hotel","llaveros nombres","Añade el nombre del hotel y la habitación.","retro keychain motel llaves"],["riel","Deslizador de bolsillo","fidgets juego","Configura el riel y su botón móvil.","fidget slider antiestrés corredera"],["teclado","Mini teclado clicker","clickers juego","Crea una fila de teclas para interruptores MX.","keyboard switch keycap teclado mecánico"],["joyero","Joyero floral","hogar organiza","Ajusta los pétalos y el cono para anillos.","decoración home decor bandeja jewelry rings"],["estrella","Estrella con nombre","nombres hogar","Crea un adorno para colgar con un nombre.","regalos gifts names navidad star"],["brocas","Soporte para brocas","organiza","Distribuye los huecos por filas y columnas.","organizador taller herramientas bits organizing"],["horario","Horario de atención","negocio","Escribe los días y las horas de tu negocio.","letrero cartel local business signs abierto"],["revisar-stl","Revisor de STL","edita","Comprueba la malla y el espacio de impresión.","stl verificar malla errores soportes imprimible check mesh"]],ho=Object.assign({"../assets/tools/arcoiris.webp":Xt,"../assets/tools/brocas.webp":Kt,"../assets/tools/cables.webp":Jt,"../assets/tools/casita.webp":Qt,"../assets/tools/clicker.webp":Zt,"../assets/tools/estrella.webp":eo,"../assets/tools/flecha.webp":ro,"../assets/tools/horario.webp":to,"../assets/tools/hotel.webp":oo,"../assets/tools/joyero.webp":no,"../assets/tools/medalla.webp":ao,"../assets/tools/orbita.webp":io,"../assets/tools/revisar-stl.webp":so,"../assets/tools/riel.webp":lo,"../assets/tools/teclado.webp":co}),mo=po.map(([e,r,t,o,n])=>[e,r,t,o,e,n]),$e=["nombre","orbita","clicker","arcoiris","hotel","medalla","flexi","joyero","flecha","cables"],Me=[...mo,...uo],fo=[...$e.map(e=>Me.find(([r])=>r===e)),...Me.filter(([e])=>!$e.includes(e))],B=fo.map(([e,r,t,o,n,a])=>({id:e,title:r,groups:t.split(" "),desc:o,img:n,search:a,path:["revisar-stl","costos","ganancia","velocidad","filamento"].includes(e)?"#"+e:"#crear/"+e})),go=e=>B.find(r=>r.id===e);function Xe(e){if(typeof e=="string")return`<img class="pic toolRender" alt="" loading="lazy" decoding="async" width="540" height="360" src="${ho["../assets/tools/"+e+".webp"]}">`;if(e===20)return'<div class="pic flex-art"></div>';if(e===19)return`<div class="pic pixel"><svg viewBox="0 0 16 13" fill="none" shape-rendering="crispEdges">${["0000000000000000","0010000000000100","0011000000001100","1001222222221001","1112232222222111","0012222222222100","1112242222422111","1012522442252101","0001222222221000","0000111111110000","0000212222120000","0001100000011000"].map((t,o)=>[...t].map((n,a)=>n!=="0"?`<rect x="${a}" y="${o}" width="1" height="1" fill="${["","#f2347a","#ff99c0","#ffcce3","#372247","#ff5682"][n]}"/>`:"").join("")).join("")}</svg></div>`;if(!e)return'<div class="pic sofia"></div>';const r=(e-1)%9;return`<div class="pic sprite ${e>9?"two":"one"}" style="--x:${r%3*50}%;--y:${Math.floor(r/3)*50}%"></div>`}function bo(e){return`<article class="tool"><a href="${e.path}"><div class="thumb">${Xe(e.img)}</div><div class="tooltxt"><h3>${e.title}</h3><p>${e.desc}</p></div></a>${zt(e.id)}</article>`}const Ke=e=>'<div class="gallery">'+e.map(bo).join("")+"</div>",yo=e=>re.map(([r,t,o,n])=>`<button data-cat="${r}" aria-pressed="${r===e}" style="--c:${n}">${f(o,16)}${t}</button>`).join(""),To={"revisar-stl":"Scan",orbita:"RotateCcw",riel:"Move",clicker:"MousePointer2",teclado:"Grid3x3",casita:"House",hotel:"KeyRound",estrella:"Sparkles",medalla:"BadgeCheck",flecha:"ArrowRight",horario:"Store",joyero:Ce,arcoiris:"House",cables:"Layers",brocas:"Boxes",placa:xt,florero:Ce,costos:"Calculator",mascota:kt,maceta:"House",nombre:"KeyRound",letrero:Pt,litofania:"Image",qr:Dt,bloques:"Grid3x3",lampara:Mt,separador:"BookOpen",organizador:"Boxes",cortador:$t,vaso:Ht,lapicero:Ft,ganancia:"ChartNoAxesCombined",velocidad:"Gauge",stl:"FileBox",filamento:"Scale",flexi:"Move"};function Je(e){return typeof e=="string"?f(e,18):K(e,{width:18,height:18,"aria-hidden":"true","stroke-width":1.9}).outerHTML}function Eo(){const r=["llaveros","nombres","fidgets","clickers","juego","hogar","foto","organiza","negocio","edita","calculo"].map(t=>{const[,o,n]=re.find(([i])=>i===t),a=B.filter(i=>i.groups.includes(t));return{key:t,title:t==="edita"?"Editar tu STL":o,symbol:n,tools:a}});return r.push({key:"venta",title:"Impresión y pedidos",symbol:ce,tools:[{path:"#tienda",title:"Tienda",icon:ce},{path:"#carrito",title:"Carrito",icon:xe},{path:"#pedidos",title:"Mis pedidos",icon:ke}]}),r}function Io(e){const r=e.icon||To[e.id]||"Box";return`<a href="${U(e.path)}">${Je(r)}<span>${U(e.title)}</span></a>`}function Oo(){const e=Eo(),r=e.map(({key:t,title:o,symbol:n,tools:a},i)=>`
    <button type="button" class="im-category" style="grid-row:${i+1}" id="im-category-${t}"
      aria-expanded="false" aria-controls="im-tools-${t}">
      ${Je(n)}<span>${U(o)}</span><small aria-hidden="true">${a.length}</small>${f("ChevronRight",15)}
    </button>
    <div class="im-tools" id="im-tools-${t}" role="group" aria-labelledby="im-category-${t}" hidden>
      ${a.map(Io).join("")}
    </div>`).join("");return`<div class="im-directory" style="--im-rows:${e.length}">${r}</div>
    <div class="im-directory-foot">
      <a href="#apps">${f("LayoutGrid",17)}Ver todas las herramientas</a>
      <a href="#revisar-stl">${f("Scan",17)}Revisar STL</a>
    </div>`}function vo(){const e=u("#menuApps"),r=u('[data-menu="menuApps"]'),t=F(".im-category",e),o=F(".im-tools",e),n=()=>matchMedia("(max-width: 650px)").matches;let a=-1,i;r.setAttribute("aria-controls","menuApps");function s(l){clearTimeout(i),a!==l&&(a>=0&&(t[a].setAttribute("aria-expanded","false"),o[a].hidden=!0),a=l,!(a<0)&&(t[l].setAttribute("aria-expanded","true"),o[l].hidden=!1))}function c(l){if(n()){if(s(l===a?-1:l),a>=0){const d=e.closest("nav"),p=d.getBoundingClientRect(),h=t[l].getBoundingClientRect().top-p.top,m=o[l].getBoundingClientRect().bottom-p.bottom;d.scrollTop+=Math.min(h,Math.max(0,m))}}else s(l)}n()||s(0),r.addEventListener("click",()=>{a<0&&!n()&&s(0)}),r.addEventListener("keydown",l=>{["ArrowUp","ArrowDown"].includes(l.key)&&(l.preventDefault(),e.hidden&&r.click(),t[l.key==="ArrowUp"?t.length-1:0].focus())}),t.forEach((l,d)=>{l.onclick=()=>c(d),l.onpointerenter=p=>{p.pointerType!=="mouse"||n()||(clearTimeout(i),i=setTimeout(()=>s(d),90))},l.onpointerleave=()=>clearTimeout(i),l.onfocus=()=>{n()||s(d)},l.onkeydown=p=>{const h={ArrowDown:(d+1)%t.length,ArrowUp:(d+t.length-1)%t.length,Home:0,End:t.length-1}[p.key];Number.isInteger(h)?(p.preventDefault(),t[h].focus()):p.key==="ArrowRight"?(p.preventDefault(),s(d),u("a",o[d]).focus()):p.key==="ArrowLeft"&&(p.preventDefault(),n()&&a===d?s(-1):r.focus())},o[d].onkeydown=p=>{p.key==="ArrowLeft"&&(p.preventDefault(),t[d].focus())}}),e.onkeydown=l=>{l.key==="Escape"&&(l.stopPropagation(),r.click(),r.focus())},e.parentElement.addEventListener("focusout",l=>{l.relatedTarget&&!e.parentElement.contains(l.relatedTarget)&&!e.hidden&&r.click()})}const Ao=`IMPRETAM · México\r
Licencias y créditos de terceros\r
\r
Plus Jakarta Sans · Fontsource   5.3.1\r
──────────────────────────────────────────────────────────\r
\r
Copyright 2020 The Plus Jakarta Sans Project Authors (https://github.com/tokotype/PlusJakartaSans) PlusJakartaSans-Italic[wght].ttf: Copyright 2020 The Plus Jakarta Sans Project Authors (https://github.com/tokotype/PlusJakartaSans)\r
\r
This Font Software is licensed under the SIL Open Font License, Version 1.1.\r
This license is copied below, and is also available with a FAQ at:\r
http://scripts.sil.org/OFL\r
\r
\r
-----------------------------------------------------------\r
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\r
-----------------------------------------------------------\r
\r
PREAMBLE\r
The goals of the Open Font License (OFL) are to stimulate worldwide\r
development of collaborative font projects, to support the font creation\r
efforts of academic and linguistic communities, and to provide a free and\r
open framework in which fonts may be shared and improved in partnership\r
with others.\r
\r
The OFL allows the licensed fonts to be used, studied, modified and\r
redistributed freely as long as they are not sold by themselves. The\r
fonts, including any derivative works, can be bundled, embedded,\r
redistributed and/or sold with any software provided that any reserved\r
names are not used by derivative works. The fonts and derivatives,\r
however, cannot be released under any other type of license. The\r
requirement for fonts to remain under this license does not apply\r
to any document created using the fonts or their derivatives.\r
\r
DEFINITIONS\r
"Font Software" refers to the set of files released by the Copyright\r
Holder(s) under this license and clearly marked as such. This may\r
include source files, build scripts and documentation.\r
\r
"Reserved Font Name" refers to any names specified as such after the\r
copyright statement(s).\r
\r
"Original Version" refers to the collection of Font Software components as\r
distributed by the Copyright Holder(s).\r
\r
"Modified Version" refers to any derivative made by adding to, deleting,\r
or substituting -- in part or in whole -- any of the components of the\r
Original Version, by changing formats or by porting the Font Software to a\r
new environment.\r
\r
"Author" refers to any designer, engineer, programmer, technical\r
writer or other person who contributed to the Font Software.\r
\r
PERMISSION & CONDITIONS\r
Permission is hereby granted, free of charge, to any person obtaining\r
a copy of the Font Software, to use, study, copy, merge, embed, modify,\r
redistribute, and sell modified and unmodified copies of the Font\r
Software, subject to the following conditions:\r
\r
1) Neither the Font Software nor any of its individual components,\r
in Original or Modified Versions, may be sold by itself.\r
\r
2) Original or Modified Versions of the Font Software may be bundled,\r
redistributed and/or sold with any software, provided that each copy\r
contains the above copyright notice and this license. These can be\r
included either as stand-alone text files, human-readable headers or\r
in the appropriate machine-readable metadata fields within text or\r
binary files as long as those fields can be easily viewed by the user.\r
\r
3) No Modified Version of the Font Software may use the Reserved Font\r
Name(s) unless explicit written permission is granted by the corresponding\r
Copyright Holder. This restriction only applies to the primary font name as\r
presented to the users.\r
\r
4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\r
Software shall not be used to promote, endorse or advertise any\r
Modified Version, except to acknowledge the contribution(s) of the\r
Copyright Holder(s) and the Author(s) or with their explicit written\r
permission.\r
\r
5) The Font Software, modified or unmodified, in part or in whole,\r
must be distributed entirely under this license, and must not be\r
distributed under any other license. The requirement for fonts to\r
remain under this license does not apply to any document created\r
using the Font Software.\r
\r
TERMINATION\r
This license becomes null and void if any of the above conditions are\r
not met.\r
\r
DISCLAIMER\r
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\r
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\r
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\r
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\r
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\r
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\r
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\r
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\r
OTHER DEALINGS IN THE FONT SOFTWARE.\r
\r
\r
Outfit · Fontsource   5.3.1\r
──────────────────────────────────────────────────────────\r
\r
Copyright 2021 The Outfit Project Authors (https://github.com/Outfitio/Outfit-Fonts)\r
\r
This Font Software is licensed under the SIL Open Font License, Version 1.1.\r
This license is copied below, and is also available with a FAQ at:\r
http://scripts.sil.org/OFL\r
\r
\r
-----------------------------------------------------------\r
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\r
-----------------------------------------------------------\r
\r
PREAMBLE\r
The goals of the Open Font License (OFL) are to stimulate worldwide\r
development of collaborative font projects, to support the font creation\r
efforts of academic and linguistic communities, and to provide a free and\r
open framework in which fonts may be shared and improved in partnership\r
with others.\r
\r
The OFL allows the licensed fonts to be used, studied, modified and\r
redistributed freely as long as they are not sold by themselves. The\r
fonts, including any derivative works, can be bundled, embedded,\r
redistributed and/or sold with any software provided that any reserved\r
names are not used by derivative works. The fonts and derivatives,\r
however, cannot be released under any other type of license. The\r
requirement for fonts to remain under this license does not apply\r
to any document created using the fonts or their derivatives.\r
\r
DEFINITIONS\r
"Font Software" refers to the set of files released by the Copyright\r
Holder(s) under this license and clearly marked as such. This may\r
include source files, build scripts and documentation.\r
\r
"Reserved Font Name" refers to any names specified as such after the\r
copyright statement(s).\r
\r
"Original Version" refers to the collection of Font Software components as\r
distributed by the Copyright Holder(s).\r
\r
"Modified Version" refers to any derivative made by adding to, deleting,\r
or substituting -- in part or in whole -- any of the components of the\r
Original Version, by changing formats or by porting the Font Software to a\r
new environment.\r
\r
"Author" refers to any designer, engineer, programmer, technical\r
writer or other person who contributed to the Font Software.\r
\r
PERMISSION & CONDITIONS\r
Permission is hereby granted, free of charge, to any person obtaining\r
a copy of the Font Software, to use, study, copy, merge, embed, modify,\r
redistribute, and sell modified and unmodified copies of the Font\r
Software, subject to the following conditions:\r
\r
1) Neither the Font Software nor any of its individual components,\r
in Original or Modified Versions, may be sold by itself.\r
\r
2) Original or Modified Versions of the Font Software may be bundled,\r
redistributed and/or sold with any software, provided that each copy\r
contains the above copyright notice and this license. These can be\r
included either as stand-alone text files, human-readable headers or\r
in the appropriate machine-readable metadata fields within text or\r
binary files as long as those fields can be easily viewed by the user.\r
\r
3) No Modified Version of the Font Software may use the Reserved Font\r
Name(s) unless explicit written permission is granted by the corresponding\r
Copyright Holder. This restriction only applies to the primary font name as\r
presented to the users.\r
\r
4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\r
Software shall not be used to promote, endorse or advertise any\r
Modified Version, except to acknowledge the contribution(s) of the\r
Copyright Holder(s) and the Author(s) or with their explicit written\r
permission.\r
\r
5) The Font Software, modified or unmodified, in part or in whole,\r
must be distributed entirely under this license, and must not be\r
distributed under any other license. The requirement for fonts to\r
remain under this license does not apply to any document created\r
using the Font Software.\r
\r
TERMINATION\r
This license becomes null and void if any of the above conditions are\r
not met.\r
\r
DISCLAIMER\r
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\r
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\r
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\r
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\r
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\r
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\r
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\r
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\r
OTHER DEALINGS IN THE FONT SOFTWARE.\r
\r
\r
Lilita One\r
──────────────────────────────────────────────────────────\r
\r
Copyright (c) 2011 Juan Montoreano (juan@remolacha.biz), \r
with Reserved Font Name Lilita\r
\r
This Font Software is licensed under the SIL Open Font License, Version 1.1.\r
This license is copied below, and is also available with a FAQ at:\r
http://scripts.sil.org/OFL\r
\r
\r
-----------------------------------------------------------\r
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\r
-----------------------------------------------------------\r
\r
PREAMBLE\r
The goals of the Open Font License (OFL) are to stimulate worldwide\r
development of collaborative font projects, to support the font creation\r
efforts of academic and linguistic communities, and to provide a free and\r
open framework in which fonts may be shared and improved in partnership\r
with others.\r
\r
The OFL allows the licensed fonts to be used, studied, modified and\r
redistributed freely as long as they are not sold by themselves. The\r
fonts, including any derivative works, can be bundled, embedded, \r
redistributed and/or sold with any software provided that any reserved\r
names are not used by derivative works. The fonts and derivatives,\r
however, cannot be released under any other type of license. The\r
requirement for fonts to remain under this license does not apply\r
to any document created using the fonts or their derivatives.\r
\r
DEFINITIONS\r
"Font Software" refers to the set of files released by the Copyright\r
Holder(s) under this license and clearly marked as such. This may\r
include source files, build scripts and documentation.\r
\r
"Reserved Font Name" refers to any names specified as such after the\r
copyright statement(s).\r
\r
"Original Version" refers to the collection of Font Software components as\r
distributed by the Copyright Holder(s).\r
\r
"Modified Version" refers to any derivative made by adding to, deleting,\r
or substituting -- in part or in whole -- any of the components of the\r
Original Version, by changing formats or by porting the Font Software to a\r
new environment.\r
\r
"Author" refers to any designer, engineer, programmer, technical\r
writer or other person who contributed to the Font Software.\r
\r
PERMISSION & CONDITIONS\r
Permission is hereby granted, free of charge, to any person obtaining\r
a copy of the Font Software, to use, study, copy, merge, embed, modify,\r
redistribute, and sell modified and unmodified copies of the Font\r
Software, subject to the following conditions:\r
\r
1) Neither the Font Software nor any of its individual components,\r
in Original or Modified Versions, may be sold by itself.\r
\r
2) Original or Modified Versions of the Font Software may be bundled,\r
redistributed and/or sold with any software, provided that each copy\r
contains the above copyright notice and this license. These can be\r
included either as stand-alone text files, human-readable headers or\r
in the appropriate machine-readable metadata fields within text or\r
binary files as long as those fields can be easily viewed by the user.\r
\r
3) No Modified Version of the Font Software may use the Reserved Font\r
Name(s) unless explicit written permission is granted by the corresponding\r
Copyright Holder. This restriction only applies to the primary font name as\r
presented to the users.\r
\r
4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\r
Software shall not be used to promote, endorse or advertise any\r
Modified Version, except to acknowledge the contribution(s) of the\r
Copyright Holder(s) and the Author(s) or with their explicit written\r
permission.\r
\r
5) The Font Software, modified or unmodified, in part or in whole,\r
must be distributed entirely under this license, and must not be\r
distributed under any other license. The requirement for fonts to\r
remain under this license does not apply to any document created\r
using the Font Software.\r
\r
TERMINATION\r
This license becomes null and void if any of the above conditions are\r
not met.\r
\r
DISCLAIMER\r
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\r
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\r
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\r
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\r
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\r
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\r
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\r
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\r
OTHER DEALINGS IN THE FONT SOFTWARE.\r
\r
\r
Barlow Condensed Bold\r
──────────────────────────────────────────────────────────\r
\r
Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow)\r
\r
This Font Software is licensed under the SIL Open Font License, Version 1.1.\r
This license is copied below, and is also available with a FAQ at:\r
http://scripts.sil.org/OFL\r
\r
\r
-----------------------------------------------------------\r
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\r
-----------------------------------------------------------\r
\r
PREAMBLE\r
The goals of the Open Font License (OFL) are to stimulate worldwide\r
development of collaborative font projects, to support the font creation\r
efforts of academic and linguistic communities, and to provide a free and\r
open framework in which fonts may be shared and improved in partnership\r
with others.\r
\r
The OFL allows the licensed fonts to be used, studied, modified and\r
redistributed freely as long as they are not sold by themselves. The\r
fonts, including any derivative works, can be bundled, embedded, \r
redistributed and/or sold with any software provided that any reserved\r
names are not used by derivative works. The fonts and derivatives,\r
however, cannot be released under any other type of license. The\r
requirement for fonts to remain under this license does not apply\r
to any document created using the fonts or their derivatives.\r
\r
DEFINITIONS\r
"Font Software" refers to the set of files released by the Copyright\r
Holder(s) under this license and clearly marked as such. This may\r
include source files, build scripts and documentation.\r
\r
"Reserved Font Name" refers to any names specified as such after the\r
copyright statement(s).\r
\r
"Original Version" refers to the collection of Font Software components as\r
distributed by the Copyright Holder(s).\r
\r
"Modified Version" refers to any derivative made by adding to, deleting,\r
or substituting -- in part or in whole -- any of the components of the\r
Original Version, by changing formats or by porting the Font Software to a\r
new environment.\r
\r
"Author" refers to any designer, engineer, programmer, technical\r
writer or other person who contributed to the Font Software.\r
\r
PERMISSION & CONDITIONS\r
Permission is hereby granted, free of charge, to any person obtaining\r
a copy of the Font Software, to use, study, copy, merge, embed, modify,\r
redistribute, and sell modified and unmodified copies of the Font\r
Software, subject to the following conditions:\r
\r
1) Neither the Font Software nor any of its individual components,\r
in Original or Modified Versions, may be sold by itself.\r
\r
2) Original or Modified Versions of the Font Software may be bundled,\r
redistributed and/or sold with any software, provided that each copy\r
contains the above copyright notice and this license. These can be\r
included either as stand-alone text files, human-readable headers or\r
in the appropriate machine-readable metadata fields within text or\r
binary files as long as those fields can be easily viewed by the user.\r
\r
3) No Modified Version of the Font Software may use the Reserved Font\r
Name(s) unless explicit written permission is granted by the corresponding\r
Copyright Holder. This restriction only applies to the primary font name as\r
presented to the users.\r
\r
4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\r
Software shall not be used to promote, endorse or advertise any\r
Modified Version, except to acknowledge the contribution(s) of the\r
Copyright Holder(s) and the Author(s) or with their explicit written\r
permission.\r
\r
5) The Font Software, modified or unmodified, in part or in whole,\r
must be distributed entirely under this license, and must not be\r
distributed under any other license. The requirement for fonts to\r
remain under this license does not apply to any document created\r
using the Font Software.\r
\r
TERMINATION\r
This license becomes null and void if any of the above conditions are\r
not met.\r
\r
DISCLAIMER\r
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\r
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\r
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\r
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\r
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\r
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\r
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\r
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\r
OTHER DEALINGS IN THE FONT SOFTWARE.\r
\r
\r
Pacifico\r
──────────────────────────────────────────────────────────\r
\r
Copyright 2018 The Pacifico Project Authors (https://github.com/googlefonts/Pacifico)\r
\r
This Font Software is licensed under the SIL Open Font License, Version 1.1.\r
This license is copied below, and is also available with a FAQ at:\r
http://scripts.sil.org/OFL\r
\r
\r
-----------------------------------------------------------\r
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\r
-----------------------------------------------------------\r
\r
PREAMBLE\r
The goals of the Open Font License (OFL) are to stimulate worldwide\r
development of collaborative font projects, to support the font creation\r
efforts of academic and linguistic communities, and to provide a free and\r
open framework in which fonts may be shared and improved in partnership\r
with others.\r
\r
The OFL allows the licensed fonts to be used, studied, modified and\r
redistributed freely as long as they are not sold by themselves. The\r
fonts, including any derivative works, can be bundled, embedded, \r
redistributed and/or sold with any software provided that any reserved\r
names are not used by derivative works. The fonts and derivatives,\r
however, cannot be released under any other type of license. The\r
requirement for fonts to remain under this license does not apply\r
to any document created using the fonts or their derivatives.\r
\r
DEFINITIONS\r
"Font Software" refers to the set of files released by the Copyright\r
Holder(s) under this license and clearly marked as such. This may\r
include source files, build scripts and documentation.\r
\r
"Reserved Font Name" refers to any names specified as such after the\r
copyright statement(s).\r
\r
"Original Version" refers to the collection of Font Software components as\r
distributed by the Copyright Holder(s).\r
\r
"Modified Version" refers to any derivative made by adding to, deleting,\r
or substituting -- in part or in whole -- any of the components of the\r
Original Version, by changing formats or by porting the Font Software to a\r
new environment.\r
\r
"Author" refers to any designer, engineer, programmer, technical\r
writer or other person who contributed to the Font Software.\r
\r
PERMISSION & CONDITIONS\r
Permission is hereby granted, free of charge, to any person obtaining\r
a copy of the Font Software, to use, study, copy, merge, embed, modify,\r
redistribute, and sell modified and unmodified copies of the Font\r
Software, subject to the following conditions:\r
\r
1) Neither the Font Software nor any of its individual components,\r
in Original or Modified Versions, may be sold by itself.\r
\r
2) Original or Modified Versions of the Font Software may be bundled,\r
redistributed and/or sold with any software, provided that each copy\r
contains the above copyright notice and this license. These can be\r
included either as stand-alone text files, human-readable headers or\r
in the appropriate machine-readable metadata fields within text or\r
binary files as long as those fields can be easily viewed by the user.\r
\r
3) No Modified Version of the Font Software may use the Reserved Font\r
Name(s) unless explicit written permission is granted by the corresponding\r
Copyright Holder. This restriction only applies to the primary font name as\r
presented to the users.\r
\r
4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\r
Software shall not be used to promote, endorse or advertise any\r
Modified Version, except to acknowledge the contribution(s) of the\r
Copyright Holder(s) and the Author(s) or with their explicit written\r
permission.\r
\r
5) The Font Software, modified or unmodified, in part or in whole,\r
must be distributed entirely under this license, and must not be\r
distributed under any other license. The requirement for fonts to\r
remain under this license does not apply to any document created\r
using the Font Software.\r
\r
TERMINATION\r
This license becomes null and void if any of the above conditions are\r
not met.\r
\r
DISCLAIMER\r
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\r
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\r
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\r
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\r
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\r
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\r
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\r
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\r
OTHER DEALINGS IN THE FONT SOFTWARE.\r
\r
\r
Three.js   0.187.0\r
──────────────────────────────────────────────────────────\r
\r
The MIT License\r
\r
Copyright © 2010-2026 three.js authors\r
\r
Permission is hereby granted, free of charge, to any person obtaining a copy\r
of this software and associated documentation files (the "Software"), to deal\r
in the Software without restriction, including without limitation the rights\r
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell\r
copies of the Software, and to permit persons to whom the Software is\r
furnished to do so, subject to the following conditions:\r
\r
The above copyright notice and this permission notice shall be included in\r
all copies or substantial portions of the Software.\r
\r
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\r
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\r
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\r
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\r
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\r
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN\r
THE SOFTWARE.\r
\r
\r
Earcut   3.0.2 · Mapbox · incluido en Three.js\r
──────────────────────────────────────────────────────────\r
\r
ISC License\r
\r
Copyright (c) 2024, Mapbox\r
\r
Permission to use, copy, modify, and/or distribute this software for any purpose\r
with or without fee is hereby granted, provided that the above copyright notice\r
and this permission notice appear in all copies.\r
\r
THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH\r
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND\r
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,\r
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS\r
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER\r
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF\r
THIS SOFTWARE.\r
\r
\r
opentype.js   1.3.4\r
──────────────────────────────────────────────────────────\r
\r
The MIT License (MIT)\r
\r
Copyright (c) 2020 Frederik De Bleser\r
\r
Permission is hereby granted, free of charge, to any person obtaining a copy of\r
this software and associated documentation files (the "Software"), to deal in\r
the Software without restriction, including without limitation the rights to\r
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of\r
the Software, and to permit persons to whom the Software is furnished to do so,\r
subject to the following conditions:\r
\r
The above copyright notice and this permission notice shall be included in all\r
copies or substantial portions of the Software.\r
\r
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\r
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS\r
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR\r
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER\r
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN\r
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\r
\r
\r
tiny-inflate   1.0.3\r
──────────────────────────────────────────────────────────\r
\r
MIT License\r
\r
Copyright (c) 2015-present Devon Govett\r
\r
Permission is hereby granted, free of charge, to any person obtaining a copy\r
of this software and associated documentation files (the "Software"), to deal\r
in the Software without restriction, including without limitation the rights\r
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell\r
copies of the Software, and to permit persons to whom the Software is\r
furnished to do so, subject to the following conditions:\r
\r
The above copyright notice and this permission notice shall be included in all\r
copies or substantial portions of the Software.\r
\r
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\r
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\r
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\r
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\r
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\r
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\r
SOFTWARE.\r
\r
\r
string.prototype.codepointat   0.2.1\r
──────────────────────────────────────────────────────────\r
\r
Copyright Mathias Bynens <https://mathiasbynens.be/>\r
\r
Permission is hereby granted, free of charge, to any person obtaining\r
a copy of this software and associated documentation files (the\r
"Software"), to deal in the Software without restriction, including\r
without limitation the rights to use, copy, modify, merge, publish,\r
distribute, sublicense, and/or sell copies of the Software, and to\r
permit persons to whom the Software is furnished to do so, subject to\r
the following conditions:\r
\r
The above copyright notice and this permission notice shall be\r
included in all copies or substantial portions of the Software.\r
\r
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\r
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF\r
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND\r
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE\r
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION\r
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION\r
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\r
\r
\r
clipper-lib   6.4.2\r
──────────────────────────────────────────────────────────\r
\r
Author    :  Angus Johnson\r
Version   :  6.4.2\r
Date      :  27 February 2017\r
Website   :  http://www.angusj.com\r
Copyright :  Angus Johnson 2010-2017\r
\r
License:\r
Use, modification & distribution is subject to Boost Software License Ver 1.\r
http://www.boost.org/LICENSE_1_0.txt\r
\r
Attributions:\r
The code in this library is an extension of Bala Vatti's clipping algorithm:\r
"A generic solution to polygon clipping"\r
Communications of the ACM, Vol 35, Issue 7 (July 1992) pp 56-63.\r
http://portal.acm.org/citation.cfm?id=129906\r
\r
Computer graphics and geometric modeling: implementation and algorithms\r
By Max K. Agoston\r
Springer; 1 edition (January 4, 2005)\r
http://books.google.com/books?q=vatti+clipping+agoston\r
\r
See also:\r
"Polygon Offsetting by Computing Winding Numbers"\r
Paper no. DETC2005-85513 pp. 565-575\r
ASME 2005 International Design Engineering Technical Conferences\r
and Computers and Information in Engineering Conference (IDETC/CIE2005)\r
September 24-28, 2005 , Long Beach, California, USA\r
http://www.me.berkeley.edu/~mcmains/pubs/DAC05OffsetPolygon.pdf\r
\r
\r
Author    :  Timo\r
Version   :  6.4.2.2\r
Date      :  8 September 2017\r
\r
This is a translation of the C# Clipper library to Javascript.\r
Int128 struct of C# is implemented using JSBN of Tom Wu.\r
Because Javascript lacks support for 64-bit integers, the space\r
is a little more restricted than in C# version.\r
\r
C# version has support for coordinate space:\r
+-4611686018427387903 ( sqrt(2^127 -1)/2 )\r
while Javascript version has support for space:\r
+-4503599627370495 ( sqrt(2^106 -1)/2 )\r
\r
Tom Wu's JSBN proved to be the fastest big integer library:\r
http://jsperf.com/big-integer-library-test\r
\r
This class can be made simpler when (if ever) 64-bit integer support comes\r
or floating point Clipper is released.\r
\r
\r
Basic JavaScript BN library - subset useful for RSA encryption.\r
http://www-cs-students.stanford.edu/~tjw/jsbn/\r
Copyright (c) 2005  Tom Wu\r
All Rights Reserved.\r
See "LICENSE" for details:\r
http://www-cs-students.stanford.edu/~tjw/jsbn/LICENSE\r
\r
Boost Software License - Version 1.0 - August 17th, 2003\r
\r
Permission is hereby granted, free of charge, to any person or organization\r
obtaining a copy of the software and accompanying documentation covered by\r
this license (the "Software") to use, reproduce, display, distribute,\r
execute, and transmit the Software, and to prepare derivative works of the\r
Software, and to permit third-parties to whom the Software is furnished to\r
do so, all subject to the following:\r
\r
The copyright notices in the Software and this entire statement, including\r
the above license grant, this restriction and the following disclaimer,\r
must be included in all copies of the Software, in whole or in part, and\r
all derivative works of the Software, unless such copies or derivative\r
works are solely in the form of machine-executable object code generated by\r
a source language processor.\r
\r
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\r
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\r
FITNESS FOR A PARTICULAR PURPOSE, TITLE AND NON-INFRINGEMENT. IN NO EVENT\r
SHALL THE COPYRIGHT HOLDERS OR ANYONE DISTRIBUTING THE SOFTWARE BE LIABLE\r
FOR ANY DAMAGES OR OTHER LIABILITY, WHETHER IN CONTRACT, TORT OR OTHERWISE,\r
ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER\r
DEALINGS IN THE SOFTWARE.\r
\r
\r
JSBN · Tom Wu · incluido en clipper-lib\r
──────────────────────────────────────────────────────────\r
\r
Licensing\r
---------\r
\r
This software is covered under the following copyright:\r
\r
/*\r
 * Copyright (c) 2003-2005  Tom Wu\r
 * All Rights Reserved.\r
 *\r
 * Permission is hereby granted, free of charge, to any person obtaining\r
 * a copy of this software and associated documentation files (the\r
 * "Software"), to deal in the Software without restriction, including\r
 * without limitation the rights to use, copy, modify, merge, publish,\r
 * distribute, sublicense, and/or sell copies of the Software, and to\r
 * permit persons to whom the Software is furnished to do so, subject to\r
 * the following conditions:\r
 *\r
 * The above copyright notice and this permission notice shall be\r
 * included in all copies or substantial portions of the Software.\r
 *\r
 * THE SOFTWARE IS PROVIDED "AS-IS" AND WITHOUT WARRANTY OF ANY KIND, \r
 * EXPRESS, IMPLIED OR OTHERWISE, INCLUDING WITHOUT LIMITATION, ANY \r
 * WARRANTY OF MERCHANTABILITY OR FITNESS FOR A PARTICULAR PURPOSE.  \r
 *\r
 * IN NO EVENT SHALL TOM WU BE LIABLE FOR ANY SPECIAL, INCIDENTAL,\r
 * INDIRECT OR CONSEQUENTIAL DAMAGES OF ANY KIND, OR ANY DAMAGES WHATSOEVER\r
 * RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER OR NOT ADVISED OF\r
 * THE POSSIBILITY OF DAMAGE, AND ON ANY THEORY OF LIABILITY, ARISING OUT\r
 * OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.\r
 *\r
 * In addition, the following condition applies:\r
 *\r
 * All redistributions must retain an intact copy of this copyright notice\r
 * and disclaimer.\r
 */\r
\r
Address all questions regarding this license to:\r
\r
  Tom Wu\r
  tjw@cs.Stanford.EDU\r
\r
\r
qrcode-generator   2.0.4\r
──────────────────────────────────────────────────────────\r
\r
MIT License\r
\r
Copyright (c) 2009 Kazuhiko Arase\r
\r
Permission is hereby granted, free of charge, to any person obtaining a copy\r
of this software and associated documentation files (the "Software"), to deal\r
in the Software without restriction, including without limitation the rights\r
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell\r
copies of the Software, and to permit persons to whom the Software is\r
furnished to do so, subject to the following conditions:\r
\r
The above copyright notice and this permission notice shall be included in all\r
copies or substantial portions of the Software.\r
\r
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\r
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\r
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\r
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\r
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\r
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\r
SOFTWARE.\r
\r
QR Code is a registered trademark of DENSO WAVE INCORPORATED.\r
\r
\r
fflate   0.8.4\r
──────────────────────────────────────────────────────────\r
\r
MIT License\r
\r
Copyright (c) 2026 Arjun Barrett\r
\r
Permission is hereby granted, free of charge, to any person obtaining a copy\r
of this software and associated documentation files (the "Software"), to deal\r
in the Software without restriction, including without limitation the rights\r
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell\r
copies of the Software, and to permit persons to whom the Software is\r
furnished to do so, subject to the following conditions:\r
\r
The above copyright notice and this permission notice shall be included in all\r
copies or substantial portions of the Software.\r
\r
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\r
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\r
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\r
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\r
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\r
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\r
SOFTWARE.\r
\r
\r
Lucide y Feather   1.92.0\r
──────────────────────────────────────────────────────────\r
\r
ISC License\r
\r
Copyright (c) 2026 Lucide Icons and Contributors\r
\r
Permission to use, copy, modify, and/or distribute this software for any\r
purpose with or without fee is hereby granted, provided that the above\r
copyright notice and this permission notice appear in all copies.\r
\r
THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES\r
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF\r
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR\r
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES\r
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN\r
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF\r
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.\r
\r
---\r
\r
The following Lucide icons are derived from the Feather project:\r
\r
airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out\r
\r
The MIT License (MIT) (for the icons listed above)\r
\r
Copyright (c) 2013-present Cole Bemis\r
\r
Permission is hereby granted, free of charge, to any person obtaining a copy\r
of this software and associated documentation files (the "Software"), to deal\r
in the Software without restriction, including without limitation the rights\r
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell\r
copies of the Software, and to permit persons to whom the Software is\r
furnished to do so, subject to the following conditions:\r
\r
The above copyright notice and this permission notice shall be included in all\r
copies or substantial portions of the Software.\r
\r
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\r
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\r
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\r
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\r
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\r
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\r
SOFTWARE.\r
\r
\r
Manifold 3.3.2 — https://github.com/elalish/manifold\r
                                 Apache License\r
                           Version 2.0, January 2004\r
                        http://www.apache.org/licenses/\r
\r
   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION\r
\r
   1. Definitions.\r
\r
      "License" shall mean the terms and conditions for use, reproduction,\r
      and distribution as defined by Sections 1 through 9 of this document.\r
\r
      "Licensor" shall mean the copyright owner or entity authorized by\r
      the copyright owner that is granting the License.\r
\r
      "Legal Entity" shall mean the union of the acting entity and all\r
      other entities that control, are controlled by, or are under common\r
      control with that entity. For the purposes of this definition,\r
      "control" means (i) the power, direct or indirect, to cause the\r
      direction or management of such entity, whether by contract or\r
      otherwise, or (ii) ownership of fifty percent (50%) or more of the\r
      outstanding shares, or (iii) beneficial ownership of such entity.\r
\r
      "You" (or "Your") shall mean an individual or Legal Entity\r
      exercising permissions granted by this License.\r
\r
      "Source" form shall mean the preferred form for making modifications,\r
      including but not limited to software source code, documentation\r
      source, and configuration files.\r
\r
      "Object" form shall mean any form resulting from mechanical\r
      transformation or translation of a Source form, including but\r
      not limited to compiled object code, generated documentation,\r
      and conversions to other media types.\r
\r
      "Work" shall mean the work of authorship, whether in Source or\r
      Object form, made available under the License, as indicated by a\r
      copyright notice that is included in or attached to the work\r
      (an example is provided in the Appendix below).\r
\r
      "Derivative Works" shall mean any work, whether in Source or Object\r
      form, that is based on (or derived from) the Work and for which the\r
      editorial revisions, annotations, elaborations, or other modifications\r
      represent, as a whole, an original work of authorship. For the purposes\r
      of this License, Derivative Works shall not include works that remain\r
      separable from, or merely link (or bind by name) to the interfaces of,\r
      the Work and Derivative Works thereof.\r
\r
      "Contribution" shall mean any work of authorship, including\r
      the original version of the Work and any modifications or additions\r
      to that Work or Derivative Works thereof, that is intentionally\r
      submitted to Licensor for inclusion in the Work by the copyright owner\r
      or by an individual or Legal Entity authorized to submit on behalf of\r
      the copyright owner. For the purposes of this definition, "submitted"\r
      means any form of electronic, verbal, or written communication sent\r
      to the Licensor or its representatives, including but not limited to\r
      communication on electronic mailing lists, source code control systems,\r
      and issue tracking systems that are managed by, or on behalf of, the\r
      Licensor for the purpose of discussing and improving the Work, but\r
      excluding communication that is conspicuously marked or otherwise\r
      designated in writing by the copyright owner as "Not a Contribution."\r
\r
      "Contributor" shall mean Licensor and any individual or Legal Entity\r
      on behalf of whom a Contribution has been received by Licensor and\r
      subsequently incorporated within the Work.\r
\r
   2. Grant of Copyright License. Subject to the terms and conditions of\r
      this License, each Contributor hereby grants to You a perpetual,\r
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable\r
      copyright license to reproduce, prepare Derivative Works of,\r
      publicly display, publicly perform, sublicense, and distribute the\r
      Work and such Derivative Works in Source or Object form.\r
\r
   3. Grant of Patent License. Subject to the terms and conditions of\r
      this License, each Contributor hereby grants to You a perpetual,\r
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable\r
      (except as stated in this section) patent license to make, have made,\r
      use, offer to sell, sell, import, and otherwise transfer the Work,\r
      where such license applies only to those patent claims licensable\r
      by such Contributor that are necessarily infringed by their\r
      Contribution(s) alone or by combination of their Contribution(s)\r
      with the Work to which such Contribution(s) was submitted. If You\r
      institute patent litigation against any entity (including a\r
      cross-claim or counterclaim in a lawsuit) alleging that the Work\r
      or a Contribution incorporated within the Work constitutes direct\r
      or contributory patent infringement, then any patent licenses\r
      granted to You under this License for that Work shall terminate\r
      as of the date such litigation is filed.\r
\r
   4. Redistribution. You may reproduce and distribute copies of the\r
      Work or Derivative Works thereof in any medium, with or without\r
      modifications, and in Source or Object form, provided that You\r
      meet the following conditions:\r
\r
      (a) You must give any other recipients of the Work or\r
          Derivative Works a copy of this License; and\r
\r
      (b) You must cause any modified files to carry prominent notices\r
          stating that You changed the files; and\r
\r
      (c) You must retain, in the Source form of any Derivative Works\r
          that You distribute, all copyright, patent, trademark, and\r
          attribution notices from the Source form of the Work,\r
          excluding those notices that do not pertain to any part of\r
          the Derivative Works; and\r
\r
      (d) If the Work includes a "NOTICE" text file as part of its\r
          distribution, then any Derivative Works that You distribute must\r
          include a readable copy of the attribution notices contained\r
          within such NOTICE file, excluding those notices that do not\r
          pertain to any part of the Derivative Works, in at least one\r
          of the following places: within a NOTICE text file distributed\r
          as part of the Derivative Works; within the Source form or\r
          documentation, if provided along with the Derivative Works; or,\r
          within a display generated by the Derivative Works, if and\r
          wherever such third-party notices normally appear. The contents\r
          of the NOTICE file are for informational purposes only and\r
          do not modify the License. You may add Your own attribution\r
          notices within Derivative Works that You distribute, alongside\r
          or as an addendum to the NOTICE text from the Work, provided\r
          that such additional attribution notices cannot be construed\r
          as modifying the License.\r
\r
      You may add Your own copyright statement to Your modifications and\r
      may provide additional or different license terms and conditions\r
      for use, reproduction, or distribution of Your modifications, or\r
      for any such Derivative Works as a whole, provided Your use,\r
      reproduction, and distribution of the Work otherwise complies with\r
      the conditions stated in this License.\r
\r
   5. Submission of Contributions. Unless You explicitly state otherwise,\r
      any Contribution intentionally submitted for inclusion in the Work\r
      by You to the Licensor shall be under the terms and conditions of\r
      this License, without any additional terms or conditions.\r
      Notwithstanding the above, nothing herein shall supersede or modify\r
      the terms of any separate license agreement you may have executed\r
      with Licensor regarding such Contributions.\r
\r
   6. Trademarks. This License does not grant permission to use the trade\r
      names, trademarks, service marks, or product names of the Licensor,\r
      except as required for reasonable and customary use in describing the\r
      origin of the Work and reproducing the content of the NOTICE file.\r
\r
   7. Disclaimer of Warranty. Unless required by applicable law or\r
      agreed to in writing, Licensor provides the Work (and each\r
      Contributor provides its Contributions) on an "AS IS" BASIS,\r
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or\r
      implied, including, without limitation, any warranties or conditions\r
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A\r
      PARTICULAR PURPOSE. You are solely responsible for determining the\r
      appropriateness of using or redistributing the Work and assume any\r
      risks associated with Your exercise of permissions under this License.\r
\r
   8. Limitation of Liability. In no event and under no legal theory,\r
      whether in tort (including negligence), contract, or otherwise,\r
      unless required by applicable law (such as deliberate and grossly\r
      negligent acts) or agreed to in writing, shall any Contributor be\r
      liable to You for damages, including any direct, indirect, special,\r
      incidental, or consequential damages of any character arising as a\r
      result of this License or out of the use or inability to use the\r
      Work (including but not limited to damages for loss of goodwill,\r
      work stoppage, computer failure or malfunction, or any and all\r
      other commercial damages or losses), even if such Contributor\r
      has been advised of the possibility of such damages.\r
\r
   9. Accepting Warranty or Additional Liability. While redistributing\r
      the Work or Derivative Works thereof, You may choose to offer,\r
      and charge a fee for, acceptance of support, warranty, indemnity,\r
      or other liability obligations and/or rights consistent with this\r
      License. However, in accepting such obligations, You may act only\r
      on Your own behalf and on Your sole responsibility, not on behalf\r
      of any other Contributor, and only if You agree to indemnify,\r
      defend, and hold each Contributor harmless for any liability\r
      incurred by, or claims asserted against, such Contributor by reason\r
      of your accepting any such warranty or additional liability.\r
\r
   END OF TERMS AND CONDITIONS\r
\r
   APPENDIX: How to apply the Apache License to your work.\r
\r
      To apply the Apache License to your work, attach the following\r
      boilerplate notice, with the fields enclosed by brackets "[]"\r
      replaced with your own identifying information. (Don't include\r
      the brackets!)  The text should be enclosed in the appropriate\r
      comment syntax for the file format. We also recommend that a\r
      file or class name and description of purpose be included on the\r
      same "printed page" as the copyright notice for easier\r
      identification within third-party archives.\r
\r
   Copyright [yyyy] [name of copyright owner]\r
\r
   Licensed under the Apache License, Version 2.0 (the "License");\r
   you may not use this file except in compliance with the License.\r
   You may obtain a copy of the License at\r
\r
       http://www.apache.org/licenses/LICENSE-2.0\r
\r
   Unless required by applicable law or agreed to in writing, software\r
   distributed under the License is distributed on an "AS IS" BASIS,\r
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.\r
   See the License for the specific language governing permissions and\r
   limitations under the License.\r
`,Ro=`Copyright 2020 The Poppins Project Authors (https://github.com/itfoundry/Poppins)\r
\r
This Font Software is licensed under the SIL Open Font License, Version 1.1.\r
This license is copied below, and is also available with a FAQ at:\r
http://scripts.sil.org/OFL\r
\r
\r
-----------------------------------------------------------\r
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\r
-----------------------------------------------------------\r
\r
PREAMBLE\r
The goals of the Open Font License (OFL) are to stimulate worldwide\r
development of collaborative font projects, to support the font creation\r
efforts of academic and linguistic communities, and to provide a free and\r
open framework in which fonts may be shared and improved in partnership\r
with others.\r
\r
The OFL allows the licensed fonts to be used, studied, modified and\r
redistributed freely as long as they are not sold by themselves. The\r
fonts, including any derivative works, can be bundled, embedded, \r
redistributed and/or sold with any software provided that any reserved\r
names are not used by derivative works. The fonts and derivatives,\r
however, cannot be released under any other type of license. The\r
requirement for fonts to remain under this license does not apply\r
to any document created using the fonts or their derivatives.\r
\r
DEFINITIONS\r
"Font Software" refers to the set of files released by the Copyright\r
Holder(s) under this license and clearly marked as such. This may\r
include source files, build scripts and documentation.\r
\r
"Reserved Font Name" refers to any names specified as such after the\r
copyright statement(s).\r
\r
"Original Version" refers to the collection of Font Software components as\r
distributed by the Copyright Holder(s).\r
\r
"Modified Version" refers to any derivative made by adding to, deleting,\r
or substituting -- in part or in whole -- any of the components of the\r
Original Version, by changing formats or by porting the Font Software to a\r
new environment.\r
\r
"Author" refers to any designer, engineer, programmer, technical\r
writer or other person who contributed to the Font Software.\r
\r
PERMISSION & CONDITIONS\r
Permission is hereby granted, free of charge, to any person obtaining\r
a copy of the Font Software, to use, study, copy, merge, embed, modify,\r
redistribute, and sell modified and unmodified copies of the Font\r
Software, subject to the following conditions:\r
\r
1) Neither the Font Software nor any of its individual components,\r
in Original or Modified Versions, may be sold by itself.\r
\r
2) Original or Modified Versions of the Font Software may be bundled,\r
redistributed and/or sold with any software, provided that each copy\r
contains the above copyright notice and this license. These can be\r
included either as stand-alone text files, human-readable headers or\r
in the appropriate machine-readable metadata fields within text or\r
binary files as long as those fields can be easily viewed by the user.\r
\r
3) No Modified Version of the Font Software may use the Reserved Font\r
Name(s) unless explicit written permission is granted by the corresponding\r
Copyright Holder. This restriction only applies to the primary font name as\r
presented to the users.\r
\r
4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\r
Software shall not be used to promote, endorse or advertise any\r
Modified Version, except to acknowledge the contribution(s) of the\r
Copyright Holder(s) and the Author(s) or with their explicit written\r
permission.\r
\r
5) The Font Software, modified or unmodified, in part or in whole,\r
must be distributed entirely under this license, and must not be\r
distributed under any other license. The requirement for fonts to\r
remain under this license does not apply to any document created\r
using the Font Software.\r
\r
TERMINATION\r
This license becomes null and void if any of the above conditions are\r
not met.\r
\r
DISCLAIMER\r
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\r
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\r
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\r
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\r
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\r
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\r
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\r
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\r
OTHER DEALINGS IN THE FONT SOFTWARE.\r
`,wo=`Copyright (c) 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI)\r
(astigma@astigmatic.com), with Reserved Font Names "Righteous"\r
\r
This Font Software is licensed under the SIL Open Font License, Version 1.1.\r
This license is copied below, and is also available with a FAQ at:\r
http://scripts.sil.org/OFL\r
\r
\r
-----------------------------------------------------------\r
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\r
-----------------------------------------------------------\r
\r
PREAMBLE\r
The goals of the Open Font License (OFL) are to stimulate worldwide\r
development of collaborative font projects, to support the font creation\r
efforts of academic and linguistic communities, and to provide a free and\r
open framework in which fonts may be shared and improved in partnership\r
with others.\r
\r
The OFL allows the licensed fonts to be used, studied, modified and\r
redistributed freely as long as they are not sold by themselves. The\r
fonts, including any derivative works, can be bundled, embedded, \r
redistributed and/or sold with any software provided that any reserved\r
names are not used by derivative works. The fonts and derivatives,\r
however, cannot be released under any other type of license. The\r
requirement for fonts to remain under this license does not apply\r
to any document created using the fonts or their derivatives.\r
\r
DEFINITIONS\r
"Font Software" refers to the set of files released by the Copyright\r
Holder(s) under this license and clearly marked as such. This may\r
include source files, build scripts and documentation.\r
\r
"Reserved Font Name" refers to any names specified as such after the\r
copyright statement(s).\r
\r
"Original Version" refers to the collection of Font Software components as\r
distributed by the Copyright Holder(s).\r
\r
"Modified Version" refers to any derivative made by adding to, deleting,\r
or substituting -- in part or in whole -- any of the components of the\r
Original Version, by changing formats or by porting the Font Software to a\r
new environment.\r
\r
"Author" refers to any designer, engineer, programmer, technical\r
writer or other person who contributed to the Font Software.\r
\r
PERMISSION & CONDITIONS\r
Permission is hereby granted, free of charge, to any person obtaining\r
a copy of the Font Software, to use, study, copy, merge, embed, modify,\r
redistribute, and sell modified and unmodified copies of the Font\r
Software, subject to the following conditions:\r
\r
1) Neither the Font Software nor any of its individual components,\r
in Original or Modified Versions, may be sold by itself.\r
\r
2) Original or Modified Versions of the Font Software may be bundled,\r
redistributed and/or sold with any software, provided that each copy\r
contains the above copyright notice and this license. These can be\r
included either as stand-alone text files, human-readable headers or\r
in the appropriate machine-readable metadata fields within text or\r
binary files as long as those fields can be easily viewed by the user.\r
\r
3) No Modified Version of the Font Software may use the Reserved Font\r
Name(s) unless explicit written permission is granted by the corresponding\r
Copyright Holder. This restriction only applies to the primary font name as\r
presented to the users.\r
\r
4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\r
Software shall not be used to promote, endorse or advertise any\r
Modified Version, except to acknowledge the contribution(s) of the\r
Copyright Holder(s) and the Author(s) or with their explicit written\r
permission.\r
\r
5) The Font Software, modified or unmodified, in part or in whole,\r
must be distributed entirely under this license, and must not be\r
distributed under any other license. The requirement for fonts to\r
remain under this license does not apply to any document created\r
using the Font Software.\r
\r
TERMINATION\r
This license becomes null and void if any of the above conditions are\r
not met.\r
\r
DISCLAIMER\r
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\r
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\r
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\r
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\r
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\r
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\r
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\r
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\r
OTHER DEALINGS IN THE FONT SOFTWARE.\r
`,So=[Ao,"Poppins Bold",Ro,"Righteous",wo].join(`

`),No=""+new URL("calentador-CFmGaiLN.webp",import.meta.url).href,Lo=""+new URL("hotend-08-CXMdN9w_.webp",import.meta.url).href,Co=""+new URL("hotend-a1-LeYkeBfV.webp",import.meta.url).href,Fo=""+new URL("hotend-p1-B50zcfUx.webp",import.meta.url).href,Ho=""+new URL("hotend-x1-Lg6XqSSE.webp",import.meta.url).href,$o=""+new URL("pla-blanco-D1FwMeoF.jpg",import.meta.url).href,Mo=""+new URL("pla-negro-D5E3Gwle.jpg",import.meta.url).href,Do=""+new URL("pla-rojo-UwNe1C4Y.jpg",import.meta.url).href,Po=""+new URL("pla-verde-0kvQcHWV.jpg",import.meta.url).href,ko=""+new URL("taller-x4PK-aDV.webp",import.meta.url).href,te=[["filamentos","Filamentos","Bobinas de PLA","Layers"],["repuestos","Repuestos","Piezas para tu impresora","Settings2"],["creaciones","Creaciones","Llaveros y archivos STL","Sparkles"]],xo=[["Rojo","#c82342"],["Verde","#36a15d"],["Negro","#292934"],["Blanco","#fff"]].map(([e,r])=>({name:"PLA Pro · "+e,hex:r,file:"pla-"+e.toLowerCase()+".jpg",category:"filamentos",spec:"PLA · 1.75 mm",info:"Para figuras, prototipos y piezas decorativas. Confirma el tono y la presentación de la bobina con el taller."})),Uo=[["Hotend de acero","A1 / A1 mini","hotend-a1","Boquilla de acero endurecido. Indica el diámetro que necesitas al cotizar."],["Ensamble calefactor","A1 / A1 mini","calentador","Conjunto de calentamiento del hotend. Confirma el modelo de tu impresora antes de pedirlo."],["Hotend de 0.4 mm","P1P / P1S / X1C","hotend-p1","Boquilla de acero endurecido. Consulta qué accesorios necesitas para instalarla."],["Hotend de 0.8 mm","Serie A1","hotend-08","Boquilla de mayor diámetro para imprimir líneas anchas. Confirma la versión de tu equipo."],["Hotend ensamblado","X1C · 0.4 mm","hotend-x1","Conjunto de hotend con boquilla de acero endurecido para la serie X1C."]].map(([e,r,t,o])=>({name:e,featured:t==="hotend-x1",spec:"Bambu Lab "+r,category:"repuestos",file:t+".webp",info:o})),Qe=[...xo,...Uo],Wo=""+new URL("Luma-BoDK4rg3.webp",import.meta.url).href,Bo=""+new URL("Nave-jgg26S1H.webp",import.meta.url).href,jo=""+new URL("Pixel-Ic9TstYi.webp",import.meta.url).href,be=[{name:"Luma",type:"Alien",size:"34.9 × 43.1",img:Wo,terms:"aliens marciano extraterrestre verde"},{name:"Nave",type:"OVNI",size:"44.9 × 36.2",img:Bo,terms:"platillo volador aliens morado violeta"},{name:"Pixel",type:"Robot",size:"40.9 × 38.4",img:jo,terms:"bot naranja"}],Ze=e=>["llaveros impresos creaciones impretam diseños stl impresion 3d espacial",e.name,e.type,e.terms].join(" ");function Go(e){return be.filter(t=>he(Ze(t),e)).map(t=>`<article class="crItem" data-design="${t.name}">
      <button class="crPhoto" aria-label="Ver llavero ${t.name}" data-kind="pieza">
        <img src="${t.img}" alt="Llavero ${t.type} ${t.name}"><span>${f("ZoomIn",19)}</span>
      </button>
      <div class="crBody"><h3>${t.name}</h3><p>Llavero · ${t.type}</p>
        <div class="crBtns"><button data-kind="stl" aria-label="Comprar STL de ${t.name}">STL</button>
        <button data-kind="pieza" aria-label="Pedir impreso ${t.name}">Impreso</button></div>
      </div></article>`)}function qo(e){for(const r of e.querySelectorAll("[data-design] [data-kind]")){const t=be.find(o=>o.name===r.closest("[data-design]").dataset.design);r.onclick=()=>Yo(t,r.dataset.kind)}}function Yo(e,r){const t=V("Llavero "+e.name,`<div class="scViewer crOrder">
    <button class="scZoom" aria-label="Ampliar foto" aria-pressed="false">
      <img src="${e.img}" alt="Llavero ${e.type}"><span>${f("ZoomIn",20)}</span></button>
    <div class="crOptions"><b>${e.type} · ${e.size} × 5 mm</b>
      <div class="crBtns" role="group" aria-label="Forma de compra">
        <button data-kind="stl">${f("FileBox",18)} Archivo STL</button>
        <button data-kind="pieza">${f("Printer",18)} Pieza impresa</button>
      </div>
      <p data-info></p>
      <label>Cantidad de piezas<input type="number" min="1" step="1" required value="1" inputmode="numeric"></label>
      <p class="crError" role="alert" hidden>Indica una cantidad entera de al menos una pieza.</p>
      <a class="btn" target="_blank" rel="noopener noreferrer">${f("MessageCircle",18)} Continuar por WhatsApp</a>
      <small>Confirma el precio, el pago y la entrega con IMPRETAM.</small>
    </div></div>`),o=t.querySelector(".scZoom");o.onclick=()=>{const c=o.getAttribute("aria-pressed")!=="true";o.setAttribute("aria-pressed",String(c)),o.setAttribute("aria-label",c?"Reducir foto":"Ampliar foto"),o.querySelector("span").innerHTML=f(c?"ZoomOut":"ZoomIn",20)};const n=t.querySelector("input"),a=t.querySelector("a"),i=t.querySelectorAll("[data-kind]");function s(){const c=r==="stl";i.forEach(h=>h.setAttribute("aria-pressed",String(h.dataset.kind===r))),n.closest("label").hidden=c,t.querySelector("[data-info]").textContent=c?"Archivo digital para imprimir por tu cuenta. No incluye la pieza física. Consulta las condiciones de uso y venta de impresiones.":"Imprimimos tu llavero en el taller. Elige cuántos necesitas y acuerda el color y la entrega por WhatsApp.";const l=n.valueAsNumber,d=c||n.validity.valid&&Number.isSafeInteger(l);if(t.querySelector(".crError").hidden=d,a.setAttribute("aria-disabled",String(!d)),!d)return a.removeAttribute("href");const p=c?`Quiero comprar el archivo STL del llavero ${e.name}. ¿Me confirman el precio, la entrega digital y las condiciones para vender piezas impresas?`:`Quiero pedir ${l} ${l===1?"pieza impresa":"piezas impresas"} del llavero ${e.name}. ¿Me confirman el total, los colores y el plazo de entrega?`;a.href="https://wa.me/528334318725?text="+encodeURIComponent("Hola, IMPRETAM. "+p)}i.forEach(c=>c.onclick=()=>{r=c.dataset.kind,s()}),n.oninput=s,s()}const Vo=Object.assign({"../assets/store/calentador.webp":No,"../assets/store/hotend-08.webp":Lo,"../assets/store/hotend-a1.webp":Co,"../assets/store/hotend-p1.webp":Fo,"../assets/store/hotend-x1.webp":Ho,"../assets/store/pla-blanco.jpg":$o,"../assets/store/pla-negro.jpg":Mo,"../assets/store/pla-rojo.jpg":Do,"../assets/store/pla-verde.jpg":Po}),ae=[["todo","Todo","LayoutGrid"],...te.map(([e,r,,t])=>[e,r,t])],ye=e=>Vo["../assets/store/"+e.file],er=e=>"https://wa.me/528334318725?text="+encodeURIComponent("Hola IMPRETAM, ¿qué precio y disponibilidad tienen para "+e.name+" ("+e.spec+")?"),_o=e=>e.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll(",",".");function zo(e,r){const o=V("Vista de producto",'<div class="scViewer"></div>').querySelector(".scViewer");function n(a){r=(r+a+e.length)%e.length;const i=e[r];o.innerHTML=`<button class="scZoom" aria-label="Ampliar foto" aria-pressed="false">
      <img src="${ye(i)}" alt="${i.name}"><span>${f("ZoomIn",20)}</span></button>
      <div class="scDetails" aria-live="polite"><strong>${i.name}</strong>
      <b>${i.spec}</b><p>${i.info}</p>
      <a class="btn" href="${er(i)}" target="_blank" rel="noopener noreferrer">Cotizar por WhatsApp</a></div>
      ${e.length>1?`<div class="scPager"><button class="icon" aria-label="Producto anterior">${f("ChevronLeft")}</button>
      <span>${r+1} de ${e.length}</span><button class="icon" aria-label="Producto siguiente">${f("ChevronRight")}</button></div>`:""}`;const s=o.querySelector(".scZoom");s.onclick=l=>{const d=s.getAttribute("aria-pressed")!=="true",p=s.getBoundingClientRect(),h=l.detail&&!l.target.closest("span")?[(l.clientX-p.left)/p.width,(l.clientY-p.top)/p.height]:[.5,.5];s.querySelector("img").style.transformOrigin=h.map(m=>m*100+"%").join(" "),s.setAttribute("aria-pressed",String(d)),s.setAttribute("aria-label",d?"Reducir foto":"Ampliar foto"),s.querySelector("span").innerHTML=f(d?"Minus":"ZoomIn",20)};const c=o.querySelectorAll(".scPager button");c.forEach((l,d)=>l.onclick=()=>n(d?1:-1)),a&&c[a>0?1:0]?.focus({preventScroll:!0})}o.onkeydown=a=>{e.length>1&&["ArrowLeft","ArrowRight"].includes(a.key)&&n(a.key==="ArrowLeft"?-1:1)},n(0)}const rr=e=>[e.name,e.spec,e.category,e.info,e.hex?"":"refacciones"].join(" "),de=[...be.map(e=>({name:e.name,category:"creaciones",term:e.name,img:e.img,spec:"Llavero · "+e.type,words:Ze(e)})),...Qe.map(e=>({name:e.name,category:e.category,term:e.name,img:ye(e),featured:e.featured,spec:e.spec,words:rr(e)}))];function Xo(){const e=r=>de.find(t=>t.category===r&&t.featured)?.img??de.find(t=>t.category===r)?.img??ko;return`<section class="itSection"><div class="itHead"><h2>Compra por categoría</h2></div>
      <div class="itShelves">${te.map(([r,t,o])=>`
      <a href="#tienda/${r}"><img src="${e(r)}" alt=""><span><strong>${t}</strong><small>${o}</small></span>${f("ChevronRight",20)}</a>`).join("")}</div>
    </section>`}function Hn(e,r,t){r==="impresiones"&&(r="creaciones");const o=ae.find(([c])=>c===r)?.[0]||"todo",n=o==="creaciones";e.innerHTML=`${o==="todo"&&!t?Xo():""}
    <div class="scBar"><nav aria-label="Categorías del catálogo">${ae.map(([c,l,d])=>`<a href="#tienda${c==="todo"?"":"/"+c}" ${c===o?'aria-current="page"':""}>${f(d,18)}${l}</a>`).join("")}</nav>
    <label>${f("Search",19)}<input type="search" aria-label="Buscar productos" placeholder="${n?"Buscar llaveros":"Buscar productos"}"></label></div>
    <section class="scResults" aria-label="Productos"></section>
    <p class="scCredit">Fotos de filamentos y repuestos de <a href="https://www.mexicomakers.com.mx/" target="_blank" rel="noopener noreferrer">México Makers</a>.</p>`;const a=e.querySelector(".scBar input");if(t)try{a.value=decodeURIComponent(t)}catch{}const i=e.querySelector(".scResults");function s(){const c=e.querySelector(".itSection");c&&(c.hidden=!!a.value.trim());const l=_o(a.value.trim()).split(/\s+/),d=Qe.filter(g=>(o==="todo"||o===g.category)&&he(rr(g),l)),p=n||o==="todo"?Go(l):[],h=d.map((g,N)=>`<article class="scCard">
      <button data-product="${N}" aria-label="Ver ${g.name}, ${g.spec}">
        <span class="scPhoto"><img src="${ye(g)}" alt="${g.name}"><span>${f("ZoomIn",16)}</span></span>
        <strong>${g.hex?`<span class="scColor" style="background:${g.hex}"></span>`:""}${g.name}</strong>
        <span class="scSpec">${g.spec}</span>
      </button>
      <a href="${er(g)}" target="_blank" rel="noopener noreferrer" aria-label="Cotizar ${g.name} por WhatsApp">${f("MessageCircle",16)} Cotizar</a>
    </article>`),m=[...p,...h],y=n?"Creaciones IMPRETAM":o==="todo"?"Todos los productos":ae.find(([g])=>g===o)[1];e.querySelector(".scCredit").hidden=!d.length,i.innerHTML=m.length?`<div class="scTitle"><h2>${y}</h2><span>${m.length} ${m.length===1?"producto":"productos"}</span></div>
      <div class="scGrid">${m.join("")}</div>
      ${p.length?'<p class="crNote">Elige el archivo STL o pide el llavero impreso. Confirma precio y entrega por WhatsApp.</p>':""}`:'<div class="soCard soEmpty"><p>Sin resultados en esta categoría.</p><button class="linebtn">Limpiar búsqueda</button></div>',i.querySelectorAll("[data-product]").forEach(g=>g.onclick=()=>zo(d,Number(g.dataset.product))),qo(i),m.length||(i.querySelector("button").onclick=()=>{a.value="",s(),a.focus()})}a.oninput=s,s()}const Ko=[...te.map(([e,r,t,o])=>["tienda/"+e,r,o,t]),["tienda","Catálogo completo","Store","productos tienda"],["proyectos","Mis diseños","FolderOpen","mis proyectos"],["archivos","Mis archivos STL","FileBox","guardados"],["pedidos","Mis pedidos","ClipboardList","ordenes compras"],["favoritos","Favoritos","Heart","guardados"],["imprime","Imprime tu modelo","Printer","subir modelo 3mf obj encargar cotizar impresion"],["aprende","Academia 3D","GraduationCap","aprender cursos"],["preguntas","Preguntas frecuentes","CircleHelp","soporte ayuda"]];function tr(){const e=V("Buscar en IMPRETAM",`<form class="itSearch" role="search">
    <label>${f("Search",20)}<input type="search" aria-label="Productos y herramientas" placeholder="Producto, modelo o herramienta" autocomplete="off"></label>
    <div class="itHits" aria-live="polite"></div></form>`),r=u("input",e),t=u(".itHits",e);let o;function n(){const a=W(r.value.trim()).replaceAll(",","."),i=a.split(/\s+/),s=h=>he(h,i),c=(h,m)=>m.length?"<h3>"+h+"</h3>"+m.join(""):"",l=Ko.filter(([h,m,,y])=>s([h,m,y].join(" "))).map(([h,m,y])=>`<a href="#${h}">${f(y,19)}${m}</a>`),d=de.filter(h=>s(h.words)).map(h=>`<a href="#tienda/${h.category}/${encodeURIComponent(h.term)}"><img src="${h.img}" alt=""><span>${h.name}<small>${h.spec}</small></span></a>`),p=B.filter(h=>s([h.title,h.search,h.desc,...h.groups].join(" "))).map(h=>`<a href="${h.path}"><span class="itThumb">${Xe(h.img)}</span>${h.title}</a>`);o=a&&d.length>1?"#tienda/todo/"+encodeURIComponent(a):"",t.scrollTop=0,t.innerHTML=a?c("Productos",d)+c("Secciones",l)+c("Herramientas",p)||"<p>Sin coincidencias. Prueba con «PLA», «alien» o «costos».</p>":c("Explorar",l.slice(0,4))+c("Accesos rápidos",l.slice(4,9))}r.oninput=n,r.onkeydown=a=>{a.key==="ArrowDown"&&u("a",t)&&(a.preventDefault(),u("a",t).focus())},u("form",e).onsubmit=a=>{a.preventDefault(),o?(e.close(),ee(o)):u("a",t)?.click()},n(),r.focus()}function Jo(e){return`<div class="wrap itFoot"><div>${e}<p>Taller de impresión 3D · México</p>
    <a href="https://wa.me/528334318725" target="_blank" rel="noopener noreferrer">${f("MessageCircle",17)} WhatsApp del taller</a></div>
    <div><strong>Tienda</strong>${te.map(([r,t])=>`<a href="#tienda/${r}">${t}</a>`).join("")}</div>
    <div><strong>Mi espacio</strong><a href="#proyectos">Mis diseños</a><a href="#archivos">Mis archivos STL</a><a href="#pedidos">Mis pedidos</a><a href="#favoritos">Favoritos</a></div>
    <div><strong>Recursos</strong><a href="#apps">Herramientas</a><a href="#revisar-stl">Revisar STL</a><a href="#aprende">Academia 3D</a><a href="#preguntas">Preguntas frecuentes</a><button id="notices">Créditos</button></div>
  </div>`}let k,j;async function Te(e,r,t=!1,o){if(location.protocol==="file:")throw Error("Abre la tienda en línea para gestionar archivos y pedidos.");const n=r instanceof Blob,a=await fetch("/api/"+e,{headers:{"X-Impretam":"1",...o?{"X-Model":o.toString()}:{},"Content-Type":n?"application/octet-stream":"application/json"},method:r?"POST":"GET",body:r?n?r:JSON.stringify(r):void 0});if(t&&a.ok)return a.blob();if(!a.headers.get("content-type")?.includes("application/json"))throw Error("La tienda requiere la versión en línea de IMPRETAM.");const i=await a.json();if(!a.ok)throw Error(i.error||"No pudimos completar la solicitud.");return i}function $n(e=!1){return j||((e||!k)&&(j=Te("shop").then(r=>(k=r,Ee(),r)).finally(()=>j=null)),j||Promise.resolve(k))}const or=()=>"carrito."+k.account,Qo=()=>k?fe(or(),[]):[],Zo=()=>Qo().reduce((e,r)=>e+r.qty,0);function Mn(e){if(!me(or(),e))throw Error("Habilita el almacenamiento en tu navegador para usar el carrito.");Ee()}function Ee(){const e=u(".cartLink b");if(!e)return;const r=Zo();e.hidden=!r,e.textContent=r>99?"99+":String(r)}async function Dn(e){k=await Te("shop",e)}async function Pn(e){return new File([await Te("files/"+e.id,null,!0)],e.name.replace(/\.(stl|3mf|obj)$/i,"")+".stl",{type:"model/stl"})}const en=""+new URL("impretam-CEZtmJym.png",import.meta.url).href,nr=`<svg class="logotipo" viewBox="397 434 866 733" width="62" height="53" aria-hidden="true"><image width="1600" height="1600" href="${en}"/></svg>`,ue=`<a href="#inicio" class="brand" aria-label="IMPRETAM Inicio">${nr}<span>IMPRETAM</span></a>`,A=(e,r,t)=>`<a href="#${e}">${f(r,17)}${t}</a>`;function ar(){const e=fe("dark",!1);document.documentElement.classList.toggle("dark",e);const r=(a,i,s)=>`<div class="navgroup"><button data-menu="${i}" aria-expanded="false">${a} ${f("ChevronDown",15)}</button><div class="pop" id="${i}" hidden>${s}</div></div>`,t=`${r("Herramientas","menuApps",Oo())}
 <a class="toShop" href="#tienda">Tienda</a>
 <a class="toPrint" href="#imprime">Imprime tu modelo</a>
 ${r("Calculadoras","menuCalc",A("costos","Calculator","Costo de impresión")+A("ganancia","ChartNoAxesCombined","Ganancia por venta")+A("velocidad","Gauge","Velocidad de impresión")+A("filamento","Scale","Metros de filamento"))}
 ${r("Aprende","menuLearn",A("aprende","GraduationCap","Academia 3D")+A("aprende/modelo","BookOpen","Primeros pasos")+A("preguntas","CircleHelp","Preguntas frecuentes"))}
 ${r("Mi espacio","menuPersonal",A("proyectos","FolderOpen","Mis diseños")+A("archivos","FileBox","Mis archivos STL")+A("pedidos","ClipboardList","Mis pedidos")+A("favoritos","Heart","Favoritos"))}`;u("#bar").innerHTML=`<div class="wrap nav">${ue}<nav id="links" aria-label="Principal">${t}</nav>
 <div class="rightnav"><a href="#tienda" class="itMobileShop">Tienda</a><a href="#imprime" class="itMobilePrint">Imprime tu modelo</a>
 <button class="icon" id="itFind" aria-label="Buscar en IMPRETAM" title="Buscar productos y herramientas">${f("Search",21)}</button>
 <a href="#carrito" class="cartLink" aria-label="Carrito">${f("ShoppingCart",20)}<b hidden></b></a>${_t(e?"Sun":"Moon",e?"Tema claro":"Tema oscuro","dark")}<button id="hamb" class="icon" aria-label="Menú" aria-expanded="false" aria-controls="links">${f("Menu",23)}</button></div></div>`,u("#itFind").onclick=tr,u("#foot").innerHTML=Jo(ue),u("#notices").onclick=()=>V("Acerca de IMPRETAM",`<p>IMPRETAM es un taller independiente para diseñar y cotizar impresiones. Los diseños, favoritos y preferencias se guardan en tu navegador. Al borrar los datos del sitio se perderán los ajustes locales. Mis archivos y Mis pedidos se guardan en tu cuenta al usar la tienda.</p><p>Las imágenes de las herramientas ilustran las posibilidades de diseño. Consulta el modelo interactivo para ver la pieza que exportarás.</p><details><summary>Licencias de código y tipografías</summary><pre>${U(So)}</pre></details>`),u("#dark").onclick=()=>{me("dark",!document.documentElement.classList.contains("dark")),ar()},u("#hamb").onclick=()=>u("#hamb").setAttribute("aria-expanded",u("#links").classList.toggle("open")),F("[data-menu]").forEach(a=>a.onclick=()=>{const i=u("#"+a.dataset.menu),s=!i.hidden;Ie(!1),a.setAttribute("aria-expanded",!s),i.hidden=s});let o=Object.entries({menuApps:["","inicio","apps","crear","revisar-stl","buscar"],menuPersonal:["proyectos","archivos","pedidos","favoritos"],menuCalc:["costos","velocidad","ganancia","filamento"],menuLearn:["aprende","preguntas"]}).find(([,a])=>a.includes(location.hash.slice(1).split("/")[0]));o&&u('[data-menu="'+o[0]+'"]').classList.add("active"),F("#links>a").find(a=>a.hash===location.hash.split("/")[0])?.classList.add("active");const n=location.hash.split("/")[0];for(const a of F("#bar a"))a.hash===n&&a.setAttribute("aria-current","page");vo(),Ee()}function Ie(e=!0){F(".pop").forEach(r=>r.hidden=!0),F("[data-menu]").forEach(r=>r.setAttribute("aria-expanded",!1)),e&&(u("#links").classList.remove("open"),u("#hamb").setAttribute("aria-expanded","false"))}const Oe=document.createElement("link");Oe.rel="icon";Oe.href="data:image/svg+xml,"+encodeURIComponent(nr.replace("<svg ",'<svg xmlns="http://www.w3.org/2000/svg" '));document.head.append(Oe);const rn=new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN"}),tn=new Intl.NumberFormat("es-MX",{maximumFractionDigits:2}),q=e=>rn.format(e),T=e=>tn.format(e),X=e=>Math.round((e+Number.EPSILON)*100)/100,ir=e=>T(e)+(e===1?" pieza":" piezas"),R=(e,r=18)=>K(e,{width:r,height:r,"stroke-width":1.9,"aria-hidden":"true"}).outerHTML;function sr(e){const r=e.hours+e.minutes/60,t=e.grams/1e3*e.kgPrice,o=r*e.watts/1e3*e.kwh,n=r*e.wearRate,a=t+o+n+e.extras,i=X(a*(1+e.markup/100));return{material:t,power:o,wear:n,cost:a,price:i,total:X(i*e.qty)}}function on(e){const r=e.sale*e.qty,t=(e.unitCost+e.packing)*e.qty,o=r*e.fee/100,n=X(r-t-o-e.shipping-e.other),a=r>0?n/r*100:null,i=(t+e.shipping+e.other)/(e.qty*(1-e.fee/100));return{revenue:r,production:t,commission:o,profit:n,margin:a,minimum:Math.ceil(i*100-1e-8)/100}}function nn(e){const r=e.width*e.layer,t=e.target*r;return{flow:t,limit:e.maxFlow/r,load:t/e.maxFlow*100}}function an(e){const r=e.weight-e.spool,t=Math.PI*(e.diameter/2)**2*e.density,o=r/t,n=Math.floor(r/e.piece+1e-10);return{net:r,massPerMeter:t,meters:o,count:n,leftover:Math.max(0,r-n*e.piece)}}const b=(e,r,t,o,n=1e5,a=0,i=!1)=>({key:e,label:r,unit:t,value:o,min:a,max:n,integer:i}),De=b("qty","Cantidad","pzas",1,1e5,1,!0),M={costos:{label:"Costos",symbol:Ye,title:"Costo de impresión",intro:"Usa el peso y el tiempo por pieza que indica tu laminador.",fields:[b("grams","Filamento por pieza","g",65),b("kgPrice","Precio del filamento","$/kg",350),b("hours","Horas de impresión","h",3,5e3,0,!0),b("minutes","Minutos adicionales","min",30,59,0,!0),b("watts","Potencia promedio","W",120),b("kwh","Tarifa eléctrica","$/kWh",2.5),b("wearRate","Desgaste de máquina","$/h",5),b("extras","Mano de obra y extras","$/pza",15),b("markup","Recargo sobre costo","%",40,1e4),De],note:"Los valores iniciales son ejemplos. Ajusta la tarifa con tu recibo de luz y suma el empaque a los extras si lo necesitas."},ganancia:{label:"Ganancia",symbol:We,title:"Ganancia por venta",intro:"Calcula cuánto te queda después de cubrir el pedido y las comisiones.",fields:[b("sale","Precio de venta","$/pza",120,1e7),b("unitCost","Costo de producción","$/pza",58,1e7),b("packing","Empaque adicional","$/pza",5),b("fee","Comisión sobre venta","%",12,99.99),b("shipping","Envío a tu cargo","$/pedido",0),b("other","Otros gastos","$/pedido",0),De],note:"El margen es la ganancia dividida entre las ventas. Captura solo los gastos que aún no estén incluidos en el costo de producción."},velocidad:{label:"Velocidad",symbol:Ue,title:"Velocidad de impresión",intro:"Compara la velocidad que quieres usar con el flujo máximo de tu filamento.",fields:[b("width","Ancho de línea","mm",.45,10,.01),b("layer","Altura de capa","mm",.2,10,.01),b("maxFlow","Flujo volumétrico máx.","mm³/s",12,1e3,.01),b("target","Velocidad deseada","mm/s",100,1e4,.01)],note:"Es una aproximación con sección rectangular. El resultado depende también de la temperatura, el material y los límites mecánicos de la impresora."},filamento:{label:"Filamento",symbol:Ut,title:"Metros de filamento",intro:"Convierte gramos a metros y estima cuántas piezas puedes imprimir con lo que te queda.",fields:[b("weight","Peso en la báscula","g",1e3),b("spool","Carrete vacío","g",0),b("diameter","Diámetro del filamento","mm",1.75,10,.1),b("density","Densidad del material","g/cm³",1.24,20,.01),b("piece","Consumo por pieza","g",65,1e5,.01),b("kgPrice","Precio del filamento","$/kg",350)],note:"Si conoces el peso neto, deja el carrete vacío en cero. La densidad inicial es un ejemplo de PLA. Usa el valor indicado por tu fabricante."}},lr=e=>Object.fromEntries(M[e].fields.map(r=>[r.key,r.value])),cr=e=>"mx3d.calc.v1."+e;function dr(e,r){return Number.isFinite(e)&&e>=r.min&&e<=r.max&&(!r.integer||Number.isInteger(e))}function sn(e){const r=lr(e);try{const t=JSON.parse(localStorage.getItem(cr(e)));for(const o of M[e].fields)dr(t?.[o.key],o)&&(r[o.key]=t[o.key])}catch{}return r}function ln(e,r){try{localStorage.setItem(cr(e),JSON.stringify(r))}catch{}}const w=(e,r,t="")=>`<div class="mx-row ${t}"><span>${e}</span><b>${r}</b></div>`,O=(e,r,t)=>w(e,q(r),t),oe=(e,r,t,o="")=>`<div class="mx-total ${o}">
  <span>${e}</span><div><strong>${r}</strong><small>${t}</small></div>
</div>`;function cn(e){const r=sr(e),t=["Cotización de impresión 3D","Cantidad de piezas · "+T(e.qty),"Precio por pieza · "+q(r.price)+" MXN","Total estimado · "+q(r.total)+" MXN"].join(`
`);return{quote:t,html:`${oe("Total estimado para "+ir(e.qty),q(r.total),"MXN")}
      <h3>Desglose por pieza</h3>
      ${O("Filamento",r.material)}
      ${O("Electricidad",r.power)}
      ${O("Desgaste de máquina",r.wear)}
      ${O("Mano de obra y extras",e.extras)}
      ${O("Costo de producción",r.cost,"mx-subtotal")}
      ${O("Recargo ("+T(e.markup)+" %)",r.cost*e.markup/100)}
      ${O("Precio por pieza",r.price,"mx-subtotal mx-emphasis")}
      <div class="mx-actions">
        <button class="mx-btn mx-main" type="button" data-copy>${R(Bt,16)} Copiar cotización</button>
        <button class="mx-btn" type="button" data-download>${R(Ge,16)} Descargar</button>
        <a class="mx-btn" href="https://wa.me/?text=${encodeURIComponent(t)}" target="_blank" rel="noopener noreferrer">${R(je,16)} WhatsApp</a>
      </div>
      <div role="status" class="mx-status"></div>`}}function dn(e){const r=on(e);return{html:`${oe(r.profit<0?"Pérdida estimada":"Ganancia estimada",q(r.profit),"MXN",r.profit<0?"mx-negative":"")}
    <h3>Pedido de ${ir(e.qty)}</h3>
    ${O("Ventas",r.revenue)}
    ${O("Producción y empaque",r.production)}
    ${O("Comisiones",r.commission)}
    ${O("Envío y otros gastos",e.shipping+e.other)}
    ${w("Margen sobre ventas",r.margin===null?"—":T(r.margin)+" %","mx-subtotal")}
    ${O("Ganancia por pieza",r.profit/e.qty)}
    ${O("Precio mínimo por pieza",r.minimum,"mx-subtotal mx-emphasis")}
    <p class="mx-hint">El precio mínimo cubre los gastos indicados. El cálculo es antes de impuestos.</p>`}}function un(e){const r=nn(e),t=r.load>100+1e-8;return{html:`${oe("Velocidad teórica máxima",T(Math.floor(r.limit*100)/100),"mm/s")}
    <h3>Flujo a ${T(e.target)} mm/s</h3>
    ${w("Flujo requerido",T(r.flow)+" mm³/s")}
    ${w("Flujo máximo",T(e.maxFlow)+" mm³/s")}
    ${w("Uso de capacidad",T(r.load)+" %","mx-subtotal")}
    <div class="mx-meter ${t?"mx-over":""}"><div style="width:${Math.min(r.load,100)}%"></div></div>
    <p class="mx-hint mx-with-icon ${t?"mx-warning":""}">${R(t?pe:Q,17)}
      ${t?"La velocidad deseada supera el límite de flujo. Reduce la velocidad, el ancho de línea o la altura de capa.":"El flujo requerido está dentro del máximo indicado."}
    </p>`}}function pn(e){const r=an(e);return{html:`${oe("Longitud disponible",T(r.meters),"m")}
    <h3>Rendimiento del rollo</h3>
    ${w("Filamento neto",T(r.net)+" g")}
    ${w("Peso por metro",T(r.massPerMeter)+" g/m")}
    ${O("Costo por metro",r.massPerMeter*e.kgPrice/1e3)}
    ${w("Consumo por pieza",T(e.piece/r.massPerMeter)+" m")}
    ${w("Piezas completas",T(r.count),"mx-subtotal mx-emphasis")}
    ${w("Filamento sobrante",T(r.leftover)+" g")}
    <p class="mx-hint">Usa el peso de la pieza con sus soportes y purgas para una estimación más precisa.</p>`}}const hn={costos:cn,ganancia:dn,velocidad:un,filamento:pn};async function mn(e,r){const t=r.querySelector(".mx-status");try{await navigator.clipboard.writeText(e),t.textContent="Cotización copiada"}catch{const o=document.createElement("textarea");o.value=e,o.readOnly=!0,o.setAttribute("aria-label","Cotización para copiar"),t.textContent="Copia el texto seleccionado",t.append(o),o.select();try{document.execCommand("copy")&&(t.textContent="Cotización copiada")}catch{}}}function fn(e){const r=document.createElement("a");r.href=URL.createObjectURL(new Blob(["\uFEFF",e],{type:"text/plain;charset=utf-8"})),r.download="cotizacion-impresion-3d.txt",document.body.append(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(r.href),15e3)}function gn(e,r="costos"){const t=Object.fromEntries(Object.keys(M).map(i=>[i,sn(i)]));e.innerHTML=`<div class="mx-tools">
    <a class="mx-back" href="#inicio">${R(Z,16)} Inicio</a>
    <h1>Calculadoras de impresión 3D</h1>
    <div class="mx-tabs" role="group" aria-label="Calculadoras">
      ${Object.entries(M).map(([i,s])=>`<button type="button" data-tool="${i}">${R(s.symbol)} ${s.label}</button>`).join("")}
    </div>
    <div class="mx-work"></div>
  </div>`;const o=e.querySelector(".mx-work"),n=e.querySelectorAll("[data-tool]");function a(i){const s=M[i],c=t[i];n.forEach(m=>m.setAttribute("aria-pressed",String(i===m.dataset.tool))),o.innerHTML=`<section class="mx-panel mx-controls">
      <div class="mx-top">
        <h2>${s.title}</h2>
        <button class="mx-link" type="button" data-reset title="Restablecer valores iniciales">${R(Be,15)} Restablecer</button>
      </div>
      <p class="mx-intro">${s.intro}</p>
      ${i==="ganancia"?`<button class="mx-link mx-import" type="button" data-import>${R(x,15)} Usar mi cotización de Costos</button>`:""}
      <div class="mx-fields">
        ${s.fields.map(m=>`<label class="mx-field"><span>${m.label}</span>
          <span class="mx-input"><input name="${m.key}" type="number" min="${m.min}" max="${m.max}"
            step="${m.integer?1:"any"}" inputmode="${m.integer?"numeric":"decimal"}"
            required value="${c[m.key]}"><span>${m.unit}</span>
          </span></label>`).join("")}
      </div>
      <p class="mx-hint mx-with-icon">${R(Wt,16)}${s.note}</p>
    </section>
    <section class="mx-panel mx-summary" aria-label="Resultados" aria-live="polite"></section>`;const l=o.querySelector(".mx-summary"),d=[...o.querySelectorAll("input")];function p(){let m="";const y={};if(d.forEach((we,Er)=>{const P=s.fields[Er],Se=we.valueAsNumber,Ne=!dr(Se,P);we.setAttribute("aria-invalid",String(Ne)),Ne&&!m&&(m=`Revisa «${P.label}». Escribe un número ${P.integer?"entero ":""}entre ${T(P.min)} y ${T(P.max)}.`),y[P.key]=Se}),!m&&i==="filamento"&&y.spool>y.weight&&(m="El carrete vacío debe pesar igual o menos que el total en la báscula.",o.querySelector("[name=spool]").setAttribute("aria-invalid","true")),m){l.innerHTML=`<p class="mx-hint mx-with-icon mx-warning">${R(pe)}${m}</p>`;return}Object.assign(c,y),ln(i,c);const{html:g,quote:N}=hn[i](c);l.innerHTML=g,l.querySelector("[data-copy]")?.addEventListener("click",()=>mn(N,l)),l.querySelector("[data-download]")?.addEventListener("click",()=>fn(N))}function h(m){for(const y of d)y.name in m&&(y.value=m[y.name]);p()}d.forEach(m=>m.addEventListener("input",p)),o.querySelector("[data-reset]").addEventListener("click",()=>h(lr(i))),o.querySelector("[data-import]")?.addEventListener("click",()=>{const m=sr(t.costos);h({unitCost:X(m.cost),sale:m.price,qty:t.costos.qty})}),p()}n.forEach(i=>i.addEventListener("click",()=>{const s=i.dataset.tool;a(s);try{Object.hasOwn(M,location.hash.slice(1))&&history.replaceState(history.state,"","#"+s)}catch{}})),a(Object.hasOwn(M,r)?r:"costos")}const v=(e,r=17)=>K(e,{width:r,height:r,"stroke-width":2,"aria-hidden":"true"}).outerHTML,H=(e,r)=>Array.from({length:e},(t,o)=>r(o)).join(""),L=(e,r,t,o,n,a)=>`<rect x="${e}" y="${r}" width="${t}" height="${o}" rx="${n}" fill="${a}"/>`,E=(e,r,t,o,n)=>`<ellipse cx="${e}" cy="${r}" rx="${t}" ry="${o}" fill="${n}"/>`,G=(e,r,t=2)=>`<path d="${e}" stroke="${r}" fill="none" stroke-width="${t}" stroke-linecap="round" stroke-linejoin="round"/>`,ie=(e,r,t,o,n=16)=>`<text x="${e}" y="${r}" text-anchor="middle" fill="${o}" font-size="${n}" font-weight="800" font-family="inherit">${t}</text>`,ur={modelo:["#efeaff","#dcd0ff","#9768ff","#6233da","#4520a4"],orientacion:["#e2f9f4","#bdece3","#4ccab7","#188a7f","#126960"],capas:["#ffefe2","#ffddc6","#ff9d59","#e4672c","#ab4218"],relleno:["#ffe8f2","#facbde","#f574a4","#cd3d7a","#97315e"],laminado:["#e3f2ff","#c4e4ff","#5fa5ff","#3176d5","#1c529f"],precio:["#fff5cc","#fce6a2","#ffc244","#ed9f17","#9b5c06"]};function pr(e,r){const[t,,o,n,a]=ur[e];let i;if(e==="modelo"){const s=(r+1)*.5,c="M0 -23 7 -8 24 -7 11 5 15 21 0 13 -15 21 -11 5 -24 -7 -7 -8 Z";i=`<g transform="translate(170 91) rotate(-11)">
      <g transform="scale(${s}) skewX(12)">
        ${H(10,l=>L(-85,-25-l,170,68,22,l<2?a:n))}
        ${L(-85,-35,170,68,22,o)}
        ${E(-62,0,9,9,a)}${E(-62,2,8,7,t)}
        <g transform="translate(14 -3)">
          <path d="${c}" fill="${n}"/><path d="${c}" fill="white" transform="translate(0 -4)"/>
        </g>
      </g>
      <g transform="translate(0 ${48*s+8})">
        ${G(`M${-85*s} -4v8m0 -4H${85*s}v-4m0 4v4`,a,1.35)}
        ${L(-32,-11,64,22,11,t)}${ie(0,5,(r+1)*25+" mm",a,13)}
      </g>
    </g>`}else if(e==="orientacion"){const s=r?"M-84 -54H84V-20H23V54H-23V-20H-84Z":"M-23 -54H23V20H84V54H-84V20H-23Z";i=`<g transform="translate(152 113)">
      <path d="M-123 61H102l54 -28H-69Z" fill="${n}" opacity=".22"/>
      ${r?`<g opacity=".85">${H(10,c=>{const l=c<5?c*11-78:34+(c-5)*11;return G("M"+l+" -23v77l28 -14v-70","#ee8e39",4)})}</g>`:""}
      ${H(34,c=>`<path d="${s}" transform="translate(${34-c} ${(c-34)*.55})" fill="${n}"/>`)}
      <path d="${s}" fill="${o}"/>
      ${r?'<path d="M-84 -54H84l34 -19H-50Z" fill="#8ae3d5"/>':'<path d="M-23 -54H23l34 -19H11ZM23 20H84l34 -19H57ZM-84 20H-23V1H-50Z" fill="#8ae3d5"/>'}
    </g>`}else if(e==="capas"){const s=[60,30,20][r];i=`${H(s,l=>{const d=l/(s-1),p=63+23*Math.sin(d*Math.PI*1.24),h=157-d*106;return E(170,h,p,p*.31,n)+E(170,h-76/s,p,p*.31,o)})}${E(170,51-76/s,47.25,14.7,"#ffbd83")}${E(170,51-76/s,37,10,a)}`}else if(e==="relleno"){const s=[36,22,12][r];i=`<g transform="translate(170 104) scale(.95 .60) rotate(30)">
      ${H(25,c=>L(-85-c*.5,-92-c*.866,194,154,24,n))}
      ${L(-97,-113,194,154,24,o)}${L(-87,-103,174,134,14,a)}
      <defs><pattern id="mx-cross" patternUnits="userSpaceOnUse" width="${s}" height="${s}">
        ${G("M0 0L"+s+" "+s+"M0 "+s+"L"+s+" 0","#ffb4d2",3.4)}
      </pattern></defs>
      ${L(-87,-103,174,134,14,"url(#mx-cross)")}
      <rect x="-91" y="-107" width="182" height="142" rx="19" fill="none" stroke="#ffddeb" stroke-width="2"/>
    </g>`}else if(e==="laminado"){const s=[1,6,12][r];i=`<g transform="translate(170 149)">
      ${H(12,c=>`<g transform="translate(0 ${-c*9}) scale(${1-c*.047})">
        ${c<s?'<path d="M-98 -2 0 28 98 -2V7L0 37 -98 7Z" fill="'+n+'"/><path d="M0 28 98 -2V7L0 37Z" fill="'+a+'"/><path d="M-98 -2 0 -32 98 -2 0 28Z" fill="'+o+'"/>':'<path d="M-98 -2 0 -32 98 -2 0 28Z" stroke="'+n+'" stroke-width="1.4" stroke-dasharray="4 4" opacity=".48" fill="none"/>'}
        ${c===s-1?G("M-82 -2 0 -27 82 -2 0 23 -82 -2 M-64 -2 0 -22 64 -2 0 18 -64 -2 M-48 -2 0 -17 48 -2 0 13 -48 -2","#c4e4ff",2.5):""}
      </g>`)}
    </g>`}else i=`<g transform="translate(140 104) rotate(-18)">
      ${E(35,0,51,70,"#2f3359")}${E(30,0,51,70,"#434671")}
      ${H(35,s=>E(32-s*2,0,39,54,s%2===0?n:o))}
      ${E(-31,0,51,70,"#2f3359")}${E(-38,0,51,70,"#494e79")}
      ${E(-38,0,40,55,"#303659")}${E(-38,0,29,41,o)}
      ${E(-38,0,15,21,a)}${E(-34,1,12,18,"#191b36")}
    </g>
    <g transform="translate(227 130) rotate(10)">
      ${L(-48,-39,96,84,12,n)}${L(-48,-44,96,84,12,"white")}
      ${ie(0,-17,[25,50,100][r]+" g",a)}
      ${G("M-31 -6H31","#ebd2a5",1.5)}
      ${ie(0,21,["$8.00","$16.00","$32.00"][r],"#252849",19)}
    </g>`;return`<svg viewBox="0 0 340 208" class="mx-diagram" aria-hidden="true">${i}</svg>`}const Pe="https://help.prusa3d.com/es/article/primera-impresion-con-prusaslicer-_1753",S=[{id:"modelo",title:"Tu primer archivo STL",summary:"Comprueba el tamaño de un llavero antes de imprimir.",intro:"El archivo STL describe la forma de la pieza. Ábrelo en tu laminador y compara las medidas en milímetros con las del diseño.",detail:"Si cambias la escala de manera uniforme, también cambian el grosor y el tamaño del orificio para la argolla. Mide ambos antes de aceptar el ajuste.",control:"Escala del llavero",options:["50 %","100 %","150 %"],start:1,captions:["La pieza de 50 mm ahora mide 25 mm de largo. El orificio también mide la mitad.","El llavero conserva sus 50 mm de largo y 20 mm de ancho.","El largo aumenta a 75 mm y el ancho a 30 mm."],question:"Un orificio de 4 mm se escala al 150 %. ¿Cuánto mide ahora?",answers:["2 mm","4 mm","6 mm"],correct:2,reason:"La escala multiplica cada medida por 1.5. Un diámetro de 4 mm pasa a 6 mm.",hint:"Multiplica el diámetro original por 150 y divide entre 100.",action:["#crear/stl","Abrir el visor STL"],source:[Pe,"Importar un modelo en PrusaSlicer"]},{id:"orientacion",title:"Orientación y soportes",summary:"Gira una pieza para reducir el material de soporte.",intro:"La impresora deposita filamento sobre la cama o sobre capas anteriores. Una zona que sobresale sin apoyo se llama voladizo.",detail:"En esta pieza con forma de T, coloca la cara más ancha sobre la cama y vuelve a laminar. Compara cuánto soporte necesita cada posición antes de elegir.",control:"Posición de la cara ancha",options:["Abajo","Arriba"],start:1,captions:["La cara ancha se apoya en la cama. El resto de la pieza crece sobre una base continua.","Los extremos sobresalen. Las columnas naranjas muestran dónde podrías necesitar soporte."],question:"¿Qué cambiarías primero para reducir los soportes en esta T?",answers:["Colocaría la cara ancha abajo","Subiría la velocidad","Aumentaría el relleno"],correct:0,reason:"Con la cara ancha abajo, los extremos descansan directamente sobre la cama.",hint:"Observa qué posición deja menos zonas en el aire.",action:["#crear/florero","Explorar un florero"],source:["https://help.prusa3d.com/es/article/material-de-soporte_1698","Soportes en PrusaSlicer"]},{id:"capas",title:"Altura de capa",summary:"Explora cómo cambia el detalle de una curva.",intro:"Cada capa añade una pequeña altura a la pieza. Las capas más delgadas suelen suavizar las curvas en el eje vertical y aumentar el tiempo de impresión.",detail:"Divide la altura del modelo entre la de cada capa para estimar cuántas necesitas. Este ejemplo usa 6 mm de altura y capas uniformes, incluida la primera.",control:"Altura de cada capa",options:["0.10 mm","0.20 mm","0.30 mm"],start:1,captions:["60 capas. Los escalones entre capas se ven menos.","30 capas. El mismo modelo usa la mitad de capas que a 0.10 mm.","20 capas. Observa los escalones más marcados en la curva."],question:"¿Cuántas capas uniformes de 0.20 mm forman una pieza de 10 mm?",answers:["20 capas","50 capas","100 capas"],correct:1,reason:"10 mm divididos entre 0.20 mm por capa dan 50 capas.",hint:"En cada milímetro caben cinco capas de 0.20 mm.",action:["#crear/florero","Crear un florero"],source:["https://help.prusa3d.com/es/article/capas-y-perimetros-_1748","Capas y perímetros en PrusaSlicer"]},{id:"relleno",title:"Paredes y relleno",summary:"Mira por dentro una pieza y cambia su densidad.",intro:"Las paredes forman el contorno de la pieza. La estructura interior, o relleno, ayuda a sostener las capas superiores.",detail:"Prueba dos densidades en el laminador sin cambiar las paredes. Compara los gramos y el tiempo. Duplicar el relleno no duplica el peso total porque el exterior sigue igual.",control:"Densidad de relleno",options:["10 %","20 %","40 %"],start:1,captions:["El patrón deja huecos grandes entre las líneas de apoyo.","Las líneas interiores se acercan. Observa que las paredes conservan su grosor.","Hay más material por dentro. Las capas superiores tienen menos distancia que cubrir entre apoyos."],question:"¿Qué se mantiene igual si solo cambias el relleno de 10 % a 40 %?",answers:["La distancia entre líneas interiores","El peso total","El grosor de las paredes"],correct:2,reason:"El grosor de las paredes se configura por separado del porcentaje de relleno.",hint:"Compara el contorno exterior de los tres dibujos.",action:["#crear/nombre","Probar con un llavero"],source:["https://help.prusa3d.com/es/article/relleno_42","Relleno en PrusaSlicer"]},{id:"laminado",title:"Vista previa del laminado",summary:"Lee los recorridos de la impresora antes de empezar.",intro:"El laminador convierte el modelo en instrucciones para tu equipo. Elige los perfiles de impresora, boquilla y filamento que correspondan a tu configuración.",detail:"Después de laminar, recorre la vista previa capa por capa. Revisa la base, los voladizos y los detalles pequeños. Anota la duración y el peso estimados para tu cotización.",control:"Recorrido por capas",options:["Primera","Mitad","Última"],start:1,captions:["La primera capa muestra la huella de la pieza sobre la cama.","A mitad del recorrido ya se distinguen las paredes escalonadas.","La última capa cierra la figura. Comprueba que aparezcan los detalles que diseñaste."],question:"¿Dónde comprobarías si una letra pequeña desapareció al laminar?",answers:["En la vista previa de capas","En el nombre del archivo","En el precio del rollo"],correct:0,reason:"La vista previa muestra los recorridos que generó el laminador para cada capa.",hint:"Busca la herramienta que te permite ver una sola capa a la vez.",action:["#crear/nombre","Diseñar un llavero"],source:[Pe,"Laminar en PrusaSlicer"]},{id:"precio",title:"De gramos a pesos",summary:"Calcula cuánto filamento consumes y arma una cotización.",intro:"Si un kilo de filamento cuesta $320 MXN, cada gramo cuesta $0.32. Multiplica ese valor por los gramos que calcula tu laminador, incluidos los soportes.",detail:"Suma electricidad, desgaste de la máquina, mano de obra y empaque. Después aplica el recargo sobre el costo. La calculadora permite ajustar esos importes para cada pedido.",control:"Filamento utilizado",options:["25 g","50 g","100 g"],start:1,captions:["25 g × $0.32 por gramo dan $8 MXN de material.","50 g × $0.32 por gramo dan $16 MXN de material.","100 g × $0.32 por gramo dan $32 MXN de material."],question:"¿Cuánto cuesta usar 75 g de un rollo de $320 MXN por kilo?",answers:["$16 MXN","$24 MXN","$32 MXN"],correct:1,reason:"75 g × $0.32 por gramo dan $24 MXN. Aún falta añadir los demás gastos.",hint:"Suma el costo de 25 g y el de 50 g en el ejemplo.",action:["#costos","Calcular una cotización"],source:["https://blog.prusa3d.com/es/calculadora-precio-impresion-3d_38905/","Costos de impresión con Prusa"]}],hr="forma.academia.v1",C=new Set;function mr(){try{const e=JSON.parse(localStorage.getItem(hr));if(Array.isArray(e))for(const r of S)e.includes(r.id)&&C.add(r.id)}catch{}}function bn(e){mr(),C.add(e);try{localStorage.setItem(hr,JSON.stringify([...C]))}catch{}}function fr(e){const[r,t]=ur[e.id];return`<div class="mx-figure" style="--la:${r};--lb:${t}">${pr(e.id,e.start)}</div>`}const Y=e=>"#aprende/"+e.id,yn=e=>String(e+1).padStart(2,"0"),ve=(e,r)=>C.has(e.id)?`<span class="mx-done">${v(J,15)} Completada</span>`:`<span>Lección ${yn(r)}</span>`,gr=()=>'<a href="#inicio">'+v(Z,16)+" Inicio</a>";function Tn(){const e=C.size,r=S.find(t=>!C.has(t.id));return`<div class="mx-learn">
    <nav class="mx-trail" aria-label="Ruta">${gr()}</nav>
    <div class="mx-learn-banner">
      <div><h1>Academia 3D</h1>
      <p>Seis lecciones interactivas para preparar y cotizar tu primera impresión con filamento.</p></div>
      <aside class="mx-progress">
        <div><b>${e} de ${S.length} lecciones</b>
          ${r?`<a href="${Y(r)}">${e?"Continuar":"Empezar"} ${v(x,15)}</a>`:v(J)}
        </div>
        <progress value="${e}" max="${S.length}" aria-label="Lecciones completadas"></progress>
      </aside>
    </div>
    <div class="mx-lessons">${S.map((t,o)=>`
      <a class="mx-lesson" href="${Y(t)}">
        ${fr(t)}
        <div class="mx-lesson-copy">
          <div class="mx-lesson-tag">${ve(t,o)} ${v(x,18)}</div>
          <h2>${t.title}</h2>
          <p>${t.summary}</p>
        </div>
      </a>`).join("")}
    </div>
  </div>`}function En(e,r){const t=S[r+1];return`<div class="mx-learn">
    <nav class="mx-trail" aria-label="Ruta">${gr()}
      ${v(qe,14)} <a href="#aprende">Academia 3D</a>
    </nav>
    <div class="mx-lesson-top">
      <div class="mx-lesson-tag" data-mark>${ve(e,r)}</div>
      <div class="mx-steps">
        ${S.map((o,n)=>`<a href="${Y(o)}" aria-label="${o.title}" title="${o.title}"
          ${o.id===e.id?'aria-current="step"':""} class="${C.has(o.id)?"mx-visited":""}">
          ${C.has(o.id)?v(Q,15):n+1}</a>`).join("")}
      </div>
    </div>
    <h1>${e.title}</h1>
    <div class="mx-study">
      <section class="mx-study-pane">
        ${fr(e)}
        <div class="mx-study-foot">
          <h2>${e.control}</h2>
          <div class="mx-variants" role="group" aria-label="${e.control}">
            ${e.options.map((o,n)=>`<button type="button" aria-pressed="${n===e.start}">${o}</button>`).join("")}
          </div>
          <p aria-live="polite" data-caption>${e.captions[e.start]}</p>
        </div>
      </section>
      <div class="mx-learn-side">
        <p>${e.intro}</p>
        <p>${e.detail}</p>
        <section class="mx-quiz">
          <h2>${e.question}</h2>
          <div class="mx-answers">
            ${e.answers.map((o,n)=>`<button type="button" data-answer="${n}">
              <span>${"ABC"[n]}</span> ${o}</button>`).join("")}
          </div>
          <div role="status" class="mx-feedback"></div>
        </section>
        <div class="mx-study-links">
          <a href="${e.action[0]}">${e.action[1]} ${v(x,15)}</a>
          <a href="${e.source[0]}" target="_blank" rel="noopener noreferrer">${e.source[1]} ${v(jt,14)}</a>
        </div>
      </div>
    </div>
    <nav class="mx-lesson-nav" aria-label="Lecciones">
      <a href="${r?Y(S[r-1]):"#aprende"}">${v(Z)} ${r?"Anterior":"Todas las lecciones"}</a>
      <a href="${t?Y(t):"#aprende"}">${t?"Siguiente lección":"Ver mi progreso"} ${v(x)}</a>
    </nav>
  </div>`}function In(e,r=""){mr();const t=S.findIndex(c=>c.id===r);if(t<0){e.innerHTML=Tn();return}const o=S[t];e.innerHTML=En(o,t);const n=e.querySelectorAll(".mx-variants button");n.forEach((c,l)=>c.addEventListener("click",()=>{n.forEach(d=>d.setAttribute("aria-pressed",String(d===c))),e.querySelector(".mx-figure").innerHTML=pr(o.id,l),e.querySelector("[data-caption]").textContent=o.captions[l]}));const a=e.querySelectorAll("[data-answer]"),i=e.querySelector(".mx-feedback");function s(c){const l=c===o.correct;if(a.forEach((d,p)=>{d.classList.toggle("mx-right",l&&p===c),d.classList.toggle("mx-wrong",!l&&p===c),d.disabled=l}),c<0){i.innerHTML="",a[0].focus();return}if(l){bn(o.id),e.querySelector("[data-mark]").innerHTML=ve(o,t);const d=e.querySelector('[aria-current="step"]');d.classList.add("mx-visited"),d.innerHTML=v(Q,15)}i.innerHTML=`<div class="${l?"mx-right":"mx-wrong"}">
        ${v(l?J:pe)}
        <span><b>${l?"¡Correcto!":"Intenta otra vez."}</b> ${l?o.reason:o.hint}</span>
      </div>
      ${l?`<button type="button">${v(Gt,14)} Repetir pregunta</button>`:""}`,i.querySelector("button")?.addEventListener("click",()=>s(-1))}a.forEach((c,l)=>c.addEventListener("click",()=>s(l))),C.has(o.id)&&s(o.correct)}const _=[["¿Cómo compro un producto?","En el catálogo, elige Filamentos, Repuestos o Creaciones. Puedes consultar precios por WhatsApp. Para los llaveros, elige el archivo STL o indica cuántas piezas quieres que imprimamos. Confirma precio, pago y entrega con el taller.","tienda","Ver catálogo","catalogo tienda comprar compra filamentos repuestos refacciones alien creaciones llaveros whatsapp"],["¿Cómo pido una impresión?","En Imprime tu modelo, elige tu archivo y revisa las medidas. Pulsa Cotizar impresión, elige material, color y cantidad y agrega la pieza al carrito. En el checkout elige la entrega. Mientras el sitio indique Modo de prueba, usa datos ficticios. Los pedidos de prueba no generan cobros ni pasan a producción.","imprime","Imprime tu modelo","tienda carrito checkout vender compra comprar pago cobro pedido pedidos precios envio comprar"],["¿Cómo añado una etiqueta NFC?","Primero personaliza tu llavero o placa. Al final de los ajustes puedes activar NFC. Mide la etiqueta, ajusta el hueco y arrastra el disco en el reverso. Puedes pegarla al terminar o insertarla durante una pausa antes de cerrar el hueco. La descarga incluye la cavidad. Si pides la impresión con NFC, la etiqueta física tiene un costo extra por pieza.","apps/llaveros","Ver llaveros y placas","nfc tag etiqueta encapsular pegar hueco"],["¿Cómo le pongo bisagras a mi modelo?","En Flexis, pulsa Abrir y elige un STL, 3MF u OBJ de hasta 24 MB. Elige un sólido cerrado. En Plano toca donde va la bisagra y gira el círculo naranja o escribe el ángulo. Revisa el movimiento antes de exportar.","crear/flexi","Abrir Flexis","flexis flexi bisagras bisagra angulo articulado girar cargar importar subir obj"],["¿Cómo descargo mi diseño?","Abre una herramienta, cambia las medidas y pulsa Descargar. Elige STL para obtener la geometría o 3MF para incluir colores de referencia. Revisa la pieza en tu laminador antes de imprimirla.","apps","Ver herramientas","descarga bajar exportar guardar stl 3mf colores descargar color archivo"],["¿Cómo convierto una foto en 3D?","Abre Foto a litofanía y sube una imagen. Las zonas oscuras tendrán mayor grosor. Es un relieve plano para ver a contraluz.","crear/litofania","Crear litofanía","imagen fotos foto litofania relieve"],["¿Cuánto cobro por una impresión?","Consulta el peso y la duración en tu laminador. Ingresa ambos datos, el costo del kilo de material y tu tarifa de electricidad en la calculadora. Agrega el tiempo de trabajo y el empaque como extras.","costos","Calcular en MXN","precio costos coste venta cotizar pesos cuanto cobro cuesta dinero vender"],["¿Dónde se guardan mis proyectos?","Mis diseños conserva los proyectos en este navegador y dispositivo. Si borras los datos del sitio perderás lo guardado. Descarga también una copia del modelo.","proyectos","Mis diseños","proyectos guardados registro cuenta datos historial recuperar diseños"],["¿Cómo empiezo a imprimir?","Prueba un llavero corto y revisa el tamaño. Abre el STL en tu laminador, selecciona tu impresora y el filamento y revisa la vista por capas. En la academia puedes practicar paso a paso.","aprende","Ir a la academia","empezar empiezo primera imprimir inicio aprendo aprender laminador capas impresora ayuda"],["¿Mis fotos se suben a internet?","Los modelos y las fotos se procesan en tu navegador. Si guardas una litofanía en Mis diseños, la foto reducida queda en tu dispositivo. Solo al guardar un STL en Mis archivos o agregarlo al carrito se sube la geometría a tu cuenta. El taller la recibe cuando confirmas el pedido.","crear/litofania","Probar con una foto","privacidad internet suben nube privado"]];function On(){return`<div class="faq"><h2>Preguntas frecuentes</h2>${_.map(([e,r,t,o])=>`<details><summary>${e} ${f("ChevronDown",18)}</summary><p>${r}</p><a class="textbutton" href="#${t}">${o}${f("ArrowRight",15)}</a></details>`).join("")}</div>`}function vn(){const e=u("#help");e.innerHTML=`<div class="chat" hidden><div class="modal-head"><h2>Ayuda de IMPRETAM</h2><button class="icon exit" aria-label="Cerrar ayuda">${f("X")}</button></div><div class="messages" aria-live="polite"><p>¿Qué quieres hacer? Puedo ayudarte a encontrar herramientas o resolver dudas del taller.</p>${_.slice(0,3).map(([a],i)=>`<button class="starter" data-q="${i}">${a}</button>`).join("")}</div><form><input placeholder="Escribe tu pregunta" aria-label="Tu pregunta" required maxlength="140"><button aria-label="Buscar respuesta">${f("Send",17)}</button></form></div>
 <button class="helper" aria-label="Ayuda">${f("MessageCircle",21)} <span>Ayuda</span></button>`;const r=u(".chat",e),t=u(".messages",e),o=u("input",r);u(".helper",e).onclick=()=>{r.hidden=!r.hidden,r.hidden||o.focus()},u(".exit",e).onclick=()=>r.hidden=!0;const n=(a,i)=>{const s=W(a).replace(/[^\p{L}\d ]/gu,"").split(/\s+/).filter(d=>d.length>2),c=i!==void 0?_[i]:_.find(d=>s.some(p=>d[4].split(" ").includes(p))),l=B.filter(d=>s.some(p=>W([d.title,d.id,d.search].join(" ")).split(" ").includes(p))).slice(0,3);t.insertAdjacentHTML("beforeend",`<div class="ask">${U(a)}</div><p>${c?c[1]:l.length?"Prueba estas herramientas.":"Prueba con «llavero», «costos» o «descargar». También puedes consultar las preguntas frecuentes."}</p>${c?`<a href="#${c[2]}">${c[3]} ↗</a>`:l.length?l.map(d=>`<a href="${d.path}">${d.title} ↗</a>`).join(""):'<a href="#preguntas">Ver preguntas frecuentes ↗</a>'}`),t.scrollTop=t.scrollHeight,o.value=""};F(".starter",e).forEach(a=>a.onclick=()=>n(a.textContent,+a.dataset.q)),u("form",r).onsubmit=a=>{a.preventDefault(),o.value.trim()&&n(o.value.trim())}}const An=""+new URL("revisar-stl-CQSAX7GZ.webp",import.meta.url).href,Ae=()=>_e(()=>import("./workshop-BPqMUgBP.js"),__vite__mapDeps([0,1,2,3,4,5]),import.meta.url),I=u("#app");function Rn(){return`<div class="finder"><form class="search" role="search">${f("Search",23)}<input id="query" type="search" autocomplete="off" placeholder="Busca llaveros, clickers, letreros…" aria-label="Buscar herramientas"><button type="button" class="photo" aria-label="Convertir foto a 3D" title="Convertir foto a 3D">${f("Camera",21)}</button></form></div>`}function wn(){const e=V("De foto a 3D",`<p>Crea una litofanía con tu foto. El relieve revela la imagen cuando recibe luz por detrás.</p><label class="uploader choose">${f("ImagePlus",32)}<b>Elige una foto o arrástrala aquí</b>JPG, PNG o WebP · hasta 24 MB<input type="file" accept="image/jpeg,image/png,image/webp"></label><p>Tu imagen se procesa en este dispositivo.</p><a href="#crear/litofania" class="textbutton">Ver un ejemplo ${f("ArrowRight",15)}</a>`),r=async t=>{try{const{openImg:o}=await Ae();o(await ze(t)),e.close()}catch(o){if(ge(o.message),!u("#photoError")){const n=document.createElement("p");n.id="photoError",e.append(n)}u("#photoError").textContent=o.message}};u("input",e).onchange=t=>r(t.target.files[0]),e.ondragover=t=>t.preventDefault(),e.ondrop=t=>{t.preventDefault(),t.stopPropagation(),r(t.dataTransfer.files[0])},e.onclose=()=>{e.ondrop=e.ondragover=e.onclose=null}}function br(e,r="todo"){let t=W(e.trim()).split(/\s+/);return B.filter(o=>(r==="todo"||o.groups.includes(r))&&t.every(n=>W([o.title,o.desc,o.search,o.id,...o.groups].join(" ")).includes(n)))}function Sn(){const e=u("#query");u(".photo").onclick=wn,e.oninput=yr,u(".search").onsubmit=r=>{r.preventDefault();const t=br(e.value,D);t.length===1&&ee(t[0].path)}}let D="todo";function yr(){const e=br(u("#query").value,D);u("#content").innerHTML=`<div class="title-row"><h2>${D==="todo"?"Todas las herramientas":re.find(t=>t[0]===D)[1]} <small>${e.length}</small></h2><select id="order" aria-label="Ordenar"><option value="pop">Populares</option><option value="az">De A a Z</option></select></div><div id="listing"></div>`;const r=()=>u("#listing").innerHTML=e.length?Ke(u("#order").value==="az"?[...e].sort((t,o)=>t.title.localeCompare(o.title,"es")):e):`<div class="empty">${f("Search",36)}<h2>No hay resultados</h2><p>Prueba otra palabra o cambia de categoría.</p><button class="btn" id="clear">Ver todo</button></div>`;u("#order").onchange=r,r(),u("#clear")&&(u("#clear").onclick=()=>ee("#apps"))}function se(e,r){D=re.some(n=>n[0]===e)?e:"todo",I.innerHTML=`<section class="wrap page list directory">
    <div class="directoryHead">
      <div>
        <h1>Herramientas <em>3D</em></h1>
        <p>Personaliza y descarga gratis en STL o 3MF. También imprimimos en México.</p>
        ${Rn()}
      </div>
      <a class="reviewShortcut" href="#revisar-stl">
        <div><strong>¿Ya tienes un STL?</strong><p>Comprueba la malla y el tamaño antes de imprimir.</p>
        <span>Revisar STL ${f("ArrowRight",16)}</span></div>
        <img src="${An}" alt="" width="540" height="360">
      </a>
    </div>
    <div class="chips" role="group" aria-label="Categorías de herramientas">${yo(D)}</div>
    <div id="content"></div>
  </section>`;const t=u(".directory .chips"),o=u("[aria-pressed=true]",t);o&&t.scrollWidth>t.clientWidth&&(t.scrollLeft=o.offsetLeft-t.offsetLeft-8),u("#query").value=r||"",Sn(),yr()}function Tr(){const e=B.filter(r=>z().includes(r.id));I.innerHTML=`<section class="wrap page"><a href="#inicio" class="back">${f("ArrowLeft",16)} Inicio</a><h1>Favoritos</h1><p class="sub">Herramientas que marcaste en este navegador.</p>${e.length?Ke(e):`<div class="empty">${f("Heart",42)}<h2>Guarda tus herramientas favoritas</h2><p>Pulsa el corazón en cualquier tarjeta para encontrarla aquí.</p><a href="#apps" class="btn">Ver herramientas</a></div>`}</section>`}let $;const Nn="https://impretam-taller-mx.impretam0.chatgpt.site/",Ln=new Set(["archivos","carrito","checkout","pedidos","pedido","taller"]);let le=0;async function Re(){const e=++le,[r,t,o]=location.hash.slice(1).split("/");if(Ln.has(r)){location.replace(Nn+location.hash);return}$?.(),$=null,u("#dialog").close(),document.body.classList.toggle("innerPage",!!r&&r!=="inicio"),ar();let n;const a=r==="revisar-stl";if(a||["crear","proyectos","imprime"].includes(r)||Object.hasOwn(ne,r)){I.textContent="Abriendo el taller…";try{n=a?await _e(()=>import("./stl-check-BWfa9qwe.js"),__vite__mapDeps([6,4,7]),import.meta.url):await Ae()}catch{e===le&&(I.textContent="No se pudo cargar el taller. Recarga la página.");return}if(e!==le)return}const{edit:i,projects:s,printPage:c,flex:l,shop:d,pickProject:p,modelPicker:h}=n||{},m=go(t);if(a)$=n.mountStlCheck(I);else if(r==="imprime")t==="revisar"?$=i(I,"stl",void 0,!0):c(I);else if(r==="crear"&&t==="flexi")$=l(I,o,ue);else if(r==="crear"&&m?.path.startsWith("#crear/"))$=i(I,t,o);else if(["costos","ganancia","velocidad","filamento"].includes(r))gn(I,r);else if(r==="aprende")In(I,t);else if(ne[r]&&Object.hasOwn(ne,r))$=d(I,r,t,{pickProject:p,modelPicker:h,term:o});else if(r==="apps")se(t);else if(r==="buscar"){let g="";try{g=decodeURIComponent(t)}catch{}se("todo",g)}else r==="proyectos"?s(I):r==="favoritos"?Tr():r==="preguntas"?I.innerHTML=`<div class="wrap page"><a href="#inicio" class="back">${f("ArrowLeft",16)} Inicio</a>${On()}</div>`:se("todo");const y=u("h1",I)?.textContent||"Taller de impresión 3D";document.title=y+" · IMPRETAM",window.scrollTo(0,0),vn()}window.addEventListener("hashchange",Re);document.addEventListener("click",e=>{const r=e.target.closest("button"),t=e.target.closest("a");if((!e.target.closest("#links,#hamb")||t)&&Ie(),t?.hash&&t.hash===location.hash){e.preventDefault(),Re();return}if(r?.matches(".chips [data-cat]")){const o=r.dataset.cat;if(D===o)return;ee("#apps/"+o)}if(r?.dataset.fav){const o=r.dataset.fav,n=new Set(z());n.has(o)?n.delete(o):n.add(o),me("fav",[...n]),r.classList.toggle("liked",n.has(o)),r.setAttribute("aria-pressed",n.has(o)),ge(n.has(o)?"Guardado en Favoritos":"Se quitó de Favoritos"),location.hash==="#favoritos"&&Tr()}});document.addEventListener("keydown",e=>{e.key==="Escape"&&(Ie(),u(".chat")&&(u(".chat").hidden=!0)),e.key==="/"&&!e.target.closest("input,textarea,dialog,[contenteditable]")&&!e.ctrlKey&&!e.metaKey&&(e.preventDefault(),u("#query")?u("#query").focus():tr())});document.addEventListener("dragover",e=>e.preventDefault());document.addEventListener("drop",async e=>{if(e.preventDefault(),!e.target.closest(".workbench")&&e.dataTransfer.files[0])try{const r=e.dataTransfer.files[0],{openProject:t,startPrint:o,openImg:n}=await Ae();if(/\.impretam$/i.test(r.name))return t(r);if(/\.(stl|3mf|obj)$/i.test(r.name))return o(r);n(await ze(r))}catch(r){ge(r.message)}});Re();export{u as $,_e as _,_t as a,go as b,Qo as c,Fn as d,U as e,zt as f,$n as g,Te as h,f as i,ee as j,k,F as l,V as m,Pn as n,me as o,Xe as p,Dn as q,fe as r,Mn as s,ge as t,ne as u,Hn as v,ze as w};
