import { parentPort, Worker, workerData } from 'node:worker_threads'
import { deflateSync } from 'node:zlib'
import { read3MF } from '../web/src/flex/import-3mf.js'
import { crc32, directory } from '../web/src/tools/model-archive-zip.js'

const maxFaces=160000, width=256

// One disposable worker per upload, shared by every model in a ZIP. Preview
// generation is optional and never delays an import beyond the time budget.
export function thumbnailWorker(){
  let worker, deadline, failed=false
  function stop(){
    failed=true
    worker?.terminate()
  }
  return {
    stop,
    async draw(filename,bytes){
      if(failed || bytes.length>12e6) return null
      if(!worker){
        deadline=Date.now()+5500
        worker=new Worker(new URL(import.meta.url),{execArgv:[],workerData:'product-preview',resourceLimits:{maxOldGenerationSizeMb:128}})
      }
      if(Date.now()>=deadline)return null
      return new Promise(resolve=>{
        const timer=setTimeout(fail,Math.min(2200,deadline-Date.now()))
        function end(result) {
          clearTimeout(timer)
          worker.off('error',fail)
          worker.off('exit',fail)
          worker.off('message',end)
          resolve(result?{filename:filename.replace(/\.[^.]+$/,'.png'),bytes:Buffer.from(result),generated:true}:null)
        }
        function fail(){stop();end(null)}
        worker.once('error',fail)
        worker.once('exit',fail)
        worker.once('message',end)
        try { worker.postMessage({filename,bytes:Uint8Array.from(bytes)}) }
        catch { fail() }
      })
    }
  }
}

function stl(buffer){
  const view=new DataView(buffer)
  if(buffer.byteLength>=134 && view.getUint32(80,true)*50+84===buffer.byteLength){
    const n=view.getUint32(80,true)
    if(n>maxFaces)return null
    const points=new Float32Array(n*9)
    for(let i=0;i<n;i++) for(let j=0;j<9;j++) points[i*9+j]=view.getFloat32(96+50*i+4*j,true)
    return points
  }
  const points=[]
  const vertices=new TextDecoder().decode(buffer).matchAll(/\bvertex\s+([-+.\de]+)\s+([-+.\de]+)\s+([-+.\de]+)/ig)
  for(const v of vertices){
    if(points.length>=maxFaces*9)return null
    points.push(+v[1],+v[2],+v[3])
  }
  return Float32Array.from(points)
}

async function threeMF(buffer){
  const entries=await directory(new Blob([buffer]))
  let size=0
  for(const item of entries.values()) if(item.key.endsWith('.model') && (size+=item.bytes)>14e6)return null
  function mesh(pos,ix,matrix=[]){
    return {pos,ix,matrix,transform(t){return mesh(pos,ix,[...matrix,t])}}
  }
  const parts=read3MF(buffer,mesh)
  const count=parts.reduce((total,p)=>total+p.ix.length,0)
  if(count>maxFaces*3)return null
  const points=new Float32Array(count*3)
  let at=0
  for(const {pos,ix,matrix} of parts) for(const i of ix){
    let x=pos[i*3], y=pos[i*3+1], z=pos[i*3+2]
    for(const m of matrix){
      const a=m[0]*x+m[4]*y+m[8]*z+m[12], b=m[1]*x+m[5]*y+m[9]*z+m[13]
      z=m[2]*x+m[6]*y+m[10]*z+m[14]
      x=a;y=b
    }
    points[at++]=x;points[at++]=y;points[at++]=z
  }
  return points
}

function chunk(type,data){
  const buf=Buffer.alloc(12+data.length)
  buf.writeUInt32BE(data.length)
  buf.write(type,4,'ascii')
  buf.set(data,8)
  buf.writeUInt32BE(crc32(buf.subarray(4,-4)),buf.length-4)
  return buf
}
function png(data){
  const header=Buffer.alloc(13)
  header.writeUInt32BE(width);header.writeUInt32BE(width,4)
  header[8]=8;header[9]=6
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',deflateSync(data,{level:3})),chunk('IEND',Buffer.alloc(0))])
}

// Orthographic isometric view with a depth buffer. No GPU, external tools,
// model textures, file paths or embedded scripts are used.
function render(p){
  if(!p?.length||p.length%9)return null
  let bottom=-Infinity,right=-Infinity,top=Infinity,left=Infinity
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2]
    if(!Number.isFinite(x+y+z)||Math.max(Math.abs(x),Math.abs(y),Math.abs(z))>1e8)return null
    p[i]=(x-y)*Math.SQRT1_2;p[i+1]=(x+y-2*z)/Math.sqrt(6);p[i+2]=(x+y+z)/Math.sqrt(3)
    left=Math.min(left,p[i]);right=Math.max(right,p[i]);top=Math.min(top,p[i+1]);bottom=Math.max(bottom,p[i+1])
  }
  const factor=(width-28)/Math.max(right-left,bottom-top)
  if(!Number.isFinite(factor))return null
  for(let i=0;i<p.length;i+=3){
    p[i]=(p[i]-(left+right)/2)*factor+width/2
    p[i+1]=(p[i+1]-(top+bottom)/2)*factor+width/2
    p[i+2]*=factor
  }
  const stride=width*4+1, pixels=Buffer.alloc(stride*width)
  const depth=new Float32Array(width*width).fill(-Infinity)
  let budget=8e6, visible=0
  for(let k=0;k<p.length;k+=9){
    const ax=p[k],ay=p[k+1],az=p[k+2], bx=p[k+3],by=p[k+4],bz=p[k+5],cx=p[k+6],cy=p[k+7],cz=p[k+8]
    const dx=bx-ax,dy=by-ay,dz=bz-az, ex=cx-ax,ey=cy-ay,ez=cz-az
    const den=dx*ey-dy*ex
    if(Math.abs(den)<1e-8)continue
    const x1=Math.ceil(Math.min(ax,bx,cx)),x2=Math.floor(Math.max(ax,bx,cx))
    const y1=Math.ceil(Math.min(ay,by,cy)),y2=Math.floor(Math.max(ay,by,cy))
    if((budget-=(x2-x1+1)*(y2-y1+1))<0)return null
    const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez
    const light=(-0.45*nx-0.73*ny+0.48*den)*Math.sign(den)/Math.hypot(nx,ny,den)
    const s=0.5+0.55*Math.max(0,light)+0.1*Math.min(0,light)
    for(let y=y1;y<=y2;y++) for(let x=x1;x<=x2;x++){
      const u=((x-ax)*ey-(y-ay)*ex)/den,v=((y-ay)*dx-(x-ax)*dy)/den
      if(u<0||v<0||u+v>1)continue
      const z=az+u*dz+v*ez
      if(z<=depth[y*width+x])continue
      depth[y*width+x]=z
      const i=y*stride+4*x+1
      pixels[i]=144*s;pixels[i+1]=114*s;pixels[i+2]=231*s;pixels[i+3]=255
      visible++
    }
  }
  return visible>15?png(pixels):null
}

if(parentPort&&workerData==='product-preview')parentPort.on('message',async({filename,bytes})=>{
  try{
    const pts=/\.stl$/i.test(filename)?stl(bytes.buffer):await threeMF(bytes.buffer)
    parentPort.postMessage(render(pts))
  }catch{parentPort.postMessage(null)}
})
