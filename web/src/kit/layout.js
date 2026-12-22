import { bedCheck } from './settings.js'

// Scan a polygon with holes from bottom to top. A half-open edge rule counts
// vertices exactly once. It also works for concave sections with several peaks.
function spans(paths,x) {
  const hits = []
  for (const loop of paths) {
    let [a,b] = loop.at(-1)
    for (const [c,d] of loop) {
      if ((a<=x)!==(c<=x)) hits.push(b+(d-b)*(x-a)/(c-a))
      a = c
      b = d
    }
  }
  hits.sort((a,b)=>a-b)
  const rows = []
  for (let j=1;j<hits.length;j+=2) if(hits[j]-hits[j-1]>0.00001) rows.push([hits[j-1],hits[j]])
  return rows
}
const overlap = (a,b) => a.flatMap(([lo,hi]) =>
  b.map(([l,h]) => [Math.max(lo,l),Math.min(hi,h)]).filter(([l,h])=>h>l))
function seat(paths,x,limit) {
  const cuts = [x-limit,x,x+limit]
  for (const path of paths)
    for (const [v] of path) if (Math.abs(v-x)<limit) cuts.push(v-0.00001,v+0.00001)
  return cuts.reduce((a,pos) => a.length ? overlap(a,spans(paths,pos)) : a,[[-1000,1000]])
}
const connected = part => !part.isEmpty() && part.decompose().length === 1
const usable = part => connected(part) && part.area()>18 && connected(part.offset(-0.32,'Round',2,12))
export function makeSections(C, profile, p) {
  let spine = profile.spine
  if (!connected(spine)) throw Error('La silueta está separada. Prueba otro cuerpo o cambia el eje.')
  const parts = []
  const slot = p.gauge + p.gap
  const spacing = p.length * (profile.last-profile.first) / (p.count-2)
  let moved = 0, fragments = 0
  for (let i=1; i<p.count; i++) {
    const target = profile.stations ? p.length * profile.stations[i-1] : p.length * profile.first + (i-1)*spacing
    const paths = spine.toPolygons()
    let found
    for (const shift of [0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6,-7,7,-8,8,-9,9]) {
      const x = target + shift * Math.min(0.055 * spacing, 0.018*p.length)
      if (parts.length && x-parts.at(-1).station<slot+1.1) continue
      const base = seat(paths,x,slot/2+0.5)
      if (!base.length) continue
      const pieces = profile.rib(x,i).decompose().sort((a,b) => b.area()-a.area())
      const section = pieces[0]
      if (!section || section.numVert()>2500) continue
      const line = overlap(base,seat(section.toPolygons(),0,slot/2+0.5))
        .sort(([a,b],[c,d])=>(d-c)-(b-a))[0]
      if (!line || line[1]-line[0] < Math.max(4,slot*1.75)) continue
      const mid = (line[0]+line[1])/2
      const slotPath = C.square([slot,1400])
      const upper = spine.subtract(slotPath.translate([x-slot/2,mid-p.gap/2]))
      const lower = section.subtract(slotPath.translate([-slot/2,mid+p.gap/2-1400]))
      if (!usable(upper) || !usable(lower)) continue
      spine = upper
      parts.push({ id:i, station:x, seam:mid, section:lower })
      if (shift) moved++
      fragments += pieces.length-1
      found = true
      break
    }
    if (!found) throw Error('La pieza '+(i+1)+' quedaría suelta o demasiado delgada. Reduce las piezas, aumenta el largo o cambia el eje.')
  }
  return { parts:[{id:0,station:0,section:spine},...parts],moved,fragments }
}

