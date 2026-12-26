// Kyoto in full detail: vermilion gates, the pagoda, the golden pavilion,
// the temple and its stage, the lane of timber houses, the bamboo. Each in
// the frame sights/kyoto.js stands its solid in. Worker-safe but for show().
import {STREET} from '../water/kit.js'
import {X0,Z0,LANE,GATES,CANES,LANTERNS,GREAT,HILL} from '../sights/garden.js'
import {Real} from './build.js'
import {rod} from './masonry.js'
import {parts,around} from './parts.js'

const RED = 0xd84a2c, DEEP = 0xa23a26, INK = 0x26211f, WOODS = [0x6e4e36,0x5a4030,0x7f5d42], PALE = 0xb39468, WHITE = 0xf2ebdc, STONE = 0x9c988e
const both = (R,mat,p,o) => { R.face(mat,p,o); R.face(mat,p.slice().reverse(),o) }
const round = (n,draw,R) => { for (let k = 0; k < n; k++) R.at(0,0,0,k*2*Math.PI/n,() => draw(k)) }

// A roof with the old curve (sights/kit.js, swept: the same shape), its
// tiles in ribs down to a row of round ends, rafters beaten out under it.
function sweep(R,w,d,ridge,y,rise,mat,wood,{lift = .9,flat = 0,low = false,ribs = .62,thick = .34} = {}) {
  const n = low ? 3 : 6, m = low ? 6 : 12, X = t => (w+(ridge-w)*t)/2, Z = t => (d+(flat-d)*t)/2, H = t => y+rise*(.42*t+.58*t*t), size = mat === 'kawara' ? 3 : 1.7, thatch = mat !== 'kawara'
  const at = (side,s,t,up = 0) => { const h = H(t)+lift*Math.abs(s)**4*(1-t)**3+up, x = X(t), z = Z(t); return side%2 ? [(side === 1 ? 1 : -1)*x,h,(side === 1 ? -s : s)*z] : [(side === 0 ? s : -s)*x,h,(side === 0 ? 1 : -1)*z] }
  const run = Math.hypot((side => side%2 ? (w-ridge)/2 : (d-flat)/2)(0),rise)
  for (let side = 0; side < 4; side++) {
    const half = t => side%2 ? Z(t) : X(t), wide = side%2 ? d : w, reach = side%2 ? (w-ridge)/2 : (d-flat)/2, len = Math.hypot(reach,rise)
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
      const s0 = 2*k/m-1, s1 = 2*(k+1)/m-1, t0 = i/n, t1 = (i+1)/n, uv = (s,t) => [s*half(t)/size,(1-t)*len/size]
      const q = [at(side,s0,t0),at(side,s1,t0),at(side,s1,t1),at(side,s0,t1)], v = [uv(s0,t0),uv(s1,t0),uv(s1,t1),uv(s0,t1)]
      half(t1) < .02 ? R.face(mat,q.slice(0,3),{uvs:v.slice(0,3)}) : R.face(mat,q,{uvs:v})
    }
    // The edge: a thick lip of bark, or tiles; the boards and rafters under.
    for (let k = 0; k < m; k++) {
      const a = at(side,2*k/m-1,0), c = at(side,2*(k+1)/m-1,0), T = thatch ? thick*1.5 : thick, low1 = (q,e = 1) => [q[0]*e,q[1]-T,q[2]*e], back = q => [q[0]*.6,y+.15,q[2]*.6]
      R.face(mat,[low1(a,.985),low1(c,.985),c,a],{tone:thatch ? .55 : .5}); R.dye(wood,() => R.face('beam',[low1(c),low1(a),back(a),back(c)],{tone:.55}))
    }
    R.dye(wood,() => {
      const step = low ? 1.5 : .5
      for (let u = -wide/2+.5; u < wide/2-.3; u += step) {
        const s = 2*u/wide, e = at(side,s,0), l = Math.min(reach*.62,wide/2-Math.abs(u)+.5), dir = side === 0 ? [0,-1] : side === 1 ? [-1,0] : side === 2 ? [0,1] : [1,0], L = Math.max(.5,l)
        for (const [g,o] of low ? [[0,0]] : [[0,0],[.22,.7]]) if (L-o > .4) { const p = [e[0]+dir[0]*(.12+o),e[1]-thick*(thatch ? 1.5 : 1)-.08-g,e[2]+dir[1]*(.12+o)], q = [e[0]+dir[0]*L,(e[1]-lift*Math.abs(s)**4)*.0+H(0)+.12-g,e[2]+dir[1]*L]; rod(R,'beam',p,q,.075,{sides:4,caps:true,tone:1.15}) }
      }
    })
    if (!thatch) {
      const step = low ? 1.6 : ribs
      for (let u = -wide/2+step/2; u < wide/2; u += step) {
        const top = Math.min(1,(wide-2*Math.abs(u))/(wide-(side%2 ? flat : ridge)+1e-6)), cuts = low ? 2 : 4
        if (top < .05) continue
        const p = t => at(side,u/half(t),t,.05)
        for (let i = 0; i < cuts; i++) rod(R,mat,p(top*i/cuts*.995),p(top*(i+1)/cuts*.995),.1,{sides:3,tone:.8+R.rnd()*.4})
        if (!low) { const e = p(0); R.at(e[0],e[1]-.04,e[2],side*Math.PI/2-(0),() => R.bar(mat,.12,.13,{axis:'z',z:.03,sides:7,tone:1.3})) }
      }
    }
    // The hip's own ridge, and the ogre tile on its end.
    for (let i = 0; i < n; i++) { const a = at(side,1,i/n,.16), c = at(side,1,Math.min(.999,(i+1)/n),.16); for (const [r,g] of thatch ? [[.16,0]] : [[.2,0],[.12,.2]]) rod(R,mat,[a[0],a[1]+g,a[2]],[c[0],c[1]+g,c[2]],r,{sides:5,tone:.75}) }
    { const e = at(side,1,.015,.3), l = Math.hypot(e[0],e[2]); R.at(e[0],e[1],e[2],Math.atan2(e[0],e[2]),() => { R.box(mat,.42,.62,.2,{y:.12,tone:.8}); if (!low) for (const s of [1,-1]) R.box(mat,.1,.34,.1,{x:s*.15,y:.52,rz:-s*.35,tone:.8}) }) }
  }
  if (ridge) {
    const t = y+rise, z = flat/2
    if (flat) R.face(mat,[[-ridge/2,t+.02,z],[ridge/2,t+.02,z],[ridge/2,t+.02,-z],[-ridge/2,t+.02,-z]])
    for (const s of flat > 2 ? [z,-z] : [0]) { for (let i = 0; i < 4; i++) R.box(mat,ridge+.7-i*.06,.17,.62-i*.09,{y:t+.12+i*.18,z:s,tone:i%2 ? 1.1 : .75}); R.bar(mat,ridge+.7,.16,{y:t+.82,z:s,sides:6,tone:.9}); for (const e of [1,-1]) R.at(e*(ridge/2+.36),t+.55,s,e*Math.PI/2,() => { R.box(mat,.85,1.15,.18,{tone:.8}); if (!low) { R.ball(mat,.2,{z:.12,sides:7,rows:5}); for (const q of [1,-1]) R.box(mat,.14,.55,.12,{x:q*.3,y:.75,rz:-q*.35}) } }) }
  }
  R.shadeBy(w*.9,.3,d*.9,{y:y+.4}); void run
}
// A panel between posts: white plaster, a door of paper on a grid, a green
// slatted window, or boards.
function panel(R,kind,u,y,z,w,h,low,lit) {
  if (kind === 'paper') {
    R.lodger = lit ?? R.rnd(); R.face(R.rnd() < .75 ? 'lit' : 'cloth',[[u-w/2,y+.4,z],[u+w/2,y+.4,z],[u+w/2,y+h,z],[u-w/2,y+h,z]]); R.lodger = null
    R.box('wood',w,.4,.05,{x:u,y:y+.2,z:z+.02,skip:'b'}); const a = low ? 2 : 4, b = low ? 3 : 6
    for (let i = 0; i <= a; i++) R.box('beam',i%2 ? .03 : .06,h,.05,{x:u+(i/a-.5)*w,y:y+h/2,z:z+.03,skip:'bud'}); for (let i = 0; i <= b; i++) R.box('beam',w,.03,.04,{x:u,y:y+.4+(h-.4)*i/b,z:z+.03,skip:'blr'})
  } else if (kind === 'slats') {
    R.dye(0x1f1a18,() => R.box('plaster',w,h*.7,.04,{x:u,y:y+h*.5,z:z,skip:'b'})); R.dye(0x3f7d62,() => { const n = low ? 4 : Math.round(w/.2); for (let i = 0; i < n; i++) R.box('green',.08,h*.66,.08,{x:u+((i+.5)/n-.5)*(w-.1),y:y+h*.5,z:z+.06,grain:'y',skip:'bud'}) }); R.dye(WHITE,() => R.box('plaster',w,h*.15,.06,{x:u,y:y+h*.075,z,skip:'b'}))
  } else if (kind === 'door') {
    for (const s of [1,-1]) { R.box('beam',w*.49,h,.1,{x:u+s*w*.25,y:y+h/2,z:z+.03,grain:'y',skip:'b'}); if (!low) { for (let i = 0; i < 4; i++) R.box('beam',w*.47,.14,.05,{x:u+s*w*.25,y:y+h*(.1+i*.27),z:z+.1,tone:1.4,skip:'b'}); for (let i = 0; i < 12; i++) R.ball('gold',.05,{x:u+s*w*(.09+.16*(i%3)),y:y+h*(.1+.27*Math.floor(i/3)),z:z+.13,sides:5,rows:3}) } }
  } else if (kind !== 'open') R.box(kind,w,h,.06,{x:u,y:y+h/2,z,skip:'bud'})
}
// A storey w by d and h high: round posts on stones, ties across them,
// panels between, blocks and arms under the eaves, a rail round it.
function storey(R,w,d,y,h,wood,{n = 4,m = n,kinds = ['plaster'],rail = false,low = false,arms = 2,hue = WHITE,mat = 'beam',caps = 'gold'} = {}) {
  R.dye(hue,() => R.box('plaster',w-.7,h,d-.7,{y:y+h/2,skip:'ud'})); R.shadeBy(w-.7,h,d-.7,{y:y+h/2})
  ;[[w,d,n],[d,w,m],[w,d,n],[d,w,m]].forEach(([wide,deep,k],side) => R.at(0,0,0,side*Math.PI/2,() => {
    const f = deep/2-.1, b = wide/k
    R.dye(wood,() => {
      for (let i = 0; i <= k; i++) { const u = (i/k-.5)*wide; R.bar(mat,h,.2,{axis:'y',x:u,y:y+h/2,z:f,sides:low ? 6 : 10,caps:false}); if (caps && !low) R.box('gold',.3,.3,.06,{x:u,y:y+h-.45,z:f+.2}) }
      R.box(mat,wide+.5,.42,.34,{y:y+h-.3,z:f}); R.box(mat,wide+.4,.22,.3,{y:y+h*.64,z:f}); R.box(mat,wide+.4,.26,.36,{y:y+.13,z:f})
      // Blocks and arms, tier on tier.
      if (arms) for (let i = 0; i <= k*(low ? 1 : 2); i++) { const u = (i/k/(low ? 1 : 2)-.5)*wide; for (let q = 0; q < arms; q++) { const o = .22+q*.5, v = y+h+.1+q*.36; R.box(mat,.32,.2,.36,{x:u,y:v,z:f+o}); R.box(mat,1-.12*q,.16,.18,{x:u,y:v+.18,z:f+o}); R.box(mat,.18,.16,1,{x:u,y:v+.18,z:f+o-.1}); if (!low) for (const s of [-.38,0,.38]) R.box(mat,.2,.12,.22,{x:u+s,y:v+.3,z:f+o}) } }
    })
    for (let i = 0; i < k; i++) { const kind = kinds[(k%2 && i === (k-1)/2 ? 0 : 1+Math.abs(i-(k-1)/2|0))%kinds.length]; if (kind !== 'plaster') R.dye(kind === 'gold' ? null : wood,() => panel(R,kind,((i+.5)/k-.5)*wide,y+.26,f-.16,b-.42,h*.64-.36,low)) }
    if (rail) R.dye(wood,() => {
      const g = f+1.35
      R.box(mat,wide+3,.12,1.75,{y:y+.02,z:f+.75}); for (const [v,t] of [[.42,.09],[.72,.09],[1.02,.13]]) { R.box(mat,wide+3.4,t,t,{y:y+v,z:g}) }
      const c = Math.max(3,Math.round((wide+3)/(low ? 2.4 : 1.2))); for (let i = 0; i <= c; i++) R.box(mat,.11,1,.11,{x:(i/c-.5)*(wide+2.8),y:y+.55,z:g,grain:'y'}); for (const s of [1,-1]) { R.bar(mat,1.3,.11,{axis:'y',x:s*(wide/2+1.4),y:y+.65,z:g,sides:7}); R.ball('gold',.15,{x:s*(wide/2+1.4),y:y+1.42,z:g,ry2:.2,sides:7,rows:5}) }
    })
  }))
  if (rail) R.shadeBy(w+3,.12,d+3,{y})
}
const plinth = (R,w,d,y0,y1,{low}) => { R.dye(STONE,() => { R.box('ishi',w,y1-y0,d,{y:(y0+y1)/2,skip:'d'}); R.box('ashlar',w+.3,.22,d+.3,{y:y1-.1}); if (!low) round(4,k => { const W = k%2 ? d : w, f = (k%2 ? w : d)/2; for (let i = 0; i <= W/2.4; i++) R.box('ashlar',.3,y1-y0,.14,{x:-W/2+.15+i*(W-.3)/Math.floor(W/2.4),y:(y0+y1)/2,z:f+.03,grain:'y',skip:'b'}) },R) }); R.shadeBy(w,y1-y0,d,{y:(y0+y1)/2}) }

