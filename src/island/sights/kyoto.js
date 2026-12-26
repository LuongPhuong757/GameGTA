// Kyoto, on six blocks of Chelsea: a great vermilion gate, a lane of
// timber houses up to a five-storeyed pagoda, the golden pavilion on its
// pond, a raked garden, a grove of bamboo, and a tunnel of gates that
// climbs to a temple whose stage stands out from the hill on tall posts.
// Told in (u, v) metres from the ground's corner, v toward the avenue the
// great gate opens on. Its plan is garden.js's; its buildings are drawn in
// full by ../real/kyoto.js, and as they are here from further off.
import {Batch,rng} from '../../world/batch.js'
import {bodies} from '../halong/karst.js'
import {real,dyed} from '../real/layers.js'
import {show,precinct} from '../real/kyoto.js'
import {NEAR} from '../water/near.js'
import {Far,Site,STREET,WATER,plant,piece,ground,pad,swept,CHERRY,BLUSH,MAPLE,SPRING} from './kit.js'
import {POND,brim} from './zones.js'
import {X0,Z0,W,D,HILL,PAGODA,POOL,LANE,GATES,CANES,LANTERNS} from './garden.js'

const red = dyed('plaster',0xd84a2c,{glow:-.42}), deep = dyed('beam',0xa23a26,{glow:-.3}), black = {color:0x1d1b1c,kind:'paint'}, white = dyed('plaster',0xf2ebdc,{glow:-.4})
const timber = [0x5b3f2b,0x4a3324,0x6d4c33].map(color => dyed('beam',color,{kind:'wood',glow:-.1})), pale = dyed('wood',0xb39468,{kind:'wood',glow:-.2})
const tiles = real('kawara',{color:0x4c5259,kind:'tar'}), bark = real('thatch',{color:0x5d4a38,kind:'wood'}), gold = {color:0xf0b936,kind:'iron',glow:-1}, green = {color:0x2f6b55,kind:'paint'}
const gravel = real('gravel',{color:0xa99c84,kind:'sand'},0x7c7a76), path = real('slabs',{color:0x8f887d,kind:'stone'},0x86827c), moss = real('turf',{color:0x5f8038,kind:'leaf'},0x86907c), stone = dyed('ishi',0x9c988e,{kind:'stone',glow:-.08}), step = dyed('ashlar',0xb0aa9e,{kind:'stone',glow:-.1})
const sand = dyed('gravel',0xe9e4d8,{kind:'sand'}), raked = dyed('gravel',0xcfc8b8,{kind:'sand'})
const paper = {color:0xffd9a0,kind:'glass',glow:-1.2}, scarlet = {color:0xff5a38,kind:'light',glow:-1.2}, cane = [0x6f9a3c,0x86a94a,0x5a8a3a].map(color => ({color,kind:'leaf',glow:-.12}))

