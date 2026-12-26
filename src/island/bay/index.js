// The city on the bay beside the tiles built from its data (tools/bay):
// the water and all that stands in it or round it. Told as a landmark that
// brings the harbour (../landmarks/index.js).
import {Batch} from '../water/kit.js'
import {harbour} from '../water/index.js'

import {shoal} from '../halong/index.js'
import {bodies,feet} from '../halong/karst.js'
import {scenery,stone} from '../halong/scenery.js'
import {venice,shores} from '../sights/venice.js'
import {kyoto} from '../sights/kyoto.js'
import {ZONES,brim} from '../sights/zones.js'
import {rocks,isle,SPAN,EDGES} from './layout.js'
import {range,slopes} from './range.js'
import {span,TOP} from './span.js'
import {lighthouse} from './light.js'
import {sky} from './sky.js'
import {BLOCKS} from './data.js'

// Boats: down the bay from the old town, and up and down the sea past it.
export const LANES = {
  bay:[[72,392],[165,1200],[225,1700],[900,1760]],
  sea:[[-1700,1800],[-300,1690],[300,1760],[1700,1830]],
  sails:[[-900,1650],[-200,1850],[700,1660]]
}
export const FERRIES = [{name:'Phà Vịnh Mây',lane:LANES.bay,hull:0,speed:6,phase:.1,count:2,halfLength:20.8}]
export const FLEET = [['junk','bay',3.4,.35,1],['junk','sea',3.2,.2,1],['junk','sea',3.2,1.1,1],['sloop','sails',3,.1,1],['sloop','sails',3.1,.7,1],['sloop','sea',2.9,.55,1],['tug','sea',4.4,.8,1]]

function rockPiece() {
  const {rocks:near,far} = rocks()
  const solids = [...near.flatMap(k => bodies(k.stacks)),...slopes(EDGES)].map(([x,y,z,w,h,d,yaw,r,slope = 0]) =>
    ({x,y,z,w:r ? 2*r : w,h,d:r ? 2*r : d,yaw,r,slope,tag:'building',grip:true,roof:true,camera:true}))
  return {name:'The rocks',near:new Batch(),far:new Batch(),solids,strokes:[],centre:[0,0,0],reach:0,
    meshes:ctx => {
      const wet = shoal(near.filter(k => k.z > 250).flatMap(k => feet(k.stacks)))
      ctx.shoal = wet
      ctx.perch = (x,z) => wet(x,z)
      return [...scenery(ctx,near,far,{x:1e6,z:1e6}),range(ctx,stone(ctx,{alpine:true}))]
    }}
}

const vista = {
  id:'bay',name:'Vịnh Mây',at:[SPAN.x,SPAN.z-150],suppress:false,
  build(api) {
    const plain = !!api.ctx.approach
    const {sea,land} = harbour(api.ctx,{water:false,bridges:false,tier:api.far,build:api.build,collide:api.collide,
      list:[span(),lighthouse(),venice({plain}),kyoto({plain}),...sky(),rockPiece()],
      bounds:[-1700,-400,1700,1600],jade:-1e5,waterfront:{boxes:BLOCKS,sites:[],towers:[]},sailing:{lanes:LANES,fleet:FLEET,ferries:FERRIES}})
    api.ctx.ends = EDGES
    return {sea,land,start:{position:[SPAN.x,TOP+1,SPAN.z],yaw:Math.atan2(SPAN.x,SPAN.z),pitch:.3}}
  }
}
export const entries = [vista]

// The land off the mainland, as the maps draw it (../offshore.js).
export const shoreline = () => [
  ...rocks().rocks.filter(k => k.z > 250).flatMap(k => feet(k.stacks)).flatMap(r => [{kind:0,rings:[r]},{kind:1,rings:[r]}]),
  {kind:1,rings:[isle()]},...shores().map(r => ({kind:0,rings:[r]})),{kind:1,rings:[ZONES.kyoto]},{kind:2,rings:[brim(1)]}
]
