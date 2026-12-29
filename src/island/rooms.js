// Buildings of the city whose street floor stands open: what is drawn and
// what stops one there is cut out of the tile, and what is inside put in its
// place (soldier/rooms). Plain data and sums: any thread. The city elsewhere
// is not touched, and costs nothing.
import {BufferAttribute,BufferGeometry} from 'three'
import {newYork} from './city.js'

const STREET = -19.2
// id: the building's in the island's data; box: its footprint [x0, z0, x1,
// z1]; top: how high the open floor goes; reach: how far out of each side
// (west, north, east, south) its front's trimmings are cut away: none where
// a neighbour stands. plan: what is inside (../soldier/rooms/plans.js).
export const ROOMS = [
  {plan:'bank',id:3609914487,tile:[-1,0],box:[-82.85,38.8,-47.75,69.4],top:STREET+4.9,reach:[1.9,0.02,1.9,1.9]},
  {plan:'chemist',id:166471372,tile:[-1,0],box:[-107.69,-6.81,-80.81,8.25],top:STREET+4.9,reach:[1.9,0.02,1.9,0.02]},
  {plan:'diner',id:2994369972,tile:[0,0],box:[-11.5,99.94,12.81,129.06],top:STREET+4.9,reach:[1.9,1.9,0.02,0.02]},
  {plan:'books',id:3529960163,tile:[-1,0],box:[-153.13,23.5,-126.06,39.19],top:STREET+4.9,reach:[1.9,0.02,1.9,1.9]},
  {plan:'hotel',id:3368615695,tile:[0,-1],box:[92.88,-105.56,121.31,-87.5],top:STREET+4.9,reach:[1.9,0.02,1.9,0.02]},
  {plan:'loft',id:725637404,tile:[-1,-1],box:[-151.75,-30,-125.69,-8.94],top:STREET+4.9,reach:[1.9,0.02,1.9,0.02]},
  {plan:'office',id:3812296748,tile:[-2,0],box:[-391.31,23.56,-364.25,38.88],top:STREET+4.9,reach:[0.02,1.9,1.9,0.02]}
]

// And three of Venice's, on the squares by the Rialto's market: those of its
// houses (sights/lagoon.js, plan) that stand in one of these boxes, in (u, v)
// metres from the lagoon's corner, begin only over the open floor.
export const STOREY = 4.9
export const LAGOON_ROOMS = [
  {plan:'vetreria',box:[328.78,133.45,351.88,144.72]},
  {plan:'osteria',box:[389.46,144.73,408.59,156]},
  {plan:'tipografia',box:[329.09,170.28,351.15,181.55]}
]
export const opened = (u, v) => LAGOON_ROOMS.some(({box:[a,b,c,d]}) => u > a && u < c && v > b && v < d)

export const roomsIn = t => !newYork ? [] : ROOMS.filter(r => r.tile[0] === t.i && r.tile[1] === t.j)
export const within = ({box:[a,b,c,d],reach:[w,n,e,s]}, x, z) => x > a-w && x < c+e && z > b-n && z < d+s

// The triangles of a geometry less what is in a room: those in it left out,
// those that go up through its ceiling cut off there. Every attribute is
// carried along, so windows keep their places.
export function hollow(g, room) {
  if (!g?.index) return g
  const p = g.attributes.position, idx = g.index.array, low = STREET+.2, {top} = room, names = Object.keys(g.attributes)
  const keep = [], more = Object.fromEntries(names.map(n => [n,[]]))
  let n = p.count, cut = false
  const blend = (i, j) => {
    const t = (top-p.getY(i))/(p.getY(j)-p.getY(i))
    for (const name of names) { const {array:a,itemSize:s} = g.attributes[name], at = g.attributes[name]
      for (let k = 0; k < s; k++) more[name].push(whole(at,a[i*s+k],a[j*s+k],t)) }
    return n++
  }
  for (let k = 0; k < idx.length; k += 3) {
    const t = [idx[k],idx[k+1],idx[k+2]], y = t.map(i => p.getY(i))
    if (Math.min(...y) >= top-.01 || Math.max(...y) <= low || !t.every(i => within(room,p.getX(i),p.getZ(i)))) { keep.push(...t); continue }
    cut = true
    if (Math.max(...y) <= top+.01) continue
    const poly = []
    for (let a = 0; a < 3; a++) {
      const i = t[a], j = t[(a+1)%3], up = p.getY(i) >= top, next = p.getY(j) >= top
      if (up) poly.push(i)
      if (up !== next) poly.push(blend(i,j))
    }
    for (let a = 2; a < poly.length; a++) keep.push(poly[0],poly[a-1],poly[a])
  }
  if (!cut) return g
  if (!keep.length) return null
  const out = new BufferGeometry()
  for (const name of names) {
    const at = g.attributes[name], a = new at.array.constructor(at.array.length+more[name].length)
    a.set(at.array); a.set(more[name],at.array.length)
    const b = new at.constructor(a,at.itemSize,at.normalized)
    if (!(b.array instanceof at.array.constructor)) throw Error('room: '+name)
    out.setAttribute(name,b)
  }
  out.setIndex(new BufferAttribute(n > 65535 ? Uint32Array.from(keep) : Uint16Array.from(keep),1))
  out.computeBoundingSphere()
  return out
}
// Half floats are kept as their bits: read, mixed and written again.
const F = new Float32Array(1), U = new Uint32Array(F.buffer)
const read = h => { const s = h&0x8000 ? -1 : 1, e = h>>10&31, m = h&1023; return e ? s*2**(e-15)*(1+m/1024) : s*2**-14*(m/1024) }
const write = v => {
  F[0] = v
  const x = U[0], s = x>>>16&0x8000, e = (x>>>23&255)-112
  if (e <= 0) return s
  if (e > 30) return s|0x7bff
  return Math.min(0x7fff,(s|e<<10|x>>>13&1023)+(x>>>12&1))
}
// (What is the same at both ends, as the flat fields are, stays to the bit.)
const whole = (at, a, b, t) => a === b ? a : at.isFloat16BufferAttribute ? write(read(a)+(read(b)-read(a))*t) : at.array instanceof Float32Array ? a+(b-a)*t : Math.round(a+(b-a)*t)

// A collision shape there: gone, or only what of it is over the ceiling.
// s: {x, y, z, w, h, d, r}.
export function lifted(room, s) {
  const {top} = room, w = s.r || Math.max(s.w,s.d)/2
  if (!within(room,s.x,s.z) || s.y-s.h/2 >= top-.05 || s.y+s.h/2 < STREET+.2 || w > 30) return s
  const high = s.y+s.h/2
  return high <= top+.3 ? null : {...s,y:(top+high)/2,h:high-top}
}
