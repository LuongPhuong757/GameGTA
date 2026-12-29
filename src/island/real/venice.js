// Venice as it is shown: the houses of its alleys and the palaces on the
// Grand Canal, window by window, drawn quarter by quarter as the player
// comes near, and the same ones flat from further off. Where each stands
// is sights/lagoon.js's to say. Worker-safe but for show().
import {STREET} from '../water/kit.js'
import {plan,GREAT,X0,Z0} from '../sights/lagoon.js'
import {monument,parish} from './marco.js'
import {Real} from './build.js'
import {parts,around} from './parts.js'
import {STOREY} from '../rooms.js'
import {window,arcade,balustrade,cornice,tiled,quoins,column,eye,rod,surround,head,fill} from './masonry.js'

export const STUCCO = [0xd58c6c,0xe3a877,0xe8c188,0xd99a78,0xeedcb6,0xc67c66,0xe4b894,0xf0e2c4,0xd8b27a,0xdca48e], NOBLE = [0xeee2c8,0xd49078,0xe8c8a4,0xf2e9d6,0xdeb096,0xb0604c]
const SHUT = [0x2f5a3e,0x44705a,0x5b4030,0x3a5a68], TRIM = 0xe8dfcc, DOORS = [0x3d5a44,0x6b4630,0x4a3426,0x2f4654], CLOTHS = [0xf2ede2,0xb83a3c,0x4a80b0,0xe2be66,0xeae4d8,0x6f9a78]

