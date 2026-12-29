// Venice, in a lagoon cut out of the island's land (zones.js, LAGOON): the
// Grand Canal winding down between palaces, side canals with stone bridges,
// tight rows of houses on narrow alleys, small squares with their wells,
// the Rialto, and St Mark's square with its bell tower. Told in (u, v)
// metres from the lagoon's corner: u up the avenues, v toward the river.
// Its plan is lagoon.js's; its houses and palaces are drawn quarter by
// quarter (../real/venice.js): here they are solid, and blocks far off.
import {Batch,rng} from '../../world/batch.js'
import {dome} from '../abroad/santorini.js'
import {real,dyed} from '../real/layers.js'
import {hip} from '../real/masonry.js'
import {show,quarter} from '../real/venice.js'
import {NEAR} from '../water/near.js'
import {bay} from '../city.js'
import {ground} from '../bay/oldtown.js'
import {X0,Z0,H,MOAT,BED,BROAD,PATH,RIALTO,GREAT,SPANS,CROSSINGS,bend,plan,islands} from './lagoon.js'
import {calle} from './calle.js'
import {STOREY} from '../rooms.js'
import {Far,Site,STREET,WATER,plant,piece,pad,iron,light} from './kit.js'
export {RIALTO,MARK,islands} from './lagoon.js'

const stucco = [0xd07a58,0xe0986a,0xe6b276,0xd58a68,0xeccd9e,0xc26a56,0xe2ac86,0xeed8b4,0xd2a068,0xdb947c].map(color => ({color,kind:'ceramic',glow:-.22}))
const noble = [0xe9d8b8,0xc8614a,0xe2b58c,0xf0e6d2,0xd98f70,0xb5533f].map(color => ({color,kind:'ceramic',glow:-.3}))
const istria = dyed('marble',0xeee5d2,{glow:-.3}), trim = dyed('marble',0xdfd4be,{glow:-.2}), brick = real('brick',{color:0xa9573f,kind:'brick',glow:-.3},0x8a8480)
const tiles = [0xa9593a,0xb7653f,0x9c4f35].map((color,i) => real('pantile',{color,kind:'tar'},[0x8a8c98,0x9896a0,0x808490][i])), paving = real('slabs',{color:0xb7ab98,kind:'stone'},0x8c8882), quay = real('ashlar',{color:0xa89c88,kind:'stone'},0x8c8c8a), wet = real('ashlar',{color:0x5d6a55,kind:'stone'},0x4a5a42)
const shutters = [0x2f5a3e,0x3a6b4a,0x5b3a28,0x2c4c5a].map(color => dyed('green',color,{kind:'wood'})), door = real('beam',{color:0x4a2f1f,kind:'wood'},0x74685e), lead = {color:0x8d98a0,kind:'zinc',glow:-.18}
const gold = {color:0xe2b040,kind:'iron',glow:-.8}, copper = {color:0x5f9a80,kind:'zinc',glow:-.25}, black = {color:0x15161a,kind:'paint'}, red = {color:0xb52a30,kind:'paint'}, white = {color:0xf4efe4,kind:'paint'}
const pane = k => ({color:k%5 > 1 ? 0xffc880 : 0x2e3a40,kind:'glass',glow:k%5 > 1 ? -1.25 : 0})

// Flat work on a wall at depth v, facing +z: a plate, and a window with a
// pointed head.
const plate = (b,u,y,v,w,h,s) => b.quad([u-w/2,y,v],[u+w/2,y,v],[u+w/2,y+h,v],[u-w/2,y+h,v],s)
const point = (b,u,y,v,w,h,s) => b.tri([u-w/2,y,v],[u+w/2,y,v],[u,y+h,v],s)
function gothic(b,u,y,v,w,h,k,shut) {
  plate(b,u,y-.18,v+.05,w+.4,h+.18,trim); point(b,u,y+h,v+.05,w+.4,w*.95,trim)
  plate(b,u,y,v+.09,w,h,pane(k)); point(b,u,y+h,v+.09,w,w*.7,pane(k))
  if (shut) for (const s of [1,-1]) plate(b,u+s*(w*.78+.14),y,v+.08,w*.5,h,shut)
}
// An open arcade on a wall: n round or pointed bays of stone between
// columns, dark or lit within.
function arcade(b,u0,u1,y,v,h,n,inside,{pointed = false,stone = istria,out = .5} = {}) {
  const w = (u1-u0)/n, r = w*.40, spring = h-(pointed ? r*1.3 : r)-.35
  plate(b,(u0+u1)/2,y,v+.03,u1-u0,h,inside)
  for (let i = 0; i <= n; i++) b.box(u0+i*w,y+spring/2,v+out/2,w*.2,spring,out,stone)
  for (let i = 0; i < n; i++) {
    const c = u0+(i+.5)*w, m = 6, at = k => { const a = Math.PI*k/m, x = Math.cos(a)*r; return [c+x,y+spring+(pointed ? r*1.3*(1-Math.abs(x)/r)**.6 : r*Math.sin(a))] }
    for (let k = 0; k < m; k++) { const [ax,ay] = at(k), [bx,by] = at(k+1); b.quad([bx,by,v+out],[ax,ay,v+out],[ax,y+h,v+out],[bx,y+h,v+out],stone) }
    for (const s of [1,-1]) plate(b,c+s*(r+w/2)/2,y+spring,v+out,w/2-r,h-spring,stone)
  }
  b.box((u0+u1)/2,y+h+.12,v+out/2,u1-u0+.4,.3,out+.3,stone)
}
// What stands for a house or a palace: its walls and its roof to land on,
// and its block from far off.
function block(S,{w,d,h,open},wall,tile,rise,over) {
  // Over a room that stands open there is a house from its ceiling on.
  const foot = open ? STOREY : 0
  S.mass(0,foot,0,w,h-foot,d,null); S.far.box(0,h/2,0,w,h,d,wall)
  const {W,D,l,m} = hip(w,d,over), E = [[-W,D],[W,D],[W,-D],[-W,-D]].map(([x,z]) => [x,h,z]), top = [[-l,m],[l,m],[l,-m],[-l,-m]].map(([x,z]) => [x,h+rise,z])
  for (let k = 0; k < 4; k++) { const n = (k+1)%4; (k%2 ? m : l) < .01 ? S.far.tri(E[k],E[n],top[k],tile) : S.far.quad(E[k],E[n],top[n],top[k],tile) }
  // The two long slopes, as far as the hips leave them.
  const along = l > m, half = Math.min(W,D), long = (along ? W+l : D+m), yaw = S.frame.yaw+(along ? 0 : Math.PI/2)
  for (const s of [1,-1]) { const [x,y,z] = S.world(along ? 0 : s*half/2,h+rise/2-.3,along ? s*half/2 : 0); S.box.list.push({x,y,z,w:long,h:.6,d:half,yaw,slope:-s*rise/half,tag:'building',grip:true,roof:true,camera:true}) }
}
function pole(b,x,z,paint) { for (let i = 0; i < 6; i++) b.rod([x,-6+(i ? 2.4+i*1.15 : 0),z],[x,-6+3.55+i*1.15,z],.15,i%2 ? paint : white,6); b.sphere(x,1,z,.24,.24,.24,gold,6,4) }

