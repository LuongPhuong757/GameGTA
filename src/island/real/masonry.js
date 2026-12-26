// What stone and rendered buildings are made of, for the places in full
// detail (build.js): windows and doors in carved surrounds, arcades on
// columns, balustrades, cornices, tiled roofs. Each is drawn on a wall
// whose face lies at depth z, looking to +z. Worker-safe.
//
// o.plain: from further off, flat. o.low: a phone's share of the small parts.

// The head of an opening w wide and h high, from its left foot over to its
// right one: 'flat', 'round', 'low' (a shallow curve) or 'ogee' (Venice's).
export function head(w,h,kind,low = false) {
  const r = w/2, out = [[-r,0]]
  if (kind === 'flat') return [...out,[-r,h],[r,h],[r,0]]
  if (kind === 'ogee') {
    const y = h-1.75*r, half = [[-r,0],[-.92*r,.42*r],[-.74*r,.72*r],[-.46*r,.98*r],[-.2*r,1.24*r]].filter((_,i) => !low || i%2 === 0)
    for (const [a,b] of half) out.push([a,y+b])
    out.push([0,h]); for (const [a,b] of half.reverse()) out.push([-a,y+b])
  } else {
    const rise = kind === 'round' ? r : .16*w, n = kind === 'low' || low ? 4 : 8
    for (let i = 0; i <= n; i++) { const a = Math.PI*i/n; out.push([-r*Math.cos(a),h-rise+rise*Math.sin(a)]) }
  }
  out.push([r,0])
  return out
}
// The outline moved out by d, its feet kept level.
const wider = (p,d) => p.map(([x,y],i) => {
  const a = p[Math.max(0,i-1)], b = p[Math.min(p.length-1,i+1)], l = Math.hypot(b[0]-a[0],b[1]-a[1]) || 1
  const n = [-(b[1]-a[1])/l,(b[0]-a[0])/l], first = i === 0 || i === p.length-1
  return first ? [x+Math.sign(x)*d,y] : [x+n[0]*d*1.1,y+n[1]*d*1.1]
})
// A flat shape filled from its middle.
export function fill(R,mat,p,u,y,z,o) {
  const top = Math.max(...p.map(q => q[1])), c = [u,y+top*.42,z]
  // One window, one room behind it.
  if (mat === 'lit') R.lodger = R.rnd()
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i+1)%p.length]; R.face(mat,[c,[u+b[0],y+b[1],z],[u+a[0],y+a[1],z]],o) }
  R.lodger = null
}
// A band round an opening, standing out from the wall.
export function surround(R,mat,p,u,y,z,wide,out,{outside = true,tone = 1} = {}) {
  const q = wider(p,wide), f = z+out, P = ([a,b],v) => [u+a,y+b,v]
  for (let i = 0; i+1 < p.length; i++) {
    const a = p[i], b = p[i+1], A = q[i], B = q[i+1]
    R.face(mat,[P(A,f),P(a,f),P(b,f),P(B,f)],{tone}); R.face(mat,[P(a,f),P(a,z),P(b,z),P(b,f)],{tone:tone*.8})
    if (outside) R.face(mat,[P(A,z),P(A,f),P(B,f),P(B,z)],{tone:tone*.9})
  }
}
// A bar from p to q.
export function rod(R,mat,p,q,r,o = {}) {
  const d = [q[0]-p[0],q[1]-p[1],q[2]-p[2]], l = Math.hypot(...d)
  R.bar(mat,l,r,{caps:false,...o,x:(p[0]+q[0])/2,y:(p[1]+q[1])/2,z:(p[2]+q[2])/2,ry:Math.atan2(-d[2],d[0]),rz:Math.asin(d[1]/l)})
}

