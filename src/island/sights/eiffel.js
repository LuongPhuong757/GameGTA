// The Eiffel Tower on its own Champ de Mars, by the East River: a quarter
// larger than the real one, to stand up among the city's towers. Three
// platforms to land on, four lattice legs to climb, arches to swing under.
import {Batch,rng} from '../../world/batch.js'
import {Site,STREET,ground,pad,plant,piece,lamppost,iron,light} from './kit.js'
import {ZONES} from './zones.js'
import {real,dyed} from '../real/layers.js'

export const TOWER = {x:-556,z:1277,k:1.25}
const table = (rows,h) => { let i = 1; while (i < rows.length-1 && h > rows[i][0]) i++; const [a,p] = rows[i-1], [b,q] = rows[i]; return p+(q-p)*(h-a)/(b-a) }
const OUT = [[0,62.5],[10,56.2],[20,50.6],[30,45.6],[42,40.4],[57,34.6],[75,28.6],[95,23],[115,18.8],[135,15.2],[160,11.9],[190,9.2],[220,7.4],[250,6],[276,5]]
const LEG = [[0,25.5],[57,15.4],[115,10.2],[160,9.6],[180,10.1]]
const outer = h => table(OUT,h)*TOWER.k, inner = h => h > 172 ? 0 : outer(h)-table(LEG,h)*TOWER.k
const Y = h => STREET+4+h*TOWER.k

const paint = {color:0x8b6644,kind:'iron',glow:-1.05}, deep = {color:0x6f5038,kind:'iron',glow:-.6}, gilt = {color:0xb98f58,kind:'iron',glow:-1.2}
const pale = dyed('ashlar',0xcfc3ab,{kind:'stone'}), gravel = dyed('gravel',0xcdbd9c,{kind:'sand'}), lawn = real('turf',{color:0x5f8f3c,kind:'leaf'},0x86907c), stone = dyed('slabs',0xb9ae9a,{kind:'stone'})
const hedge = {color:0x3b6130,kind:'leaf'}, water = {color:0x3f8fa3,kind:'ceramic',glow:-.2}, blooms = [0xd23b4a,0xf0c23e,0xe98ab0,0xf5efe2].map(color => ({color,kind:'leaf'}))

// The levels the lattice is made in, closer together as it narrows.
const levels = (() => {
  const out = [0]
  for (const [to,n] of [[57,9],[115,10],[172,11],[276,24]]) { const from = out.at(-1); for (let i = 1; i <= n; i++) out.push(from+(to-from)*i/n) }
  return out
})()

function lattice(b,fine) {
  const bar = (p,q,w,s = paint) => b.beam(p,q,w,w,s)
  // A face between two heights: p(u, h), u from 0 to 1 across it.
  const face = (p,h0,h1,w) => {
    const n = fine ? 2 : 1
    for (let i = 0; i < n; i++) { const a = i/n, c = (i+1)/n; bar(p(a,h0),p(c,h1),w); bar(p(c,h0),p(a,h1),w); if (fine && i) bar(p(a,h0),p(a,h1),w) }
    bar(p(0,h1),p(1,h1),w*1.5)
    if (fine) { const m = (h0+h1)/2; bar(p(0,m),p(1,m),w*.8) }
  }
  for (let k = 0; k+1 < levels.length; k++) {
    const h0 = levels[k], h1 = levels[k+1], thick = 1.5-1*h0/276
    if (h0 < 171) for (const sx of [1,-1]) for (const sz of [1,-1]) {
      const at = (f,g,h) => [sx*f(h),Y(h),sz*g(h)]
      for (const [f,g] of [[outer,outer],[inner,outer],[outer,inner],[inner,inner]]) bar(at(f,g,h0),at(f,g,h1),thick)
      const mix = (u,h) => inner(h)+(outer(h)-inner(h))*u, w = .5-.2*h0/172
      face((u,h) => [sx*mix(u,h),Y(h),sz*outer(h)],h0,h1,w); face((u,h) => [sx*outer(h),Y(h),sz*mix(u,h)],h0,h1,w)
      if (fine || k%2) { face((u,h) => [sx*mix(u,h),Y(h),sz*inner(h)],h0,h1,w); face((u,h) => [sx*inner(h),Y(h),sz*mix(u,h)],h0,h1,w) }
    } else for (let q = 0; q < 4; q++) {
      const c = Math.cos(q*Math.PI/2), s = Math.sin(q*Math.PI/2), turn = (x,y,z) => [x*c+z*s,y,z*c-x*s]
      bar(turn(outer(h0),Y(h0),outer(h0)),turn(outer(h1),Y(h1),outer(h1)),thick)
      face((u,h) => turn((2*u-1)*outer(h),Y(h),outer(h)),h0,h1,.32)
    }
  }
  // The four arches, on the lean of the legs' outer faces.
  for (let q = 0; q < 4; q++) {
    b.push(0,0,0,q*Math.PI/2)
    const n = fine ? 30 : 14, p = (i,r,out = 0) => { const a = Math.PI*i/n, h = 13+r*.72*Math.sin(a); return [Math.cos(a)*r*TOWER.k,Y(h),outer(h)+out] }
    for (let i = 0; i < n; i++) {
      bar(p(i,37),p(i+1,37),1); bar(p(i,33.4),p(i+1,33.4),.8,gilt)
      if (fine) { bar(p(i,33.4),p(i+1,37),.3); bar(p(i+1,33.4),p(i,37),.3); bar(p(i,33.4),p(i,37),.35) }
    }
    b.pop()
  }
}

