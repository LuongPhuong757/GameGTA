// Venice's great buildings in full detail: St Mark's square with its
// arcades, clock tower and bell tower, the basilica, the Doge's palace,
// the Salute, the shops on the Rialto; and the alleys' small churches.
// Each in the frame sights/venice.js stands its solid in. Worker-safe.
import {window,arcade,archwall,balustrade,cornice,tiled,quoins,column,eye,rod,surround,head,fill,figure,domed,campanile} from './masonry.js'

const GOLD = 0xe0ad4c, MARBLES = [0xc08a70,0x8da092,0xb8827a,0xd8cdb8,0x9c6a5c], STONE = 0xeae1cf, BRONZE = 0x6a5a3c
const disc = (R,mat,x,y,z,r,o = {}) => R.at(x,y,z,-Math.PI/2,() => R.bar(mat,o.deep ?? .1,r,{sides:o.sides ?? 24,tone:o.tone ?? 1}))

// One long side of the square, w by d and h high: three storeys of arches.
function wing(R,w,d,h,{low}) {
  const n = Math.round(w/3.7), t = h/3.15, f = d/2
  R.shadeBy(w,h,d,{y:h/2}); R.shadeBy(w+30,.1,d+30,{y:-.05})
  R.dye(STONE,() => {
    R.box('marble',w,h,d,{y:h/2,skip:'ud'})
    for (let i = 0; i < 3; i++) {
      arcade(R,-w/2,w/2,i*t+(i ? .75 : 0),f,t-(i ? 1.05 : .4),n,{kind:'round',out:.85,r:i ? .2 : .26,inside:i ? 'lit' : 'lit',low,tone:1.02})
      if (i) { R.box('marble',w+.3,.22,1.3,{y:i*t+.02,z:f+.55,skip:'b'}); R.box('marble',w,.1,.2,{y:i*t+.78,z:f+1.02}); for (let j = 0; j < n*(low ? 2 : 5); j++) R.box('marble',.1,.62,.1,{x:((j+.5)/(n*(low ? 2 : 5))-.5)*w,y:i*t+.42,z:f+1.02,skip:'ud'}) }
      R.shadeBy(w,.3,1.2,{y:(i+1)*t,z:f+.5})
    }
    cornice(R,w+.4,h,f+.8,{out:.5,step:.62,low})
    for (let i = 0; i <= n; i += 2) { const x = (i/n-.5)*w; R.box('marble',.5,.7,.5,{x,y:h+.35,z:f+.5}); i%4 ? (R.bar('marble',1.3,.2,{axis:'y',x,y:h+1.3,z:f+.5,sides:6,r2:.03}),R.ball('marble',.2,{x,y:h+.85,z:f+.5,sides:6,rows:4})) : figure(R,'marble',x,h+.7,f+.5,1.9,{low}) }
    // Keystones: a small head over every other arch.
    if (!low) for (let i = 0; i < n; i++) for (const k of [0,1,2]) R.ball('marble',.15,{x:((i+.5)/n-.5)*w,y:(k+1)*t-(k ? .55 : .62),z:f+.95,sides:6,rows:4})
    // Its back, and its ends.
    for (const [yaw,wide,out] of [[Math.PI,w,d/2],[Math.PI/2,d,w/2],[-Math.PI/2,d,w/2]]) R.at(0,0,0,yaw,() => { const m = Math.max(2,Math.round(wide/4)); for (let i = 0; i < 3; i++) { for (let j = 0; j < m; j++) window(R,((j+.5)/m-.5)*wide,i*t+1.5,out,1.2,2.6,{kind:'low',shut:i ? [0x2f5a3e,0x44705a][i-1] : null,grille:!i,low:true}); R.box('marble',wide,.25,.2,{y:(i+1)*t,z:out+.08,skip:'b'}) } })
  })
  tiled(R,w-1,d-1,h+.02,{rise:2.2,low:true,ends:''})
  // Shop blinds pulled out under some of the arches.
  for (let i = 1; i < n; i += 3) for (let q = 0; q < 4; q++) R.dye([0x8f2f2c,0x2f5a48,0x31507a][i%3],() => { const x = ((i+.5)/n-.5)*w-1.2+q*.6, P = [[x,3.4,f+1.9],[x+.6,3.4,f+1.9],[x+.6,4.1,f+.8],[x,4.1,f+.8]]; R.face('cloth',P,{tone:q%2 ? 1 : .8}); R.face('cloth',P.slice().reverse(),{tone:.6}) })
  R.shade(.9)
}
function clock(R,{low}) {
  const f = 7, w = 9, blue = 0x24489c
  R.shadeBy(w,30,14,{y:15}); R.dye(STONE,() => {
    // Its arch goes right through, from the city to the square.
    for (const s of [1,-1]) { R.box('marble',2,9,14,{x:s*3.5,y:4.5,skip:'ud'}); R.at(0,0,0,s > 0 ? 0 : Math.PI,() => { archwall(R,'marble',head(5,7.4,'round',low),0,0,f,w,9,.9); archwall(R,'marble',head(5,7.4,'round',low),0,0,-f-.01,w-.2,9,.02,{tone:.7}) }) }
    R.box('marble',w,21,14,{y:19.5,skip:'u',tone:1})
    for (const s of [1,-1]) { column(R,s*3.4,0,f+1.2,8.4,.32,{low}); quoins(R,w,14,9,30,{low,front:true}); for (const v of [0,1]) window(R,s*3.2,10+v*2.4,f,.7,1.6,{kind:'round',lit:false,low}) }
    for (const y of [9.2,19.2,25.4]) { R.box('marble',w+.7,.5,1.3,{y,z:f+.3}); cornice(R,w+.3,y-.25,f,{out:.7,low}) }
    // The dial, its hours, and the sun on its hand.
    surround(R,'marble',Array.from({length:25},(_,i) => { const a = Math.PI/2+i*Math.PI/12; return [Math.sin(-a)*3.7,Math.cos(a)*3.7] }).reverse(),0,14.4,f,.5,.4)
  })
  R.dye(blue,() => { disc(R,'stucco',0,14.4,f+.1,3.7); R.box('stucco',7.6,5.2,.2,{y:22.3,z:f+.08,skip:'b'}) }); disc(R,'gold',0,14.4,f+.16,3.1,{tone:.8}); R.dye(blue,() => disc(R,'stucco',0,14.4,f+.2,2.4)); disc(R,'gold',0,14.4,f+.28,.8)
  for (let i = 0; i < 24; i++) { const a = i*Math.PI/12; R.at(Math.sin(a)*2.76,14.4+Math.cos(a)*2.76,f+.24,0,() => R.dye(0x1b2a4c,() => R.box('paint',i%6 ? .1 : .2,.36,.04)),0,-a) }
  for (let i = 0; i < 12; i++) { const a = i*Math.PI/6+.2; R.ball('gold',.09,{x:Math.sin(a)*1.6,y:14.4+Math.cos(a)*1.6,z:f+.28,sides:5,rows:3}) }
  R.at(0,14.4,f+.36,0,() => { R.box('gold',.14,2.5,.05,{y:.9}); R.ball('gold',.34,{y:2.1,sides:8,rows:5}) },0,-.7)
  for (let i = 0; i < 26; i++) R.ball('gold',.09,{x:-3.4+(i*1.7)%6.8,y:20.2+(i*.83)%4.3,z:f+.2,sides:4,rows:2})
  // The lion of the city, and the two who strike the bell.
  lion(R,0,21.2,f+.5,1.15,low); for (const s of [1,-1]) R.dye(0x3a3a30,() => figure(R,'paint',s*2,30,1.5,3.2,{low})); R.bar('copper',1.7,.95,{axis:'y',y:31.6,z:1.5,sides:12,r2:.45,tone:.8}); R.bar('iron',.9,.08,{axis:'y',y:32.8,z:1.5,sides:5}); R.dye(STONE,() => R.box('marble',w+.4,.9,.3,{y:30.4,z:f+.1}))
  R.shade(.9)
}
// The winged lion, looking to the right, s its size.
function lion(R,x,y,z,s,low) {
  R.at(x,y,z,Math.PI/2,() => {
    R.ball('gold',.55*s,{y:.95*s,ry2:.6*s,sides:9,rows:6}); R.ball('gold',.5*s,{y:.95*s,z:-.75*s,ry2:.5*s,sides:9,rows:6}); R.ball('gold',.62*s,{y:1.45*s,z:.62*s,sides:9,rows:6}); R.ball('gold',.3*s,{y:1.4*s,z:1.15*s,sides:7,rows:5}); rod(R,'gold',[0,1.1*s,-1.2*s],[.1*s,1.9*s,-1.7*s],.07*s,{sides:4})
    for (const a of [1,-1]) for (const b of [.5,-.9]) rod(R,'gold',[a*.3*s,.9*s,b*s],[a*.3*s,0,(b+.15)*s],.14*s,{sides:5,r2:.11*s})
    for (const a of [1,-1]) for (let i = 0; i < 5; i++) { const p = [[a*.4*s,1.4*s,(.3-i*.12)*s],[a*(.55+i*.05)*s,(2.7-i*.28)*s,(-.5-i*.32)*s],[a*.4*s,1.2*s,(.1-i*.2)*s]]; R.face('gold',p,{tone:1-.08*i}); R.face('gold',p.slice().reverse(),{tone:1-.08*i}) }
  })
}
function tower(R,o) { campanile(R,15.5,132,o); R.shade(.85) }

