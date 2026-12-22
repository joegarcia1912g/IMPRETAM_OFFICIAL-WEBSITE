import assert from 'node:assert/strict'
import { zipSync } from 'fflate'
import { parseModelLink, downloadModel } from '../src/tools/model-link.js'
import { automaticFile, filesPage, publicFiles, projectFiles, requestProject } from '../src/tools/model-project.js'
import { followFolder } from '../src/tools/model-folder.js'

const maker = parseModelLink('https://makerworld.com/es/models/321-carro#profileId-42')
const print = parseModelLink('https://www.printables.com/es/model/101-ruedas/collections')
assert.equal(maker.project, 'MakerWorld')
assert.equal(print.project, 'Printables')
assert.equal(filesPage(maker), maker.href)
const versions=publicFiles(maker,
  '<a data-profile-id="41" href="/primero.3mf">A</a><a href="/segundo.3mf" data-profile-id="42">B</a>')
assert.equal(automaticFile(maker,versions).name,'segundo.3mf')
assert.equal(automaticFile(maker,[versions[0]]),undefined)
assert.equal(automaticFile(print,versions),undefined)
assert.equal(automaticFile(print,[versions[0]]),versions[0])
const linkWithQuery={href:maker.href.replace('#','?private=abc#')}
const request=new URL(requestProject(linkWithQuery,'1, 3-4')).searchParams.get('text')
assert(request.includes('#profileId-42'))
assert(request.includes('1, 3-4'))
assert(!request.includes('private'))
assert.throws(()=>requestProject(linkWithQuery,'<a>'))
assert.throws(()=>requestProject({href:'https://example.org/models/5'}))
assert.equal(filesPage(print), 'https://www.printables.com/es/model/101-ruedas/files')
for (const site of ['makerworld.com.example.com','otros.makerworld.com','example.com','makerworld.com:8090'])
  assert.equal(parseModelLink('https://'+site+'/models/321-carro').project, undefined)
assert.equal(parseModelLink('https://printables.com/model/35-rueda?file=falso.stl').format, undefined)

const html = `<a href="https://files.printables.com/rueda%201.stl?v=1&amp;t=2">STL</a>
  <a href="https://files.printables.com/rueda%201.stl?v=1&amp;t=2">repetido</a>
  <a href="//printables.com/download/202" download="base.3mf">Proyecto</a>
  <script type="application/ld+json">{"hasPart":[{"contentUrl":"https://printables.com/kit.zip"}]}</script>
  <a href="https://fakeprintables.com/falso.stl">ajeno</a>
  <a href="https://foo:pass@printables.com/cred.stl">con clave</a>
  <a href="http://printables.com/falso.stl">http</a>
  <a href="https://localhost/oculto.stl">local</a>
  <script>let bait='<a href="/falso.stl">no</a>'</script>
  <!-- <a href="secreto.stl">no</a> -->`
const items = publicFiles(print,html)
assert.deepEqual(items.map(i=>i.name).sort(), ['base.3mf','kit.zip','rueda 1.stl'])
assert.equal(items.find(i=>i.format==='stl').href, 'https://files.printables.com/rueda%201.stl?v=1&t=2')
assert.equal(publicFiles(maker, html).length,0)
assert.equal(publicFiles(maker, '<a href="/archivo.3mf">Abrir</a>')[0].format, '3mf')
const saved = globalThis.fetch
const controller = new AbortController()
const stl = new Uint8Array(134)
new DataView(stl.buffer).setUint32(80,1,true)
try {
  const requests=[]
  globalThis.fetch = async (url,options) => {
    assert.equal(options.credentials,'omit')
    assert.equal(options.redirect,'error')
    requests.push(url)
    if (url.endsWith('/files')) return new Response(html,{headers:{'Content-Type':'text/html; charset=UTF-8'}})
    return new Response(url.endsWith('.zip') ? zipSync({'rueda.stl':stl}) : stl)
  }
  const choices=await projectFiles(print,controller.signal)
  assert.equal(choices.length,3)
  assert.equal(requests.length,1)
  const file=await choices.find(i=>i.format==='stl').open(controller.signal)
  assert.equal(requests.length,2)
  assert.equal(file.name,'rueda 1.stl')
  assert.equal(file.size,134)
  assert.equal((await downloadModel('https://printables.com/kit.zip',controller.signal)).name,'modelo.zip')
  assert.equal((await projectFiles(parseModelLink('https://example.com/doc'),controller.signal)).length,0)
  assert.equal(requests.length,3)
} finally { globalThis.fetch=saved }

let scan=0
const dir = {async *values(){
  if (++scan>6) throw Error('El seguimiento no reconoció la descarga.')
  const names=['previo.stl','correo.txt','otro.stl.crdownload',...(scan>1?['nuevo.3mf']:[])]
  for(const name of names) yield {
    kind:'file',name, async getFile(){
      assert.match(name,/\.(3mf|stl)$/)
      const size=name==='nuevo.3mf' && scan===2 ? 1 : 5
      return {name,size,lastModified:10}
    },
  }
}}
const hits=[]
await assert.rejects(followFolder(dir,controller.signal,files=>{
  hits.push(files.map(f=>f.name))
  controller.abort()
},1),{name:'AbortError'})
assert.deepEqual(hits,[['nuevo.3mf']])
assert.equal(scan,4)
console.log('✓ Proyectos públicos, dominios, archivos múltiples y detección de descargas nuevas')
