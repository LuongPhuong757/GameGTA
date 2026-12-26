// The harbour beside the west beach: the stone quay at the foot of W 34 St
// with its yard, office and boat hoist, two walkways of floating pontoons
// with the yachts at them, and the breakwater round to its lighthouse.
import {Batch,rng} from '../../world/batch.js'
import {STREET,WATER,piece} from '../../island/sights/kit.js'
import {site} from './site.js'
import {QUAY,MOLE,LIGHT,PIERS,FINGER,HEAD,AFLOAT,YARD,SHOWCARS,SHELVES} from './layout.js'
import {rocky,bodies} from './rocks.js'
import {palms,trunks} from './palms.js'
import {sailer,cruiser,launch,rowboat} from './craft.js'
import {dyed} from '../../island/real/layers.js'
import {board,grey,post,pale,concrete,slab,ashlar,coping,iron,steel,glass,lit,rope,paint,cloth,WARM,lamp,bollard,coil,pots,crate,container,barrel,bench,pave,signs} from './props.js'

const tarmac = {color:0x56555a,kind:'asphalt'}, line = {color:0xd9d6cc,kind:'paint'}, weed = {color:0x3c4234,kind:'stone',ao:.8}, blue = paint(0x2b5f86), yellow = paint(0xd9a52c), white = {color:0xf0eee7,kind:'paint'}
const parapet = dyed('slabs',0x8f8e86,{kind:'stone'}), yardstone = {color:0x8b8984,kind:'asphalt'}
const deckY = WATER-STREET+AFLOAT

// A wall of the quay from (x0, z0) to (x1, z1), its water side to the right
// of the way it is walked: dressed blocks, a coping, fenders, green below.
function wall(S,x0,z0,x1,z1,{fenders = true} = {}) {
  const b = S.near, L = Math.hypot(x1-x0,z1-z0), dx = (x1-x0)/L, dz = (z1-z0)/L, nx = -dz, nz = dx, low = WATER-STREET
  const at = (t,o) => [x0+dx*t+nx*o,z0+dz*t+nz*o], face = (B,y0,y1,o,style) => { const [ax,az] = at(0,o), [cx,cz] = at(L,o); B.quad([cx,y0,cz],[ax,y0,az],[ax,y1,az],[cx,y1,cz],style) }
  face(b,low+.45,-.02,.02,ashlar); face(b,low-1.2,low+.5,.05,weed); face(S.far,low-.3,0,.02,ashlar)
  const yaw = Math.atan2(-dz,dx)
  for (let t = 0; t < L-.5; t += 2.4) { const w = Math.min(2.4,L-t), [x,z] = at(t+w/2,-.32); b.box(x,.03,z,w-.02,.22,.78,coping,yaw) }
  if (fenders) for (let t = 4; t < L-2; t += 6) { const [x,z] = at(t,.24); b.rod([x,low-1,z],[x,.05,z],.17,{color:0x3b3027,kind:'wood'},8); b.rod([x,.05,z],[x,.12,z],.19,iron,8) }
  for (let t = 9; t < L-6; t += 18) { const [x,z] = at(t,.1); for (const s of [.24,-.24]) b.rod([x+dx*s,low-.8,z+dz*s],[x+dx*s,.1,z+dz*s],.025,steel,5); for (let y = low-.6; y < 0; y += .3) b.rod([x-dx*.24,y,z-dz*.24],[x+dx*.24,y,z+dz*.24],.018,steel,4) }
}

