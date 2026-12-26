// The sunset beach, up the river off 12 Av: a long wooden pier over the
// water with a pavilion at its end, strings of lamps, torches in the sand.
import {Batch,rng} from '../../world/batch.js'
import {STREET,WATER,piece} from '../../island/sights/kit.js'
import {site} from './site.js'
import {NEAR} from '../../island/water/near.js'
import {SUNSET,JETTY,SHELVES,world,waterline} from './layout.js'
import {slabs,sand} from './sand.js'
import {rocky,bodies} from './rocks.js'
import {palms,trunks} from './palms.js'
import {farSand,headland,lie} from './west.js'
import {board,post,pale,iron,lit,cloth,slab,coping,thatch,WARM,umbrella,lounger,bar,lamp,bench,driftwood,tuft,pave,signs} from './props.js'

export function sunset({plain = false} = {}) {
  const b = SUNSET, J = JETTY, S = site(plain), N = S.near, rnd = rng(1812), half = b.L/2, lamps = [], trees = []
  S.at(b.x,STREET,b.z,b.yaw,S => {
    farSand(S,b)
    pave(S,-half,b.back-6,half,b.back,.03,slab)
    for (let u = -half; u < half; u += 2.6) { const g = Math.abs(u) < 5 || Math.abs(u-60) < 3 || Math.abs(u+60) < 3; if (!g) { N.rod([u,0,b.back+.3],[u,.8,b.back+.3],.075,post,7); N.box(u+1.3,.62,b.back+.3,2.6,.05,.13,board); N.box(u+1.3,.32,b.back+.3,2.6,.05,.13,board) } }
    for (const u of [-80,-48,-16,16,48,80]) { S.at(u,0,b.back-1.4,0,lamp); lamps.push(world(b,u,b.back-1.4)) }
    // The pier: planks across two bearers on rows of piles, a rail with a
    // broad cap, a lamp's string from post to post.
    const w = J.half, y = .34, bed = v => Math.min(-.2,lie(b,0,Math.min(v,waterline(b,0)+14)))
    for (let v = J.from; v < J.to; v += .3) N.box(0,y-.03+.006*rnd(),v+.15,2*w,.06,.275,board)
    S.far.box(0,y-.1,(J.from+J.to)/2,2*w,.25,J.to-J.from,{color:0x8d7657,kind:'wood'})
    S.mass(0,y-.4,(J.from+J.to)/2,2*w,.4,J.to-J.from,null,{far:false,tag:'pier'})
    S.ramp(S.world(0,y,J.from+.1),S.world(0,-.02,J.from-3.2),2*w,.2); S.box.list.at(-1).tag = 'pier'; N.beam([0,y-.03,J.from],[0,-.04,J.from-3.2],2*w,.06,board)
    for (const s of [1,-1]) N.box(s*(w-.5),y-.2,(J.from+J.to)/2,.2,.3,J.to-J.from,post)
    let last = null
    for (let v = J.from+1,k = 0; v < J.to; v += 4.5,k++) {
      for (const s of [1,-1]) {
        N.rod([s*(w-.35),Math.max(bed(v)-1,WATER-STREET-2),v],[s*(w-.35),y-.05,v],.17,{color:0x5b4a3a,kind:'wood'},9); if (v > 26) S.drum(s*(w-.35),WATER-STREET-1.5,v,3.9,.2,null,{far:false})
        N.box(s*(w-.08),y+.5,v,.13,1.04,.13,post)
        if (k%2 === 0) { N.box(s*(w-.08),y+1.9,v,.09,1.9,.09,post); N.sphere(s*(w-.08),y+2.9,v,.05,.05,.05,post,6,4) }
      }
      if (v > 14) { N.beam([-w+.4,y-.3,v],[w-.4,Math.max(bed(v),WATER-STREET)+.4,v],.1,.1,post); N.beam([w-.4,y-.3,v],[-w+.4,Math.max(bed(v),WATER-STREET)+.4,v],.1,.1,post) }
      if (k%2 === 0) { if (last !== null) for (const s of [1,-1]) for (let i = 0; i < 9; i++) { const p = i => { const t = i/9; return [s*(w-.08),y+2.85-.55*4*t*(1-t),last+(v-last)*t] }, a = p(i), c = p(i+1); S.lamps.line(S.world(...a),S.world(...c),.018,0x26282a); N.sphere(c[0],c[1]-.08,c[2],.05,.07,.05,lit,6,4); if (i%2 === 0) S.bulb(c[0],c[1]-.08,c[2],.06,WARM,.7) } last = v }
    }
    const rail = (u0,v0,u1,v1) => { const L = Math.hypot(u1-u0,v1-v0), a = Math.atan2(u1-u0,v1-v0); S.at((u0+u1)/2,0,(v0+v1)/2,a,S => { S.near.box(0,y+1.04,0,.2,.06,L,board); for (const k of [.32,.68]) S.near.box(0,y+k,0,.05,.1,L,board); S.mass(0,y,0,.14,1.05,L,null,{far:false}) }) }
    // (Open on one side where the stair goes down to the landing.)
    const down = J.to-14
    rail(w-.08,waterline(b,0)+2,w-.08,J.to); rail(-w+.08,waterline(b,0)+2,-w+.08,down); rail(-w+.08,down+2.4,-w+.08,J.to)
    // The head: eight-sided, roofed in thatch, benches round it.
    const R = J.head, V = J.to+R-1.4, at = (k,r) => [r*Math.sin((k+.5)*Math.PI/4),V+r*Math.cos((k+.5)*Math.PI/4)]
    for (let v = -R+.15; v < R; v += .3) { const a = Math.cos(Math.PI/8)*R, m = Math.abs(v); if (m > a) continue; const e = m < a*Math.tan(Math.PI/8) ? a : a-(m-a*Math.tan(Math.PI/8)); N.box(0,y-.03,V+v,2*e,.06,.275,board) }
    { const a = Math.cos(Math.PI/8)*R; for (const [x,z] of [[a*2,a*2*Math.tan(Math.PI/8)],[a*2*Math.tan(Math.PI/8),a*2],[a*1.45,a*1.45]]) S.mass(0,y-.4,V,x,.4,z,null,{far:false,tag:'pier'}) }
    S.far.rod([0,y-.3,V],[0,y,V],R,{color:0x8d7657,kind:'wood'},8)
    for (let k = 0; k < 8; k++) {
      const p = at(k,R-.35), q = at(k+1,R-.35), r = at(k,R*.62), e = at(k,R*.88), f = at(k+1,R*.88)
      N.rod([p[0],WATER-STREET-2,p[1]],[p[0],y+1.1,p[1]],.18,{color:0x5b4a3a,kind:'wood'},9); S.drum(p[0],WATER-STREET-1.5,p[1],3.9,.2,null,{far:false})
      if (k !== 3) rail(p[0],p[1],q[0],q[1])
      N.rod([r[0],y,r[1]],[r[0],y+3.1,r[1]],.13,post,9); S.drum(r[0],y,r[1],3,.14,null,{far:false})
      for (const B of [N,S.far]) { B.tri([e[0],y+2.75,e[1]],[f[0],y+2.75,f[1]],[0,y+6,V],thatch) }
      N.tri([f[0],y+2.73,f[1]],[e[0],y+2.73,e[1]],[0,y+5.8,V],post); N.beam([e[0],y+2.72,e[1]],[f[0],y+2.72,f[1]],.18,.16,post)
      for (let i = 0; i < 22; i++) { const t = i/22, g = i => [e[0]+(f[0]-e[0])*i,e[1]+(f[1]-e[1])*i], c = g(t), d = g(t+1/22), l = .25+.2*rnd(); N.quad([c[0]*1.01,y+2.8-l,V+(c[1]-V)*1.01],[d[0]*1.01,y+2.8-l,V+(d[1]-V)*1.01],[d[0],y+2.86,d[1]],[c[0],y+2.86,c[1]],thatch) }
      if (k%2 === 0 && k !== 2) { const m = at(k+.5,R*.70); S.at(m[0],y,m[1],Math.atan2(m[0],m[1]),bench) }
    }
    S.mass(0,y+2.8,V,R*1.3,2,R*1.3,null,{far:false}); N.sphere(0,y+2.4,V,.24,.3,.24,lit,10,7); N.rod([0,y+2.6,V],[0,y+4,V],.012,iron,4); S.bulb(0,y+2.4,V,.55,WARM,1); lamps.push(world(b,0,V))
    // A landing for a boat, on the pier's lee side, and the slope of treads
    // down to it from the gap in the rail.
    {
      const x = -w-1.4, v = down-11.5, low = WATER-STREET+.5, X = -w-.8, a = [X,y,down], c = [X,low,down-8]
      S.mass(x,low-1,v,2.6,1,8,null,{far:false,tag:'pier'})
      for (let k = 0; k < 26; k++) N.box(x,low-.04,v-3.8+k*.305,2.5,.06,.28,board)
      for (const s of [1,-1]) for (const z of [-3.5,0,3.7]) N.rod([x+s*1.2,WATER-STREET-2,v+z],[x+s*1.2,low+.5,v+z],.13,post,8)
      S.mass(X,y-.4,down+1.2,1.6,.4,2.4,null,{far:false,tag:'pier'})
      for (let k = 0; k < 8; k++) N.box(X,y-.03,down+.15+k*.3,1.6,.06,.275,board)
      S.ramp(S.world(...a),S.world(...c),1.6,.2); S.box.list.at(-1).tag = 'pier'
      for (let k = 0; k < 27; k++) { const t = (k+.5)/27; N.box(X,a[1]+(c[1]-a[1])*t-.02,a[2]+(c[2]-a[2])*t,1.6,.05,.27,board) }
      for (const s of [1,-1]) N.beam([X+s*.76,a[1]-.16,a[2]],[X+s*.76,c[1]-.16,c[2]],.09,.24,post)
      // Its handrail, on the water's side.
      const h = X-.74, up = 1.02
      N.beam([h,a[1]+up,a[2]],[h,c[1]+up,c[2]],.09,.07,board); N.beam([h,y+up,down+2.4],[h,y+up,down],.09,.07,board); N.beam([X-.8,y+up,down+2.36],[X+.8,y+up,down+2.36],.09,.07,board)
      for (let k = 0; k <= 4; k++) { const t = k/4, q = a[1]+(c[1]-a[1])*t; N.box(h,q+up/2,a[2]+(c[2]-a[2])*t,.09,up,.09,post) }
      for (const z of [down+.1,down+2.3]) N.rod([h,WATER-STREET-2,z],[h,y+up,z],.09,post,8)
    }
    // Torches, a few umbrellas, the bar.
    for (let i = 0; i < 14; i++) { const u = (i < 7 ? -1 : 1)*(12+(i%7)*11.5), v = 4+2*Math.sin(i*1.7); const h = lie(b,u,v); N.rod([u,h-.1,v],[u,h+1.75,v],.035,post,6); N.rod([u,h+1.7,v],[u,h+1.95,v],.06,iron,8,.1); N.sphere(u,h+2.08,v,.07,.15,.07,{color:0xffa040,kind:'light',glow:-2},7,5); S.bulb(u,h+2.1,v,.15,0xff9a44,.8) }
    S.at(-66,.02,-13,0,bar)
    for (let i = 0; i < 12; i++) { const s = i%2 ? 1 : -1, u = s*(18+Math.floor(i/2)*13+(rnd()-.5)*3), v = -5+(i%3)*3.4, a = (rnd()-.5)*.3; S.at(u,lie(b,u,v),v,a,S => { umbrella(S,[[0xe08a3c,0xf4e9d2],[0xb8503f,0xf4e9d2],[0xf4e9d2,0xe8c778]][i%3],rnd()*3); for (const q of [1,-1]) S.at(q*1.05,0,.1,0,S => lounger(S,0xe9dcc0,i%3 ? null : 0xc9603f)) }); S.far.rod([u,2.2,v],[u,2.9,v],1.4,cloth(0xd08a4c),6,.1) }
    ;[[36,12,.5],[-52,14,1.7],[84,11,2.4]].forEach(([u,v,a],i) => S.at(u,lie(b,u,v),v,a,S => driftwood(S,91+i,3+i*.4)))
    for (let i = 0; i < 110; i++) { const u = (rnd()-.5)*b.L; if (Math.sin(u*.13)+Math.sin(u*.051) > -.1 && Math.abs(u) > 5) tuft(N,u,.05,b.back+1+3.4*rnd()**2,rnd,.8+.6*rnd()) }
    for (const s of [1,-1]) { N.box(8+s*2.4,1.5,b.back+.8,.14,3,.14,post); S.drum(8+s*2.4,0,b.back+.8,3,.1,null,{far:false}) }
    N.box(8,2.55,b.back+.8,4.9,.8,.08,post)
    for (let i = 0; i < 8; i++) { const u = (i < 4 ? -1 : 1)*(24+(i%4)*21)+(rnd()-.5)*5, [x,z] = world(b,u,b.back+4.5+3*rnd()); trees.push({x,y:STREET,z,yaw:rnd()*6.28,size:.9+.4*rnd()}) }
  })
  const rocks = [...headland(b,half,61,{from:-2,size:1.6,wide:6}),...headland(b,-half,67,{from:-2,size:1.6,wide:6})]
  const [sx,sz] = world(b,8,b.back+.74), [tx,tz] = world(b,8,b.back+.86)
  return piece(b.name,S,[],{plain,empty:new Batch(),centre:[b.x,0,b.z-20],reach:220,land:SHELVES.sunset.map(r => [r]),photo:true,
    extra:ctx => {
      for (const [x,z] of lamps) ctx.light?.(x,STREET+(z < b.z-60 ? 2.6 : 4.8),z,13,0xffb870,.85)
      return [...sand(ctx,b,220+NEAR),rocky(ctx,b.name,rocks),...palms(ctx,b.name,trees),...signs(ctx,b.name,[{text:'BÃI HOÀNG HÔN',at:[sx,STREET+2.55,sz],yaw:b.yaw+Math.PI,w:4.8,h:.72,ground:'#8a4a2c'},{text:'BÃI HOÀNG HÔN',at:[tx,STREET+2.55,tz],yaw:b.yaw,w:4.8,h:.72,ground:'#8a4a2c'}])]
    },
    bodies:[...slabs(b),...bodies(rocks),...trunks(trees)]})
}