// A gate: two leaning posts, the tie between them, the curved lintel.
function torii(R,h,w,{great = false,slim = 1,low = false} = {}) {
  const r = h*.045*slim, lean = h*.03, tie = h*.72, sides = great ? (low ? 14 : 24) : low ? 6 : 10, L = w+h*.42, n = great ? 14 : low ? 2 : 6, up = t => h*.94+h*.055*(2*t-1)**4
  R.dye(RED,() => {
    for (const s of [1,-1]) { rod(R,'plaster',[s*(w/2+lean),0,0],[s*w/2,h*.94,0],r*1.1,{sides,r2:r*.9}); R.at(s*(w/2+lean*.05),h*.9,0,0,() => R.bar('plaster',h*.05,r*1.35,{axis:'y',sides})) }
    R.box('plaster',w+h*.24,h*.06,r*1.1,{y:tie}); R.box('plaster',h*.085,h*.17,r*1.2,{y:tie+h*.11})
    for (const s of [1,-1]) for (const e of [1,-1]) if (!low) R.box('plaster',h*.05,h*.03,r*.5,{x:s*(w/2+lean*.24+e*(r+h*.03)),y:tie+h*.035,tone:.8})
    for (let i = 0; i < n; i++) { const a = [(i/n-.5)*L,up(i/n),0], b = [((i+1)/n-.5)*L,up((i+1)/n),0], l = Math.hypot(b[0]-a[0],b[1]-a[1])+.03; R.box('plaster',l,h*.07,r*2.1,{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,rz:Math.atan2(b[1]-a[1],b[0]-a[0])}) }
  })
  R.dye(INK,() => {
    for (const s of [1,-1]) { rod(R,'plaster',[s*(w/2+lean),0,0],[s*(w/2+lean*.93),h*.075,0],r*1.32,{sides}) ; if (!great && !low) for (let i = 0; i < 6; i++) R.box('plaster',r*.7,h*.028,.02,{x:s*(w/2+lean*(1-.25-i*.09)),y:h*(.24+i*.075),z:-r*1.06,rz:(R.rnd()-.5)*.5,skip:'f'}) }
    for (let i = 0; i < n; i++) { const a = [(i/n-.5)*L*1.03,up(i/n)+h*.052], b = [((i+1)/n-.5)*L*1.03,up((i+1)/n)+h*.052], l = Math.hypot(b[0]-a[0],b[1]-a[1])+.03; R.box('plaster',l,h*.036,r*2.7,{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,rz:Math.atan2(b[1]-a[1],b[0]-a[0])}) }
  })
  if (great) {
    // The name in gold between its beams, and the straw rope with its folds.
    for (const s of [1,-1]) { R.box('gold',h*.1,h*.18,.12,{y:tie+h*.11,z:s*(r*.75)}); R.dye(0x1d2a52,() => R.box('plaster',h*.075,h*.15,.14,{y:tie+h*.11,z:s*(r*.78)})); for (const y of [-.045,0,.045]) R.box('gold',h*.035,h*.022,.16,{y:tie+h*.11+h*y,z:s*(r*.8)}) }
    const m = low ? 8 : 18, S = t => [(t-.5)*(w-r*2),tie-h*.07-Math.sin(Math.PI*t)*h*.05,0]; for (let i = 0; i < m; i++) R.dye(0xd9c08a,() => rod(R,'thatch',S(i/m),S((i+1.06)/m),h*.016*(.6+Math.sin(Math.PI*(i+.5)/m)),{sides:7}))
    for (const t of [.2,.4,.6,.8]) { const [x,y] = S(t); for (let i = 0; i < 3; i++) both(R,'cloth',[[x-.35+i*.18,y-.8-i*.55,.05],[x+.25+i*.18,y-.95-i*.55,.05],[x+.35+(i-1)*.18,y-.3-i*.55,.05],[x-.25+(i-1)*.18,y-.15-i*.55,.05]]) }
  }
}
function lantern(R,k,{low}) {
  R.dye(0xa5a196,() => {
    const o = {axis:'y',sides:6,a0:.5}
    R.bar('ishi',.22*k,.66*k,{...o,y:.11*k}); R.bar('ishi',.2*k,.5*k,{...o,y:.32*k,r2:.34*k}); R.bar('ishi',.95*k,.16*k,{axis:'y',y:.9*k,sides:low ? 6 : 10,r2:.145*k}); R.bar('ishi',.07*k,.2*k,{axis:'y',y:.9*k,sides:8}); R.bar('ishi',.2*k,.3*k,{...o,y:1.47*k,r2:.52*k}); R.bar('ishi',.08*k,.54*k,{...o,y:1.6*k})
    for (let i = 0; i < 6; i++) { const a = i*Math.PI/3+.5; R.box('ishi',.09*k,.42*k,.09*k,{x:Math.cos(a)*.31*k,y:1.85*k,z:Math.sin(a)*.31*k,ry:-a}) }
    R.bar('ishi',.1*k,.74*k,{...o,y:2.1*k}); R.bar('ishi',.34*k,.74*k,{...o,y:2.32*k,r2:.16*k}); if (!low) for (let i = 0; i < 6; i++) { const a = i*Math.PI/3+.5; R.ball('ishi',.085*k,{x:Math.cos(a)*.74*k,y:2.17*k,z:Math.sin(a)*.74*k,sides:5,rows:4}) }
    R.ball('ishi',.15*k,{y:2.58*k,ry2:.2*k,sides:8,rows:6})
  })
  R.bar('lit',.38*k,.27*k,{axis:'y',y:1.85*k,sides:6,a0:.5}); R.shade(.8)
}