// The hoist: a gantry on eight wheels with a launch hung in its slings.
function hoist(S) {
  const b = S.near, w = 7.4, L = 9, H = 7.6
  for (const x of [1,-1]) {
    for (const z of [1,-1]) { b.box(x*w/2,H/2+.3,z*L/2,.42,H-.6,.42,blue); for (const s of [.42,-.42]) { b.rod([x*w/2-.2,.45,z*L/2+s],[x*w/2+.2,.45,z*L/2+s],.44,{color:0x1b1c1e,kind:'paint'},14); b.rod([x*w/2-.22,.45,z*L/2+s],[x*w/2+.22,.45,z*L/2+s],.2,yellow,10) } b.box(x*w/2,.95,z*L/2,.5,.3,1.5,blue) }
    b.box(x*w/2,H,0,.5,.62,L+1,blue); b.box(x*w/2,1.35,0,.3,.36,L-.4,blue)
    for (const z of [1,-1]) b.beam([x*w/2,H-.3,z*(L/2-1.7)],[x*w/2,H-1.9,z*(L/2-.1)],.16,.16,blue)
    S.mass(x*w/2,0,0,.7,1.6,L+1.4,null,{far:false})
    S.far.box(x*w/2,H/2,L/2,.4,H,.4,blue); S.far.box(x*w/2,H/2,-L/2,.4,H,.4,blue); S.far.box(x*w/2,H,0,.5,.6,L+1,blue)
  }
  b.box(0,H+.1,-L/2,w+.4,.6,.46,blue); S.far.box(0,H,-L/2,w,.6,.4,blue)
  b.box(w/2+.55,1.9,-L/2+1,.8,1.5,1.4,yellow); b.box(w/2+.55,2.1,-L/2+1.72,.6,.8,.03,glass)
  // Two slings, each a belt under the hull.
  for (const z of [1.7,-1.7]) {
    for (const x of [1,-1]) { b.rod([x*w/2-x*.3,H-.3,z],[x*1.5,3.55,z],.03,steel,5); b.box(x*1.5,3.5,z,.12,.2,.34,yellow) }
    for (let k = 0; k < 8; k++) { const p = i => { const a = Math.PI*(i/8); return [1.5*Math.cos(a),3.4-1.42*Math.sin(a)**.7,z] }; b.beam(p(k),p(k+1),.3,.03,cloth(0xe4822b),[0,0,1]) }
  }
}

// The harbour office: two floors in white with a glass watch room above.
function office(S) {
  const b = S.near, w = 13, d = 8, h = 6.4, trim = paint(0x2b5f86), body = {color:0xe9e5da,kind:'paint'}
  S.mass(0,0,0,w,h,d,body); b.box(0,.25,0,w+.12,.5,d+.12,ashlar); b.box(0,3.25,0,w+.1,.18,d+.1,trim)
  b.box(0,h+.12,0,w+.7,.3,d+.7,trim); b.box(0,h+.3,0,w+.5,.12,d+.5,paint(0x8a8f92))
  const window = (x,y,z,yaw,W,H) => S.at(x,y,z,yaw,S => { const n = S.near; n.box(0,0,.02,W+.24,H+.24,.08,white); n.box(0,0,.05,W,H,.06,glass); n.box(0,0,.09,.06,H,.04,white); n.box(0,H*.12,.09,W,.05,.04,white); n.box(0,-H/2-.16,.12,W+.36,.08,.26,coping) })
  for (const s of [1,-1]) for (let k = 0; k < 4; k++) { const x = -w/2+1.9+k*3.07; if (!(s > 0 && k === 1)) window(x,1.75,s*d/2,s > 0 ? 0 : Math.PI,1.5,1.5); window(x,4.75,s*d/2,s > 0 ? 0 : Math.PI,1.5,1.5) }
  for (const s of [1,-1]) for (const z of [-2,2]) { window(s*w/2,1.75,z,s*Math.PI/2,1.4,1.5); window(s*w/2,4.75,z,s*Math.PI/2,1.4,1.5) }
  // The door, its step and canopy.
  const x = -w/2+1.9+3.07
  b.box(x,1.15,d/2+.04,1.5,2.3,.1,trim); b.box(x,1.55,d/2+.1,1.1,1.1,.03,glass); b.box(x,.08,d/2+.7,2.4,.16,1.4,coping); b.box(x,2.62,d/2+.75,2.7,.12,1.5,trim); for (const s of [1,-1]) b.beam([x+s*1.2,2.6,d/2+1.4],[x+s*1.2,3.15,d/2],.05,.05,iron)
  b.sphere(x,2.42,d/2+.7,.13,.07,.13,lit,8,4); S.bulb(x,2.4,d/2+.7,.2,WARM,.9)
  // The watch room: raked glass all round under a wide roof, a gallery.
  const y = h+.36, W = 5, D = 4.6, H = 2.5
  for (let k = 0; k < 4; k++) S.at(2.6,y,0,k*Math.PI/2,S => {
    const n = S.near, half = (k%2 ? D : W)/2, out = (k%2 ? W : D)/2
    n.box(0,.45,out,half*2,.9,.12,body); n.quad([-half,.9,out],[half,.9,out],[half+.35,H,out+.35],[-half-.35,H,out+.35],glass)
    for (let i = 0; i <= 3; i++) { const t = -1+i*2/3; n.beam([t*half,.9,out+.03],[t*(half+.35),H,out+.38],.09,.09,white) }
  })
  S.mass(2.6,y,0,W,H,D,null,{far:false}); S.far.box(2.6,y+H/2,0,W,H,D,{color:0x3a4a54,kind:'ceramic'})
  b.box(2.6,y+H+.1,0,W+1.8,.24,D+1.8,trim); b.box(2.6,y+H+.27,0,W+1.5,.1,D+1.5,paint(0x8a8f92))
  b.rod([3.8,y+H+.3,-1],[3.8,y+H+5,-1],.05,steel,6,.02); for (const k of [2.6,3.6]) b.rod([2.9,y+H+k,-1],[4.7,y+H+k,-1],.025,steel,4)
  b.box(1.6,y+H+1.1,0,1.9,.16,.22,white); b.rod([1.6,y+H+.3,0],[1.6,y+H+1.1,0],.08,steel,6); S.bulb(3.8,y+H+5.05,-1,.12,0xff5a3a,1,.4)
  for (let k = 0; k <= 6; k++) for (const s of [1,-1]) { const X = -w/2+.1+k*(w-6.6)/6; b.rod([X,h+.36,s*(d/2)],[X,h+1.35,s*(d/2)],.02,steel,4) }
  for (const s of [1,-1]) for (const q of [.85,1.35]) b.rod([-w/2+.1,h+q,s*d/2],[0,h+q,s*d/2],.022,steel,4)
}

