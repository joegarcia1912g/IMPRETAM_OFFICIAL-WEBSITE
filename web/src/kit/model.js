import { Group,Mesh,BufferGeometry,BufferAttribute,MeshStandardMaterial } from 'three'
import { tones } from './settings.js'

function object(data,color,name,id) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(data.pos,3))
  geometry.setIndex(new BufferAttribute(data.ix,1))
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry,new MeshStandardMaterial({color,flatShading:true,roughness:0.73}))
  mesh.castShadow = mesh.receiveShadow = true
  mesh.name = name
  mesh.userData.part = id
  return mesh
}

export function kitModel(data,p,mode='card') {
  const kit = new Group()
  const card = mode==='card' || mode==='single'
  if(mode==='single' || mode==='sample') {
    kit.add(object(data[mode],p.palette[p.rail],mode==='single'?'Kit completo':'Prueba de encaje',-1))
  } else {
    if(card) kit.add(object(data.frame,p.palette[p.rail],'Marco y puentes',-1))
    for(const part of data.parts) {
      const { id, station, offset } = part
      const colors = tones(p,id).map(key=>p.palette[key])
      const bodies = colors[0]===colors[1] ? [part.whole] : part.parts
      bodies.forEach((body,k)=>{
        const label = String(id+1).padStart(2,'0') + (id ? ' Costilla' : ' Lomo') + (k ? ' Detalle' : '')
        const item = object(body,colors[k],label,id)
        if (card) item.position.set(...offset,0)
        else if (!id) {
          item.rotation.x = Math.PI/2
          item.position.y = p.gauge/2
        } else {
          item.rotation.set(Math.PI/2,0,Math.PI/2,'ZXY')
          item.position.set(station-p.gauge/2,0,mode==='apart' ? p.length*0.52 : 0)
        }
        kit.add(item)
      })
    }
  }
  if (card && data.bed.rotate) {
    kit.rotation.z = Math.PI/2
    kit.position.x = data.height
  }
  kit.updateMatrixWorld(true)
  return kit
}