function chimney(R,x,y,z,hue,{plain,low}) {
  R.dye(hue,() => {
    R.box('stucco',.72,2.6,.72,{x,y:y+1.1,z,skip:'ud'})
    R.bar('stucco',1.05,.36,{axis:'y',x,y:y+2.9,z,sides:plain ? 4 : 8,r2:.78,caps:!plain})
  })
  if (!plain) { R.box('pantile',.95,.1,.95,{x,y:y+2.38,z}); if (!low) R.bar('pantile',.16,.8,{axis:'y',x,y:y+3.48,z,sides:8,r2:.7}) }
}
// A house of the alleys, its front to +z.
function house(R,h,o) {
  const {w,d,floors,rise,k,ends} = h, {plain,low} = o, f = d/2, H = h.h, hue = STUCCO[Math.floor(R.rnd()*10)], shut = SHUT[Math.floor(R.rnd()*4)], skin = R.rnd(), wall = skin < .1 ? 'brick' : skin < .24 ? 'worn' : 'stucco', kind = ['flat','low','round','ogee','flat','low'][Math.floor(R.rnd()*6)]
  const top = 1+Math.floor(R.rnd()*2)*2.6, shop = !plain && R.rnd() < .22, old = wall === 'stucco' && R.rnd() < .5
  const paint = draw => wall === 'stucco' ? R.dye(hue,draw) : draw()
  // Over an open room (../rooms.js) it begins at the ceiling, its windows a
  // little higher, and has some on what was its back too.
  const foot = h.open ? STOREY : 0, up = h.open ? .5 : 0
  paint(() => R.box(wall,w,H-foot,d,{y:(H+foot)/2,skip:'ud'})); R.shadeBy(w,H,d,{y:H/2})
  if (old && !foot) for (const s of [1,-1]) if (s > 0 || plain) R.face('worn',[[-w/2,0,f+.012],[w/2,0,f+.012],[w/2,top+1.2,f+.012],[-w/2,top+.6,f+.012]])
  if (!foot) R.dye(0xb9ad9a,() => R.box('marble',w+.1,.55,d+.1,{y:.27,skip:'ud'}))
  const n = Math.max(2,Math.round(w/3)), at = Math.floor(R.rnd()*n)
  const row = (count,wide,z,door,full) => { for (let i = foot ? 1 : 0; i < floors; i++) for (let j = 0; j < count; j++) {
    const u = ((j+.5)/count-.5)*wide*.96, y = .95+i*rise+up
    if (i) { window(R,u,y+.1,z,.98,i === floors-1 ? 1.5 : 1.85,{kind,shut,flowers:!plain && R.rnd() < .13,...o}); continue }
    if (j === door) {
      R.dye(TRIM,() => plain ? R.box('marble',1.6,2.9,.1,{x:u,y:1.45,z:z+.03,skip:'b'}) : surround(R,'marble',head(1.15,2.55,'low',low),u,.08,z,.22,.18))
      R.dye(DOORS[k%4],() => { if (plain) return R.box('beam',1.15,2.5,.1,{x:u,y:1.25,z:z+.06,skip:'b',grain:'y'}); fill(R,'beam',head(1.15,2.55,'low',low),u,.08,z+.03); for (const s of [1,-1]) { R.box('beam',.5,2.25,.05,{x:u+s*.27,y:1.2,z:z+.05,grain:'y',skip:'b'}); if (!low) for (const v of [.65,1.6]) R.box('beam',.36,.72,.03,{x:u+s*.27,y:v,z:z+.085,grain:'y',skip:'b',tone:1.4}) } })
      if (!plain) { R.box('marble',1.8,.14,.45,{x:u,y:.07,z:z+.2,skip:'b'}); R.ball('gold',.045,{x:u+.09,y:1.15,z:z+.12,sides:5,rows:3}) }
      continue
    }
    if (shop && full && Math.abs(j-door) === 1) {
      // A shop: a wide lit window, its goods on a board, an awning over it.
      R.dye(TRIM,() => surround(R,'marble',head(2.1,2.2,'flat'),u,.6,z,.14,.14)); fill(R,'lit',head(2.1,2.2,'flat'),u,.6,z+.012); for (const v of [-.35,.35]) R.box('beam',.06,2.2,.06,{x:u+v,y:1.7,z:z+.04,skip:'b'})
      R.box('beam',2.3,.5,.16,{x:u,y:.35,z:z+.08}); const c = CLOTHS[1+k%3]
      for (let q = 0; q < 6; q++) R.dye(q%2 ? 0xf2ecdd : c,() => { const a = u-1.2+q*.4, b = a+.4, P = [[a,2.75,z+1.15],[b,2.75,z+1.15],[b,3.25,z+.05],[a,3.25,z+.05]]; R.face('cloth',P); R.face('cloth',P.slice().reverse(),{tone:.6}); R.face('cloth',[[a,2.5,z+1.16],[b,2.5,z+1.16],[b,2.75,z+1.15],[a,2.75,z+1.15]]) })
      continue
    }
    window(R,u,1.25,z,.82,1.3,{kind:'flat',grille:!plain,shut:null,...o})
  } }
  R.dye(TRIM,() => row(n,w,f,at,true))
  if (foot) R.at(0,0,0,Math.PI,() => R.dye(TRIM,() => row(n,w,f,-1,false)))
  ends.forEach((on,s) => { if (on) R.at(s ? w/2 : -w/2,0,0,s ? Math.PI/2 : -Math.PI/2,() => R.dye(TRIM,() => row(Math.max(2,Math.round(d/3.8)),d,0,-1,false))) })
  R.shadeBy(w+1,.1,d+1,{y:H+.05})
  tiled(R,w,d,H,{...o,ends:'f'+(ends[1] ? 'r' : '')+(ends[0] ? 'l' : ''),tone:.8+R.rnd()*.4})
  if (!plain) {
    if (k%2) R.dye(TRIM,() => cornice(R,w,H-.02,f,{out:.34,low})); else paint(() => cornice(R,w,H-.02,f,{mat:'stucco',out:.36,step:.8,low}))
    if (!low) for (const y of [1+rise,1+(floors-1)*rise]) if (k%3 === 0) R.dye(TRIM,() => R.box('marble',w,.14,.09,{y:y-.12,z:f+.04,skip:'b'}))
    rod(R,'copper',[w/2-.14,foot+.1,f+.09],[w/2-.14,H-.1,f+.09],.055,{sides:5}); if (!low) for (let y = 2+foot; y < H; y += 3) R.box('iron',.16,.05,.12,{x:w/2-.14,y,z:f+.07})
    R.bar('copper',w+.9,.09,{y:H-.02,z:f+.56,sides:4,arc:Math.PI,a0:Math.PI/2,caps:false})
  }
  if (R.rnd() < .6) chimney(R,(R.rnd()-.5)*w*.6,H+.5,-f*.35,hue,o)
  // A wooden deck over the roof, for the washing and the evening.
  if (R.rnd() < .12) {
    const D = 2.9
    if (plain) R.box('wood',4,.14,3.2,{y:H+D}); else {
      for (const x of [-1.8,1.8]) for (const z of [-1.4,1.4]) R.box('beam',.12,D+1.1,.12,{x,y:H+(D+1.1)/2+.2,z,grain:'y'})
      for (let q = 0; q < 10; q++) R.box('wood',4.1,.06,.3,{y:H+D,z:-1.44+q*.32})
      for (const s of [1,-1]) { for (const y of [.55,1.05]) { R.box('beam',4,.08,.08,{y:H+D+y,z:s*1.5}); R.box('beam',.08,.08,3,{x:s*1.9,y:H+D+y,grain:'z'}) } if (!low) { for (let x = -1.6; x < 1.7; x += .4) R.box('beam',.05,1,.05,{x,y:H+D+.55,z:s*1.5,grain:'y'}); rod(R,'beam',[s*1.8,H+.8,-1.4],[-s*1.8,H+D-.2,-1.4],.05,{sides:4}) } }
      R.card(0,0,H+D+.1,1.25,3,.6); R.card(3,-1.2,H+D,-1,1.4,1)
    }
  }
  if (h.lamp && !plain) { R.box('iron',.05,.05,.65,{x:w*.32,y:3.7,z:f+.32}); if (!low) rod(R,'iron',[w*.32,3.3,f+.05],[w*.32,3.68,f+.5],.02,{sides:4}); R.box('lamp',.24,.34,.24,{x:w*.32,y:3.38,z:f+.6}); R.box('iron',.32,.07,.32,{x:w*.32,y:3.6,z:f+.6}) }
}