function basilica(R,{low}) {
  const W = 56, D = 46, f = D/2, z = f-2, mosaic = 0xd9a545
  R.shadeBy(W,16,D-2,{y:8,z:-1}); R.shadeBy(90,.1,90,{y:-.05})
  R.dye(0xd8cdb8,() => { R.box('marble',W,16,D-2,{y:8,z:-1,skip:'ud'}); R.box('marble',W-8,4.4,D-10,{y:18,z:-3,skip:'d'}) })
  const bays = [[-22.6,10.8,7.6,9],[-11.9,10.8,7.6,9.6],[0,13,9.6,11.8],[11.9,10.8,7.6,9.6],[22.6,10.8,7.6,9]]
  bays.forEach(([u,wide,w,h],i) => {
    const p = head(w,h,'round',low), mid = i === 2
    R.dye(STONE,() => { archwall(R,'marble',p,u,0,z,wide,13.2,2); surround(R,'marble',p.slice(1,-1),u,0,f,.5,.22,{tone:1.1}) })
    // Ring within ring of coloured marble and gold, down to the door.
    for (const [k,q] of [[0,.0],[1,.42],[2,.84]]) R.dye(k%2 ? GOLD : MARBLES[(i+k)%5],() => surround(R,k%2 ? 'stucco' : 'marble',head(w-2*q-.8,h-q-.4,'round',low),u,0,z,.4,1.5-k*.5,{outside:false}))
    const iw = w-2.6, ih = h-1.3, half = iw/2
    R.dye(mosaic,() => fill(R,'stucco',head(iw,half,'round',low).slice(1,-1).map(([x,y]) => [x,y]),u,ih-half,z+.05,{tone:1.5}))
    // Figures in the gold.
    if (!low) for (const [x,q] of [[0,1],[-.42,.72],[.42,.72],[-.75,.45],[.75,.45]]) R.dye([0x3a5a8c,0x9c3a34,0x3f7a58][Math.abs(Math.round(x*7))%3],() => { R.box('stucco',half*.2,half*.5*q,.05,{x:u+x*half*.85,y:ih-half+half*.27*q,z:z+.09,skip:'b'}); R.dye(0xe8c8a0,() => R.ball('stucco',half*.075,{x:u+x*half*.85,y:ih-half+half*.6*q,z:z+.1,sides:6,rows:4})); R.dye(0xf6d880,() => disc(R,'paint',u+x*half*.85,ih-half+half*.6*q,z+.07,half*.13,{sides:10,deep:.04})) })
    R.dye(STONE,() => R.box('marble',iw,.45,.5,{x:u,y:ih-half-.1,z:z+.25,skip:'b'}))
    const dh = ih-half-.35; R.dye(BRONZE,() => { R.box('paint',iw*.62,dh,.16,{x:u,y:dh/2,z:z+.1,skip:'b'}); for (const s of [1,-1]) for (let a = 0; a < 2; a++) for (let b = 0; b < 5; b++) R.box('paint',iw*.12,dh*.15,.05,{x:u+s*iw*(.08+a*.145),y:dh*(.1+b*.2),z:z+.2,skip:'b',tone:1.8}) })
    for (const s of [1,-1]) { R.dye(MARBLES[(i+3)%5],() => R.box('marble',iw*.17,dh,.12,{x:u+s*iw*.41,y:dh/2,z:z+.08,skip:'b'})) }
    // Columns two high beside each porch.
    for (const s of [1,-1]) for (const [q,v] of [[w/2+.35,.55],[w/2+1.02,.55],[w/2-.45,-1.05]]) for (const t of [0,1]) if (!low || q !== w/2+1.02) R.dye(MARBLES[(i*3+t+Math.round(q*4))%5],() => column(R,u+s*q,.25+t*4.35,f+v,4.2,.24,{low}))
  })
  R.dye(STONE,() => {
    for (const s of [1,-1]) for (const u of [5.95,17.25,27.4]) { R.box('marble',2.3,.35,1.5,{x:s*u,y:8.95,z:f+.5}); R.box('marble',2.2,.25,1.3,{x:s*u,y:.12,z:f+.5}) }
    R.box('marble',W+.4,.5,2.4,{y:13.3,z:f}); cornice(R,W+.4,13.05,f+.2,{out:.8,low}); balustrade(R,0,13.55,f,W,{deep:1.2,low})
    // The upper lunettes under their curled gables.
    for (const [i,[u]] of bays.entries()) {
      const mid = i === 2, r = mid ? 5.6 : 4.5, y = 13.6, zz = f-2.2, p = head(2*r,r+2.4,'round',low), g = head(2*r+1.6,r*1.55+2.4+2.2,'ogee',low)
      R.box('marble',2*r+1.8,r+2,1.2,{x:u,y:y+(r+2)/2,z:zz-.6,skip:'b'}); fill(R,'marble',g,u,y,zz-.05)
      surround(R,'marble',p,u,y,zz,.45,.6); surround(R,'marble',g.slice(1,-1),u,y,zz,.35,.75,{tone:1.1})
      if (mid) { fill(R,'lit',p,u,y,zz+.05); for (let k = -3; k <= 3; k++) R.box('white',.14,r+2.2-Math.abs(k)*.45,.12,{x:u+k*1.4,y:y+(r+2.2-Math.abs(k)*.45)/2,z:zz+.12,skip:'bud'}); for (const v of [1.6,3.2,4.8]) R.box('white',2*r-.5,.12,.12,{x:u,y:y+v,z:zz+.12,skip:'blr'}) }
      else { R.dye(mosaic,() => fill(R,'stucco',p,u,y,zz+.05,{tone:1.5})); for (let k = -2; k <= 2; k++) R.dye([0x3a5a8c,0x9c3a34,0x3f7a58,0x7a4a7c,0xd0c0a0][k+2],() => { const H = 3.2-Math.abs(k)*.5; R.box('stucco',.62,H,.06,{x:u+k*1.25,y:y+.9+H/2,z:zz+.1,skip:'b'}); R.dye(0xe8c8a0,() => R.ball('stucco',.25,{x:u+k*1.25,y:y+1.15+H,z:zz+.1,sides:6,rows:4})) }) }
      // Leaves up the gable's edge, and a saint on its point.
      if (!low) for (let k = 1; k < g.length-1; k++) { const [a,b] = g[k], [c,d] = g[k+1] ?? g[k]; for (const t of [0,.5]) R.ball(k%2 ? 'marble' : 'gold',.24,{x:u+a+(c-a)*t,y:y+b+(d-b)*t+.42,z:zz+.4,ry2:.36,sides:5,rows:4}) }
      figure(R,mid ? 'gold' : 'marble',u,y+r*1.55+4.7,zz+.35,2.6,{low})
      if (i < 4) { const x = (u+bays[i+1][0])/2+(i === 1 ? .4 : i === 2 ? -.4 : 0), q = f-1.6; for (const a of [-.6,.6]) for (const b of [-.6,.6]) column(R,x+a,y,q+b,5.4,.13,{low:true}); R.box('marble',1.9,.4,1.9,{x,y:y+5.6,z:q}); figure(R,'marble',x,y+.3,q,3.2,{low}); for (let k = 0; k < 4; k++) R.at(x,y+5.8,q,k*Math.PI/2,() => R.face('marble',[[-.9,0,.9],[.9,0,.9],[0,5.2,0]])); R.ball('gold',.22,{x,y:y+11.1,z:q,sides:6,rows:4}) }
    }
  })
  // The four horses over the great door.
  for (const u of [-2.6,-.9,.9,2.6]) R.at(u,13.6,f+.15,u > 0 ? -.12 : .12,() => R.dye(0xb08a3c,() => {
    R.box('marble',.8,.5,2.6,{y:.25}); R.ball('gold',.42,{y:2,z:-.1,ry2:.44,sides:9,rows:6}); R.ball('gold',.44,{y:1.98,z:-.72,sides:9,rows:6}); R.ball('gold',.42,{y:2.05,z:.5,sides:9,rows:6})
    rod(R,'gold',[0,2.2,.6],[0,3.1,1.05],.26,{sides:7,r2:.16}); rod(R,'gold',[0,3.15,.95],[.06,2.85,1.5],.17,{sides:6,r2:.1}); rod(R,'gold',[0,2.1,-1.1],[0,1.2,-1.4],.1,{sides:5,r2:.04})
    for (const a of [.24,-.24]) { rod(R,'gold',[a,1.8,-.85],[a,.5,-.95],.12,{sides:5,r2:.07}); a > 0 ? (rod(R,'gold',[a,1.8,.65],[a,1.5,1.15],.11,{sides:5}),rod(R,'gold',[a,1.5,1.15],[a,1,1],.07,{sides:5})) : rod(R,'gold',[a,1.8,.65],[a,.5,.65],.11,{sides:5,r2:.07}) }
  }))
  // The sides: blind arches of coloured marble.
  for (const s of [1,-1]) R.at(s*W/2,0,-1,s*Math.PI/2,() => { for (let i = 0; i < 5; i++) { const u = (i-2)*8.4; R.dye(STONE,() => { surround(R,'marble',head(5.6,9.6,'round',low),u,0,0,.7,.5); surround(R,'marble',head(3.6,3,'round',low),u,11.4,0,.4,.3) }); R.dye(MARBLES[i],() => fill(R,'marble',head(5.6,9.6,'round',low),u,0,.04)); window(R,u,3.4,.05,1.8,4.6,{kind:'round',low}); fill(R,'lit',head(3.6,3,'round',low),u,11.4,.04) } R.dye(STONE,() => cornice(R,D-2,16,0,{out:.6,low})) })
  R.shadeBy(W,.4,2.4,{y:13.3,z:f})
  // The five domes on their drums.
  for (const [u,v,r] of [[0,2,6.6],[0,-14,5.6],[-17,-7,5.4],[17,-7,5.4]]) {
    R.dye(STONE,() => { R.bar('marble',6.4,r*.98,{axis:'y',x:u,y:19.2,z:v,sides:low ? 16 : 28,caps:false}); R.bar('marble',.4,r*1.13,{axis:'y',x:u,y:22.3,z:v,sides:low ? 16 : 28}); for (let i = 0; i < 14; i++) R.at(u,0,v,i*Math.PI/7,() => window(R,0,19,r*.97,.95,2.4,{kind:'round',wide:.2,low,lit:i%3 > 0})) })
    domed(R,'lead',u,22.4,v,r*1.1,{low,ribs:16,rise:1.18,lantern:.24})
  }
  R.shade(.92)
}