// A gondola, its prow at +z, on the water at y 0.
function gondola(b) {
  const rib = [[-5.4,.08,1.5],[-4.4,.35,.85],[-2.4,.66,.5],[0,.74,.44],[2.4,.62,.5],[4.4,.3,.95],[5.3,.06,1.7]]
  for (let i = 0; i+1 < rib.length; i++) { const [z0,w0,h0] = rib[i], [z1,w1,h1] = rib[i+1]
    for (const s of [1,-1]) { const A = [s*w0*.55,-.25,z0], B = [s*w1*.55,-.25,z1], C = [s*w1,h1,z1], D = [s*w0,h0,z0]; s > 0 ? b.quad(B,A,D,C,black) : b.quad(A,B,C,D,black); b.beam(D,C,.07,.07,gold,[0,1,0]) }
    if (i && i < 5) b.quad([-w0,h0-.18,z0],[-w1,h1-.18,z1],[w1,h1-.18,z1],[w0,h0-.18,z0],i === 2 || i === 3 ? door : black)
  }
  b.box(0,.62,-.9,.95,.5,.7,red); b.box(0,1,-1.25,.95,.7,.16,red); b.box(0,.6,.9,.9,.24,.4,red)
  b.beam([0,1.6,5.3],[0,2.5,5.7],.05,.34,{color:0xd4d8dc,kind:'iron'}); for (let i = 0; i < 5; i++) b.box(0,1.5+i*.16,5.62,.05,.07,.42,{color:0xd4d8dc,kind:'iron'})
  b.rod([.66,.4,-3.4],[2.1,.1,-7],.045,door,4)
}

// A bridge from a to b (world x, z), rising rise metres on an arch.
function bridge(S,a,c,w,rise,{style = istria,rail = trim,slices = 8,thick = .7,open = false} = {}) {
  const dx = c[0]-a[0], dz = c[1]-a[1], l = Math.hypot(dx,dz), yaw = Math.atan2(dx,dz), deck = t => STREET+rise*(1-Math.abs(2*t-1)**1.7)+.04
  CROSSINGS.push([[a[0]-X0,a[1]-Z0],[c[0]-X0,c[1]-Z0],w])
  S.at((a[0]+c[0])/2,0,(a[1]+c[1])/2,yaw,S => {
    for (let i = 0; i < slices; i++) {
      const t0 = i/slices, t1 = (i+1)/slices, z0 = (t0-.5)*l, z1 = (t1-.5)*l, y0 = deck(t0), y1 = deck(t1), at = t => { const q = (t-.5)/.40; return Math.abs(q) < 1 ? STREET-2.6+(rise+2.6-thick)*Math.sqrt(1-q*q) : BED }
      S.ramp(S.world(0,y0,z0),S.world(0,y1,z1),w,1)
      S.both(b => b.quad([-w/2,y0,z0],[-w/2,y1,z1],[w/2,y1,z1],[w/2,y0,z0],open ? style : paving))
      for (const b of [S.near,S.far]) {
        const n = b === S.far ? 1 : 3
        if (!open) for (let j = 0; j < n; j++) {
          const p = t0+(t1-t0)*j/n, q = t0+(t1-t0)*(j+1)/n, zp = (p-.5)*l, zq = (q-.5)*l, yp = y0+(y1-y0)*j/n, yq = y0+(y1-y0)*(j+1)/n
          b.quad([w/2,at(q),zq],[w/2,at(p),zp],[w/2,yp,zp],[w/2,yq,zq],style); b.quad([-w/2,at(p),zp],[-w/2,at(q),zq],[-w/2,yq,zq],[-w/2,yp,zp],style)
          b.quad([w/2,at(p),zp],[w/2,at(q),zq],[-w/2,at(q),zq],[-w/2,at(p),zp],quay)
        } else for (const s of [1,-1]) b.beam([s*w/2,y0-.5,z0],[s*w/2,y1-.5,z1],.4,1,style,[0,1,0])
      }
      for (const s of [1,-1]) {
        S.near.beam([s*(w/2-.12),y0+1,z0],[s*(w/2-.12),y1+1,z1],.3,.16,rail,[0,1,0])
        if (open) { S.near.beam([s*(w/2-.12),y0,z0],[s*(w/2-.12),y1+1,z1],.1,.1,rail); S.near.beam([s*w/2,y0-.4,z0],[s*w*.42,STREET-2.4,(z0+z1)/2 > 0 ? l*.42 : -l*.42],.22,.3,style) }
        else S.near.beam([s*(w/2-.12),y0+.45,z0],[s*(w/2-.12),y1+.45,z1],.2,.95,style,[0,1,0])
        // A parapet as solid as it looks: nobody falls off, and it can be
        // fought from behind.
        S.box.beam({yaw:S.frame.yaw,world:(x,y,z) => S.world(x,y,z)},[s*(w/2-.12),y0+.52,z0],[s*(w/2-.12),y1+.52,z1],.26,1.08,{tag:'rail',camera:false})
      }
    }
    for (const s of [1,-1]) S.bulb(s*w/2,deck(.5)+1.6,0,.32,0xffb6a0,.8)
  })
}

