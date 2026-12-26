// Swiss houses, stick by stick: log walls on a rendered ground floor,
// balconies with turned rails and flowers, shingled roofs on rafters; the
// church; and what stands about in the lane. Each is drawn round its own
// middle on the ground, its front to +z. Worker-safe.
import {PLAIN} from './build.js'

// low: a phone's share of the small parts.
const plank = (R,mat,w,h,d,o) => R.box(mat,w,h,d,o)
export function pane(R,x,y,z,w,h,{shut = true,lit = R.rnd() < .6,flowers = false,low = false} = {}) {
  const f = .075, q = z-.05
  R.face(lit ? 'lit' : 'glass',[[x-w/2,y-h/2,q],[x+w/2,y-h/2,q],[x+w/2,y+h/2,q],[x-w/2,y+h/2,q]])
  for (const s of [1,-1]) {
    R.box('white',f,h+f,.12,{x:x+s*w/2,y,z,skip:'b'}); R.box('white',w+f,f,.12,{x,y:y+s*h/2,z,skip:'b'})
    if (!low) R.face('cloth',[[x+s*w*.36-w*.12,y-h*.47,z-.03],[x+s*w*.36+w*.12,y-h*.47,z-.03],[x+s*w*.36+w*(s > 0 ? .12 : .04),y+h*.47,z-.03],[x+s*w*.36-w*(s > 0 ? .04 : .12),y+h*.47,z-.03]],{tone:.8})
  }
  R.box('white',.05,h,.07,{x,y,z:z-.01,skip:'bud'})
  if (!low) for (const k of [-.17,.17]) R.box('white',w,.035,.06,{x,y:y+k*h,z:z-.01,skip:'blr'})
  plank(R,'beam',w+.42,.1,.3,{x,y:y-h/2-.1,z:z+.08,skip:'b'}); plank(R,'beam',w+.42,.13,.18,{x,y:y+h/2+.12,z:z+.04,skip:'b'})
  if (shut) for (const s of [1,-1]) R.at(x+s*(w/2+.09),y,z+.07,-s*.16,() => {
    const o = s*w*.25
    R.box('green',w*.48,h+.06,.045,{x:o,grain:'y',tone:1.3})
    if (!low) for (const k of [-.36,0,.36]) R.box('green',w*.44,.08,.03,{x:o,y:k*h,z:.035,skip:'b',tone:1.7})
  })
  if (flowers) box(R,x,y-h/2-.2,z+.32,w+.2)
}
// A flower box, and what grows over its rim.
export function box(R,x,y,z,l) {
  R.box('beam',l,.24,.26,{x,y,z})
  for (const [k,o] of [[0,.02],[1,.13]]) R.card((k+Math.floor(R.rnd()*2))%2,x,y+.04-k*.08,z+o,l+.1,.52-k*.06,{lean:.05+k*.12,tone:1.05-k*.05+R.rnd()*.1})
}
// One turned baluster, cut from a board: its outline's half widths going up.
const TURN = [[0,.075],[.2,.075],[.3,.03],[.4,.075],[.52,.075],[.63,.03],[.74,.075],[.88,.075]]
function baluster(R,x,y,z,low) {
  if (low) return R.box('wood',.12,.88,.035,{x,y:y+.44,z,grain:'y',skip:'ud'})
  const tone = .85+R.rnd()*.35
  for (let i = 0; i+1 < TURN.length; i++) {
    const [a,p] = TURN[i], [b,q] = TURN[i+1], f = z+.0175
    R.face('wood',[[x-p,y+a,f],[x+p,y+a,f],[x+q,y+b,f],[x-q,y+b,f]],{grain:'y',tone}); R.face('wood',[[x+p,y+a,z-.0175],[x-p,y+a,z-.0175],[x-q,y+b,z-.0175],[x+q,y+b,z-.0175]],{grain:'y',tone})
  }
}
export function balcony(R,wide,y,f,{deep = 1.25,flowers = true,low = false} = {}) {
  const floor = low ? 1 : 5
  for (let q = 0; q < floor; q++) R.box('beam',wide,.06,deep/floor-.012,{y,z:f+.02+(q+.5)*deep/floor})
  R.shadeBy(wide,.08,deep,{y,z:f+deep/2})
  for (let u = -wide/2+.3; u <= wide/2; u += (wide-.6)/4) { R.box('beam',.17,.2,deep+.2,{x:u,y:y-.13,z:f+deep/2,grain:'z'}); if (!low) R.box('beam',.14,.14,1.15,{x:u,y:y-.55,z:f+.42,rx:-.8,grain:'z'}) }
  const gap = low ? .3 : .2
  for (let u = -wide/2+.14; u < wide/2-.05; u += gap) baluster(R,u,y+.05,f+deep-.06,low)
  for (const s of [1,-1]) {
    R.at(s*(wide/2-.02),0,f+deep/2,s*Math.PI/2,() => { for (let v = -deep/2+.12; v < deep/2; v += gap) baluster(R,v,y+.05,0,low) })
    R.box('beam',.17,.1,deep,{x:s*wide/2,y:y+.97,z:f+deep/2,grain:'z'}); R.box('beam',.17,1.08,.17,{x:s*(wide/2-.02),y:y+.54,z:f+deep-.06,grain:'y'})
  }
  R.box('beam',wide+.16,.1,.17,{y:y+.97,z:f+deep-.04})
  if (flowers) box(R,0,y+.86,f+deep+.17,wide-.5)
}
// A roof of two slopes over a house w by d with its walls up to `wall`:
// boards, rafters, and shingles laid course on course. The ridge along z.
export const SLOPE = .58
export function shingled(R,w,d,wall,{over = 1.15,out = 1.7,slope = SLOPE,low = false,row = low ? .62 : .34,wide = low ? .7 : .3} = {}) {
  const rise = w/2*slope, f = d/2, run = w/2+over, len = Math.hypot(run,run*slope), tilt = Math.atan(slope), ridge = wall+rise+.18
  for (const s of [1,-1]) {
    const at = (t,up = 0) => [s*(t*Math.cos(tilt)+up*Math.sin(tilt)),ridge-t*Math.sin(tilt)+up*Math.cos(tilt)]
    { const [x,y] = at(len/2,-.02), o = {x,y,rz:-s*tilt}; R.box('beam',len,.06,d+2*out,{...o,tone:.8}); R.shadeBy(len,.1,d+2*out,o) }
    for (let v = -f-out+.12; v <= f+out; v += low ? 1.56 : .78) { const [x,y] = at(len/2,-.14); R.box('beam',len-.06,.17,.12,{x,y,z:v,rz:-s*tilt,skip:'u'}) }
    // Only what shows of a shingle: its top, its butt and one edge.
    for (let i = 0; i < len/row; i++) for (let v = -f-out; v < f+out-.05;) {
      const b = Math.min(f+out-v,wide*(.65+R.rnd()*.7)), t1 = len-i*row+.03+(R.rnd()-.5)*.03, t0 = Math.max(.02,t1-row-.09), up = .055+R.rnd()*.02, tone = .55+R.rnd()*.8
      const [x1,y1] = at(t1,up), [x0,y0] = at(t0,.028), [x2,y2] = at(t1,up-.05), z0 = v+.006, z1 = v+b-.006
      const top = [[x1,y1,z1],[x1,y1,z0],[x0,y0,z0],[x0,y0,z1]], butt = [[x2,y2,z1],[x2,y2,z0],[x1,y1,z0],[x1,y1,z1]]
      R.face('roof',s > 0 ? top : top.reverse(),{tone}); R.face('roof',s > 0 ? butt : butt.reverse(),{tone:tone*.6})
      v += b
    }
    { const [x,y] = at(len/2,-.06); for (const q of [1,-1]) R.box('beam',len+.1,.34,.07,{x,y,z:q*(f+out+.02),rz:-s*tilt,tone:1.25}) }
    for (let i = 0; i < 3; i++) { const [x,y] = at(1.3+i*(len-2)/2.1,-.34); R.box('beam',.24,.26,d+2*out-.5,{x,y,grain:'z'}); if (!low) for (const q of [1,-1]) R.box('beam',.16,.17,1.5,{x,y:y-.62,z:q*(f+.55),rx:q*.72,grain:'z'}) }
  }
  R.box('beam',.42,.09,d+2*out,{y:ridge+.1,grain:'z'})
  return ridge
}
// The gable under it, boarded upright, front and back.
export function boarded(R,w,d,wall,{slope = SLOPE,mat = 'wood',low = false} = {}) {
  const rise = w/2*slope, step = low ? .6 : .26
  for (const s of [1,-1]) for (let u = -w/2+step/2; u < w/2; u += step) {
    const h = l => rise-Math.abs(l)*slope+.12, a = u-step/2+.006, b = u+step/2-.006, z = s*(d/2+R.rnd()*.02), q = [[a,wall-.05,z],[b,wall-.05,z],[b,wall+Math.max(0,h(b)),z],[a,wall+Math.max(0,h(a)),z]]
    R.face(mat,s > 0 ? q : [q[1],q[0],q[3],q[2]],{grain:'y',tone:.72+R.rnd()*.35})
  }
}
// Walls of logs laid up between y0 and y1, their ends crossing.
export function logged(R,w,d,y0,y1,{low = false} = {}) {
  const r = low ? .24 : .16, n = Math.floor((y1-y0)/(2*r*.93)), sides = low ? 3 : 5
  R.box('beam',w+.1,.24,d+.1,{y:y0+.02}); R.box('wood',w-.3,y1-y0,d-.3,{y:(y1+y0)/2,tone:.35,skip:'ud'})
  R.shadeBy(w-.1,y1-y0,d-.1,{y:(y1+y0)/2})
  for (let i = 0; i < n; i++) {
    const y = y0+.26+i*2*r*.93, tone = .82+R.rnd()*.32
    for (const s of [1,-1]) {
      // Half round, turned out.
      R.bar('wood',w+.62,r,{y,z:s*(d/2-.12),tone,sides,arc:Math.PI+.4,a0:s > 0 ? -.2 : Math.PI-.2})
      R.at(s*(w/2-.12),y+r*.9,0,Math.PI/2,() => R.bar('wood',d+.62,r,{tone,sides,arc:Math.PI+.4,a0:s > 0 ? -.2 : Math.PI-.2}))
    }
  }
}
export const HOUSES = [{w:12,d:11.5,floors:2},{w:11,d:11,floors:1},{w:12.6,d:12,floors:2,low1:true}]
export const BASE = 3.1, TALL = 2.75
export const wallOf = o => BASE+TALL*o.floors
export function chalet(R,{w,d,floors},{low = false} = {}) {
  const wall = wallOf({floors}), rise = w/2*SLOPE, f = d/2, o = {low}
  R.box('plaster',w,BASE,d,{y:BASE/2,skip:'ud'}); R.box('stone',w+.16,.75,d+.16,{y:.375,skip:'d'}); R.shadeBy(w,BASE,d,{y:BASE/2}); R.shadeBy(40,.1,40,{y:-.06})
  for (const s of [1,-1]) for (const e of [1,-1]) for (let i = 0; i < 6; i++) R.box('stone',.52-.16*(i%2),.36,.4,{x:s*(w/2-.2+.08*(i%2)),y:.93+i*.365,z:e*(f-.13)})
  logged(R,w,d,BASE,wall,o); boarded(R,w,d-.1,wall,o)
  const ridge = shingled(R,w,d,wall,o)
  R.at(-w*.2,0,-d*.12,0,() => { R.box('stone',.95,1.9,.95,{y:ridge-.25,skip:'d'}); R.box('plaster',1.12,.12,1.12,{y:ridge+.74}); for (const a of [1,-1]) for (const b of [1,-1]) R.box('stone',.16,.36,.16,{x:a*.38,z:b*.38,y:ridge+.95}); R.box('stone',1.2,.1,1.2,{y:ridge+1.18}) })
  for (let i = 0; i < floors; i++) {
    const y = BASE+.12+i*TALL, wide = i ? w*.74 : w+.5
    balcony(R,wide,y,f,o)
    const m = i ? 2 : 3
    for (let q = 0; q < m; q++) {
      const u = (q-(m-1)/2)*w*.3
      if (q === 1 && !i) { R.box('beam',1.05,2.1,.1,{x:u,y:y+1.1,z:f+.05,grain:'y',skip:'b'}); pane(R,u,y+1.45,f+.13,.66,.95,{shut:false,...o}) } else pane(R,u,y+1.45,f+.08,1.05,1.25,o)
    }
  }
  pane(R,0,wall+rise*.42,f+.05,.8,.85,{shut:false,...o})
  // The door, and the windows round the house.
  R.box('stone',1.72,2.52,.2,{y:1.26,z:f+.02,skip:'b'}); R.box('green',1.2,2.2,.1,{y:1.12,z:f+.11,grain:'y',skip:'b'}); pane(R,0,1.68,f+.18,.62,.62,{shut:false,lit:true,...o}); R.ball('iron',.05,{x:.44,y:1.05,z:f+.2,sides:6,rows:4}); R.box('stone',2,.16,.8,{y:.08,z:f+.45})
  for (const s of [1,-1]) pane(R,s*w*.31,1.8,f+.04,1.2,1.15,{flowers:true,...o})
  for (const s of [1,-1]) R.at(0,0,0,s*Math.PI/2,() => { for (const v of [-.25,.2]) for (let i = 0; i <= floors; i++) pane(R,v*d,i ? BASE+1.5+(i-1)*TALL : 1.8,w/2+.06,1,1.15,o) })
  R.at(0,0,0,Math.PI,() => { for (const v of [-.3,0,.3]) for (let i = 0; i <= floors; i++) pane(R,v*w,i ? BASE+1.5+(i-1)*TALL : 1.8,f+.06,1,1.15,o); balcony(R,w*.6,BASE+.12,f,{flowers:false,...o}) })
  barrel(R,-1.5,0,f+.6); R.box('beam',1.1,.5,.42,{x:w*.32,y:.25,z:f+.5}); R.card(0,w*.32,.4,f+.5,1.1,.5,{lean:.05}); R.card(1,w*.32,.36,f+.62,1.1,.45,{lean:.14})
  // Logs split for the winter, along one side.
  for (let i = 0; i < (low ? 10 : 44); i++) { const c = i%11, r = Math.floor(i/11); R.at(w/2+.5,.17+r*.27,-d*.1+(c-5)*.29+(r%2)*.14,0,() => R.bar('wood',.7,.13+R.rnd()*.02,{sides:5,tone:.8+R.rnd()*.5})) }
  R.shade()
}
// The cable cars' station: a hall of logs with its front all glass.
export const STATION = {w:17,d:13,wall:9}
export function station(R,{low = false} = {}) {
  const {w,d,wall} = STATION, f = d/2, o = {low}
  R.shadeBy(60,.1,60,{y:-.06}); R.box('stone',w+.2,1.5,d+.2,{y:.75}); logged(R,w,d,1.5,wall,o); boarded(R,w,d-.1,wall,o); shingled(R,w,d,wall,{...o,out:1.6})
  for (let i = 0; i < 5; i++) { const u = (i-2)*2.75; if (i === 2) continue; pane(R,u,3.6,f+.1,2.1,3,{shut:false,lit:true,...o}); pane(R,u,7.2,f+.1,1.5,1.4,o) }
  R.box('stone',3,3.6,.24,{y:1.8,z:f+.05}); for (const s of [1,-1]) R.box('green',1.2,3,.14,{x:s*.62,y:1.55,z:f+.2,grain:'y'})
  R.box('beam',7.5,1.1,.14,{y:5.35,z:f+.22}); R.box('white',7.1,.75,.05,{y:5.35,z:f+.31}); R.box('red',.9,.6,.03,{x:-2.9,y:5.35,z:f+.35}); R.box('white',.42,.13,.05,{x:-2.9,y:5.35,z:f+.36}); R.box('white',.13,.42,.05,{x:-2.9,y:5.35,z:f+.36})
  // A cabin drawn on the board, and its rope.
  R.box('iron',4.6,.04,.03,{x:.6,y:5.6,z:f+.35,rz:.03}); for (const u of [-.9,.6,2.1]) R.box('red',.5,.3,.04,{x:u,y:5.28,z:f+.35})
  balcony(R,w*.6,6.05,f,o)
  for (const s of [1,-1]) R.at(0,0,0,s*Math.PI/2,() => { for (const v of [-.3,0,.3]) for (const y of [3.6,7]) pane(R,v*d,y,w/2+.06,1.2,1.4,o) })
  R.at(0,0,0,Math.PI,() => { for (const v of [-.32,-.1,.1,.32]) for (const y of [3.6,7]) pane(R,v*w,y,f+.06,1.2,1.4,o) })
  R.shade()
}
// The same house from further off: its walls, roof and windows flat.
export function plainChalet(R,{w,d,floors}) {
  const wall = wallOf({floors}), rise = w/2*SLOPE, f = d/2, run = w/2+1.15, ridge = wall+rise+.2, e = ridge-run*SLOPE, D = f+1.7
  R.box('plaster',w,BASE,d,{y:BASE/2,skip:'ud'}); R.box('wood',w+.1,wall-BASE,d+.1,{y:(wall+BASE)/2,skip:'ud'})
  for (const s of [1,-1]) {
    const z = s*(f+.02), g = [[-w/2,wall,z],[w/2,wall,z],[0,wall+rise,z]]; R.face('wood',s > 0 ? g : [g[1],g[0],g[2]],{tone:.85})
    const q = [[s*run,e,D],[s*run,e,-D],[0,ridge,-D],[0,ridge,D]]; R.face('roof',s > 0 ? q : q.slice().reverse(),{tone:.95}); const u = q.map(([x,y,v]) => [x,y-.2,v]); R.face('beam',s > 0 ? u.reverse() : u,{tone:.4})
    for (const v of [1,-1]) R.box('beam',Math.hypot(run,run*SLOPE)+.1,.34,.08,{x:s*run/2,y:(e+ridge)/2-.05,z:v*D,rz:-s*Math.atan(SLOPE),tone:1.25})
  }
  for (let i = 0; i < floors; i++) { const y = BASE+.12+i*TALL, wide = i ? w*.74 : w+.5; R.box('beam',wide,.16,1.25,{y,z:f+.62}); R.box('wood',wide,.9,.08,{y:y+.5,z:f+1.2,tone:.8}); R.card(0,0,y+.86,f+1.42,wide-.5,.5,{lean:.08}) }
  const hole = (u,y,w2,h) => { R.box('white',w2+.16,h+.16,.06,{x:u,y,skip:'b'}); R.face(R.rnd() < .6 ? 'lit' : 'glass',[[u-w2/2,y-h/2,.04],[u+w2/2,y-h/2,.04],[u+w2/2,y+h/2,.04],[u-w2/2,y+h/2,.04]]); for (const s of [1,-1]) R.box('green',w2*.48,h,.05,{x:u+s*w2*.78,y,skip:'b',grain:'y',tone:1.3}) }
  const rows = (z,ry,span,list) => R.at(0,0,0,ry,() => R.at(0,0,z,0,() => { for (let i = 0; i <= floors; i++) for (const u of list) hole(u*span,i ? BASE+1.5+(i-1)*TALL : 1.8,1,1.15) }))
  rows(f+.1,0,w,[-.3,.3]); rows(f+.1,Math.PI,w,[-.3,0,.3]); rows(w/2+.1,Math.PI/2,d,[-.25,.2]); rows(w/2+.1,-Math.PI/2,d,[-.25,.2])
  R.box('green',1.2,2.2,.1,{y:1.12,z:f+.05,grain:'y'}); R.box('stone',.95,2.2,.95,{x:-w*.2,z:-d*.12,y:ridge})
  R.shadeBy(w+2.3,.2,d+3.4,{y:wall+.2}); R.shade(.6)
}

