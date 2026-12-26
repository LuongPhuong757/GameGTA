// The bay's boats and floating houses, drawn at their own origin with the
// waterline at y 0 and the bow down local +x, and the plain blocks they are
// touched by: solids are [x, y, z, w, h, d, yaw, r] beside them.
import {rng} from '../../world/batch.js'

const teak = {color:0x5a3a24,kind:'wood'}, dark = {color:0x36241a,kind:'wood'}, deck = {color:0x8a6a48,kind:'wood'}
const trim = {color:0xb07a3c,kind:'wood'}, cream = {color:0xd9cdb4,kind:'paint'}, rope = {color:0x6a5a44,kind:'wood'}
const room = {color:0xffc27a,kind:'glass',glow:-1.1}, lamp = {color:0xffc06a,kind:'light',glow:-1.6}
const SAILS = [0x9c4a22,0xa85a2a,0x8a3f22,0xb26a34]

// A junk's sail: a fan of cloth between bamboo battens, each panel
// bellied, hung on a mast at x with its foot y0 over the deck.
function sail(b,x,y0,h,w,color,lean = 0) {
  const cloth = {color,kind:'cloth'}, shade = {color:new Dark(color).value,kind:'cloth'}, n = 7
  const at = k => {
    // The battens steepen toward the peak.
    const t = k/n, rise = .06+.34*t, long = w*(t < .75 ? 1-.12*t : .91-(t-.75)*1.5)
    return {fore:[x+w*.24*(1-t*.5),y0+h*t*.93,0],aft:[x-long*.78,y0+h*t*.93+long*rise,lean]}
  }
  for (let k = 0; k < n; k++) {
    const p = at(k), q = at(k+1), mid = (a,c,z) => a.map((v,i) => (v+c[i])/2+(i === 2 ? z : 0))
    const f = mid(p.fore,q.fore,.5), a = mid(p.aft,q.aft,.7)
    a[0] += .35
    b.quad(p.aft,p.fore,f,a,k%2 ? cloth : shade)
    b.quad(a,f,q.fore,q.aft,cloth)
    b.rod(p.fore,p.aft,.09,rope,4)
  }
  const q = at(n)
  b.rod(q.fore,q.aft,.13,dark,5)
}
class Dark { constructor(c) { this.value = [16,8,0].reduce((v,s) => v | Math.round((c>>s&255)*.86)<<s,0) } }

// The hull: half-breadths and sheers from stern to bow.
function hull(b,L,W,sheer) {
  const n = 9, rib = []
  for (let k = 0; k <= n; k++) {
    const t = k/n, x = -L/2+L*t
    const w = W/2*Math.min(1,.72+1.2*t)*(t < .6 ? 1 : 1-((t-.6)/.4)**1.8*.86)
    rib.push({x,w,y:sheer(t)})
  }
  for (let k = 0; k < n; k++) for (const s of [1,-1]) {
    const p = rib[k], q = rib[k+1]
    const band = (y0,y1,f0,f1,style) => {
      const A = [p.x,y0(p),s*p.w*f0],B = [q.x,y0(q),s*q.w*f0],C = [q.x,y1(q),s*q.w*f1],D = [p.x,y1(p),s*p.w*f1]
      s > 0 ? b.quad(A,B,C,D,style) : b.quad(D,C,B,A,style)
    }
    band(() => -1.1,() => .35,.62,.88,dark)
    band(() => .35,r => r.y-.28,.88,1,teak)
    band(r => r.y-.28,r => r.y,1.02,1.03,trim)
  }
  const stern = rib[0]
  b.quad([stern.x,-1.1,-stern.w*.62],[stern.x,-1.1,stern.w*.62],[stern.x,stern.y,stern.w],[stern.x,stern.y,-stern.w],teak)
  return rib
}
function rail(b,x0,x1,z,y,high = .95) {
  const n = Math.max(1,Math.round((x1-x0)/1.6))
  for (let k = 0; k <= n; k++) b.box(x0+(x1-x0)*k/n,y+high/2,z,.07,high,.07,trim)
  b.box((x0+x1)/2,y+high,z,x1-x0,.08,.1,trim)
  b.box((x0+x1)/2,y+high*.5,z,x1-x0,.05,.06,trim)
}