// A window: its stone, its panes and bars, its sill on two brackets, its
// shutters of the colour `shut` folded back, flowers on it.
export function window(R,u,y,z,w,h,o = {}) {
  const {kind = 'flat',mat = 'marble',wide = .15,out = .13,lit = R.rnd() < .42,shut = null,flowers = false,sill = true,bars = 'white',grille = false,low = false,plain = false} = o
  if (plain) {
    if (lit) R.lodger = R.rnd()
    const peak = kind === 'ogee' ? w*.8 : kind === 'round' ? w*.42 : 0, b = h-peak, put = (m,W,B,T,v,tone = 1) => {
      R.face(m,[[u-W/2,y-(m === mat ? .1 : 0),v],[u+W/2,y-(m === mat ? .1 : 0),v],[u+W/2,y+B,v],[u-W/2,y+B,v]],{tone}); if (T) R.face(m,[[u-W/2,y+B,v],[u+W/2,y+B,v],[u,y+T,v]],{tone})
    }
    put(mat,w+2*wide,b+(peak ? 0 : wide),peak ? h+wide*2 : 0,z+.05); put(lit ? 'lit' : 'glass',w,b,peak ? h : 0,z+.08)
    if (shut != null) R.dye(shut,() => { for (const s of [1,-1]) R.face('green',[-1,1,1,-1].map((a,i) => [u+s*(w*.76+wide)+a*w*.24,y+(i > 1 ? b : 0),z+.09])) })
    R.lodger = null
    return
  }
  const p = head(w,h,kind,low)
  surround(R,mat,p,u,y,z,wide,out)
  fill(R,lit ? 'lit' : 'glass',p,u,y,z+.012)
  const spring = kind === 'flat' ? h : p[1][1]
  if (bars) {
    R.box(bars,.05,h-.04,.05,{x:u,y:y+h/2-.02,z:z+.04,skip:'bud'})
    if (!low) { for (let v = spring; v > .3; v -= Math.min(.75,spring/2)) R.box(bars,w,.045,.05,{x:u,y:y+v-.03,z:z+.04,skip:'blr'}); for (const s of [1,-1]) R.box(bars,.05,spring,.05,{x:u+s*(w/2-.025),y:y+spring/2,z:z+.04,skip:'bud'}) }
  }
  if (!low && !grille && R.rnd() < .5) for (const s of [1,-1]) R.face('cloth',[[u+(s > 0 ? w*.18 : -w*.48),y+.03,z+.024],[u+(s > 0 ? w*.48 : -w*.18),y+.03,z+.024],[u+(s > 0 ? w*.48 : -w*.06),y+spring,z+.024],[u+(s > 0 ? w*.06 : -w*.48),y+spring,z+.024]],{tone:.85})
  if (sill) { R.box(mat,w+2*wide+.24,.11,out+.16,{x:u,y:y-.055,z:z+(out+.16)/2,skip:'b'}); if (!low) for (const s of [1,-1]) R.box(mat,.13,.22,out+.05,{x:u+s*w*.42,y:y-.22,z:z+.09,skip:'bu'}) }
  if (grille) { for (let i = 1; i < 5; i++) R.box('iron',.03,spring,.03,{x:u+(i/5-.5)*w,y:y+spring/2,z:z+out+.02,skip:'udb'}); for (const v of [.25,.75]) R.box('iron',w+.1,.03,.03,{x:u,y:y+v*spring,z:z+out+.03,skip:'b'}) }
  if (shut != null) R.dye(shut,() => { for (const s of [1,-1]) R.at(u+s*(w/2+wide+.02),y,z+.1,-s*(.06+R.rnd()*.3),() => {
    const W = w*.5, x = s*W/2
    R.box('green',W,spring,.045,{x,y:spring/2,skip:low ? 'bud' : ''})
    if (!low) { for (const v of [.06,.5,.94]) R.box('green',W,.09,.03,{x,y:v*spring,z:.036,skip:'b',tone:1.5}); for (const e of [1,-1]) R.box('green',.07,spring,.03,{x:x+e*(W/2-.035),y:spring/2,z:.036,skip:'b',grain:'y',tone:1.5}) }
  }) })
  if (flowers) {
    const v = z+out+.2
    R.box('beam',w+.1,.2,.22,{x:u,y:y+.1,z:v}); if (!low) R.box('iron',w+.2,.03,.03,{x:u,y:y+.3,z:v+.13})
    for (const [k,q] of [[0,.0],[1,.11]]) R.card((k+Math.floor(R.rnd()*2))%2,u,y+.16-k*.07,v+q,w+.25,.5-k*.06,{lean:.05+k*.14,tone:1.05})
  }
}
// A column on its base with a carved head, h high and r round.
export function column(R,x,y,z,h,r,{mat = 'marble',low = false,tone = 1} = {}) {
  const sides = low ? 6 : 10
  R.box(mat,2.7*r,.5*r,2.7*r,{x,y:y+.25*r,z,skip:'d',tone})
  if (!low) R.bar(mat,.3*r,1.25*r,{axis:'y',x,y:y+.65*r,z,sides,caps:false,tone,r2:1.05*r})
  R.bar(mat,h-2.4*r,r,{axis:'y',x,y:y+.7*r+(h-2.4*r)/2,z,sides,caps:false,r2:.86*r,tone})
  R.bar(mat,1.1*r,.9*r,{axis:'y',x,y:y+h-1.15*r,z,sides,caps:false,r2:1.45*r,tone})
  R.box(mat,3*r,.6*r,3*r,{x,y:y+h-.3*r,z,tone})
}
// An arcade: n bays between u0 and u1, standing `out` from the wall on
// columns, `inside` seen through it, a round eye over each column.
export function arcade(R,u0,u1,y,z,h,n,o = {}) {
  const {kind = 'ogee',mat = 'marble',out = .5,inside = 'lit',eyes = false,low = false,plain = false,tone = 1,r = .13,behind = true} = o, W = (u1-u0)/n, w = W-2.3*r
  if (plain) {
    R.face(mat,[[u0,y,z+.06],[u1,y,z+.06],[u1,y+h,z+.06],[u0,y+h,z+.06]],{tone}); for (let i = 0; i < n; i++) window(R,u0+(i+.5)*W,y,z+.05,w,h-(eyes ? W*.55 : .3),{kind,wide:0,lit:inside === 'lit',plain})
    return
  }
  const top = h-(eyes ? W*.62 : .28), p = head(w,top,kind,low), arch = p.slice(1,-1), f = z+out, spring = arch[0][1]
  if (behind) for (let i = 0; i < n; i++) { const a = u0+i*W; R.face(inside,[[a,y,z+.02],[a+W,y,z+.02],[a+W,y+top,z+.02],[a,y+top,z+.02]]) }
  for (let i = 0; i <= n; i++) column(R,u0+i*W,y,f-r*1.5,spring,r,{mat,low,tone})
  for (let i = 0; i < n; i++) {
    const c = u0+(i+.5)*W
    if (behind && inside !== 'dark') for (const v of low ? [] : [.36,.72]) R.box('white',w,.05,.05,{x:c,y:y+v*spring,z:z+.05,skip:'blr'})
    if (behind && inside !== 'dark') R.box('white',.06,top,.05,{x:c,y:y+top/2,z:z+.05,skip:'bud'})
    // The wall over the bay, down to the arch, and the arch's own thickness.
    const L = [[-W/2,spring],...arch,[W/2,spring]]
    for (let j = 0; j+1 < L.length; j++) { const [a,b] = L[j], [d,e] = L[j+1]; if (d-a > 1e-4) R.face(mat,[[c+a,y+b,f],[c+d,y+e,f],[c+d,y+h,f],[c+a,y+h,f]],{tone}); if (j && j+2 < L.length) R.face(mat,[[c+a,y+b,f],[c+a,y+b,z],[c+d,y+e,z],[c+d,y+e,f]],{tone:tone*.8}) }
    if (!low) surround(R,mat,arch,c,y,f,.09,.06,{tone:tone*1.1})
  }
  if (eyes) for (let i = 0; i <= n; i++) if (i && i < n || !low) eye(R,u0+i*W+(i ? 0 : .26*W)-(i === n ? .26*W : 0),y+h-W*.34,f,W*.2,{mat,low})
  for (const s of [u0,u1]) R.face(mat,s === u0 ? [[s,y+spring,z],[s,y+spring,f],[s,y+h,f],[s,y+h,z]] : [[s,y+spring,f],[s,y+spring,z],[s,y+h,z],[s,y+h,f]],{tone})
  R.box(mat,u1-u0+.3,.26,out+.22,{x:(u0+u1)/2,y:y+h+.13,z:z+(out+.22)/2,skip:'b',tone:tone*1.05})
}
// A round light in a ring of stone; petals: its four leaves.
export function eye(R,x,y,z,r,{mat = 'marble',low = false,inside = 'dark',wide = .32} = {}) {
  const n = low ? 6 : 10, at = (k,q,v) => { const a = -k*2*Math.PI/n; return [x+q*Math.cos(a),y+q*Math.sin(a),v] }
  R.face(inside,Array.from({length:4},(_,k) => { const a = k*Math.PI/2; return [x+r*Math.cos(a)*1.02,y+r*Math.sin(a)*1.02,z+.015] }))
  for (let k = 0; k < n; k++) { R.face(mat,[at(k+1,r,z+.07),at(k+1,r*(1+wide),z+.07),at(k,r*(1+wide),z+.07),at(k,r,z+.07)],{tone:1.1}); R.face(mat,[at(k,r,z),at(k+1,r,z),at(k+1,r,z+.07),at(k,r,z+.07)],{tone:.7}); if (!low) R.face(mat,[at(k+1,r*(1+wide),z),at(k,r*(1+wide),z),at(k,r*(1+wide),z+.07),at(k+1,r*(1+wide),z+.07)],{tone:.9}) }
}
// A stone balcony, l long, its floor at y: brackets, turned balusters.
export function balustrade(R,u,y,z,l,{deep = .95,mat = 'marble',low = false,plain = false,high = .95} = {}) {
  R.box(mat,l+.2,.18,deep,{x:u,y:y-.09,z:z+deep/2,skip:'b'}); R.shadeBy(l,.18,deep,{x:u,y:y-.09,z:z+deep/2})
  if (plain) { R.box(mat,l,high,.12,{x:u,y:y+high/2,z:z+deep-.1,tone:.8}); return }
  const n = Math.max(2,Math.round(l/1.5)); for (let i = 0; i <= n; i++) { const x = u+(i/n-.5)*(l-.3); R.box(mat,.2,.24,deep*.8,{x,y:y-.3,z:z+deep*.4,skip:'bu'}); if (!low) R.box(mat,.2,.24,deep*.4,{x,y:y-.54,z:z+deep*.2,skip:'bu'}) }
  const post = (x,v) => { R.box(mat,.2,high+.06,.2,{x,y:y+high/2,z:v,skip:'d'}); if (!low) R.ball(mat,.12,{x,y:y+high+.14,z:v,sides:6,rows:4}) }
  const turned = (x,v) => { if (low) return R.box(mat,.09,high-.1,.09,{x,y:y+high/2,z:v,skip:'ud'}); R.bar(mat,high*.5,.045,{axis:'y',x,y:y+high*.25,z:v,sides:5,caps:false,r2:.075}); R.bar(mat,high*.42,.075,{axis:'y',x,y:y+high*.7,z:v,sides:5,caps:false,r2:.035}) }
  const f = z+deep-.12, gap = low ? .4 : .27, m = Math.round((l-.3)/gap)
  for (let i = 1; i < m; i++) turned(u+(i/m-.5)*(l-.3),f)
  for (const s of [1,-1]) { post(u+s*(l/2-.08),f); for (let v = z+.2; v < f-.12; v += gap) turned(u+s*(l/2-.08),v); R.box(mat,.18,.1,deep,{x:u+s*(l/2-.08),y:y+high,z:z+deep/2,skip:'b'}) }
  R.box(mat,l+.06,.1,.2,{x:u,y:y+high,z:f})
}
// A cornice l long under the eaves at y, on its row of small blocks.
export function cornice(R,l,y,z,{mat = 'marble',out = .4,step = .55,low = false,plain = false} = {}) {
  R.box(mat,l,.16,out,{y:y-.08,z:z+out/2,skip:'b'}); if (plain) return
  R.box(mat,l,.14,out*.35,{y:y-.42,z:z+out*.17,skip:'b'})
  const n = Math.round(l/(low ? step*2 : step)); for (let i = 0; i <= n; i++) R.box(mat,.16,.2,out*.8,{x:(i/n-.5)*(l-.2),y:y-.26,z:z+out*.4,skip:'bu'})
}
// A hipped roof of half-round tiles over a w by d block with eaves at y:
// the tiles' ends along the edge, more of them laid over ridge and hips.
export const hip = (w,d,over = .5) => { const W = w/2+over, D = d/2+over; return {W,D,l:Math.max(0,W-D),m:Math.max(0,D-W)} }
export function tiled(R,w,d,y,{rise = 1.9,over = .5,mat = 'pantile',size = 3,low = false,plain = false,tone = 1,ends = 'fblr'} = {}) {
  const {W,D,l,m} = hip(w,d,over), E = [[-W,D],[W,D],[W,-D],[-W,-D]].map(([x,z]) => [x,y,z]), T = [[-l,m],[l,m],[l,-m],[-l,-m]].map(([x,z]) => [x,y+rise,z])
  for (let k = 0; k < 4; k++) {
    const n = (k+1)%4, a = E[k], b = E[n], c = T[n], e = T[k], half = k%2 ? D : W, top = k%2 ? m : l, slope = Math.hypot(rise,Math.min(W,D))/size, o = R.rnd()
    const uv = [[-half/size+o,slope],[half/size+o,slope],[top/size+o,0],[-top/size+o,0]]
    top < .01 ? R.face(mat,[a,b,e],{uvs:[uv[0],uv[1],[o,0]],tone}) : R.face(mat,[a,b,c,e],{uvs:uv,tone})
    if (plain) continue
    // Under the eaves, and the tiles' mouths.
    R.face('beam',[[b[0],y-.05,b[2]],[a[0],y-.05,a[2]],[a[0]*(1-over*2/w),y-.05,a[2]*(1-over*2/d)],[b[0]*(1-over*2/w),y-.05,b[2]*(1-over*2/d)]],{tone:.6}); R.face(mat,[[a[0],y-.05,a[2]],[b[0],y-.05,b[2]],b,a],{tone:tone*.55})
    if (ends.includes('frbl'[k])) R.at(0,0,0,k*Math.PI/2,() => { const L = k%2 ? D : W, O = k%2 ? W : D, step = low ? .5 : .25, tilt = Math.atan2(rise,Math.min(W,D)); for (let x = -L+step/2; x < L; x += step) R.bar(mat,.34,step*.42,{axis:'z',x,y:y+.045,z:O-.1,rx:tilt,sides:low ? 3 : 4,arc:Math.PI,a0:0,tone:tone*(.8+R.rnd()*.5)}) })
  }
  if (plain) return
  const lay = (p,q) => { const L = Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]), n = low ? 1 : Math.ceil(L/.42); for (let i = 0; i < n; i++) { const at = t => p.map((v,j) => v+(q[j]-v)*t+(j === 1 ? .02 : 0)); rod(R,mat,at(i/n),at((i+1.12)/n),.13,{sides:4,r2:.11,tone:tone*(.75+R.rnd()*.5)}) } }
  for (let k = 0; k < 4; k++) lay(E[k],T[k])
  if (l > .01) lay(T[0],T[1]); else if (m > .01) lay(T[1],T[2])
}
// Stones up the corners of a w by d block, from y0 to y1.
export function quoins(R,w,d,y0,y1,{mat = 'marble',step = .46,low = false,front = false} = {}) {
  for (const s of [1,-1]) for (const e of front ? [1] : [1,-1]) for (let i = 0, y = y0; y < y1-step/2; i++, y += step) { const a = i%2 ? .72 : .42, b = i%2 ? .42 : .72; if (low && i%2) continue; R.box(mat,a,step-.03,b,{x:s*(w/2-a/2+.045),y:y+step/2,z:e*(d/2-b/2+.045),skip:'ud',tone:.9+R.rnd()*.2}) }
}
// A wall W wide and h high round an opening (its outline p, about u), `out`
// thick before the wall at z: its face, and the opening's depth.
export function archwall(R,mat,p,u,y,z,W,h,out,{tone = 1} = {}) {
  const f = z+out, r = -p[0][0], put = (a,b,c,d) => R.face(mat,[[u+a,y+b,f],[u+c,y+b,f],[u+c,y+d,f],[u+a,y+d,f]],{tone})
  put(-W/2,0,-r,h); put(r,0,W/2,h)
  for (let i = 0; i+1 < p.length; i++) {
    const [a,b] = p[i], [c,d] = p[i+1]
    if (c-a > 1e-4) R.face(mat,[[u+a,y+b,f],[u+c,y+d,f],[u+c,y+h,f],[u+a,y+h,f]],{tone})
    R.face(mat,[[u+a,y+b,f],[u+a,y+b,z],[u+c,y+d,z],[u+c,y+d,f]],{tone:tone*.8})
  }
}
// A robed figure of stone or bronze, h high.
export function figure(R,mat,x,y,z,h,{low = false} = {}) {
  R.box(mat,.34*h,.1*h,.34*h,{x,y:y+.05*h,z}); R.bar(mat,.55*h,.15*h,{axis:'y',x,y:y+.36*h,z,sides:low ? 5 : 8,r2:.1*h,caps:false}); R.ball(mat,.13*h,{x,y:y+.68*h,z,ry2:.15*h,sides:low ? 5 : 8,rows:4}); R.ball(mat,.075*h,{x,y:y+.91*h,z,ry2:.09*h,sides:6,rows:4})
  if (!low) for (const s of [1,-1]) rod(R,mat,[x+s*.1*h,y+.74*h,z],[x+s*.17*h,y+.52*h,z+.12*h],.035*h,{sides:4})
}
// A dome of r on its feet at y: ribs, a lantern, a cross.
export function domed(R,mat,x,y,z,r,{ribs = 12,rise = 1.05,lantern = .16,low = false} = {}) {
  R.ball(mat,r,{x,y,z,ry2:r*rise,sides:low ? 16 : 32,rows:low ? 8 : 16})
  for (let i = 0; i < ribs; i++) { const a = i*2*Math.PI/ribs, at = t => [x+(r+.03)*Math.cos(t)*Math.sin(a),y+(r*rise+.03)*Math.sin(t),z+(r+.03)*Math.cos(t)*Math.cos(a)], n = low ? 3 : 6; for (let j = 0; j < n; j++) rod(R,mat,at(j/n*1.4),at((j+1)/n*1.4),.02*r,{sides:4,tone:.8}) }
  const l = lantern*r, Y = y+r*rise
  if (!l) return Y
  R.bar('marble',l*2.2,l*.8,{axis:'y',x,y:Y+l*.8,z,sides:8}); for (let i = 0; i < 8; i++) R.at(x,Y+l*.4,z,i*Math.PI/4,() => R.box('lit',l*.3,l*1.1,.03,{y:l*.6,z:l*.75,skip:'b'}))
  R.ball(mat,l,{x,y:Y+l*1.9,z,ry2:l*1.5,sides:10,rows:7}); rod(R,'gold',[x,Y+l*3.2,z],[x,Y+l*5.4,z],.05*l+.03,{sides:5}); R.ball('gold',.18*l+.05,{x,y:Y+l*3.5,z,sides:7,rows:5}); R.box('gold',l*.95,.12*l,.12*l,{x,y:Y+l*4.7,z})
  return Y+l*5.4
}
// A bell tower w across and h high: a brick shaft with its corner strips, a
// white belfry of open arches with its bells, a spire and an angel of gold.
export function campanile(R,w,h,{low = false,plain = false} = {}) {
  const shaft = h*.62, bell = h*.13, attic = h*.09, q = w/15.5, n = w < 8 ? 2 : 4, top = shaft+bell+attic+.6, tip = h-top, o = {low,plain}, fine = !plain && !low
  R.box('brick',w,shaft,w,{y:shaft/2,skip:'ud'}); R.shadeBy(w,shaft,w,{y:shaft/2})
  R.box('marble',w+1.3*q+.3,1.6,w+1.3*q+.3,{y:.8,skip:'d'}); if (fine) R.box('marble',w+.6*q+.3,.3,w+.6*q+.3,{y:1.75})
  for (let k = 0; k < 4; k++) R.at(0,0,0,k*Math.PI/2,() => {
    const f = w/2
    for (let i = 0; i <= n; i++) R.box('brick',.95*q+.15,shaft-2,.34,{x:(i/n-.5)*(w-.9*q),y:shaft/2+.6,z:f+.12,skip:'bud',grain:'x'})
    if (!plain) for (let i = 0; i < n; i++) { const u = ((i+.5)/n-.5)*(w-.9*q); arcadeHead(R,u,shaft-1.1,f,(w-.9*q)/n-.95*q-.1) }
    for (let i = 1; i < 8; i++) { const u = (i%2 ? -.125 : .125)*w; R.box('marble',.85*q+.25,2.1*q+.3,.12,{x:u,y:shaft*i/8.4,z:f+.03,skip:'b'}); R.box('dark',.5*q+.15,1.7*q+.2,.06,{x:u,y:shaft*i/8.4,z:f+.09,skip:'b'}) }
    R.box('marble',w+1.5*q,.7*q+.1,.9,{y:shaft+.3,z:f+.1}); if (fine) R.at(0,0,0,0,() => cornice(R,w+1.2*q,shaft-.02,f,{out:.6*q+.1,step:.8*q+.2}))
    arcade(R,-w/2+.2,w/2-.2,shaft+.65,f-.9*q-.25,bell,n,{kind:'round',inside:'dark',out:.9*q+.2,r:.2*q+.08,...o})
    if (!plain) for (let i = 0; i < n; i++) { const u = ((i+.5)/n-.5)*(w-.4), b = .72*q+.18; R.bar('copper',b*1.7,b*.55,{axis:'y',x:u,y:shaft+.65+bell*.5,z:f-.5*q,sides:9,r2:b*.4,tone:.7}); R.bar('copper',b*.35,b*1.05,{axis:'y',x:u,y:shaft+.65+bell*.5-b,z:f-.5*q,sides:9,r2:b*.6,tone:.7}) }
    R.box('marble',w+1.3*q,.8*q,.9,{y:shaft+bell+.95,z:f+.1}); if (fine) cornice(R,w+1.1*q,shaft+bell+.55,f-.1,{out:.55*q+.1,step:.9*q+.2})
    const a = w*.43; R.box('marble',a*1.1,attic*.62,.14,{y:shaft+bell+1.2+attic*.45,z:a+.04,skip:'b'}); R.dye(0xb5523c,() => R.box('marble',a*.98,attic*.5,.14,{y:shaft+bell+1.2+attic*.45,z:a+.09,skip:'b'}))
    if (fine) figure(R,k%2 ? 'gold' : 'marble',0,shaft+bell+1+attic*.22,a+.24,attic*.44)
    R.face('copper',[[-w*.45,top,w*.45],[w*.45,top,w*.45],[0,h,0]]); if (!plain) { rod(R,'copper',[w*.45,top,w*.45],[0,h,0],.09*q+.04,{sides:5,tone:.8}); for (let i = 1; i < 9; i++) { const t = i/9; R.box('copper',w*.9*(1-t),.07,.07,{y:top+tip*t,z:w*.45*(1-t)+.02,tone:.8}) } }
  })
  R.box('marble',w*.9-.5,bell,w*.9-.5,{y:shaft+bell/2,tone:.4}); R.box('brick',w*.86,attic+.4,w*.86,{y:shaft+bell+.8+attic/2,skip:'ud'}); R.box('marble',w*.92,.35,w*.92,{y:top})
  R.shadeBy(w+1.4*q,.6,w+1.4*q,{y:shaft+.3}); R.shadeBy(w+1.4*q,.6,w+1.4*q,{y:shaft+bell+.95})
  rod(R,'gold',[0,h-.3,0],[0,h+1.4*q,0],.18*q,{sides:6}); figure(R,'gold',0,h+1.2*q,0,3.4*q+.3,o); if (!plain) for (const s of [1,-1]) { const p = [[s*.1*q,h+3.6*q,0],[s*1.7*q,h+4.9*q,-.3*q],[s*1.1*q,h+2.8*q,-.2*q]]; R.face('gold',p); R.face('gold',p.slice().reverse()) }
}
const arcadeHead = (R,u,y,z,w) => { const p = head(w,w/2+.05,'round').slice(1,-1), T = w/2+.6; for (let i = 0; i+1 < p.length; i++) { const [a,b] = p[i], [c,d] = p[i+1]; R.face('brick',[[u+a,y-w/2+b,z+.28],[u+c,y-w/2+d,z+.28],[u+c,y-w/2+T,z+.28],[u+a,y-w/2+T,z+.28]]); R.face('brick',[[u+a,y-w/2+b,z+.28],[u+a,y-w/2+b,z],[u+c,y-w/2+d,z],[u+c,y-w/2+d,z+.28]],{tone:.6}) } }
