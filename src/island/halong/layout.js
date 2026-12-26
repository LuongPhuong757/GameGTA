// Where everything in the bay stands, in the island's frame (metres; x up
// the avenues, away from the city's quay; z toward the East River). The
// islets grow out from the quay one beside another, each within a web's
// reach of the last, so the whole bay can be crossed without touching the
// water. The same every time. Plain data: any thread.
import {rng} from '../../world/batch.js'
import {STREET,WATER} from '../water/kit.js'
import {FAR_PLACES} from '../clearings.js'

export {STREET,WATER}
// The bay's own extent, and where the world ends past it (past the city's
// northern quay, while the bay is put away: ../clearings.js).
export const BAY = [6480,-2450,10300,2350]
export const EDGE = FAR_PLACES ? 11900 : 7300

// The sights, each with the clear water round it.
export const PIER = {x0:6388,x1:6530,z:62,width:16}
export const VILLAGE = {x:7560,z:-300,r:150}
export const ARCH = {x:6960,z:240,r:78,h:104}
export const CAVE = {x:8420,z:-900,r:150,h:118}
export const TITOP = {x:8230,z:640,r:92,h:112}
export const ROOSTERS = {x:7080,z:-690}
export const INCENSE = {x:7760,z:1180}
const CLEAR = [
  [PIER.x0+90,PIER.z,95],[PIER.x1,PIER.z,70],[VILLAGE.x,VILLAGE.z,VILLAGE.r],[ROOSTERS.x,ROOSTERS.z,60],[INCENSE.x,INCENSE.z,48],
  // The beach's bay, toward the city.
  [TITOP.x-150,TITOP.z,70]
]
// The least and the most open water between an islet and the one it stands by.
export const GAP = [38,88]

// {x, z, r, h, seed, kind}: r its reach on the water, h its top over the
// street. kind: 'rock', or 'arch', 'cave', 'beach' for the sights'.
export function islets() {
  const [x0,z0,x1,z1] = BAY, rnd = rng(20794), out = []
  const add = (x,z,r,h,kind = 'rock') => out.push({x,z,r,h,kind,seed:1000+out.length*37})
  add(ARCH.x,ARCH.z,ARCH.r,ARCH.h,'arch')
  add(CAVE.x,CAVE.z,CAVE.r,CAVE.h,'cave')
  add(TITOP.x,TITOP.z,TITOP.r,TITOP.h,'beach')
  const clear = (x,z,r) => CLEAR.every(([a,b,c]) => Math.hypot(x-a,z-b) > r+c) &&
    out.every(k => Math.hypot(x-k.x,z-k.z) > r+k.r+GAP[0])
  // A first row across from the quay, a web's reach off it.
  for (let z = z0+120; z < z1-60; z += 150+rnd()*60) {
    const r = 38+rnd()*30, x = 6480+r+rnd()*20
    if (clear(x,z,r)) add(x,z,r,44+r*.75+rnd()*30)
  }
  for (let tries = 0; tries < 26000 && out.length < 215; tries++) {
    const from = out[Math.floor(rnd()*out.length)], a = rnd()*2*Math.PI
    const big = rnd(), r = 34+big*big*80
    const d = from.r+r+GAP[0]+rnd()*(GAP[1]-GAP[0]), x = from.x+Math.sin(a)*d, z = from.z+Math.cos(a)*d
    if (x-r < x0 || x+r > x1 || z-r < z0 || z+r > z1 || !clear(x,z,r)) continue
    add(x,z,r,40+r*.62+rnd()*rnd()*92)
  }
  return out
}
// More of them past the world's end, seen and never reached.
export function beyond() {
  const rnd = rng(6151), out = []
  for (let k = 0; k < 4000 && out.length < 150; k++) {
    const x = 7300+rnd()*7600, z = -5600+rnd()*11200, r = 60+rnd()*90
    if (x < 10960+r && Math.abs(z) < 3500+r) continue
    // Not where the Alps and the Aegean lie (../abroad/layout.js).
    if (x+r > 10300 && Math.abs(z) < 4300+r) continue
    if (x < 9200 && z < 0 && z > -4400) continue
    if (out.some(o => Math.hypot(x-o.x,z-o.z) < (r+o.r)*1.05)) continue
    out.push({x,z,r,h:70+r*.8+rnd()*90,kind:'rock',seed:90000+k})
  }
  return out
}

// Boats at anchor: [x, z, yaw, kind]; kept off the islets.
export function anchorage(rocks) {
  const rnd = rng(881), out = [[PIER.x1-40,PIER.z-34,0,'junk'],[PIER.x1-52,PIER.z+38,Math.PI,'junk']]
  const free = (x,z,r) => rocks.every(k => Math.hypot(x-k.x,z-k.z) > k.r*1.12+r) && out.every(o => Math.hypot(x-o[0],z-o[1]) > 70) &&
    Math.hypot(x-VILLAGE.x,z-VILLAGE.z) > 120 && Math.hypot(x-ROOSTERS.x,z-ROOSTERS.z) > 36 && Math.hypot(x-INCENSE.x,z-INCENSE.z) > 34
  for (const [x,z] of [[TITOP.x-165,TITOP.z-46],[TITOP.x-170,TITOP.z+50],[CAVE.x-205,CAVE.z+40],[VILLAGE.x-150,VILLAGE.z+80],[ARCH.x-125,ARCH.z-60]])
    if (free(x,z,14)) out.push([x,z,rnd()*2*Math.PI,'junk'])
  for (let k = 0; k < 5000 && out.length < 46; k++) {
    const x = 6620+rnd()*3500, z = -2200+rnd()*4300
    if (free(x,z,17)) out.push([x,z,rnd()*2*Math.PI,rnd() < .7 ? 'junk' : 'sampan'])
  }
  return out
}