function pagoda(R,o) {
  const {low} = o
  plinth(R,24,24,-.4,1.2,o); plinth(R,19,19,1.2,2,o)
  round(4,() => { R.dye(STONE,() => { for (let i = 0; i < 6; i++) R.box('ashlar',5,.34,.55,{y:.17+i*.33,z:13.2-i*.55}); for (const s of [1,-1]) R.box('ashlar',.4,.5,4,{x:s*2.7,y:1.15,z:11.6,rx:.54}) }) },R)
  let y = 2
  for (let i = 0; i < 5; i++) {
    const w = 13-i*1.15, h = i ? 5.6-i*.15 : 7, e = w+9-i*.7, rise = i === 4 ? 6.4 : 3.6
    storey(R,w,w,y,h,RED,{n:3,kinds:['door','slats'],rail:i > 0,arms:3,low})
    y += h
    i === 4 ? sweep(R,e,e,0,y,rise,'kawara',DEEP,{lift:1.5,low}) : sweep(R,e,e,w*.8,y,rise*.8,'kawara',DEEP,{lift:1.4,flat:w*.8,low})
    for (const s of [1,-1]) for (const q of [1,-1]) { const x = s*e/2*.965, z = q*e/2*.965; rod(R,'iron',[x,y+1,z],[x,y+.35,z],.03,{sides:4}); R.bar('gold',.55,.24,{axis:'y',x,y:y+.1,z,sides:8,r2:.12}); R.box('gold',.16,.24,.02,{x,y:y-.35,z,ry:.8}) }
    R.shade(.85); y += i === 4 ? rise : rise*.62
  }
  // The spire of nine rings.
  R.box('copper',2.4,.8,2.4,{y:y+.1,tone:.5}); R.ball('gold',.95,{y:y+.5,ry2:.6,sides:14,rows:7}); R.bar('gold',13.6,.17,{axis:'y',y:y+6.4,sides:8,r2:.09})
  for (let i = 0; i < 9; i++) { const r = 1.3-i*.075, v = y+1.9+i*.95; for (let k = 0; k < 16; k++) { const a = k*Math.PI/8, b = a+Math.PI/8; rod(R,'gold',[Math.sin(a)*r,v,Math.cos(a)*r],[Math.sin(b)*r,v,Math.cos(b)*r],.085,{sides:4}) } for (let k = 0; k < 4; k++) R.at(0,v,0,k*Math.PI/2,() => { R.box('gold',.07,.1,r,{z:r/2}); if (!low) R.bar('gold',.2,.07,{axis:'y',y:-.2,z:r,sides:5,r2:.03}) }) }
  round(4,() => { for (let i = 0; i < 4; i++) both(R,'gold',[[0,y+10.5+i*.5,0],[1.5-i*.28,y+11.1+i*.5,0],[.9-i*.2,y+11.7+i*.45,0],[0,y+11.2+i*.5,0]]) },R)
  R.ball('gold',.38,{y:y+13,sides:9,rows:6}); R.ball('gold',.24,{y:y+13.6,ry2:.4,sides:8,rows:5}); R.shade(.6)
}
function kinkaku(R,o) {
  const {low} = o, gold = 0xeab63c
  R.dye(STONE,() => R.box('ishi',27,5,22,{y:-2.5,skip:'d'})); R.dye(PALE,() => { for (let i = 0; i < (low ? 8 : 42); i++) { const k = low ? 8 : 42; R.box('wood',26,.18,21/k-.02,{y:.1,z:((i+.5)/k-.5)*21}) } })
  if (!low) for (let i = 0; i < 46; i++) { const a = i*2*Math.PI/46, m = Math.max(Math.abs(Math.cos(a))/13.8,Math.abs(Math.sin(a))/11.2); R.dye(0x8c887c,() => R.ball('stone',.5+R.rnd()*.6,{x:Math.cos(a)/m,y:-1.5-R.rnd()*.5,z:Math.sin(a)/m,ry2:.45+R.rnd()*.3,sides:7,rows:5})) }
  storey(R,20,15.4,.2,5.2,WOODS[0],{n:5,m:4,kinds:['paper','wood','plaster'],low,arms:1,caps:null}); R.dye(WOODS[1],() => R.box('beam',25,.3,20.4,{y:5.4})); R.shadeBy(25,.3,20.4,{y:5.4})
  R.dye(gold,() => { for (const [w,d,y,h,n,m] of [[20,15.4,5.6,5,5,4],[11.6,11.6,12.9,4.8,3,3]]) storey(R,w,d,y,h,null,{n,m,kinds:['paper','gold','gold'],rail:true,low,arms:2,hue:0xd9a530,mat:'gold',caps:null}) })
  sweep(R,28,23,10,10.6,3.2,'thatch',0xc79434,{lift:1.1,flat:8,low}); sweep(R,18.6,18.6,0,17.7,4.6,'thatch',0xc79434,{lift:1.1,low}); R.shade(.7)
  // The phoenix.
  R.box('gold',.9,.5,.9,{y:22.2}); R.ball('gold',.42,{y:23.7,ry2:.42,sides:10,rows:7}); R.ball('gold',.34,{y:23.75,z:-.4,sides:8,rows:6}); rod(R,'gold',[0,23.9,.3],[0,24.75,.62],.13,{sides:6,r2:.08}); R.ball('gold',.16,{y:24.85,z:.68,sides:7,rows:5}); rod(R,'gold',[0,24.85,.8],[0,24.78,1.08],.05,{sides:4,r2:.01}); for (const s of [.16,-.16]) rod(R,'gold',[s,23.4,0],[s,22.4,.05],.05,{sides:4})
  for (const s of [1,-1]) for (let i = 0; i < 6; i++) both(R,'gold',[[s*.3,23.75,.25-i*.09],[s*(1.9-i*.12),25.3-i*.24,-.1-i*.16],[s*(1.7-i*.12),25-i*.24,-.3-i*.16],[s*.3,23.6,.05-i*.09]]); for (let i = 0; i < 7; i++) both(R,'gold',[[-.1,23.7,-.6],[.1,23.7,-.6],[(i-3)*.3+.08,25.4-Math.abs(i-3)*.2,-1.9],[(i-3)*.3-.08,25.4-Math.abs(i-3)*.2,-1.9]])
  // Its fishing deck, out over the water.
  R.at(-14,0,6,0,() => { R.dye(PALE,() => { for (let i = 0; i < 14; i++) R.box('wood',8,.16,.47,{y:0,z:-3.25+i*.5}) }); for (const u of [-3.4,3]) for (const v of [-3,3]) { R.dye(WOODS[1],() => R.bar('beam',9.8,.17,{axis:'y',x:u,y:-1.1,z:v,sides:7})) } R.dye(WOODS[1],() => { for (const y of [.55,.95]) { R.box('beam',7.6,.09,.09,{y,z:3.4}); R.box('beam',.09,.09,6.8,{x:-3.8,y,grain:'z'}) } }); sweep(R,9.4,8.6,2,3.8,2.2,'thatch',WOODS[0],{lift:.6,low}); R.shade(.7) })
}
function hall(R,o) {
  const {low} = o; R.shadeBy(90,.1,40,{y:-.05}); plinth(R,60,17,-.5,.9,o); storey(R,54,11,.9,4.6,WOODS[0],{n:12,m:3,kinds:['paper','paper','plaster'],rail:true,low,arms:1,caps:null})
  sweep(R,64,20,36,5.5,7,'kawara',WOODS[1],{lift:1.1,low}); R.dye(WOODS[2],() => { for (let i = 0; i < 4; i++) R.box('wood',7,.22,.6,{y:.2+i*.23,z:9.8-i*.5}) }); R.shade(.9)
}
function temple(R,o) {
  const {low} = o
  plinth(R,52,30,-.4,1.4,o); storey(R,42,22,1.4,7.4,DEEP,{n:10,m:5,kinds:['door','paper','slats'],low,arms:2}); sweep(R,58,38,26,8.8,13.5,'thatch',DEEP,{lift:2,low}); R.shade(.85)
  R.dye(DEEP,() => { for (let j = -5; j <= 5; j++) R.bar('beam',7.4,.32,{axis:'y',x:j*4.4,y:5.1,z:15.4,sides:low ? 7 : 12}); R.box('beam',46,.5,.45,{y:8.2,z:15.4}); R.box('beam',46,.3,.35,{y:7.3,z:15.4}) })
  for (let j = -5; j < 5; j++) R.at(j*4.4+2.2,6.3,15.4,0,() => paper(R,.52,1.35,j%2 ? 0xd8412c : 0xf2dfb6,low))
  // The stage: planks, a rail with onion caps, and the lattice of posts
  // wedged together under it.
  const z0 = 14, z1 = 74, w = 40, y = 1.2
  R.dye(0xb59a72,() => { const n = low ? 20 : 92; for (let i = 0; i < n; i++) R.box('wood',w,.24,60/n-.025,{y:y-.12,z:z0+(i+.5)*60/n}); R.box('beam',w,.45,60,{y:y-.46,z:44,skip:'u'}) }); R.shadeBy(w,.7,60,{y:y-.35,z:44})
  const rail = (l,x,z,ry) => R.at(x,y,z,ry,() => R.dye(0x9a5a3c,() => { for (const [v,t] of [[.35,.1],[.7,.1],[1.1,.16]]) R.box('beam',l,t,t,{y:v}); const n = Math.round(l/2); for (let i = 0; i <= n; i++) { const u = (i/n-.5)*l, big = i%2 === 0; R.bar('beam',big ? 1.45 : 1,.09+(big ? .06 : 0),{axis:'y',x:u,y:big ? .72 : .5,sides:7}); if (big) { R.bar('copper',.16,.17,{axis:'y',x:u,y:1.42,sides:7}); R.ball('copper',.17,{x:u,y:1.62,ry2:.24,sides:8,rows:6}) } } }))
  for (const s of [1,-1]) rail(52,s*(w/2-.1),48,Math.PI/2); rail(w,0,z1-.1,0)
  R.dye(WOODS[2],() => { for (let r = 0; r < 6; r++) for (let j = 0; j < 7; j++) {
    const u = (j/6-.5)*(w-3), z = z1-1.5-r*5.4
    R.bar('beam',HILL.h+y-.7,.56,{axis:'y',x:u,y:(y-.7-HILL.h)/2,z,sides:low ? 6 : 12,caps:false}); R.dye(STONE,() => R.bar('ishi',.5,.95,{axis:'y',x:u,y:-HILL.h+.2,z,sides:9}))
    for (const h of [.18,.36,.54,.72,.9]) { const v = -HILL.h*(1-h); if (j < 6) R.box('beam',(w-3)/6+1.6,.5,.3,{x:u+(w-3)/12,y:v,z}); if (r < 5) R.box('beam',.3,.5,7,{x:u,y:v-.5,z:z-2.7,grain:'z'}); if (!low) { R.box('wood',.5,.14,.5,{x:u+.75,y:v+.3,z,tone:1.4}); R.box('kawara',.4,.05,1,{x:u,y:v+.3,z:z+.9,rx:.3}) } }
  } }); R.shade(.6)
}
// A paper lantern: ribs, black ends, a mark on it.
function paper(R,r,h,hue,low) {
  R.dye(hue,() => { const n = low ? 3 : 6; for (let i = 0; i < n; i++) { const a = t => Math.sin(Math.PI*(.18+.64*t)), y = t => (t-.5)*h; R.bar('lit',h/n,r*a(i/n),{axis:'y',y:y((i+.5)/n),sides:low ? 7 : 12,r2:r*a((i+1)/n),caps:false}) } })
  R.dye(INK,() => { for (const s of [1,-1]) R.bar('plaster',.1,r*.62,{axis:'y',y:s*h/2,sides:9}); if (!low) for (const s of [0,Math.PI]) R.at(0,0,0,s,() => { R.box('plaster',r*.6,h*.05,.03,{y:h*.1,z:r*1.0}); R.box('plaster',r*.08,h*.32,.03,{z:r*1.01}); R.box('plaster',r*.45,h*.05,.03,{y:-h*.08,z:r*1.01}) }) })
}
function dance(R,o) {
  const {low} = o; plinth(R,16,16,-.1,1.3,o); R.dye(PALE,() => { for (let i = 0; i < 24; i++) R.box('wood',14.6,.1,.6,{y:1.36,z:(i-11.5)*.61}) })
  R.dye(WOODS[0],() => { for (const u of [-6,0,6]) for (const v of [-6,0,6]) if (u || v) R.bar('beam',6.7,.28,{axis:'y',x:u,y:4.65,z:v,sides:low ? 7 : 12}); round(4,() => { R.box('beam',12.6,.4,.32,{y:7.6,z:6}); R.box('beam',12.6,.26,.26,{y:6.9,z:6}); for (const v of [.35,.75]) R.box('beam',12,.09,.09,{y:1.4+v,z:7}) },R) })
  sweep(R,22,22,7,8,6.5,'thatch',WOODS[0],{lift:1.4,flat:1,low}); R.shade(.85)
  round(4,() => { for (let j = 0; j < 9; j++) for (let r = 0; r < 3; r++) R.at((j-4)*1.7,5.5+r,7.3,0,() => paper(R,.36,.82,r%2 ? 0xf6e6c0 : 0xf2c98a,low)) },R)
}

