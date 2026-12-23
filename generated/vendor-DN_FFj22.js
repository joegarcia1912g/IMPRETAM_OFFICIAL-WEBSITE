const Hn="modulepreload",Ln=function(q,D){return new URL(q,D).href},Ie={},On=function(D,j,o){let U=Promise.resolve();if(j&&j.length>0){let Y=function(S){return Promise.all(S.map(z=>Promise.resolve(z).then(tt=>({status:"fulfilled",value:tt}),tt=>({status:"rejected",reason:tt}))))};const k=document.getElementsByTagName("link"),st=document.querySelector("meta[property=csp-nonce]"),ct=st?.nonce||st?.getAttribute("nonce");U=Y(j.map(S=>{if(S=Ln(S,o),S in Ie)return;Ie[S]=!0;const z=S.endsWith(".css"),tt=z?'[rel="stylesheet"]':"";if(!!o)for(let J=k.length-1;J>=0;J--){const K=k[J];if(K.href===S&&(!z||K.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${S}"]${tt}`))return;const B=document.createElement("link");if(B.rel=z?"stylesheet":Hn,z||(B.as="script"),B.crossOrigin="",B.href=S,ct&&B.setAttribute("nonce",ct),document.head.appendChild(B),z)return new Promise((J,K)=>{B.addEventListener("load",J),B.addEventListener("error",()=>K(new Error(`Unable to preload CSS for ${S}`)))})}))}function Z(Y){const k=new Event("vite:preloadError",{cancelable:!0});if(k.payload=Y,window.dispatchEvent(k),!k.defaultPrevented)throw Y}return U.then(Y=>{for(const k of Y||[])k.status==="rejected"&&Z(k.reason);return D().catch(Z)})};/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const In={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round"};/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const De=([q,D,j])=>{const o=document.createElementNS("http://www.w3.org/2000/svg",q);return Object.keys(D).forEach(U=>{o.setAttribute(U,String(D[U]))}),j?.length&&j.forEach(U=>{const Z=De(U);o.appendChild(Z)}),o},zn=(q,D={})=>{const o={...In,...D};return De(["svg",o,q])};/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Bn=[["rect",{width:"20",height:"5",x:"2",y:"3",rx:"1"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"}],["path",{d:"M10 12h4"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Nn=[["path",{d:"m12 19-7-7 7-7"}],["path",{d:"M19 12H5"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Gn=[["path",{d:"M5 12h14"}],["path",{d:"m12 5 7 7-7 7"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const qn=[["path",{d:"M7 7h10v10"}],["path",{d:"M7 17 17 7"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Zn=[["path",{d:"M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76"}],["path",{d:"m16 9-5.5 5.5L8 12"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Jn=[["path",{d:"M12 5v16"}],["path",{d:"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Kn=[["path",{d:"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"}],["path",{d:"m3.3 7 8.7 5 8.7-5"}],["path",{d:"M12 22V12"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Qn=[["path",{d:"M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z"}],["path",{d:"m7 16.5-4.74-2.85"}],["path",{d:"m7 16.5 5-3"}],["path",{d:"M7 16.5v5.17"}],["path",{d:"M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z"}],["path",{d:"m17 16.5-5-3"}],["path",{d:"m17 16.5 4.74-2.85"}],["path",{d:"M17 16.5v5.17"}],["path",{d:"M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z"}],["path",{d:"M12 8 7.26 5.15"}],["path",{d:"m12 8 4.74-2.85"}],["path",{d:"M12 13.5V8"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Xn=[["path",{d:"M12 12h.01"}],["path",{d:"M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"}],["path",{d:"M22 13a18.15 18.15 0 0 1-20 0"}],["rect",{width:"20",height:"14",x:"2",y:"6",rx:"2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Yn=[["rect",{width:"16",height:"20",x:"4",y:"2",rx:"2"}],["line",{x1:"8",x2:"16",y1:"6",y2:"6"}],["line",{x1:"16",x2:"16",y1:"14",y2:"18"}],["path",{d:"M16 10h.01"}],["path",{d:"M12 10h.01"}],["path",{d:"M8 10h.01"}],["path",{d:"M12 14h.01"}],["path",{d:"M8 14h.01"}],["path",{d:"M12 18h.01"}],["path",{d:"M8 18h.01"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ta=[["path",{d:"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"}],["circle",{cx:"12",cy:"13",r:"3"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ea=[["path",{d:"M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"}],["circle",{cx:"7",cy:"17",r:"2"}],["path",{d:"M9 17h6"}],["circle",{cx:"17",cy:"17",r:"2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ra=[["path",{d:"M12 16v5"}],["path",{d:"M16 14.639V21"}],["path",{d:"M20 10.656V21"}],["path",{d:"m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15"}],["path",{d:"M4 18.463V21"}],["path",{d:"M8 14.656V21"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const na=[["path",{d:"M20 6 9 17l-5-5"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const aa=[["path",{d:"m6 9 6 6 6-6"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const oa=[["path",{d:"m15 18-6-6 6-6"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ia=[["path",{d:"m9 18 6-6-6-6"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const sa=[["path",{d:"m6 17 5-5-5-5"}],["path",{d:"m13 17 5-5-5-5"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ca=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"m16 9-5.5 5.5L8 12"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ua=[["circle",{cx:"12",cy:"12",r:"10"}],["line",{x1:"12",x2:"12",y1:"8",y2:"12"}],["line",{x1:"12",x2:"12.01",y1:"16",y2:"16"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const la=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"}],["path",{d:"M12 17h.01"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ha=[["rect",{width:"8",height:"4",x:"8",y:"2",rx:"1",ry:"1"}],["path",{d:"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"}],["path",{d:"M12 11h4"}],["path",{d:"M12 16h4"}],["path",{d:"M8 11h.01"}],["path",{d:"M8 16h.01"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const fa=[["path",{d:"M12 13v8"}],["path",{d:"M5 16.75A7 7 0 1 1 15.71 9h1.79a4.5 4.5 0 0 1 1.5 8.742"}],["path",{d:"m9 16 3-3 3 3"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const da=[["path",{d:"M10 2v2"}],["path",{d:"M14 2v2"}],["path",{d:"M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"}],["path",{d:"M6 2v2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const pa=[["path",{d:"M11 17h.01"}],["path",{d:"M11.496 2c.324-.016.558.292.529.615a4 4 0 0 0 4.235 4.368.713.713 0 0 1 .758.757 4 4 0 0 0 4.366 4.237c.323-.03.63.204.614.527a10 10 0 0 1-2.915 6.566A1 1 0 1 1 4.93 4.918 10 10 0 0 1 11.496 2"}],["path",{d:"M12 12h.01"}],["path",{d:"M16 16h.01"}],["path",{d:"M16 3h.01"}],["path",{d:"M21 4h.01"}],["path",{d:"M21 8h.01"}],["path",{d:"M7 14h.01"}],["path",{d:"M9 8h.01"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const va=[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ya=[["rect",{width:"20",height:"14",x:"2",y:"5",rx:"2"}],["line",{x1:"2",x2:"22",y1:"10",y2:"10"}],["path",{d:"M6 14h2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ma=[["path",{d:"M11.25 16.25h1.5L12 17z"}],["path",{d:"M16 14v.5"}],["path",{d:"M4.42 11.247A13.2 13.2 0 0 0 4 14.556C4 18.728 7.582 21 12 21s8-2.272 8-6.444a11.7 11.7 0 0 0-.493-3.309"}],["path",{d:"M8 14v.5"}],["path",{d:"M8.5 8.5c-.384 1.05-1.083 2.028-2.344 2.5-1.931.722-3.576-.297-3.656-1-.113-.994 1.177-6.53 4-7 1.923-.321 3.651.845 3.651 2.235A7.5 7.5 0 0 1 14 5.277c0-1.39 1.844-2.598 3.767-2.277 2.823.47 4.113 6.006 4 7-.08.703-1.725 1.722-3.656 1-1.261-.472-1.855-1.45-2.239-2.5"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ga=[["path",{d:"M12 15V3"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["path",{d:"m7 10 5 5 5-5"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const _a=[["path",{d:"M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21"}],["path",{d:"m5.082 11.09 8.828 8.828"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ma=[["path",{d:"M15 3h6v6"}],["path",{d:"M10 14 21 3"}],["path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ba=[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"}],["circle",{cx:"12",cy:"12",r:"3"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const wa=[["path",{d:"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{d:"M14.692 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v3.804"}],["path",{d:"M2.264 13.752 7 16.5l4.737-2.748"}],["path",{d:"M2.995 13.014A2 2 0 0 0 2 14.744v3.516a2 2 0 0 0 .996 1.73l3 1.74a2 2 0 0 0 2.008 0l3-1.74A2 2 0 0 0 12 18.26v-3.517a2 2 0 0 0-.995-1.73l-3-1.742a2 2 0 0 0-1.892-.064z"}],["path",{d:"M7 16.5V22"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Pa=[["path",{d:"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{d:"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{d:"M12 18v-6"}],["path",{d:"m9 15 3 3 3-3"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ca=[["path",{d:"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{d:"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{d:"M12 12v6"}],["path",{d:"m15 15-3-3-3 3"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const $a=[["path",{d:"M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ta=[["path",{d:"M12 5a3 3 0 1 1 3 3m-3-3a3 3 0 1 0-3 3m3-3v1M9 8a3 3 0 1 0 3 3M9 8h1m5 0a3 3 0 1 1-3 3m3-3h-1m-2 3v-1"}],["circle",{cx:"12",cy:"8",r:"2"}],["path",{d:"M12 10v12"}],["path",{d:"M12 22c4.2 0 7-1.667 7-5-4.2 0-7 1.667-7 5"}],["path",{d:"M12 22c-4.2 0-7-1.667-7-5 4.2 0 7 1.667 7 5"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const xa=[["path",{d:"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Aa=[["line",{x1:"6",x2:"10",y1:"11",y2:"11"}],["line",{x1:"8",x2:"8",y1:"9",y2:"13"}],["line",{x1:"15",x2:"15.01",y1:"12",y2:"12"}],["line",{x1:"18",x2:"18.01",y1:"10",y2:"10"}],["path",{d:"M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Sa=[["path",{d:"m12 14 4-4"}],["path",{d:"M3.34 19a10 10 0 1 1 17.32 0"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Va=[["path",{d:"M12 7v14"}],["path",{d:"M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"}],["path",{d:"M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"}],["rect",{x:"3",y:"7",width:"18",height:"4",rx:"1"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ra=[["path",{d:"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"}],["path",{d:"M22 10v6"}],["path",{d:"M6 12.5V16a6 3 0 0 0 12 0v-3.5"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ea=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2"}],["path",{d:"M3 9h18"}],["path",{d:"M3 15h18"}],["path",{d:"M9 3v18"}],["path",{d:"M15 3v18"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Fa=[["path",{d:"M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2"}],["path",{d:"M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2"}],["path",{d:"M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8"}],["path",{d:"M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ka=[["path",{d:"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Wa=[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ha=[["path",{d:"M16 5h6"}],["path",{d:"M19 2v6"}],["path",{d:"M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"}],["circle",{cx:"9",cy:"9",r:"2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const La=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2"}],["circle",{cx:"9",cy:"9",r:"2"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Oa=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"M12 16v-4"}],["path",{d:"M12 8h.01"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ia=[["path",{d:"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"}],["circle",{cx:"16.5",cy:"7.5",r:".5",fill:"currentColor"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Da=[["path",{d:"M12 12v6"}],["path",{d:"M4.077 10.615A1 1 0 0 0 5 12h14a1 1 0 0 0 .923-1.385l-3.077-7.384A2 2 0 0 0 15 2H9a2 2 0 0 0-1.846 1.23Z"}],["path",{d:"M8 20a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ja=[["path",{d:"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"}],["path",{d:"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"}],["path",{d:"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ua=[["rect",{width:"7",height:"7",x:"3",y:"3",rx:"1"}],["rect",{width:"7",height:"7",x:"14",y:"3",rx:"1"}],["rect",{width:"7",height:"7",x:"14",y:"14",rx:"1"}],["rect",{width:"7",height:"7",x:"3",y:"14",rx:"1"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const za=[["path",{d:"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"}],["path",{d:"M9 18h6"}],["path",{d:"M10 22h4"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ba=[["path",{d:"M21 12a9 9 0 1 1-6.219-8.56"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Na=[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ga=[["path",{d:"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"}],["path",{d:"M15 5.764v15"}],["path",{d:"M9 3.236v15"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const qa=[["path",{d:"M8 3H5a2 2 0 0 0-2 2v3"}],["path",{d:"M21 8V5a2 2 0 0 0-2-2h-3"}],["path",{d:"M3 16v3a2 2 0 0 0 2 2h3"}],["path",{d:"M16 21h3a2 2 0 0 0 2-2v-3"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Za=[["path",{d:"M4 5h16"}],["path",{d:"M4 12h16"}],["path",{d:"M4 19h16"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ja=[["path",{d:"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ka=[["path",{d:"M8 3v3a2 2 0 0 1-2 2H3"}],["path",{d:"M21 8h-3a2 2 0 0 1-2-2V3"}],["path",{d:"M3 16h3a2 2 0 0 1 2 2v3"}],["path",{d:"M16 21v-3a2 2 0 0 1 2-2h3"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Qa=[["path",{d:"M5 12h14"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Xa=[["path",{d:"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ya=[["path",{d:"M13.97 15.76a3 3 0 0 1 1.8-1.8l5.71-2.08a1 1 0 0 0-.1-1.8l-17-7a1 1 0 0 0-1.3 1.3l7 17a1 1 0 0 0 1.86-.04z"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const to=[["path",{d:"M12 2v20"}],["path",{d:"m15 19-3 3-3-3"}],["path",{d:"m19 9 3 3-3 3"}],["path",{d:"M2 12h20"}],["path",{d:"m5 9-3 3 3 3"}],["path",{d:"m9 5 3-3 3 3"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const eo=[["path",{d:"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"}],["path",{d:"M12 22V12"}],["polyline",{points:"3.29 7 12 12 20.71 7"}],["path",{d:"m7.5 4.27 9 5.15"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ro=[["rect",{x:"14",y:"3",width:"5",height:"18",rx:"1"}],["rect",{x:"5",y:"3",width:"5",height:"18",rx:"1"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const no=[["path",{d:"M13 7 8.7 2.7a2.41 2.41 0 0 0-3.4 0L2.7 5.3a2.41 2.41 0 0 0 0 3.4L7 13"}],["path",{d:"m8 6 2-2"}],["path",{d:"m18 16 2-2"}],["path",{d:"m17 11 4.3 4.3c.94.94.94 2.46 0 3.4l-2.6 2.6c-.94.94-2.46.94-3.4 0L11 17"}],["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}],["path",{d:"m15 5 4 4"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ao=[["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}],["path",{d:"m15 5 4 4"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const oo=[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const io=[["path",{d:"M5 12h14"}],["path",{d:"M12 5v14"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const so=[["path",{d:"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"}],["path",{d:"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"}],["rect",{x:"6",y:"14",width:"12",height:"8",rx:"1"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const co=[["rect",{width:"5",height:"5",x:"3",y:"3",rx:"1"}],["rect",{width:"5",height:"5",x:"16",y:"3",rx:"1"}],["rect",{width:"5",height:"5",x:"3",y:"16",rx:"1"}],["path",{d:"M21 16h-3a2 2 0 0 0-2 2v3"}],["path",{d:"M21 21v.01"}],["path",{d:"M12 7v3a2 2 0 0 1-2 2H7"}],["path",{d:"M3 12h.01"}],["path",{d:"M12 3h.01"}],["path",{d:"M12 16v.01"}],["path",{d:"M16 12h1"}],["path",{d:"M21 12v.01"}],["path",{d:"M12 21v-1"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const uo=[["path",{d:"M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{d:"M3 3v5h5"}],["path",{d:"M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"}],["path",{d:"M16 16h5v5"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const lo=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{d:"M3 3v5h5"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ho=[["path",{d:"M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"}],["path",{d:"m14.5 12.5 2-2"}],["path",{d:"m11.5 9.5 2-2"}],["path",{d:"m8.5 6.5 2-2"}],["path",{d:"m17.5 15.5 2-2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const fo=[["path",{d:"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"}],["path",{d:"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"}],["path",{d:"M7 3v4a1 1 0 0 0 1 1h7"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const po=[["path",{d:"M12 3v18"}],["path",{d:"m19 8 3 8a5 5 0 0 1-6 0zV7"}],["path",{d:"M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1"}],["path",{d:"m5 8 3 8a5 5 0 0 1-6 0zV7"}],["path",{d:"M7 21h10"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const vo=[["path",{d:"M3 7V5a2 2 0 0 1 2-2h2"}],["path",{d:"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{d:"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{d:"M7 21H5a2 2 0 0 1-2-2v-2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const yo=[["path",{d:"m21 21-4.34-4.34"}],["circle",{cx:"11",cy:"11",r:"8"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const mo=[["path",{d:"M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z"}],["path",{d:"M20.7 3.3 9.34 14.66"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const go=[["path",{d:"M14 17H5"}],["path",{d:"M19 7h-9"}],["circle",{cx:"17",cy:"17",r:"3"}],["circle",{cx:"7",cy:"7",r:"3"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const _o=[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"}],["path",{d:"m9 12 2 2 4-4"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Mo=[["path",{d:"m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"}],["path",{d:"M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25"}],["circle",{cx:"18",cy:"20",r:"2"}],["circle",{cx:"8",cy:"20",r:"2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const bo=[["path",{d:"M10 5H3"}],["path",{d:"M12 19H3"}],["path",{d:"M14 3v4"}],["path",{d:"M16 17v4"}],["path",{d:"M21 12h-9"}],["path",{d:"M21 19h-5"}],["path",{d:"M21 5h-7"}],["path",{d:"M8 10v4"}],["path",{d:"M8 12H3"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const wo=[["path",{d:"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"}],["path",{d:"M20 2v4"}],["path",{d:"M22 4h-4"}],["circle",{cx:"4",cy:"20",r:"2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Po=[["path",{d:"M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"}],["path",{d:"M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244"}],["path",{d:"M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Co=[["circle",{cx:"12",cy:"12",r:"4"}],["path",{d:"M12 2v2"}],["path",{d:"M12 20v2"}],["path",{d:"m4.93 4.93 1.41 1.41"}],["path",{d:"m17.66 17.66 1.41 1.41"}],["path",{d:"M2 12h2"}],["path",{d:"M20 12h2"}],["path",{d:"m6.34 17.66-1.41 1.41"}],["path",{d:"m19.07 4.93-1.41 1.41"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const $o=[["path",{d:"M10 11v6"}],["path",{d:"M14 11v6"}],["path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"}],["path",{d:"M3 6h18"}],["path",{d:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const To=[["path",{d:"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"}],["path",{d:"M12 9v4"}],["path",{d:"M12 17h.01"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const xo=[["path",{d:"M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"}],["path",{d:"M15 18H9"}],["path",{d:"M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"}],["circle",{cx:"17",cy:"18",r:"2"}],["circle",{cx:"7",cy:"18",r:"2"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ao=[["path",{d:"M12 4v16"}],["path",{d:"M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"}],["path",{d:"M9 20h6"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const So=[["path",{d:"M9 14 4 9l5-5"}],["path",{d:"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Vo=[["path",{d:"M12 3v12"}],["path",{d:"m17 8-5-5-5 5"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ro=[["circle",{cx:"12",cy:"8",r:"5"}],["path",{d:"M20 21a8 8 0 0 0-16 0"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Eo=[["path",{d:"M18 6 6 18"}],["path",{d:"m6 6 12 12"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Fo=[["circle",{cx:"11",cy:"11",r:"8"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65"}],["line",{x1:"11",x2:"11",y1:"8",y2:"14"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11"}]];/**
 * @license lucide v1.92.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ko=[["circle",{cx:"11",cy:"11",r:"8"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11"}]];var Dn=(()=>{var q=import.meta.url;return(async function(D={}){var j,o=D,U,Z,Y=new Promise((t,e)=>{U=t,Z=e}),k=typeof window=="object",st=typeof importScripts=="function",ct=typeof process=="object"&&typeof process.versions=="object"&&typeof process.versions.node=="string";if(ct){const{createRequire:t}=await On(()=>import("./__vite-browser-external-BIHI7g3E.js"),[],import.meta.url);var S=t(import.meta.url)}var z=!1;o.setup=function(){if(z)return;z=!0,o.initTBB();function t(a,s,l=(p=>p)){if(s)for(let p of s)a.push_back(l(p));return a}function e(a,s=(l=>l)){const l=[],p=a.size();for(let m=0;m<p;m++)l.push(s(a.get(m)));return l}function r(a,s=(l=>l)){const l=[],p=a.size();for(let m=0;m<p;m++){const M=a.get(m),T=M.size(),R=[];for(let P=0;P<T;P++)R.push(s(M.get(P)));l.push(R)}return l}function n(a){return a[0].length<3&&(a=[a]),t(new o.Vector2_vec2,a,s=>t(new o.Vector_vec2,s,l=>l instanceof Array?{x:l[0],y:l[1]}:l))}function i(a){for(let s=0;s<a.size();s++)a.get(s).delete();a.delete()}function c(a){return a[0]instanceof Array?{x:a[0][0],y:a[0][1]}:typeof a[0]=="number"?{x:a[0]||0,y:a[1]||0}:a[0]}function h(a){return a[0]instanceof Array?{x:a[0][0],y:a[0][1],z:a[0][2]}:typeof a[0]=="number"?{x:a[0]||0,y:a[1]||0,z:a[2]||0}:a[0]}function u(a){return a=="EvenOdd"?0:a=="NonZero"?1:a=="Negative"?3:2}function f(a){return a=="Round"?1:a=="Miter"?2:0}const d=o.CrossSection;function v(a,s="Positive"){if(a instanceof d)return a;{const l=n(a),p=new d(l,u(s));return i(l),p}}o.CrossSection.prototype.translate=function(...a){return this._Translate(c(a))},o.CrossSection.prototype.scale=function(a){return typeof a=="number"?this._Scale({x:a,y:a}):this._Scale(c([a]))},o.CrossSection.prototype.mirror=function(a){return this._Mirror(c([a]))},o.CrossSection.prototype.warp=function(a){const s=Tt(function(p){const m=W(p,"double"),M=W(p+8,"double"),T=[m,M];a(T),lt(p,T[0],"double"),lt(p+8,T[1],"double")},"vi"),l=this._Warp(s);return xt(s),l},o.CrossSection.prototype.decompose=function(){const a=this._Decompose(),s=e(a);return a.delete(),s},o.CrossSection.prototype.bounds=function(){const a=this._Bounds();return{min:["x","y"].map(s=>a.min[s]),max:["x","y"].map(s=>a.max[s])}},o.CrossSection.prototype.offset=function(a,s="Round",l=2,p=0){return this._Offset(a,f(s),l,p)},o.CrossSection.prototype.simplify=function(a=1e-6){return this._Simplify(a)},o.CrossSection.prototype.extrude=function(a,s=0,l=0,p=[1,1],m=!1){p=c([p]);const M=o._Extrude(this._ToPolygons(),a,s,l,p);return m?M.translate([0,0,-a/2]):M},o.CrossSection.prototype.revolve=function(a=0,s=360){return o._Revolve(this._ToPolygons(),a,s)},o.CrossSection.prototype.add=function(a){return this._add(v(a))},o.CrossSection.prototype.subtract=function(a){return this._subtract(v(a))},o.CrossSection.prototype.intersect=function(a){return this._intersect(v(a))},o.CrossSection.prototype.toPolygons=function(){const a=this._ToPolygons(),s=r(a,l=>[l.x,l.y]);return a.delete(),s},o.Manifold.prototype.smoothOut=function(a=60,s=0){return this._SmoothOut(a,s)},o.Manifold.prototype.warp=function(a){const s=Tt(function(m){const M=W(m,"double"),T=W(m+8,"double"),R=W(m+16,"double"),P=[M,T,R];a(P),lt(m,P[0],"double"),lt(m+8,P[1],"double"),lt(m+16,P[2],"double")},"vi"),l=this._Warp(s);xt(s);const p=l.status();if(p!=="NoError")throw new o.ManifoldError(p);return l},o.Manifold.prototype.calculateNormals=function(a,s=60){return this._CalculateNormals(a,s)},o.Manifold.prototype.setProperties=function(a,s){const l=this.numProp(),p=Tt(function(M,T,R){const P=[];for(let C=0;C<a;++C)P[C]=W(M+8*C,"double");const vt=[];for(let C=0;C<3;++C)vt[C]=W(T+8*C,"double");const yt=[];for(let C=0;C<l;++C)yt[C]=W(R+8*C,"double");s(P,vt,yt);for(let C=0;C<a;++C)lt(M+8*C,P[C],"double")},"viii"),m=this._SetProperties(a,p);return xt(p),m},o.Manifold.prototype.translate=function(...a){return this._Translate(h(a))},o.Manifold.prototype.rotate=function(a,s,l){return Array.isArray(a)?this._Rotate(...a):this._Rotate(a,s||0,l||0)},o.Manifold.prototype.scale=function(a){return typeof a=="number"?this._Scale({x:a,y:a,z:a}):this._Scale(h([a]))},o.Manifold.prototype.mirror=function(a){return this._Mirror(h([a]))},o.Manifold.prototype.trimByPlane=function(a,s=0){return this._TrimByPlane(h([a]),s)},o.Manifold.prototype.slice=function(a=0){const s=this._Slice(a),l=new d(s,u("Positive"));return i(s),l},o.Manifold.prototype.project=function(){const a=this._Project(),s=new d(a,u("Positive"));return i(a),s},o.Manifold.prototype.split=function(a){const s=this._Split(a),l=e(s);return s.delete(),l},o.Manifold.prototype.splitByPlane=function(a,s=0){const l=this._SplitByPlane(h([a]),s),p=e(l);return l.delete(),p},o.Manifold.prototype.decompose=function(){const a=this._Decompose(),s=e(a);return a.delete(),s},o.Manifold.prototype.boundingBox=function(){const a=this._boundingBox();return{min:["x","y","z"].map(s=>a.min[s]),max:["x","y","z"].map(s=>a.max[s])}};class y{constructor({numProp:s=3,triVerts:l=new Uint32Array,vertProperties:p=new Float32Array,mergeFromVert:m,mergeToVert:M,runIndex:T,runOriginalID:R,faceID:P,halfedgeTangent:vt,runTransform:yt}={}){this.numProp=s,this.triVerts=l,this.vertProperties=p,this.mergeFromVert=m,this.mergeToVert=M,this.runIndex=T,this.runOriginalID=R,this.faceID=P,this.halfedgeTangent=vt,this.runTransform=yt}get numTri(){return this.triVerts.length/3}get numVert(){return this.vertProperties.length/this.numProp}get numRun(){return this.runOriginalID.length}merge(){const{changed:s,mesh:l}=o._Merge(this);return Object.assign(this,{...l}),s}verts(s){return this.triVerts.subarray(3*s,3*(s+1))}position(s){return this.vertProperties.subarray(this.numProp*s,this.numProp*s+3)}extras(s){return this.vertProperties.subarray(this.numProp*s+3,this.numProp*(s+1))}tangent(s){return this.halfedgeTangent.subarray(4*s,4*(s+1))}transform(s){const l=new Array(16);for(const p of[0,1,2,3])for(const m of[0,1,2])l[4*p+m]=this.runTransform[12*s+3*p+m];return l[15]=1,l}}o.Mesh=y,o.Manifold.prototype.getMesh=function(a=-1){return new y(this._GetMeshJS(a))},o.ManifoldError=function(s,...l){let p="Unknown error";switch(s){case"NonFiniteVertex":p="Non-finite vertex";break;case"NotManifold":p="Not manifold";break;case"VertexOutOfBounds":p="Vertex index out of bounds";break;case"PropertiesWrongLength":p="Properties have wrong length";break;case"MissingPositionProperties":p="Less than three properties";break;case"MergeVectorsDifferentLengths":p="Merge vectors have different lengths";break;case"MergeIndexOutOfBounds":p="Merge index out of bounds";break;case"TransformWrongLength":p="Transform vector has wrong length";break;case"RunIndexWrongLength":p="Run index vector has wrong length";break;case"FaceIDWrongLength":p="Face ID vector has wrong length";case"InvalidConstruction":p="Manifold constructed with invalid parameters"}const m=Error.apply(this,[p,...l]);m.name=this.name="ManifoldError",this.message=m.message,this.stack=m.stack,this.code=s},o.ManifoldError.prototype=Object.create(Error.prototype,{constructor:{value:o.ManifoldError,writable:!0,configurable:!0}}),o.CrossSection=function(a,s="Positive"){const l=n(a),p=new d(l,u(s));return i(l),p},o.CrossSection.ofPolygons=function(a,s="Positive"){return new o.CrossSection(a,s)},o.CrossSection.square=function(...a){let s;a.length==0?s={x:1,y:1}:typeof a[0]=="number"?s={x:a[0],y:a[0]}:s=c(a);const l=a[1]||!1;return o._Square(s,l)},o.CrossSection.circle=function(a,s=0){return o._Circle(a,s)};function _(a){return function(...s){s.length==1&&(s=s[0]);const l=new o.Vector_crossSection;for(const m of s)l.push_back(v(m));const p=o["_crossSection"+a](l);return l.delete(),p}}o.CrossSection.compose=_("Compose"),o.CrossSection.union=_("UnionN"),o.CrossSection.difference=_("DifferenceN"),o.CrossSection.intersection=_("IntersectionN");function $(a,s){t(a,s,l=>l instanceof Array?{x:l[0],y:l[1]}:l)}o.CrossSection.hull=function(...a){a.length==1&&(a=a[0]);let s=new o.Vector_vec2;for(const p of a)if(p instanceof d)o._crossSectionCollectVertices(s,p);else if(p instanceof Array&&p.length==2&&typeof p[0]=="number")s.push_back({x:p[0],y:p[1]});else if(p.x)s.push_back(p);else{const M=p[0].length==2&&typeof p[0][0]=="number"||p[0].x?[p]:p;for(const T of M)$(s,T)}const l=o._crossSectionHullPoints(s);return s.delete(),l},o.CrossSection.prototype=Object.create(d.prototype),Object.defineProperty(o.CrossSection,Symbol.hasInstance,{get:()=>a=>a instanceof d});const w=o.Manifold;o.Manifold=function(a){const s=new w(a),l=s.status();if(l!=="NoError")throw new o.ManifoldError(l);return s},o.Manifold.ofMesh=function(a){return new o.Manifold(a)},o.Manifold.tetrahedron=function(){return o._Tetrahedron()},o.Manifold.cube=function(...a){let s;a.length==0?s={x:1,y:1,z:1}:typeof a[0]=="number"?s={x:a[0],y:a[0],z:a[0]}:s=h(a);const l=a[1]||!1;return o._Cube(s,l)},o.Manifold.cylinder=function(a,s,l=-1,p=0,m=!1){return o._Cylinder(a,s,l,p,m)},o.Manifold.sphere=function(a,s=0){return o._Sphere(a,s)},o.Manifold.smooth=function(a,s=[]){const l=new o.Vector_smoothness;t(l,s);const p=o._Smooth(a,l);return l.delete(),p},o.Manifold.extrude=function(a,s,l=0,p=0,m=[1,1],M=!1){return(a instanceof d?a:o.CrossSection(a,"Positive")).extrude(s,l,p,m,M)},o.Manifold.revolve=function(a,s=0,l=360){return(a instanceof d?a:o.CrossSection(a,"Positive")).revolve(s,l)},o.Manifold.reserveIDs=function(a){return o._ReserveIDs(a)},o.Manifold.compose=function(a){const s=new o.Vector_manifold;t(s,a);const l=o._manifoldCompose(s);return s.delete(),l};function O(a){return function(...s){s.length==1&&(s=s[0]);const l=new o.Vector_manifold;for(const m of s)l.push_back(m);const p=o["_manifold"+a+"N"](l);return l.delete(),p}}o.Manifold.union=O("Union"),o.Manifold.difference=O("Difference"),o.Manifold.intersection=O("Intersection"),o.Manifold.levelSet=function(a,s,l,p=0,m=-1){const M={min:{x:s.min[0],y:s.min[1],z:s.min[2]},max:{x:s.max[0],y:s.max[1],z:s.max[2]}},T=Tt(function(P){const vt=W(P,"double"),yt=W(P+8,"double"),C=W(P+16,"double");return a([vt,yt,C])},"di"),R=o._LevelSet(T,M,l,p,m);return xt(T),R};function I(a,s){t(a,s,l=>l instanceof Array?{x:l[0],y:l[1],z:l[2]}:l)}o.Manifold.hull=function(...a){a.length==1&&(a=a[0]);let s=new o.Vector_vec3;for(const p of a)p instanceof w?o._manifoldCollectVertices(s,p):p instanceof Array&&p.length==3&&typeof p[0]=="number"?s.push_back({x:p[0],y:p[1],z:p[2]}):p.x?s.push_back(p):I(s,p);const l=o._manifoldHullPoints(s);return s.delete(),l},o.Manifold.prototype=Object.create(w.prototype),Object.defineProperty(o.Manifold,Symbol.hasInstance,{get:()=>a=>a instanceof w}),o.triangulate=function(a,s=-1,l=!0){const p=n(a),m=e(o._Triangulate(p,s,l),M=>[M[0],M[1],M[2]]);return i(p),m}};var tt=Object.assign({},o),E="";function B(t){return o.locateFile?o.locateFile(t,E):E+t}var J,K;if(ct){var oe=S("fs"),ie=S("path");E=S("url").fileURLToPath(new URL(""+new URL("manifold-B8h_vZ5O.js",import.meta.url).href,import.meta.url)),K=t=>{t=Rt(t)?new URL(t):ie.normalize(t);var e=oe.readFileSync(t);return e},J=(t,e=!0)=>(t=Rt(t)?new URL(t):ie.normalize(t),new Promise((r,n)=>{oe.readFile(t,e?void 0:"utf8",(i,c)=>{i?n(i):r(e?c.buffer:c)})})),!o.thisProgram&&process.argv.length>1&&process.argv[1].replace(/\\/g,"/"),process.argv.slice(2)}else(k||st)&&(st?E=self.location.href:typeof document<"u"&&document.currentScript&&(E=document.currentScript.src),q&&(E=q),E.startsWith("blob:")?E="":E=E.substr(0,E.replace(/[?#].*/,"").lastIndexOf("/")+1),st&&(K=t=>{var e=new XMLHttpRequest;return e.open("GET",t,!1),e.responseType="arraybuffer",e.send(null),new Uint8Array(e.response)}),J=t=>Rt(t)?new Promise((e,r)=>{var n=new XMLHttpRequest;n.open("GET",t,!0),n.responseType="arraybuffer",n.onload=()=>{(n.status==200||n.status==0&&n.response)&&r(n.response),e(n.status)},n.onerror=e,n.send(null)}):fetch(t,{credentials:"same-origin"}).then(e=>e.ok?e.arrayBuffer():Promise.reject(new Error(e.status+" : "+e.url))));o.print||console.log.bind(console);var mt=o.printErr||console.error.bind(console);Object.assign(o,tt),tt=null,o.arguments&&o.arguments,o.thisProgram&&o.thisProgram,o.quit&&o.quit;var gt;o.wasmBinary&&(gt=o.wasmBinary);var At,se=!1,F,V,et,_t,rt,b,St,Vt;function ce(){var t=At.buffer;o.HEAP8=F=new Int8Array(t),o.HEAP16=et=new Int16Array(t),o.HEAPU8=V=new Uint8Array(t),o.HEAPU16=_t=new Uint16Array(t),o.HEAP32=rt=new Int32Array(t),o.HEAPU32=b=new Uint32Array(t),o.HEAPF32=St=new Float32Array(t),o.HEAPF64=Vt=new Float64Array(t)}var ue=[],le=[],he=[];function je(){if(o.preRun)for(typeof o.preRun=="function"&&(o.preRun=[o.preRun]);o.preRun.length;)Be(o.preRun.shift());zt(ue)}function Ue(){zt(le)}function ze(){if(o.postRun)for(typeof o.postRun=="function"&&(o.postRun=[o.postRun]);o.postRun.length;)Ge(o.postRun.shift());zt(he)}function Be(t){ue.unshift(t)}function Ne(t){le.unshift(t)}function Ge(t){he.unshift(t)}var nt=0,Mt=null;function qe(t){nt++,o.monitorRunDependencies?.(nt)}function Ze(t){if(nt--,o.monitorRunDependencies?.(nt),nt==0&&Mt){var e=Mt;Mt=null,e()}}function ut(t){o.onAbort?.(t),t="Aborted("+t+")",mt(t),se=!0,t+=". Build with -sASSERTIONS for more info.";var e=new WebAssembly.RuntimeError(t);throw Z(e),e}var Je="data:application/octet-stream;base64,",fe=t=>t.startsWith(Je),Rt=t=>t.startsWith("file://");function Ke(){if(o.locateFile){var t="manifold.wasm";return fe(t)?t:B(t)}return new URL(""+new URL("manifold-D9yvTBHx.wasm",import.meta.url).href,import.meta.url).href}var Et;function de(t){if(t==Et&&gt)return new Uint8Array(gt);if(K)return K(t);throw"both async and sync fetching of the wasm failed"}function Qe(t){return gt?Promise.resolve().then(()=>de(t)):J(t).then(e=>new Uint8Array(e),()=>de(t))}function pe(t,e,r){return Qe(t).then(n=>WebAssembly.instantiate(n,e)).then(r,n=>{mt(`failed to asynchronously prepare wasm: ${n}`),ut(n)})}function Xe(t,e,r,n){return!t&&typeof WebAssembly.instantiateStreaming=="function"&&!fe(e)&&!Rt(e)&&!ct&&typeof fetch=="function"?fetch(e,{credentials:"same-origin"}).then(i=>{var c=WebAssembly.instantiateStreaming(i,r);return c.then(n,function(h){return mt(`wasm streaming compile failed: ${h}`),mt("falling back to ArrayBuffer instantiation"),pe(e,r,n)})}):pe(e,r,n)}function Ye(){return{a:kn}}function tr(){var t=Ye();function e(n,i){return L=n.exports,L=Wn(L),At=L.J,ce(),pt=L.M,Ne(L.K),Ze(),L}qe();function r(n){e(n.instance)}if(o.instantiateWasm)try{return o.instantiateWasm(t,e)}catch(n){mt(`Module.instantiateWasm callback failed with error: ${n}`),Z(n)}return Et||(Et=Ke()),Xe(gt,Et,t,r).catch(Z),{}}var zt=t=>{for(;t.length>0;)t.shift()(o)};function W(t,e="i8"){switch(e.endsWith("*")&&(e="*"),e){case"i1":return F[t>>>0];case"i8":return F[t>>>0];case"i16":return et[t>>>1>>>0];case"i32":return rt[t>>>2>>>0];case"i64":ut("to do getValue(i64) use WASM_BIGINT");case"float":return St[t>>>2>>>0];case"double":return Vt[t>>>3>>>0];case"*":return b[t>>>2>>>0];default:ut(`invalid type for getValue: ${e}`)}}o.noExitRuntime;function lt(t,e,r="i8"){switch(r.endsWith("*")&&(r="*"),r){case"i1":F[t>>>0]=e;break;case"i8":F[t>>>0]=e;break;case"i16":et[t>>>1>>>0]=e;break;case"i32":rt[t>>>2>>>0]=e;break;case"i64":ut("to do setValue(i64) use WASM_BIGINT");case"float":St[t>>>2>>>0]=e;break;case"double":Vt[t>>>3>>>0]=e;break;case"*":b[t>>>2>>>0]=e;break;default:ut(`invalid type for setValue: ${r}`)}}class er{constructor(e){this.excPtr=e,this.ptr=e-24}set_type(e){b[this.ptr+4>>>2>>>0]=e}get_type(){return b[this.ptr+4>>>2>>>0]}set_destructor(e){b[this.ptr+8>>>2>>>0]=e}get_destructor(){return b[this.ptr+8>>>2>>>0]}set_caught(e){e=e?1:0,F[this.ptr+12>>>0]=e}get_caught(){return F[this.ptr+12>>>0]!=0}set_rethrown(e){e=e?1:0,F[this.ptr+13>>>0]=e}get_rethrown(){return F[this.ptr+13>>>0]!=0}init(e,r){this.set_adjusted_ptr(0),this.set_type(e),this.set_destructor(r)}set_adjusted_ptr(e){b[this.ptr+16>>>2>>>0]=e}get_adjusted_ptr(){return b[this.ptr+16>>>2>>>0]}get_exception_ptr(){var e=Le(this.get_type());if(e)return b[this.excPtr>>>2>>>0];var r=this.get_adjusted_ptr();return r!==0?r:this.excPtr}}var ve=0;function rr(t,e,r){t>>>=0,e>>>=0,r>>>=0;var n=new er(t);throw n.init(e,r),ve=t,ve}var nr=()=>{ut("")},Ft={},Bt=t=>{for(;t.length;){var e=t.pop(),r=t.pop();r(e)}};function bt(t){return this.fromWireType(b[t>>>2>>>0])}var ht={},at={},kt={},ye,Wt=t=>{throw new ye(t)},ot=(t,e,r)=>{t.forEach(function(u){kt[u]=e});function n(u){var f=r(u);f.length!==t.length&&Wt("Mismatched type converter count");for(var d=0;d<t.length;++d)N(t[d],f[d])}var i=new Array(e.length),c=[],h=0;e.forEach((u,f)=>{at.hasOwnProperty(u)?i[f]=at[u]:(c.push(u),ht.hasOwnProperty(u)||(ht[u]=[]),ht[u].push(()=>{i[f]=at[u],++h,h===c.length&&n(i)}))}),c.length===0&&n(i)},ar=function(t){t>>>=0;var e=Ft[t];delete Ft[t];var r=e.rawConstructor,n=e.rawDestructor,i=e.fields,c=i.map(h=>h.getterReturnType).concat(i.map(h=>h.setterArgumentType));ot([t],c,h=>{var u={};return i.forEach((f,d)=>{var v=f.fieldName,y=h[d],_=f.getter,$=f.getterContext,w=h[d+i.length],O=f.setter,I=f.setterContext;u[v]={read:a=>y.fromWireType(_($,a)),write:(a,s)=>{var l=[];O(I,a,w.toWireType(l,s)),Bt(l)}}}),[{name:e.name,fromWireType:f=>{var d={};for(var v in u)d[v]=u[v].read(f);return n(f),d},toWireType:(f,d)=>{for(var v in u)if(!(v in d))throw new TypeError(`Missing field: "${v}"`);var y=r();for(v in u)u[v].write(y,d[v]);return f!==null&&f.push(n,y),y},argPackAdvance:G,readValueFromPointer:bt,destructorFunction:n}]})};function or(t,e,r,n,i){}var ir=()=>{for(var t=new Array(256),e=0;e<256;++e)t[e]=String.fromCharCode(e);me=t},me,A=t=>{for(var e="",r=t;V[r>>>0];)e+=me[V[r++>>>0]];return e},ft,g=t=>{throw new ft(t)};function sr(t,e,r={}){var n=e.name;if(t||g(`type "${n}" must have a positive integer typeid pointer`),at.hasOwnProperty(t)){if(r.ignoreDuplicateRegistrations)return;g(`Cannot register type '${n}' twice`)}if(at[t]=e,delete kt[t],ht.hasOwnProperty(t)){var i=ht[t];delete ht[t],i.forEach(c=>c())}}function N(t,e,r={}){if(!("argPackAdvance"in e))throw new TypeError("registerType registeredInstance requires argPackAdvance");return sr(t,e,r)}var G=8;function cr(t,e,r,n){t>>>=0,e>>>=0,e=A(e),N(t,{name:e,fromWireType:function(i){return!!i},toWireType:function(i,c){return c?r:n},argPackAdvance:G,readValueFromPointer:function(i){return this.fromWireType(V[i>>>0])},destructorFunction:null})}var ur=t=>({count:t.count,deleteScheduled:t.deleteScheduled,preservePointerOnDelete:t.preservePointerOnDelete,ptr:t.ptr,ptrType:t.ptrType,smartPtr:t.smartPtr,smartPtrType:t.smartPtrType}),Nt=t=>{function e(r){return r.$$.ptrType.registeredClass.name}g(e(t)+" instance already deleted")},Gt=!1,ge=t=>{},lr=t=>{t.smartPtr?t.smartPtrType.rawDestructor(t.smartPtr):t.ptrType.registeredClass.rawDestructor(t.ptr)},_e=t=>{t.count.value-=1;var e=t.count.value===0;e&&lr(t)},Me=(t,e,r)=>{if(e===r)return t;if(r.baseClass===void 0)return null;var n=Me(t,e,r.baseClass);return n===null?null:r.downcast(n)},be={},hr=()=>Object.keys(Ct).length,fr=()=>{var t=[];for(var e in Ct)Ct.hasOwnProperty(e)&&t.push(Ct[e]);return t},wt=[],qt=()=>{for(;wt.length;){var t=wt.pop();t.$$.deleteScheduled=!1,t.delete()}},Pt,dr=t=>{Pt=t,wt.length&&Pt&&Pt(qt)},pr=()=>{o.getInheritedInstanceCount=hr,o.getLiveInheritedInstances=fr,o.flushPendingDeletes=qt,o.setDelayFunction=dr},Ct={},vr=(t,e)=>{for(e===void 0&&g("ptr should not be undefined");t.baseClass;)e=t.upcast(e),t=t.baseClass;return e},yr=(t,e)=>(e=vr(t,e),Ct[e]),Ht=(t,e)=>{(!e.ptrType||!e.ptr)&&Wt("makeClassHandle requires ptr and ptrType");var r=!!e.smartPtrType,n=!!e.smartPtr;return r!==n&&Wt("Both smartPtrType and smartPtr must be specified"),e.count={value:1},$t(Object.create(t,{$$:{value:e,writable:!0}}))};function mr(t){var e=this.getPointee(t);if(!e)return this.destructor(t),null;var r=yr(this.registeredClass,e);if(r!==void 0){if(r.$$.count.value===0)return r.$$.ptr=e,r.$$.smartPtr=t,r.clone();var n=r.clone();return this.destructor(t),n}function i(){return this.isSmartPointer?Ht(this.registeredClass.instancePrototype,{ptrType:this.pointeeType,ptr:e,smartPtrType:this,smartPtr:t}):Ht(this.registeredClass.instancePrototype,{ptrType:this,ptr:t})}var c=this.registeredClass.getActualType(e),h=be[c];if(!h)return i.call(this);var u;this.isConst?u=h.constPointerType:u=h.pointerType;var f=Me(e,this.registeredClass,u.registeredClass);return f===null?i.call(this):this.isSmartPointer?Ht(u.registeredClass.instancePrototype,{ptrType:u,ptr:f,smartPtrType:this,smartPtr:t}):Ht(u.registeredClass.instancePrototype,{ptrType:u,ptr:f})}var $t=t=>typeof FinalizationRegistry>"u"?($t=e=>e,t):(Gt=new FinalizationRegistry(e=>{_e(e.$$)}),$t=e=>{var r=e.$$,n=!!r.smartPtr;if(n){var i={$$:r};Gt.register(e,i,e)}return e},ge=e=>Gt.unregister(e),$t(t)),gr=()=>{Object.assign(Lt.prototype,{isAliasOf(t){if(!(this instanceof Lt)||!(t instanceof Lt))return!1;var e=this.$$.ptrType.registeredClass,r=this.$$.ptr;t.$$=t.$$;for(var n=t.$$.ptrType.registeredClass,i=t.$$.ptr;e.baseClass;)r=e.upcast(r),e=e.baseClass;for(;n.baseClass;)i=n.upcast(i),n=n.baseClass;return e===n&&r===i},clone(){if(this.$$.ptr||Nt(this),this.$$.preservePointerOnDelete)return this.$$.count.value+=1,this;var t=$t(Object.create(Object.getPrototypeOf(this),{$$:{value:ur(this.$$)}}));return t.$$.count.value+=1,t.$$.deleteScheduled=!1,t},delete(){this.$$.ptr||Nt(this),this.$$.deleteScheduled&&!this.$$.preservePointerOnDelete&&g("Object already scheduled for deletion"),ge(this),_e(this.$$),this.$$.preservePointerOnDelete||(this.$$.smartPtr=void 0,this.$$.ptr=void 0)},isDeleted(){return!this.$$.ptr},deleteLater(){return this.$$.ptr||Nt(this),this.$$.deleteScheduled&&!this.$$.preservePointerOnDelete&&g("Object already scheduled for deletion"),wt.push(this),wt.length===1&&Pt&&Pt(qt),this.$$.deleteScheduled=!0,this}})};function Lt(){}var dt=(t,e)=>Object.defineProperty(e,"name",{value:t}),we=(t,e,r)=>{if(t[e].overloadTable===void 0){var n=t[e];t[e]=function(...i){return t[e].overloadTable.hasOwnProperty(i.length)||g(`Function '${r}' called with an invalid number of arguments (${i.length}) - expects one of (${t[e].overloadTable})!`),t[e].overloadTable[i.length].apply(this,i)},t[e].overloadTable=[],t[e].overloadTable[n.argCount]=n}},Zt=(t,e,r)=>{o.hasOwnProperty(t)?((r===void 0||o[t].overloadTable!==void 0&&o[t].overloadTable[r]!==void 0)&&g(`Cannot register public name '${t}' twice`),we(o,t,t),o.hasOwnProperty(r)&&g(`Cannot register multiple overloads of a function with the same number of arguments (${r})!`),o[t].overloadTable[r]=e):(o[t]=e,r!==void 0&&(o[t].numArguments=r))},_r=48,Mr=57,br=t=>{if(t===void 0)return"_unknown";t=t.replace(/[^a-zA-Z0-9_]/g,"$");var e=t.charCodeAt(0);return e>=_r&&e<=Mr?`_${t}`:t};function wr(t,e,r,n,i,c,h,u){this.name=t,this.constructor=e,this.instancePrototype=r,this.rawDestructor=n,this.baseClass=i,this.getActualType=c,this.upcast=h,this.downcast=u,this.pureVirtualFunctions=[]}var Jt=(t,e,r)=>{for(;e!==r;)e.upcast||g(`Expected null or instance of ${r.name}, got an instance of ${e.name}`),t=e.upcast(t),e=e.baseClass;return t};function Pr(t,e){if(e===null)return this.isReference&&g(`null is not a valid ${this.name}`),0;e.$$||g(`Cannot pass "${te(e)}" as a ${this.name}`),e.$$.ptr||g(`Cannot pass deleted object as a pointer of type ${this.name}`);var r=e.$$.ptrType.registeredClass,n=Jt(e.$$.ptr,r,this.registeredClass);return n}function Cr(t,e){var r;if(e===null)return this.isReference&&g(`null is not a valid ${this.name}`),this.isSmartPointer?(r=this.rawConstructor(),t!==null&&t.push(this.rawDestructor,r),r):0;(!e||!e.$$)&&g(`Cannot pass "${te(e)}" as a ${this.name}`),e.$$.ptr||g(`Cannot pass deleted object as a pointer of type ${this.name}`),!this.isConst&&e.$$.ptrType.isConst&&g(`Cannot convert argument of type ${e.$$.smartPtrType?e.$$.smartPtrType.name:e.$$.ptrType.name} to parameter type ${this.name}`);var n=e.$$.ptrType.registeredClass;if(r=Jt(e.$$.ptr,n,this.registeredClass),this.isSmartPointer)switch(e.$$.smartPtr===void 0&&g("Passing raw pointer to smart pointer is illegal"),this.sharingPolicy){case 0:e.$$.smartPtrType===this?r=e.$$.smartPtr:g(`Cannot convert argument of type ${e.$$.smartPtrType?e.$$.smartPtrType.name:e.$$.ptrType.name} to parameter type ${this.name}`);break;case 1:r=e.$$.smartPtr;break;case 2:if(e.$$.smartPtrType===this)r=e.$$.smartPtr;else{var i=e.clone();r=this.rawShare(r,x.toHandle(()=>i.delete())),t!==null&&t.push(this.rawDestructor,r)}break;default:g("Unsupporting sharing policy")}return r}function $r(t,e){if(e===null)return this.isReference&&g(`null is not a valid ${this.name}`),0;e.$$||g(`Cannot pass "${te(e)}" as a ${this.name}`),e.$$.ptr||g(`Cannot pass deleted object as a pointer of type ${this.name}`),e.$$.ptrType.isConst&&g(`Cannot convert argument of type ${e.$$.ptrType.name} to parameter type ${this.name}`);var r=e.$$.ptrType.registeredClass,n=Jt(e.$$.ptr,r,this.registeredClass);return n}var Tr=()=>{Object.assign(Ot.prototype,{getPointee(t){return this.rawGetPointee&&(t=this.rawGetPointee(t)),t},destructor(t){this.rawDestructor?.(t)},argPackAdvance:G,readValueFromPointer:bt,fromWireType:mr})};function Ot(t,e,r,n,i,c,h,u,f,d,v){this.name=t,this.registeredClass=e,this.isReference=r,this.isConst=n,this.isSmartPointer=i,this.pointeeType=c,this.sharingPolicy=h,this.rawGetPointee=u,this.rawConstructor=f,this.rawShare=d,this.rawDestructor=v,!i&&e.baseClass===void 0?n?(this.toWireType=Pr,this.destructorFunction=null):(this.toWireType=$r,this.destructorFunction=null):this.toWireType=Cr}var Pe=(t,e,r)=>{o.hasOwnProperty(t)||Wt("Replacing nonexistent public symbol"),o[t].overloadTable!==void 0&&r!==void 0?o[t].overloadTable[r]=e:(o[t]=e,o[t].argCount=r)},xr=(t,e,r)=>{t=t.replace(/p/g,"i");var n=o["dynCall_"+t];return n(e,...r)},pt,It=t=>pt.get(t),Ar=(t,e,r=[])=>{if(t.includes("j"))return xr(t,e,r);var n=It(e)(...r);return t[0]=="p"?n>>>0:n},Ce=(t,e)=>(...r)=>Ar(t,e,r),H=(t,e)=>{t=A(t);function r(){return t.includes("j")||t.includes("p")?Ce(t,e):It(e)}var n=r();return typeof n!="function"&&g(`unknown function pointer with signature ${t}: ${e}`),n},Sr=(t,e)=>{var r=dt(e,function(n){this.name=e,this.message=n;var i=new Error(n).stack;i!==void 0&&(this.stack=this.toString()+`
`+i.replace(/^Error(:[^\n]*)?\n/,""))});return r.prototype=Object.create(t.prototype),r.prototype.constructor=r,r.prototype.toString=function(){return this.message===void 0?this.name:`${this.name}: ${this.message}`},r},$e,Te=t=>{var e=He(t),r=A(e);return X(e),r},Dt=(t,e)=>{var r=[],n={};function i(c){if(!n[c]&&!at[c]){if(kt[c]){kt[c].forEach(i);return}r.push(c),n[c]=!0}}throw e.forEach(i),new $e(`${t}: `+r.map(Te).join([", "]))};function Vr(t,e,r,n,i,c,h,u,f,d,v,y,_){t>>>=0,e>>>=0,r>>>=0,n>>>=0,i>>>=0,c>>>=0,h>>>=0,u>>>=0,f>>>=0,d>>>=0,v>>>=0,y>>>=0,_>>>=0,v=A(v),c=H(i,c),u&&(u=H(h,u)),d&&(d=H(f,d)),_=H(y,_);var $=br(v);Zt($,function(){Dt(`Cannot construct ${v} due to unbound types`,[n])}),ot([t,e,r],n?[n]:[],w=>{var T;w=w[0];var O,I;n?(O=w.registeredClass,I=O.instancePrototype):I=Lt.prototype;var a=dt(v,function(...R){if(Object.getPrototypeOf(this)!==s)throw new ft("Use 'new' to construct "+v);if(l.constructor_body===void 0)throw new ft(v+" has no accessible constructor");var P=l.constructor_body[R.length];if(P===void 0)throw new ft(`Tried to invoke ctor of ${v} with invalid number of parameters (${R.length}) - expected (${Object.keys(l.constructor_body).toString()}) parameters instead!`);return P.apply(this,R)}),s=Object.create(I,{constructor:{value:a}});a.prototype=s;var l=new wr(v,a,s,_,O,c,u,d);l.baseClass&&((T=l.baseClass).__derivedClasses??(T.__derivedClasses=[]),l.baseClass.__derivedClasses.push(l));var p=new Ot(v,l,!0,!1,!1),m=new Ot(v+"*",l,!1,!1,!1),M=new Ot(v+" const*",l,!1,!0,!1);return be[t]={pointerType:m,constPointerType:M},Pe($,a),[p,m,M]})}var Kt=(t,e)=>{for(var r=[],n=0;n<t;n++)r.push(b[e+n*4>>>2>>>0]);return r};function xe(t){for(var e=1;e<t.length;++e)if(t[e]!==null&&t[e].destructorFunction===void 0)return!0;return!1}function Ae(t,e){if(!(t instanceof Function))throw new TypeError(`new_ called with constructor type ${typeof t} which is not a function`);var r=dt(t.name||"unknownFunctionName",function(){});r.prototype=t.prototype;var n=new r,i=t.apply(n,e);return i instanceof Object?i:n}function Rr(t,e,r,n){for(var i=xe(t),c=t.length,h="",u="",f=0;f<c-2;++f)h+=(f!==0?", ":"")+"arg"+f,u+=(f!==0?", ":"")+"arg"+f+"Wired";var d=`
        return function (${h}) {
        if (arguments.length !== ${c-2}) {
          throwBindingError('function ' + humanName + ' called with ' + arguments.length + ' arguments, expected ${c-2}');
        }`;i&&(d+=`var destructors = [];
`);var v=i?"destructors":"null",y=["humanName","throwBindingError","invoker","fn","runDestructors","retType","classParam"];e&&(d+="var thisWired = classParam['toWireType']("+v+`, this);
`);for(var f=0;f<c-2;++f)d+="var arg"+f+"Wired = argType"+f+"['toWireType']("+v+", arg"+f+`);
`,y.push("argType"+f);if(e&&(u="thisWired"+(u.length>0?", ":"")+u),d+=(r||n?"var rv = ":"")+"invoker(fn"+(u.length>0?", ":"")+u+`);
`,i)d+=`runDestructors(destructors);
`;else for(var f=e?1:2;f<t.length;++f){var _=f===1?"thisWired":"arg"+(f-2)+"Wired";t[f].destructorFunction!==null&&(d+=`${_}_dtor(${_});
`,y.push(`${_}_dtor`))}return r&&(d+=`var ret = retType['fromWireType'](rv);
return ret;
`),d+=`}
`,[y,d]}function Qt(t,e,r,n,i,c){var h=e.length;h<2&&g("argTypes array size mismatch! Must at least get return value and 'this' types!");for(var u=e[1]!==null&&r!==null,f=xe(e),d=e[0].name!=="void",v=[t,g,n,i,Bt,e[0],e[1]],y=0;y<h-2;++y)v.push(e[y+2]);if(!f)for(var y=u?1:2;y<e.length;++y)e[y].destructorFunction!==null&&v.push(e[y].destructorFunction);let[_,$]=Rr(e,u,d,c);_.push($);var w=Ae(Function,_)(...v);return dt(t,w)}var Er=function(t,e,r,n,i,c){t>>>=0,r>>>=0,n>>>=0,i>>>=0,c>>>=0;var h=Kt(e,r);i=H(n,i),ot([],[t],u=>{u=u[0];var f=`constructor ${u.name}`;if(u.registeredClass.constructor_body===void 0&&(u.registeredClass.constructor_body=[]),u.registeredClass.constructor_body[e-1]!==void 0)throw new ft(`Cannot register multiple constructors with identical number of parameters (${e-1}) for class '${u.name}'! Overload resolution is currently only performed using the parameter count, not actual type info!`);return u.registeredClass.constructor_body[e-1]=()=>{Dt(`Cannot construct ${u.name} due to unbound types`,h)},ot([],h,d=>(d.splice(1,0,null),u.registeredClass.constructor_body[e-1]=Qt(f,d,null,i,c),[])),[]})},Se=t=>{t=t.trim();const e=t.indexOf("(");return e!==-1?t.substr(0,e):t},Fr=function(t,e,r,n,i,c,h,u,f){t>>>=0,e>>>=0,n>>>=0,i>>>=0,c>>>=0,h>>>=0;var d=Kt(r,n);e=A(e),e=Se(e),c=H(i,c),ot([],[t],v=>{v=v[0];var y=`${v.name}.${e}`;e.startsWith("@@")&&(e=Symbol[e.substring(2)]),u&&v.registeredClass.pureVirtualFunctions.push(e);function _(){Dt(`Cannot call ${y} due to unbound types`,d)}var $=v.registeredClass.instancePrototype,w=$[e];return w===void 0||w.overloadTable===void 0&&w.className!==v.name&&w.argCount===r-2?(_.argCount=r-2,_.className=v.name,$[e]=_):(we($,e,y),$[e].overloadTable[r-2]=_),ot([],d,O=>{var I=Qt(y,O,v,c,h,f);return $[e].overloadTable===void 0?(I.argCount=r-2,$[e]=I):$[e].overloadTable[r-2]=I,[]}),[]})},Xt=[],Q=[];function Yt(t){t>>>=0,t>9&&--Q[t+1]===0&&(Q[t]=void 0,Xt.push(t))}var kr=()=>Q.length/2-5-Xt.length,Wr=()=>{Q.push(0,1,void 0,1,null,1,!0,1,!1,1),o.count_emval_handles=kr},x={toValue:t=>(t||g("Cannot use deleted val. handle = "+t),Q[t]),toHandle:t=>{switch(t){case void 0:return 2;case null:return 4;case!0:return 6;case!1:return 8;default:{const e=Xt.pop()||Q.length;return Q[e]=t,Q[e+1]=1,e}}}},Hr={name:"emscripten::val",fromWireType:t=>{var e=x.toValue(t);return Yt(t),e},toWireType:(t,e)=>x.toHandle(e),argPackAdvance:G,readValueFromPointer:bt,destructorFunction:null};function Ve(t){return t>>>=0,N(t,Hr)}var Lr=(t,e,r)=>{switch(e){case 1:return r?function(n){return this.fromWireType(F[n>>>0])}:function(n){return this.fromWireType(V[n>>>0])};case 2:return r?function(n){return this.fromWireType(et[n>>>1>>>0])}:function(n){return this.fromWireType(_t[n>>>1>>>0])};case 4:return r?function(n){return this.fromWireType(rt[n>>>2>>>0])}:function(n){return this.fromWireType(b[n>>>2>>>0])};default:throw new TypeError(`invalid integer width (${e}): ${t}`)}};function Or(t,e,r,n){t>>>=0,e>>>=0,r>>>=0,e=A(e);function i(){}i.values={},N(t,{name:e,constructor:i,fromWireType:function(c){return this.constructor.values[c]},toWireType:(c,h)=>h.value,argPackAdvance:G,readValueFromPointer:Lr(e,r,n),destructorFunction:null}),Zt(e,i)}var jt=(t,e)=>{var r=at[t];return r===void 0&&g(`${e} has unknown type ${Te(t)}`),r};function Ir(t,e,r){t>>>=0,e>>>=0;var n=jt(t,"enum");e=A(e);var i=n.constructor,c=Object.create(n.constructor.prototype,{value:{value:r},constructor:{value:dt(`${n.name}_${e}`,function(){})}});i.values[r]=c,i[e]=c}var te=t=>{if(t===null)return"null";var e=typeof t;return e==="object"||e==="array"||e==="function"?t.toString():""+t},Dr=(t,e)=>{switch(e){case 4:return function(r){return this.fromWireType(St[r>>>2>>>0])};case 8:return function(r){return this.fromWireType(Vt[r>>>3>>>0])};default:throw new TypeError(`invalid float width (${e}): ${t}`)}},jr=function(t,e,r){t>>>=0,e>>>=0,r>>>=0,e=A(e),N(t,{name:e,fromWireType:n=>n,toWireType:(n,i)=>i,argPackAdvance:G,readValueFromPointer:Dr(e,r),destructorFunction:null})};function Ur(t,e,r,n,i,c,h){t>>>=0,r>>>=0,n>>>=0,i>>>=0,c>>>=0;var u=Kt(e,r);t=A(t),t=Se(t),i=H(n,i),Zt(t,function(){Dt(`Cannot call ${t} due to unbound types`,u)},e-1),ot([],u,f=>{var d=[f[0],null].concat(f.slice(1));return Pe(t,Qt(t,d,null,i,c,h),e-1),[]})}var zr=(t,e,r)=>{switch(e){case 1:return r?n=>F[n>>>0]:n=>V[n>>>0];case 2:return r?n=>et[n>>>1>>>0]:n=>_t[n>>>1>>>0];case 4:return r?n=>rt[n>>>2>>>0]:n=>b[n>>>2>>>0];default:throw new TypeError(`invalid integer width (${e}): ${t}`)}};function Br(t,e,r,n,i){t>>>=0,e>>>=0,r>>>=0,e=A(e);var c=v=>v;if(n===0){var h=32-8*r;c=v=>v<<h>>>h}var u=e.includes("unsigned"),f=(v,y)=>{},d;u?d=function(v,y){return f(y,this.name),y>>>0}:d=function(v,y){return f(y,this.name),y},N(t,{name:e,fromWireType:c,toWireType:d,argPackAdvance:G,readValueFromPointer:zr(e,r,n!==0),destructorFunction:null})}function Nr(t,e,r){t>>>=0,r>>>=0;var n=[Int8Array,Uint8Array,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array],i=n[e];function c(h){var u=b[h>>>2>>>0],f=b[h+4>>>2>>>0];return new i(F.buffer,f,u)}r=A(r),N(t,{name:r,fromWireType:c,argPackAdvance:G,readValueFromPointer:c},{ignoreDuplicateRegistrations:!0})}function Gr(t,e){t>>>=0,Ve(t)}var qr=(t,e,r,n)=>{if(r>>>=0,!(n>0))return 0;for(var i=r,c=r+n-1,h=0;h<t.length;++h){var u=t.charCodeAt(h);if(u>=55296&&u<=57343){var f=t.charCodeAt(++h);u=65536+((u&1023)<<10)|f&1023}if(u<=127){if(r>=c)break;e[r++>>>0]=u}else if(u<=2047){if(r+1>=c)break;e[r++>>>0]=192|u>>6,e[r++>>>0]=128|u&63}else if(u<=65535){if(r+2>=c)break;e[r++>>>0]=224|u>>12,e[r++>>>0]=128|u>>6&63,e[r++>>>0]=128|u&63}else{if(r+3>=c)break;e[r++>>>0]=240|u>>18,e[r++>>>0]=128|u>>12&63,e[r++>>>0]=128|u>>6&63,e[r++>>>0]=128|u&63}}return e[r>>>0]=0,r-i},Zr=(t,e,r)=>qr(t,V,e,r),Jr=t=>{for(var e=0,r=0;r<t.length;++r){var n=t.charCodeAt(r);n<=127?e++:n<=2047?e+=2:n>=55296&&n<=57343?(e+=4,++r):e+=3}return e},Re=typeof TextDecoder<"u"?new TextDecoder:void 0,Kr=(t,e,r)=>{e>>>=0;for(var n=e+r,i=e;t[i]&&!(i>=n);)++i;if(i-e>16&&t.buffer&&Re)return Re.decode(t.subarray(e,i));for(var c="";e<i;){var h=t[e++];if(!(h&128)){c+=String.fromCharCode(h);continue}var u=t[e++]&63;if((h&224)==192){c+=String.fromCharCode((h&31)<<6|u);continue}var f=t[e++]&63;if((h&240)==224?h=(h&15)<<12|u<<6|f:h=(h&7)<<18|u<<12|f<<6|t[e++]&63,h<65536)c+=String.fromCharCode(h);else{var d=h-65536;c+=String.fromCharCode(55296|d>>10,56320|d&1023)}}return c},Qr=(t,e)=>(t>>>=0,t?Kr(V,t,e):"");function Xr(t,e){t>>>=0,e>>>=0,e=A(e);var r=e==="std::string";N(t,{name:e,fromWireType(n){var i=b[n>>>2>>>0],c=n+4,h;if(r)for(var u=c,f=0;f<=i;++f){var d=c+f;if(f==i||V[d>>>0]==0){var v=d-u,y=Qr(u,v);h===void 0?h=y:(h+="\0",h+=y),u=d+1}}else{for(var _=new Array(i),f=0;f<i;++f)_[f]=String.fromCharCode(V[c+f>>>0]);h=_.join("")}return X(n),h},toWireType(n,i){i instanceof ArrayBuffer&&(i=new Uint8Array(i));var c,h=typeof i=="string";h||i instanceof Uint8Array||i instanceof Uint8ClampedArray||i instanceof Int8Array||g("Cannot pass non-string to std::string"),r&&h?c=Jr(i):c=i.length;var u=ae(4+c+1),f=u+4;if(b[u>>>2>>>0]=c,r&&h)Zr(i,f,c+1);else if(h)for(var d=0;d<c;++d){var v=i.charCodeAt(d);v>255&&(X(f),g("String has UTF-16 code units that do not fit in 8 bits")),V[f+d>>>0]=v}else for(var d=0;d<c;++d)V[f+d>>>0]=i[d];return n!==null&&n.push(X,u),u},argPackAdvance:G,readValueFromPointer:bt,destructorFunction(n){X(n)}})}var Ee=typeof TextDecoder<"u"?new TextDecoder("utf-16le"):void 0,Yr=(t,e)=>{for(var r=t,n=r>>1,i=n+e/2;!(n>=i)&&_t[n>>>0];)++n;if(r=n<<1,r-t>32&&Ee)return Ee.decode(V.subarray(t>>>0,r>>>0));for(var c="",h=0;!(h>=e/2);++h){var u=et[t+h*2>>>1>>>0];if(u==0)break;c+=String.fromCharCode(u)}return c},tn=(t,e,r)=>{if(r??(r=2147483647),r<2)return 0;r-=2;for(var n=e,i=r<t.length*2?r/2:t.length,c=0;c<i;++c){var h=t.charCodeAt(c);et[e>>>1>>>0]=h,e+=2}return et[e>>>1>>>0]=0,e-n},en=t=>t.length*2,rn=(t,e)=>{for(var r=0,n="";!(r>=e/4);){var i=rt[t+r*4>>>2>>>0];if(i==0)break;if(++r,i>=65536){var c=i-65536;n+=String.fromCharCode(55296|c>>10,56320|c&1023)}else n+=String.fromCharCode(i)}return n},nn=(t,e,r)=>{if(e>>>=0,r??(r=2147483647),r<4)return 0;for(var n=e,i=n+r-4,c=0;c<t.length;++c){var h=t.charCodeAt(c);if(h>=55296&&h<=57343){var u=t.charCodeAt(++c);h=65536+((h&1023)<<10)|u&1023}if(rt[e>>>2>>>0]=h,e+=4,e+4>i)break}return rt[e>>>2>>>0]=0,e-n},an=t=>{for(var e=0,r=0;r<t.length;++r){var n=t.charCodeAt(r);n>=55296&&n<=57343&&++r,e+=4}return e},on=function(t,e,r){t>>>=0,e>>>=0,r>>>=0,r=A(r);var n,i,c,h;e===2?(n=Yr,i=tn,h=en,c=u=>_t[u>>>1>>>0]):e===4&&(n=rn,i=nn,h=an,c=u=>b[u>>>2>>>0]),N(t,{name:r,fromWireType:u=>{for(var f=b[u>>>2>>>0],d,v=u+4,y=0;y<=f;++y){var _=u+4+y*e;if(y==f||c(_)==0){var $=_-v,w=n(v,$);d===void 0?d=w:(d+="\0",d+=w),v=_+e}}return X(u),d},toWireType:(u,f)=>{typeof f!="string"&&g(`Cannot pass non-string to C++ string type ${r}`);var d=h(f),v=ae(4+d+e);return b[v>>>2>>>0]=d/e,i(f,v+4,d+e),u!==null&&u.push(X,v),v},argPackAdvance:G,readValueFromPointer:bt,destructorFunction(u){X(u)}})};function sn(t,e,r,n,i,c){t>>>=0,e>>>=0,r>>>=0,n>>>=0,i>>>=0,c>>>=0,Ft[t]={name:A(e),rawConstructor:H(r,n),rawDestructor:H(i,c),fields:[]}}function cn(t,e,r,n,i,c,h,u,f,d){t>>>=0,e>>>=0,r>>>=0,n>>>=0,i>>>=0,c>>>=0,h>>>=0,u>>>=0,f>>>=0,d>>>=0,Ft[t].fields.push({fieldName:A(e),getterReturnType:r,getter:H(n,i),getterContext:c,setterArgumentType:h,setter:H(u,f),setterContext:d})}var un=function(t,e){t>>>=0,e>>>=0,e=A(e),N(t,{isVoid:!0,name:e,argPackAdvance:0,fromWireType:()=>{},toWireType:(r,n)=>{}})};function ln(t,e,r){return t>>>=0,e>>>=0,r>>>=0,V.copyWithin(t>>>0,e>>>0,e+r>>>0)}var Fe=(t,e,r)=>{var n=[],i=t.toWireType(n,r);return n.length&&(b[e>>>2>>>0]=x.toHandle(n)),i};function hn(t,e,r){return t>>>=0,e>>>=0,r>>>=0,t=x.toValue(t),e=jt(e,"emval::as"),Fe(e,r,t)}var fn={},ke=t=>{var e=fn[t];return e===void 0?A(t):e},ee=[];function dn(t,e,r,n,i){return t>>>=0,e>>>=0,r>>>=0,n>>>=0,i>>>=0,t=ee[t],e=x.toValue(e),r=ke(r),t(e,e[r],n,i)}function pn(t,e){return t>>>=0,e>>>=0,t=x.toValue(t),e=x.toValue(e),t==e}var vn=t=>{var e=ee.length;return ee.push(t),e},yn=(t,e)=>{for(var r=new Array(t),n=0;n<t;++n)r[n]=jt(b[e+n*4>>>2>>>0],"parameter "+n);return r};function mn(t,e,r){e>>>=0;var n=yn(t,e),i=n.shift();t--;var c=`return function (obj, func, destructorsRef, args) {
`,h=0,u=[];r===0&&u.push("obj");for(var f=["retType"],d=[i],v=0;v<t;++v)u.push("arg"+v),f.push("argType"+v),d.push(n[v]),c+=`  var arg${v} = argType${v}.readValueFromPointer(args${h?"+"+h:""});
`,h+=n[v].argPackAdvance;var y=r===1?"new func":"func.call";c+=`  var rv = ${y}(${u.join(", ")});
`,i.isVoid||(f.push("emval_returnValue"),d.push(Fe),c+=`  return emval_returnValue(retType, destructorsRef, rv);
`),c+=`};
`,f.push(c);var _=Ae(Function,f)(...d),$=`methodCaller<(${n.map(w=>w.name).join(", ")}) => ${i.name}>`;return vn(dt($,_))}function gn(t,e){return t>>>=0,e>>>=0,t=x.toValue(t),e=x.toValue(e),x.toHandle(t[e])}function _n(t){t>>>=0,t>9&&(Q[t+1]+=1)}function Mn(t){return t>>>=0,x.toHandle(ke(t))}function bn(){return x.toHandle({})}function wn(t){t>>>=0;var e=x.toValue(t);Bt(e),Yt(t)}function Pn(t,e,r){t>>>=0,e>>>=0,r>>>=0,t=x.toValue(t),e=x.toValue(e),r=x.toValue(r),t[e]=r}function Cn(t,e){t>>>=0,e>>>=0,t=jt(t,"_emval_take_value");var r=t.readValueFromPointer(e);return x.toHandle(r)}var $n=()=>4294901760,Tn=t=>{var e=At.buffer,r=(t-e.byteLength+65535)/65536;try{return At.grow(r),ce(),1}catch{}};function xn(t){t>>>=0;var e=V.length,r=$n();if(t>r)return!1;for(var n=(f,d)=>f+(d-f%d)%d,i=1;i<=4;i*=2){var c=e*(1+.2/i);c=Math.min(c,t+100663296);var h=Math.min(r,n(Math.max(t,c),65536)),u=Tn(h);if(u)return!0}return!1}var We=(t,e)=>{t<128?e.push(t):e.push(t%128|128,t>>7)},An=t=>{for(var e={i:"i32",j:"i64",f:"f32",d:"f64",e:"externref",p:"i32"},r={parameters:[],results:t[0]=="v"?[]:[e[t[0]]]},n=1;n<t.length;++n)r.parameters.push(e[t[n]]);return r},Sn=(t,e)=>{var r=t.slice(0,1),n=t.slice(1),i={i:127,p:127,j:126,f:125,d:124,e:111};e.push(96),We(n.length,e);for(var c=0;c<n.length;++c)e.push(i[n[c]]);r=="v"?e.push(0):e.push(1,i[r])},Vn=(t,e)=>{if(typeof WebAssembly.Function=="function")return new WebAssembly.Function(An(e),t);var r=[1];Sn(e,r);var n=[0,97,115,109,1,0,0,0,1];We(r.length,n),n.push(...r),n.push(2,7,1,1,101,1,102,0,0,7,5,1,1,102,0,0);var i=new WebAssembly.Module(new Uint8Array(n)),c=new WebAssembly.Instance(i,{e:{f:t}}),h=c.exports.f;return h},Rn=(t,e)=>{if(it)for(var r=t;r<t+e;r++){var n=It(r);n&&it.set(n,r)}},it,En=t=>(it||(it=new WeakMap,Rn(0,pt.length)),it.get(t)||0),re=[],Fn=()=>{if(re.length)return re.pop();try{pt.grow(1)}catch(t){throw t instanceof RangeError?"Unable to grow wasm table. Set ALLOW_TABLE_GROWTH.":t}return pt.length-1},ne=(t,e)=>pt.set(t,e),Tt=(t,e)=>{var r=En(t);if(r)return r;var n=Fn();try{ne(n,t)}catch(c){if(!(c instanceof TypeError))throw c;var i=Vn(t,e);ne(n,i)}return it.set(t,n),n},xt=t=>{it.delete(It(t)),ne(t,null),re.push(t)};ye=o.InternalError=class extends Error{constructor(e){super(e),this.name="InternalError"}},ir(),ft=o.BindingError=class extends Error{constructor(e){super(e),this.name="BindingError"}},gr(),pr(),Tr(),$e=o.UnboundTypeError=Sr(Error,"UnboundTypeError"),Wr();var kn={i:rr,D:nr,n:ar,C:or,H:cr,h:Vr,g:Er,a:Fr,G:Ve,t:Or,e:Ir,x:jr,c:Ur,j:Br,f:Nr,k:Gr,w:Xr,s:on,o:sn,l:cn,I:un,F:ln,v:hn,z:dn,b:Yt,m:pn,y:mn,B:gn,u:_n,q:Mn,A:bn,p:wn,r:Pn,d:Cn,E:xn},L=tr(),He=t=>(He=L.L)(t),ae=t=>(ae=L.N)(t),X=t=>(X=L.O)(t),Le=t=>(Le=L.P)(t);function Wn(t){t=Object.assign({},t);var e=n=>i=>n(i)>>>0,r=n=>()=>n()>>>0;return t.L=e(t.L),t.N=e(t.N),t._emscripten_stack_alloc=e(t._emscripten_stack_alloc),t.emscripten_stack_get_current=r(t.emscripten_stack_get_current),t}o.addFunction=Tt,o.removeFunction=xt;var Ut;Mt=function t(){Ut||Oe(),Ut||(Mt=t)};function Oe(){if(nt>0||(je(),nt>0))return;function t(){Ut||(Ut=!0,o.calledRun=!0,!se&&(Ue(),U(o),o.onRuntimeInitialized?.(),ze()))}o.setStatus?(o.setStatus("Running..."),setTimeout(function(){setTimeout(function(){o.setStatus("")},1),t()},1)):t()}if(o.preInit)for(typeof o.preInit=="function"&&(o.preInit=[o.preInit]);o.preInit.length>0;)o.preInit.pop()();return Oe(),j=Y,j})})();const Lo=Object.freeze(Object.defineProperty({__proto__:null,default:Dn},Symbol.toStringTag,{value:"Module"})),jn=""+new URL("manifold-D9yvTBHx.wasm",import.meta.url).href,Oo=Object.freeze(Object.defineProperty({__proto__:null,default:jn},Symbol.toStringTag,{value:"Module"}));export{mo as $,Bn as A,Zn as B,ca as C,Ka as D,ba as E,Pa as F,Ea as G,Fa as H,Ha as I,qa as J,Xn as K,Na as L,Ya as M,Jn as N,Ua as O,ao as P,Aa as Q,za as R,_o as S,$o as T,$a as U,Vo as V,Co as W,Eo as X,wo as Y,ko as Z,bo as _,sa as a,yo as a0,fo as a1,lo as a2,io as a3,Xa as a4,Ja as a5,Za as a6,ja as a7,Ia as a8,La as a9,Ro as aA,On as aB,ho as aC,Oa as aD,ua as aE,va as aF,Ma as aG,uo as aH,_a as aI,So as aJ,Lo as aK,Oo as aL,Wa as aa,ka as ab,Ra as ac,Va as ad,xa as ae,ga as af,la as ag,ia as ah,oa as ai,aa as aj,ta as ak,Yn as al,Qn as am,Kn as an,qn as ao,Gn as ap,Nn as aq,no as ar,da as as,pa as at,Da as au,co as av,Ao as aw,ma as ax,Ta as ay,ea as az,Ba as b,zn as c,ya as d,ha as e,fa as f,so as g,eo as h,xo as i,Po as j,Mo as k,Ca as l,wa as m,To as n,go as o,Ga as p,Qa as q,to as r,na as s,ro as t,oo as u,Sa as v,ra as w,Fo as x,po as y,vo as z};
