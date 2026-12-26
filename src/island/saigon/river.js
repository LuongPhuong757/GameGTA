// The Saigon river and what crosses it. The water is the island's painted
// river; the bridges are built from their centrelines (data.js): the canal
// bridges stand level with the street, the river ones climb to a deck that
// ships pass under, and Ba Son hangs from its leaning pylon.
import {Mesh} from 'three'
import {Layer,STREET,WATER,paint} from '../landmarks/kit.js'
import {Batch} from '../../world/batch.js'
import {river} from '../water/river.js'
import {strokeMesh} from '../water/strokes.js'
import {Strokes} from '../water/kit.js'
import {islandAir,crossingAir} from '../water/index.js'
import {HIGH,DECKS,WIDE} from './data.js'

const RISE = 13, RAMP = 230, STEP = 12
const tar = paint(0x4b4858,'asphalt'), concrete = paint(0xc9c0b8,'stone'), under = paint(0x8d8590,'stone',0,.7), white = paint(0xefe9dc,'paint')

const lines = HIGH.map(h => {
  const p = h.points, at = [0]
  for (let k = 2; k < p.length; k += 2) at.push(at.at(-1)+Math.hypot(p[k]-p[k-2],p[k+1]-p[k-1]))
  return {...h,at,length:at.at(-1)}
})
// The way along the bridges from every end to the nearest one that comes
// down to a street: a deck's height is a smooth climb from there.
const ends = lines.flatMap((l,i) => [{i,s:0,x:l.points[0],z:l.points[1]},{i,s:l.length,x:l.points.at(-2),z:l.points.at(-1)}])
const meets = (a,b) => a !== b && a.i !== b.i && Math.hypot(a.x-b.x,a.z-b.z) < 14
for (const e of ends) e.d = ends.some(o => meets(e,o)) ? Infinity : 0
for (let k = 0; k < 40; k++) for (const e of ends) for (const o of ends) {
  if (meets(e,o)) e.d = Math.min(e.d,o.d)
  else if (o !== e && o.i === e.i) e.d = Math.min(e.d,o.d+lines[e.i].length)
}
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t)
export const deckHeight = (i,s) => {
  const d = Math.min(ends[2*i].d+s,ends[2*i+1].d+lines[i].length-s)
  return RISE*smooth(Math.min(d,1e6)/RAMP)+.06
}
function along(l,s) {
  let k = 1
  while (k < l.at.length-1 && l.at[k] < s) k++
  const t = (s-l.at[k-1])/(l.at[k]-l.at[k-1] || 1), p = l.points
  return [p[2*k-2]+(p[2*k]-p[2*k-2])*t,p[2*k-1]+(p[2*k+1]-p[2*k-1])*t]
}

// Ba Son's pylon: on the Thủ Thiêm side, leaning back from the river.
export const PYLON = {foot:[690,-829],dir:[.874,.486],height:113,lean:34,half:14}

export function bridges() {
  const L = new Layer(), b = new Batch(), solids = [], strokes = new Strokes()
  const solid = (x,y,z,w,h,d,yaw,slope = 0) => solids.push([x,y,z,w,h,d,yaw,0,slope])
  lines.forEach((l,i) => {
    const n = Math.max(2,Math.round(l.length/STEP)), half = l.width/2+.9
    const rows = Array.from({length:n+1},(_,k) => { const s = l.length*k/n; return {s,p:along(l,s),y:STREET+deckHeight(i,s)} })
    rows.forEach((r,k) => {
      const a = rows[Math.max(0,k-1)].p, c = rows[Math.min(n,k+1)].p, m = Math.hypot(c[0]-a[0],c[1]-a[1]) || 1
      r.t = [(c[0]-a[0])/m,(c[1]-a[1])/m]
      r.e = o => [r.p[0]-r.t[1]*o,r.p[1]+r.t[0]*o]
    })
    for (let k = 0; k < n; k++) {
      const p = rows[k], q = rows[k+1], quad = (o0,y0,o1,y1,nn,st,glow) => {
        const a = p.e(o0), c = p.e(o1), d = q.e(o1), e = q.e(o0)
        L.quad([a[0],p.y+y0,a[1]],[e[0],q.y+y0,e[1]],[d[0],q.y+y1,d[1]],[c[0],p.y+y1,c[1]],nn,st,glow && {glow:[glow,glow,glow,glow]})
      }
      const side = [-p.t[1],0,p.t[0]], other = [p.t[1],0,-p.t[0]]
      quad(-half,0,half,0,[0,1,0],tar)
      quad(-half,-1.5,half,-1.5,[0,-1,0],under)
      quad(half,-1.5,half,1,side,concrete); quad(half-.3,1,half-.3,0,other,concrete)
      quad(-half,-1.5,-half,1,other,concrete); quad(-half+.3,0,-half+.3,1,side,concrete)
      quad(half-.3,1,half,1,[0,1,0],white); quad(-half,1,-half+.3,1,[0,1,0],white)
      for (const o of [-l.width/2+.5,l.width/2-.5]) quad(o-.08,.02,o+.08,.02,[0,1,0],white)
      if (k%2) quad(-.08,.02,.08,.02,[0,1,0],white)
      const dx = q.p[0]-p.p[0], dz = q.p[1]-p.p[1], run = Math.hypot(dx,dz), yaw = Math.atan2(dx,dz)
      const cx = (p.p[0]+q.p[0])/2, cz = (p.p[1]+q.p[1])/2, y = (p.y+q.y)/2
      solid(cx,y-.75,cz,2*half,1.5,run+.3,yaw,(q.y-p.y)/run)
      // A pier every third piece where the deck stands clear of the ground.
      if (k%3 === 1 && y-STREET > 3) {
        const h = y-1.5-(WATER-3)
        b.box(cx,WATER-3+h/2,cz,l.width*.55,h,1.6,{color:0xb5aba6,kind:'stone'},yaw)
        solid(cx,WATER-3+h/2,cz,l.width*.55,h,1.6,yaw)
      }
      if (k%3 === 0) {
        const e = p.e(half-.15)
        b.rod([e[0],p.y+1,e[1]],[e[0],p.y+9,e[1]],.09,{color:0x5a6472,kind:'iron'},5,.06)
        const c = p.e(half-2.2)
        b.rod([e[0],p.y+9,e[1]],[c[0],p.y+9.4,c[1]],.05,{color:0x5a6472,kind:'iron'},4)
        strokes.bulb([c[0],p.y+9.2,c[1]],.32,0xffd9a0,1)
      }
    }
  })
  pylon(b,strokes,solid)
  // The streets carried level over a canal: a slab under the roadway's own
  // sheet, with parapets.
  const land = []
  for (const d of DECKS) {
    const p = d.points, half = d.width/2+2.2
    for (let k = 2; k < p.length; k += 2) {
      const dx = p[k]-p[k-2], dz = p[k+1]-p[k-1], len = Math.hypot(dx,dz)
      if (len < .5) continue
      const nx = -dz/len*half, nz = dx/len*half, x = (p[k]+p[k-2])/2, z = (p[k+1]+p[k-1])/2, yaw = Math.atan2(dx,dz)
      land.push([[p[k-2]+nx,p[k-1]+nz,p[k-2]-nx,p[k-1]-nz,p[k]-nx,p[k+1]-nz,p[k]+nx,p[k+1]+nz]])
      b.box(x,STREET-.68,z,2*half,1.3,len+.6,{color:0x55505f,kind:'asphalt'},yaw)
      for (const a of [-1,1]) {
        b.box(x+a*nx*.97,STREET+.45,z+a*nz*.97,.28,.95,len,{color:0xe7ddcb,kind:'stone'},yaw)
        solid(x+a*nx*.97,STREET+.45,z+a*nz*.97,.28,.95,len,yaw)
      }
    }
  }
  return {layer:L,batch:b,solids,strokes,land}
}

