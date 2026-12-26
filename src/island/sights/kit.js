// More to build with than abroad/kit.js has: sloping solids, trees of
// their own colours, lamps, and the curved roofs of Kyoto.
import {Site as Plain} from '../abroad/kit.js'
import {STREET,WATER,Far} from '../water/kit.js'
import {copse} from '../halong/scenery.js'

export {STREET,WATER,Far}
const flat = {yaw:0,world:(x,y,z) => [x,y,z]}
export class Site extends Plain {
  // A sloping solid from a to b (world points on its top), w wide.
  ramp(a,b,w,thick = 1) { const low = p => [p[0],p[1]-thick/2,p[2]]; this.box.beam(flat,low(a),low(b),w,thick,{tag:'building'}) }
  // The same thing drawn near and far.
  both(draw) { draw(this.near); draw(this.far) }
  bulb(u,y,v,r,color,power = 1,phase = null) { this.lamps.bulb(this.world(u,y,v),r,color,power,phase) }
}
// A piece of the harbour (../water/index.js) from a site and its trees.
export const piece = (name,S,trees,{plain,empty,centre,reach,...more}) => ({name,near:plain ? empty : S.near,far:S.far,solids:S.box.list,strokes:S.lamps.list,
  centre,reach,mirrored:false,...more,trees,meshes:(ctx,o) => [...trees.length ? [copse(name,trees)] : [],...more.extra?.(ctx,o) ?? []]})
export const iron = {color:0x24282b,kind:'iron'}, light = {color:0xffc983,kind:'light',glow:-1.7}

// A flat ring of ground at height y, x and z in the frame, facing up.
export function ground(b,ring,y,style) {
  // Convex or nearly so: a fan from the middle.
  let x = 0, z = 0
  const n = ring.length/2
  for (let k = 0; k < n; k++) { x += ring[2*k]/n; z += ring[2*k+1]/n }
  for (let k = 0; k < n; k++) {
    const a = [ring[2*k],y,ring[2*k+1]], c = [ring[2*((k+1)%n)],y,ring[2*((k+1)%n)+1]]
    const up = (c[0]-x)*(a[2]-z)-(c[2]-z)*(a[0]-x) > 0
    up ? b.tri([x,y,z],a,c,style) : b.tri([x,y,z],c,a,style)
  }
}
export const pad = (b,x0,z0,x1,z1,y,style) => b.quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],style)

// Trees are the city's own (dress/grove.js), told where, how tall and of
// what colour: a hue of its street trees, or CHERRY, BLUSH, MAPLE, SPRING.
export const CHERRY = 20, BLUSH = 21, MAPLE = 22, SPRING = 23
export const plant = (list,rnd,x,y,z,tall,hue = SPRING,broad = 1) =>
  list.push([x,y,z,rnd()*6.28,broad*(.85+rnd()*.3),tall,broad*(.85+rnd()*.3),Math.floor(rnd()*16),hue,.9+rnd()*.16])

// A street lamp of cast iron, one light or three.
export function lamppost(S,u,y,v,tall = 5) {
  const b = S.near
  b.rod([u,y,v],[u,y+.8,v],.2,iron,8,.12); b.rod([u,y+.8,v],[u,y+tall,v],.09,iron,6,.06)
  b.rod([u,y+tall,v],[u,y+tall+.7,v],.2,light,6,.3); b.rod([u,y+tall+.7,v],[u,y+tall+1.1,v],.4,iron,6,.05)
  S.bulb(u,y+tall+.4,v,.5,0xffc27c,1)
}

// A hipped roof with the old curve: shallow at the eaves, steep to the
// ridge, its corners lifted. w, d: over the eaves; ridge: its length along
// x (0 for a spire's point); y: the eaves; rise: to the ridge.
export function swept(b,w,d,ridge,y,rise,style,under,{lift = .9,steps = 5,cuts = 8,flat = 0} = {}) {
  const X = t => (w+(ridge-w)*t)/2, Z = t => (d+(flat-d)*t)/2, H = t => y+rise*(.42*t+.58*t*t)
  const p = (side,s,t) => {
    const up = lift*s**4*(1-t)**3, x = X(t), z = Z(t)
    return side%2 ? [(side === 1 ? 1 : -1)*x,H(t)+up,(side === 1 ? -s : s)*z] : [(side === 0 ? s : -s)*x,H(t)+up,(side === 0 ? 1 : -1)*z]
  }
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < steps; i++) for (let k = 0; k < cuts; k++) {
      const s0 = 2*k/cuts-1, s1 = 2*(k+1)/cuts-1, t0 = i/steps, t1 = (i+1)/steps
      const q = [p(side,s0,t0),p(side,s1,t0),p(side,s1,t1),p(side,s0,t1)]
      i === steps-1 && (side%2 || !ridge) && !flat ? b.tri(q[0],q[1],q[2],style) : b.quad(...q,style)
    }
    // The edge of the eaves, and the boards under them.
    for (let k = 0; k < cuts; k++) {
      const a = p(side,2*k/cuts-1,0), c = p(side,2*(k+1)/cuts-1,0), low = q => [q[0],q[1]-.32,q[2]], back = q => [q[0]*.62,y+.1,q[2]*.62]
      b.quad(low(a),low(c),c,a,under); b.quad(low(c),low(a),back(a),back(c),under)
    }
    // The hip's own ridge.
    for (let i = 0; i < steps; i++) { const a = p(side,1,i/steps), c = p(side,1,(i+1)/steps); b.beam([a[0],a[1]+.12,a[2]],[c[0],c[1]+.12,c[2]],.3,.36,under) }
  }
  if (ridge) { b.box(0,y+rise+.25,0,ridge+.6,.7,.55,under); for (const s of [1,-1]) b.box(s*(ridge/2+.3),y+rise+.7,0,.35,.9,.5,under) }
}