// A gate: two leaning posts, the tie between them, the curved lintel.
function torii(S,h,w,{solid = true,great = false,slim = 1} = {}) {
  const b = S.near, r = h*.045*slim, lean = h*.03, tie = h*.72
  for (const s of [1,-1]) {
    b.rod([s*(w/2+lean),0,0],[s*w/2,h*.94,0],r*1.1,red,great ? 18 : 8,r*.9,false); b.rod([s*(w/2+lean),0,0],[s*(w/2+lean),h*.07,0],r*1.35,black,great ? 18 : 8)
    if (solid) S.drum(s*(w/2+lean/2),0,0,h,r*1.1,null)
  }
  b.box(0,tie,0,w+h*.24,h*.06,r*1.1,red); b.box(0,tie+h*.11,0,h*.09,h*.17,r*1.3,great ? gold : black)
  const n = great ? 12 : 4, L = w+h*.42, up = t => h*.94+h*.055*(2*t-1)**4
  for (const B of great ? [S.near,S.far] : [S.near]) for (let i = 0; i < n; i++) { const t0 = i/n, t1 = (i+1)/n; B.beam([(t0-.5)*L,up(t0),0],[(t1-.5)*L,up(t1),0],r*2.1,h*.07,red,[0,1,0]); B.beam([(t0-.5)*L*1.03,up(t0)+h*.05,0],[(t1-.5)*L*1.03,up(t1)+h*.05,0],r*2.6,h*.035,black,[0,1,0]) }
  if (great) { for (const s of [1,-1]) S.far.rod([s*(w/2+lean),0,0],[s*w/2,h*.94,0],r,red,6); S.far.box(0,tie,0,w+h*.24,h*.06,r,red) }
  if (solid) { S.mass(0,h*.9,0,L,h*.13,r*2.4,null); S.mass(0,tie-h*.03,0,w+h*.2,h*.06,r*1.4,null) }
}
function lantern(S,u,v,tall = 2.4) {
  const b = S.near, k = tall/2.4
  b.box(u,.15*k,v,.9*k,.3*k,.9*k,stone); b.rod([u,.3*k,v],[u,1.35*k,v],.17*k,stone,8); b.box(u,1.42*k,v,.8*k,.16*k,.8*k,stone); b.box(u,1.72*k,v,.5*k,.44*k,.5*k,paper); b.rod([u,1.94*k,v],[u,2.3*k,v],.72*k,stone,6,.1*k); b.sphere(u,2.36*k,v,.11*k,.15*k,.11*k,stone,6,4)
  S.bulb(u,1.72*k,v,.34*k,0xffbe74,1)
}
// What is touched of a swept roof: three blocks, each smaller.
const eaves = (S,w,d,y,rise) => { for (const [k,q] of [[.86,.28],[.6,.3],[.3,.42]]) { S.mass(0,y,0,w*k,rise*q,d*k,null); y += rise*q } }
function roof(S,w,d,ridge,y,rise,style,under,o = {}) {
  swept(S.near,w,d,ridge,y,rise,style,under,o); swept(S.far,w,d,ridge,y,rise,style,under,{...o,steps:2,cuts:2})
  eaves(S,w,d,y,rise)
}
// A storey of posts and panels, w by d, h high.
function storey(S,w,d,y,h,post,panel,n = 4,m = n,{rail = false,lit = 0} = {}) {
  const b = S.near
  S.mass(0,y,0,w-.7,h,d-.7,panel)
  for (const [wide,deepth,k,yaw] of [[w,d,n,0],[w,d,n,Math.PI],[d,w,m,Math.PI/2],[d,w,m,-Math.PI/2]]) {
    b.push(0,y,0,yaw)
    for (let i = 0; i <= k; i++) b.rod([(i/k-.5)*wide,0,deepth/2-.1],[(i/k-.5)*wide,h,deepth/2-.1],.2,post,7)
    b.box(0,h-.3,deepth/2-.1,wide,.42,.34,post); b.box(0,h*.62,deepth/2-.14,wide,.2,.2,post)
    if (lit) for (let i = 0; i < k; i++) if ((i+lit)%2) { const u = ((i+.5)/k-.5)*wide, q = wide/k-.6; b.quad([u-q/2,.25,deepth/2-.28],[u+q/2,.25,deepth/2-.28],[u+q/2,h*.6,deepth/2-.28],[u-q/2,h*.6,deepth/2-.28],paper); for (let j = 1; j < 4; j++) b.box(u-q/2+q*j/4,h*.31,deepth/2-.25,.05,h*.58,.05,post); b.box(u,h*.32,deepth/2-.25,q,.05,.05,post) }
    if (rail) { b.box(0,.05,deepth/2+.7,wide+1.8,.16,1.7,post); b.box(0,.95,deepth/2+1.4,wide+3,.1,.12,post); b.box(0,.6,deepth/2+1.4,wide+3,.07,.08,post); for (let i = 0; i <= k*2; i++) b.box((i/k/2-.5)*(wide+2.8),.5,deepth/2+1.4,.1,.95,.1,post) }
    b.pop()
  }
}

function pagoda(S) {
  const b = S.near
  S.mass(0,-1,0,24,2.2,24,stone); S.mass(0,1.2,0,19,.8,19,step)
  for (let k = 0; k < 4; k++) { b.push(0,0,0,k*Math.PI/2); for (let i = 0; i < 5; i++) b.box(0,.2+i*.4,12.9-i*.5,5,.4,.5,step); b.pop() }
  let y = 2
  for (let i = 0; i < 5; i++) {
    const w = 13-i*1.15, h = i ? 5.6-i*.15 : 7, e = w+9-i*.7, rise = i === 4 ? 6.4 : 3.6
    storey(S,w,w,y,h,red,white,3,3,{rail:i > 0,lit:1})
    // The brackets under the eaves, tier on tier.
    for (let k = 0; k < 4; k++) { b.push(0,0,0,k*Math.PI/2); for (let j = -3; j <= 3; j++) for (let q = 0; q < 3; q++) b.box(j*w/6.4,y+h-1+q*.42,w/2+.3+q*.55,.42,.26,1.3,q%2 ? green : red); b.pop() }
    y += h
    i === 4 ? roof(S,e,e,0,y,rise,tiles,red,{lift:1.5,steps:7}) : roof(S,e,e,w*.8,y,rise*.8,tiles,red,{lift:1.4,flat:w*.8})
    for (const s of [1,-1]) for (const q of [1,-1]) { b.rod([s*e/2*.97,y+.6,q*e/2*.97],[s*e/2*.97,y-.2,q*e/2*.97],.16,gold,6,.22); S.bulb(s*e/2*.94,y-.5,q*e/2*.94,.42,0xffb466,1) }
    y += i === 4 ? rise : rise*.62
  }
  // The spire of nine rings.
  S.drum(0,y-.4,0,13.4,.2,{color:0xb9883a,kind:'iron',glow:-.6},{top:.1}); b.sphere(0,y+.3,0,1,.6,1,gold,10,6)
  for (let i = 0; i < 9; i++) b.rod([0,y+1.8+i*.95,0],[0,y+2.05+i*.95,0],1.25-i*.07,gold,14)
  for (let k = 0; k < 4; k++) { const a = k*Math.PI/2; b.tri([0,y+10.4,0],[Math.sin(a)*1.4,y+11.3,Math.cos(a)*1.4],[0,y+12.4,0],gold); b.tri([0,y+12.4,0],[Math.sin(a)*1.4,y+11.3,Math.cos(a)*1.4],[0,y+10.4,0],gold) }
  b.sphere(0,y+13,0,.4,.55,.4,gold,8,6); S.bulb(0,y+13.8,0,.6,0xffd890,1)
}

