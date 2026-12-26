// What stands on the beaches and the quay, each drawn round (0, 0) with its
// front toward +z and its foot at y 0, through a site (../../island/sights/
// kit.js): S.at(x, y, z, yaw, S => umbrella(S)).
import * as T from 'three'
import {Batch,rng} from '../../world/batch.js'
import {dyed} from '../../island/real/layers.js'
import {islandAir} from '../../island/water/index.js'

export const board = dyed('wood',0xb59a75,{kind:'wood'}), grey = dyed('wood',0x9a8f7f,{kind:'wood'}), post = dyed('beam',0x7a6048,{kind:'wood'}), pale = {color:0xf1efe8,kind:'paint'}
export const concrete = dyed('worn',0xa9a59b,{kind:'stone'}), slab = dyed('slabs',0xa09f98,{kind:'stone'}), ashlar = dyed('ashlar',0x9d978a,{kind:'stone'}), coping = dyed('stucco',0xb7b1a4,{kind:'stone'}), thatch = dyed('thatch',0xb99a63,{kind:'wood'})
export const iron = {color:0x24282b,kind:'iron'}, steel = {color:0xaab0b4,kind:'iron'}, glass = {color:0x22313b,kind:'glass'}, lit = {color:0xffcf92,kind:'light',glow:-1.7}, rope = {color:0xc8b58c,kind:'cloth'}
// (Dyed cloth, told as paper: the island's plain light takes less of its colour.)
export const paint = color => ({color,kind:'paint'}), cloth = color => ({color,kind:'paper'})
export const WARM = 0xffc384

// A canopy of eight gores in two colours, a little out of true, on a pole.
export function umbrella(S,[one,two],turn = 0) {
  const b = S.near, n = 8, R = 1.45, H = 2.35, tip = [.10,H+.52,.05], c = [cloth(one),cloth(two)], p = (k,r) => { const a = turn+k*Math.PI*2/n; return [.06+r*Math.sin(a),H+.52*(1-(r/R)**1.5)-.05*(r/R)*Math.sin(a+1),.03+r*Math.cos(a)] }
  b.rod([0,-.1,0],[.07,H+.62,.035],.028,pale,7)
  for (let k = 0; k < n; k++) {
    const s = c[k%2], m = p(k+.5,R*.985), a = p(k,R*.55), d = p(k+1,R*.55), e = p(k,R), f = p(k+1,R)
    b.tri(tip,a,d,s); b.tri(a,e,m,s); b.tri(a,m,d,s); b.tri(d,m,f,s)
    // Its hem hangs.
    b.quad([e[0],e[1]-.17,e[2]],[m[0],m[1]-.21,m[2]],m,e,s); b.quad([m[0],m[1]-.21,m[2]],[f[0],f[1]-.17,f[2]],f,m,s)
    b.rod([.065,H+.2,.03],[(e[0]+tip[0])/2,(e[1]+tip[1])/2-.06,(e[2]+tip[2])/2],.008,steel,3)
  }
  S.drum(0,0,0,2,.07,null,{far:false})
}
// A lounger, its head toward -z: a slatted frame, a mattress, a towel.
export function lounger(S,color,towel = null) {
  const b = S.near, w = .64
  for (const s of [1,-1]) { b.box(s*w/2,.30,.22,.05,.07,1.42,board); for (const z of [-.4,.85]) b.box(s*w/2,.14,z,.05,.28,.05,board) }
  for (let k = 0; k < 6; k++) b.box(0,.34,-.4+k*.26,w,.02,.17,board)
  b.box(0,.41,.24,w*.94,.10,1.34,cloth(color))
  b.beam([0,.38,-.44],[0,.86,-1.02],w*.94,.10,cloth(color),[0,.8,.6]); b.beam([0,.31,-.44],[0,.80,-1.04],w,.03,board,[0,.8,.6])
  b.beam([0,.80,-.86],[0,.92,-1.0],w*.7,.13,cloth(0xf3f0e6),[0,.8,.6])
  if (towel) { b.box(.02,.465,.42,w*.98,.012,.62,cloth(towel)); for (const s of [1,-1]) b.box(.02+s*w*.49,.36,.42,.012,.2,.62,cloth(towel)) }
  S.mass(0,0,.05,.66,.46,1.9,null,{far:false,tag:'prop'})
}
export function sideTable(S) { S.near.rod([0,0,0],[0,.42,0],.03,pale,6); S.near.rod([0,.42,0],[0,.46,0],.24,board,10) }

