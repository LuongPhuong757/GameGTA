// The way over the harbour to Liberty Island, from the Battery: hot-air
// balloons moored to buoys, high enough to swing from and close enough that
// a web always reaches the next, with tall ships dressed for a parade beside. Clear of every sailing lane
// (boats.js) but for the harbour's open middle; the tests check both.
import {Batch,Solids,Strokes,STREET,WATER,warm} from './kit.js'
import {rng} from '../../world/batch.js'
import {LINES} from '../abroad/layout.js'
import {FAR_PLACES} from '../clearings.js'


const FROM = [-5805,105], TO = [-7985,-1255], GAP = 72, ASIDE = 14, BESIDE = 38

// [x, z, kind, number], from the Battery out.
export function moorings() { return line(FROM,TO,true) }
// The lines past the bay, balloons alone.
export const further = () => (FAR_PLACES ? LINES : []).map(([from,to]) => line(from,to,false))
function line(FROM,TO,ships) {
  const dx = TO[0]-FROM[0], dz = TO[1]-FROM[1], l = Math.hypot(dx,dz), n = Math.round(l/GAP), out = []
  for (let k = 0; k <= n; k++) {
    const t = k/n, side = k%2 ? 1 : -1, at = s => [FROM[0]+dx*t-dz/l*s,FROM[1]+dz*t+dx/l*s]
    out.push([...at(side*ASIDE),'balloon',k])
    if (ships && k%4 === 2) out.push([...at(-side*BESIDE),'ship',k])
  }
  return out
}
// How high a balloon's foot is: a swing from its flank clears the water.
export const lift = k => STREET+50+(k*7%5)*2.4
const COURSE = Math.atan2(-(TO[1]-FROM[1]),TO[0]-FROM[0])

const wicker = {color:0x8a6236,kind:'wood'}, rope = {color:0x5b5348,kind:'wood'}, steel = {color:0x9aa0a6,kind:'iron'}
const COATS = [[0xd23b2e,0xf2e6cf],[0x1f5fa8,0xf0c23a],[0xe07a22,0xf4e7c8],[0x2d8f6a,0xf2efe0],[0x7a3fa0,0xf1c34a],[0xd83a5e,0xf7d9b0],[0x2aa0b8,0xf6f0dc],[0xe8b32c,0xb8322a]]

// A balloon with its crown at 1 of its height: how wide it is up its side.
const girth = t => t < .34 ? .16+.84*Math.sin(t/.34*Math.PI/2*.98)**.92*.86 : Math.sqrt(Math.max(0,1-((t-.56)/.44)**2))
export const BALLOON = {r:10,tall:23,foot:9}
function balloon(b,x,y,z,k,rough,buoy = true) {
  const {r,tall} = BALLOON, sides = rough ? 8 : 24, rows = rough ? 5 : 13, [one,two] = COATS[k%COATS.length], third = COATS[(k*3+2)%COATS.length][0]
  const g = t => t < .56 ? Math.max(.17,Math.sin(Math.min(1,.10+t/.56*.90)*Math.PI/2)**1.25) : girth(t)
  const at = (i,j) => { const t = i/rows, a = 2*Math.PI*j/sides; return [x+Math.sin(a)*r*g(t),y+tall*t,z+Math.cos(a)*r*g(t)] }
  for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) {
    const band = k%3 === 0 ? (i+j>>1)%2 : k%3 === 1 ? (j>>1)%2 : i > 5 && i < 9 ? 1 : 0
    const color = i === rows-1 ? third : band ? two : one
    b.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),{color,kind:'ceramic',glow:-1.1*(1-i/rows*.75)})
  }
  if (rough) { b.box(x,y-5.2,z,2.2,1.8,2.2,wicker); return }
  for (let j = 0; j < 8; j++) { const a = Math.PI*j/4; b.rod([x+Math.sin(a)*1.7,y,z+Math.cos(a)*1.7],[x+Math.sin(a)*1.1,y-4.4,z+Math.cos(a)*1.1],.035,rope,4) }
  b.box(x,y-5.3,z,2.3,1.5,2.3,wicker)
  for (const s of [1,-1]) { b.box(x+s*1.15,y-4.5,z,.2,.18,2.5,rope); b.box(x,y-4.5,z+s*1.15,2.5,.18,.2,rope) }
  b.rod([x,y-3.6,z],[x,y-2.9,z],.4,steel,8,.28)
  b.rod([x,y-2.9,z],[x,y-1.1,z],.24,{color:0xffb24a,kind:'light',glow:-1.9},7,.03)
  // The mooring line and its buoy.
  b.rod([x,WATER+1.5,z],[x,y-6,z],.08,rope,5)
  if (!buoy) return
  b.rod([x,WATER-1,z],[x,WATER+.7,z],2,{color:0xc8462a,kind:'paint'},14)
  b.rod([x,WATER+.7,z],[x,WATER+1.7,z],.5,{color:0xe9e2d2,kind:'paint'},10,.3)
}