// A timber townhouse: a lattice front, a low upper floor, a tiled roof
// sloping to the lane, a shop's curtain and a lantern. Front at +z.
function townhouse(R,{w,d,h,k},{low}) {
  const wood = WOODS[k%3], f = d/2, up = 3.7, e = f+1.1, r = h+3.1, tilt = Math.atan2(r-h+.35,e), len = Math.hypot(e,r-h+.35), o = {low}
  R.shadeBy(w,h,d,{y:h/2}); R.shadeBy(30,.1,30,{y:-.05})
  k%3 === 1 ? R.dye(WHITE,() => R.box('plaster',w,h,d,{y:h/2,skip:'ud'})) : R.dye(wood,() => R.box('beam',w,h,d,{y:h/2,skip:'ud',grain:'y'}))
  R.dye(STONE,() => R.box('ishi',w+.06,.35,d+.1,{y:.17,skip:'d'}))
  // The roof: its ridge runs along the lane.
  for (const s of [1,-1]) {
    const q = [[-w/2,h-.35,e],[w/2,h-.35,e],[w/2,r,0],[-w/2,r,0]], uv = [[-w/6,len/3],[w/6,len/3],[w/6,0],[-w/6,0]]
    R.at(0,0,0,s > 0 ? 0 : Math.PI,() => {
      R.face('kawara',q,{uvs:uv}); R.dye(wood,() => R.face('beam',[[w/2,h-.5,e],[-w/2,h-.5,e],[-w/2,h+.1,f-.3],[w/2,h+.1,f-.3]],{tone:.6})); R.face('kawara',[[-w/2,h-.5,e],[w/2,h-.5,e],[w/2,h-.35,e],[-w/2,h-.35,e]],{tone:.6})
      if (s > 0 || !low) { const n = Math.round(w/(low ? 1 : .42)); for (let i = 0; i <= n; i++) { const u = (i/n-.5)*(w-.14); rod(R,'kawara',[u,h-.3,e+.03],[u,r+.04,0],.085,{sides:3,caps:true,tone:.8+R.rnd()*.4}); if (s > 0 && !low) { R.bar('kawara',.08,.11,{axis:'z',x:u,y:h-.32,z:e+.05,sides:7,tone:1.3}); if (i%2) R.dye(wood,() => rod(R,'beam',[u,h-.56,e-.05],[u,h-.02,f],.055,{sides:4})) } } }
      if (s > 0) R.bar('copper',w,.07,{y:h-.47,z:e+.1,sides:4,arc:Math.PI,a0:Math.PI/2,caps:false})
    })
    const g = [[s*w/2,h,f],[s*w/2,h,-f],[s*w/2,r-.2,0]]; R.dye(WHITE,() => R.face('plaster',s > 0 ? g : [g[1],g[0],g[2]]))
  }
  for (let i = 0; i < 3; i++) R.box('kawara',w+.04-i*.02,.16,.5-i*.1,{y:r+.1+i*.16,tone:i%2 ? 1.1 : .75}); R.bar('kawara',w,.13,{y:r+.58,sides:6}); for (const s of [1,-1]) R.box('kawara',.16,.7,.6,{x:s*(w/2),y:r+.35,tone:.8}); R.shadeBy(w,.2,1.2,{y:h-.3,z:f+.6})
  // The pent roof over the shop.
  { const q = [[-w/2,up-.5,f+1.5],[w/2,up-.5,f+1.5],[w/2,up+.4,f],[-w/2,up+.4,f]]; R.face('kawara',q,{uvs:[[-w/6,.58],[w/6,.58],[w/6,0],[-w/6,0]]}); R.dye(wood,() => R.face('beam',[[w/2,up-.58,f+1.5],[-w/2,up-.58,f+1.5],[-w/2,up+.3,f],[w/2,up+.3,f]],{tone:.6})); const n = Math.round(w/(low ? 1 : .42)); for (let i = 0; i <= n; i++) { const u = (i/n-.5)*(w-.14); rod(R,'kawara',[u,up-.46,f+1.53],[u,up+.42,f],.08,{sides:3,caps:true,tone:.8+R.rnd()*.4}); if (!low) { R.bar('kawara',.08,.1,{axis:'z',x:u,y:up-.47,z:f+1.55,sides:7,tone:1.3}); if (i%2) R.dye(wood,() => rod(R,'beam',[u,up-.66,f+1.4],[u,up+.12,f],.05,{sides:4})) } } R.shadeBy(w,.12,1.5,{y:up,z:f+.75}) }
  const door = k%2 ? w*.24 : -w*.24, step = low ? .3 : .13
  R.lodger = R.rnd(); R.face('lit',[[-w/2+.3,.5,f+.03],[w/2-.3,.5,f+.03],[w/2-.3,2.9,f+.03],[-w/2+.3,2.9,f+.03]]); R.lodger = null
  R.dye(wood,() => {
    for (let u = -w/2+.28; u < w/2-.2; u += step) if (Math.abs(u-door) > .98) R.box('beam',.045,2.45,.07,{x:u,y:1.75,z:f+.12,grain:'y',skip:'bud'}); for (const y of [1.15,2.1]) for (const s of [1,-1]) { const a = s > 0 ? door+.98 : -w/2+.2, b = s > 0 ? w/2-.2 : door-.98; if (b-a > .3) R.box('beam',b-a,.05,.09,{x:(a+b)/2,y,z:f+.1,skip:'b'}) }
    R.box('beam',w,.5,.26,{y:.38,z:f+.1}); R.box('beam',w,.24,.24,{y:3.02,z:f+.1}); R.box('beam',w,.16,.14,{y:up-.68,z:f+1.4}); for (const s of [1,-1]) { R.box('beam',.2,h,.2,{x:s*(w/2-.1),y:h/2,z:f+.05,grain:'y'}); R.box('beam',.12,2.7,.16,{x:door+s*.98,y:1.6,z:f+.14,grain:'y'}) }
    // The door slides: one leaf of paper on a grid.
    for (let i = 0; i < 5; i++) R.box('beam',.05,2.45,.05,{x:door-.9+i*.45,y:1.5,z:f+.08,skip:'bud'}); for (let i = 0; i < 6; i++) R.box('beam',1.85,.035,.05,{x:door,y:.6+i*.42,z:f+.08,skip:'blr'})
  })
  const hue = [0x2c4a7c,0xa83a2c,0x51663f,0x74406a][k%4]
  for (let i = 0; i < 4; i++) R.dye(hue,() => { const x = door-.72+i*.48, b = (R.rnd()-.5)*.12; both(R,'cloth',[[x-.22,1.95,f+.42+b],[x+.22,1.95,f+.42-b],[x+.23,2.9,f+.38],[x-.23,2.9,f+.38]]) }); R.dye(0xf4efe2,() => { for (const s of [-.24,.24]) R.at(door+s*1.0,2.45,f+.46,-Math.PI/2,() => R.bar('cloth',.02,.13,{sides:10})) }); rod(R,'wood',[door-1.05,2.93,f+.38],[door+1.05,2.93,f+.38],.035,{sides:5})
  // Above: a slatted window the width of the front.
  const y0 = up+.85, y1 = h-.75
  if (y1-y0 > .4) { R.lodger = R.rnd(); R.face(k%3 ? 'lit' : 'dark',[[-w/2+.5,y0,f+.03],[w/2-.5,y0,f+.03],[w/2-.5,y1,f+.03],[-w/2+.5,y1,f+.03]]); R.lodger = null; (k%3 === 1 ? d => R.dye(0xe6dfce,d) : d => R.dye(wood,d))(() => { for (let u = -w/2+.5; u < w/2-.4; u += low ? .4 : .21) R.box(k%3 === 1 ? 'plaster' : 'beam',.1,y1-y0,.1,{x:u,y:(y0+y1)/2,z:f+.08,grain:'y',skip:'bud'}); for (const y of [y0,y1]) R.box(k%3 === 1 ? 'plaster' : 'beam',w-.7,.12,.14,{y,z:f+.08,skip:'b'}) })
    // Reed blinds half let down.
    if (k%3 === 2) for (const s of [1,-1]) R.dye(0xc9ab72,() => R.box('thatch',w*.36,(y1-y0)*.62,.03,{x:s*w*.2,y:y1-(y1-y0)*.31,z:f+.2,grain:'y'})) }
  if (k%2) { R.at(-door,2.35,f+1.25,0,() => paper(R,.36,.85,k%4 === 1 ? 0xe04a30 : 0xf3e0b4,low)); rod(R,'iron',[-door,2.8,f+1.25],[-door,up-.55,f+1.25],.012,{sides:3}) }
  // By the wall: the curved bamboo guard, a bench, pots, a signboard.
  const s = -Math.sign(door)
  if (k%3 !== 0) R.dye(0xb99a5e,() => { for (let i = 0; i < (low ? 5 : 15); i++) { const u = s*(.5+i*(low ? .45 : .15)); if (Math.abs(u) > w/2-.2) break; rod(R,'wood',[u,.0,f+.72],[u,.55,f+.55],.05,{sides:4}); rod(R,'wood',[u,.55,f+.55],[u,.95,f+.2],.05,{sides:4}) } for (const [y,z] of [[.3,.66],[.75,.4]]) R.box('wood',2.2,.05,.06,{x:s*1.6,y,z:f+z}) })
  else { R.dye(wood,() => { R.box('beam',1.6,.08,.46,{x:-door,y:.45,z:f+.75}); for (const q of [.65,-.65]) R.box('beam',.08,.42,.4,{x:-door+q,y:.21,z:f+.75}) }); R.dye(0xb03028,() => R.box('cloth',1.1,.03,.5,{x:-door,y:.505,z:f+.75})) }
  R.dye(0x6b4a3a,() => R.bar('plaster',.42,.16,{axis:'y',x:s*(w/2-.35),y:.21,z:f+.62,sides:9,r2:.22})); R.card(3,s*(w/2-.35),.36,f+.62,.85,.75); if (k%4 === 1) { R.box('wood',.1,1.7,.75,{x:w/2-.12,y:4.6,z:f+1.05,grain:'y'}); if (!low) for (const q of [1,-1]) R.dye(INK,() => { for (let i = 0; i < 4; i++) R.box('plaster',.02,.09,.4,{x:w/2-.12+q*.055,y:5.15-i*.36,z:f+1.05}) }) }
  R.shade(.9)
}
function bamboo(R,{low}) {
  for (const [u,v,tall,a,i] of CANES) {
    if (low && i%2) continue
    const lean = tall*.06, x = X0+u, z = Z0+v, at = t => [x+Math.sin(a)*lean*t*t,STREET+tall*t,z+Math.cos(a)*lean*t*t], hue = [0x86a84c,0x9ab85a,0x6f9444,0xb0b060][i%4], n = low ? 3 : 8
    R.dye(hue,() => { for (let j = 0; j < n; j++) { const t = j/n, p = at(t), q = at((j+1)/n); rod(R,'plaster',p,q,.085*(1-t*.5),{sides:low ? 4 : 6,r2:.085*(1-(j+1)/n*.5),tone:.8+R.rnd()*.4}); if (!low) R.bar('plaster',.05,.1*(1-t*.5),{axis:'y',x:p[0],y:p[1],z:p[2],sides:6,caps:false,tone:1.6}) } })
    // Sprays of narrow leaves on thin twigs.
    R.dye([0x6d9a38,0x86ac48,0x5a8a34][i%3],() => { for (let j = 0; j < (low ? 7 : 15); j++) { const t = .4+.59*R.rnd()**.8, p = at(t), b = R.rnd()*6.28, l = .7+R.rnd()*.9, e = [p[0]+Math.sin(b)*l,p[1]+.25-R.rnd()*.5,p[2]+Math.cos(b)*l]; for (let g = 0; g < 3; g++) { const c = b+(g-1)*.8, L = .55+R.rnd()*.45, s = g/3, o = [p[0]+(e[0]-p[0])*(1-s*.4),p[1]+(e[1]-p[1])*(1-s*.4),p[2]+(e[2]-p[2])*(1-s*.4)], T = [o[0]+Math.sin(c)*L,o[1]-.22-R.rnd()*.3,o[2]+Math.cos(c)*L], w = .1; both(R,'stucco',[[o[0]-Math.cos(c)*w,o[1]-.05,o[2]+Math.sin(c)*w],[o[0]+Math.cos(c)*w,o[1]-.05,o[2]-Math.sin(c)*w],T],{tone:.7+R.rnd()*.7}) } } })
  }
  // The fence of bound brushwood along the walk.
  for (const s of [1,-1]) R.at(X0+278.2+s*2.7,STREET,Z0+66.5,0,() => { R.dye(0x9a7c50,() => R.box('thatch',.2,1.25,111,{y:.65,grain:'y'})); R.dye(0xb99a5e,() => { for (const y of [.35,.95]) for (const q of [1,-1]) R.bar('wood',111,.045,{axis:'z',x:q*.13,y,sides:5}); R.bar('wood',111,.08,{axis:'z',y:1.32,sides:6}); for (let z = -55; z <= 55; z += 2.5) R.box('beam',.12,1.45,.12,{y:.72,z,grain:'y'}) }) })
  R.shadeBy(60,.1,120,{x:X0+279,y:STREET-.05,z:Z0+64}); R.from = R.n; R.occ = []
}
const DRAW = {gate:(R,o) => { torii(R,28,19,{great:true,...o}); R.shade(.6) },pagoda,kinkaku,hall,temple,dance,bamboo:null}