// Each row is separated by a continuous runner and carries two breakaway
// bridges per piece. Searching partitions avoids scaling down real tolerances.
function arrange(parts,p) {
  const gap = 4, bar = 2.6
  let best
  for (let mask=0; mask<2**(parts.length-2);mask++) {
    const rows = [[parts[0]],[parts[1]]]
    for(let i=2;i<parts.length;i++) {
      if (mask & (1<<(i-2))) rows.push([])
      rows.at(-1).push(parts[i])
    }
    const heights = rows.map(row => Math.max(...row.map(s=>s.h))+2*gap)
    const width = Math.ceil(Math.max(...rows.map(row => row.reduce((sum,s)=>sum+gap+s.w,gap))) + 2*bar)
    const height = Math.ceil(heights.reduce((sum,h)=>sum+h+bar,bar))
    const bed = bedCheck(p,width,height)
    const score = width*height*(1+0.12*Math.abs(Math.log(width/height/1.28)))
    if (!best || (bed.fits && !best.bed.fits) ||
        (bed.fits && best.bed.fits && score<best.score) ||
        (!bed.fits && !best.bed.fits && (bed.factor>best.bed.factor ||
          (bed.factor===best.bed.factor && score<best.score))))
      best = { rows,heights,width,height,score,bar,bed }
  }
  return best
}
function tab(shape, upward, width, slots, slotWidth) {
  const { min, max } = shape.bounds()
  const paths = shape.toPolygons()
  let best
  for (let j=1;j<64;j++) {
    const x = min[0]+(max[0]-min[0])*j/64
    // Leave room to cut the gate without nicking the faces of a joint.
    if (slots.some(s => Math.abs(x-s) < (slotWidth+width)/2+0.55)) continue
    const values = [-0.55,0,0.55].map(f => spans(paths,x+f*width))
    if (values.some(v=>!v.length)) continue
    const edges = values.map(list => upward ? list.at(-1)[1] : list[0][0])
    if (Math.max(...edges)-Math.min(...edges)>0.86) continue
    const y = upward ? Math.min(...edges) : Math.max(...edges)
    const score = (upward ? max[1]-y : y-min[1]) + Math.abs(j-32)*0.015
    if (!best || score<best.score) best = {x,y,score}
  }
  if (!best) throw Error('No hay sitio para un puente en esta pieza. Prueba otro eje o un puente más fino.')
  return best
}
export function layout(C,parts,p) {
  for(const piece of parts) {
    const {min,max}=piece.section.bounds()
    Object.assign(piece,{min, w:max[0]-min[0], h:max[1]-min[1]})
  }
  const {width,height,bar,heights,rows,bed}=arrange(parts,p)
  const rect = (x,y,w,h) => C.square([w,h]).translate([x,y])
  const runners = [rect(0,0,width,height).subtract(rect(bar,bar,width-2*bar,height-2*bar))]
  const profiles = []
  let top = height-bar
  rows.forEach((row,k)=>{
    const bottom = k===rows.length-1 ? bar : top-heights[k]
    const gap = (width-2*bar-row.reduce((n,a)=>n+a.w,0))/(row.length+1)
    let start = bar+gap
    for(const piece of row) {
      const offset = [start-piece.min[0],(top+bottom-piece.h)/2-piece.min[1]]
      piece.offset = offset
      const placed = piece.section.translate(offset)
      profiles.push(placed)
      for (const up of [false,true]) {
        const slots = piece.id ? (up ? [] : [offset[0]]) :
          (up ? parts.slice(1).map(r=>r.station+offset[0]) : [])
        const {x,y} = tab(placed,up,p.bridge,slots,p.gauge+p.gap)
        const from = up ? y-0.35 : bottom-0.35
        const to = up ? top+0.35 : y+0.35
        runners.push(rect(x-p.bridge/2,from,p.bridge,to-from))
      }
      start += piece.w+gap
    }
    if (k<rows.length-1) runners.push(rect(bar/2,bottom-bar,width-bar,bar))
    top = bottom-bar
  })
  const frame = C.union(runners)
  const kit = C.union([frame,...profiles])
  if (!connected(kit)) throw Error('Un puente no toca la pieza. Prueba otro ancho de puente.')
  return {width,height,bed,kit,frame:frame.subtract(C.union(profiles)),rows:rows.length}
}