// The golden pavilion: a room of plain wood under two of gold leaf.
function kinkaku(S) {
  const b = S.near, y0 = 0
  S.mass(0,-5,0,27,5,22,stone); b.box(0,y0+.1,0,26,.2,21,pale)
  storey(S,20,15.4,y0+.2,5.2,timber[0],white,5,4,{lit:1}); b.box(0,5.4,0,25,.3,20.4,timber[1])
  storey(S,20,15.4,5.6,5,gold,{...gold,color:0xe0a52c},5,4,{rail:true,lit:2}); roof(S,28,23,10,10.6,3.2,bark,gold,{lift:1.1,flat:8})
  storey(S,11.6,11.6,12.9,4.8,gold,{...gold,color:0xe0a52c},3,3,{rail:true,lit:1}); roof(S,18.6,18.6,0,17.7,4.6,bark,gold,{lift:1.1,steps:6})
  // The phoenix.
  b.rod([0,22,0],[0,23,0],.2,gold,6); b.sphere(0,23.6,0,.36,.44,.7,gold,8,5); b.rod([0,23.8,.5],[0,24.8,.8],.14,gold,5,.08)
  for (const s of [1,-1]) { const q = [[0,23.7,.3],[s*1.7,25,0],[s*1.2,23.9,-.5]]; b.tri(...q,gold); b.tri(...q.reverse(),gold) }
  for (let i = 0; i < 4; i++) { const q = [[-.12,23.6,-.5],[.12,23.6,-.5],[(i-1.5)*.4,25.2,-1.8]]; b.tri(...q,gold); b.tri(...q.reverse(),gold) }
  for (const s of [1,-1]) for (const q of [1,-1]) { for (const u of [-.2,.2]) for (const v of [-.2,.2]) b.box(s*12+u,.42,q*9.6+v,.06,.84,.06,timber[0]); b.box(s*12,.52,q*9.6,.34,.5,.34,paper); b.box(s*12,.86,q*9.6,.54,.08,.54,timber[0]); S.bulb(s*12,.55,q*9.6,.2,0xffc466,1); S.bulb(s*13,10.2,q*10.6,.4,0xffc466,1) }
  // Its fishing deck, out over the water.
  S.mass(-14,-.4,6,8,.5,7,pale,{far:false}); for (const u of [-17.4,-11]) for (const v of [3,9]) b.rod([u,-6,v],[u,3.8,v],.18,timber[1],6)
  b.push(-14,0,6); swept(b,9.4,8.6,2,3.8,2.2,bark,timber[0],{lift:.6}); b.pop()
}

export const hillRing = () => { const out = []; for (let k = 0; k < 14; k++) { const a = 2*Math.PI*k/14, r = 1+.07*Math.sin(k*2.3); out.push([HILL.a*r*Math.cos(a),HILL.b*r*Math.sin(a)]) } return out }

// One of its buildings as it is drawn past its own full model's reach.
export const grand = name => kyoto({want:name})
export const made = m => m.grand ? grand(m.grand) : precinct(m)
function apart(S,name,draw) { const near = S.near; S.near = S.want === name ? S.kept : new Batch(); draw(); S.near = near }

