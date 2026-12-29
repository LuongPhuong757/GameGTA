// Where everything in Venice stands: its islands, and on them the palaces,
// the houses, the squares and the lamps. Told once, for what is solid and
// far (venice.js) and for what is drawn in full (../real/venice.js).
// In (u, v) metres from the lagoon's corner. Worker-safe.
import {rng} from '../../world/batch.js'
import {STREET,WATER} from '../water/kit.js'
import {LAGOON} from './zones.js'
import {bay} from '../city.js'
import {town,BIG} from '../bay/oldtown.js'
import {opened} from '../rooms.js'

export const [X0,Z0] = LAGOON, H = 637, MOAT = 11, BED = WATER-3
export const bend = v => 222+70*Math.sin(2*Math.PI*v/H), BROAD = 17
const rim = v => Math.min(434,430-(v-495)*170/142)
export const RIALTO = [X0+bend(159),Z0+159], MARK = {u0:0,u1:434,v0:335,v1:480}
export const FEET = [159,478.5], PATH = 3.4

export function islands() {
  const out = [], GAP = 4.5
  const cell = (v0,v1,left,right,side) => {
    const mid = (v0+v1)/2, wide = right(mid)-left(mid)
    if (wide > 165 && side !== 'mark') { const m = left(mid)+wide*(side === 'left' ? .46 : .54); out.push({v0,v1,left,right:() => m-GAP,side:side === 'left' ? 'inner' : side},{v0,v1,left:() => m+GAP,right,side:side === 'left' ? side : 'inner'}) }
    else out.push({v0,v1,left,right,side})
  }
  const L = [MOAT,112,215,322,425,530,H-MOAT], R = [MOAT,100,215,330]
  for (let i = 0; i+1 < L.length; i++) cell(L[i]+(i ? GAP : 0),L[i+1]-(i+2 < L.length ? GAP : 0),() => MOAT,v => bend(v)-BROAD,'left')
  for (let i = 0; i+1 < R.length; i++) cell(R[i]+(i ? GAP : 0),R[i+1]-GAP,v => bend(v)+BROAD,rim,'right')
  cell(MARK.v0,MARK.v1,v => bend(v)+BROAD,rim,'mark')
  cell(505,600,v => bend(v)+BROAD,rim,'salute')
  return out
}
// The straight way through the eastern islands, wider than an alley, and
// the bridges that carry it: [u0, v0, u1, v1]. Whatever house stands in one
// is cut back or left out (plan()).
export const LANES = [[366,37.3,432,43.3],[353,64,359,94],[353,106,359,134],[353,168,359,210],[364,246,370,325],[351,506,363,537]]
// The bridges besides those from island to island: [from, to, width].
export const SPANS = [[[433.4,40.3],[446,40.3],6],[[356,94.9],[356,105.1],5],[[356,209.9],[356,220.1],5],[[367,324.9],[367,335.6],5],[[360,479.4],[360,505.6],6]]
// Where the lanterns and banners stand: the way in stretches, `half` from
// its middle to them.
export const WAY = [{from:[432,40.3],to:[368,40.3],half:2.7},{from:[356,66],to:[356,94],half:2.7},{from:[356,106],to:[356,134],half:2.7},{from:[350,159],to:[324,159],half:5.4},{from:[356,170],to:[356,209],half:2.7},{from:[367,248],to:[367,324],half:2.7},{from:[367,336],to:[367,356],half:3.4},{from:[360,430],to:[360,478],half:5},{from:[357,507],to:[357,536],half:5.4}]
// Every bridge there is, told by venice.js as it builds them.
export const CROSSINGS = []
const outline = c => { const n = Math.ceil((c.v1-c.v0)/6), p = []; for (let i = 0; i <= n; i++) { const v = c.v0+(c.v1-c.v0)*i/n; p.push(X0+c.left(v),Z0+v) } for (let i = n; i >= 0; i--) { const v = c.v0+(c.v1-c.v0)*i/n; p.push(X0+c.right(v),Z0+v) } return p }
// The islands' outlines, in the island's frame: land, and the map's.
export const shores = () => islands().map(outline)