const outline = c => { const n = Math.ceil((c.v1-c.v0)/6), p = []; for (let i = 0; i <= n; i++) { const v = c.v0+(c.v1-c.v0)*i/n; p.push(X0+c.left(v),Z0+v) } for (let i = n; i >= 0; i--) { const v = c.v0+(c.v1-c.v0)*i/n; p.push(X0+c.right(v),Z0+v) } return p }
// The islands' outlines, in the island's frame: land, and the map's.
export const shores = () => islands().map(outline)

// One of the great buildings, as it is drawn past its own full model's
// reach: a mesh of its own, made by a worker.
export const grand = name => venice({want:name})
// What a worker is asked for: a quarter or a great building, full or plain.
export const made = m => m.grand ? grand(m.grand) : quarter(m)
// Runs draw with what it draws near kept for the mesh of that name.
function apart(S,name,draw) { const near = S.near; S.near = S.want === name ? S.kept : new Batch(); draw(); S.near = near }

export function venice({plain = false,want = null} = {}) {
  const S = new Site(plain), trees = [], rnd = rng(422), {cells,palaces,houses,campi,lamps} = plan()
  S.far = new Far(); S.want = want; S.kept = new Batch(); CROSSINGS.length = 0
  const {near} = S
  const put = (u,y,v,yaw,draw) => S.at(X0+u,STREET+y,Z0+v,yaw,draw)
  for (const c of cells) {
    const n = Math.ceil((c.v1-c.v0)/6), step = (c.v1-c.v0)/n, straight = Math.abs(c.left(c.v0)-c.left(c.v1)) < .1 && Math.abs(c.right(c.v0)-c.right(c.v1)) < .1
    const solid = (v0,v1) => { const a = Math.max(c.left(v0),c.left(v1)), z = Math.min(c.right(v0),c.right(v1)); S.box.plain(X0+(a+z)/2,(STREET+BED)/2,Z0+(v0+v1)/2,z-a,STREET-BED,v1-v0,{tag:'pier'}) }
    if (straight) solid(c.v0,c.v1)
    for (let i = 0; i < n; i++) {
      const v0 = c.v0+i*step, v1 = v0+step, A = X0+c.left(v0), B = X0+c.left(v1), C = X0+c.right(v0), D = X0+c.right(v1), z0 = Z0+v0, z1 = Z0+v1
      if (!straight) solid(v0,v1)
      S.both(b => {
        b.quad([A,STREET+.02,z0],[B,STREET+.02,z1],[D,STREET+.02,z1],[C,STREET+.02,z0],paving)
        for (const [y0,y1,s] of [[BED,WATER+.6,wet],[WATER+.6,STREET+.02,quay]]) { b.quad([A,y0,z0],[B,y0,z1],[B,y1,z1],[A,y1,z0],s); b.quad([D,y0,z1],[C,y0,z0],[C,y1,z0],[D,y1,z1],s) }
      })
      near.beam([A+.3,STREET+.1,z0],[B+.3,STREET+.1,z1],.6,.24,istria,[0,1,0]); near.beam([C-.3,STREET+.1,z0],[D-.3,STREET+.1,z1],.6,.24,istria,[0,1,0])
    }
    for (const [v,s] of [[c.v0,-1],[c.v1,1]]) {
      const a = X0+c.left(v), z = X0+c.right(v)
      S.both(b => { for (const [y0,y1,q] of [[BED,WATER+.6,wet],[WATER+.6,STREET+.02,quay]]) s > 0 ? b.quad([a,y0,Z0+v],[z,y0,Z0+v],[z,y1,Z0+v],[a,y1,Z0+v],q) : b.quad([z,y0,Z0+v],[a,y0,Z0+v],[a,y1,Z0+v],[z,y1,Z0+v],q) })
      near.box((a+z)/2,STREET+.1,Z0+v-s*.3,z-a,.24,.6,istria)
    }
  }
  for (const p of palaces) put(p.u,0,p.v,p.yaw,() => { block(S,p,noble[p.k%6],tiles[p.k%3],2.4,.65); S.mass(0,-.9,9.2,p.w*.36,1,2,null); for (const s of [1,-1]) S.bulb(s*p.w*.21,3.4,p.d/2+.7,.2,0xffbf80,1) })
  for (const h of houses) put(h.u,0,h.v,h.yaw,() => { block(S,h,stucco[h.k%10],tiles[h.k%3],1.9,.5); if (h.lamp) S.bulb(h.w*.32,3.38,h.d/2+.62,.16,0xffb676,.9) })
  // Lamps on the quays.
  for (const [u,v] of lamps) {
    const [x,z] = [X0+u,Z0+v]
    near.rod([x,STREET,z],[x,STREET+.5,z],.2,iron,8,.12); near.rod([x,STREET+.5,z],[x,STREET+3.4,z],.08,iron,7,.05)
    for (const s of [1,-1]) { near.box(x+s*.55,STREET+3.3,z,1.1,.06,.06,iron); near.box(x+s*1,STREET+3.65,z,.3,.45,.3,{color:0xffb8b0,kind:'light',glow:-1.6}); near.rod([x+s,STREET+3.86,z],[x+s,STREET+4.08,z],.26,iron,4,.03); S.lamps.bulb([x+s,STREET+3.65,z],.2,0xffb49a,1) }
  }
  for (const c of campi) put(c.u,0,c.v,c.yaw,() => {
    S.near.rod([0,0,0],[0,.3,0],2.2,istria,8); S.drum(0,.3,0,1.1,.95,istria,{sides:12,far:false}); S.near.rod([0,1.4,0],[0,1.44,0],.75,iron,12)
    // A parish church with its brick bell tower.
    if (c.church) apart(S,'church',() => {
      S.mass(0,0,-10,11,15,9,brick); S.near.box(0,7.5,-5.5,11,15,.3,istria); S.gable(11,9,15,4,tiles[0],istria,{v:-10}); S.near.rod([0,11.4,-5.35],[0,11.4,-5.2],1.7,trim,18); S.near.rod([0,11.4,-5.3],[0,11.4,-5.14],1.3,pane(3),18)
      arcade(S.near,-1.6,1.6,0,-5.35,5.6,1,door); for (const u of [-4.6,-2.6,2.6,4.6]) S.near.box(u,7,-5.2,.7,14,.5,trim)
      campanile(S,9.6,-10,5.2,38,.42)
    })
    for (const [u,v] of [[-7,5],[8,6]]) { const [x,,z] = S.world(u,0,v); plant(trees,rnd,x,STREET,z,8+rnd()*3); S.near.box(u,.45,v+2,2,.1,.5,door); S.near.box(u,.2,v+2,1.6,.4,.3,istria) }
  })
  square(S,rnd,put)
  if (bay) ground(S,trees)
  apart(S,'salute',() => salute(S,put))
  // Another dome and another tower, where the city goes on past the lagoon.
  for (const g of GREAT) if (g.name === 'dome2' || g.name === 'tower2') apart(S,g.name,() => g.what === 'salute' ? salute(S,put,g) : put(g.u,0,g.v,g.yaw,() => campanile(S,0,0,15.5,132)))

  // The Rialto: one white arch, shops up both sides, a portico at its crown.
  const [rx,rz] = RIALTO
  bridge(S,[rx-29,rz],[rx+29,rz],20,8.6,{slices:14,thick:1.6})
  apart(S,'rialto',() => S.at(rx,STREET,rz,Math.PI/2,S => {
    const b = S.near
    for (const s of [1,-1]) for (const q of [1,-1]) for (let i = 0; i < 5; i++) {
      const z = q*(6+i*3.9), y = 8.6*(1-(Math.abs(z)/29)**1.7)-.3, x = s*5.6
      S.mass(x,y,z,4.4,5.2,3.86,istria); S.both(B => { B.quad([x-2.6,y+5.2,z-1.95],[x-2.6,y+5.2,z+1.95],[x,y+6.6,z+1.95],[x,y+6.6,z-1.95],tiles[0]); B.quad([x+2.6,y+5.2,z+1.95],[x+2.6,y+5.2,z-1.95],[x,y+6.6,z-1.95],[x,y+6.6,z+1.95],tiles[0]) })
      for (const o of [1,-1]) { b.push(x+o*2.2,y,z,o*Math.PI/2); arcade(b,-1.7,1.7,.3,0,4.2,1,(i+s)%3 ? {color:0xffc27a,kind:'glass',glow:-1.3} : shutters[i%4],{out:.3}); b.pop() }
    }
    for (const s of [1,-1]) for (const q of [1,-1]) S.mass(s*5.6,8,q*3.1,4.6,7.4,1.4,istria)
    for (const s of [1,-1]) { S.mass(s*5.6,14.4,0,5,1.4,7.6,istria); S.both(b => { b.push(s*5.6,0,0,Math.PI/2); b.tri([-4,15.8,2.6],[4,15.8,2.6],[0,18,2.6],istria); b.tri([4,15.8,-2.6],[-4,15.8,-2.6],[0,18,-2.6],istria); b.quad([4.2,15.7,2.8],[4.2,15.7,-2.8],[0,18.2,-2.8],[0,18.2,2.8],tiles[1]); b.quad([-4.2,15.7,-2.8],[-4.2,15.7,2.8],[0,18.2,2.8],[0,18.2,-2.8],tiles[1]); b.pop() }) }
    for (let i = -4; i <= 4; i++) for (const s of [1,-1]) S.bulb(s*9.6,8.6*(1-(Math.abs(i*6)/29)**1.7)+2.9,i*6,.24,0xffc890,1)
  }))
  // Something to stand behind up its middle, on one side and the other.
  S.at(rx,STREET,rz,Math.PI/2,S => { for (const [x,z] of [[-1.9,5.4],[1.9,-5.4],[1.9,12.4],[-1.9,-12.4],[-1.9,19.4],[1.9,-19.4]]) {
    const y = 8.6*(1-(Math.abs(z)/29)**1.7)-.14
    S.mass(x,y-.5,z,2.5,1.72,1,trim,{tag:'post'}); near.box(x,y+1.24,z,2.7,.1,1.16,istria)
    for (let i = 0; i < 3; i++) near.sphere(x-.8+i*.8,y+1.34,z,.46,.24,.36,{color:0x3f6a34,kind:'leaf'},7,4)
  } })
  // The wooden bridge by the Academy, and the small ones, everywhere.
  const aw = X0+bend(478.5), av = Z0+478.5
  bridge(S,[aw-26,av],[aw+40,av],8,8,{style:real('wood',{color:0x7a5334,kind:'wood'},0x74685e),rail:door,slices:12,open:true})
  const small = (a,c,w = 3.6) => bridge(S,[X0+a[0],Z0+a[1]],[X0+c[0],Z0+c[1]],w,1.7,{slices:6,thick:.5})
  cells.forEach(c => {
    // To the island below it, and to the one beside it.
    for (const o of cells) {
      if (Math.abs(o.v0-c.v1) < 26 && o.v0 > c.v1) {
        const a = Math.max(c.left(c.v1),o.left(o.v0)), z = Math.min(c.right(c.v1),o.right(o.v0))
        if (z-a > 24) for (const t of z-a > 90 ? [.2,.72] : [.45]) small([a+(z-a)*t,c.v1-.6],[a+(z-a)*t,o.v0+.6])
      }
      if (o.v0 === c.v0 && Math.abs(o.left(o.v0)-c.right(c.v0)) < 12) for (const v of [c.v0+1.8,c.v1-1.8]) small([c.right(v)-.6,v],[o.left(v)+.6,v])
    }
    // And to the city's streets round the lagoon.
    if (c.left(c.v0) < 12) small([-1,c.v0+1.8],[MOAT+.6,c.v0+1.8],5)
    if (c.v0 < 12) { const u = (c.left(c.v0)+c.right(c.v0))/2; small([u,-1],[u,MOAT+.6],5) }
    if (c.v1 > H-12) { const u = (c.left(c.v1)+c.right(c.v1))/2; small([u,H-MOAT-.6],[u,H+1],5) }
    if (c.right(c.v0+9) > 433) small([434-.6,c.v0+(c.side === 'mark' ? 60 : 1.8)],[446,c.v0+(c.side === 'mark' ? 60 : 1.8)],5)
  })
  for (const [a,c,w] of SPANS) small(a,c,w)
  calle(S,cells)
  // Gondolas: at the palaces, off the square, and out on the canal.
  const boat = (u,v,yaw) => { S.at(X0+u,WATER+.12,Z0+v,yaw,() => { gondola(near); const [x,y,z] = S.world(0,.1,0); S.box.plain(x,y,z,1.5,1,10,{yaw,tag:'pier'}) }) }
  for (let i = 0; i < 38; i++) { const v = 24+i*15.6, s = i%2 ? 1 : -1; if (Math.abs(v-159) > 14 && Math.abs(v-478) > 10) boat(bend(v)+s*(i%5 === 2 ? 2+rnd()*4 : 13.4),v,-Math.atan2(bend(v-3)-bend(v+3),6)*1+(i%3 ? 0 : Math.PI)+(rnd()-.5)*.2) }
  for (let i = 0; i < 9; i++) { boat(258+i*7.4,486.4,(i%2)*.06); for (const s of [-3.7]) pole(near,X0+258+i*7.4+s,Z0+489,i%2 ? red : {color:0x2456a0,kind:'paint'}) }
  for (const [u,v] of [[60,112],[150,215.4],[90,322],[70,425],[380,100],[340,215],[410,215],[120,530]]) boat(u,v,Math.PI/2+(rnd()-.5)*.1)
  if (want) return S.kept.geometry()
  const centre = [X0+215,0,Z0+320], reach = bay ? 640 : 480
  return piece('Venice',S,trees,{plain,empty:new Batch(),centre,reach,photo:true,land:shores().map(r => [r]),extra:(ctx,{paint}) => {
    for (const [u,v] of lamps) ctx.light?.(X0+u,STREET+3.6,Z0+v,12,0xffa860,.95)
    for (const p of palaces) { const c = Math.cos(p.yaw), n = Math.sin(p.yaw); ctx.light?.(X0+p.u+n*10,STREET+3.4,Z0+p.v+c*10,13,0xffa552,1) }
    for (let u = 246; u < 366; u += 24) for (const v of [376,422]) ctx.light?.(X0+u,STREET+4,Z0+v,17,0xffae62,1.1)
    for (const z of [-14,0,14]) ctx.light?.(RIALTO[0]+z,STREET+9,RIALTO[1],16,0xffae62,1.1)
    for (const v of [430,452,474]) ctx.light?.(X0+374,STREET+4,Z0+v,17,0xffae62,1.1)
    return show(ctx,paint,{centre,reach:reach+NEAR,make:made})
  }})
}