export const NAVE = {w:11,d:20,wall:10}, TOWER = {w:6.8,h:30,spire:24}
export function church(R,{low = false} = {}) {
  const {w,d,wall} = NAVE, H = TOWER.h, W = TOWER.w, half = W/2, o = {low}
  R.shadeBy(60,.1,60,{y:-.06})
  R.at(0,0,-9,0,() => {
    R.box('plaster',w,wall,d,{y:wall/2,skip:'ud'}); R.box('stone',w+.24,1.1,d+.24,{y:.55}); R.box('stone',w+.3,.3,d+.3,{y:wall-.2}); R.shadeBy(w,wall,d,{y:wall/2})
    shingled(R,w,d,wall,{over:.8,out:.7,slope:.95,...o}); boarded(R,w,d,wall,{slope:.95,mat:'plaster',...o})
    for (const s of [1,-1]) {
      for (const e of [1,-1]) for (let i = 0; i < 20; i++) R.box('stone',.7-.2*(i%2),.46,.7-.2*((i+1)%2),{x:s*(w/2-.22),z:e*(d/2-.22),y:1.3+i*.48})
      R.at(0,0,0,s*Math.PI/2,() => { for (let i = 0; i < 4; i++) { const u = -7.2+i*4.8; arched(R,u,5.2,w/2+.05,1.3,4.4,o); if (i < 3) { R.box('stone',.8,6.4,.9,{x:u+2.4,y:3.2,z:w/2+.4}); R.box('roof',.96,.14,1.2,{x:u+2.4,y:6.6,z:w/2+.4,rx:.5}) } } })
    }
  })
  R.at(0,0,4,0,() => {
    R.box('plaster',W,H,W,{y:H/2,skip:'ud'}); R.box('stone',W+.3,1.5,W+.3,{y:.75}); R.shadeBy(W,H,W,{y:H/2})
    for (const a of [1,-1]) for (const b of [1,-1]) for (let i = 0; i < 56; i++) R.box('stone',.76-.2*(i%2),.46,.76-.2*((i+1)%2),{x:a*(half-.3),z:b*(half-.3),y:1.75+i*.5})
    for (const y of [10.4,19.6,H]) { R.box('stone',W+.6,.36,W+.6,{y}); R.shadeBy(W+.6,.36,W+.6,{y}) }
    for (let q = 0; q < 4; q++) R.at(0,0,0,q*Math.PI/2,() => {
      const disc = (r,t,m,z) => R.at(0,16,z,-Math.PI/2,() => R.bar(m,t,r,{sides:32}))
      disc(1.85,.16,'beam',half+.05); disc(1.65,.2,'white',half+.07)
      for (let i = 0; i < 12; i++) { const a = i*Math.PI/6; R.box('iron',i%3 ? .07 : .12,.28,.04,{x:Math.sin(a)*1.38,y:16+Math.cos(a)*1.38,z:half+.19,rz:-a}) }
      R.box('iron',.11,1.2,.05,{x:.26,y:16.48,z:half+.2,rz:-.5}); R.box('iron',.14,.85,.05,{x:-.36,y:15.83,z:half+.2,rz:1.15})
      for (const s of [1,-1]) { R.box('stone',1.6,3.6,.16,{x:s*1.35,y:24.6,z:half+.02,skip:'b'}); R.box('beam',1.25,3.2,.12,{x:s*1.35,y:24.6,z:half+.06,grain:'y',tone:.4}); for (let i = 0; i < 11; i++) R.box('green',1.2,.18,.12,{x:s*1.35,y:23.2+i*.28,z:half+.16,rx:.5,tone:1.2}) }
      arched(R,0,12.8-.2,half+.04,1,1.6,o); if (q) arched(R,0,5.6,half+.04,1.1,2.6,o)
    })
    R.box('green',2,3.2,.14,{y:1.62,z:half+.16,grain:'y'}); R.box('stone',2.7,3.8,.2,{y:1.9,z:half+.08}); for (let i = 0; i < 3; i++) R.box('stone',3.6-i*.4,.18,1.6-i*.4,{y:.09+i*.18,z:half+.9-i*.15})
    // The spire: a skirt, then steep to its point, all shingle.
    const rows = low ? 34 : 62, size = TOWER.spire/rows
    for (let i = 0; i < rows; i++) {
      const r = t => (half+.75)*(1-t)*(1-.42*Math.sin(Math.min(1,t*1.25)*Math.PI))+.04, t0 = i/rows, t1 = Math.min(1,(i+1.25)/rows), a = r(t0), b = r(t1), y0 = H+.2+t0*TOWER.spire, y1 = H+.2+t1*TOWER.spire
      for (let q = 0; q < 4; q++) R.at(0,0,0,q*Math.PI/2,() => { for (let u = -1; u < .995;) { const v = Math.min(1,u+(.34+R.rnd()*.3)/a*(low ? 1.6 : 1)), g = .02/a; R.face('roof',[[(u+g)*a,y0,a+.05],[(v-g)*a,y0,a+.05],[(v-g)*b,y1,b],[(u+g)*b,y1,b]],{tone:.5+R.rnd()*.6}); u = v } })
      if (!i) R.box('beam',2*a,.3,2*a,{y:y0-.12})
    }
    const top = H+TOWER.spire; R.ball('iron',.34,{y:top+.4}); R.box('iron',.12,2.2,.12,{y:top+1.6}); R.box('iron',1.1,.12,.12,{y:top+2})
  })
  R.shade()
}
function arched(R,x,y,z,w,h,{low}) {
  const n = low ? 6 : 10, top = y+h/2, rim = [[x+w/2,y-h/2,z],[x+w/2,top,z]]
  for (let i = 1; i < n; i++) { const a = i*Math.PI/n; rim.push([x+Math.cos(a)*w/2,top+Math.sin(a)*w/2,z]) }
  rim.push([x-w/2,top,z],[x-w/2,y-h/2,z])
  for (let i = 1; i+1 < rim.length; i++) R.face('lit',[rim[0],rim[i],rim[i+1]],{tone:.8})
  // Leaded, in a surround of cut stone.
  for (let i = 0; i+1 < rim.length; i++) { const [a,b] = [rim[i],rim[i+1]], l = Math.hypot(b[0]-a[0],b[1]-a[1]); R.box('stone',l+.06,.24,.22,{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,z:z+.03,rz:Math.atan2(b[1]-a[1],b[0]-a[0]),skip:'b',tone:1.4}) }
  R.box('stone',w+.6,.2,.4,{x,y:y-h/2-.1,z:z+.1,tone:1.4}); R.box('iron',.05,h+w/2-.1,.04,{x,y:y+w/4,z:z+.03}); for (let v = y-h/2+.5; v < top; v += .55) R.box('iron',w,.04,.04,{x,y:v,z:z+.03})
}