// A cruising junk of 34 m: two decks of cabins behind galleries, a sun deck
// under an awning, three masts of brown sails.
export const JUNK = {length:34,width:8.6}
export function junk(b,seed = 1,sails = true) {
  const r = rng(seed*977), {length:L,width:W} = JUNK
  hull(b,L,W,t => 1.9+1.5*(1-Math.min(1,t/.35))**2+1.7*Math.max(0,(t-.72)/.28)**1.6)
  b.box(-.5,1.85,0,L-4,.16,W*.93,deck)
  b.box(L/2-4.6,2.2,0,4.4,.14,W*.5,deck)
  for (const [y,x0,x1,half] of [[1.93,-14.5,8.5,3.05],[4.63,-14,5.5,2.9]]) {
    const len = x1-x0, mid = (x0+x1)/2
    b.box(mid,y+1.25,0,len,2.5,half*2,cream)
    b.box(mid,y+2.6,0,len+2.2,.2,W*.98,deck)
    b.box(mid,y+2.52,0,len+2.3,.1,W,trim)
    const n = Math.floor(len/2.3)
    for (let k = 0; k < n; k++) {
      const x = x0+(k+.5)*len/n
      for (const s of [1,-1]) {
        b.box(x,y+1.45,s*(half+.02),1.25,1.35,.08,r() < .8 ? room : {...room,glow:-.1})
        b.box(x,y+1.45,s*(half+.05),.09,1.4,.1,teak)
        b.box(x,y+.72,s*(half+.06),1.5,.1,.14,teak)
        b.box(x+len/n/2,y+1.3,s*(W/2-.22),.13,2.5,.13,teak)
      }
    }
    for (const s of [1,-1]) rail(b,x0-.6,x1+.8,s*(W/2-.15),y)
    b.box(x1+.03,y+1.2,0,.08,1.9,1.1,room)
  }
  // The sun deck.
  const top = 7.4
  for (const s of [1,-1]) rail(b,-14.6,6.4,s*(W/2-.2),top)
  b.box(6.4,top+.95,0,.1,.08,W-.4,trim)
  b.box(-14.6,top+.95,0,.1,.08,W-.4,trim)
  b.box(-10.6,top+1.15,0,4.6,2.3,4.6,cream)
  b.box(-8.25,top+1.5,0,.1,1,3.4,room)
  b.box(-10.6,top+2.42,0,5.4,.18,5.4,teak)
  for (let k = 0; k < 4; k++) for (const s of [1,-1]) {
    b.box(-5.4+k*2.9,top+.38,s*2.1,1.9,.16,.7,{color:0xe9e2d2,kind:'cloth'})
    b.box(-6.2+k*2.9,top+.62,s*2.1,.16,.6,.7,{color:0xe9e2d2,kind:'cloth'})
  }
  // The dragon at the prow, in gilt.
  const gilt = {color:0xc8963c,kind:'paint'}
  b.rod([L/2-.6,3.2,0],[L/2+1.6,5,0],.34,gilt,7,.26)
  b.sphere(L/2+2,5.2,0,.75,.5,.42,gilt,7,5)
  b.rod([L/2+1.7,5.5,.18],[L/2+1.1,6.2,.3],.07,gilt,4)
  b.rod([L/2+1.7,5.5,-.18],[L/2+1.1,6.2,-.3],.07,gilt,4)
  const color = SAILS[Math.floor(r()*SAILS.length)]
  for (const [x,h,w,y] of [[11.4,13.5,6.4,3.4],[2.4,19,9.2,8.2],[-9.6,12.5,6.2,10.4]]) {
    b.rod([x,1.5,0],[x,y+h+1.8,0],.24,dark,8,.12)
    if (sails) sail(b,x,y,h,w,color,.3)
    b.box(x,y+h+2,0,.2,.3,.2,lamp)
  }
  b.rod([11.4,17.6,0],[L/2+.4,3.6,0],.04,rope,3)
  b.rod([2.4,28.4,0],[11.4,17.8,0],.04,rope,3)
  // Lanterns along the awning's edge.
  for (let k = 0; k < 9; k++) for (const s of [1,-1]) b.box(-13+k*2.4,7.15,s*(W/2-.1),.24,.34,.24,lamp)
}
export const junkBodies = [
  [0,.5,0,32,2.9,7.6,0,0],[-3,3.2,0,23.4,2.6,6.1,0,0],[-3,4.6,0,25.4,.25,8.4,0,0],[-4.2,5.9,0,19.6,2.5,5.8,0,0],
  [-4.2,7.3,0,21.8,.25,8.4,0,0],[-10.6,8.6,0,4.8,2.4,4.8,0,0],
  [11.4,10.3,0,0,17.4,0,0,.35],[2.4,15.3,0,0,27.6,0,0,.35],[-9.6,13,0,0,23,0,0,.35]
]
// From afar.
export function junkFar(b,seed = 1) {
  const r = rng(seed*977), {length:L,width:W} = JUNK
  b.box(0,1,0,L-3,2.6,W*.9,teak)
  b.box(-3.5,4.8,0,21,5.2,6.4,cream)
  r()
  const color = SAILS[Math.floor(r()*SAILS.length)]
  for (const [x,h,w,y] of [[11.4,13.5,6.4,3.4],[2.4,19,9.2,8.2],[-9.6,12.5,6.2,10.4]])
    b.quad([x-w*.78,y+w*.05,0],[x+w*.24,y,0],[x+w*.12,y+h*.95,0],[x-w*.42,y+h*1.12,0],{color,kind:'cloth'})
}

