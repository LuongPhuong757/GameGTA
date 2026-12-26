// Ha Long Bay, beyond the city's northern quay: limestone islets out of a
// jade sea, close enough together to swing between, with a fishing village
// afloat among them, junks under brown sails, an arch, a cave and a beach.
// It takes the place of the city north of 112th Street (../coast.js). Its
// parts join the harbour's (../water/index.js), told the same way.
import {Batch,Strokes,WATER} from '../water/kit.js'
import {inside} from '../water/isles.js'
import {islandAir} from '../water/index.js'
import {FAR_PLACES} from '../clearings.js'
import {moorings} from '../water/passage.js'
import {islets,beyond,anchorage,EDGE} from './layout.js'
import {stacksOf,bodies,feet} from './karst.js'
import {scenery,copse,stone} from './scenery.js'
import {afloat,village,bodiesOf} from './afloat.js'
import {crags,ranges,lands as abroad} from '../abroad/layout.js'
import {alps,slopes,shoreline} from '../abroad/alps.js'
import {matterhorn} from '../sights/alps.js'
import {quay,pier,beach,cave,figures} from './places.js'

let made = null
export function bay() {
  if (made) return made
  // Put away (../clearings.js), the bay is only the city's own Matterhorn.
  if (!FAR_PLACES) return made = {rocks:[matterhorn()],summit:{x:0,y:0,z:0},boats:[],far:[],edge:EDGE}
  const plain = islets(), rocks = [...plain.map(k => ({...k,stacks:stacksOf(k)})),...figures(),...crags(),matterhorn()]
  const top = rocks.find(k => k.kind === 'beach').stacks[0], last = top.strata.at(-1)
  const summit = {x:top.x+last.dx,y:last.y1,z:top.z+last.dz}
  const boats = [...anchorage(plain).map(([x,z,yaw,kind],k) => ({kind:kind+k%(kind === 'junk' ? 3 : 2),x,z,yaw})),...village()]
  return made = {rocks,summit,boats,far:[...beyond().map(k => ({...k,stacks:stacksOf(k)})),...ranges()],edge:EDGE}
}

function rockPiece() {
  const {rocks,far,summit} = bay()
  const solids = rocks.flatMap(k => bodies(k.stacks).map(([x,y,z,w,h,d,yaw,r,slope = 0]) =>
    ({x,y,z,w:r ? 2*r : w,h,d:r ? 2*r : d,yaw,r,slope,tag:'building',grip:true,roof:true,camera:true})))
  return {name:'Ha Long islets',near:new Batch(),far:new Batch(),solids,strokes:[],centre:[8400,0,0],reach:0,
    meshes:ctx => {
      ctx.shoal = shoal([...rocks.flatMap(k => feet(k.stacks)),...lands(),...slope()])
      // Where one can be set down though the map has water there: the
      // islets, the village's floats and the tall ships off the Battery
      // (game/routes/travel.js).
      const {boats} = bay(), ships = moorings().filter(m => m[2] === 'ship')
      ctx.perch = (x,z) => ctx.shoal(x,z) || boats.some(b => !b.kind.startsWith('sampan') && Math.hypot(b.x-x,b.z-z) < 6) ||
        ships.some(([a,b]) => Math.hypot(a-x,b-z) < 9)
      return scenery(ctx,rocks,far,summit)
    }}
}

// The Alps past the bay, one ground of their own.
const alpsPiece = () => ({name:'The Alps',near:new Batch(),far:new Batch(),solids:slopes(),strokes:[],centre:[11400,0,-1000],reach:0,
  meshes:ctx => [alps(ctx,stone(ctx,{alpine:true}),ctx.material({name:'Spruces of the Alps',aerial:islandAir}))]})

// Whether a point is on rock, by the islets of its square.
const SQUARE = 250
export function shoal(rings) {
  const cells = new Map()
  for (const ring of rings) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
    for (let i = 0; i < ring.length; i += 2) { x0 = Math.min(x0,ring[i]); x1 = Math.max(x1,ring[i]); z0 = Math.min(z0,ring[i+1]); z1 = Math.max(z1,ring[i+1]) }
    for (let i = Math.floor(x0/SQUARE); i <= Math.floor(x1/SQUARE); i++) for (let j = Math.floor(z0/SQUARE); j <= Math.floor(z1/SQUARE); j++) {
      const key = i+','+j
      if (!cells.has(key)) cells.set(key,[])
      cells.get(key).push(ring)
    }
  }
  return (x,z) => (cells.get(Math.floor(x/SQUARE)+','+Math.floor(z/SQUARE)) ?? []).some(ring => inside(ring,x,z))
}

// The boats and the village, with a lamp or two to each by night.
function afloatPiece() {
  const {boats} = bay(), strokes = new Strokes()
  for (const {kind,x,z,yaw} of boats) {
    const c = Math.cos(yaw), s = Math.sin(yaw), at = (u,y,v) => [x+u*c+v*s,WATER+y,z-u*s+v*c]
    if (kind.startsWith('junk')) for (const [u,y,r,color] of [[2.4,29.3,.35,0xfff0d0],[-9.6,25,.25,0xffc67a],[7,7.2,.5,0xffb056],[0,7.2,.5,0xffb056],[-8,7.2,.5,0xffb056]]) strokes.bulb(at(u,y,0),r,color,.9)
    else if (!kind.startsWith('sampan')) { strokes.bulb(at(1,2.9,1.2),.45,0xffb866,1); strokes.bulb(at(-5,2.9,1.2),.3,[0xff8a5a,0x7ad0ff,0xffd27a][Math.abs(Math.round(x))%3],.8) }
  }
  return {name:'Ha Long afloat',near:new Batch(),far:new Batch(),solids:boats.flatMap(bodiesOf),strokes:strokes.list,centre:[7600,0,0],reach:0,
    meshes:ctx => { afloat(ctx,boats); return [] }}
}

export function halong() {
  if (!FAR_PLACES) return [rockPiece()]
  const {summit} = bay(), walk = quay(), sands = beach(summit), hall = cave()
  const planted = {name:'Ha Long trees',near:new Batch(),far:new Batch(),solids:[],strokes:[],centre:[6400,0,0],reach:0,
    meshes:ctx => {
      for (const [x,y,z,color] of hall.lights) ctx.light?.(x,y,z,46,color,1.7)
      return [copse('Ha Long quay',walk.trees),copse('Ti Top',sands.trees)]
    }}
  return [rockPiece(),alpsPiece(),afloatPiece(),...walk.pieces,pier(),sands.piece,hall,planted]
}
// The islets' outlines, for the maps.
export const outlines = () => [...bay().rocks.flatMap(k => feet(k.stacks)),...slope()]
// The shores past the bay, and the foot of its Alps.
export const lands = () => FAR_PLACES ? abroad() : []
const slope = () => FAR_PLACES ? [shoreline()] : []