// What stands about.
export function barrel(R,x,y,z) {
  R.at(x,y,z,R.rnd()*6,() => { for (const [a,b,p,q] of [[0,.3,.3,.37],[.3,.62,.37,.37],[.62,.92,.37,.3]]) R.bar('wood',b-a,p,{axis:'y',y:(a+b)/2,r2:q,sides:12,caps:b > .9,tone:.8}); for (const [v,r] of [[.1,.335],[.3,.38],[.62,.38],[.82,.335]]) R.bar('iron',.05,r,{axis:'y',y:v,sides:12,caps:false,tone:2.4}) })
}
export function bench(R,x,z,ry) {
  R.at(x,0,z,ry,() => { for (let i = 0; i < 3; i++) R.box('wood',1.9,.05,.13,{y:.46,z:-.15+i*.15}); for (let i = 0; i < 2; i++) R.box('wood',1.9,.13,.05,{y:.68+i*.2,z:-.3-i*.03,rx:-.15}); for (const s of [1,-1]) { R.box('iron',.06,.46,.06,{x:s*.8,y:.23,z:.12}); R.box('iron',.06,.95,.06,{x:s*.8,y:.47,z:-.27}); R.box('iron',.06,.05,.5,{x:s*.8,y:.42,z:-.05}) } })
}
export function table(R,x,z,ry) {
  R.at(x,0,z,ry,() => { for (let i = 0; i < 5; i++) R.box('wood',2.1,.06,.16,{y:.76,z:(i-2)*.17}); for (const s of [1,-1]) { for (let i = 0; i < 2; i++) R.box('wood',2.1,.05,.14,{y:.45,z:s*(.66+i*.15)}); R.box('beam',.09,.09,1.7,{x:s*.75,y:.4,grain:'z'}); for (const e of [1,-1]) R.box('beam',.09,.95,.09,{x:s*.75,y:.38,z:e*.42,rx:-e*.5,grain:'y'}) } })
}
export function crate(R,x,y,z,ry,s = .6) {
  R.at(x,y,z,ry,() => { R.box('wood',s,s*.75,s,{y:s*.375,tone:.6}); for (const e of [1,-1]) { for (let i = 0; i < 3; i++) { R.box('wood',s+.03,s*.2,.03,{y:s*(.12+i*.25),z:e*s/2}); R.box('wood',.03,s*.2,s+.03,{y:s*(.12+i*.25),x:e*s/2}) } for (const f of [1,-1]) R.box('beam',.06,s*.78,.06,{x:e*s*.48,z:f*s*.48,y:s*.38,grain:'y'}) } })
}
export function lamp(R,x,z,ry) {
  R.at(x,0,z,ry,() => {
    R.box('stone',.5,.22,.5,{y:.11}); for (const [y,h,r,q] of [[.45,.5,.15,.09],[1.95,2.5,.055,.045],[.75,.1,.12,.12],[2.4,.07,.08,.08]]) R.bar('iron',h,r,{axis:'y',y,r2:q,sides:10})
    R.box('iron',.05,.05,.62,{y:3.12,z:.24}); R.box('iron',.035,.035,.62,{y:2.92,z:.22,rx:.6}); R.at(0,2.78,.5,0,() => { R.box('lamp',.2,.34,.2,{}); for (const a of [1,-1]) for (const b of [1,-1]) R.box('iron',.03,.4,.03,{x:a*.12,z:b*.12}); R.bar('iron',.16,.22,{axis:'y',y:.27,r2:.03,sides:4}); R.box('iron',.27,.03,.27,{y:-.2}) })
  })
}
// A line of little flags from a to b, hanging.
export function bunting(R,a,b,drop) {
  const n = 26, at = t => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*drop*t*(1-t),a[2]+(b[2]-a[2])*t], ry = Math.atan2(-(b[2]-a[2]),b[0]-a[0])
  for (let i = 0; i < n; i++) {
    const p = at(i/n), q = at((i+1)/n), l = Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]), m = [0,1,2].map(k => (p[k]+q[k])/2)
    R.box('iron',l,.02,.02,{x:m[0],y:m[1],z:m[2],ry,rz:Math.atan2(q[1]-p[1],Math.hypot(q[0]-p[0],q[2]-p[2]))})
    if (i%2) R.at(m[0],m[1]-.25,m[2],ry,() => { const w = i%4 === 1; R.box(w ? 'red' : 'white',.44,.46,.012,{}); for (const [e,h] of [[.28,.09],[.09,.28]]) R.box(w ? 'white' : 'red',e,h,.02,{}) },0,(R.rnd()-.5)*.2)
  }
}
export {PLAIN}