// A bell tower: a brick shaft with its corner strips, a white belfry of
// open arches, and a spire. q: how many of the finer parts.
function campanile(S,x,z,w,h,q = 1) {
  const b = S.near, shaft = h*.62, bell = h*.13, attic = h*.09
  S.mass(x,0,z,w,shaft,w,brick)
  S.mass(x,0,z,w+1.2*q,1.6,w+1.2*q,istria)
  for (let k = 0; k < 4; k++) {
    b.push(x,0,z,k*Math.PI/2)
    const n = q < 1 ? 2 : 4
    for (let i = 0; i <= n; i++) b.box((i/n-.5)*(w-.8*q),shaft/2,w/2+.12,.9*q,shaft,.35,brick)
    for (let i = 1; i < 7; i++) plate(b,(i%2 ? -.12 : .12)*w,shaft*i/7,w/2+.06,.6*q,1.8*q,{color:0x241c18,kind:'wood'})
    b.box(0,shaft+.3,w/2+.1,w+1.4*q,.7*q,1,istria)
    arcade(b,-w/2,w/2,shaft+.6,w/2-.5,bell,n,{color:0xffc070,kind:'glass',glow:-1},{out:.8*q})
    b.pop()
  }
  S.mass(x,shaft,z,w-.6,bell+.6,w-.6,istria); S.mass(x,shaft+bell+.6,z,w+1.2*q,.8*q,w+1.2*q,istria); S.mass(x,shaft+bell+.6,z,w*.86,attic,w*.86,brick)
  const top = shaft+bell+attic+.6, tip = h-top
  S.both(b => { for (let k = 0; k < 4; k++) { b.push(x,0,z,k*Math.PI/2); b.tri([-w*.45,top,w*.45],[w*.45,top,w*.45],[0,top+tip,0],copper); b.pop() } })
  for (let i = 0; i < 4; i++) { const r = w*.45*(1-i/4); S.mass(x,top+tip*i/4,z,1.5*r,tip/4,1.5*r,null) }
  b.rod([x,top+tip-.3,z],[x,top+tip+1.6*q,z],.3*q,gold,6,.1); b.sphere(x,top+tip+2.2*q,z,.5*q,.9*q,.5*q,gold,6,5)
  S.bulb(x,top+tip+3,z,.6*q+.2,0xffe0a0,1)
}

