import WorkerKit from './worker.js?worker'
import { kitModel } from './model.js'
import { defaults } from './settings.js'

export function calculate(params,file,signal) {
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted()
    const worker = new WorkerKit()
    const timer = setTimeout(()=>finish({error:'El cálculo tardó más de 40 segundos. Prueba una malla más sencilla.'}),40000)
    const stop = () => {
      clearTimeout(timer)
      worker.terminate()
      signal.removeEventListener('abort',abort)
    }
    function abort(){ stop(); reject(signal.reason) }
    function finish(data) {
      stop()
      if(data.error) reject(Error(data.error))
      else resolve(data)
    }
    signal.addEventListener('abort',abort,{once:true})
    worker.onerror = () => finish({error:'No se pudo cargar Kit Card. Recarga la página e inténtalo de nuevo.'})
    worker.onmessage = ({data}) => finish(data)
    worker.postMessage({params,file})
  })
}
export async function previewKit(signal) {
  const p = defaults()
  return kitModel(await calculate(p,null,signal),p,'assembled')
}
