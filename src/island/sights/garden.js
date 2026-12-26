// Where what stands in Kyoto stands, told once for its solids and distant
// blocks (kyoto.js) and for what is drawn in full (../real/kyoto.js). In
// (u, v) metres from the ground's corner. Worker-safe.
import {rng} from '../../world/batch.js'
import {ZONES,POND} from './zones.js'

export const [X0,Z0] = ZONES.kyoto, W = 452, D = 244
export const HILL = {u:372,v:72,a:58,b:56,top:.75,h:24}, PAGODA = [226,84], POOL = [POND.x-X0,POND.z-Z0]
export const FOOT = 180, CREST = HILL.v+HILL.b*HILL.top-.5, climb = v => HILL.h*(FOOT-v)/(FOOT-CREST)

// The townhouses of the lane, both sides and behind.
export const LANE = (() => {
  const rnd = rng(795), out = []
  let k = 0
  for (const s of [-1,1]) for (let v = 112; v < 198;) {
    const w = 6.4+rnd()*1.8, one = (u,yaw,back) => out.push({u:226+u,v:v+w/2,yaw,w,d:12.5,h:6.8+rnd()*1.8,k:k++,side:s,back})
    one(s*13.2,-s*Math.PI/2,false)
    if (rnd() < .8) one(s*30,s*Math.PI/2,true)
    v += w+.12
  }
  return out
})()
// The thousand gates: along the wall, round, and up the hill: [u, y, v, yaw].
export const GATES = (() => {
  const out = [], by = 1.75
  for (let u = 262; u < 400; u += by) out.push([u,0,214,Math.PI/2])
  for (let v = 211; v > FOOT; v -= by) out.push([402,0,v,0])
  for (let v = FOOT; v > CREST+1; v -= by) out.push([402,climb(v),v,0])
  return out
})()
// The canes of the grove, close on both sides of its walk.
export const CANES = (() => {
  const rnd = rng(796), out = []
  for (let i = 0; i < 560; i++) {
    const u = 256+rnd()*46, v = 10+rnd()*108, tall = 15+rnd()*8, a = rnd()*6.28
    if (Math.abs(u-278.2) < 3.4 || Math.hypot(u-226,v-84) < 34) continue
    out.push([u,v,tall,a,i])
  }
  return out
})()
// Stone lanterns: [u, v, how tall].
export const LANTERNS = [...[1,-1].flatMap(s => [[226+s*15,236,3],[226+s*9.4,214,3],[226+s*9.4,202,3],[226+s*17,66,2.8],[226+s*17,100,2.8]]),...Array.from({length:9},(_,i) => [280.4,16+i*13,1.5])]

// Its buildings: the name, where it stands, how high, how it is turned, how
// far it reaches from there.
export const GREAT = [
  ['gate',226,226,0,0,17],['pagoda',...PAGODA,0,0,16],['kinkaku',POOL[0]+2,POOL[1]-39,.1,0,20],['hall',85,202,0,Math.PI,33],
  ['temple',374,HILL.v,HILL.h,-Math.PI/2,40],['dance',330,172,0,0,12],
  ['laneWest',204,155,0,0,42],['laneEast',248,155,0,0,42],['gatesLow',331,214,0,0,66],['gatesHigh',402,158,0,0,48],['bamboo',279,64,0,0,52],['lanterns',240,120,0,0,90]
].map(([name,u,v,y,yaw,r]) => ({name,u,v,y,yaw,r}))
