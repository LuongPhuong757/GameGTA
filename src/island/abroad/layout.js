// Where the two places past the bay stand, in the island's frame (metres;
// x away from the city): Hallstatt on its lake under the Alps, west
// (z < 0), and Santorini on its crater's rim, east. Both look back at the
// bay, a web's reach at a time from it over balloons. Plain data.
import {rng} from '../../world/batch.js'
import {STREET,WATER} from '../water/kit.js'
import {stack} from '../halong/karst.js'

export {STREET,WATER}
// Past here the rock is no longer the bay's (scenery.js colours it by
// place: alpine west of SPLIT, volcanic east of it), and nor is the sea.
export const FROM = 10480, SPLIT = 250

// Hallstatt: a strip of shore, its waterline at `shore(z)`.
export const LAKE = {z0:-1420,z1:-560,back:11130}
export const shore = z => 10900+22*Math.sin((z+1000)*.0085)+9*Math.sin((z+700)*.023)
export const FALLS = [11112,-1090]
export const LEDGES = [[8,88,13],[-3,58,12],[-15,36,13]]

// Santorini: a crater's rim round C, R from it to the lowest houses.
export const RIM = {x:10760,z:1280,r:300,turn:.86}
// A point r out from the rim's middle at angle a, 0 straight up the avenues.
export const polar = (r,a) => [RIM.x+r*Math.cos(a),RIM.z+r*Math.sin(a)]
// The turn that faces a front (local +z) back at the middle.
export const facing = a => Math.atan2(-Math.cos(a),-Math.sin(a))

// The crater's cliff, as the bay's rocks are told, and the fall's ledges.
// (The mountains are ./alps.js.)
export function crags() {
  const out = []
  const add = (flora,x,z,R,h,o = {}) => {
    const seed = 50000+Math.round(x*7+z*3), s = stack(rng(seed*13),x,z,R,STREET+h,{sides:10,...o})
    if (o.flat) s.strata.splice(-2)
    out.push({x,z,r:R*1.1,h,seed,kind:flora,flora,stacks:[s]})
  }
  for (let k = -5; k <= 5; k++) {
    const a = k*.262, far = Math.abs(k) > 3
    add('none',...polar(far ? 405 : 474,a),far ? 84 : 78,far ? 78-8*(Math.abs(k)-4) : 92,{lean:.2,flat:true})
    add('none',...polar(352,a+.13),62,28+7*(k&1),{lean:.35,flat:true})
  }
  for (const [r,a,R,h] of [[500,-.75,110,58],[520,-.25,120,66],[520,.25,120,64],[500,.75,110,56]]) add('none',...polar(r,a),R,h,{lean:.6})
  // The ledges the fall comes down by: [out from it, its height, its size].
  for (const [dx,h,R] of LEDGES) { add('none',FALLS[0]+dx,FALLS[1],R,h); out.at(-1).stacks[0].strata = [{y0:WATER-5,y1:STREET+h,s:1,dx:0,dz:0}] }
  // The burnt islet in the crater's middle.
  add('none',10610,1330,46,34,{lean:1}); add('none',10570,1385,34,24,{lean:1})
  return out
}
// More of the crater, past the world's end.
export function ranges() {
  const out = []
  for (const [x,z,r,h] of [[12700,1500,330,110],[12950,2050,380,150],[13400,900,300,90],[12500,3300,300,120]]) {
    out.push({x,z,r,h,seed:72000+x,kind:'none',stacks:[stack(rng(72000+x),x,z,r,STREET+h,{sides:9,lean:.9})]})
  }
  return out
}

// The ground made by hand: rings on the map, and land to be set down on.
export function lands() {
  const lake = []
  for (let z = LAKE.z0; z <= LAKE.z1; z += 20) lake.push(shore(z),z)
  lake.push(LAKE.back,LAKE.z1,LAKE.back,LAKE.z0)
  const rim = [], n = 24
  for (let k = 0; k <= n; k++) rim.push(...polar(RIM.r-4,RIM.turn*(2*k/n-1)))
  for (let k = n; k >= 0; k--) rim.push(...polar(RIM.r+175,RIM.turn*(2*k/n-1)))
  const port = []
  for (let k = 0; k <= 8; k++) port.push(...polar(258,.28+.4*k/8))
  for (let k = 8; k >= 0; k--) port.push(...polar(300,.28+.4*k/8))
  return [lake,rim,port]
}
// Balloon lines (water/passage.js): the bay to each, and one to the other.
export const LINES = [
  [[9500,-880],[10850,-1010]],
  [[9515,170],[10980,1235]],
  [[10845,-520],[10895,1000]]
]