export function kyoto({plain = false,want = null} = {}) {
  const S = new Site(plain)
  S.far = new Far(); S.want = want; S.kept = new Batch()
  const trees = [], rnd = rng(794), {near,far} = S, b = near
  const put = (u,y,v,yaw,draw) => S.at(X0+u,STREET+y,Z0+v,yaw,draw), grow = (u,v,tall,hue,y = 0,broad = 1) => plant(trees,rnd,X0+u,STREET+y,Z0+v,tall,hue,broad)
  const area = (u0,v0,u1,v1,y,style) => S.both(b => pad(b,X0+u0,Z0+v0,X0+u1,Z0+v1,STREET+y,style))
  // The ground: gravel, with the pond left open in it, moss, and walks.
  const [pu,pv] = POOL, outer = brim(1), n = POND.n
  area(0,0,pu-62,D,.03,moss); area(pu+62,0,182,D,.03,moss); area(182,0,262,D,.03,gravel); area(262,0,W,D,.03,moss); area(pu-62,0,pu+62,pv-52,.03,moss); area(pu-62,pv+52,pu+62,D,.03,moss)
  const square = k => { const a = 2*Math.PI*k/n, m = Math.max(Math.abs(Math.cos(a))/62,Math.abs(Math.sin(a))/52); return [POND.x+Math.cos(a)/m,POND.z+Math.sin(a)/m] }
  const inner = brim(.8), mid = brim(.9)
  for (let k = 0; k < n; k++) {
    const j = (k+1)%n, P = (r,i,y) => [r[2*i],y,r[2*i+1]], A = square(k), B = square(j)
    S.both(b => {
      b.quad([A[0],STREET+.04,A[1]],P(outer,k,STREET+.04),P(outer,j,STREET+.04),[B[0],STREET+.04,B[1]],moss)
      b.quad(P(outer,k,STREET+.04),P(mid,k,STREET-1.3),P(mid,j,STREET-1.3),P(outer,j,STREET+.04),moss); b.quad(P(mid,k,STREET-1.3),P(inner,k,WATER-1),P(inner,j,WATER-1),P(mid,j,STREET-1.3),stone)
    })
    // (corners of the square the ring's rays pass by)
    if (Math.abs(A[0]-B[0]) > .1 && Math.abs(A[1]-B[1]) > .1) { const c = [Math.abs(A[0]-POND.x) > 61.9 ? A[0] : B[0],STREET+.04,Math.abs(A[1]-POND.z) > 51.9 ? A[1] : B[1]]; S.both(b => b.tri([A[0],STREET+.04,A[1]],[B[0],STREET+.04,B[1]],c,moss)) }
    const o = [(outer[2*k]+outer[2*j])/2,STREET,(outer[2*k+1]+outer[2*j+1])/2], i = [(inner[2*k]+inner[2*j])/2,WATER-1,(inner[2*k+1]+inner[2*j+1])/2]
    S.ramp(i,o,Math.hypot(outer[2*k]-outer[2*j],outer[2*k+1]-outer[2*j+1])+.6,1)
    for (let q = 0; q < 3; q++) { const t = rnd(), s = .5+rnd()*1.1, x = inner[2*k]+(inner[2*j]-inner[2*k])*t, z = inner[2*k+1]+(inner[2*j+1]-inner[2*k+1])*t; near.sphere(x,WATER+.2,z,s*1.2,s,s,stone,6,4) }
  }
  // Islets with pines, a stone bridge, lily pads.
  for (const [u,v,r] of [[pu-14,pv+4,5.5],[pu+13,pv+9,4.2],[pu+4,pv-13,3]]) put(u,0,v,0,() => {
    S.drum(0,WATER-STREET-2,0,3,r,stone,{top:r*.86,sides:9}); near.sphere(0,WATER-STREET+.9,0,r*.9,.7,r*.9,moss,10,5)
    for (let i = 0; i < 6; i++) { const a = i*1.05; near.sphere(Math.sin(a)*r,WATER-STREET+.4,Math.cos(a)*r,.9,.8,.7,stone,6,4) }
    pine(S,rnd,0,WATER-STREET+1.4,0,5+rnd()*3)
  })
  for (let i = 0; i < 34; i++) { const a = rnd()*6.28, r = 12+rnd()*16; near.rod([POND.x+Math.cos(a)*r*1.1,WATER+.1,POND.z+Math.sin(a)*r*.9],[POND.x+Math.cos(a)*r*1.1,WATER+.13,POND.z+Math.sin(a)*r*.9],.35+rnd()*.4,cane[i%3],8) }
  apart(S,'kinkaku',() => put(pu+2,.1,pv-39,0,() => kinkaku(S)))

  // The great gate, and the paved way in.
  area(218,120,234,D,.06,path); area(206,72,246,120,.06,path); area(150,206,262,218,.06,path); area(pu-4,pv+44,pu+4,206,.06,path); area(pu,202,150,210,.06,path); area(258,208,410,220,.055,path)
  apart(S,'gate',() => put(226,0,226,0,() => torii(S,28,19,{great:true})))
  apart(S,'lanterns',() => { for (const [u,v,t] of LANTERNS) put(u,0,v,0,() => lantern(S,0,0,t)) })
  // The lane of townhouses.
  for (const h of LANE) apart(S,h.side < 0 ? 'laneWest' : 'laneEast',() => put(h.u,0,h.v,h.yaw,() => townhouse(S,h)))
  for (const s of [-1,1]) { area(226+s*22-1.4,108,226+s*22+1.4,200,.05,path) }
  for (let v = 116; v < 200; v += 14) for (const s of [1,-1]) grow(226+s*40.5,v,8+rnd()*4,v%28 ? CHERRY : BLUSH)
  apart(S,'pagoda',() => put(PAGODA[0],0,PAGODA[1],0,() => pagoda(S)))
  for (let i = 0; i < 15; i++) { const a = i*.42+.2, r = 24+rnd()*9, v = PAGODA[1]+Math.cos(a)*r; if (v < 108) grow(PAGODA[0]+Math.sin(a)*r,v,9+rnd()*6,[MAPLE,CHERRY,MAPLE,BLUSH][i%4]) }

  // The raked garden, its fifteen stones, the wall round it and the hall.
  const G = [38,150,132,186]
  area(G[0],G[1],G[2],G[3],.09,sand)
  for (let v = G[1]+1; v < G[3]; v += .9) near.box(X0+(G[0]+G[2])/2,STREET+.1,Z0+v,G[2]-G[0]-1,.05,.22,raked)
  for (const [u,v,r,m] of [[52,160,2.4,3],[70,175,1.8,2],[86,158,1.6,3],[104,174,2.6,4],[121,162,1.7,3]]) put(u,0,v,rnd()*3,() => {
    near.rod([0,.02,0],[0,.16,0],r*1.6,moss,14); for (let i = 1; i < 4; i++) for (let j = 0; j < 20; j++) { const a = j*Math.PI/10, c = a+Math.PI/10, R = r*1.6+i*.5; near.beam([Math.sin(a)*R,.14,Math.cos(a)*R],[Math.sin(c)*R,.14,Math.cos(c)*R],.2,.06,raked) }
    for (let i = 0; i < m; i++) { const a = i*2.2; S.near.sphere(Math.sin(a)*r*.6,.5,Math.cos(a)*r*.6,.9+rnd()*.7,.8+rnd()*1.2,.8+rnd()*.5,stone,7,5) }
  })
  apart(S,'hall',() => put(85,0,202,Math.PI,() => { S.mass(0,-.5,0,60,1.4,17,stone); storey(S,54,11,.9,4.6,timber[0],white,12,3,{rail:true,lit:1}); roof(S,64,20,36,5.5,7,tiles,timber[1],{lift:1.1}) }))

  // The bamboo, close on both sides of its walk.
  area(276,10,280.5,122,.06,path)
  apart(S,'bamboo',() => { const near = S.near; for (const [u,v,tall,a,i] of CANES) {
    const lean = tall*.05, x = X0+u, z = Z0+v
    const top = [x+Math.sin(a)*lean,STREET+tall,z+Math.cos(a)*lean], tone = cane[i%3]
    near.rod([x,STREET,z],top,.09,tone,5,.045,false)
    for (let j = 0; j < 7; j++) { const t = .45+j*.085, q = a+j*2.4, l = 1.1+rnd()*.8, p = [x+Math.sin(a)*lean*t,STREET+tall*t,z+Math.cos(a)*lean*t], e = [p[0]+Math.sin(q)*l,p[1]+.1-rnd()*.7,p[2]+Math.cos(q)*l], o = [Math.cos(q)*.42,0,-Math.sin(q)*.42]; near.quad([p[0]-o[0]*.3,p[1],p[2]-o[2]*.3],[p[0]+o[0]*.3,p[1],p[2]+o[2]*.3],[e[0]+o[0],e[1],e[2]+o[2]],[e[0]-o[0],e[1],e[2]-o[2]],tone); near.quad([e[0]-o[0],e[1],e[2]-o[2]],[e[0]+o[0],e[1],e[2]+o[2]],[p[0]+o[0]*.3,p[1],p[2]+o[2]*.3],[p[0]-o[0]*.3,p[1],p[2]-o[2]*.3],tone) }
    if (i%5 === 0) { far.rod([x,STREET,z],top,.3,tone,3,.2,false); far.sphere(x,STREET+tall*.8,z,1.9,tall*.25,1.9,tone,5,4) }
  }
  for (const s of [1,-1]) near.box(X0+278.2+s*2.7,STREET+.65,Z0+66.5,.2,1.3,111,bark) })

  // The hill, its slopes green, and what is touched of it.
  const ring = hillRing(), hx = X0+HILL.u, hz = Z0+HILL.v, T = HILL.top, y1 = STREET+HILL.h
  S.both(b => {
    for (let i = 0; i < ring.length; i++) {
      const [ax,az] = ring[i], [cx,cz] = ring[(i+1)%ring.length], cuts = b === far ? 1 : 4
      for (let j = 0; j < cuts; j++) {
        const p = (x,z,t) => { const s = 1+(T-1)*t, w = t && t < 1 ? 1+.012*Math.sin(x*3+t*9) : 1; return [hx+x*s*w,STREET+HILL.h*t,hz+z*s*w] }, t0 = j/cuts, t1 = (j+1)/cuts
        b.quad(p(cx,cz,t0),p(ax,az,t0),p(ax,az,t1),p(cx,cz,t1),moss)
      }
    }
    b.push(hx,0,hz); ground(b,ring.flatMap(([x,z]) => [x*T,z*T]),y1+.02,gravel); b.pop()
  })
  const plainly = {dx:0,dz:0}
  for (const [x,y,z,w,h,d,yaw,r,slope = 0] of bodies([{x:hx,z:hz,R:HILL.a,ring,strata:[{y0:STREET-1,y1:STREET,s:1,...plainly},{y0:STREET,y1,s:1,s1:T,...plainly,to:plainly},{y0:y1-8,y1,s:T,...plainly}]}]))
    S.box.list.push({x,y,z,w:r ? 2*r : w,h,d:r ? 2*r : d,yaw,r,slope,tag:'building',grip:true,roof:true,camera:true})
  for (let i = 0; i < 80; i++) {
    const a = rnd()*6.28, t = rnd()*.9, s = 1+(T-1)*t, u = HILL.u+HILL.a*s*Math.cos(a), v = HILL.v+HILL.b*s*Math.sin(a)
    if (Math.abs(u-402) < 9 && v > 72 || u < 350 && Math.abs(v-HILL.v) < 32) continue
    i%3 ? grow(u,v,8+rnd()*7,[MAPLE,CHERRY,SPRING,MAPLE,BLUSH][i%5],HILL.h*t-.5) : near.sphere(X0+u,STREET+HILL.h*t,Z0+v,1+rnd(),.8+rnd()*.6,1+rnd(),i%2 ? stone : moss,6,4)
  }
  // The thousand gates: along the wall, round, and up the hill.
  const foot = 180, top = HILL.v+HILL.b*T-.5
  GATES.forEach(([u,y,v,yaw],i) => apart(S,yaw ? 'gatesLow' : 'gatesHigh',() => put(u,y,v,yaw,() => { torii(S,5.2,3.5,{solid:i%4 === 0,slim:1.25}); if (i%4 === 0) S.bulb(0,4.1,0,.2,0xffb060,1) })))
  S.ramp([X0+402,STREET,Z0+foot],[X0+402,y1,Z0+top],5.6,1.2)
  const steps = 64, run = (foot-top)/steps
  for (let j = 0; j < steps; j++) { const v = foot-(j+.5)*run, y = HILL.h*(j+1)/steps; near.box(X0+402,STREET+y/2-.05,Z0+v,5,y,run+.02,j%2 ? step : stone) }
  // The hill falls away before the head of the stair: a landing of planks on
  // posts from there to its top.
  put(402,HILL.h,(top+95)/2,0,() => {
    const l = top-95
    S.mass(0,-.5,0,5.6,.5,l,pale)
    for (const s of [1,-1]) {
      S.mass(s*2.7,0,0,.16,1,l,null)
      near.box(s*2.7,1,0,.18,.18,l,deep); near.box(s*2.7,.55,0,.1,.1,l,deep)
      for (let j = 0; j <= 4; j++) near.rod([s*2.7,0,(j/4-.5)*l],[s*2.7,1.3,(j/4-.5)*l],.12,deep,7)
      for (const z of [l/2-.6,0]) near.rod([s*2.3,-HILL.h,z],[s*2.3,-.4,z],.3,timber[2],7)
    }
  })
  far.quad([X0+399.5,STREET,Z0+foot],[X0+404.5,STREET,Z0+foot],[X0+404.5,y1,Z0+top],[X0+399.5,y1,Z0+top],step)
  far.box(X0+331,STREET+4.9,Z0+214,138,.6,4,red); far.beam([X0+402,STREET+5,Z0+foot],[X0+402,y1+5,Z0+top],4,.6,red); for (const s of [1,-1]) far.box(X0+331,STREET+2.4,Z0+214+s*1.8,138,4.8,.2,red)
  for (let u = 268; u < 396; u += 9) { grow(u,224+rnd()*5,8+rnd()*5,u%2 ? SPRING : MAPLE); grow(u+4,203-rnd()*5,8+rnd()*5,[CHERRY,SPRING,BLUSH][Math.floor(rnd()*3)]) }

  // The temple on the hill, and its stage out over the edge.
  apart(S,'temple',() => put(374,HILL.h,HILL.v,-Math.PI/2,() => {
    const b = S.near
    S.mass(0,-.4,0,52,1.8,30,stone); storey(S,42,22,1.4,7.4,deep,white,10,5,{lit:1}); roof(S,58,38,26,8.8,13.5,bark,deep,{lift:2,steps:8,cuts:12})
    for (let j = -5; j <= 5; j++) { b.rod([j*4.4,1.4,15.4],[j*4.4,8.8,15.4],.32,deep,10); S.bulb(j*4.4,6.6,15.8,.42,0xffb868,1); b.sphere(j*4.4+2.2,6.9,15.4,.5,.7,.5,j%2 ? scarlet : paper,8,6) }
    // The stage: planks, a rail with onion caps, and the lattice of posts.
    const z0 = 14, z1 = 74, w = 40, y = 1.2
    S.mass(0,y-.7,(z0+z1)/2,w,.7,z1-z0,pale)
    for (const s of [1,-1]) { b.box(s*w/2,y+1.1,(z0+z1)/2+4,.2,.2,z1-z0-8,deep); b.box(s*w/2,y+.6,(z0+z1)/2+4,.12,.12,z1-z0-8,deep) }
    b.box(0,y+1.1,z1,w,.2,.2,deep); b.box(0,y+.6,z1,w,.12,.12,deep)
    for (let j = 0; j <= 10; j++) { b.rod([(j/10-.5)*w,y,z1],[(j/10-.5)*w,y+1.5,z1],.16,deep,7); b.sphere((j/10-.5)*w,y+1.75,z1,.2,.28,.2,gold,6,5) }
    for (let j = 0; j <= 7; j++) for (const s of [1,-1]) { const z = z0+8+(z1-z0-8)*j/7; b.rod([s*w/2,y,z],[s*w/2,y+1.5,z],.16,deep,7); b.sphere(s*w/2,y+1.75,z,.2,.28,.2,gold,6,5) }
    for (let r = 0; r < 6; r++) for (let j = 0; j < 7; j++) {
      const u = (j/6-.5)*(w-3), z = z1-1.5-r*5.4
      S.mass(u,-HILL.h,z,1.1,HILL.h+y-.7,1.1,timber[2])
      for (const h of [.25,.5,.75]) { if (j < 6) b.box(u+(w-3)/12,-HILL.h*(1-h),z,(w-3)/6,.6,.45,timber[0]); if (r < 5) b.box(u,-HILL.h*(1-h)-.4,z-2.7,.45,.6,5.4,timber[0]) }
    }
    for (const s of [1,-1]) S.bulb(s*18,-HILL.h+2,z1+2,1,0xffb868,1)
  }))
  // A dancing stage hung with paper lanterns, before the hill.
  apart(S,'dance',() => put(330,0,172,0,() => {
    const b = S.near
    S.mass(0,0,0,16,1.3,16,stone); for (const u of [-6,0,6]) for (const v of [-6,0,6]) if (u || v) b.rod([u,1.3,v],[u,8,v],.3,timber[0],8)
    roof(S,22,22,7,8,6.5,bark,timber[0],{lift:1.4,flat:1})
    for (let q = 0; q < 4; q++) { b.push(0,0,0,q*Math.PI/2); for (let j = 0; j < 9; j++) for (let r = 0; r < 3; r++) { b.rod([(j-4)*1.7,5.1+r,7.3],[(j-4)*1.7,5.9+r,7.3],.34,paper,8); b.box((j-4)*1.7,5.05+r,7.3,.4,.08,.4,black) } b.pop() }
    for (let q = 0; q < 8; q++) S.bulb(Math.sin(q*.785)*8.4,6.4,Math.cos(q*.785)*8.4,.8,0xffbe70,1)
  }))

  // Cherries round the pond and the gate, pines by the garden, and a wall
  // of white plaster round it all with four ways through.
  for (let q = 0; q < 26; q++) { const a = q*.2417+.12, u = pu+57*Math.cos(a), v = pv+46*Math.sin(a); if (!(Math.abs(u-pu) < 22 && v < pv)) grow(u,v,8+rnd()*5,[CHERRY,BLUSH,MAPLE,CHERRY,SPRING][q%5]) }
  for (const s of [1,-1]) for (const [u,v] of [[24,234],[36,226],[50,234],[64,226]]) grow(226+s*u,v,9+rnd()*4,rnd() < .6 ? CHERRY : BLUSH)
  for (let u = 12; u < 200; u += 13) grow(u,236,9+rnd()*4,[CHERRY,SPRING,BLUSH][u%3])
  for (let v = 12; v < 230; v += 13) if (Math.abs(v-122) > 9) { grow(8,v,9+rnd()*5,[MAPLE,SPRING,CHERRY][v%3]); grow(445,v,9+rnd()*5,[SPRING,MAPLE,CHERRY][v%3]) }
  for (let u = 150; u < 215; u += 12) for (const v of [16,30]) grow(u+rnd()*4,v+rnd()*4,9+rnd()*6,[MAPLE,CHERRY,MAPLE,SPRING][Math.floor(rnd()*4)])
  for (const [u,v] of [[30,168],[140,152],[142,186],[30,190],[150,120],[160,60],[172,96]]) put(u,0,v,0,() => pine(S,rnd,0,0,0,7+rnd()*4))
  const wall = (u,v,l,yaw) => put(u,0,v,yaw,() => {
    S.mass(0,0,0,l,.7,1.1,stone); S.mass(0,.7,0,l,2,.8,white); for (const B of [near,far]) { B.quad([-l/2,2.6,.95],[l/2,2.6,.95],[l/2,3.3,0],[-l/2,3.3,0],tiles); B.quad([l/2,2.6,-.95],[-l/2,2.6,-.95],[-l/2,3.3,0],[l/2,3.3,0],tiles) }
    near.box(0,3.35,0,l,.22,.3,tiles); for (const y of [1.2,1.6,2]) for (const s of [1,-1]) near.box(0,y,s*.41,l,.05,.02,stone)
  })
  const side = (from,to,gaps,place) => { let a = from; for (const [g0,g1] of [...gaps,[to,to]]) { if (g0 > a) place((a+g0)/2,g0-a); a = g1 } }
  side(1,W-1,[[82,92],[210,242],[396,408]],(u,l) => wall(u,D-1.4,l,0)); side(1,W-1,[[182,192],[272,284]],(u,l) => wall(u,1.4,l,0))
  side(1,D-1,[[117,127]],(v,l) => wall(1.4,v,l,Math.PI/2)); side(1,D-1,[[208,220]],(v,l) => wall(W-1.4,v,l,Math.PI/2))
  if (want) return S.kept.geometry()
  const centre = [X0+W/2,0,Z0+D/2], reach = 440
  return piece('Kyoto',S,trees,{plain,empty:new Batch(),centre,reach,photo:true,extra:(ctx,{paint}) => {
    const lit = (u,y,v,r,power = 1) => ctx.light?.(X0+u,STREET+y,Z0+v,r,0xffab58,power)
    for (const [u,v,t] of LANTERNS) lit(u,t*.75,v,9,.8)
    for (const h of LANE) if (h.k%2) lit(h.u-h.side*8,2.5,h.v,9,.95)
    GATES.forEach(([u,y,v],i) => { if (i%8 === 0) lit(u,y+3.6,v,11,.9) })
    for (const s of [1,-1]) { lit(226+s*11,6,84,22,1.1); lit(226,6,84+s*11,22,1.1); for (const q of [1,-1]) lit(pu+2+s*13,3,pv-39+q*10,20,1.1) }
    for (const u of [60,85,110]) lit(u,3,194,16); for (const u of [324,336]) for (const v of [166,178]) lit(u,5,v,14)
    for (const v of [-18,-6,6,18]) lit(356,HILL.h+5,HILL.v+v,17,1.1)
    return show(ctx,paint,{centre,reach:reach+NEAR,make:made})
  }})
}