// A platform: its slab, the frieze of arches under it and its railing.
function platform(S,h,half,hole,deck,{rail = 2.2,skirt = 5} = {}) {
  const y = Y(h), b = S.near
  if (hole) {
    const m = (half+hole)/2, t = half-hole
    for (const s of [1,-1]) { S.mass(0,y-deck,s*m,2*half,deck,t,deep); S.mass(s*m,y-deck,0,t,deck,2*hole,deep) }
  } else S.mass(0,y-deck,0,2*half,deck,2*half,deep)
  // The girders it rests on, both ways across, open over the hole.
  const g = y-deck-.55, n = Math.round(half/2.6)
  for (let i = -n; i <= n; i++) {
    const u = i/n*(half-1.2), l = hole && Math.abs(u) < hole ? half-hole : 0
    for (const s of l ? [1,-1] : [0]) { const m = s*(half+hole)/2, d = l || 2*half-2; b.box(u,g,m,.34,1.1,d,i%2 ? paint : gilt); b.box(m,g-.15,u,d,1.1,.34,i%2 ? paint : gilt) }
  }
  for (let q = 0; q < 4; q++) {
    S.both(B => B.push(0,0,0,q*Math.PI/2))
    S.far.box(0,y-deck-skirt/2,half-.6,2*half-2,skirt,.4,paint)
    S.both(B => B.box(0,y+.12,half-.2,2*half+.8,.5,.8,gilt))
    const n = Math.round(half*2/3.2), w = 2*half/n
    for (let i = 0; i < n; i++) {
      const u = -half+(i+.5)*w
      b.box(u-w/2,y-deck-skirt/2,half-.7,.35,skirt,.7,paint)
      for (let k = 0; k < 6; k++) { const a = Math.PI*k/6, c = Math.PI*(k+1)/6, r = w/2-.15; b.beam([u+Math.cos(a)*r,y-deck-skirt+Math.sin(a)*r+1.2,half-.7],[u+Math.cos(c)*r,y-deck-skirt+Math.sin(c)*r+1.2,half-.7],.25,.5,gilt) }
      b.box(u,y-deck-.7,half-.75,w,1.2,.3,paint)
      b.beam([u-w/2,y+.3,half-.2],[u+w/2,y+rail,half-.2],.07,.07,paint); b.beam([u+w/2,y+.3,half-.2],[u-w/2,y+rail,half-.2],.07,.07,paint)
      if (i%2) S.lamps.bulb(S.world(...[[u,y+rail+.3,half],[half,y+rail+.3,-u],[-u,y+rail+.3,-half],[-half,y+rail+.3,u]][q]),.36,0xffd18a,1)
    }
    b.box(0,y+rail,half-.2,2*half,.14,.2,paint)
    S.both(B => B.pop())
  }
}

