// Santorini: a town of white houses, vaults and blue domes let down in
// tiers over the lip of a drowned crater, stairs between them; windmills
// and a street along the top, and a little port at the cliff's foot with
// the donkey path zigzagging up from it.
import {Batch,rng} from '../../world/batch.js'
import {Site} from './kit.js'
import {real,dyed} from '../real/layers.js'
import {STREET,WATER,RIM,polar,facing} from './layout.js'

// Lime washed every spring: whiter than the plaster's own picture.
const lighter = c => [16,8,0].reduce((n,s,i) => n*256+Math.min(255,Math.round((c>>s&255)*[1.06,1.07,1.09][i])),0)
const whites = [0xfbf5ea,0xf6eedf,0xfcf7ee,0xf5ecdc].map(color => { const s = dyed('plaster',color,{glow:-.42}); return {...s,color:lighter(s.color)} })
const tints = [0xf0d9b8,0xe9c3a0,0xf2e3c4,0xdfb7a2,0xc9d9df].map(color => dyed('stucco',color,{glow:-.42}))
const blue = {color:0x0a5cf0,kind:'paint',glow:-.5}, door = [0x1f62a8,0x2c7fae,0x17508c,0x3f8f8a,0x7a4a2c].map(color => dyed('green',color,{kind:'paint'}))
const floor = dyed('slabs',0xe2dacb,{kind:'stone',glow:-.22}), rock = dyed('stone',0x9a7c66,{kind:'stone'}), wall = dyed('stone',0xb89c80,{kind:'stone'})
const magenta = [0xd0287e,0xb82a8e,0xe0489a].map(color => ({color,kind:'leaf'})), green = {color:0x5f7a3c,kind:'leaf'}
const wood = dyed('wood',0x7a5636,{kind:'wood'}), iron = {color:0x2f3338,kind:'iron'}, cloth = {color:0xf4ecd9,kind:'cloth'}, pool = {color:0x38b8d0,kind:'glass',glow:-.9}
const glow = k => ({color:k%4 ? 0xffcd86 : 0x35505f,kind:'glass',glow:k%4 ? -1.3 : 0})

// An arched opening on the front at depth v: a pane or a door.
export function arch(b,u,y,v,w,h,style,frame) {
  if (frame) { b.box(u,y+h/2,v+.02,w+.36,h+.1,.08,frame); b.rod([u,y+h,v-.02],[u,y+h,v+.06],w/2+.18,frame,14) }
  b.box(u,y+h/2,v+.06,w,h,.1,style); b.rod([u,y+h,v+.01],[u,y+h,v+.11],w/2,style,14)
}
// A half-barrel over (0, y), its length along the depth.
function vault(b,w,d,y,style,end,n = 8) {
  const p = i => { const a = Math.PI*i/n; return [w/2*Math.cos(a),y+w*.40*Math.sin(a)] }
  for (let i = 0; i < n; i++) {
    const [x0,y0] = p(i), [x1,y1] = p(i+1)
    b.quad([x0,y0,d/2],[x0,y0,-d/2],[x1,y1,-d/2],[x1,y1,d/2],style)
    b.tri([0,y,d/2],[x0,y0,d/2],[x1,y1,d/2],end); b.tri([0,y,-d/2],[x1,y1,-d/2],[x0,y0,-d/2],end)
  }
}
export function dome(b,x,y,z,r,style,n = 18,rows = 7) {
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const at = (i,j) => { const a = 2*Math.PI*i/n, t = Math.PI/2*j/rows; return [x+r*Math.cos(t)*Math.sin(a),y+r*1.04*Math.sin(t),z+r*Math.cos(t)*Math.cos(a)] }
    j === rows-1 ? b.tri(at(i,j),at(i+1,j),at(i,j+1),style) : b.quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),style)
  }
}
const flowers = (b,rnd,x,y,z,s = 1) => { for (let k = 0; k < 6; k++) b.sphere(x+(rnd()-.5)*2*s,y+(rnd()-.3)*1.5*s,z+(rnd()-.5)*.9*s,(.45+rnd()*.4)*s,(.4+rnd()*.3)*s,(.4+rnd()*.3)*s,k%5 ? magenta[k%3] : green,6,4) }

