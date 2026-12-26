// Spruces: a trunk and tiers of dark boughs, baked into one mesh a wood.
import {rng} from '../../world/batch.js'
import {along} from '../halong/karst.js'

const bark = {color:0x4a3626,kind:'wood'}
const greens = [0x24402a,0x2c4b2e,0x1f3a2b,0x35542f,0x284634]
export function fir(b,x,y,z,tall,k,tiers = 5,sides = 7) {
  const r = tall*.19, leaf = {color:greens[k%greens.length],kind:'leaf'}
  b.rod([x,y-.6,z],[x,y+tall*.3,z],tall*.018+.06,bark,4,undefined,false)
  for (let i = 0; i < tiers; i++) {
    const t = i/tiers, y0 = y+tall*(.12+.80*t), y1 = y+tall*Math.min(1,.12+.80*t+.34*(1-t*.35)), R = r*(1-t*.82)
    b.rod([x+(k%3-1)*.05*i,y0,z],[x,y1,z],R,leaf,sides,0,true)
  }
}

// Where they stand on a mountain: [x, y, z, height, k]. Thick on the lower
// ledges, thinning to none at the tree line.
export const LINE = 205
const within = (s,x,y,z) => {
  const t = s.strata.find(t => y <= t.y1)
  if (!t) return false
  const a = along(t,(y-t.y0)/(t.y1-t.y0)), u = (x-s.x-a.dx)/a.s, v = (z-s.z-a.dz)/a.s
  return s.ring.every((p,i) => { const q = s.ring[(i+1)%s.ring.length]; return (q[0]-p[0])*(v-p[1])-(q[1]-p[1])*(u-p[0]) > 0 })
}
// among: the other tops of the same mountain, that some would be buried in.
export function forest(stacks,seed,among = []) {
  const rnd = rng(seed*31+5), out = []
  // (line: a mountain's own tree line, where it has one)
  for (const s of stacks) s.strata.forEach((t,j) => {
    const line = s.line ?? LINE
    const next = t.s1 == null ? s.strata[j+1] : {s:t.s1}
    if (t.notch || t.y0 > line) return
    const inner = next ? next.s/t.s : 0
    if (next && t.s-next.s < .015) return
    const area = Math.PI*(s.R*t.s)**2*(1-inner*inner), n = Math.min(700,Math.round(area/48*Math.max(.15,1-.6*Math.max(0,t.y0)/line)))
    for (let k = 0; k < n; k++) {
      const a = Math.floor(rnd()*s.ring.length), p = s.ring[a], q = s.ring[(a+1)%s.ring.length], u = rnd()
      const size = Math.sqrt(inner*inner+(1-inner*inner)*rnd()), f = t.s*size*.985
      const g = t.s1 == null ? 1 : (1-size)/(1-inner), y = t.y0+(t.y1-t.y0)*g, dx = t.to ? t.dx+(t.to.dx-t.dx)*g : t.dx, dz = t.to ? t.dz+(t.to.dz-t.dz)*g : t.dz
      if (y > line*(.8+.3*rnd())) continue
      const X = s.x+dx+(p[0]+(q[0]-p[0])*u)*f, Z = s.z+dz+(p[1]+(q[1]-p[1])*u)*f, tall = 8+rnd()*rnd()*13, kind = Math.floor(rnd()*30)
      if (!among.some(o => o !== s && within(o,X,y+3,Z))) out.push([X,y-.4,Z,tall,kind])
    }
  })
  return out
}