// The lifeguards' tower: a cabin on splayed legs, a ramp up its back.
export function guard(S,color = 0xd9483b) {
  const b = S.near, H = 1.9, red = paint(color)
  for (const x of [1,-1]) for (const z of [1,-1]) b.beam([x*1.5,-.2,z*1.45],[x*1.2,H,z*1.15],.15,.15,post)
  for (const s of [1,-1]) { b.beam([-1.4,.5,s*1.38],[1.25,H-.15,s*1.18],.06,.1,post); b.beam([s*1.4,.5,-1.36],[s*1.22,H-.15,1.2],.06,.1,post) }
  for (let k = 0; k < 12; k++) b.box(-1.62+k*.294,H+.04,.25,.27,.08,3.5,board)
  S.mass(0,H-.12,.25,3.5,.2,3.5,null,{far:false,tag:'pier'})
  // The cabin, its boards and its open front with a counter.
  const h = 2.1, y = H+.08
  for (let k = 0; k < 9; k++) for (const [x,z,w,d] of [[0,-1.15,2.4,.06],[1.2,-.2,.06,1.9],[-1.2,-.2,.06,1.9]]) if (z < 0 && (d > .1 || true)) b.box(x,y+.115+k*.232,z,w,.222,d,k > 3 && k < 5 ? pale : red)
  for (const s of [1,-1]) b.box(s*1.2,y+h/2,.78,.12,h,.12,pale)
  b.box(0,y+.5,.76,2.3,1,.06,red); b.box(0,y+1.02,.8,2.4,.05,.3,board)
  b.quad([-1.5,y+h-.05,1.35],[1.5,y+h-.05,1.35],[1.5,y+h+.5,-.2],[-1.5,y+h+.5,-.2],pale); b.quad([1.5,y+h-.05,-1.5],[-1.5,y+h-.05,-1.5],[-1.5,y+h+.5,-.2],[1.5,y+h+.5,-.2],pale)
  for (const s of [1,-1]) b.tri([s*1.2,y+h,-1.2],[s*1.2,y+h,.85],[s*1.2,y+h+.42,-.2],red)
  S.far.box(0,y+h/2,-.2,2.6,h+.4,2.2,red); S.far.box(0,H/2,0,2.4,H,2.4,{color:0x6d5a45,kind:'wood'})
  S.mass(0,y,-.2,2.5,h,2,null,{far:false})
  // Its rail, ladder ramp, ring and flag.
  for (const s of [1,-1]) { for (const z of [.95,1.9]) b.box(s*1.68,y+.5,z,.06,1,.06,pale); for (const k of [.5,.98]) b.box(s*1.68,y+k,1.42,.05,.06,1,pale) }
  for (const k of [.5,.98]) b.box(0,y+k,1.95,3.4,.06,.05,pale)
  b.beam([0,H+.06,-1.45],[0,-.02,-5.3],1.1,.07,board,[0,1,0]); for (let k = 0; k < 9; k++) { const t = (k+.5)/9; b.box(0,(H+.1)*(1-t),-1.45-3.85*t,1.1,.04,.05,post) }
  S.ramp(S.world(0,H+.06,-1.4),S.world(0,-.02,-5.35),1.2,.2)
  const ring = (x,yy,z,r) => { for (let k = 0; k < 12; k++) { const a = k*Math.PI/6, c = a+Math.PI/6; b.rod([x+r*Math.sin(a),yy+r*Math.cos(a),z],[x+r*Math.sin(c),yy+r*Math.cos(c),z],.055,k%3 ? paint(0xe8622c) : pale,6) } }
  ring(.7,y+.52,.86,.28)
  b.rod([-1.2,y+h,-1.1],[-1.2,y+h+2.3,-1.1],.03,pale,5)
  for (let k = 0; k < 6; k++) { const q = i => [-1.2+i*.19,y+h+1.85+.06*Math.sin(i*1.3),-1.1+.09*Math.sin(i*1.1)], a = q(k), c = q(k+1); b.quad(a,c,[c[0],c[1]+.42,c[2]],[a[0],a[1]+.42,a[2]],cloth(k < 3 ? 0xd8352b : 0xf0c53a)) }
}