// Two legs that spread at the deck and lean together away from the water,
// bowed like a claw, with the cables fanned to the deck from its back.
function pylon(b,strokes,solid) {
  const {foot,dir,height,lean,half} = PYLON, l = Math.hypot(...dir), ax = dir[0]/l, az = dir[1]/l
  const at = (t,side) => {
    const s = lean*t**1.6, o = side*(half*(1-t)**.75+1.1)
    return [foot[0]+ax*s-az*o,WATER-3+(height+STREET-WATER+3)*t,foot[1]+az*s+ax*o]
  }
  const N = 16, st = {color:0xf2ede4,kind:'paint'}
  for (const side of [-1,1]) for (let k = 0; k < N; k++) {
    const p = at(k/N,side), q = at((k+1)/N,side), w = 5.4-3*(k+.5)/N
    b.beam(p,q,w,w*.8,st,[ax,0,az])
    const dx = q[0]-p[0], dz = q[2]-p[2]
    solid((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,w*.8+Math.abs(dx)*.5,q[1]-p[1],w+Math.abs(dz)*.5,0)
  }
  for (const t of [.52,.72]) b.beam(at(t,-1),at(t,1),2.2,2.4,st,[ax,0,az])
  for (let k = 0; k < 28; k++) {
    const t = .48+.5*k/28
    for (const side of [-1,1]) {
      const top = at(t,side), deck = STREET+RISE+.9
      const f = 30+k*7.4, o = side*11
      strokes.line(top,[foot[0]-ax*f-az*o,deck,foot[1]-az*f+ax*o],.2,0xf4efe6,.95,.4)
      if (k%2) { const g = 24+k*2.6; strokes.line(top,[foot[0]+ax*g-az*o,deck-1.5,foot[1]+az*g+ax*o],.24,0xf4efe6,.95,.4) }
    }
    if (k%3 === 0) for (const side of [-1,1]) strokes.bulb(at(t,side),.5,[0x7fd8ff,0xff8fd0,0xffd27a][k/3%3|0],1)
  }
  strokes.bulb(at(1,0),.8,0xff3a2a,1,0)
}

export const crossings = {
  id:'saigon-river',name:'Sông Sài Gòn',at:[600,-880],suppress:false,
  build(api) {
    const {ctx} = api, sea = river(ctx,islandAir,WIDE,{add:false})
    const {layer,batch,solids,strokes,land} = bridges()
    const material = ctx.material({name:'Saigon bridges',aerial:crossingAir})
    for (const [name,g] of [['decks',layer.geometry()],['frames',batch.geometry(true)]]) {
      const m = new Mesh(g,material)
      m.name = 'Saigon bridges · '+name
      m.castShadow = true
      m.matrixAutoUpdate = false
      m.userData.dynamic = false
      ctx.scene.add(m)
    }
    const cables = strokeMesh(ctx,strokes.list,crossingAir)
    if (cables) ctx.scene.add(cables)
    return {sea,land,live:solids}
  }
}
