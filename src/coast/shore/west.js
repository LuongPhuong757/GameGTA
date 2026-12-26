// The west beach: the sand between the heliport and the harbour, its
// promenade and its road, and what the bathers left on it.
import {Batch,rng} from '../../world/batch.js'
import {STREET,WATER,piece} from '../../island/sights/kit.js'
import {site} from './site.js'
import {NEAR} from '../../island/water/near.js'
import {WEST,QUAY,SHELVES,world,brink,waterline,level,reach} from './layout.js'
import {slabs,sand} from './sand.js'
import {rocky,bodies} from './rocks.js'
import {palms,trunks} from './palms.js'
import {rowboat,kayak} from './craft.js'
import {board,post,pale,iron,steel,rope,paint,cloth,slab,coping,umbrella,lounger,sideTable,guard,net,hut,bar,lamp,bench,driftwood,tuft,pave,signs,barrel} from './props.js'

const SAND = {color:0xd9c69d,kind:'sand'}, tarmac = {color:0x56555a,kind:'asphalt'}, line = {color:0xd9d6cc,kind:'paint'}
// The level sand and the slope as the far view has them.
export function farSand(S,b,color = SAND) {
  const f = S.far, n = 12, d = reach(b)
  for (let k = 0; k < n; k++) {
    const u0 = b.L*(k/n-.5), u1 = b.L*((k+1)/n-.5), a = brink(b,u0), c = brink(b,u1)
    f.quad([u1,-.06,b.back],[u0,-.06,b.back],[u0,-.06,a],[u1,-.06,c],color); f.quad([u1,-.06,c],[u0,-.06,a],[u0,-.06-d*b.fall,a+d],[u1,-.06-d*b.fall,c+d],color)
  }
}
// The height of the sand under a point of the beach's frame, off the street.
export const lie = (b,u,v) => level(b,u,v)-STREET
// Rocks down a beach's end, from its back to past its waterline.
export function headland(b,u,seed,{from = -4,to = waterline(b,u)+13,step = 1.5,wide = 5,size = 1.25} = {}) {
  const rnd = rng(seed), out = [], side = Math.sign(u)
  for (let v = from; v < to; v += step*(.7+.6*rnd())) for (let k = 0; k < wide/1.5; k++) {
    const r = size*(.55+.8*rnd()**1.6), x = u+side*(k*1.5-.6+rnd()), z = v+(rnd()-.5)*1.4, [X,Z] = world(b,x,z), g = Math.max(level(b,u,z),WATER-1.3)
    out.push([X,g+r*.18+(k ? .1 : 0),Z,r,Math.floor(rnd()*1e6)])
  }
  return out
}