export function eiffel({plain = false} = {}) {
  const S = new Site(plain), trees = [], rnd = rng(1889), {near,far} = S, K = TOWER.k
  // The ground: gravel walks, lawns, and the stone the feet stand on.
  const [x0,z0,x1] = [-656,1166,-283], middle = TOWER.z
  S.both(b => ground(b,ZONES.eiffel,STREET+.04,gravel))
  S.at(TOWER.x,0,TOWER.z,0,() => {
    lattice(near,true); lattice(far,false)
    for (const sx of [1,-1]) for (const sz of [1,-1]) {
      const m = (outer(0)+inner(0))/2, w = outer(0)-inner(0)
      S.mass(sx*m,STREET-1,sz*m,w+7,2.6,w+7,pale)
      for (const u of [1,-1]) for (const v of [1,-1]) S.mass(sx*m+u*w/2,STREET+1.6,sz*m+v*w/2,5.4,3,5.4,stone)
      // The legs as they are climbed: a block for each length of lattice.
      for (let k = 0; levels[k] < 171; k++) {
        const h0 = levels[k], h1 = levels[k+1], h = (h0+h1)/2, a = Math.max(0,inner(h)), c = outer(h)
        S.mass(sx*(a+c)/2,Y(h0),sz*(a+c)/2,c-a,Y(h1)-Y(h0),c-a,null)
      }
    }
    for (let k = levels.findIndex(h => h > 171); k+1 < levels.length; k++) S.mass(0,Y(levels[k]),0,2*outer(levels[k]),Y(levels[k+1])-Y(levels[k]),2*outer(levels[k]),null)
    platform(S,57.6,36.5*K,17*K,2.4,{skirt:6})
    platform(S,115.7,20.8*K,0,2,{skirt:4.4})
    platform(S,276,8.2*K,0,1.4,{rail:2.6,skirt:2.6})
    // The first floor's glass halls, and the second's.
    for (let q = 0; q < 4; q++) {
      const s = q%2 ? 1 : -1, along = q < 2, m = 27*K
      const u = along ? 0 : s*m, v = along ? s*m : 0, w = along ? 30 : 13, d = along ? 13 : 30
      S.mass(u,Y(57.6),v,w,5.4,d,{color:0x8fa6ad,kind:'glass',glow:-1}); S.mass(u,Y(57.6)+5.4,v,w+1.6,.6,d+1.6,deep)
      for (let i = 0; i <= 8; i++) along ? near.box(u+(i/8-.5)*w,Y(57.6)+2.7,v,.25,5.4,d+.3,paint) : near.box(u,Y(57.6)+2.7,v+(i/8-.5)*d,w+.3,5.4,.25,paint)
    }
    S.mass(0,Y(115.7),0,17,6,17,{color:0x9a7a55,kind:'iron',glow:-1.1}); S.mass(0,Y(115.7)+6,0,20,.7,20,deep)
    // The cabin at the top, its dome and the mast.
    S.mass(0,Y(276),0,11.4,4.4,11.4,{color:0xc79c60,kind:'glass',glow:-1.3}); S.mass(0,Y(276)+4.4,0,13.4,.6,13.4,deep)
    S.drum(0,Y(276)+5,0,6,4.2,paint,{top:3.4,sides:12}); S.drum(0,Y(276)+11,0,3,3.4,gilt,{top:.9,sides:12})
    S.drum(0,Y(276)+14,0,22,.8,paint,{top:.5,sides:8}); S.drum(0,Y(276)+36,0,15,.34,{color:0xd8d4cc,kind:'iron'},{top:.12,sides:6})
    for (let i = 0; i < 5; i++) for (let q = 0; q < 4; q++) near.box(Math.sin(q*1.571)*1.3,Y(276)+18+i*4,Math.cos(q*1.571)*1.3,.9,2.4,.9,{color:0xe4e0d6,kind:'paint'})
    S.bulb(0,Y(276)+51.4,0,1.1,0xff4a32,1,1.7); S.bulb(0,Y(276)+13,0,2.4,0xfff3d0,1)
    // Gold along its edges, and the sparkle that runs over it each night.
    for (const sx of [1,-1]) for (const sz of [1,-1]) for (let h = 4; h < 270; h += 6.4) S.bulb(sx*(outer(h)+.4),Y(h),sz*(outer(h)+.4),.55,0xffb95c,.9)
    for (let i = 0; i < 260; i++) {
      const h = 6+rnd()*265, q = Math.floor(rnd()*4), o = outer(h)+.7, u = h < 172 ? (rnd() < .5 ? 1 : -1)*(inner(h)+rnd()*(o-inner(h))) : (rnd()*2-1)*o
      S.bulb(q < 2 ? u : (q === 2 ? o : -o),Y(h),q < 2 ? (q ? o : -o) : u,.5,0xffffff,1,.6+rnd()*2.6)
    }
  })
  // Under the tower: beds round a pool; and the long lawn up to the avenue.
  S.both(b => { pad(b,TOWER.x-24,middle-24,TOWER.x+24,middle+24,STREET+.07,stone) })
  near.rod([TOWER.x,STREET,middle],[TOWER.x,STREET+.5,middle],13,stone,28); near.rod([TOWER.x,STREET+.5,middle],[TOWER.x,STREET+.56,middle],12.2,water,28)
  S.box.plain(TOWER.x,STREET+.25,middle,20,.5,20)
  for (let k = 0; k < 9; k++) { const a = k*.698, r = k ? 7 : 0; for (let i = 0; i < 3; i++) near.rod([TOWER.x+Math.sin(a)*r,STREET+.5+i*1.5,middle+Math.cos(a)*r],[TOWER.x+Math.sin(a)*r,STREET+2+i*1.5+(k ? 0 : 3),middle+Math.cos(a)*r],.3-.07*i,{color:0xe6f3f6,kind:'ceramic',glow:-.6},6,.2-.06*i) }
  const from = TOWER.x+88, to = x1-7
  S.both(b => { pad(b,from,middle-22,to,middle+22,STREET+.08,lawn); pad(b,from+30,middle-6,from+92,middle+6,STREET+.11,stone); pad(b,from+31,middle-5,from+91,middle+5,STREET+.13,water) })
  for (const s of [1,-1]) {
    S.both(b => { pad(b,from,middle+s*22+(s > 0 ? 9 : -23),to,middle+s*22+(s > 0 ? 23 : -9),STREET+.08,lawn) })
    for (let x = from+3; x < to; x += 4) { near.box(x,STREET+.5,middle+s*23.2,3.8,.9,.8,hedge); for (let i = 0; i < 3; i++) near.sphere(x-1.3+i*1.3,STREET+.5,middle+s*21.2,.5,.42,.5,blooms[(i+Math.round(x/4))%4],5,4) }
    for (let i = 0; i < 6; i++) { const x = from+34+i*11; for (let j = 0; j < 4; j++) near.rod([x,STREET+.2+j*1.1,middle+s*(4.4-j*.75)],[x,STREET+1.4+j*(1.1-j*.12),middle+s*(3.5-j*.75)],.14,{color:0xe6f3f6,kind:'ceramic',glow:-.5},5,.1) }
  }
  // Clipped limes in rows down both sides, and round the square's edge.
  const spots = []
  for (let x = from+4; x < to; x += 10.5) for (const v of [-41,-31,31,41]) if (middle+v < (x > -350 ? 1343-(x+350)*.33 : 1378)) spots.push([x,middle+v])
  for (let z = z0+8; z < 1388; z += 11) { spots.push([x0+6,z]); if (z < 1340) spots.push([x1-4,z]) }
  for (let x = x0+17; x < x1-8; x += 11) { spots.push([x,z0+6]); if (x > TOWER.x+88) spots.push([x,z0+17]) }
  for (let x = x0+17; x < -430; x += 11) spots.push([x,1386])
  for (const [x,z] of spots) {
    const tall = 13+rnd()*5
    plant(trees,rnd,x,STREET,z,tall)
    S.box.list.push({x,y:STREET+tall*.3,z,w:.8,h:tall*.6,d:.8,yaw:0,r:.4,slope:0,tag:'building',grip:true,roof:true,camera:true})
  }
  for (let x = from+8; x < to; x += 21) for (const s of [1,-1]) lamppost(S,x,STREET,middle+s*26.5)
  for (let x = from+18; x < to; x += 21) for (const s of [1,-1]) { near.box(x,STREET+.5,middle+s*27.4,2.2,.1,.6,{color:0x3f6b45,kind:'wood'}); near.box(x,STREET+.9,middle+s*27.7,2.2,.5,.08,{color:0x3f6b45,kind:'wood'}); for (const u of [-.9,.9]) near.box(x+u,STREET+.25,middle+s*27.4,.1,.5,.5,iron) }
  // A carousel, and two cafés under striped awnings.
  S.at(TOWER.x+104,STREET,z0+42,0,S => {
    const b = S.near, red = {color:0xc02a34,kind:'paint',glow:-.4}, cream = {color:0xf6ead0,kind:'paint',glow:-.5}
    S.drum(0,0,0,.6,8,stone,{sides:24}); S.drum(0,.6,0,5,1.6,{color:0xd9b46a,kind:'paint',glow:-.8},{sides:12})
    for (const B of [S.near,S.far]) for (let k = 0; k < 16; k++) { const p = (i,r,y) => [Math.sin(i*Math.PI/8)*r,y,Math.cos(i*Math.PI/8)*r]; B.tri(p(k,8.4,5.6),p(k+1,8.4,5.6),[0,9.6,0],k%2 ? red : cream); B.quad(p(k,8.4,4.7),p(k+1,8.4,4.7),p(k+1,8.4,5.6),p(k,8.4,5.6),k%2 ? cream : red) }
    S.drum(0,5,0,3,6,null,{top:3})
    for (let k = 0; k < 12; k++) { const a = k*Math.PI/6, r = k%2 ? 6.6 : 4.4, x = Math.sin(a)*r, z = Math.cos(a)*r, coat = blooms[k%4]; b.rod([x,.6,z],[x,5.4,z],.06,light,5); b.push(x,1.8+(k%3)*.4,z,a+Math.PI/2); b.sphere(0,0,0,.32,.36,.8,{...coat,kind:'ceramic'},8,5); b.rod([0,.2,.6],[0,.9,1],.2,{...coat,kind:'ceramic'},6,.13); b.box(0,.95,1.15,.2,.24,.5,{...coat,kind:'ceramic'}); for (const s of [1,-1]) for (const q of [.5,-.5]) b.rod([s*.18,-.2,q],[s*.18,-.9,q+.3],.07,{...coat,kind:'ceramic'},4); b.pop(); S.bulb(Math.sin(a)*8.3,5.2,Math.cos(a)*8.3,.32,0xffd890,1) }
  })
  for (const [u,v] of [[150,34],[-22+206,36]]) S.at(TOWER.x+u,STREET,z0+v,0,S => {
    const b = S.near, green = {color:0x2f5a45,kind:'paint'}
    S.mass(0,0,0,9,3.6,5,green); S.mass(0,3.6,0,9.8,.4,5.8,{color:0x3d4a4a,kind:'zinc'})
    b.box(0,1.9,2.53,7.6,2,.06,{color:0xffc67e,kind:'glass',glow:-1.3})
    for (let i = 0; i < 9; i++) { const q = [[-4.5+i,2.7,5.2],[-3.5+i,2.7,5.2],[-3.5+i,3.4,2.5],[-4.5+i,3.4,2.5]], c = {color:i%2 ? 0xc02a34 : 0xf3ead6,kind:'paint'}; b.quad(...q,c); b.quad(...q.reverse(),c) }
    for (let i = 0; i < 6; i++) { const x = -5+(i%3)*5, z = 7+Math.floor(i/3)*3; b.rod([x,0,z],[x,.74,z],.05,iron,5); b.rod([x,.74,z],[x,.79,z],.5,{color:0xe9e2d2,kind:'stone'},10); for (const s of [1,-1]) { b.box(x+s*.85,.45,z,.42,.06,.42,{color:0x9a7446,kind:'wood'}); b.box(x+s*1.05,.75,z,.05,.55,.42,{color:0x9a7446,kind:'wood'}) } }
    S.bulb(0,3,5,.4,0xffc67e,1)
  })
  return piece('Eiffel Tower',S,trees,{plain,empty:new Batch(),centre:[-500,0,1277],reach:500,photo:true})
}