function doge(R,{low}) {
  const w = 50, d = 46, rose = 0xeccab6
  R.shadeBy(w,14,d,{y:20.3}); R.shadeBy(w-3,14,d-3,{y:6}); R.shadeBy(90,.1,90,{y:-.05})
  R.dye(rose,() => R.box('marble',w,27.4,d,{y:13.7,skip:'ud'}))
  for (const k of [0,2,3]) {
    const W = k%2 ? d : w, f = k%2 ? w/2 : d/2
    R.at(0,0,0,k*Math.PI/2,() => {
      R.dye(STONE,() => {
        arcade(R,-W/2,W/2,0,f,6.4,12,{kind:'ogee',inside:'dark',out:1.4,r:.42,low}); R.box('marble',W+1.6,.35,1.9,{y:6.85,z:f+.75,skip:'b'})
        arcade(R,-W/2,W/2,7.9,f,5.7,24,{kind:'ogee',inside:'dark',out:1.25,r:.2,eyes:true,low})
        R.box('marble',W+.2,.12,.26,{y:7.95,z:f+1.3}); for (let i = 0; i < (low ? 48 : 120); i++) R.box('marble',.12,.8,.12,{x:((i+.5)/(low ? 48 : 120)-.5)*W,y:7.45,z:f+1.3,skip:'ud'})
        cornice(R,W+.3,14.2,f+.9,{out:.5,step:.5,low}); R.shadeBy(W,.3,1.6,{y:13.9,z:f+.7})
        // The wall's broad windows, and the great one with its balcony.
        for (let i = 0; i < 6; i++) { const u = ((i+.5)/6-.5)*W; window(R,u,16,f,2.9,7,{kind:'ogee',wide:.42,out:.3,low}); if (!low) for (const s of [1,-1]) eye(R,u+s*.68,20,f+.1,.42,{inside:'lit'}) }
        surround(R,'marble',head(3.8,8.6,'ogee',low),0,16,f,.6,.5); fill(R,'lit',head(3.8,8.6,'ogee',low),0,16,f+.03); for (const x of [-.95,0,.95]) column(R,x,16,f+.2,4.6,.1,{low}); balustrade(R,0,16,f,5.6,{deep:1.5,low}); figure(R,'marble',0,25,f+.3,2.8,{low}); for (const s of [1,-1]) for (const y of [17,20.4]) figure(R,'marble',s*2.75,y,f+.35,2,{low})
        cornice(R,W+.2,27.5,f,{out:.6,step:.7,low})
        for (let i = 0; i <= 26; i++) { const x = (i/26-.5)*W, z = f-.1, t = i%2 ? 1.5 : 2.3; R.box('marble',.95,t*.6,.3,{x,y:27.5+t*.3,z}); R.face('marble',[[x-.6,27.5+t*.6,z+.15],[x+.6,27.5+t*.6,z+.15],[x,27.5+t*1.35,z]]); R.face('marble',[[x+.6,27.5+t*.6,z-.15],[x-.6,27.5+t*.6,z-.15],[x,27.5+t*1.35,z]]); if (i%2 === 0) R.ball('marble',.17,{x,y:27.6+t*1.42,z,sides:5,rows:4}) }
        for (const s of [1,-1]) { rod(R,'marble',[s*W/2,14.2,f],[s*W/2,27.4,f],.38,{sides:8}); R.box('marble',1.1,2.2,1.1,{x:s*W/2,y:28.6,z:f}); R.at(s*W/2,29.7,f,0,() => { for (let q = 0; q < 4; q++) R.at(0,0,0,q*Math.PI/2,() => R.face('marble',[[-.6,0,.6],[.6,0,.6],[0,2.6,0]])) }) }
      })
      // Rose and white, laid in lozenges.
      const m = low ? 20 : 34, S = W/m; for (const [c,q] of [[0xc4806a,.44],[0xf0e4d2,.2]]) R.dye(c,() => { for (let j = 0; j < 7; j++) for (let i = 0; i < m; i++) { const u = (i+.5+(j%2)*.5-m/2)*S, y = 15.6+j*1.7; if (Math.abs(u) > W/2-.7) continue; const a = S*q, b = 1.7*q, z = f+.012+(q < .3 ? .01 : 0); R.face('marble',[[u-a,y,z],[u,y-b,z],[u+a,y,z],[u,y+b,z]]) } })
      for (let i = 0; i < 12; i++) { const x = ((i+.5)/12-.5)*W; rod(R,'iron',[x,5.4,f+.75],[x,4.5,f+.75],.025,{sides:3}); R.ball('lamp',.22,{x,y:4.3,z:f+.75,sides:7,rows:5}) }
    })
  }
  R.at(0,0,0,Math.PI/2,() => { for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) R.dye(STONE,() => window(R,((j+.5)/9-.5)*d,2+i*6.2,w/2,1.5,3.2,{kind:'round',low:true})) })
  tiled(R,w-3,d-3,27.5,{rise:4,low:true,ends:''}); R.shade(.9)
}
function pillar(R,k,{low}) {
  R.dye(STONE,() => { for (const [a,y] of [[5.4,.25],[4.8,.75],[4.2,1.2]]) R.box('marble',a,.5,a,{y}) })
  R.dye(k ? 0x9c8a80 : 0xb08478,() => R.bar('marble',14.4,1,{axis:'y',y:8.7,sides:low ? 10 : 20,r2:.88,caps:false})); R.dye(STONE,() => { R.bar('marble',1.3,.95,{axis:'y',y:16.4,sides:12,r2:1.5}); R.box('marble',3.1,.7,3.1,{y:17.3}) })
  if (k) lion(R,0,17.6,0,1.3,low); else { figure(R,'marble',0,17.7,0,3.8,{low}); rod(R,'gold',[.8,17.7,.2],[.8,23,.2],.05,{sides:4}); R.ball('marble',.5,{x:-.2,y:17.9,z:.9,ry2:.3,sides:7,rows:4}) }
  R.shade(.8)
}