// A trained pine: a bent trunk, its needles in flat clouds.
function pine(S,rnd,x,y,z,tall) {
  const b = S.near, needles = [0x2f5a34,0x3a6a3a,0x274d2e], a = rnd()*6.28, dx = Math.sin(a)*tall*.12, dz = Math.cos(a)*tall*.12, trunk = {color:0x5a4030,kind:'wood'}
  b.rod([x,y,z],[x+dx,y+tall*.4,z+dz],tall*.04,trunk,6,tall*.03); b.rod([x+dx,y+tall*.4,z+dz],[x-dx*.4,y+tall*.92,z-dz*.4],tall*.03,trunk,6,.05)
  for (let k = 0; k < 8; k++) { const t = .42+k*.075, q = a+k*2.3, r = tall*(.32-.025*k), px = x+Math.sin(q)*r*.75, pz = z+Math.cos(q)*r*.75, py = y+tall*t, leaf = {color:needles[k%3],kind:'leaf'}; b.rod([x,py-tall*.05,z],[px,py,pz],.07,trunk,4); for (let j = 0; j < 3; j++) b.sphere(px+(rnd()-.5)*r*.8,py+.1+rnd()*.25,pz+(rnd()-.5)*r*.8,r*.5,tall*.045,r*.42,leaf,8,4) }
}

