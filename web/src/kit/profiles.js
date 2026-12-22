import { loadBodies } from '../flex/import-model.js'

// Original side profiles. The second coordinate is height above the local datum.
const sides = {
  tiburon: [
    [0,24],[8,20],[17,12],[24,5],[35,6],[43,10],[37,15],[51,12],
    [66,16],[81,18],[78,31],[75,36],[84,33],[94,25],[98,18],[112,16],
    [126,13],[139,8],[149,2],[150,-1],[147,-3],[135,-4],[129,-8],[142,-6],
    [137,-10],[124,-14],[104,-16],[83,-16],[68,-13],[61,-17],[61,-11],
    [38,-6],[23,-5],[12,-15],[5,-18],[10,-7],[13,-1],[7,12],
  ],
  avion: [
    [0,21],[10,21],[27,8],[46,7],[89,10],[97,16],[105,18],[113,18],
    [122,15],[129,9],[142,7],[150,3],[150,-1],[143,-6],[127,-8],
    [95,-9],[53,-7],[22,-3],[5,-3],[5,6],[0,6],
  ],
  dino: [
    [0,0],[21,3],[16,11],[26,7],[31,6],[27,15],[37,11],[44,11],[42,21],
    [49,24],[55,16],[59,16],[58,29],[66,33],[74,20],[77,20],[80,34],
    [89,34],[94,19],[99,18],[105,29],[113,26],[112,14],[118,11],
    [126,18],[130,13],[128,8],[138,7],[149,1],[150,-5],[146,-8],[130,-7],
    [116,-5],[105,-10],[104,-21],[108,-23],[108,-26],[96,-26],[91,-13],
    [73,-13],[67,-10],[63,-13],[58,-22],[62,-24],[61,-26],[48,-26],
    [49,-17],[54,-5],[41,-2],[26,-3],[5,-3],[0,-2],
  ],
}
export const shape = (C, points) => C.ofPolygons([points], 'EvenOdd')
export function template(C, p) {
  const factor = p.length / 150
  const isPlane = p.preset === 'avion', shark = p.preset === 'tiburon'
  const eye = shark ? [130,4] : [137,1]
  const scale = path => shape(C,path).scale(factor)
  let spine = scale(sides[p.preset]).offset(-0.55,'Round').offset(0.55,'Round',2,18)
  const cutouts = isPlane ? [[91,1],[99,1],[107,1],[115,1]] : [eye]
  for (const [x,y] of cutouts)
    spine = spine.subtract(C.circle(1.55*factor,20).translate([x*factor,y*factor]))
  if (shark) {
    for (const x of [111,115,119])
      spine = spine.subtract(scale([[x,6],[x+1.6,6],[x-0.4,-1],[x-2,-1]]))
  }
  const accent = scale(shark
    ? [[-2,-3],[33,-2],[74,-5],[106,-4],[125,-1],[156,-1],[156,-40],[-2,-40]]
    : isPlane ? [[0,14],[15,14],[21,6],[151,6],[151,12],[131,12],[130,24],[-1,26]]
      : [[0,9],[40,10],[62,15],[84,15],[106,14],[135,7],[150,7],[150,40],[0,40]])
  const rib = (x,i) => {
    const u = x / p.length
    const tail = i === 1, wide = i === Math.ceil((p.count-1)*0.63)
    if (isPlane) {
      const span = wide ? 68 : tail ? 32 : 11 + u*3
      if (!wide && !tail) {
        return scale([[-span,1],[-11,-6],[-7,-9],[7,-9],[11,-6],[span,1],[9,6],[6,9],[-6,9],[-9,6]])
      }
      return scale([[-span,6],[-span+3,1],[-11,-6],[-7,-9],[7,-9],[11,-6],[span-3,1],
        [span,6],[12,1],[9,6],[6,9],[-6,9],[-9,6],[-12,1]])
    }
    const radius = 6 + (shark ? 10 : 13) * Math.sin(Math.PI * (u-0.11))
    const circle = C.circle(radius,48)
    let section = circle.scale([1,shark ? 0.87 : 0.8])
    if (wide && shark) {
      const fin = [[7,3],[22,-1],[43,-12],[37,-13],[16,-10],[7,-7]]
      section = C.union([section,shape(C,fin),shape(C,fin.map(([a,b])=>[-a,b]))])
    }
    if (!isPlane && !shark && (i===2 || i===p.count-2)) {
      const foot = [[4,-3],[15,-3],[16,-21],[19,-23],[19,-26],[8,-26]]
      section = C.union([section,shape(C,foot),shape(C,foot.map(([a,b])=>[-a,b]))])
    }
    return section.scale(factor)
  }
  // Restore the requested tip-to-tip length after rounding the silhouette.
  const {min,max} = spine.bounds()
  const fit = path => path.translate([-min[0],0]).scale([p.length/(max[0]-min[0]),1])
  // Keep the default kit's dorsal fin and gill cutouts intact.
  const stations = shark && p.count===6 ? [0.22,0.335,0.425,0.492,0.685] : null
  return { spine:fit(spine), accent:fit(accent), rib, stations,
    first:isPlane ? 0.13 : 0.225, last:shark ? 0.71 : 0.75 }
}

// In the canonical frame X runs along the object, Z is vertical. A side
// projection preserves the silhouette, even for asymmetric tails and fins.
export function fromFile(M, p, file) {
  if (!file?.buffer || !/\.(?:stl|obj|3mf)$/i.test(file.filename)) throw Error('Abre un STL, OBJ o 3MF cerrado.')
  const bodies = loadBodies(M,file.buffer,file.filename)
  const source = bodies[p.body]
  if (!source) throw Error('Elige un cuerpo del archivo.')
  const { min, max } = source.boundingBox()
  const sizes = max.map((v,i) => v-min[i])
  const longest = sizes.indexOf(Math.max(...sizes))
  const axis = p.axis === -1 ? [0,1,3][longest] : p.axis
  const rotations = [[0,0,0],[0,0,-90],[90,0,0],[90,0,90],[0,0,-90],[0,-90,0]]
  const oriented = source.rotate(rotations[axis])
  const obj = axis === 4 ? oriented.rotate([90,0,0]) : oriented
  const box = obj.boundingBox()
  const delta = box.max.map((v,i) => v - box.min[i])
  const scale = p.length / delta[0]
  if (!Number.isFinite(scale) || Math.max(...delta)*scale>600 || Math.min(...delta)*scale<3)
    throw Error('El modelo es demasiado plano o alargado. Cambia la orientación o prueba con un objeto con más volumen.')
  const aligned = obj.translate([-box.min[0],-box.min[1]-delta[1]/2,-box.min[2]-delta[2]/2]).scale(scale)
  const side = aligned.rotate([-90,0,0]).project().simplify(0.07)
  const across = aligned.rotate([0,0,-90]).rotate([-90,0,0])
  if (side.numVert()>5000) throw Error('La silueta tiene demasiados vértices. Simplifica la malla e intenta de nuevo.')
  return {
    spine:side, first:0.16, last:0.84, bodies:bodies.length, axis,
    rib:x => across.slice(x).simplify(0.07),
  }
}