// A square-rigged ship of 62 m, bow down local +x: three masts to 47 m
// with four sails to each, jibs, a spanker, and signal flags over all.
const hullPaint = {color:0x20242c,kind:'paint'}, band = {color:0xe9e0cc,kind:'paint'}, boot = {color:0x7c2f24,kind:'paint'}, deck = {color:0x9a7a54,kind:'wood'}
const spar = {color:0xb0874e,kind:'wood'}, canvas = [{color:0xf0e6d0,kind:'cloth',glow:-.4},{color:0xe2d6bd,kind:'cloth',glow:-.36}], house = {color:0xd9cbb0,kind:'paint'}
export const MASTS = [[17,45],[0,48],[-17,42]]
function ship(b,rough) {
  const L = 62, n = rough ? 4 : 14, rib = []
  for (let k = 0; k <= n; k++) {
    const t = k/n, w = 5.6*Math.min(1,.62+1.6*t)*(t < .55 ? 1 : 1-((t-.55)/.45)**2.2*.96)
    rib.push([-L/2+L*t,w,4.2+2.2*(2*t-.9)**2])
  }
  for (let k = 0; k < n; k++) for (const s of [1,-1]) {
    const p = rib[k], q = rib[k+1]
    for (const [y0,y1,f0,f1,style] of [[-1.2,.5,.55,.84,boot],[.5,.62,.84,.98,hullPaint],[.62,.80,.98,1,band],[.80,1,1,1.02,hullPaint]]) {
      const Y = (r,y) => y < 0 ? y : y === .5 ? .5 : r[2]*y
      const A = [p[0],Y(p,y0),s*p[1]*f0],B = [q[0],Y(q,y0),s*q[1]*f0],C = [q[0],Y(q,y1),s*q[1]*f1],D = [p[0],Y(p,y1),s*p[1]*f1]
      s > 0 ? b.quad(A,B,C,D,style) : b.quad(D,C,B,A,style)
    }
    if (s > 0) b.quad([p[0],p[2]-1,p[1]],[q[0],q[2]-1,q[1]],[q[0],q[2]-1,-q[1]],[p[0],p[2]-1,-p[1]],deck)
  }
  const st = rib[0]
  b.quad([st[0],-1.2,-st[1]*.55],[st[0],-1.2,st[1]*.55],[st[0],st[2],st[1]],[st[0],st[2],-st[1]],hullPaint)
  b.rod([L/2-5,5.4,0],[L/2+13,10.5,0],.42,spar,rough ? 3 : 7,.2)
  for (const [x,h] of MASTS) {
    b.rod([x,3,0],[x,h,0],.52,spar,rough ? 3 : 8,.16)
    // Yards braced round a little; each sail full of wind between two.
    const at = [.20,.42,.62,.79,.93], turn = .34
    for (let k = 0; k < 5; k++) {
      const y = h*at[k], half = 11.2*(1-.62*at[k]), c = Math.cos(turn), s = Math.sin(turn)
      const P = (u,Y,out) => [x+.7+u*s+out*c,Y,u*c-out*s]
      if (!rough) b.rod(P(-half-.5,y,0),P(half+.5,y,0),.17,spar,5)
      if (k === 4) continue
      const Y = h*at[k+1], top = 11.2*(1-.62*at[k+1]), U = rough ? 1 : 6, V = rough ? 1 : 4
      const S = (i,j) => { const u = 2*i/U-1, v = j/V, w = (half+(top-half)*v)*.96; return P(u*w,y+.25+(Y-y-.5)*v+.9*(1-v)*(1-u*u)*.8,(rough ? .6 : 2.3*(1-u*u*.75)*Math.sin(Math.PI*(.12+.88*v)))) }
      for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) b.quad(S(i,j),S(i+1,j),S(i+1,j+1),S(i,j+1),canvas[(i+k)%2])
    }
  }
  const jib = (a,c,d,style) => b.tri(a,c,d,style)
  jib([17.6,36,0],[L/2+11,10.4,0],[20,11,1.4],canvas[0]); jib([17.6,27,0],[L/2+5,9,0],[19.5,8.5,1.2],canvas[1])
  b.quad([-17.6,8,0],[-29,9,1.6],[-26.5,27,2],[-17.6,24,0],canvas[0])
  if (rough) return
  // Shrouds, a deckhouse, the wheel, boats, and the flags.
  for (const [x,h] of MASTS) for (const s of [1,-1]) for (let k = 0; k < 4; k++) b.rod([x-1.4*k-.6,4.2,s*5.2],[x,h*.62,0],.05,rope,3)
  b.box(8,4.9,0,8,2.2,5,house); b.box(8,6.1,0,8.6,.2,5.6,deck); b.box(-9,4.7,0,5,1.8,4,house)
  for (const s of [1,-1]) { b.sphere(-1,5.4,s*3.6,3.2,.7,.9,band,8,4); for (let k = 0; k < 9; k++) b.box(-26+k*5.6,3,s*5.62,.7,.7,.06,{color:0xffc478,kind:'glass',glow:-1.2}) }
  const line = [[L/2+13,10.5],[17,45],[0,48],[-17,42],[-31,8]], flags = [0xd2352c,0xf2c531,0x2458a6,0xf3efe6,0x1f7a4d]
  for (let k = 0; k+1 < line.length; k++) {
    const [a,c] = [line[k],line[k+1]], m = Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])/2)
    b.rod([a[0],a[1],0],[c[0],c[1],0],.04,rope,3)
    for (let i = 1; i < m; i++) { const t = i/m, x = a[0]+(c[0]-a[0])*t, y = a[1]+(c[1]-a[1])*t; b.box(x,y-.65,.15*(i%2 ? 1 : -1),1.05,1.1,.05,{color:flags[(i+k)%5],kind:'ceramic'}) }
  }
}

