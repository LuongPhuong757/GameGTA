// Where everything in the city on the bay stands, in its own frame (metres;
// x north, z east, over the water). An old town in a lagoon at the head of
// the bay; the town's belts of streets round it on the land side, each an
// even way out from the last, so the avenues fan out at its two corners;
// towers behind them to the north and west, a temple quarter to the south,
// hills all round and snow over those. A bridge runs out over the bay to an
// island with a light, and rocks stand in the water the rest of the way
// round. Plain data: any thread, and the data tool (tools/bay).
import {rng} from '../../world/batch.js'
import {STREET,WATER} from '../water/kit.js'
import {stacksOf} from '../halong/karst.js'
import {ZONES} from '../sights/zones.js'

export {STREET,WATER}
// The lagoon's box, whose north-east corner is open to the bay.
export const LAGOON = {x0:-222,z0:-320,x1:223,z1:317}
// The way along the belts, the same on every one: down the south side from
// the bay, round a corner, along the back, round the other, up the north.
const SOUTH = 620, TURN = 300, BACK = 445, NORTH = 495
export const A = SOUTH, B = A+TURN, C = B+BACK, D = C+TURN, E = D+NORTH
// A point t along, d out from the lagoon's edge: [x, z, the way out x, z].
export function at(t,d) {
  const L = LAGOON
  if (t <= A) return [L.x0-d,300-t,-1,0]
  if (t < B) { const a = (t-A)/TURN*Math.PI/2, x = -Math.cos(a), z = -Math.sin(a); return [L.x0+x*d,L.z0+z*d,x,z] }
  if (t <= C) return [L.x0+t-B,L.z0-d,0,-1]
  if (t < D) { const a = (t-C)/TURN*Math.PI/2, x = Math.sin(a), z = -Math.cos(a); return [L.x1+x*d,L.z0+z*d,x,z] }
  return [L.x1+d,L.z0+t-D,1,0]
}
// And back: [t, d] of a point on the land side.
export function find(x,z) {
  const L = LAGOON
  if (z >= L.z0) return x < 0 ? [300-z,L.x0-x] : [D+z-L.z0,x-L.x1]
  if (x < L.x0) return [A+TURN*Math.atan2(L.z0-z,L.x0-x)/(Math.PI/2),Math.hypot(x-L.x0,z-L.z0)]
  if (x > L.x1) return [C+TURN*Math.atan2(x-L.x1,L.z0-z)/(Math.PI/2),Math.hypot(x-L.x1,z-L.z0)]
  return [B+x-L.x0,L.z0-z]
}
// How far out the town is built, by the way along.
export const reach = t => t < 305 ? 274 : t < A-20 ? 178 : t < A+150 ? 374 : t <= C+75 ? 474 : 584

// The old town: from the quay (0) to the boulevard's kerb. Streets of it,
// [from, to] out, with rows of houses between; lanes across at LANES.
export const OLD = 162, ROWS = [[22,86],[98,OLD]]
export const LANES = [0,105,210,310,415,520,A,A+100,A+200,B,B+111,B+222,B+333,C,C+100,C+200,D,D+94,D+188,D+282,D+376,D+470]
// The new town's belts, [middle, width between the buildings' fronts], and
// how wide the avenues out are.
export const BELTS = [[178,32],[284,20],[384,20],[484,20],[584,20]], AVENUE = 20

// The bridge: from the north shore to the light's island.
export const SPAN = {x:607,z:235,main:460,side:150,from:-273,to:690,top:112}
export const ISLE = {x:607,z:1040,r:140}
export const LIGHT = [676,1112]
const wobble = (a,k) => 1+.07*Math.sin(3*a+k)+.05*Math.sin(5*a+2*k)
export const isle = () => { const out = []; for (let k = 0; k < 48; k++) { const a = 2*Math.PI*k/48, r = ISLE.r*wobble(a,1); out.push(ISLE.x+r*Math.cos(a),ISLE.z+r*Math.sin(a)) } return out }

// The mainland, wound as the lagoon cuts it: the bay's shore, then out past
// the hills and round behind them.
export const LAND = [
  223,190, 223,-320, -222,-320, -222,317, -27,317, -27,345,
  -222,345, -430,338, -560,352, -700,340, -860,360, -1010,340, -1180,372, -1400,330, -1900,300,
  -1900,-1900, 1900,-1900, 1900,260, 1420,240, 1240,268, 1080,238, 950,252, 860,205, 760,190
]
// What is green of it: all past the town's last streets.
export function green() {
  const out = [], edge = 10
  for (let t = 0; t <= E-25; t += 10) {
    const d = reach(t), [x,z] = at(t,(t >= 305 && t < A-20 ? OLD+30 : d)+edge)
    out.push(x,Math.min(z,t ? 300 : 335))
  }
  const [x] = at(E-25,reach(E)+edge)
  return [...out,x,182,860,200,950,247,1080,233,1240,262,1420,235,1890,255,1890,-1890,-1890,-1890,-1890,295,-1400,325,-1180,366,-1010,335,-860,354,-700,335,-560,346]
}