// Two posts, their guys and a net of real cords.
export function net(S) {
  const b = S.near, w = 4.75
  for (const s of [1,-1]) {
    b.rod([s*w,-.1,0],[s*w,2.55,0],.05,post,7); b.rod([s*w,0,0],[s*w,1.7,0],.1,cloth(0x2b6fa3),8)
    b.rod([s*w,2.5,0],[s*(w+1.6),0,.7],.012,rope,3); b.rod([s*w,2.5,0],[s*(w+1.6),0,-.7],.012,rope,3); S.drum(s*w,0,0,2.5,.1,null,{far:false})
  }
  const y = x => -.10*(1-(x/w)**2)
  for (let k = 0; k < 14; k++) { const x = -w+k*2*w/14, x1 = x+2*w/14; b.beam([x,2.43+y(x),0],[x1,2.43+y(x1),0],.02,.07,cloth(0xf4f1e8)); b.beam([x,1.45+y(x),0],[x1,1.45+y(x1),0],.02,.05,cloth(0xf4f1e8)) }
  for (let k = 0; k <= 76; k++) { const x = -w+k*2*w/76; S.lamps.line(S.world(x,1.45+y(x),0),S.world(x,2.43+y(x),0),.008,0x2a2d30) }
  for (let j = 1; j < 8; j++) for (let k = 0; k < 8; k++) { const x = -w+k*2*w/8, x1 = x+2*w/8, h = 1.45+j*.1225; S.lamps.line(S.world(x,h+y(x),0),S.world(x1,h+y(x1),0),.008,0x2a2d30) }
  // The court's tapes, and the ball left in it.
  for (const s of [1,-1]) { b.box(s*4.1,.055,0,.06,.02,16,cloth(0x2f6fa8)); b.box(0,.055,s*8,8.2,.02,.06,cloth(0x2f6fa8)) }
  b.sphere(2.3,.15,3.1,.11,.11,.11,cloth(0xf2e7b8),10,7)
}

// A bathing hut of upright boards on short legs, its door ajar or shut.
export function hut(S,color,{open = false} = {}) {
  const b = S.near, w = 2, d = 2.2, h = 2.15, y = .32, body = dyed('green',color,{color,kind:'wood'})
  for (const x of [1,-1]) for (const z of [1,-1]) b.box(x*.85,.14,z*.95,.16,.4,.16,post)
  b.box(0,y-.04,.35,w+.1,.1,d+.9,board); b.box(0,.12,1.75,1.1,.08,.35,board)
  S.mass(0,y,0,w,h,d,body); S.mass(0,0,.35,w+.1,y,d+.9,null,{far:false,tag:'prop'})
  const e = w/2+.16, D = d/2+.22
  for (const [s,q] of [[1,1],[-1,1]]) b.beam([s*e,y+h-.1,0],[0,y+h+.72,0],2*D,.07,dyed('beam',0x6f675c,{kind:'wood'}),[s*.6,.8,0])
  for (const s of [1,-1]) { b.tri([-s*w/2,y+h,s*d/2],[s*w/2,y+h,s*d/2],[0,y+h+.68,s*d/2],body); for (const t of [1,-1]) b.beam([t*(e+.02),y+h-.12,s*(D+.03)],[0,y+h+.74,s*(D+.03)],.05,.17,pale,[0,0,1]) }
  for (const x of [1,-1]) for (const z of [1,-1]) b.box(x*(w/2),y+h/2,z*(d/2),.1,h,.1,pale)
  if (open) { b.box(0,y+.95,d/2+.005,.84,1.9,.02,paint(0x2b2620)); S.at(-.42,y,d/2+.03,-1.15,S => { S.near.box(.42,.95,0,.82,1.88,.05,pale) }) }
  else { b.box(0,y+.95,d/2+.03,.84,1.88,.06,pale); for (const k of [.45,1.4]) b.box(0,y+k,d/2+.065,.7,.1,.03,body); b.sphere(.3,y+.95,d/2+.09,.035,.035,.035,iron,6,4) }
  b.rod([0,y+h+.36,d/2-.01],[0,y+h+.36,d/2+.03],.16,pale,10)
  S.far.gable ? 0 : S.far.box(0,y+h+.25,0,w*.7,.5,d,{color:0x6f675c,kind:'wood'})
}