const DRUMS = [[0,.22,.5],[.22,.42,.86],[.42,.74,.99],[.74,.9,.83],[.9,1,.5]]
// Balloons moored over land and water alike: [x, y of the foot, z, number].
export function balloons(name,places) {
  const near = new Batch(), far = new Batch(), strokes = new Strokes(), solids = [], {r,tall} = BALLOON
  const mean = i => places.reduce((s,p) => s+p[i],0)/places.length
  for (const [x,y,z,k] of places) {
    balloon(near,x,y,z,k,false,false)
    balloon(far,x,y,z,k,true)
    for (const [a,b,w] of DRUMS) solids.push({x,y:y+tall*(a+b)/2,z,w:2*r*w,h:tall*(b-a),d:2*r*w,yaw:0,r:r*w,slope:0,tag:'building',grip:true,roof:true,camera:true})
    solids.push({x,y:y-5.3,z,w:2.4,h:1.6,d:2.4,yaw:0,r:0,slope:0,tag:'building',grip:true,roof:true,camera:true})
    strokes.bulb([x,y-2,z],.9,0xffb04a,.9)
  }
  return {name,near,far,solids,strokes:strokes.list,centre:[mean(0),0,mean(2)],reach:900,mirrored:false}
}

export function passage() {
  const all = moorings(), out = [], THIRD = Math.ceil(all.length/4), parts = further().flatMap(l => l.length > 14 ? [l.slice(0,l.length>>1),l.slice(l.length>>1)] : [l])
  for (let from = all.length-1; from >= 0; from--) if (from%THIRD === 0) parts.unshift(all.slice(from,from+THIRD))
  for (const part of parts) {
    const near = new Batch(), far = new Batch(), solids = new Solids(), strokes = new Strokes(), mid = part[part.length>>1]
    const drum = (x,z,y0,y1,r,o = {}) => solids.list.push({x,y:(y0+y1)/2,z,w:2*r,h:y1-y0,d:2*r,yaw:0,r,slope:0,tag:'building',grip:true,roof:true,camera:true,...o})
    for (const [x,z,kind,k] of part) {
      if (kind === 'balloon') {
        const y = lift(k)
        balloon(near,x,y,z,k,false)
        balloon(far,x,y,z,k,true)
        const {r,tall} = BALLOON
        for (const [a,b,w] of DRUMS) drum(x,z,y+tall*a,y+tall*b,r*w)
        solids.plain(x,y-5.3,z,2.4,1.6,2.4,{camera:true})
        drum(x,z,WATER-1,WATER+.8,2,{tag:'pier'})
        strokes.bulb([x,y-2,z],.9,0xffb04a,.9)
        strokes.bulb([x,WATER+2,z],.35,0xff5a3a,1,(k*.37)%1+.1)
      } else {
        const yaw = COURSE+.12*(k%3-1), c = Math.cos(yaw), s = Math.sin(yaw), at = (u,y,v) => [x+u*c+v*s,WATER+y,z-u*s+v*c]
        for (const [b,rough] of [[near,false],[far,true]]) { b.push(x,WATER,z,yaw); ship(b,rough); b.pop() }
        solids.plain(x,WATER+1,z,52,5,10.4,{yaw,tag:'pier'})
        const [hx,,hz] = at(8,0,0)
        solids.plain(hx,WATER+5,hz,8.4,2.4,5.2,{yaw})
        for (const [u,h] of MASTS) {
          const [mx,,mz] = at(u,0,0)
          drum(mx,mz,WATER+3,WATER+h,.5)
          // The sails take a web across their middle.
          solids.plain(...at(u+1.4,h*.42,0),1.2,h*.42,13,{yaw:yaw+.34,camera:true})
          solids.plain(...at(u+1,h*.78,0),1,h*.26,8,{yaw:yaw+.34,camera:true})
          strokes.bulb(at(u,h+.4,0),.35,0xfff0d0,1)
          for (const v of [-4,4]) strokes.bulb(at(u+4,6.2,v),.4,warm,.9)
        }
      }
    }
    out.push({name:'Harbour passage '+out.length,near,far,solids:solids.list,strokes:strokes.list,centre:[mid[0],0,mid[1]],reach:900,mirrored:false})
  }
  return out
}