// A house on its terrace: w wide, d deep, h tall, its base sunk in the hill.
function house(S,rnd,w,d,{base = 9,k = 0,tall = 0} = {}) {
  const b = S.near, form = rnd(), h = 4.3+rnd()*2+tall+(rnd() < .12 ? 2.4 : 0), paint = rnd() < .14 ? tints[Math.floor(rnd()*5)] : whites[Math.floor(rnd()*4)], shade = door[Math.floor(rnd()*5)], f = d/2
  if (form < .24) {
    S.mass(0,-base,0,w,base+h-1.1,d,paint)
    vault(S.near,w,d,h-1.1,paint,paint); vault(S.far,w,d,h-1.1,paint,paint,4)
    S.mass(0,h-1.1,0,w*.7,w*.36,d,null)
  } else {
    S.mass(0,-base,0,w,base+h,d,paint)
    // A parapet, drawn: the roof is the terrace of the house behind.
    for (const s of [1,-1]) b.box(s*(w/2-.12),h+.3,0,.24,.6,d,paint)
    b.box(0,h+.3,f-.12,w,.6,.24,paint); b.box(0,h+.02,0,w-.4,.05,d-.4,floor)
    if (form > .86) { S.drum(0,h,-1,.7,2.1,paint,{sides:16}); dome(b,0,h+.7,-1,2,rnd() < .5 ? blue : paint,14,5) }
    else if (form > .66) {
      // A pergola and a table for two; or a pool let into the roof.
      if (rnd() < .5) { b.box(0,h+.08,.4,w*.55,.08,d*.36,pool); b.box(0,h+.1,.4,w*.55+.5,.1,.25,floor); for (const s of [1,-1]) b.box(s*w*.36,h+.4,-d*.24,.7,.3,1.8,cloth) }
      else { for (const u of [-1,1]) for (const v of [-1,1]) b.rod([u*w*.3,h,v*d*.22],[u*w*.3,h+2.4,v*d*.22],.07,wood,5); for (let i = -3; i <= 3; i++) b.box(0,h+2.45,i*d*.075,w*.72,.08,.12,wood); b.box(0,h+.7,0,1.2,.08,1.2,wood) }
    }
  }
  const n = w > 8.5 ? 3 : 2, at = Math.floor(rnd()*n)
  for (let i = 0; i < n; i++) {
    const u = ((i+.5)/n-.5)*w*.92
    if (i === at) arch(b,u,0,f,1.15,2,shade,whites[2])
    else { arch(b,u,1.05,f,.9,1,glow(k++),shade); }
  }
  if (h > 5.4) for (let i = 0; i < n; i++) b.box(((i+.5)/n-.5)*w*.8,h-1.05,f+.03,.55,.55,.1,glow(k++))
  if (rnd() < .3) flowers(b,rnd,(rnd() < .5 ? 1 : -1)*w*.42,2.6,f+.35)
  if (rnd() < .5) { const [x,y,z] = S.world(-w*.4,2.6,f+.4); S.lamps.bulb([x,y,z],.26,0xffc070,1) }
  // The terrace before it, with a low wall and pots.
  b.box(0,.03,f+1.6,w,.08,3.2,floor)
  if (rnd() < .6) for (let i = 0; i < 3; i++) { const u = (i-1)*w*.3; b.rod([u,.1,f+2.6],[u,.65,f+2.6],.2,tints[1],7,.3); b.sphere(u,.95,f+2.6,.42,.42,.42,i%2 ? magenta[i] : green,6,4) }
}