function salute(R,{low}) {
  const side = 2*21*Math.tan(Math.PI/8), o = {low}, n = low ? 16 : 32
  R.shadeBy(38,17,38,{y:10}); R.shadeBy(90,.1,90,{y:-.05})
  R.dye(STONE,() => {
    for (let i = 0; i < 7; i++) R.box('marble',60-i*.8,.22,60-i*.8,{y:.1+i*.2,skip:'d',tone:1-.03*(i%2)}); for (let i = 0; i < 7; i++) R.box('marble',46,.2,.45,{y:.1+i*.2,z:33-i*.45})
    R.bar('marble',17,22.7,{axis:'y',y:9.9,sides:8,a0:Math.PI/8,caps:true})
    for (let k = 0; k < 8; k++) {
      R.at(0,1.4,0,k*Math.PI/4,() => {
        const p = head(6.6,11.4,'round',low), gate = k === 0
        archwall(R,'marble',p,0,0,20.95,8.6,13,1.1); fill(R,gate ? 'beam' : 'lit',p,0,0,21.02,{tone:gate ? .8 : 1}); if (!gate) { for (const x of [-1.65,0,1.65]) R.box('white',.16,11,.14,{x,y:5.5,z:21.1,skip:'bud'}); for (let y = 1.6; y < 11; y += 1.6) R.box('white',6.4,.12,.12,{y,z:21.1,skip:'blr'}) } else for (const s of [1,-1]) for (let v = 0; v < 5; v++) R.box('beam',2.2,1.3,.12,{x:s*1.5,y:1.1+v*1.7,z:21.1,tone:1.6,skip:'b'})
        surround(R,'marble',p.slice(1,-1),0,0,22.05,.5,.2)
        for (const s of [1,-1]) { for (const u of [4.9,7]) { R.box('marble',1.6,1.8,1.6,{x:s*u,y:.9,z:22}); column(R,s*u,1.8,22,11.3,.52,{low}) } for (const y of [3,7.8]) { surround(R,'marble',head(1.1,2.6,'round',low),s*5.95,y,21,.2,.3); fill(R,'marble',head(1.1,2.6,'round',low),s*5.95,y,21.02,{tone:.5}); figure(R,'marble',s*5.95,y,21.4,2.1,{low}) } }
        R.box('marble',side*.95,1,2.2,{y:13.6,z:21.6}); cornice(R,side*.98,14.3,21.9,{out:1,step:.7,low}); R.shadeBy(side,.6,2.4,{y:14,z:21.8})
        // The pediment and its saints.
        R.face('marble',[[-6.2,14.3,22.2],[6.2,14.3,22.2],[0,18.1,22.2]],{tone:.9}); for (const s of [1,-1]) rod(R,'marble',[s*6.6,14.35,22.3],[0,18.3,22.3],.34,{sides:5}); eye(R,0,15.6,22.25,.75,{low}); for (const [x,y] of [[0,18.4],[-6.4,14.6],[6.4,14.6]]) figure(R,'marble',x,y,22,2.7,{low})
      })
      // The scrolls that hold the drum.
      R.at(0,1.4,0,k*Math.PI/4+Math.PI/8,() => { for (const s of [1.5,-1.5]) { for (const [r,q] of [[2.6,0],[1.9,.08],[1.2,.16]]) R.bar('marble',.9+q*2,r,{x:s,y:20.6,z:18.2,sides:low ? 10 : 20,tone:1-.12*(r < 2 ? 1 : 0)}); R.bar('marble',.95,1.5,{x:s,y:24.4,z:14.9,sides:low ? 8 : 16}); R.at(s,22.6,16.4,0,() => R.box('marble',.9,4.6,1.7),-.72) } figure(R,'marble',0,17.2,20.4,3,{low}) })
    }
    R.bar('marble',.8,23.2,{axis:'y',y:18.6,sides:8,a0:Math.PI/8}); R.bar('marble',11,14.4,{axis:'y',y:23.9,sides:n,caps:false}); R.shadeBy(20,11,20,{y:24})
    for (let i = 0; i < 16; i++) R.at(0,0,0,i*Math.PI/8,() => { window(R,0,21,14.35,1.9,6.2,{kind:'round',wide:.35,out:.35,lit:i%4 > 0,low}); if (!low) for (const s of [1,-1]) column(R,s*1.75,20.4,14.8,7.8,.2,{}) })
    R.bar('marble',.5,15.1,{axis:'y',y:28.8,sides:n}); R.bar('marble',.6,15.7,{axis:'y',y:29.4,sides:n}); R.bar('marble',.12,15.5,{axis:'y',y:30.7,sides:n}); if (!low) for (let i = 0; i < 90; i++) { const a = i*2*Math.PI/90; R.box('marble',.13,.95,.13,{x:Math.sin(a)*15.4,y:30.2,z:Math.cos(a)*15.4,ry:a,skip:'ud'}) }
  })
  domed(R,'lead',0,29.8,0,14.9,{ribs:16,rise:1.04,lantern:0,low})
  R.dye(STONE,() => { R.bar('marble',.5,3.6,{axis:'y',y:45.2,sides:16}); R.bar('marble',6.4,2.4,{axis:'y',y:48.6,sides:12}); for (let i = 0; i < 8; i++) R.at(0,0,0,i*Math.PI/4,() => { window(R,0,46.2,2.35,.95,4.2,{kind:'round',lit:true,low}); column(R,Math.sin(.39)*2.8,45.5,Math.cos(.39)*2.8,6,.2,{low}); R.at(0,52,0,.39,() => R.bar('marble',2,.22,{axis:'y',y:.8,z:2.7,sides:5,r2:.03})) }); R.bar('marble',.5,3.2,{axis:'y',y:51.8,sides:16}) })
  domed(R,'lead',0,52,0,2.6,{ribs:8,rise:1.1,lantern:.3,low}); figure(R,'gold',0,57.4,0,2.6,o)
  // The choir behind, its lesser dome, and two bell turrets.
  R.dye(STONE,() => {
    R.box('marble',24,15,14,{y:8.9,z:-26,skip:'d'}); R.bar('marble',5,7,{axis:'y',y:18.9,z:-26,sides:n}); R.at(0,0,-33,Math.PI,() => { for (const u of [-7,0,7]) window(R,u,5,0,2.2,7.4,{kind:'round',wide:.35,low}); cornice(R,24.4,16.4,0,{out:.7,low}) }); for (let i = 0; i < 10; i++) R.at(0,0,-26,i*Math.PI/5,() => window(R,0,17.6,6.95,1.1,2.8,{kind:'round',low}))
    for (const s of [1,-1]) R.at(s*13,0,-31,0,() => { R.box('marble',4.4,34,4.4,{y:17,skip:'d'}); for (let k = 0; k < 4; k++) R.at(0,0,0,k*Math.PI/2,() => { quoins(R,4.4,4.4,1,24,{low,front:true}); arcade(R,-2,2,26,2.2,6,2,{kind:'round',inside:'dark',out:.4,r:.16,low}); for (const y of [25.2,33.8]) R.box('marble',5.2,.45,.7,{y,z:2.4}); for (let v = 0; v < 3; v++) window(R,0,5+v*6.5,2.2,.8,2.2,{kind:'round',low}) }) })
  })
  domed(R,'lead',0,21.3,-26,7.2,{ribs:12,low,lantern:.2}); for (const s of [1,-1]) domed(R,'lead',s*13,34,-31,2.4,{ribs:8,low,lantern:.3})
  R.shade(.9)
}

