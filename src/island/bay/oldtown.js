// The old town on the land side of the lagoon: more of Venice's houses
// (sights/lagoon.js tells them with its own), in rows along streets that
// follow the quay round, with squares, churches, lamps and stone underfoot.
// In the city's own frame; lagoon.js turns it into its (u, v).
import {rng} from '../../world/batch.js'
import {real,dyed} from '../real/layers.js'
import {pad,plant,SPRING,CHERRY,STREET} from '../sights/kit.js'
import {at,A,B,C,D,E,OLD,ROWS,LANES,SPAN} from './layout.js'

const DEEP = 13, HALF = 3.6, STOP = D+478
const turning = t => t > A && t < B || t > C && t < D
// Metres to one of t, d out.
const pace = (t,d) => turning(t) ? d*Math.PI/600 : 1

// The squares: [t, d], a church on each, looking to the water.
export const SQUARES = [[157,130],[467,54],[B+166,54],[C+40,130],[C+262,130],[D+141,54],[D+329,130]]
const yawOf = (n,out) => Math.atan2(out*n[0],out*n[1])
// A domed church and a bell tower like the lagoon's own (sights/lagoon.js),
// at the two corners the streets turn.
export const BIG = [['dome2','salute',A+150,122,34,37],['tower2','tower',C+150,132,9,19]].map(([name,what,t,d,r,room]) => { const [x,z,nx,nz] = at(t,d); return {name,what,x,z,yaw:yawOf([nx,nz],-1),r,room} })

let told = null
export function town() {
  if (told) return told
  const rnd = rng(9241), houses = [], lamps = [], campi = []
  for (const [t,d] of SQUARES) { const [x,z,nx,nz] = at(t,d); campi.push({x,z,yaw:yawOf([nx,nz],-1),church:true}) }
  const squares = campi.map(c => [c.x-Math.sin(c.yaw)*4,c.z-Math.cos(c.yaw)*4])
  const row = (d0,out,from,to,cuts) => {
    const stops = [from,...cuts.filter(t => t > from+6 && t < to-6),to]
    for (let i = 0; i+1 < stops.length; i++) {
      const lane = t => (cuts.includes(t) || t === from || t === to ? HALF : 0)/pace(t+(t === stops[i] ? .1 : -.1),d0)
      let t = stops[i]+lane(stops[i]), first = true
      const end = stops[i+1]-lane(stops[i+1])
      while (true) {
        const p = pace(t+.01,d0), left = (end-t)*p
        if (left < 6) break
        let w = Math.min(left,8+rnd()*4.6)
        if (left-w < 6) w = left > 13 ? left/2 : left
        const m = t+w/2/p, [x,z,nx,nz] = at(m,d0+DEEP/2)
        t += w/p+.02
        if (squares.some(([a,b]) => Math.hypot(x-a,z-b) < 19) || BIG.some(b => Math.hypot(x-b.x,z-b.z) < b.room+4)) { if (houses.length) houses.at(-1).shut?.(); first = true; continue }
        const last = end-t < .5, floors = 4+Math.floor(rnd()*3), rise = 3.5+rnd()*.5, yaw = yawOf([nx,nz],out)
        // Which of its sides the way along runs to.
        const [ax,az] = at(m-1,d0), [bx,bz] = at(m+1,d0), ahead = (bx-ax)*Math.cos(yaw)-(bz-az)*Math.sin(yaw) > 0
        const h = {x,z,yaw,w:w-.04,d:DEEP,floors,rise,h:1+floors*rise,ends:ahead ? [first,last] : [last,first],lamp:rnd() < .34}
        // A square beside it leaves its end wall in the open.
        h.shut = () => { h.ends[ahead ? 1 : 0] = true }
        houses.push(h)
        first = turning(m)
        if (turning(m)) h.shut()
      }
    }
  }
  const block = (d0,d1,from,to) => {
    const out = d1-DEEP
    row(d0,-1,from,to,d0 > 50 ? LANES : LANES.filter(t => !turning(t)))
    row(d0+DEEP+.4,1,from,to,d0 > 50 ? LANES : LANES.filter(t => !turning(t)))
    row(out-DEEP-.4,-1,from,to,LANES); row(out,1,from,to,LANES)
  }
  for (const [d0,d1] of ROWS) block(d0,d1,0,STOP)
  block(197,261,9,300)
  for (const h of houses) delete h.shut
  // The fishermen's houses on the light's isle, up both sides of its road.
  for (const s of [-1,1]) for (const [far,n] of [[15,7],[33,5]]) for (let i = 0, z = 940; i < n; i++) {
    const w = 8+rnd()*3, floors = 2+Math.floor(rnd()*2), front = far === 15 ? -s : s
    houses.push({x:SPAN.x+s*far+(z-920)*.07,z:z+w/2,yaw:Math.atan2(front,0),w,d:10,floors,rise:3.4,h:1+floors*3.4,ends:[true,true],lamp:i%2 === 0})
    z += w+(i%3 === 1 ? 5 : .6)
  }
  for (const [d,by] of [[3.4,26],[92,34]]) for (let t = 6; t < STOP; t += by/pace(t,Math.max(d,20))) { const [x,z] = at(t,d); lamps.push([x,z]) }
  for (let x = -205; x < -35; x += 26) lamps.push([x,342])
  return told = {houses,lamps,campi}
}

// What lies underfoot, and the few trees: along the sea front and the quay.
export function ground(S,trees) {
  const paving = real('slabs',{color:0xb7ab98,kind:'stone'},0x8c8882), kerb = dyed('marble',0xdfd4be,{glow:-.2}), rnd = rng(77)
  const quad = (t0,t1,d0,d1) => {
    for (const [b,y] of [[S.near,STREET+.05],[S.far,STREET+.3]]) {
      const [p,q,r,s] = [at(t0,d0),at(t1,d0),at(t1,d1),at(t0,d1)].map(([x,z]) => [x,y,z])
      b.quad(p,q,r,s,paving)
    }
  }
  for (let t = -44; t < E+13; t += 9.5) for (const [d0,d1] of [[0,54],[54,108],[108,OLD]]) quad(t,Math.min(t+9.5,E+13),d0,d1)
  for (let t = -36; t < 300; t += 12) for (const [d0,d1] of [[OLD+32,228],[228,272]]) quad(t,t+12,d0,d1)
  for (const [b,y] of [[S.near,STREET+.05],[S.far,STREET+.3]]) for (let x = -222; x < -27; x += 39) pad(b,x,317,x+39,344,y,paving)
  // The kerb along the water.
  for (let t = 0; t < E-1; t += 11) { const [p,q] = [at(t,.4),at(Math.min(E,t+11),.4)]; S.near.beam([p[0],STREET+.12,p[1]],[q[0],STREET+.12,q[1]],.7,.26,kerb,[0,1,0]) }
  for (let x = -210; x < -30; x += 24) plant(trees,rnd,x,STREET,333+rnd()*2,8+rnd()*3,x%48 ? SPRING : CHERRY)
  for (let d = 18; d < 200; d += 26) { const [x] = at(0,d); plant(trees,rnd,x,STREET,327,9+rnd()*3,SPRING); }
  for (const t of [52,262,365,570,B+55,B+277,D+47,D+235,D+423]) for (const s of [-7,7]) { const [x,z] = at(t+s,54+(rnd()-.5)*2); plant(trees,rnd,x,STREET,z,7+rnd()*3,rnd() < .4 ? CHERRY : SPRING) }
}