// A church: a white cube, a drum of windows, the blue dome, and a wall of
// bells before it. s: its size.
function church(S,s,{base = 10} = {}) {
  const b = S.near, W = whites[2]
  S.mass(0,-base,0,9*s,base+5.4*s,11*s,W)
  vault(b,4.4*s,11.6*s,5.4*s,W,W); vault(S.far,4.4*s,11.6*s,5.4*s,W,W,4)
  S.drum(0,5.4*s,-1*s,2.1*s,3.7*s,W,{sides:16})
  for (let i = 0; i < 8; i++) { b.push(0,0,-1*s,i*Math.PI/4+.39); arch(b,0,5.9*s,3.66*s,.55*s,.9*s,glow(i+1),null); b.pop() }
  b.rod([0,7.4*s,-1*s],[0,7.75*s,-1*s],3.95*s,W,18)
  dome(b,0,7.7*s,-1*s,3.7*s,blue); dome(S.far,0,7.7*s,-1*s,3.7*s,blue,8,3)
  { const [x,y,z] = S.world(0,8.9*s,-1*s); S.box.list.push({x,y,z,w:5.2*s,h:3.6*s,d:5.2*s,yaw:0,r:2.6*s,slope:0,tag:'building',grip:true,roof:true,camera:true}) }
  b.rod([0,11.4*s,-1*s],[0,12.1*s,-1*s],.34*s,W,8,.2*s); b.box(0,12.9*s,-1*s,.14*s,1.7*s,.14*s,W); b.box(0,13.1*s,-1*s,.9*s,.14*s,.14*s,W)
  arch(b,0,0,5.5*s,1.5*s,2.4*s,door[0],whites[1])
  for (const u of [-2.9,2.9]) arch(b,u*s,1.8*s,5.5*s,.7*s,1.1*s,glow(1),whites[1])
  // The bells, two over two and one above.
  const x = -6.2*s, bell = {color:0xb98a3a,kind:'iron'}
  S.mass(x,-base,3*s,3.4*s,base+4.6*s,1.5*s,W)
  for (const [y,us] of [[4.6,[-1,1]],[7.2,[0]]]) {
    const half = us.length > 1 ? 1.7 : .95
    for (const u of us.length > 1 ? [-1.5,0,1.5] : [-.75,.75]) b.box(x+u*s,(y+1.05)*s,3*s,.42*s,2.1*s,1.2*s,W)
    b.box(x,(y+2.3)*s,3*s,half*2*s,.5*s,1.3*s,W)
    for (const u of us.length > 1 ? [-.75,.75] : [0]) b.rod([x+u*s,(y+.75)*s,3*s],[x+u*s,(y+1.7)*s,3*s],.44*s,bell,9,.16*s)
  }
  const [bx,by,bz] = S.world(x,7*s,3*s); S.box.plain(bx,by,bz,3.2*s,4.8*s,1.2*s,{yaw:S.frame.yaw})
  b.box(x,10.4*s,3*s,.12*s,1.4*s,.12*s,W); b.box(x,10.6*s,3*s,.7*s,.12*s,.12*s,W)
  for (const [u,y,v] of [[-4,3,6],[4,3,6],[0,6.2,3.6]]) { const [X,Y,Z] = S.world(u*s,y*s,v*s); S.lamps.bulb([X,Y,Z],.4,0xffcf8a,.9) }
}

