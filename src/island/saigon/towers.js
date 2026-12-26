// Saigon's two great towers, from their published heights: Bitexco (262 m,
// a lotus bud with a helipad out of its side at the 52nd floor) and
// Landmark 81 (461 m, a bundle of square tubes stepping up to a spire).
import {STREET,facade,loft,lid,lofted,footprint,column,ccw,WATER,prism} from '../landmarks/kit.js'
import {grain} from '../polygon.js'
import {SITES} from './data.js'
import {Site,paint} from './site.js'

// Bitexco. The long axis lies across the way the helipad looks: over the
// river to Landmark 81.
export const PAD = {look:[.6,-.8],y:191,r:12.5,out:27}
const BIT = {x:13,z:-14,top:262}
// Half its width along and across at a height, as shares: it swells to a
// quarter of the way up and draws in to the bud's tip.
const swell = h => { const t = h/BIT.top; return t < .25 ? .9+.1*Math.sin(t/.25*Math.PI/2) : Math.pow(Math.max(0,1-((t-.25)/.79)**2.2),.62) }
function bud(site,h) {
  const k = swell(h), a = 26*k, b = 17.5*k, out = []
  // The tip leans back from the helipad's side, like a petal.
  const lean = -7*Math.max(0,h/BIT.top-.55)**1.5
  for (let i = 0; i < 24; i++) {
    const t = i*Math.PI/12, c = Math.cos(t), s = Math.sin(t), e = .8
    out.push(...site.to(a*Math.sign(c)*Math.abs(c)**e,lean+b*Math.sign(s)*Math.abs(s)**e))
  }
  return ccw(out)
}
export const padAt = () => { const l = Math.hypot(...PAD.look); return [BIT.x+PAD.look[0]/l*PAD.out,STREET+PAD.y,BIT.z+PAD.look[1]/l*PAD.out] }

function bitexco() {
  const s = new Site(BIT.x,BIT.z,PAD.look)
  const glass = paint(0x6d8ea6,'zinc'), steel = paint(0xb9c6d2,'iron'), white = paint(0xdfe6ec,'paint')
  const look = facade('glass',{pitch:2.4,floor:3.9,seed:52,coat:[.72,1.05,1.32,.12],family:[2,3]})
  // The podium, on its own outline.
  const foot = ccw(SITES[1].ring)
  prism(s.W,foot,STREET-.4,STREET+22,paint(0x8fa3b3,'stone'),{face:facade('glass',{seed:9,floor:5.5,family:[2,3]})})
  lid(s.T,[foot],STREET+22.02,paint(0x6b6876,'tar'))
  prism(s.F,foot,STREET,STREET+22,paint(0x8fa3b3,'stone'))
  footprint(s.shapes,[foot],WATER,STREET+22)
  const step = 7.8
  for (let y = 22; y < BIT.top-.1; y += step) {
    const y1 = Math.min(BIT.top,y+step), a = bud(s,y), b = bud(s,y1)
    s.skin(a,b,y,y1,glass,look)
    loft(s.F,a,b,STREET+y,STREET+y1,glass,{cap:y1 >= BIT.top})
    lofted(s.shapes,a,b,STREET+y,STREET+y1,step)
    // Pale ribs run up the bud and a ring marks each second storey.
    for (let k = 0; k < 24; k += 3) s.D.beam([a[2*k],STREET+y,a[2*k+1]],[b[2*k],STREET+y1,b[2*k+1]],.5,.5,{color:0xc9d6e0,kind:'iron'})
  }
  lid(s.T,[bud(s,BIT.top)],STREET+BIT.top,steel)
  // The helipad: a disc on a tapering bracket, with its H and rim lights.
  const p = s.at(0,PAD.y,PAD.out)
  s.D.rod([p[0],p[1]-1.6,p[2]],p,PAD.r-.6,{color:0x9fb0bf,kind:'iron'},36,PAD.r)
  s.D.rod(s.at(0,PAD.y-17,9),[p[0],p[1]-1.6,p[2]],3,{color:0xb9c6d2,kind:'iron'},14,8)
  s.F.merge(disc(p,PAD.r,white))
  column(s.shapes,p[0],p[2],p[1]-1.6,p[1],PAD.r)
  s.T.merge(disc([p[0],p[1]+.03,p[2]],PAD.r-.5,paint(0x3f5c6b,'asphalt')))
  s.D.push(p[0],p[1]+.06,p[2],s.yaw)
  const mark = {color:0xf4efe2,kind:'paint'}
  for (const x of [-2.6,2.6]) s.D.box(x,0,0,1.1,.03,8.6,mark)
  s.D.box(0,0,0,4.6,.03,1.1,mark)
  for (let k = 0; k < 48; k++) { const a = k*Math.PI/24; s.D.box(Math.sin(a)*9.2,0,Math.cos(a)*9.2,1.25,.03,.45,mark,a) }
  for (let k = 0; k < 16; k++) { const a = k*Math.PI/8; s.D.sphere(Math.sin(a)*(PAD.r-.3),.12,Math.cos(a)*(PAD.r-.3),.16,.16,.16,{color:0x8dffb0,kind:'light',glow:1.2},6,4) }
  s.D.pop()
  return s.done()
}
function disc(p,r,st) {
  const s = new Site(p[0],p[2]), ring = []
  for (let k = 0; k < 36; k++) ring.push(p[0]+r*Math.cos(k*Math.PI/18),p[2]+r*Math.sin(k*Math.PI/18))
  lid(s.T,[ccw(ring)],p[1],st)
  return s.T
}