const PAIRS = [[0xd8503f,0xf3ede0],[0x2f78a6,0xf3ede0],[0xe5b13c,0xf3ede0],[0x3d8a72,0xf1e6cf]]
export function west({plain = false} = {}) {
  const b = WEST, S = site(plain), N = S.near, rnd = rng(1937), half = b.L/2
  const lamps = [], trees = []
  S.at(b.x,STREET,b.z,b.yaw,S => {
    farSand(S,b)
    // The road along it, from the harbour's gate to the heliport: v -31 to
    // -22, with a kerb of stone, then the boardwalk, v -21 to -14.
    pave(S,-half-9,-32.4,half,-30.6,.035,slab); pave(S,-half-9,-30.6,half,-22.2,.03,tarmac)
    for (let u = -half; u < half-4; u += 7) N.box(u+2,.036,-26.4,2.6,.012,.13,line)
    for (const v of [-30.35,-22.45]) N.box(-4.5,.036,v,b.L+9,.012,.12,line)
    for (let u = -half-8; u < half; u += 3) for (const v of [-30.62,-22.1]) N.box(u+1.45,.045,v,2.94,.09,.2,coping)
    // The boardwalk: broad planks across, a bearer showing at each edge.
    for (let u = -half; u < half-.1; u += .9) N.box(u+.45,.05+.008*rnd(),-17.7,.87,.07,7.7,board)
    S.far.quad([-half,.05,-21.6],[-half,.05,-13.9],[half,.05,-13.9],[half,.05,-21.6],{color:0x9b8160,kind:'wood'})
    for (const v of [-21.62,-13.82]) for (let u = -half; u < half; u += 6) N.box(u+3,.05,v,5.98,.13,.12,post)
    // Posts and a rope along the sand, open every so often to walk down.
    for (let u = -half+2; u < half-2; u += 2.6) {
      const k = Math.round((u+half)/2.6)%9
      if (k > 6) continue
      N.rod([u,0,-13.3],[u,.82,-13.3],.075,post,7); N.sphere(u,.82,-13.3,.078,.05,.078,post,7,3)
      if (k < 6) for (let i = 0; i < 4; i++) { const y = t => .68-.22*4*t*(1-t); N.rod([u+i*.65,y(i/4),-13.3],[u+(i+1)*.65,y((i+1)/4),-13.3],.022,rope,4,.022,false) }
    }
    for (let u = -half+10,i = 0; u < half; u += 24,i++) { S.at(u,0,-21,0,S => lamp(S,{two:true})); lamps.push(world(b,u,-21)); if (i%2) S.at(u+9,0,-20.6,0,bench); else S.at(u+13,0,-14.8,0,bench) }
    // Huts by the boardwalk, at the heliport's end; the bar at the other.
    ;[0xc9503f,0xe9dfc8,0x3f7fa3,0xe0b04a,0x4c8f7b,0xe9dfc8,0xc9503f,0x3f7fa3].forEach((c,i) => S.at(half-14-i*3.3,.02,-10.4,0,S => hut(S,c,{open:i === 4})))
    S.at(-half+30,.02,-8.6,0,bar)
    for (const [u,v] of [[-half+24.6,-7],[-half+35.8,-8]]) S.at(u,0,v,0,S => barrel(S,0x2f6f83))
    // Umbrellas in loose rows, a pair of loungers under each.
    let n = 0
    for (let row = 0; row < 3; row++) for (let u = -half+18; u < half-16; u += 7.4) {
      const x = u+row*2.6+(rnd()-.5)*1.6, v = 1.5+row*6.6+(rnd()-.5)*1.2+(row === 2 ? -1.5 : 0)
      if (rnd() < .24+row*.12 || Math.abs(x-62) < 11 || Math.abs(x+42) < 6 && row === 2 || Math.abs(x-104) < 5) continue
      const two = PAIRS[(n++*3+row)%4], y = lie(b,x,v)
      S.at(x,y,v,(rnd()-.5)*.3,S => {
        umbrella(S,two,rnd()*3)
        for (const s of [1,-1]) if (rnd() < .9) S.at(s*1.05,0,.1,(rnd()-.5)*.22,S => lounger(S,0xefe9da,rnd() < .5 ? [0x3a86a8,0xe2684f,0xe9bd4c,0xffffff][Math.floor(rnd()*4)] : null))
        if (rnd() < .5) S.at(.35,0,-.3,0,sideTable)
      })
      S.far.rod([x,y+2.2,v],[x,y+2.9,v],1.4,cloth(two[0]),6,.1)
    }
    for (const u of [-42,98]) S.at(u,lie(b,u,13.5),13.5,0,guard)
    S.at(62,0,2.5,Math.PI/2,net)
    // Kayaks on a rack and drawn up; rowing boats by the water.
    S.at(-half+48,0,-7.5,0,S => {
      for (const s of [1,-1]) { for (const z of [.5,-.5]) S.near.box(s*1.1,.75,z,.09,1.5,.09,post); for (const y of [.35,.85,1.35]) S.near.box(s*1.1,y,0,.07,.07,1.3,post) }
      ;[0xe2632e,0x2f86a8,0xe8c13f].forEach((c,i) => S.at(0,.4+i*.5,0,Math.PI/2,S => kayak(S.near,c)))
      S.mass(0,0,0,3.4,1.7,.9,null,{far:false})
    })
    ;[[-half+55,16,.5,0xe2632e],[-half+57.4,15.6,.32,0x3d8a72]].forEach(([u,v,a,c]) => S.at(u,lie(b,u,v)+.02,v,a,S => kayak(S.near,c)))
    ;[[half-26,19,.35,0x3f7f86],[half-22.5,18.2,-.12,0xb5493a],[half-32,12.5,1.2,0x35506e]].forEach(([u,v,a,c]) => S.at(u,lie(b,u,v)-.04,v,a,S => rowboat(S,c)))
    ;[[20,24.5,.4],[-88,22,1.9],[118,21,.9],[78,26,2.7]].forEach(([u,v,a],i) => S.at(u,lie(b,u,v),v,a,S => driftwood(S,31+i,2.6+i*.5)))
    // Grass where the boards meet the sand, in drifts.
    for (let i = 0; i < 190; i++) { const u = -half+b.L*rnd(), drift = Math.sin(u*.11)+Math.sin(u*.047+2); if (drift > .3) tuft(N,u,.05,-12.7+2.6*rnd()**2,rnd,.8+.5*rnd()) }
    // What the tide brought: shells and stones along its line.
    for (let i = 0; i < 420; i++) { const u = -half+b.L*rnd(), v = waterline(b,u)-5.5+1.7*(rnd()+rnd()-1)+Math.sin(u*.21)*.6, r = .02+.05*rnd()**2, y = lie(b,u,v)+.03; N.sphere(u,y,v,r*1.4,r*.6,r,{color:[0xe9dfcf,0x8d8578,0xc9b49b,0x5d5a55][i%4],kind:'ceramic'},5,3) }
    // Swimmers' floats on their line, and the board with the name.
    for (let i = 0; i < 15; i++) { const u = 105-i*11, v = 58+2*Math.sin(i*.7); N.sphere(u,WATER-STREET+.10,v,.27,.27,.27,paint(i%3 ? 0xe8622c : 0xf1ede2),10,7); if (i < 14) S.lamps.line(S.world(u,WATER-STREET+.07,v),S.world(u-11,WATER-STREET+.07,58+2*Math.sin((i+1)*.7)),.03,0xd8c49a) }
    for (const s of [1,-1]) { N.box(-half+12+s*2.9,1.7,-12.6,.16,3.4,.16,post); S.drum(-half+12+s*2.9,0,-12.6,3.3,.1,null,{far:false}) }
    N.box(-half+12,2.75,-12.6,5.7,.95,.08,post)
    for (let i = 0; i < 9; i++) { const u = -half+22+i*28+(rnd()-.5)*6, [x,z] = world(b,u,-11.2-(i%2)*.8); if (Math.abs(u-(half-26)) > 14) trees.push({x,y:STREET,z,yaw:rnd()*6.28,size:.85+.35*rnd()}) }
  })
  const rocks = [...headland(b,half,5,{size:1.5,wide:6}),...headland(b,-half,9,{from:8,wide:3,size:1.2})]
  const [sx,sz] = world(b,-half+12,-12.66), [tx,tz] = world(b,-half+12,-12.54)
  return piece(b.name,S,[],{plain,empty:new Batch(),centre:[b.x,0,b.z-10],reach:260,land:SHELVES.west.map(r => [r]),photo:true,
    extra:ctx => {
      for (const [x,z] of lamps) ctx.light?.(x,STREET+4.9,z,13,0xffb870,.85)
      return [...sand(ctx,b,260+NEAR),rocky(ctx,b.name,rocks),...palms(ctx,b.name,trees),...signs(ctx,b.name,[
        {text:'BÃI BIỂN PHÍA TÂY',at:[sx,STREET+2.75,sz],yaw:b.yaw+Math.PI,w:5.6,h:.86},{text:'BÃI BIỂN PHÍA TÂY',at:[tx,STREET+2.75,tz],yaw:b.yaw,w:5.6,h:.86}])]
    },
    bodies:[...slabs(b),...bodies(rocks),...trunks(trees)]})
}