// The beach bar: a counter under thatch, stools, a shelf of bottles, lamps.
export function bar(S) {
  const b = S.near, w = 6.4, d = 4.4, h = 2.6
  for (const x of [1,-1]) for (const z of [1,-1]) b.rod([x*w/2,-.2,z*d/2],[x*w/2,h,z*d/2],.11,post,8)
  for (const x of [1,-1]) S.drum(x*w/2,0,d/2,h,.12,null,{far:false})
  b.box(0,.08,0,w+.8,.14,d+.6,board); S.mass(0,0,0,w+.8,.15,d+.6,null,{far:false,tag:'prop'})
  S.mass(0,.15,d/2-.35,w-.4,.95,.55,dyed('beam',0x86684a,{kind:'wood'})); b.box(0,1.14,d/2-.25,w,.07,.85,board)
  S.mass(0,.15,-d/2+.15,w-.2,h-.2,.2,grey); for (const s of [1,-1]) S.mass(s*(w/2-.1),.15,-.7,.14,1.1,d-1.8,grey)
  for (const k of [1.15,1.65]) { b.box(0,k,-d/2+.42,w-1,.05,.34,board); for (let i = 0; i < 18; i++) b.rod([-w/2+.8+i*.28,k+.03,-d/2+.42],[-w/2+.8+i*.28,k+.24+.05*(i%3),-d/2+.42],.038,{color:[0x3a6b45,0xa9682c,0xd9d6c4,0x2a3d59,0xb33a31][(i*7+(k > 1.3 ? 3 : 0))%5],kind:'ceramic'},6,.02) }
  // The roof: four thick slopes, their edges ragged.
  const e = [w/2+1,d/2+1], r = 1.25, top = h+1.95, rnd = rng(77)
  for (const T2 of [b,S.far]) {
    T2.quad([-e[0],h-.15,e[1]],[e[0],h-.15,e[1]],[r,top,0],[-r,top,0],thatch); T2.quad([e[0],h-.15,-e[1]],[-e[0],h-.15,-e[1]],[-r,top,0],[r,top,0],thatch)
    T2.tri([e[0],h-.15,e[1]],[e[0],h-.15,-e[1]],[r,top,0],thatch); T2.tri([-e[0],h-.15,-e[1]],[-e[0],h-.15,e[1]],[-r,top,0],thatch)
  }
  b.quad([-e[0],h-.16,-e[1]],[e[0],h-.16,-e[1]],[e[0],h-.16,e[1]],[-e[0],h-.16,e[1]],dyed('thatch',0x6b5636,{kind:'wood'}))
  const fringe = (x0,z0,x1,z1,nx,nz) => { const n = Math.round(Math.hypot(x1-x0,z1-z0)/.16); for (let i = 0; i < n; i++) { const t = i/n, t1 = (i+1)/n, l = .28+.22*rnd(), o = .06; b.quad([x0+(x1-x0)*t1+nx*o,h-.15-l,z0+(z1-z0)*t1+nz*o],[x0+(x1-x0)*t+nx*o,h-.15-l*(.7+.5*rnd()),z0+(z1-z0)*t+nz*o],[x0+(x1-x0)*t,h-.05,z0+(z1-z0)*t],[x0+(x1-x0)*t1,h-.05,z0+(z1-z0)*t1],thatch) } }
  fringe(e[0],e[1],-e[0],e[1],0,1); fringe(-e[0],-e[1],e[0],-e[1],0,-1); fringe(e[0],-e[1],e[0],e[1],1,0); fringe(-e[0],e[1],-e[0],-e[1],-1,0)
  b.rod([-r-.2,top,0],[r+.2,top,0],.2,thatch,7); S.mass(0,h-.1,0,w+1.6,1.1,d+1.6,null,{far:false})
  for (let k = 0; k < 5; k++) { const x = -w/2+.9+k*1.15; b.rod([x,.15,d/2+.55],[x,.85,d/2+.55],.035,iron,6); b.rod([x,.85,d/2+.55],[x,.92,d/2+.55],.19,board,10); b.rod([x,.15,d/2+.55],[x,.18,d/2+.55],.2,iron,9) }
  for (const x of [-1.8,0,1.8]) { b.rod([x,h-.2,.9],[x,h-.6,.9],.008,iron,3); b.sphere(x,h-.7,.9,.11,.13,.11,lit,8,5); S.bulb(x,h-.7,.9,.2,WARM,.9) }
}

