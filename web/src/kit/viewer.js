import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { fallback } from '../editor/viewer.js'
import { releaseModel } from '../engines/studio.js'

export function kitViewer(holder, select) {
  const canvas = holder.querySelector('canvas')
  const context = canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})
  const render = context ? new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,preserveDrawingBuffer:true}) : fallback(canvas)
  const camera = new T.OrthographicCamera(-1,1,1,-1,0.01,5000)
  camera.up.set(0,0,1)
  const orbit = new OrbitControls(camera,canvas)
  orbit.enablePan = false
  orbit.minZoom = 0.35
  orbit.maxZoom = 6
  orbit.maxPolarAngle = Math.PI*0.98
  const scene = new T.Scene()
  const key = new T.DirectionalLight(0xfff9ec,2.32)
  key.position.set(-140,-270,440)
  const bounce = new T.DirectionalLight(0xe5efff,1.15)
  bounce.position.set(180,230,150)
  scene.add(new T.HemisphereLight(0xfffbff,0xc4c8ec,1.6),key,bounce)
  let floor
  if(context) {
    render.setPixelRatio(Math.min(window.devicePixelRatio,2))
    render.shadowMap.enabled=true
    render.shadowMap.type=T.PCFSoftShadowMap
    key.castShadow=true
    key.shadow.mapSize.set(1536,1536)
    key.shadow.normalBias = 0.10
    key.shadow.bias = -0.00012
    floor = new T.Mesh(new T.PlaneGeometry(2600,2600),new T.ShadowMaterial({opacity:0.19,color:0x1b2b49}))
    floor.receiveShadow=true
    scene.add(floor)
  }
  let current,mode,size,frame,down
  const draw=()=>{
    if(frame || !current) return
    frame=requestAnimationFrame(()=>{ frame=0; render.render(scene,camera) })
  }
  function resize() {
    const w=holder.clientWidth,h=holder.clientHeight
    if(!size || !w || !h) return
    camera.updateMatrixWorld()
    const e=camera.matrixWorldInverse.elements
    const span=i=>Math.abs(e[i])*size.x+Math.abs(e[i+4])*size.y+Math.abs(e[i+8])*size.z
    const pad=mode==='card'?1.16:1.12
    const half=Math.max(span(0)*h/w,span(1),size.length()*0.38)*pad/2
    Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half})
    camera.updateProjectionMatrix()
    render.setSize(w,h,false)
    draw()
  }
  function reset(top=false) {
    if(!size) return
    camera.position.set(...(top?[0,-.00001,1]:mode==='card'?[.08,-.34,1]:[.48,-1,.42]))
      .normalize().multiplyScalar(1100)
    camera.zoom=1
    orbit.update()
    resize()
  }
  function show(model,next,refit) {
    const replace = !current || next!==mode
    if(current){scene.remove(current);releaseModel(current)}
    current = model
    mode = next
    const box = new T.Box3().setFromObject(model)
    size = box.getSize(new T.Vector3())
    model.position.sub(box.getCenter(new T.Vector3()))
    if(floor) {
      floor.position.z = -size.z/2 - (mode==='card'?3:0.5)
      floor.visible = (camera.position.z>=0)
      const s = size.length()*0.66
      Object.assign(key.shadow.camera,{left:-s,right:s,top:s,bottom:-s,far:2000})
      key.shadow.camera.updateProjectionMatrix()
    }
    scene.add(current)
    if(replace || refit) reset()
    else resize()
    return size.toArray()
  }
  function pick(event) {
    if(!current || !down || Math.hypot(event.clientX-down[0],event.clientY-down[1])>5) return
    const b = canvas.getBoundingClientRect()
    const ray = new T.Raycaster()
    ray.setFromCamera({x:(event.clientX-b.x)/b.width*2-1,y:1-(event.clientY-b.y)/b.height*2},camera)
    const hit = ray.intersectObject(current)[0]
    if(hit) select(hit.object.userData.part)
  }
  canvas.onpointerdown = e=>{down=[e.clientX,e.clientY]}
  canvas.onpointerup=pick
  orbit.addEventListener('change',draw)
  const watch=new ResizeObserver(resize)
  watch.observe(holder)
  return { show, reset, zoom(factor) {
    camera.zoom = T.MathUtils.clamp(camera.zoom*factor,orbit.minZoom,orbit.maxZoom)
    camera.updateProjectionMatrix()
    draw()
  }, close() {
    watch.disconnect()
    cancelAnimationFrame(frame)
    orbit.dispose()
    releaseModel(current)
    floor?.geometry.dispose()
    floor?.material.dispose()
    key.shadow.dispose()
    render.dispose()
  }}
}