// Its great buildings: the name, what draws it (../real/marco.js) with what
// it must know, where it stands, and how far it reaches from there.
export const GREAT = [
  ['wing0','wing',[122,14,21],301,364,0,62],['wing1','wing',[101,14,21],291.5,434,Math.PI,52],['wing2','wing',[53,14,19],228,399,Math.PI/2,28],
  ['clock','clock',[],367,364,0,8],['tower','tower',[],350,436,0,9],['basilica','basilica',[],396,396,-Math.PI/2,30],['doge','doge',[],402,454,0,28],
  ['pillar0','pillar',[1],352,473,0,3],['pillar1','pillar',[0],368,473,0,3],['salute','salute',[],bend(545)+BROAD+42,545,-Math.PI/2,34],['rialto','rialto',[],bend(159),159,Math.PI/2,30],
  // Two more on the land side, in the city on the bay.
  ...bay ? BIG.map(b => [b.name,b.what,[],b.x-X0,b.z-Z0,b.yaw,b.r]) : []
].map(([name,what,args,u,v,yaw,r]) => ({name,what,args,u,v,yaw,r}))

// The palaces along both banks of the Grand Canal, open at its bridges;
// behind them the houses in double rows between the alleys, round a square
// or two on each island. Each with its quarter: what is drawn together.
let told = null
function cut(houses) {
  const out = []
  let near = []
  for (const h of houses) {
    let u0 = h.u-h.w/2, u1 = h.u+h.w/2, v0 = h.v-h.d/2, v1 = h.v+h.d/2, gone = false, hit = false
    for (const [a,b,c,d] of LANES) {
      if (u0 >= c || u1 <= a || v0 >= d || v1 <= b) continue
      hit = true
      // The side that leaves most of it.
      const best = [[a-u0,() => u1 = a,(a-u0)*(v1-v0)],[u1-c,() => u0 = c,(u1-c)*(v1-v0)],[b-v0,() => v1 = b,(b-v0)*(u1-u0)],[v1-d,() => v0 = d,(v1-d)*(u1-u0)]].sort((p,q) => q[2]-p[2])[0]
      best[1]()
      if (u1-u0 < 4.6 || v1-v0 < 6) gone = true
    }
    if (hit) near.push([h.u,h.v])
    if (!gone) out.push(hit ? {...h,u:(u0+u1)/2,v:(v0+v1)/2,w:u1-u0,d:v1-v0} : h)
  }
  // Windows where a wall has come to stand open.
  return out.map(h => {
    if (!near.some(([u,v]) => Math.hypot(u-h.u,v-h.v) < 24)) return h
    const bare = s => !out.some(o => o !== h && Math.abs(o.v-h.v) < 3 && Math.abs(s > 0 ? o.u-o.w/2-h.u-h.w/2 : h.u-h.w/2-o.u-o.w/2) < .7), west = bare(-1), east = bare(1)
    return {...h,ends:h.yaw ? [h.ends[0] || east,h.ends[1] || west] : [h.ends[0] || west,h.ends[1] || east]}
  })
}
export function plan() {
  if (told) return told
  const rnd = rng(421), cells = islands(), palaces = [], houses = [], campi = [], lamps = [], open = (v,r) => FEET.some(f => Math.abs(f-v) < 9+r)
  let k = 0
  for (const s of [-1,1]) for (const c of cells) {
    if (c.side === 'inner' || c.side === (s < 0 ? 'right' : 'left') || (s < 0) !== (c.side === 'left') || c.side === 'mark' || c.side === 'salute') continue
    for (let v = c.v0+1; v < c.v1-13;) {
      const w = Math.min(c.v1-1-v,14+rnd()*7), m = v+w/2
      if (open(m,w/2)) { v += 2; continue }
      if (w > 12) palaces.push({u:bend(m)+s*(BROAD+9.4),v:m,yaw:(s < 0 ? 1 : -1)*Math.PI/2-Math.atan2(bend(m-5)-bend(m+5),10),w,d:16,h:23+rnd()*7,k:k++})
      v += w+.4+(rnd() < .22 ? 2.6 : 0)
    }
  }
  for (const c of cells) {
    if (c.side === 'mark') continue
    const V = c.v1-c.v0-2*PATH, rows = Math.max(1,Math.round((V+3)/28)), pitch = (V+3)/rows, d = (pitch-3)/2
    const mid = (c.v0+c.v1)/2, cu = (c.left(mid)+c.right(mid))/2, wide = c.right(mid)-c.left(mid), campo = c.side === 'salute' ? [bend(545)+BROAD+42,545,43] : wide > 58 ? [cu+(c.side === 'left' ? -8 : 8)+(rnd()-.5)*wide*.2,c.v0+PATH+pitch*(Math.floor(rnd()*rows)+.5),15] : null
    for (let r = 0; r < rows; r++) for (const q of [0,1]) {
      const v = c.v0+PATH+r*pitch+d*(q+.5), at = f => [v-d/2,v,v+d/2].map(f)
      let a = Math.max(...at(c.left))+(c.side === 'right' || c.side === 'salute' ? (c.side === 'right' ? 20.5 : 4) : PATH), z = Math.min(...at(c.right))-(c.side === 'left' ? 20.5 : PATH), first = true, since = 0
      while (a < z-6) {
        const w = Math.min(z-a,7.6+rnd()*4.4), m = a+w/2
        if (campo && Math.abs(m-campo[0]) < campo[2]+w/2 && Math.abs(v-campo[1]) < campo[2]+d/2-2) { a += 2; first = true; continue }
        if (c.side !== 'inner' && FEET.some(f => Math.abs(f-v) < d/2+3) && Math.abs(m-bend(v)) < 62) { a += 2; first = true; continue }
        const last = a+w > z-8 || since > 4 && rnd() < .5, floors = 4+Math.floor(rnd()*3), rise = 3.5+rnd()*.5
        houses.push({u:m,v,yaw:q ? 0 : Math.PI,w,d,floors,rise,h:1+floors*rise,ends:q ? [first,last] : [last,first],k:k++,lamp:rnd() < .3})
        first = last; since = last ? 0 : since+1
        a += w+(last ? 3 : .02)
      }
    }
    for (let u = c.left(c.v0)+8; u < c.right(c.v0)-6; u += 24) for (const v of [c.v0+.9,c.v1-.9]) if (u > c.left(v)+3 && u < c.right(v)-3) lamps.push([u,v])
    const lines = []
    if (c.side !== 'salute') for (let r = 0; r+1 < rows; r++) for (let n = 0; n < 5; n++) {
      const v = c.v0+PATH+(r+1)*pitch-1.5
      lines.push([c.left(v)+26+rnd()*Math.max(1,c.right(v)-c.left(v)-52),8+rnd()*6,v])
    }
    if (campo && c.side !== 'salute') campi.push({u:campo[0],v:campo[1],yaw:rnd() < .5 ? 0 : Math.PI,church:campi.length%2 === 0,k:k++})
    c.lines = lines
  }
  // Those that stand open below (../rooms.js) have no wall there, nor a lamp.
  houses.splice(0,houses.length,...cut(houses).map(h => opened(h.u,h.v) ? {...h,open:true,lamp:false} : h))
  // In the city on the bay the old town goes on past the lagoon.
  if (bay) {
    const more = town(), here = o => { const {x,z,...h} = o; return {...h,u:x-X0,v:z-Z0,k:k++} }
    houses.push(...more.houses.map(here)); campi.push(...more.campi.map(here)); lamps.push(...more.lamps.map(([x,z]) => [x-X0,z-Z0]))
  }
  // Quarters some seventy metres across.
  const groups = new Map()
  for (const [list,kind] of [[palaces,'palaces'],[houses,'houses']]) for (const h of list) {
    const key = Math.floor(h.u/72)+','+Math.floor(h.v/106.5)
    if (!groups.has(key)) groups.set(key,{palaces:[],houses:[],lines:[],churches:[]})
    groups.get(key)[kind].push(h)
  }
  for (const c of cells) for (const l of c.lines ?? []) if (!LANES.some(([a,b,z,d]) => l[0] > a-1 && l[0] < z+1 && l[2] > b-1 && l[2] < d+1)) groups.get(Math.floor(l[0]/72)+','+Math.floor(l[2]/106.5))?.lines.push(l)
  for (const c of campi) if (c.church) [...groups.values()].flatMap(g => g.houses.map(h => [Math.hypot(h.u-c.u,h.v-c.v),g])).sort((a,b) => a[0]-b[0])[0][1].churches.push(c)
  const quarters = [...groups.values()].map(g => {
    const all = [...g.palaces,...g.houses], u0 = Math.min(...all.map(h => h.u-h.w/2)), u1 = Math.max(...all.map(h => h.u+h.w/2)), v0 = Math.min(...all.map(h => h.v-h.d/2)), v1 = Math.max(...all.map(h => h.v+h.d/2))
    return {...g,box:[X0+u0,X0+u1,Z0+v0,Z0+v1]}
  })
  return told = {cells,palaces,houses,campi,lamps,quarters}
}