// A lamp post of the promenade: a tapered pole, a swan's neck, one shade.
export function lamp(S,{tall = 5.2,two = false} = {}) {
  const b = S.near, dark = paint(0x2d3a40)
  b.rod([0,0,0],[0,.5,0],.15,dark,10,.11); b.rod([0,.5,0],[0,tall,0],.07,dark,8,.05)
  for (const s of two ? [1,-1] : [1]) {
    let p = [0,tall,0]
    for (let k = 1; k <= 6; k++) { const a = k/6*Math.PI*.8, q = [0,tall+.45*Math.sin(a),s*.55*(1-Math.cos(a))]; b.rod(p,q,.032,dark,5); p = q }
    b.rod([0,p[1]+.02,p[2]],[0,p[1]-.16,p[2]],.09,dark,10,.09); b.rod([0,p[1]-.26,p[2]],[0,p[1]-.1,p[2]],.27,dark,12,.1); b.sphere(0,p[1]-.27,p[2],.16,.09,.16,lit,9,5)
    S.bulb(0,p[1]-.32,p[2],.34,WARM,1)
  }
  S.far.rod([0,0,0],[0,tall,0],.08,dark,3)
  S.drum(0,0,0,tall,.12,null,{far:false})
}
export function bollard(S) {
  const b = S.near, k = paint(0x2a2f33)
  b.rod([0,0,0],[0,.06,0],.3,k,12); b.rod([0,.06,0],[0,.42,0],.15,k,12,.13); b.sphere(0,.46,0,.23,.11,.23,k,12,5); b.beam([-.34,.40,0],[.34,.40,0],.09,.09,k)
  S.drum(0,0,0,.5,.2,null,{far:false})
}
// A coil of rope, a heap of net with its floats, and lobster pots.
export function coil(S,r = .32) { for (let j = 0; j < 4; j++) for (let k = 0; k < 14; k++) { const a = k*Math.PI/7, c = a+Math.PI/7, q = r-(j === 3 ? .07 : .02*j); S.near.rod([q*Math.sin(a),.04+j*.065,q*Math.cos(a)],[q*Math.sin(c),.04+j*.065,q*Math.cos(c)],.036,rope,5,.036,false) } }
export function pots(S,n = 5) {
  const b = S.near, wood = post
  for (let i = 0; i < n; i++) { const x = (i%3)*.62-.6, y = i > 2 ? .44 : 0, z = i > 2 ? .1 : 0, X = i > 2 ? x+.3 : x
    for (const s of [1,-1]) for (const t of [1,-1]) b.beam([X+s*.24,y+.03,z+t*.4],[X+s*.24,y+.40,z+t*.4],.035,.035,wood)
    for (const h of [.03,.40]) { for (const s of [1,-1]) { b.beam([X+s*.24,y+h,z-.42],[X+s*.24,y+h,z+.42],.035,.035,wood); b.beam([X-.24,y+h,z+s*.4],[X+.24,y+h,z+s*.4],.035,.035,wood) } }
    for (let k = 0; k < 7; k++) { b.rod([X+.24,y+.05,z-.36+k*.12],[X+.24,y+.4,z-.30+k*.10],.007,cloth(0x3f7a69),3); b.rod([X-.24,y+.05,z-.36+k*.12],[X-.24,y+.4,z-.30+k*.10],.007,cloth(0x3f7a69),3); b.rod([X-.24,y+.40,z-.36+k*.12],[X+.24,y+.40,z-.30+k*.1],.007,cloth(0x3f7a69),3) } }
  S.mass(.0,0,0,1.8,.8,.85,null,{far:false})
}
// A wooden crate, boards on a frame; its lid nailed down. Good cover.
export function crate(S,w,h,d,tone = 0xa98a5e) {
  const b = S.near, wood = dyed('wood',tone,{kind:'wood'}), edge = dyed('beam',0x7d6242,{kind:'wood'}), t = .1
  S.mass(0,0,0,w-.06,h-.04,d-.06,wood)
  for (const y of [t/2,h-t/2]) { for (const s of [1,-1]) { b.box(0,y,s*(d/2-.02),w,t,.06,edge); b.box(s*(w/2-.02),y,0,.06,t,d,edge) } }
  for (const x of [1,-1]) for (const z of [1,-1]) { b.box(x*(w/2-.05),h/2,z*(d/2-.015),.1,h,.05,edge); b.box(x*(w/2-.015),h/2,z*(d/2-.05),.05,h,.1,edge) }
  for (const s of [1,-1]) { b.beam([-w/2+.1,t,s*(d/2-.01)],[w/2-.1,h-t,s*(d/2-.01)],.09,.04,edge,[0,0,1]); b.beam([s*(w/2-.01),t,-d/2+.1],[s*(w/2-.01),h-t,d/2-.1],.09,.04,edge,[1,0,0]) }
}
// A steel container with its ribs, doors toward +z.
export function container(S,color,L = 6.06) {
  const b = S.near, w = 2.44, h = 2.59, c = paint(color), dark = paint([16,8,0].reduce((n,s) => n*256+Math.round((color>>s&255)*.7),0))
  S.mass(0,.06,0,w-.12,h-.1,L-.1,c)
  for (let k = 0; k < L/.28-1; k++) for (const s of [1,-1]) b.box(s*(w/2-.05),h/2,-L/2+.3+k*.28,.06,h-.36,.13,c)
  for (const x of [1,-1]) for (const z of [1,-1]) b.box(x*(w/2-.07),h/2,z*(L/2-.07),.16,h,.16,dark)
  for (const y of [.09,h-.08]) { for (const x of [1,-1]) b.box(x*(w/2-.05),y,0,.12,.17,L,dark); for (const z of [1,-1]) b.box(0,y,z*(L/2-.05),w,.17,.12,dark) }
  for (const x of [-.85,-.3,.3,.85]) { b.rod([x,.2,L/2+.01],[x,h-.2,L/2+.01],.022,steel,5); b.box(x,1.1,L/2+.03,.16,.05,.05,steel) }
  b.box(0,h/2,L/2-.03,.03,h-.3,.06,dark)
}
export function barrel(S,color) { const b = S.near, c = paint(color); b.rod([0,0,0],[0,.88,0],.29,c,14); for (const y of [.03,.3,.58,.86]) b.rod([0,y-.015,0],[0,y+.015,0],.305,c,14); S.drum(0,0,0,.88,.3,null,{far:false}) }
export function bench(S) {
  const b = S.near
  for (const s of [1,-1]) { b.box(s*.75,.22,0,.07,.44,.42,iron); b.beam([s*.75,.4,-.18],[s*.75,.92,-.34],.06,.07,iron) }
  for (let k = 0; k < 4; k++) b.box(0,.46,.17-k*.11,1.8,.04,.09,board)
  for (let k = 0; k < 3; k++) b.box(0,.60+k*.13,-.24-k*.035,1.8,.1,.035,board)
  S.mass(0,0,-.05,1.8,.5,.5,null,{far:false,tag:'prop'})
}
// Trunks and boughs the river has bleached and left.
export function driftwood(S,seed,L = 3.4) {
  const b = S.near, rnd = rng(seed), wood = dyed('beam',0xa99c88,{kind:'wood'}), r = .13+.09*rnd()
  let p = [-L/2,r*.7,0], q
  for (let k = 0; k < 6; k++) { q = [p[0]+L/6,r*(.7+.2*rnd()),p[2]+(rnd()-.5)*.3]; b.rod(p,q,r*(1-k*.09),wood,8,r*(.91-k*.09)); p = q }
  for (let k = 0; k < 5; k++) { const a = k*1.3; b.rod([-L/2+.1,r*.7,0],[-L/2-.35,r*.7+.4*Math.sin(a),.45*Math.cos(a)],r*.4,wood,5,.02) }
  for (let k = 0; k < 3; k++) { const x = -L*.15+k*L*.22, s = rnd() < .5 ? 1 : -1; b.rod([x,r,0],[x+.5+.3*rnd(),r+.25+.4*rnd(),s*(.5+.4*rnd())],r*.35,wood,5,.02) }
  S.mass(0,0,0,L*.9,r*1.7,.4,null,{far:false,tag:'prop'})
}
// Marram grass in tufts: blades that bend over.
export function tuft(b,x,y,z,rnd,size = 1) {
  for (let k = 0; k < 13; k++) {
    const a = rnd()*6.283, l = size*(.38+.42*rnd()), out = l*(.35+.5*rnd()), c = Math.cos(a), s = Math.sin(a), w = .014*size, x0 = x+.12*size*(rnd()-.5), z0 = z+.12*size*(rnd()-.5), style = {color:[0x8d9656,0x73833f,0xa79f62][k%3],kind:'leaf'}
    const m = [x0+c*out*.35,y+l*.72,z0+s*out*.35], e = [x0+c*out,y+l*(.8+.15*rnd()),z0+s*out]
    b.quad([x0-s*w,y-.04,z0+c*w],[x0+s*w,y-.04,z0-c*w],[m[0]+s*w,m[1],m[2]-c*w],[m[0]-s*w,m[1],m[2]+c*w],style); b.tri([m[0]-s*w,m[1],m[2]+c*w],[m[0]+s*w,m[1],m[2]-c*w],e,style)
  }
}
// A flat stone path or deck as one laid surface.
export const pave = (S,x0,z0,x1,z1,y,style,far = true) => { for (const t of far ? [S.near,S.far] : [S.near]) t.quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],style) }

