import { template,fromFile } from './profiles.js'
import { layout, makeSections } from './layout.js'
import { validate } from './settings.js'

function mesh(section,gauge) {
  // Collapse collinear rail vertices before the STL path rounds to Float32.
  const solid = section.extrude(gauge).simplify(0.0001)
  if (solid.status()!=='NoError' || solid.isEmpty()) throw Error('La geometría no cerró. Prueba otro tamaño o eje.')
  const data = solid.getMesh()
  return {pos:data.vertProperties.slice(),ix:data.triVerts.slice()}
}

// A flat test piece and a separate tongue, always made at final thickness.
function sample(C,p) {
  const slot = p.gauge + p.gap
  const plate = C.square([24,15]).subtract(C.square([slot,11]).translate([12-slot/2,6]))
  const tongue = C.square([18,12]).translate([3,18])
  return mesh(plate.add(tongue),p.gauge)
}
function paint(C,piece,mask,p) {
  const {id,station=0,section,offset,min,w,h,seam}=piece
  // Inlays extend through the thickness. Nothing is stacked onto an
  // interlocking face, so the specified gauge stays true at every slot.
  if (!mask) {
    const rim = id ? Math.min(3.6,Math.max(1.5,h*0.115)) : 0.31*h
    mask = id ? section.subtract(section.offset(-rim,'Round',2,14)) :
      C.square([w+4,rim+2]).translate([min[0]-2,min[1]-2])
  }
  const accent = section.intersect(mask)
  const main = section.subtract(mask)
  const split = accent.area()>1 && main.area()>1
  return {
    id,station,seam,offset,paths:section.toPolygons(),accents:split?accent.toPolygons():[],
    parts:split ? [mesh(main,p.gauge),mesh(accent,p.gauge)] : [mesh(section,p.gauge)],
    whole:mesh(section,p.gauge),
  }
}
export function generateKit(M, options, file) {
  const p = validate(options)
  const C = M.CrossSection
  const profile = p.preset === 'archivo' ? fromFile(M,p,file) : template(C,p)
  const {parts,moved,fragments}=makeSections(C,profile,p)
  const {width,height,bed,frame,kit,rows}=layout(C,parts,p)
  const assembled = parts.map(part=>paint(C,part,part.id?null:profile.accent,p))
  return {
    width,height,bed,rows,moved,fragments,bodies:profile.bodies||1,axis:profile.axis,
    parts:assembled,framePaths:frame.toPolygons(),frame:mesh(frame,p.gauge),
    single:mesh(kit,p.gauge),sample:sample(C,p),volume:kit.area()*p.gauge/1000,
  }
}