// The lighthouse: white with two red bands, a gallery, its lantern.
function light(S) {
  const b = S.near, red = paint(0xb8342a), H = 15, r = t => 2.35-.85*t
  b.rod([0,-3.8,0],[0,.35,0],6.3,ashlar,24,6); b.rod([0,.35,0],[0,.55,0],6.1,coping,24,6.05); S.far.rod([0,-3.5,0],[0,.4,0],6.3,ashlar,10,6)
  S.drum(0,0,0,.55,6,null,{far:false}); S.box.list.at(-1).tag = 'pier'
  b.rod([0,.55,0],[0,1.5,0],2.9,ashlar,20,2.6)
  for (let k = 0; k < 6; k++) { const a = k/6, c = (k+1)/6, y = t => 1.5+(H-1.5)*t, s = k === 1 || k === 4 ? red : white; b.rod([0,y(a),0],[0,y(c),0],r(a),s,24,r(c),false); S.far.rod([0,y(a),0],[0,y(c),0],r(a),s,8,r(c)) }
  S.drum(0,.5,0,H-.5,2,null,{far:false})
  b.box(0,1.75,r(.05)-.02,1,2.1,.22,paint(0x2b5f86)); b.box(0,2.88,r(.05),1.3,.16,.34,coping); b.box(0,.7,3,1.5,.3,1.1,coping)
  for (const [t,a] of [[.35,0],[.62,2.1],[.62,-2.1],[.85,0]]) S.at(0,1.5+(H-1.5)*t,0,a,S => { S.near.box(0,0,r(t)-.03,.5,.8,.12,coping); S.near.box(0,0,r(t)+.03,.34,.6,.06,glass) })
  b.rod([0,H-.35,0],[0,H,0],1.5,coping,20,2.3); b.rod([0,H,0],[0,H+.16,0],2.4,iron,20)
  for (let k = 0; k < 16; k++) { const a = k*Math.PI/8, c = a+Math.PI/8, p = (q,y) => [2.25*Math.sin(q),H+y,2.25*Math.cos(q)]; b.rod(p(a,.1),p(a,1.15),.025,iron,4); for (const y of [.6,1.15]) b.rod(p(a,y),p(c,y),.022,iron,4) }
  b.rod([0,H+.16,0],[0,H+.8,0],1.15,red,16); b.rod([0,H+.8,0],[0,H+2.35,0],1.02,{color:0x9fb6c0,kind:'glass',glow:-.3},16)
  for (let k = 0; k < 8; k++) { const a = k*Math.PI/4; b.rod([1.05*Math.sin(a),H+.8,1.05*Math.cos(a)],[1.05*Math.sin(a),H+2.35,1.05*Math.cos(a)],.035,iron,4) }
  b.sphere(0,H+1.55,0,.5,.6,.5,{color:0xffe2a8,kind:'light',glow:-2.2},12,8)
  b.rod([0,H+2.35,0],[0,H+3.2,0],1.35,red,16,.18); b.sphere(0,H+3.3,0,.2,.2,.2,red,8,5); b.rod([0,H+3.4,0],[0,H+4.6,0],.02,iron,4); S.far.rod([0,H+.2,0],[0,H+3.2,0],1.2,red,7,.2)
  S.bulb(0,H+1.55,0,1.5,0xffe0a0,1.6,.04)
}