// A timber townhouse: a lattice front, a low upper floor, a tiled roof
// sloping to the lane, a shop's curtain and a lantern. Front at +z.
function townhouse(S,{w,d,h,k}) {
  const b = S.near, wood = timber[k%3], f = d/2, up = 3.7, plaster = k%3 === 1
  S.mass(0,0,0,w,h,d,plaster ? white : wood)
  // The roof's ridge runs along the lane: a plane down to it and one back.
  const e = f+1.1, r = h+3.1
  S.both(b => { b.quad([-w/2,h-.35,e],[w/2,h-.35,e],[w/2,r,0],[-w/2,r,0],tiles); b.quad([w/2,h-.35,-e],[-w/2,h-.35,-e],[-w/2,r,0],[w/2,r,0],tiles) })
  for (const s of [1,-1]) { s > 0 ? b.tri([w/2,h,f],[w/2,h,-f],[w/2,r-.2,0],white) : b.tri([-w/2,h,-f],[-w/2,h,f],[-w/2,r-.2,0],white); const p = z => S.world(0,h-.35+(r-h+.35)*(1-Math.abs(z)/e),z); S.ramp(p(s*e),p(0),w,.5) }
  for (let i = 0; i <= 5; i++) { const u = (i/5-.5)*(w-.2); b.beam([u,h-.24,e],[u,r+.1,0],.14,.14,tiles) }
  b.box(0,r+.12,0,w,.34,.5,tiles)
  // The pent roof over the shop.
  b.quad([-w/2,up-.5,f+1.5],[w/2,up-.5,f+1.5],[w/2,up+.4,f],[-w/2,up+.4,f],tiles); b.quad([w/2,up-.52,f+1.5],[-w/2,up-.52,f+1.5],[-w/2,up+.36,f],[w/2,up+.36,f],wood); b.box(0,up-.55,f+1.45,w,.16,.14,wood)
  // Below: a lit shop behind lattice, the way in with its curtain.
  const door = k%2 ? w*.24 : -w*.24
  b.quad([-w/2+.3,.5,f+.03],[w/2-.3,.5,f+.03],[w/2-.3,2.8,f+.03],[-w/2+.3,2.8,f+.03],paper)
  for (let u = -w/2+.3; u < w/2-.2; u += .26) if (Math.abs(u-door) > .95) b.box(u,1.6,f+.1,.09,2.6,.09,wood)
  b.box(0,.35,f+.12,w,.5,.24,wood); b.box(0,2.95,f+.12,w,.22,.2,wood)
  b.quad([door-.9,.05,f+.2],[door+.9,.05,f+.2],[door+.9,2.8,f+.2],[door-.9,2.8,f+.2],{color:0xffc98a,kind:'glass',glow:-.9})
  const cloth = {color:[0x27406b,0xa33428,0x4a5b3a,0x6b3a5a][k%4],kind:'paint'}
  for (let i = 0; i < 3; i++) b.box(door-.62+i*.62,2.35,f+.36,.56,.95,.03,cloth); b.box(door,2.86,f+.36,2,.06,.06,wood)
  // Above: a slatted window the width of the front.
  b.quad([-w/2+.5,up+.9,f+.03],[w/2-.5,up+.9,f+.03],[w/2-.5,h-.8,f+.03],[-w/2+.5,h-.8,f+.03],k%3 ? paper : {color:0x2a2622,kind:'glass'})
  for (let u = -w/2+.5; u < w/2-.4; u += .3) b.box(u,(up+h)/2+.05,f+.1,.12,h-up-1.6,.1,wood)
  for (const s of [1,-1]) b.box(s*(w/2-.1),h/2,f+.06,.2,h,.16,wood)
  if (k%2) { b.rod([-door,2,f+1.3],[-door,2.8,f+1.3],.26,scarlet,9); b.sphere(-door,2.4,f+1.3,.38,.42,.38,scarlet,9,6); S.bulb(-door,2.4,f+1.35,.4,0xff7048,1) }
  if (k%3 === 0) { b.box(-door,.35,f+.9,1.5,.08,.45,wood); for (const s of [.6,-.6]) b.box(-door+s,.17,f+.9,.08,.34,.4,wood) }
  if (k%4 === 1) { b.box(w/2-.1,4.6,f+1,.12,1.6,.9,cloth) }
}