// St Mark's: the basilica at the head of the square, arcades down its two
// sides, the bell tower at the corner, the Doge's palace and the two
// columns on the water.
function square(S,rnd,put) {
  const b = S.near, A = {u0:236,u1:366,v0:372,v1:426}
  // The pavement's white lines on grey.
  const x = u => X0+u, z = v => Z0+v, dark = real('slabs',{color:0x8c857b,kind:'stone'},0x6c6a68)
  S.both(b => { pad(b,x(A.u0),z(A.v0),x(A.u1),z(A.v1),STREET+.05,dark); pad(b,x(346),z(A.v1),x(374),z(479),STREET+.05,dark) })
  for (const v of [A.v0+3,A.v0+13,A.v0+27,A.v1-13,A.v1-3]) pad(b,x(A.u0),z(v-.35),x(A.u1),z(v+.35),STREET+.07,istria)
  for (let u = A.u0+6; u < A.u1; u += 12) pad(b,x(u-.3),z(A.v0+3),x(u+.3),z(A.v1-3),STREET+.075,istria)
  // The procuracies: three storeys of arches all the way along.
  const lit = {color:0xffc27a,kind:'glass',glow:-1.15}, wing = (name,u,v,yaw,w,d,h = 21) => apart(S,name,() => put(u,0,v,yaw,() => {
    const b = S.near
    const n = Math.round(w/3.7), t = h/3.15
    S.mass(0,0,0,w,h,d,istria); S.mass(0,h,0,w-1,1.1,d-1,tiles[0])
    for (let i = 0; i < 3; i++) arcade(b,-w/2,w/2,i*t,d/2,t-.4,n,i ? lit : {color:0x8a5a34,kind:'glass',glow:-1.2},{out:.8})
    for (let i = 0; i <= n; i += 2) { b.rod([(i/n-.5)*w,h,d/2+.4],[(i/n-.5)*w,h+1.7,d/2+.4],.26,istria,6,.1) }
    // Its back, and its ends.
    for (const [yaw,wide,out] of [[Math.PI,w,d/2],[Math.PI/2,d,w/2],[-Math.PI/2,d,w/2]]) { b.push(0,0,0,yaw); const m = Math.max(2,Math.round(wide/4)); for (let i = 0; i < 3; i++) for (let j = 0; j < m; j++) gothic(b,((j+.5)/m-.5)*wide,i*t+1.4,out,1.15,2.4,i*5+j*3,shutters[i%2]); for (const y of [t,2*t,h-.3]) b.box(0,y,out+.1,wide,.35,.3,trim); b.pop() }
    for (let i = 0; i < n; i += 3) S.bulb(((i+.5)/n-.5)*w,3.9,d/2+1,.24,0xffc68a,1)
  }))
  wing('wing0',(A.u0+A.u1)/2,A.v0-8,0,A.u1-A.u0-8,14); wing('wing1',(A.u0+347)/2,A.v1+8,Math.PI,337-A.u0,14); wing('wing2',A.u0-8,(A.v0+A.v1)/2,Math.PI/2,A.v1-A.v0-1,14,19)
  // The clock tower in the north wing.
  apart(S,'clock',() => put(A.u1+1,0,A.v0-8,0,() => {
    const b = S.near
    // Its arch goes right through: the way from the Rialto to the square.
    for (const s of [1,-1]) S.mass(s*3.5,0,0,2,7.4,14,istria)
    S.mass(0,7.4,0,9,22.6,14,istria)
    b.rod([0,14.5,7],[0,14.5,7.5],3.6,gold,28); b.rod([0,14.5,7.4],[0,14.5,7.6],3.1,{color:0x1a3f9a,kind:'ceramic',glow:-.7},28); b.rod([0,14.5,7.5],[0,14.5,7.7],1.1,gold,20)
    for (let i = 0; i < 12; i++) { const a = i*Math.PI/6; b.box(Math.sin(a)*2.6,14.5+Math.cos(a)*2.6,7.66,.24,.5,.1,gold,0) }
    plate(b,0,21.5,7.05,7,6,{color:0x1a3f9a,kind:'ceramic',glow:-.6}); b.sphere(0,24.2,7.4,1.4,1.1,.5,gold,8,6); b.rod([0,30,0],[0,32.6,0],1.1,copper,10,.5)
    S.bulb(0,14.5,8,.8,0xffe0a0,.7)
  }))
  // The bell tower, a third taller than its own.
  apart(S,'tower',() => put(350,0,A.v1+10,0,() => campanile(S,0,0,15.5,132)))
  // The basilica.
  apart(S,'basilica',() => put(396,0,(A.v0+A.v1)/2-3,-Math.PI/2,() => {
    const b = S.near
    const W = 56, D = 46, f = D/2, mosaic = {color:0xd9a441,kind:'ceramic',glow:-.9}, marble = [0xc9a58c,0x9aa79a,0xb98f86,0xd8cdb8].map(color => dyed('marble',color,{glow:-.25}))
    S.mass(0,0,-1,W,16,D-2,marble[3]); S.mass(0,16,-3,W-8,4,D-10,istria)
    for (let i = -2; i <= 2; i++) {
      const u = i*11, w = i ? 9.6 : 12.4, h = i ? 9.6 : 12.2, ring = (r,v,s,y = h-w/2) => { b.rod([u,y,v],[u,y,v+.5],r,s,24); b.box(u,y/2,v+.25,2*r,y,.5,s) }
      ring(w/2,f-1,istria); ring(w/2-.9,f-.6,mosaic); ring(w/2-2,f-.3,marble[Math.abs(i)]); plate(b,u,0,f+.25,w*.36,h*.5,door)
      for (const s of [1,-1]) for (const r of [w/2-.2,w/2-1.3]) for (const y of [0,1]) b.rod([u+s*r,.3+y*3.4,f+.35],[u+s*r,3.3+y*3.1,f+.35],.3,marble[(i+y+3)%4],8)
      // The upper lunettes under their curled gables.
      const y = 14.6, R = i ? 4.4 : 5.8
      b.rod([u,y+1.4,f-1.6],[u,y+1.4,f-1],R,istria,24); b.rod([u,y+1.4,f-1.1],[u,y+1.4,f-.8],R-.7,i ? mosaic : {color:0x33496a,kind:'glass',glow:-1},24)
      point(b,u,y+1.4+R*.8,f-.9,R*1.1,R*.95,istria); b.sphere(u,y+2.2+R*1.75,f-1,.4,.7,.4,gold,6,5)
      if (i < 2) { b.rod([u+5.5,y,f-1],[u+5.5,y+6.5,f-1],.9,istria,8,.6); b.rod([u+5.5,y+6.5,f-1],[u+5.5,y+10,f-1],.9,istria,8,.05) }
      S.bulb(u,h+1.5,f+1.4,.5,0xffc870,1)
    }
    b.box(0,13.4,f+.2,W,.5,1.8,istria); for (let i = 0; i <= 28; i++) b.rod([(i/28-.5)*W,13.6,f+.8],[(i/28-.5)*W,14.5,f+.8],.12,istria,5); b.box(0,14.6,f+.8,W,.18,.4,istria)
    for (const u of [-1.6,-.6,.6,1.6]) { b.sphere(u*1.4,15.8,f,.35,.6,1,gold,7,5); for (const v of [-.6,.6]) b.rod([u*1.4,14.8,f+v],[u*1.4,15.6,f+v],.12,gold,5) }
    for (const [u,v,r] of [[0,2,6.6],[0,-14,5.6],[-17,-7,5.4],[17,-7,5.4],[0,-7,0]]) if (r) {
      S.drum(u,16,v,6.4,r*.96,istria,{sides:20}); for (let i = 0; i < 12; i++) { b.push(u,0,v,i*Math.PI/6); gothic(b,0,18.6,r*.94,.9,1.6,i,null); b.pop() }
      dome(b,u,22.2,v,r*1.12,lead,18,7); dome(S.far,u,22.2,v,r*1.12,lead,8,3)
      const [X,Y,Z] = S.world(u,22.2+r*.5,v); S.box.list.push({x:X,y:Y,z:Z,w:1.7*r,h:r,d:1.7*r,yaw:0,r:.85*r,slope:0,tag:'building',grip:true,roof:true,camera:true})
      S.drum(u,22+r*1.1,v,2.4,.9,istria,{sides:8,far:false}); dome(b,u,24.3+r*1.1,v,1.4,lead,10,4); b.box(u,27.2+r*1.1,v,.14,3,.14,gold); b.box(u,27.8+r*1.1,v,1.3,.14,.14,gold); S.bulb(u,28.8+r*1.1,v,.4,0xffe0a0,.8)
    }
  }))
  // The Doge's palace: two storeys of open tracery under a great wall of
  // rose and white, its front on the water.
  apart(S,'doge',() => put(402,0,454,0,() => {
    const b = S.near
    const w = 50, d = 46, rose = dyed('marble',0xe5b9a4,{glow:-.42}), shade = {color:0x6a4630,kind:'glass',glow:-1}
    S.mass(0,0,0,w,27,d,rose)
    for (let k = 0; k < 4; k++) {
      if (k === 1) continue
      const W = k%2 ? d : w, f = k%2 ? w/2 : d/2
      b.push(0,0,0,k*Math.PI/2)
      arcade(b,-W/2,W/2,0,f,6.4,12,shade,{pointed:true,out:1.1}); arcade(b,-W/2,W/2,6.8,f,5.6,24,shade,{pointed:true,out:1})
      // The diamonds laid in the wall, and its broad windows.
      for (let i = 0; i < 18; i++) for (let j = 0; j < 4; j++) { const u = ((i+.5+(j%2)*.5)/18.5-.5)*W, y = 14.6+j*3.2; b.quad([u-.9,y,f+.05],[u,y-1.1,f+.05],[u+.9,y,f+.05],[u,y+1.1,f+.05],dyed('marble',0xc97a62)) }
      for (let i = 0; i < 6; i++) { const u = ((i+.5)/6-.5)*W; plate(b,u,15.2,f+.1,3.6,5.6,istria); point(b,u,20.8,f+.1,3.6,2.4,istria); plate(b,u,15.5,f+.15,2.7,5.2,pane(i+2)); point(b,u,20.7,f+.15,2.7,1.8,pane(i+2)); b.box(u,18,f+.2,.16,5.2,.1,istria) }
      b.box(0,17.6,f+.6,4.6,.4,1.6,istria); plate(b,0,17.8,f+.2,3.4,7.4,istria); point(b,0,25.2,f+.2,3.4,4.4,istria)
      for (let i = 0; i <= 22; i++) { b.box((i/22-.5)*W,27.7,f-.3,1,1.4,.4,istria); point(b,(i/22-.5)*W,28.4,f-.1,1,1.6,istria) }
      for (let i = 0; i < 12; i++) S.lamps.bulb(S.world(...[[((i+.5)/12-.5)*W,4,f+1.4],[f+1.4,4,-((i+.5)/12-.5)*W],[-((i+.5)/12-.5)*W,4,-f-1.4],[-f-1.4,4,((i+.5)/12-.5)*W]][k]),.38,0xffc07c,1)
      b.pop()
    }
    S.mass(0,27,0,w-6,1.6,d-6,tiles[1])
  }))
  for (const [u,s] of [[352,1],[368,0]]) apart(S,'pillar'+(1-s),() => put(u,0,473,0,() => {
    const b = S.near
    S.mass(0,0,0,4.4,1.6,4.4,istria); S.drum(0,1.6,0,15,1.05,dyed('marble',0xa8998e),{top:.92,sides:14}); S.mass(0,16.6,0,3,1.4,3,istria)
    if (s) { b.sphere(0,19.4,0,.7,.8,1.6,gold,9,6); b.sphere(0,20.5,1.5,.6,.7,.6,gold,8,5); for (const q of [-1,1]) { b.tri([q*.5,19.8,0],[q*.6,22.2,-1.8],[q*.5,19.6,-1.4],gold); b.tri([q*.5,19.6,-1.4],[q*.6,22.2,-1.8],[q*.5,19.8,0],gold); for (const v of [1,-1]) b.rod([q*.4,18,v],[q*.4,19,v],.2,gold,5) } }
    else { b.rod([0,18,0],[0,21.4,0],.55,istria,8,.4); b.sphere(0,21.9,0,.42,.5,.42,istria,7,5); b.rod([.8,18,0],[.8,23.4,0],.07,gold,4) }
    S.bulb(0,2.4,2.5,.5,0xffd090,1)
  }))
  // Three flagstaffs, café tables, and lamps.
  for (const v of [387,396,405]) put(368,0,v,0,() => { S.drum(0,0,0,2,1,{color:0x6a5a34,kind:'iron'},{top:.6,far:false}); b.rod([0,2,0],[0,22,0],.22,{color:0xa4322c,kind:'paint'},8,.1); b.sphere(0,22.3,0,.4,.4,.4,gold,6,5); for (const q of [[[0,17,0],[0,17,5.4],[0,21,5.4],[0,21,0]]]) { b.quad(...q,red); b.quad(...q.slice().reverse(),red); b.box(0,19,2.7,.06,2,2,gold) } })
  for (let i = 0; i < 40; i++) { const u = A.u0+10+(i%20)*4.4, v = i < 20 ? A.v0+4.5 : A.v1-4.5; put(u,0,v,rnd()*.4,() => { b.rod([0,0,0],[0,.72,0],.05,iron,5); b.rod([0,.72,0],[0,.77,0],.48,white,10); for (const s of [1,-1]) { b.box(s*.85,.44,0,.42,.06,.42,shutters[0]); b.box(s*1.04,.74,0,.05,.56,.42,shutters[0]) } }) }
  for (let u = 384; u < 432; u += 12) put(u,0,478.6,0,() => { b.rod([0,0,0],[0,4,0],.1,iron,6); for (const s of [1,0,-1]) { b.sphere(s*.7,s ? 4 : 4.7,0,.27,.32,.27,{color:0xffb8b0,kind:'light',glow:-1.6},7,5); S.bulb(s*.7,s ? 4 : 4.7,0,.34,0xffa8a0,1) } })
}