// What a worker is asked for: one of the parts in full.
export function precinct({k,low = false}) {
  const R = new Real(794+k.length*31), o = {low}, g = GREAT.find(g => g.name === k)
  if (k === 'bamboo') bamboo(R,o)
  else if (k.startsWith('lane')) for (const h of LANE) { if ((h.side < 0) !== (k === 'laneWest')) continue; R.seed = 5001+h.k*7919; R.at(X0+h.u,STREET,Z0+h.v,h.yaw,() => townhouse(R,h,o)) }
  else if (k.startsWith('gates')) GATES.forEach(([u,y,v,yaw]) => { if ((yaw !== 0) === (k === 'gatesLow')) R.at(X0+u,STREET+y,Z0+v,yaw,() => torii(R,5.2,3.5,{slim:1.25,...o})) })
  else if (k === 'lanterns') for (const [u,v,t] of LANTERNS) R.at(X0+u,STREET,Z0+v,0,() => lantern(R,t/2.5,o))
  else R.at(X0+g.u,STREET+g.y,Z0+g.v,g.yaw,() => DRAW[k](R,o))
  return R.geometry()
}
export function show(ctx,paint,{centre,reach,make}) {
  const low = !!ctx.low, near = {lanterns:60,bamboo:90,laneWest:90,laneEast:90,gatesLow:80,gatesHigh:80}
  return parts(ctx,paint,{title:'Kyoto',centre,reach,maker:'precinct',make,list:GREAT.map(g => ({name:g.name,box:around(X0+g.u,Z0+g.v,g.r),near:(near[g.name] ?? 170)*(low ? .5 : 1),full:{k:g.name,low},plain:{grand:g.name}}))})
}