// Landmark 81: five by five tubes, tallest at the middle.
const L81 = {x:1920,z:-2556,side:12.4,podium:26}
export const TUBES = [
  [132,196,248,214,150],
  [208,290,338,302,236],
  [262,352,399,366,286],
  [226,316,374,328,244],
  [146,232,276,220,140]
]
function landmark81() {
  const g = -grain(ccw(SITES[2].ring)), s = new Site(L81.x,L81.z,[Math.sin(g),Math.cos(g)])
  const wall = [paint(0x7ea2b8,'zinc'),paint(0x6f93ab,'zinc'),paint(0x8db0c2,'zinc')]
  const foot = ccw(SITES[2].ring)
  prism(s.W,foot,STREET-.4,STREET+L81.podium,paint(0xcfc4b4,'stone'),{face:facade('glass',{seed:81,floor:5.2,family:[2,3]})})
  lid(s.T,[foot],STREET+L81.podium+.02,paint(0x6b6876,'tar'))
  prism(s.F,foot,STREET,STREET+L81.podium,paint(0xcfc4b4,'stone'))
  footprint(s.shapes,[foot],WATER,STREET+L81.podium)
  const rib = {color:0xe6edf2,kind:'iron'}, lit = {color:0xffe2a8,kind:'light',glow:-1.1}, w = L81.side
  TUBES.forEach((row,i) => row.forEach((h,j) => {
    const u = (j-2)*w, v = (i-2)*w
    const look = facade('glass',{pitch:2.5,floor:3.9,seed:810+i*5+j,coat:[[.72,1.2,1.32,.13],[.8,1.05,1.25,.1],[.67,1.23,1.36,.14]][(i+j)%3],family:[2,3]})
    s.mass(u,v,w-.02*(i+j),w-.02*(i+j),0,h,wall[(i*2+j)%3],{face:look,top:paint(0x6a7280,'tar')})
    // White fins up its corners and a lit line round its crown.
    s.D.push(...s.at(u,0,v),s.yaw)
    for (const a of [-1,1]) for (const b of [-1,1]) {
      // Only where the corner stands clear of a taller neighbour.
      const n1 = TUBES[i]?.[j+a] ?? 0, n2 = TUBES[i+b]?.[j] ?? 0
      const y = Math.max(L81.podium,Math.min(n1,n2))
      if (h > y+1) s.D.box(a*w/2,(y+h)/2,b*w/2,.55,h-y,.55,rib)
    }
    for (const [a,b,q] of [[1,0,TUBES[i]?.[j+1]],[-1,0,TUBES[i]?.[j-1]],[0,1,TUBES[i+1]?.[j]],[0,-1,TUBES[i-1]?.[j]]])
      if ((q ?? 0) < h) s.D.box(a*w/2,h-.5,b*w/2,a ? .4 : w,.7,a ? w : .4,lit)
    s.D.pop()
  }))
  // The spire.
  const top = TUBES[2][2]
  s.mass(0,0,7,7,top,top+14,paint(0xc5d3dc,'iron'))
  s.drum(0,0,1.7,top+14,461,{color:0xdfe8ee,kind:'iron'},{top:.35})
  s.D.sphere(...s.at(0,461.4,0),.7,.7,.7,{color:0xff3a2a,kind:'light',glow:1.8})
  s.F.merge((() => { const q = new Site(...s.to(0,0),[Math.sin(s.yaw),Math.cos(s.yaw)]); q.mass(0,0,2,2,top+14,461,paint(0xdfe8ee,'iron')); return q.F })())
  return s.done()
}

export const towers = [
  {id:'bitexco',name:'Bitexco Financial Tower',at:[13,-14],bins:[1],build:bitexco,
    start:() => ({position:(([x,y,z]) => [x,y+.05,z])(padAt()),yaw:Math.atan2(-PAD.look[0],-PAD.look[1])})},
  {id:'landmark81',name:'Landmark 81',at:[1925,-2555],bins:[2],build:landmark81}
]