function windmill(S,turn) {
  const b = S.near, W = whites[2], straw = real('thatch',{color:0xa98550,kind:'wood'})
  S.drum(0,-6,0,15.5,4.1,W,{top:3.3,sides:20}); S.drum(0,9.5,0,3.8,3.8,straw,{top:.15,sides:14})
  arch(b,0,0,3.85,1.2,2,door[0],whites[1]); for (const y of [4,7]) b.box(0,y,3.62,.7,.8,.3,glow(1))
  b.rod([0,9.7,2],[0,9.9,5.4],.18,wood,6)
  const at = (a,r,o = 0) => [Math.cos(a)*r,9.9+Math.sin(a)*r,5.2+o]
  for (let k = 0; k < 12; k++) {
    const a = turn+k*Math.PI/6, n = a+Math.PI/6
    b.rod(at(a,0),at(a,5.6),.06,wood,4); b.beam(at(a,5.5),at(n,5.5),.04,.04,wood)
    b.tri(at(a,1.2),at(a,5.3),at(a+.3,4.7,.25),cloth); b.tri(at(a+.3,4.7,.24),at(a,5.3,-.01),at(a,1.2,-.01),cloth)
  }
}
// A fishing boat, bow along +z.
function caique(S,k) {
  const paint = [0x2568b0,0xf2efe6,0xc5382e,0x2f8f86][k%4], hull = {color:paint,kind:'paint'}, white = {color:0xf6f2e8,kind:'paint'}, b = S.near
  const rib = [[-4,1.1,1.1],[-2,1.6,.9],[1,1.6,1],[3,.95,1.35],[4.4,.05,1.9]]
  for (let i = 0; i+1 < rib.length; i++) for (const s of [1,-1]) {
    const [z0,w0,h0] = rib[i], [z1,w1,h1] = rib[i+1], A = [s*w0*.6,-.5,z0], B = [s*w1*.6,-.5,z1], C = [s*w1,h1,z1], D = [s*w0,h0,z0]
    s > 0 ? b.quad(B,A,D,C,hull) : b.quad(A,B,C,D,hull)
    b.beam(D,C,.14,.14,white,[0,1,0])
  }
  b.box(0,.55,-1,2.7,.1,6,wood); b.box(0,.3,-4,2,1.5,.1,hull); b.box(0,1.5,-1.6,1.7,1.9,1.9,white); b.box(0,1.8,-.62,1.3,.7,.06,glow(1)); b.rod([0,.6,1],[0,5,1],.07,wood,5)
  const [x,y,z] = S.world(0,0,0); S.box.plain(x,y+.1,z,2.8,1.5,8,{yaw:S.frame.yaw,tag:'pier'})
}