// Whether a circle keeps off the town, the temples, the lagoon, the bridge
// and the way out of the lagoon to the sea.
const box = (x,z,r,[x0,z0,x1,z1]) => { const dx = Math.max(x0-x,0,x-x1), dz = Math.max(z0-z,0,z-z1); return dx*dx+dz*dz > r*r }
const kyoto = [Math.min(...ZONES.kyoto.filter((v,i) => !(i&1))),Math.min(...ZONES.kyoto.filter((v,i) => i&1)),Math.max(...ZONES.kyoto.filter((v,i) => !(i&1))),Math.max(...ZONES.kyoto.filter((v,i) => i&1))]
export const TEMPLES = kyoto
export function clear(x,z,r) {
  if (!box(x,z,r+16,kyoto) || !box(x,z,r+26,[SPAN.x-14,SPAN.z-400,SPAN.x+14,ISLE.z]) || !box(x,z,r+30,[-222,-320,223,400])) return false
  if (!box(x,z,r+20,[kyoto[0]-10,kyoto[3],-416,15])) return false
  // The way to the sea from the Grand Canal's mouth.
  if (z > 317 && Math.abs(x-60-.12*(z-317)) < r+34 && z < 1750) return false
  if (Math.hypot(x-ISLE.x,z-ISLE.z) < ISLE.r+14+r) return false
  if (z < 330 && x < 1200) for (let k = 0; k < 16; k++) {
    const a = k*Math.PI/8, [t,d] = find(x+r*Math.cos(a),z+r*Math.sin(a))
    if (t > -45 && t <= E+20 && d < reach(Math.max(0,Math.min(E,t)))+16) return false
  }
  return true
}

let told = null
// The rocks: green limestone in the bay and round the town, near enough one
// to the next to swing between. The mountains behind are range.js's.
export function rocks() {
  if (told) return told
  const rnd = rng(60217), out = []
  const add = (x,z,r,h,kind = 'rock') => { const k = {x,z,r,h,kind,seed:1000+out.length*37}; out.push({...k,stacks:stacksOf(k)}); return true }
  const apart = (x,z,r,least) => out.every(o => Math.hypot(x-o.x,z-o.z) > (r+o.r)*least.of+least.gap)
  // The bay: grown out from the lagoon's front, the bridge and the isle.
  const water = {of:1,gap:36}, wet = []
  // The isle's own cliffs, round its far side.
  for (const [a,r,h] of [[-.55,30,34],[-.1,36,62],[.95,24,20],[1.95,34,44],[2.35,40,82],[2.8,34,50],[3.25,30,30]]) { add(ISLE.x+Math.cos(a)*ISLE.r*.93,ISLE.z+Math.sin(a)*ISLE.r*.93,r,h); wet.push(out.at(-1)) }
  for (const [x,z,r,h] of [[-120,440,44,70],[190,432,38,62],[330,300,34,54],[424,420,46,96],[770,420,52,104],[455,1040,40,60],[-300,452,40,84]]) if (clear(x,z,r-14)) { add(x,z,r,h); wet.push(out.at(-1)) }
  add(-260,900,82,108,'arch'); wet.push(out.at(-1))
  for (let tries = 0; tries < 30000 && wet.length < 74; tries++) {
    const from = wet[Math.floor(rnd()*wet.length)], a = rnd()*2*Math.PI, big = rnd(), r = 32+big*big*64
    const d = from.r+r+38+rnd()*44, x = from.x+Math.sin(a)*d, z = from.z+Math.cos(a)*d
    if (z < 380+r || z > 1500 || x < -900 || x > 1250 || !clear(x,z,r) || !apart(x,z,r,water)) continue
    add(x,z,r,38+r*.7+rnd()*rnd()*90); wet.push(out.at(-1))
  }
  // The headlands' cliffs, standing in the sea at the shore.
  for (const [x0,x1] of [[-1450,-470],[905,1500]]) for (let x = x0; x < x1; x += 96+rnd()*40) {
    const r = 56+rnd()*30, z = 318+rnd()*36
    if (clear(x,z,r)) add(x,z,r,64+rnd()*80)
  }
  // Hills, low by the town, rising behind.
  const near = {of:.80,gap:0}
  for (let tries = 0; tries < 9000 && out.length < 230; tries++) {
    const x = -1500+rnd()*3000, z = -1450+rnd()*1750, [t,d] = find(x,z), past = d-reach(Math.max(0,Math.min(E,t)))
    if (past < 40 || Math.hypot(x,z+100) > 1330) continue
    const r = 52+Math.min(60,past*.16)+rnd()*26
    if (!clear(x,z,r) || !apart(x,z,r,near)) continue
    add(x,z,r,34+Math.min(130,past*.32)+rnd()*46)
  }
  const far = []
  // More rocks out to sea, seen and never reached.
  for (let k = 0; k < 1600 && far.length < 64; k++) {
    const x = -3600+rnd()*7200, z = 1800+rnd()*3600, r = 60+rnd()*90
    if (far.some(o => Math.hypot(x-o.x,z-o.z) < (r+o.r)*1.15)) continue
    const s = {x,z,r,h:60+r*.8+rnd()*90,kind:'rock',seed:90000+k}
    far.push({...s,stacks:stacksOf(s)})
  }
  return told = {rocks:out,far}
}
// Where the world ends, on the slopes of the mountains behind it.
export const EDGES = [-1750,-1700,1750,1900]