// A palace on the canal at +z: its water gate, two loggias of pointed or
// round bays with balconies, single windows each side, tiles over all.
function palace(R,p,o) {
  const {w,d,h,k} = p, {plain,low} = o, f = d/2, T = h/4.1, hue = NOBLE[k%6], kind = k%3 === 1 ? 'round' : 'ogee', mid = w*.44, bays = Math.max(4,Math.round(mid/1.7)), skin = k%6 === 5 ? 'brick' : 'stucco'
  const side = {...o,shut:SHUT[k%4]}
  if (skin === 'brick') R.box(skin,w,h,d,{y:h/2,skip:'ud'}); else R.dye(hue,() => R.box(skin,w,h,d,{y:h/2,skip:'ud'}))
  R.shadeBy(w,h,d,{y:h/2}); R.shadeBy(w+1,.1,d+1,{y:h+.05})
  R.face('worn',[[-w/2,.4,f+.012],[w/2,.4,f+.012],[w/2,2.3,f+.012],[-w/2,3,f+.012]])
  R.dye(0x7c8468,() => R.box('marble',w+.12,1.4,.3,{y:-.5,z:f,skip:'bud'}))
  R.dye(TRIM,() => {
    R.box('marble',w+.14,.6,d+.14,{y:.3,skip:'ud'})
    if (!plain) quoins(R,w,d,.6,h-.6,{low,front:true})
    // The water gate, dark behind its bays, and steps down from it.
    arcade(R,-w*.17,w*.17,.12,f,T*.84,3,{kind:'round',inside:'dark',r:.2,...o})
    for (let i = 0; i < 3; i++) R.box('marble',w*.4-i*.4,.3,.5+i*.45,{y:-.05-i*.3,z:f+.6+i*.25,skip:'b',tone:1-.14*i})
    if (!plain && !low) for (let i = 0; i < 3; i++) for (let j = -3; j <= 3; j++) R.box('iron',.035,T*.5,.035,{x:(i-1)*w*.1133+j*.2,y:.3+T*.25,z:f+.1,skip:'udb'})
    for (let i = 1; i < 3; i++) {
      const y = i*T+.45
      if (!plain) R.box('marble',w+.06,.2,.16,{y:i*T+.1,z:f+.06,skip:'b'})
      arcade(R,-mid/2,mid/2,y,f,T*.86,bays,{kind,eyes:kind === 'ogee' && i === 1,...o}); balustrade(R,0,y,f+(plain ? 0 : .3),mid+.7,{deep:1.25,...o})
      for (const s of [1,-1]) for (const u of w > 17 ? [.3,.415] : [.355]) { window(R,s*u*w,y+.75,f,1.15,T*.6,{kind,wide:.2,out:.18,...o}); if (!plain && i === 1) balustrade(R,s*u*w,y+.5,f,1.7,{deep:.55,high:.7,...o}) }
      if (!plain && !low) for (const s of [1,-1]) { R.dye([0x9c5a4c,0x5c7a6a][i-1],() => eye(R,s*w*.255,y+T*.52,f,.26,{inside:'paint'})) }
    }
    for (const u of [-.4,-.24,-.08,.08,.24,.4]) window(R,u*w,3*T+.95,f,1,T*.44,{kind:kind === 'ogee' ? 'ogee' : 'low',...o})
    for (const s of [1,-1]) window(R,s*w*.34,1.6,f,1.05,1.6,{kind:'flat',grille:!plain,...o})
    for (const s of [1,-1]) R.at(s*w/2,0,0,s*Math.PI/2,() => { for (let i = 0; i < 4; i++) for (const u of [-.32,0,.32]) window(R,u*d,i*T+1.3,0,1,T*.42,{kind:i ? 'low' : 'flat',...side}) })
    R.at(0,0,-f,Math.PI,() => { for (let i = 0; i < 4; i++) for (const u of [-.32,0,.32]) window(R,u*w,i*T+1.3,0,1,T*.42,{kind:i ? 'low' : 'flat',...side}) })
    cornice(R,w+.2,h,f,{out:.5,...o}); if (!plain) for (const s of [1,-1]) R.at(s*w/2,0,0,s*Math.PI/2,() => cornice(R,d,h,0,{out:.4,low:true}))
  })
  tiled(R,w,d,h+.02,{rise:2.4,over:.65,...o}); for (const s of [1,-1]) chimney(R,s*w*.33,h+.7,-f*.3,hue,o)
  // Mooring poles in the family's colours.
  const c = [0xb5282e,0x2456a0,0xd9a02a][k%3]
  for (const u of [-.3,-.2,.2,.3]) R.at(u*w,-6,f+4.2,.1,() => { if (plain) return R.dye(c,() => R.bar('paint',7,.15,{axis:'y',y:3.5,sides:5})); for (let i = 0; i < 9; i++) R.dye(i%2 ? c : 0xf4efe4,() => R.bar('paint',i ? .55 : 2.4,.15,{axis:'y',y:i ? 2.4+(i-.5)*.55 : 1.2,sides:7,caps:false})); R.ball('gold',.2,{y:7,sides:7,rows:5}) },u*.1)
  if (!plain) for (const s of [1,-1]) { R.box('iron',.05,.05,.7,{x:s*w*.21,y:3.75,z:f+.35}); R.box('lamp',.3,.45,.3,{x:s*w*.21,y:3.4,z:f+.66}); R.box('iron',.4,.08,.4,{x:s*w*.21,y:3.68,z:f+.66}) }
}
// Washing over an alley: sheets and shirts pegged to a line.
function washing(R,[u,y,v],k) {
  R.at(X0+u,STREET+y,Z0+v,0,() => {
    rod(R,'iron',[0,0,-1.65],[0,0,1.65],.012,{sides:3})
    for (let i = 0; i < 4; i++) R.dye(CLOTHS[(i+k)%6],() => {
      const z0 = -1.3+i*.68, w = .5+R.rnd()*.1, l = .7+R.rnd()*.5, b = (R.rnd()-.5)*.3, P = [[0,0],[b*.4,-l*.5],[b,-l]]
      for (let j = 0; j < 2; j++) { const [x0,y0] = P[j], [x1,y1] = P[j+1], q = [[x1,y1,z0+w],[x1,y1,z0],[x0,y0,z0],[x0,y0,z0+w]]; R.face('cloth',q); R.face('cloth',q.slice().reverse()) }
    })
  })
}