// A pontoon: planks on floats, its edge timbers, cleats and small lamps.
// (x, z) its middle, w across x, d along z.
function pontoon(S,x,z,w,d) {
  const b = S.near, long = d > w, n = Math.round((long ? d : w)/.3)
  for (let k = 0; k < n; k++) { const t = (k+.5)/n-.5; long ? b.box(x,deckY-.035,z+t*d,w-.12,.05,d/n-.02,grey) : b.box(x+t*w,deckY-.035,z,w/n-.02,.05,d-.12,grey) }
  for (const s of [1,-1]) long ? b.box(x+s*(w/2-.04),deckY-.06,z,.1,.18,d,post) : b.box(x,deckY-.06,z+s*(d/2-.04),w,.18,.1,post)
  for (const s of [1,-1]) long ? b.box(x,deckY-.06,z+s*(d/2-.04),w,.18,.1,post) : b.box(x+s*(w/2-.04),deckY-.06,z,.1,.18,d,post)
  const m = Math.max(1,Math.round((long ? d : w)/3.4))
  for (let k = 0; k < m; k++) { const t = (k+.5)/m-.5; b.box(x+(long ? 0 : t*w),deckY-.50,z+(long ? t*d : 0),long ? w*.8 : w/m*.72,.72,long ? d/m*.72 : d*.8,{color:0x8d8f8c,kind:'stone'}) }
  S.far.box(x,deckY-.2,z,w,.4,d,{color:0x938979,kind:'wood'})
  S.mass(x,deckY-1.1,z,w,1.1,d,null,{far:false,tag:'pier'})
}
const pile = (S,x,z,tall = 2.2) => { const b = S.near; b.rod([x,WATER-STREET-2,z],[x,deckY+tall,z],.19,{color:0x4a4038,kind:'wood'},10); b.rod([x,deckY+tall,z],[x,deckY+tall+.28,z],.22,white,10,.02); b.rod([x,deckY-.05,z],[x,deckY+.05,z],.3,iron,10); S.far.rod([x,WATER-STREET,z],[x,deckY+tall,z],.18,{color:0x4a4038,kind:'wood'},4); S.drum(x,WATER-STREET-1,z,tall+1.7,.2,null,{far:false}) }
const cleat = (S,x,z) => { S.near.box(x,deckY+.05,z,.05,.1,.12,steel); S.near.beam([x,deckY+.11,z-.16],[x,deckY+.11,z+.16],.04,.04,steel) }
// A post with power, water and a low light, one to a berth or two.
const supply = (S,x,z) => { const b = S.near; b.box(x,deckY+.45,z,.2,.9,.2,white); b.box(x,deckY+.93,z,.26,.07,.26,blue); b.box(x,deckY+.8,z,.21,.1,.21,lit); S.bulb(x,deckY+.8,z,.12,WARM,.7); b.box(x+.11,deckY+.5,z,.03,.18,.12,blue); S.mass(x,deckY,z,.2,.95,.2,null,{far:false}) }

const TUBS = [-34,-12,10].flatMap(x => [-1938,-1962].map(z => ({x,z})))
const trees = TUBS.map(({x,z},i) => ({x,y:STREET+.72,z,yaw:i*2.1,size:.72+.06*(i%3)}))
export function rocksOf() {
  const rnd = rng(77), out = [], [A,B,C] = MOLE.path
  // Heavy stones down both flanks, three deep outside, two within.
  const run = ([ax,az],[bx,bz],from,to) => {
    const L = Math.hypot(bx-ax,bz-az), dx = (bx-ax)/L, dz = (bz-az)/L
    for (const [side,rows] of [[1,4],[-1,3]]) for (let k = 0; k < rows; k++) for (let t = from; t < L-to; t += 1.45+.5*rnd()) {
      const r = 1.05+.8*rnd()**1.5, o = MOLE.half+.7+k*1.3+(rnd()-.5)*.6, x = ax+dx*t+side*dz*o, z = az+dz*t-side*dx*o
      if (z > QUAY.z0-1 && side < 0 || side > 0 && z > -1946) continue
      out.push([x,STREET-.55-k*.98+(rnd()-.5)*.35,z,r,Math.floor(rnd()*1e6)])
    }
  }
  run(A,B,0,-3); run(B,C,1,4)
  for (let k = 0; k < 46; k++) { const a = rnd()*6.283, d = 6.6+2.6*rnd(); if (Math.cos(a) < -.5 && Math.abs(Math.sin(a)) < .55) continue; out.push([LIGHT.x+d*Math.cos(a),STREET-.6-(d-6.4)*.75,LIGHT.z+d*Math.sin(a),1+.6*rnd(),Math.floor(rnd()*1e6)]) }
  return out
}