// The Rialto's shops, up both sides of its steps, and its portico. The
// bridge runs along z here.
function rialto(R,{low}) {
  const up = z => 8.6*(1-(Math.abs(z)/29)**1.7)
  for (let z = -27; z < 27; z += 1.8) R.shadeBy(20,1,1.9,{y:up(z)-.6,z})
  for (const s of [1,-1]) for (const q of [1,-1]) for (let i = 0; i < 5; i++) {
    const z = q*(6+i*3.9), y = up(z)-.3, x = s*5.6
    R.at(x,y,z,0,() => {
      R.dye(STONE,() => R.box('marble',4.4,5.2,3.86,{y:2.6,skip:'ud'})); R.shadeBy(4.4,5.2,3.86,{y:2.6})
      for (const o of [1,-1]) R.at(o*2.2,0,0,o*Math.PI/2,() => {
        const p = head(2.7,3.9,'round',low), open = (i+s+o)%3
        R.dye(STONE,() => { archwall(R,'marble',p,0,.3,0,3.86,4.8,.28); surround(R,'marble',p.slice(1,-1),0,.3,.28,.24,.08); R.box('marble',3.9,.24,.6,{y:5.05,z:.3}) })
        fill(R,open ? 'lit' : 'beam',p,0,.3,.02); if (open) { R.box('beam',2.5,.9,.5,{y:.75,z:.35}); for (const v of [-.5,.5]) R.box('beam',.07,3,.07,{x:v,y:2.2,z:.08}); for (let g = 0; g < (low ? 4 : 10); g++) R.dye([0xc23b3b,0xe8c050,0x4a86b0,0xf0ece0,0x58905a][g%5],() => R.ball('paint',.12+.05*(g%3),{x:-1.05+g*.24,y:1.28,z:.34+.08*(g%2),sides:6,rows:4})); R.dye([0x9c3230,0x2f5a48,0xc08a3a][(i+q+3)%3],() => { const P = [[-1.7,3.1,1.35],[1.7,3.1,1.35],[1.7,3.9,.3],[-1.7,3.9,.3]]; R.face('cloth',P); R.face('cloth',P.slice().reverse(),{tone:.6}); R.face('cloth',[[-1.7,2.8,1.36],[1.7,2.8,1.36],[1.7,3.1,1.35],[-1.7,3.1,1.35]],{tone:.85}) }) }
        else for (const v of [-.9,-.45,0,.45,.9]) R.box('beam',.05,3.2,.05,{x:v,y:1.9,z:.05})
      })
      for (const o of [1,-1]) { const P = [[o*2.65,5.2,o*1.95],[o*2.65,5.2,-o*1.95],[0,6.7,-o*1.95],[0,6.7,o*1.95]]; R.face('pantile',P,{uvs:[[0,1],[1.3,1],[1.3,0],[0,0]]}); if (!low) for (let v = -1.8; v < 1.9; v += .25) R.at(o*2.6,5.24,v,0,() => R.bar('pantile',.34,.11,{sides:4,arc:Math.PI,a0:-Math.PI/2+Math.PI/2,rz:-o*.5})) }
      R.bar('pantile',3.9,.15,{axis:'z',y:6.72,sides:5})
    })
  }
  // The portico at its crown.
  R.dye(STONE,() => { for (const s of [1,-1]) R.at(s*5.6,8,0,s*Math.PI/2,() => {
    for (const e of [1,-1]) R.at(0,0,e*1.9,e < 0 ? Math.PI : 0,() => { archwall(R,'marble',head(4.6,6.2,'round',low),0,0,0,8,7.2,.5); surround(R,'marble',head(4.6,6.2,'round',low).slice(1,-1),0,0,.5,.35,.12); for (const u of [-3.3,3.3]) { R.box('marble',.9,.9,.5,{x:u,y:.45,z:.7}); column(R,u,.9,.8,6,.26,{low}) } cornice(R,8.2,8,.5,{out:.6,low}); R.box('marble',8.2,.8,.6,{y:7.6,z:.3}); R.face('marble',[[-4.3,8,.7],[4.3,8,.7],[0,10.2,.7]]); for (const u of [1,-1]) rod(R,'marble',[u*4.6,8.05,.8],[0,10.4,.8],.2,{sides:5}); eye(R,0,8.8,.72,.4,{low}) })
    for (const e of [1,-1]) R.box('marble',1.4,7.2,3.8,{x:e*3.3,y:3.6}); R.box('marble',8,1.6,3.8,{y:7.2})
    for (const e of [1,-1]) { const P = e > 0 ? [[4.8,7.9,2.8],[4.8,7.9,-2.8],[0,10.5,-2.8],[0,10.5,2.8]] : [[-4.8,7.9,-2.8],[-4.8,7.9,2.8],[0,10.5,2.8],[0,10.5,-2.8]]; R.face('pantile',P,{uvs:[[0,1.8],[1.9,1.8],[1.9,0],[0,0]]}) }
    figure(R,'marble',0,10.4,2.4,2,{low})
  }) })
  // Lamps along its steps.
  for (let i = -4; i <= 4; i++) for (const s of [1,-1]) { const z = i*6, y = up(z); rod(R,'iron',[s*9.6,y,z],[s*9.6,y+2.7,z],.05,{sides:5}); R.box('lamp',.3,.42,.3,{x:s*9.6,y:y+2.9,z}); R.box('iron',.4,.07,.4,{x:s*9.6,y:y+3.14,z}) }
  R.shade(.85)
}