// A rowed sampan of 6 m, its hood of woven bamboo.
export function sampan(b,seed = 1) {
  const r = rng(seed*31), blue = {color:[0x2f5f86,0x3d6b52,0x7a3b2c,0x5a4630][Math.floor(r()*4)],kind:'paint'}
  const rib = [[-3,.42,.62],[-1.6,.82,.42],[.2,.92,.38],[1.8,.7,.46],[3.1,.12,.8]]
  for (let k = 0; k+1 < rib.length; k++) for (const s of [1,-1]) {
    const [x0,w0,y0] = rib[k], [x1,w1,y1] = rib[k+1], q = [[x0,-.25,s*w0*.55],[x1,-.25,s*w1*.55],[x1,y1,s*w1],[x0,y0,s*w0]]
    b.quad(...(s > 0 ? q : q.reverse()),blue)
    b.quad(...(s > 0 ? [[x0,.12,0],[x1,.12,0],[x1,.12,w1*.8],[x0,.12,w0*.8]] : [[x0,.12,-w0*.8],[x1,.12,-w1*.8],[x1,.12,0],[x0,.12,0]]),deck)
  }
  if (r() < .7) for (let k = 0; k < 5; k++) {
    const a = Math.PI*k/5, c = Math.PI*(k+1)/5, p = v => [Math.sin(v)*1.05+.3,Math.cos(v)*.86]
    const [y0,z0] = p(a), [y1,z1] = p(c)
    b.quad([-1.4,y0,z0],[.9,y0,z0],[.9,y1,z1],[-1.4,y1,z1],{color:0x9a8052,kind:'cloth'})
  }
  b.rod([-2.6,.7,.5],[-4,-.3,1.7],.04,rope,3)
}