// The Salute: an eight-sided church under a great dome, at the canal's mouth.
function salute(S,put,{u,v,yaw} = {u:bend(545)+BROAD+42,v:545,yaw:-Math.PI/2}) {
  put(u,0,v,yaw,() => {
    const b = S.near, side = 2*21*Math.tan(Math.PI/8)
    S.mass(0,0,0,60,1.4,60,istria); b.box(0,.35,31,46,.7,4,istria)
    S.drum(0,1.4,0,17,22.6,istria,{sides:8})
    for (let k = 0; k < 8; k++) {
      b.push(0,1.4,0,k*Math.PI/4)
      plate(b,0,0,21.2,side*.86,17,istria); arcade(b,-3.6,3.6,0,21.2,11.6,1,k ? pane(k+2) : door,{out:1.2})
      for (const s of [1,-1]) for (const u of [4.9,6.9]) b.rod([s*u,0,21.8],[s*u,13,21.8],.55,istria,10)
      b.box(0,13.6,21.6,side*.92,1.1,1.8,istria); point(b,0,14.2,22.2,12,3.6,istria); b.sphere(0,18.4,21.8,.6,1.2,.6,istria,6,5)
      // The scrolls that hold the drum.
      b.pop(); b.push(0,0,0,k*Math.PI/4+Math.PI/8); for (const s of [1.3,-1.3]) { b.rod([s-.5,20.8,18.4],[s+.5,20.8,18.4],2.5,istria,16); b.beam([s,21,18],[s,25,14.6],1,1.6,istria) }
      b.pop()
    }
    S.drum(0,18.4,0,11,14.4,istria,{sides:16}); for (let i = 0; i < 16; i++) { b.push(0,0,0,i*Math.PI/8); plate(b,0,20.2,14.45,2.6,5.6,trim); b.rod([0,25.8,14.3],[0,25.8,14.5],1.3,trim,14); plate(b,0,20.6,14.56,1.7,5.2,pane(i+1)); b.pop() }
    b.rod([0,29.2,0],[0,30,0],15.4,istria,24)
    dome(b,0,29.8,0,15,lead,28,10); dome(S.far,0,29.8,0,15,lead,12,5)
    for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) { const a = i*Math.PI/8, p = t => [15.1*Math.cos(t)*Math.sin(a),29.8+15.7*Math.sin(t),15.1*Math.cos(t)*Math.cos(a)]; b.beam(p(j*.24),p((j+1)*.24),.35,.3,{color:0x77838c,kind:'zinc'}) }
    for (let i = 0; i < 4; i++) S.drum(0,29.8+i*3.6,0,3.6,[13.6,12.4,10,6.4][i],null)
    S.drum(0,44.8,0,7,2.6,istria,{sides:12}); for (let i = 0; i < 8; i++) { b.push(0,0,0,i*Math.PI/4); plate(b,0,45.8,2.64,1,4.2,pane(3)); b.pop() }
    dome(b,0,51.6,0,2.9,lead,14,5); b.rod([0,54.4,0],[0,58,0],.3,gold,6,.1); b.sphere(0,58.6,0,.5,.9,.5,gold,6,5); S.bulb(0,59.8,0,.7,0xffe6b0,1)
    // The choir behind, its lesser dome, and two bell turrets.
    S.mass(0,1.4,-26,24,15,14,istria); S.drum(0,16.4,-26,5,7,istria,{sides:14}); dome(b,0,21.2,-26,7.4,lead,18,6); dome(S.far,0,21.2,-26,7.4,lead,8,3)
    for (const s of [1,-1]) { S.mass(s*13,0,-31,4.4,34,4.4,istria); for (let k = 0; k < 4; k++) { b.push(s*13,0,-31,k*Math.PI/2); arcade(b,-2.2,2.2,26,2.2,6,2,pane(3),{out:.3}); b.pop() } dome(b,s*13,34,-31,2.4,lead,12,5); dome(S.far,s*13,34,-31,2.4,lead,6,2) }
    for (let k = 0; k < 8; k++) { const a = k*Math.PI/4; S.bulb(Math.sin(a)*24,3,Math.cos(a)*24,.7,0xffd8a0,1) }
  })
}