// What a worker is asked for: one of the great buildings in full, or a
// quarter, in full or flat.
export function quarter({k,plain = false,low = false}) {
  const g = GREAT.find(g => g.name === k)
  if (g) { const R = new Real(4001+g.u); R.at(X0+g.u,STREET,Z0+g.v,g.yaw,() => monument(R,g.what,g.args,{low})); return R.geometry() }
  const R = new Real(1201+k*17), q = plan().quarters[k], o = {plain,low}, all = [...q.houses,...q.palaces], stand = (h,draw) => R.at(X0+h.u,STREET,Z0+h.v,h.yaw,draw)
  for (const h of all) {
    // The same house near and far: each has its own numbers.
    R.seed = 90001+h.k*7919
    if (!plain) for (const n of all) if (n !== h && Math.abs(n.u-h.u) < 22 && Math.abs(n.v-h.v) < 22) stand(n,() => R.shadeBy(n.w,n.h,n.d,{y:n.h/2}))
    stand(h,() => { R.shadeBy(h.w+9,.1,h.d+9,{y:-.05}); h.floors ? house(R,h,o) : palace(R,h,o) })
    if (!plain) R.shade(.9); else { R.occ = []; R.from = R.n }
  }
  for (const c of q.churches) { R.at(X0+c.u,STREET,Z0+c.v,c.yaw,() => { R.shadeBy(40,.1,40,{y:-.05}); parish(R,o) }); if (!plain) R.shade(.9); else { R.occ = []; R.from = R.n } }
  if (!plain) { q.lines.forEach((l,i) => washing(R,l,i)); R.occ = []; R.from = R.n }
  return R.geometry()
}

// Its quarters, flat within `reach` of the city's middle, full within a
// stone's throw of each; its great buildings from further.
export function show(ctx,paint,{centre,reach,make}) {
  const low = !!ctx.low, NEAR = low ? 45 : 85, FAR = low ? 90 : 190
  return parts(ctx,paint,{title:'Venice',centre,reach,maker:'quarter',make,list:[
    ...plan().quarters.map((q,k) => ({name:'quarter '+k,box:q.box,near:NEAR,full:{k,low},plain:{k,plain:true}})),
    ...GREAT.map(g => ({name:g.name,box:around(X0+g.u,Z0+g.v,g.r),near:FAR,full:{k:g.name,low},plain:{grand:g.name}}))
  ]})
}