// A family's raft: planks over blue drums, a boarded house under a tin
// roof, a porch with its pots and a line of washing, and fish pens beside.
export const RAFT = {length:15,width:11}
const WALLS = [0x3f7f94,0x4d8a72,0x6d9bb0,0x8aa06a,0xb99a52,0x5a7fa6,0x9a6a4a]
export function raft(b,seed,{school = false} = {}) {
  const r = rng(seed*613), {length:L,width:W} = RAFT, wall = {color:school ? 0xd2b35a : WALLS[Math.floor(r()*WALLS.length)],kind:'wood'}
  const tin = {color:[0x7a8288,0x6f5a50,0x4f6f86,0x8a5a48][Math.floor(r()*4)],kind:'zinc'}
  b.box(0,.62,0,L,.16,W,deck)
  for (let k = 0; k < 6; k++) for (const s of [1,-1,0]) b.rod([-L/2+1+k*2.6,.18,s*4.4-.55],[-L/2+1+k*2.6,.18,s*4.4+.55],.38,{color:0x2c62a0,kind:'paint'},8)
  const w = school ? 9.5 : 6.6+r()*1.6, d = school ? 6.6 : 5.2, x = -2.4, z = -W/2+d/2+.7, h = 2.7
  b.box(x,.7+h/2,z,w,h,d,wall)
  // Boards, a door, shutters, a lit window.
  for (let k = 1; k < w/1.05; k++) b.box(x-w/2+k*1.05,.7+h/2,z+d/2+.02,.06,h,.05,{color:0x4a3a2c,kind:'wood'})
  b.box(x+w*.22,.7+1.05,z+d/2+.04,.95,2.1,.08,{color:0x33261c,kind:'wood'})
  b.box(x-w*.18,.7+1.55,z+d/2+.05,1.3,1,.08,room)
  b.box(x-w*.18-.95,.7+1.55,z+d/2+.08,.55,1.05,.06,trim)
  b.box(x-w*.18+.95,.7+1.55,z+d/2+.08,.55,1.05,.06,trim)
  b.box(x+w/2+.03,.7+1.55,z,.08,1,1.3,room)
  // The roof, ridge along x, out over the porch.
  const y0 = .7+h-.05, ridge = y0+1.35, x0 = x-w/2-.5, x1 = x+w/2+.5, zb = z-d/2-.5, zf = z+d/2+1.9
  b.quad([x0,y0-.35,zf],[x1,y0-.35,zf],[x1,ridge,z],[x0,ridge,z],tin)
  b.quad([x1,y0,zb],[x0,y0,zb],[x0,ridge,z],[x1,ridge,z],tin)
  for (const [X,s] of [[x-w/2,-1],[x+w/2,1]]) {
    const t = [[X,.7+h-.05,z+d/2],[X,.7+h-.05,z-d/2],[X,ridge-.05,z]]
    b.tri(...(s > 0 ? t : [t[1],t[0],t[2]]),wall)
  }
  for (const X of [x0+.3,x,x1-.3]) b.box(X,.7+1.15,zf-.25,.12,2.3,.12,rope)
  b.box(x+w/2-.3,.7+2.15,zf-.3,.2,.3,.2,lamp)
  // A bench of pots, water jars, a stove's stack, and the washing.
  for (let k = 0; k < 4; k++) b.sphere(x-w/2+.5+k*.9,.95,zf-.6,.26,.32,.26,{color:0x8a4a2e,kind:'ceramic'},7,5)
  for (let k = 0; k < 3; k++) b.sphere(x-w/2+.5+k*.9,1.42,zf-.6,.34,.3,.34,{color:0x3f6b2e,kind:'leaf'},6,4)
  b.rod([L/2-3,.7,-W/2+1],[L/2-3,3,-W/2+1],.05,rope,4)
  b.rod([L/2-3,.7,1.2],[L/2-3,3,1.2],.05,rope,4)
  b.rod([L/2-3,2.9,-W/2+1],[L/2-3,2.9,1.2],.02,rope,3)
  for (let k = 0; k < 5; k++) b.box(L/2-3,2.45,-W/2+1.7+k*.95,.04,.85,.6,{color:[0xc9544a,0xe6e0d2,0x4a78a8,0xd8b04a,0x6a9a72][Math.floor(r()*5)],kind:'cloth'})
  // The pens: water framed in planks.
  for (let i = 0; i < 2; i++) for (const s of [0,1]) {
    const X = L/2+2.6+i*4.6, Z = -2.4+s*4.6
    for (const [a,c,u,v] of [[0,2.3,4.6,.5],[0,-2.3,4.6,.5],[2.3,0,.5,4.6],[-2.3,0,.5,4.6]]) b.box(X+a,.45,Z+c,u,.14,v,deck)
    b.box(X,-.05,Z,4.1,.05,4.1,{color:0x16302c,kind:'cloth'})
  }
  if (school) {
    // The flag over the school.
    b.rod([5.6,.7,3.6],[5.6,10.2,3.6],.07,cream,6)
    b.box(6.9,9.3,3.6,2.5,1.65,.05,{color:0xc8281e,kind:'cloth'})
    for (let k = 0; k < 5; k++) { const a = 2*Math.PI*k/5; for (const s of [1,-1]) {
      const p = (t,q) => [6.9+Math.sin(t)*q,9.3+Math.cos(t)*q,3.6+s*.05], tri = [p(a,.5),p(a+.628,.2),p(a-.628,.2)]
      b.tri(...(s > 0 ? tri.reverse() : tri),{color:0xf4d03a,kind:'cloth'})
      const mid = [[6.9,9.3,3.6+s*.05],p(a+.628,.2),p(a-.628,.2)]
      b.tri(...(s > 0 ? mid : mid.reverse()),{color:0xf4d03a,kind:'cloth'})
    } }
  }
}
export function raftBodies(seed,{school = false} = {}) {
  const r = rng(seed*613)
  r(); r()
  const {length:L,width:W} = RAFT, w = school ? 9.5 : 6.6+r()*1.6, d = school ? 6.6 : 5.2, z = -W/2+d/2+.7
  const out = [[0,.3,0,L,.8,W,0,0],[-2.4,2.2,z,w+.6,3.6,d+.6,0,0],[L/2+4.9,.3,-.1,9.7,.5,9.7,0,0]]
  if (school) out.push([5.6,5.4,3.6,0,9.6,0,0,.2])
  return out
}
