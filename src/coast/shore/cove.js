// The pebble cove, down the river by West St: grey stones, great rocks at
// both horns, fishing boats drawn up and nets hung out to dry.
import {Batch,rng} from '../../world/batch.js'
import {STREET,WATER,piece} from '../../island/sights/kit.js'
import {site} from './site.js'
import {copse} from '../../island/halong/scenery.js'
import {NEAR} from '../../island/water/near.js'
import {COVE,SHELVES,world,brink,waterline} from './layout.js'
import {slabs,sand} from './sand.js'
import {rocky,bodies} from './rocks.js'
import {rowboat} from './craft.js'
import {farSand,headland,lie} from './west.js'
import {post,grey,ashlar,coping,slab,iron,lit,cloth,WARM,hut,lamp,driftwood,tuft,pots,coil,barrel,pave,signs} from './props.js'

export function cove({plain = false} = {}) {
  const b = COVE, S = site(plain), N = S.near, rnd = rng(511), half = b.L/2, lamps = [], pines = []
  S.at(b.x,STREET,b.z,b.yaw,S => {
    farSand(S,b,{color:0x9a978f,kind:'stone'})
    // A lay-by of flags to stop a car on, and a low wall with gaps in it.
    pave(S,-half,b.back-7,half,b.back,.03,slab)
    for (let u = -half+4; u < half-4; u += 12) { const w = 8.4; S.mass(u+4,0,b.back+.3,w,.55,.7,ashlar); N.box(u+4,.6,b.back+.3,w+.16,.12,.86,coping) }
    for (const u of [-38,-14,10,34]) { S.at(u,0,b.back-1.2,0,lamp); lamps.push(world(b,u,b.back-1.2)) }
    // Stones, ever smaller toward the water, over the drawn shingle.
    for (let i = 0; i < 1500; i++) { const u = (rnd()-.5)*b.L*.97, v = b.back+2+(waterline(b,u)-b.back)*rnd()**.8, r = (.035+.16*rnd()**4)*(1.15-.3*(v-b.back)/30), t = .42+.36*rnd(); N.sphere(u,lie(b,u,v)+r*.25,v,r*(1+.7*rnd()),r*.62,r,{color:[t,t*.985,t*(.93+.05*rnd())],kind:'stone'},6,4) }
    ;[[-24,-2,.15,0x35506e],[-19.8,-3.2,-.1,0xb5493a],[-14.6,-1.6,.28,0x3f7f86],[22,1,-.5,0xd9b24a]].forEach(([u,v,a,c],i) => S.at(u,lie(b,u,v)+.03,v,a,S => { rowboat(S,c,4.6+i*.2); for (const z of [1,-1]) S.near.rod([-1,-.02,z],[1,-.02,z],.09,post,7) }))
    // Nets over a rail of poles.
    S.at(2,0,-10,.1,S => {
      const n = S.near, net = cloth(0x3a6f68)
      for (let k = 0; k <= 4; k++) { const x = -6+k*3; for (const s of [1,-1]) n.beam([x,0,s*.75],[x,2.05,-s*.06],.08,.08,post); if (k < 4) n.rod([x-.1,1.98,0],[x+3.1,1.98,0],.045,post,6); S.drum(x,0,0,2,.12,null,{far:false}) }
      for (const s of [1,-1]) for (let i = 0; i < 60; i++) { const x = -5.8+i*.196, sag = .10*Math.sin(x*2.1)+.06*Math.sin(x*5.3), low = .35+.25*Math.sin(x*1.7+s); S.lamps.line(S.world(x,2.02,s*.03),S.world(x+.1*Math.sin(x*3),low,s*(.42+sag)),.012,0x3a6f68); if (i%4 === 0) n.sphere(x,low,s*(.44+sag),.055,.055,.055,cloth(0xd97a35),7,5) }
      for (const s of [1,-1]) for (let j = 1; j < 9; j++) for (let i = 0; i < 20; i++) { const f = i => { const x = -5.8+i*.58, low = .35+.25*Math.sin(x*1.7+s), t = j/9; return S.world(x,2.02+(low-2.02)*t,s*(.03+(.39+.10*Math.sin(x*2.1))*t)) }; S.lamps.line(f(i),f(i+1),.011,0x3a6f68) }
    })
    // A ring of stones with a fire laid in it, logs to sit on.
    S.at(-42,0,-7,0,S => {
      for (let k = 0; k < 11; k++) { const a = k*.571; S.near.sphere(.85*Math.sin(a),.12,.85*Math.cos(a),.24,.18,.2,{color:0x6f6c66,kind:'stone'},7,5) }
      for (let k = 0; k < 6; k++) { const a = k*1.05; S.near.rod([.45*Math.sin(a),.05,.45*Math.cos(a)],[-.08*Math.sin(a),.62,-.08*Math.cos(a)],.05,{color:0x2b2623,kind:'wood'},6) }
      S.near.sphere(0,.12,0,.32,.10,.32,{color:0xff7a2c,kind:'light',glow:-1.4},8,4); S.bulb(0,.3,0,.55,0xff8a3c,.9)
      for (const [x,z,a] of [[2.3,0,1.57],[-2.1,.7,1.3],[.2,-2.4,.1]]) S.at(x,0,z,a,S => { S.near.rod([-1.1,.24,0],[1.1,.24,0],.24,post,10); S.mass(0,0,0,2.1,.46,.42,null,{far:false,tag:'prop'}) })
    })
    S.at(45,.02,-13,-.1,S => hut(S,0x5d6b62)); S.at(41.4,.02,-13.4,.05,S => hut(S,0x7a6a55,{open:true}))
    S.at(37.6,0,-11.4,.2,S => pots(S,5)); S.at(36,0,-13.8,0,S => coil(S)); S.at(38.8,0,-14,0,S => barrel(S,0x2f6f83))
    ;[[-4,3.6,.3],[30,3,2.2],[-33,1.6,1.3]].forEach(([u,v,a],i) => S.at(u,lie(b,u,v),v,a,S => driftwood(S,71+i,3+i*.6)))
    for (let i = 0; i < 90; i++) { const u = (rnd()-.5)*b.L; tuft(N,u,.02,b.back+1+2.4*rnd()**2,rnd,.9+.5*rnd()) }
    for (const s of [1,-1]) N.box(s*2,1.35,b.back+.5,.14,2.7,.14,post)
    N.box(0,2.3,b.back+.5,4.1,.72,.08,post)
    for (let i = 0; i < 12; i++) { const s = i%2 ? 1 : -1, [x,z] = world(b,s*(half-4-rnd()*13),b.back+1.5+6*rnd()); pines.push([x,STREET,z,rnd()*6.28,1,8+4*rnd(),1,Math.floor(rnd()*16),2,.9]) }
  })
  const rocks = [...headland(b,half,21,{from:-12,size:2.1,wide:8,step:1.9,to:waterline(b,half)+18}),...headland(b,-half,33,{from:-12,size:2.1,wide:8,step:1.9,to:waterline(b,-half)+18})]
  // A few out in the water off each horn, and some lone ones on the stones.
  for (let i = 0; i < 16; i++) { const s = i%2 ? 1 : -1, [x,z] = world(b,s*(half-6-rnd()*10),waterline(b,0)+2+rnd()*15); rocks.push([x,WATER-.2,z,1+1.6*rnd(),Math.floor(rnd()*1e6)]) }
  for (const [u,v,r] of [[-6,-5,1.3],[-8,-4.4,.8],[14,-9,1.5],[50,-3,1.7],[-50,-4,1.8]]) { const [x,z] = world(b,u,v); rocks.push([x,STREET+r*.2,z,r,Math.floor(rnd()*1e6)]) }
  const [sx,sz] = world(b,0,b.back+.44), [tx,tz] = world(b,0,b.back+.56)
  return piece(b.name,S,[],{plain,empty:new Batch(),centre:[b.x,0,b.z],reach:180,land:SHELVES.cove.map(r => [r]),photo:true,
    extra:ctx => {
      for (const [x,z] of lamps) ctx.light?.(x,STREET+4.8,z,13,0xffb870,.85)
      return [...sand(ctx,b,180+NEAR),rocky(ctx,b.name,rocks),copse(b.name,pines),...signs(ctx,b.name,[{text:'BÃI ĐÁ CUỘI',at:[sx,STREET+2.3,sz],yaw:b.yaw+Math.PI,w:4,h:.64,ground:'#3b4a47'},{text:'BÃI ĐÁ CUỘI',at:[tx,STREET+2.3,tz],yaw:b.yaw,w:4,h:.64,ground:'#3b4a47'}])]
    },
    bodies:[...slabs(b),...bodies(rocks)]})
}
