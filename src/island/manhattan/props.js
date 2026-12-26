// Manhattan's detailed street props (render/kit.js, made by tools/street) in
// place of the dressing's light models of the same things. The light ones
// stay for distance, and for the low setting.
import {kinds} from '../dress/index.js'
import {propGeometry,propPaint} from '../../render/kit.js'

// kind -> [the kit's model, turned by, how far its full and light drawings go]
export const PROPS = {hydrant:['hydrant',0,34],bin:['basket',0,34],mailbox:['mailbox',0,40],newsbox:['newsbox',0,40],
  bench:['bench',0,40],shelter:['shelter',0,60],hotdog:['hotdog',0,45],bags:['bags',0,34]}
export function detailed(kit) {
  const material = propPaint(kit)
  for (const [name,[model,turn,near]] of Object.entries(PROPS)) {
    const make = lod => () => turn ? propGeometry(kit,model,lod).rotateY(turn) : propGeometry(kit,model,lod)
    Object.assign(kinds[name],{geometry:make(0),material,lods:[{from:{high:near,low:near/2},geometry:make(1)}]})
  }
}