// Words on boards: [{text, at:[x,y,z], yaw, w, h, ground, ink}], in the world.
export function signs(ctx,name,list) {
  if (typeof document === 'undefined') return []
  const W = 1024, row = 160, c = document.createElement('canvas')
  c.width = W; c.height = row*list.length
  const g = c.getContext('2d'), b = new Batch()
  list.forEach(({text,at,yaw,w,h,ground = '#1f4a63',ink = '#f4efdf'},i) => {
    g.fillStyle = ground; g.fillRect(0,i*row,W,row); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(12,i*row+12,W-24,row-24)
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'
    let size = 104; do { g.font = `700 ${size}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; size -= 4 } while (g.measureText(text).width > W-90 && size > 30)
    // Letters keep their shape on a board of another shape.
    g.save(); g.translate(W/2,(i+.53)*row); g.scale(Math.min(1.4,(W/row)/(w/h)),1); g.fillText(text,0,0,(W-70)/Math.min(1.4,(W/row)/(w/h))); g.restore()
    const v1 = 1-i/list.length, v0 = 1-(i+1)/list.length
    b.push(...at,yaw); b.quad([-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0],{color:0xffffff,kind:'paint'},[[0,v0],[1,v0],[1,v1],[0,v1]]); b.pop()
  })
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.NoColorSpace; map.anisotropy = 4
  const mesh = new T.Mesh(b.geometry(true),ctx.material({name:'Shore signs',map,aerial:islandAir}))
  mesh.name = name+' · signs'
  mesh.matrixAutoUpdate = false
  mesh.userData.dynamic = false
  return [mesh]
}