export function marina({plain = false} = {}) {
  const S = site(plain), b = S.near, rnd = rng(3434), lamps = [], Q = QUAY
  S.at(0,STREET,0,0,S => {
    // The ground: the way in from W 34 St down to the water, the promenade's
    // road joining it, flags round them.
    const gate = [38,58]
    pave(S,Q.x0-13,-1911,gate[0],-1901,.03,tarmac); pave(S,gate[0],Q.z0+7,gate[1],Q.z1-.4,.032,tarmac); pave(S,gate[1],-1911,Q.x1,-1901,.03,tarmac)
    pave(S,gate[1],Q.z0+15,Q.x1,-1938,.034,yardstone)
    pave(S,Q.x0,Q.z0,gate[0],-1911,.03,slab); pave(S,gate[1],-1938,Q.x1,-1911,.031,slab); pave(S,gate[1],Q.z0,Q.x1,Q.z0+15,.031,slab); pave(S,gate[0],Q.z0,gate[1],Q.z0+7,.031,slab)
    for (let z = Q.z0+10; z < Q.z1-3; z += 6) b.box(48,.04,z,.13,.012,2.6,line)
    for (const x of gate) b.box(x+(x > 48 ? -.4 : .4),.04,(Q.z0+Q.z1)/2+3,.12,.012,82,line)
    wall(S,Q.x0,-1931,Q.x0,Q.z0,{fenders:false}); wall(S,Q.x0,Q.z0,Q.x1,Q.z0)
    // Bays for the four cars, their lines and stops.
    pave(S,SHOWCARS[0].x-3,-1924.4,SHOWCARS[3].x+3,-1915.6,.036,tarmac)
    for (let k = 0; k <= 4; k++) b.box(SHOWCARS[0].x-2.2+k*4.4,.046,-1920,.14,.012,6.2,line)
    for (const c of SHOWCARS) { b.box(c.x,.1,-1923.6,1.9,.18,.24,coping); b.box(c.x,.046,-1916.6,1,.012,.14,yellow) }
    S.at(98,0,-1944,0,office)
    S.at(104,0,-1983.5,0,S => { hoist(S); S.at(0,2.55,0,0,S => launch(S,{L:7,color:0x244d63})) })
    // The yard stays open; what is stacked in it stands along its sides,
    // with a few low things out in the middle.
    const [x0,z0,x1,z1] = YARD
    S.at(x0+3,0,z1+4,Math.PI/2,S => container(S,0xa5452f)); S.at(x0+9.6,0,z1+4,Math.PI/2,S => container(S,0x2f6278)); S.at(x0+4.4,2.6,z1+4,Math.PI/2,S => container(S,0x8b8f86))
    S.at(x1+2.4,0,z0+9,0,S => container(S,0x3f7560)); S.at(x1+2.2,0,z0+16,.08,S => container(S,0xb98a2f))
    ;[[132,-1963,1.9,1.25,1.3,.1],[133.7,-1962.7,1.2,1.1,1.2,.5],[132.4,-1963,1.1,.9,1,.3,1.25],[150,-1966,2.2,1.2,1.2,-.2],[152.2,-1965.4,1.2,1.2,1.2,.1],[141,-1976,2,1.15,1.2,1.4],[142.2,-1974.4,1.1,1.1,1.1,.2],[157,-1979,1.9,1.3,1.3,.05],[158.9,-1979.2,1.2,1.2,1.2,.3],[157.5,-1979,1.3,1,1.1,.4,1.3],[127,-1979,1.8,1.2,1.4,.8]].forEach(([x,z,w,h,d,a,y = 0]) => S.at(x,y,z,a,S => crate(S,w,h,d,[0xa98a5e,0x9b8262,0xb59868][Math.round(x)%3])))
    for (const [x,z,c] of [[143.6,-1975.8,0x2f6f83],[144.2,-1975.1,0x2f6f83],[143.9,-1976.5,0xb8452f],[128.6,-1980.4,0xb8452f],[154,-1966.4,0x4f6b3f]]) S.at(x,0,z,0,S => barrel(S,c))
    // Three hulls laid up on trestles behind the office.
    for (const [x,a,color] of [[66,.06,0xeef0ee],[72.4,-.05,0x35506e],[78.6,.04,0xb9b4a4]]) S.at(x,.55,-1948,a,S => { rowboat(S,color,5.2); for (const z of [1.4,-1.4]) { S.near.box(0,-.05,z,1.5,.12,.14,post); for (const s of [1,-1]) S.near.beam([s*.65,-.05,z],[s*.85,-.55,z],.1,.1,post) } })
    // Along the quay's edge: bollards with a line on some, pots, coils, lamps.
    for (let x = Q.x0+5; x < Q.x1-3; x += 9) { if (Math.abs(x-16) < 3 || Math.abs(x-78) < 3 || Math.abs(x-104) < 5) continue; S.at(x,.13,Q.z0+1,0,bollard); if (rnd() < .4) S.at(x+1.3,.04,Q.z0+1.6,0,S => coil(S)) }
    for (const [x,z,a] of [[-30,-1986,.2],[-26.6,-1985.4,.9],[30,-1986.8,-.3],[112.6,-1957,0]]) S.at(x,.03,z,a,S => pots(S,5))
    for (const [x,z,a] of [[-34,-1988.4,0],[-12,-1988.4,0],[2,-1988.4,0],[28,-1988.4,0],[36,-1960,Math.PI/2],[36,-1940,Math.PI/2],[60,-1958,-Math.PI/2]]) { S.at(x,.03,z,a+Math.PI,lamp); lamps.push([x,z]) }
    for (const [x,z,a] of [[84,-1930,0],[112,-1914,0],[146,-1914,0],[122,-1986,Math.PI],[168.6,-1968,-Math.PI/2],[140,-1950,0]]) { S.at(x,.03,z,a,lamp); lamps.push([x,z]) }
    for (const x of [-22,-7,8]) S.at(x,.03,-1986.6,Math.PI,bench)
    // The empty side of the quay is a square: palms in stone tubs, in two
    // rows, benches between. (A tub stops a round, and a car.)
    for (const {x,z} of TUBS) S.at(x,.03,z,0,S => {
      const n = S.near
      S.mass(0,0,0,2.3,.62,2.3,ashlar); n.box(0,.66,0,2.56,.12,2.56,coping); n.box(0,.735,0,1.96,.05,1.96,{color:0x4a3a2a,kind:'sand'})
      for (let k = 0; k < 9; k++) { const a = k*2.4+x, r = .35+.06*k; n.sphere(r*Math.cos(a),.80,r*Math.sin(a),.24,.20,.24,{color:k%3 ? 0x4c6b33 : 0x6d8240,kind:'leaf'},7,5) }
    })
    for (const x of [-23,-1]) for (const [z,a] of [[-1938,0],[-1962,Math.PI]]) S.at(x,.03,z,a,bench)
    for (const x of [-23,-1,21]) { S.at(x,.03,-1950,Math.PI/2,S => lamp(S,{two:true})); lamps.push([x,-1950]) }
    // The gate: two stone piers and a board over the way in.
    for (const x of gate) { const X = x+(x > 48 ? 1.2 : -1.2); S.mass(X,0,-1913.5,1.5,5.6,1.5,ashlar); b.box(X,5.7,-1913.5,1.8,.22,1.8,coping); b.sphere(X,6.1,-1913.5,.34,.34,.34,lit,10,7); S.bulb(X,6.1,-1913.5,.5,WARM,1) }
    b.box(48,5.15,-1913.5,20.8,.3,.3,blue); b.box(48,6.35,-1913.5,12.2,1.7,.16,blue); S.far.box(48,5.8,-1913.5,21,1.4,.3,blue)
    for (let k = 0; k < 14; k++) { const x = 38.6+k*1.45; b.beam([x,5.2,-1913.5],[x+.7,5.5,-1913.5],.05,.05,blue); b.beam([x+.7,5.5,-1913.5],[x+1.45,5.2,-1913.5],.05,.05,blue) }

    // The breakwater's way: slabs, a wall on its outer side, lamps.
    const [A,B,C] = MOLE.path
    for (const [[ax,az],[cx,cz],t0,t1] of [[A,B,0,2.2],[B,C,-2.2,0]]) {
      const L = Math.hypot(cx-ax,cz-az), dx = (cx-ax)/L, dz = (cz-az)/L, yaw = Math.atan2(dx,dz)
      S.at(ax+dx*t0,0,az+dz*t0,yaw,S => {
        const n = S.near, l = L+t1-t0
        for (let v = 0; v < l; v += 3) { const w = Math.min(3,l-v); n.box(0,-.17,v+w/2,MOLE.half*2,.4,w-.03,parapet) }
        n.quad([MOLE.half,-3.6,0],[MOLE.half,-3.6,l],[MOLE.half,-.3,l],[MOLE.half,-.3,0],weed); n.quad([-MOLE.half,-3.6,l],[-MOLE.half,-3.6,0],[-MOLE.half,-.3,0],[-MOLE.half,-.3,l],weed)
        S.far.box(0,-1.6,l/2,MOLE.half*2+7,3.1,l,{color:0x7d7a72,kind:'stone'})
        // The wall stands on the river's side: to the left, going out.
        const from = az > -1950 ? 62 : 0, side = az > -1950 ? -1 : -1
        S.mass(-side*(MOLE.half-.3),.03,(from+l)/2,.6,1.05,l-from,parapet); n.box(-side*(MOLE.half-.3),1.12,(from+l)/2,.74,.12,l-from,coping)
        for (let v = az > -1950 ? 70 : 16; v < l-8; v += 26) { S.at(-side*(MOLE.half-1),.03,v,side*Math.PI/2,S => lamp(S,{tall:4.4})); const p = S.world(-side*(MOLE.half-1),0,v); lamps.push([p[0],p[2]]) }
      })
      // The stones' own bodies: a slope down each flank.
      for (const s of [1,-1]) {
        const f0 = az > -1950 ? s*dz < 0 ? 16 : 62 : 2, mid = (f0+L)/2, o = MOLE.half+2.3
        S.box.list.push({x:ax+dx*mid+s*dz*o,y:STREET-2.35,z:az+dz*mid-s*dx*o,w:L-f0,h:1.2,d:5,yaw:Math.atan2(s*dz,-s*dx),slope:-.72,r:0,tag:'building',grip:true,roof:true,camera:true})
      }
    }
    S.at(LIGHT.x,0,LIGHT.z,-1.9,light)

    // The pontoons, and what lies at them.
    for (const [i,p] of PIERS.entries()) {
      // The gangway, hinged on the quay: a truss with a deck.
      const y1 = .06, y0 = deckY+.04, za = Q.z0+.7, zb = p.z0-1.6
      S.ramp(S.world(p.x,y1,za),S.world(p.x,y0,zb),2,.24); S.box.list.at(-1).tag = 'pier'
      b.beam([p.x,y1-.05,za],[p.x,y0-.05,zb],2,.09,grey); S.far.beam([p.x,y1,za],[p.x,y0,zb],2,.2,{color:0x938979,kind:'wood'})
      for (const s of [1,-1]) { b.beam([p.x+s*1.02,y1+1,za],[p.x+s*1.02,y0+1,zb],.07,.07,steel); for (let k = 0; k < 8; k++) { const t = k/8, u = (k+1)/8, y = q => y1+(y0-y1)*q, z = q => za+(zb-za)*q; b.beam([p.x+s*1.02,y(t),z(t)],[p.x+s*1.02,y(t)+1,z(t)],.05,.05,steel); b.beam([p.x+s*1.02,y(t),z(t)],[p.x+s*1.02,y(u)+1,z(u)],.035,.035,steel) } }
      pontoon(S,p.x,(p.z0+p.z1)/2+1.5,3,p.z0-p.z1+3)
      for (let z = p.z0-3; z > p.z1; z -= 16) for (const s of [1,-1]) pile(S,p.x+s*1.75,z,2)
      for (const z of p.rows) {
        for (const s of [1,-1]) { pontoon(S,p.x+s*(1.5+FINGER/2),z,FINGER,1.3); pile(S,p.x+s*(1.5+FINGER+.3),z,1.8); for (const u of [3,7,11]) for (const q of [.45,-.45]) cleat(S,p.x+s*(1.5+u),z+q) }
        supply(S,p.x+1.2,z+1.3); if (i === 0) supply(S,p.x-1.2,z+1.3)
      }
    }
    pontoon(S,HEAD.x,HEAD.z,HEAD.w,HEAD.d); for (const s of [1,-1]) pile(S,HEAD.x+s*(HEAD.w/2+.3),HEAD.z,1.8)
    for (const x of [-9,-3,3]) for (const s of [1,-1]) cleat(S,HEAD.x+x-1+s,HEAD.z-1.2)
    // A low step at the ends, to climb out of the water by.
    for (const [x,z] of [[HEAD.x+11,HEAD.z-3.1],[PIERS[0].x,PIERS[0].z1-2.4]]) { S.ramp(S.world(x,deckY,z+1.6),S.world(x,WATER-STREET-1.0,z-3.4),2.2,.2); S.box.list.at(-1).tag = 'pier'; b.beam([x,deckY-.04,z+1.6],[x,WATER-STREET-1.04,z-3.4],2.2,.08,grey); for (const s of [1,-1]) b.beam([x+s*1.1,deckY,z+1.6],[x+s*1.1,WATER-STREET-1,z-3.4],.1,.18,post) }
    // And one by the gangway of each, for whoever falls in between the berths.
    for (const {x} of PIERS) { const z = -2011, X = x+1.5; S.ramp(S.world(X,deckY,z),S.world(X+5,WATER-STREET-1.0,z),2.2,.2); S.box.list.at(-1).tag = 'pier'; b.beam([X,deckY-.04,z],[X+5,WATER-STREET-1.04,z],2.2,.08,grey); for (const s of [1,-1]) b.beam([X,deckY,z+s*1.1],[X+5,WATER-STREET-1,z+s*1.1],.1,.18,post) }
    // Yachts, bow in or out, between the fingers of the first walkway.
    const fleet = [
      [1,0,'cruiser',{L:12.5,stripe:0x1f3550}],[-1,0,'sailer',{L:11,color:0xf0f1ee}],[1,1,'sailer',{L:12,color:0x2a4563,stripe:0xe9e4d2,cover:0x9a3b30}],[-1,1,'cruiser',{L:11,stripe:0x7c2f2a,bridge:false}],
      [1,2,'sailer',{L:10,color:0xf3efe3,stripe:0x7a2f2a,cover:0xe6dfcc}],[-1,2,'sailer',{L:12.4,color:0xeef0f0,stripe:0x2d5f58,cover:0x2d5f58}],[1,3,'cruiser',{L:13,color:0xe9ecee,stripe:0x2b2f34}],[-1,3,'sailer',{L:9.4,color:0x7c2a27,stripe:0xeee7d4,cover:0x2b3a4a}]
    ]
    const make = {sailer,cruiser}
    for (const [s,k,kind,o] of fleet) { const p = PIERS[0], z = (p.rows[k]+p.rows[k+1])/2-(k%2 ? 1.6 : -1.6), out = (k+(s > 0))%2; S.at(p.x+s*(2.6+o.L/2+(kind === 'cruiser' ? .8 : 0)),WATER-STREET,z,s*(out ? 1 : -1)*Math.PI/2,S => make[kind](S,o)); for (const u of [.2,.8]) { const zz = p.rows[z > (p.rows[k]+p.rows[k+1])/2 ? k : k+1]; S.lamps.line(S.world(p.x+s*(2+o.L*u),deckY+.1,zz+(zz > z ? -.45 : .45)),S.world(p.x+s*(2+o.L*u+.7),WATER-STREET+1.1,z+(zz > z ? 1.3 : -1.3)),.035,0xe6dfca) } }
    // The great ones lie along the quay and the breakwater.
    S.at(-27,WATER-STREET,-1996.6,Math.PI/2,S => cruiser(S,{L:19,stripe:0x24405e})); S.at(-47.4,WATER-STREET,-2068,Math.PI,S => sailer(S,{L:15,color:0x1f2f42,stripe:0xd8c48e,cover:0xd9d2bd}))
    S.at(136,WATER-STREET,-1996,-Math.PI/2,S => cruiser(S,{L:16,color:0xeae6da,stripe:0x5c3b2c})); S.at(90,WATER-STREET,-2015.6,-Math.PI/2,S => launch(S,{L:6.8,color:0x2f7a86})); S.at(66,WATER-STREET,-2015.6,Math.PI/2,S => launch(S,{L:6.2,color:0xc05a2c}))
  })
  const rocks = rocksOf()
  return piece('Marina',S,[],{plain,empty:new Batch(),centre:[50,0,-2020],reach:280,land:SHELVES.marina.map(r => [r]),photo:true,
    extra:ctx => {
      for (const [x,z] of lamps) ctx.light?.(x,STREET+4.8,z,14,0xffb870,.9)
      return [rocky(ctx,'Marina',rocks),...palms(ctx,'Marina',trees),...signs(ctx,'Marina',[
        {text:'BẾN DU THUYỀN',at:[48,STREET+6.35,-1913.4],yaw:0,w:12,h:1.55,ground:'#24587c'},{text:'BẾN DU THUYỀN',at:[48,STREET+6.35,-1913.6],yaw:Math.PI,w:12,h:1.55,ground:'#24587c'},
        {text:'VĂN PHÒNG CẢNG',at:[100.4,STREET+3.25,-1939.86],yaw:0,w:5.4,h:.62,ground:'#24587c'}])]
    },
    bodies:[...bodies(rocks.filter(r => r[1] > STREET-.9),1.2),...trunks(trees)]})
}