// A parish church of the alleys with its brick bell tower: its front at -5.5.
export function parish(R,o) {
  const {low,plain} = o, w = 11, d = 9, f = d/2
  R.at(0,0,-10,0,() => {
    R.shadeBy(w,15,d,{y:7.5}); R.box('brick',w,15,d,{y:7.5,skip:'ud'})
    R.dye(STONE,() => {
      R.box('marble',w+.3,15,.35,{y:7.5,z:f+.1,skip:'d'}); R.face('marble',[[-w/2-.15,15,f+.27],[w/2+.15,15,f+.27],[0,19.1,f+.27]]); R.box('marble',w+.4,.7,.6,{y:.35,z:f+.2})
      const z = f+.28; if (plain) { fill(R,'beam',head(2.4,5,'round',true),0,.2,z+.02); disc(R,'lit',0,11.4,z,1.3,{sides:12}); return }
      surround(R,'marble',head(2.4,4.8,'round',low),0,.2,z,.4,.35); fill(R,'beam',head(2.4,4.8,'round',low),0,.2,z+.02); for (const s of [1,-1]) for (const y of [.9,2.1,3.2]) R.box('beam',.85,.85,.08,{x:s*.55,y,z:z+.05,tone:1.6,skip:'b'})
      for (const s of [1,-1]) { column(R,s*1.95,.2,z+.45,5.2,.22,{low}); for (const u of [3,4.9]) { R.box('marble',.8,13.6,.3,{x:s*u,y:7.2,z:z+.1,skip:'bud'}); R.box('marble',1.05,.5,.5,{x:s*u,y:13.9,z:z+.15}); R.box('marble',1.05,.9,.45,{x:s*u,y:.5,z:z+.15}) } window(R,s*3.95,4,z,.9,3.4,{kind:'round',low}); surround(R,'marble',head(1,2.4,'round',low),s*3.95,9.4,z,.2,.25); figure(R,'marble',s*3.95,9.4,z+.2,2,{low}); rod(R,'marble',[s*6,15.05,z+.15],[0,19.45,z+.15],.28,{sides:5}) }
      R.box('marble',5,.45,1,{y:5.7,z:z+.4}); R.face('marble',[[-2.5,5.95,z+.7],[2.5,5.95,z+.7],[0,7.3,z+.7]]); for (const s of [1,-1]) rod(R,'marble',[s*2.6,5.95,z+.7],[0,7.4,z+.7],.14,{sides:5})
      cornice(R,w+.4,15,z,{out:.6,low}); eye(R,0,11.2,z,1.45,{low,inside:'lit',wide:.28}); if (!low) for (let k = 0; k < 8; k++) R.at(0,11.2,z+.06,0,() => R.box('marble',.09,1.4,.08,{y:.7}),0,k*Math.PI/4); for (const [x,y] of [[0,19.3],[-5.5,15.3],[5.5,15.3]]) figure(R,'marble',x,y,z,2,{low})
    })
    for (const s of [1,-1]) { const P = s > 0 ? [[6.2,14.5,f+.6],[6.2,14.5,-f-.5],[0,19.2,-f-.5],[0,19.2,f+.6]] : [[-6.2,14.5,-f-.5],[-6.2,14.5,f+.6],[0,19.2,f+.6],[0,19.2,-f-.5]]; R.face('pantile',P,{uvs:[[0,2.6],[3.3,2.6],[3.3,0],[0,0]]}); R.dye(STONE,() => R.at(s*w/2,0,0,s*Math.PI/2,() => { for (const u of [-2.4,1.6]) window(R,u,7,0,1.3,4.4,{kind:'round',...o}) })) }
    const g = [[w/2,15,-f],[-w/2,15,-f],[0,19.1,-f]]; R.face('brick',g)
  })
  R.at(9.6,0,-10,0,() => campanile(R,5.2,38,o))
}

const draws = {square:(R,o) => {},wing,clock,tower,basilica,doge,pillar,salute,rialto}
export const monument = (R,what,args,o) => what === 'wing' ? wing(R,...args,o) : what === 'pillar' ? pillar(R,args[0],o) : draws[what](R,o)