export function santorini({plain = false} = {}) {
  const S = new Site(plain), rnd = rng(1613), {near,far} = S, T = RIM.turn
  const put = (r,a,y,draw,turn = 0) => { const [x,z] = polar(r,a); S.at(x,STREET+y,z,facing(a)+turn,draw) }
  // What stands where, before the houses fill in round it: [tier, angle, size].
  const DOMES = [[2,-.50,1.2],[4,-.20,1.4],[6,.10,1.3],[5,.46,1.4],[7,-.60,1],[1,.33,.85],[2,.09,1],[7,.36,.9],[5,-.44,.85],[3,.68,.9],[1,-.12,.8],[7,-.09,.85]], LANES = [-.70,-.36,0,.24,.58]
  const R0 = 313, TIERS = 9, IN = 9, UP = 7.2, Y0 = 36, TOP = Y0+TIERS*UP
  const taken = []
  for (const [i,a,s] of DOMES) { taken.push([i,a,9*s],[i+1,a,5*s]); put(R0+i*IN,a,Y0+i*UP,() => church(S,s)) }
  for (let i = 0; i < TIERS; i++) {
    const r = R0+i*IN
    // The town thins toward its ends.
    const reach = T-.02-Math.abs(i-5)*.035
    for (let a = -reach; a < reach;) {
      const w = 6.4+rnd()*4.6, m = a+w/2/r, blocked = LANES.some(l => Math.abs(l-m)*r < w/2+1.5) || taken.some(([j,b,h]) => j === i && Math.abs(b-m)*r < w/2+h)
      if (blocked) { a += 1.2/r; continue }
      if (rnd() > .07) put(r+(rnd()-.5)*4,m,Y0+i*UP+(rnd()-.5)*2.6,() => house(S,rnd,w,10,{k:Math.floor(rnd()*9)}))
      a += (w+(rnd() < .2 ? 1 : -.1))/r
    }
  }
  // The stairs between them, from the lowest tier to the street.
  for (const a of LANES) {
    const r0 = R0-9, r1 = R0+TIERS*IN+2, run = r1-r0, rise = TOP-Y0+2, slope = rise/run
    put((r0+r1)/2,a,Y0-2+rise/2,S => {
      const [x,y,z] = S.world(0,-3,0)
      S.box.list.push({x,y,z,w:3,h:6,d:run,yaw:S.frame.yaw,slope:-slope,tag:'building',grip:true,roof:true,camera:true})
      const n = Math.round(rise/.42)
      for (let k = 0; k < n; k++) { const t = (k+.5)/n; near.box(0,(t-.5)*rise-1.02,(.5-t)*run,2.9,2,run/n+.02,floor); near.box(0,(t-.5)*rise-.02,(.5-t)*run+run/n/2-.05,2.9,.06,.14,whites[2]) }
      for (const s of [1,-1]) near.beam([s*1.55,-rise/2+.2,run/2],[s*1.55,rise/2+.2-4*slope,-run/2+4],.25,1.2,whites[1],[0,1,0])
      far.beam([0,-rise/2-1,run/2],[0,rise/2-1,-run/2],3,2,floor,[0,1,0])
      for (let k = 0; k < 7; k++) { const t = (k+.5)/7, p = S.world(1.5,(t-.5)*rise+1.4,(.5-t)*run); S.lamps.bulb(p,.3,0xffc070,1) }
    })
  }
  // The street along the top, its shops, and the mills at its end.
  const from = R0+TIERS*IN-5, to = 475, step = .045
  for (let a = -T; a < T; a += step) {
    const m = a+step/2, d = to-from
    put((from+to)/2,m,TOP,S => {
      S.mass(0,-16,0,(to+6)*step,16,d,wall,{far:false}); far.box(0,-8,0,(to+6)*step,16,d,wall)
      near.box(0,.03,d/2-7,(to+6)*step,.06,13,floor); near.box(0,.5,d/2-.3,from*step+.3,1,.4,whites[1])
    })
    if (Math.round((a+T)/step)%2 === 0) { const [x,z] = polar(from+3,m); near.rod([x,STREET+TOP,z],[x,STREET+TOP+3.2,z],.07,iron,5); near.sphere(x,STREET+TOP+3.4,z,.26,.26,.26,{color:0xffcf90,kind:'light',glow:-1.7},8,5); S.lamps.bulb([x,STREET+TOP+3.4,z],.5,0xffc07a,1) }
  }
  for (const [r,turn] of [[from+22,0],[from+41,Math.PI],[from+58,0]]) for (let a = -.42; a < T-.06;) {
    const w = 7+rnd()*5, m = a+w/2/r
    if (rnd() > .12) put(r,m,TOP,() => house(S,rnd,w,11,{base:2,k:Math.floor(rnd()*9),tall:rnd() < .35 ? 2.6 : .2}),turn)
    a += (w+1+rnd()*2.5)/r
  }
  put(from+27,-.485,TOP,() => church(S,1.35,{base:2}))
  for (const [a,r,t] of [[-.80,from+16,.2],[-.735,from+34,.4],[-.67,from+16,.1],[-.60,from+36,.3]]) put(r,a,TOP,() => windmill(S,t))
  // The port, its houses with boats at the door, and the path up.
  const PORT = [.28,.68]
  for (let a = PORT[0]; a < PORT[1]-.001; a += .04) put(279,a+.02,0,S => {
    S.mass(0,WATER-3-STREET,0,12.2,STREET-WATER+3,42,wall,{tag:'pier'}); near.box(0,.03,0,12.2,.06,42,floor); near.box(0,.15,20.8,11.2,.3,.6,whites[1])
  })
  for (let a = PORT[0]+.02, k = 0; a < PORT[1]-.03; k++) {
    const w = 7+rnd()*3, m = a+w/2/288, paint = tints[k%5]
    put(289,m,0,S => {
      const h = 6.2+rnd()*2.4
      S.mass(0,-1,0,w,h+1,9,k%3 ? paint : whites[0]); near.box(0,h+.1,0,w+.4,.24,9.4,whites[1])
      for (const s of [1,-1]) { arch(near,s*w*.25,0,4.5,1.3,1.9,door[(k+s+1)%5],whites[1]); near.box(s*w*.25,4.6,4.54,.95,1.3,.1,glow(k+s+2)); near.box(s*w*.25-.72,4.6,4.56,.42,1.4,.08,door[k%5]); near.box(s*w*.25+.72,4.6,4.56,.42,1.4,.08,door[k%5]) }
      const awning = [[-w*.45,2.9,7.4],[w*.45,2.9,7.4],[w*.45,3.5,4.5],[-w*.45,3.5,4.5]]
      near.quad(...awning,k%2 ? cloth : blue); near.quad(...awning.reverse(),k%2 ? cloth : blue)
      for (const s of [1,-1]) { near.rod([s*w*.42,0,7.3],[s*w*.42,2.9,7.3],.05,wood,4); near.box(s*w*.22,.75,6.6,1,.07,1,wood); for (const q of [1,-1]) near.box(s*w*.22+q*.8,.45,6.6,.4,.9,.4,door[1]) }
      S.lamps.bulb(S.world(0,2.6,6.8),.36,0xffc070,1)
    })
    a += (w+.8)/288
  }
  for (let k = 0; k < 9; k++) { const [x,z] = polar(250-(k%2)*7,.27+k*.05); S.at(x,WATER+.35,z,facing(.27+k*.05)+Math.PI+(k%3-1)*.25,() => caique(S,k)) }
  const legs = [[277,.27,0],[277,-.06,13],[283,.22,25],[290,-.04,36.5]]
  for (let j = 0; j+1 < legs.length; j++) {
    const [r0,a0,y0] = legs[j], [r1,a1,y1] = legs[j+1], n = 16
    for (let k = 0; k < n; k++) {
      const p = t => { const r = j ? r0+(r1-r0)*Math.min(1,t*4) : r0, a = a0+(a1-a0)*t; return [...polar(r,a),STREET+y0+(y1-y0)*t] }
      const [ax,az,ay] = p(k/n), [bx,bz,by] = p((k+1)/n), run = Math.hypot(bx-ax,bz-az), yaw = Math.atan2(bx-ax,bz-az), low = (j ? 14 : 24)
      S.box.list.push({x:(ax+bx)/2,y:(ay+by)/2-low/2,z:(az+bz)/2,w:5,h:low,d:run+.6,yaw,slope:(by-ay)/run,tag:'building',grip:true,roof:true,camera:true})
      for (const b of [near,far]) b.beam([ax,ay-low/2,az],[bx,by-low/2,bz],5,low,rock,[0,1,0])
      near.beam([ax,ay+.04,az],[bx,by+.04,bz],4.6,.1,floor,[0,1,0])
      const [ex,ez] = [(ax+bx)/2-RIM.x,(az+bz)/2-RIM.z], l = Math.hypot(ex,ez), o = -2.35/l
      near.beam([ax+ex*o,ay+.45,az+ez*o],[bx+ex*o,by+.45,bz+ez*o],.35,.9,whites[1],[0,1,0])
      if (k%4 === 2) S.lamps.bulb([ax+ex*o,ay+1.5,az+ez*o],.32,0xffc070,1)
    }
  }
  // Scrub and dry walls on the back of the hill.
  for (let k = 0; k < 160; k++) { const [x,z] = polar(from+48+rnd()*34,(rnd()*2-1)*(T-.04)), r = .5+rnd()*1.1; near.sphere(x,STREET+TOP+r*.4,z,r*1.2,r*.8,r,k%4 ? green : {color:0x8d8a4c,kind:'leaf'},6,4) }
  // Bougainvillea spilling over walls all through the town.
  for (let k = 0; k < 90; k++) { const i = Math.floor(rnd()*TIERS), a = (rnd()*2-1)*(T-.12), [x,z] = polar(R0+i*IN-5.4,a); flowers(near,rnd,x,STREET+Y0+i*UP+1.2,z,1.1) }
  return {name:'Santorini',near:plain ? new Batch() : near,far,solids:S.box.list,strokes:S.lamps.list,centre:[11110,0,1280],reach:420,mirrored:false,photo:true}
}
