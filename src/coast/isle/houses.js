// All that is built on the coral island: villas on stilts over the lagoon and
// the boardwalk to them, thatched huts on the sand, the boats' jetty, and
// what lies about a beach: loungers under straw, swings and hammocks over the
// shallows, dhonis drawn up. Photographed wood and thatch (island/real), told
// as a piece of the harbour (island/water/index.js) and built by a worker as
// the player nears it (island/water/late.js).
import {rng} from '../../world/batch.js'
import {Site} from '../../island/abroad/kit.js'
import {Batch} from '../../island/water/kit.js'
import {dyed} from '../../island/real/layers.js'
import {PLACE,WATER,DECK,WALK,JETTY,HUTS,BAR,SHORE,world,inland,slope,villas,palms,free} from './layout.js'

const boards = [0xb39a78,0xa58c6b,0xbfa684,0x9c8566].map(c => dyed('wood',c,{kind:'wood'}))
const dark = dyed('beam',0x6d5238,{color:0x5a4430,kind:'wood'}), walls = dyed('wood',0xa87e52,{color:0x8a6844,kind:'wood'}), pale = dyed('wood',0xd9c8a8,{color:0xcbb894,kind:'wood'})
const thatch = [0xb79d70,0xa88e64,0xc2a97c].map(c => dyed('thatch',c,{color:0x9a8460,kind:'wood'})), under = dyed('thatch',0x6e5a3e,{color:0x5e4c34,kind:'wood'})
const pile = dyed('beam',0x6b5a45,{color:0x4d4032,kind:'wood'}), rope = {color:0xc9b083,kind:'cloth'}, linen = {color:0xf3eee2,kind:'cloth'}, aqua = {color:0x4fb3b0,kind:'cloth'}
const glass = {color:0xe8923c,kind:'glass',glow:-.86}, lamp = {color:0xffce8c,kind:'light',glow:-1.7}, iron = {color:0x3b3a38,kind:'iron'}

// A thatched roof of four slopes over w by d, laid in courses, each a little
// proud of the one above, with a ragged edge. Its ridge runs along the width.
function roof(S,w,d,y,h,rnd,{courses = 6,cap = true,fringe = true} = {}) {
  const b = S.near, W = w/2, D = d/2, r = Math.max(.12,W-D)
  // How far in and how high at t up the slope: a soft hollow, as straw hangs.
  const at = t => [W+(r-W)*t,D*(1-t)+.05*t,y+h*(t+.16*Math.sin(t*Math.PI)*-1*(1-t))]
  for (let k = 0; k < courses; k++) {
    const [a,c,e] = at(k/courses), [p,q,g] = at((k+1)/courses+.03/courses), o = .09, s = thatch[k%3], low = e-.10
    const A = a+(k ? o : 0), B = c+(k ? o : 0)
    b.quad([-A,low,B],[A,low,B],[p,g,q],[-p,g,q],s); b.quad([A,low,-B],[-A,low,-B],[-p,g,-q],[p,g,-q],s)
    b.quad([A,low,B],[A,low,-B],[p,g,-q],[p,g,q],s); b.quad([-A,low,-B],[-A,low,B],[-p,g,q],[-p,g,-q],s)
    if (k) continue
    // Its underside, and the straw's cut edge.
    b.quad([-A+.1,low+.02,-B+.1],[A-.1,low+.02,-B+.1],[A-.1,low+.02,B-.1],[-A+.1,low+.02,B-.1],under)
  }
  if (fringe) for (const [n,len,x0,z0,dx,dz] of [[Math.round(w/.34),w,-W,D,1,0],[Math.round(w/.34),w,-W,-D,1,0],[Math.round(d/.34),d,W,-D,0,1],[Math.round(d/.34),d,-W,-D,0,1]])
    for (let i = 0; i < n; i++) { const t = (i+.5)/n*len, l = .26+rnd()*.20; b.box(x0+dx*t,y-.02-l/2,z0+dz*t,dx ? len/n*1.05 : .16+rnd()*.06,l,dx ? .16+rnd()*.06 : len/n*1.05,thatch[Math.floor(rnd()*3)]) }
  if (cap) { b.rod([-r-.35,y+h+.0,0],[r+.35,y+h+.0,0],.21,thatch[2],7); for (let i = -2; i <= 2; i++) b.beam([i*r*.45,y+h+.22,-.34],[i*r*.45,y+h-.12,.42],.07,.07,dark) }
  const f = S.far, u = {color:0xa08a64,kind:'wood'}
  f.quad([-W,y-.25,D],[W,y-.25,D],[r,y+h,0],[-r,y+h,0],u); f.quad([W,y-.25,-D],[-W,y-.25,-D],[-r,y+h,0],[r,y+h,0],u)
  f.tri([W,y-.25,D],[W,y-.25,-D],[r,y+h,0],u); f.tri([-W,y-.25,-D],[-W,y-.25,D],[-r,y+h,0],u)
  // Two blocks to stand on, low and high.
  S.mass(0,y,0,w*.86,h*.42,d*.82,null); S.mass(0,y+h*.42,0,w*.5,h*.36,d*.42,null)
}
// A round one: a cone in courses. For parasols and the pavilion.
function cone(S,x,y,z,r,h,rnd,{sides = 18,courses = 4,solid = true} = {}) {
  const b = S.near
  for (let k = 0; k < courses; k++) { const a = k/courses, c = (k+1)/courses; b.rod([x,y+h*a-(k ? .07 : 0),z],[x,y+h*c,z],r*(1-a)+(k ? .06 : 0),thatch[k%3],sides,Math.max(.02,r*(1-c)),false) }
  for (let i = 0; i < sides*2; i++) { const a = i/sides*Math.PI, l = .14+rnd()*.16; b.box(x+Math.sin(a)*(r-.03),y-l/2+.05,z+Math.cos(a)*(r-.03),Math.PI*r/sides*1.05,l,.05,thatch[i%3],a) }
  S.far.rod([x,y-.1,z],[x,y+h,z],r,{color:0xa08a64,kind:'wood'},6,.05)
  if (solid) S.drum(x,y,z,h*.5,r*.7,null)
}
// Boards laid across a way from (0, y, z0) to z1, w wide.
function planks(S,w,z0,z1,y,rnd,step = .27) {
  const n = Math.max(1,Math.round((z1-z0)/step)), l = (z1-z0)/n
  for (let i = 0; i < n; i++) S.near.box((rnd()-.5)*.03,y-.03+(rnd()-.5)*.010,z0+(i+.5)*l,w+(rnd()-.5)*.05,.06,l-.022,boards[Math.floor(rnd()*4)])
}
function lounger(S,x,y,z,yaw,colour = linen) {
  for (const b of [S.near]) {
    b.push(x,y,z,yaw)
    for (const s of [1,-1]) { b.box(s*.31,.30,.05,.05,.07,1.9,dark); for (const q of [-.72,.75]) b.box(s*.31,.14,q,.05,.28,.06,dark) }
    b.box(0,.38,.32,.64,.10,1.30,colour); b.beam([0,.37,-.32],[0,.80,-.95],.64,.10,colour,[1,0,0]); b.box(0,.80,-.86,.44,.11,.24,colour === linen ? aqua : linen)
    b.pop()
  }
}
function parasol(S,x,y,z,rnd) { S.near.rod([x,y-.3,z],[x,y+2.35,z],.045,dark,6); cone(S,x,y+1.95,z,1.35,.72,rnd,{sides:14,courses:3,solid:false}) }
const lantern = (S,x,y,z,size = .11,shine = .8) => { S.near.box(x,y,z,size,size*1.5,size,lamp); S.near.box(x,y+size*.95,z,size*1.5,size*.3,size*1.5,dark); S.lamps.bulb(S.world(x,y,z),.17,0xffc276,shine) }

// A villa over the water, its deck at y = 0, open toward +z. off: how far
// behind its middle the boardwalk runs.
function villa(S,rnd,off,k) {
  const b = S.near, back = -5.6, front = 2.3, W = 4.4, H = 2.75
  for (const x of [-5.7,-1.9,1.9,5.7]) for (const z of [-6.8,-1.5,3,7.6]) b.rod([x,-DECK-2.9,z],[x,-.2,z],.15,pile,8,.13)
  for (const z of [-6.8,-1.5,3,7.6]) b.box(0,-.21,z,12.3,.2,.2,dark)
  planks(S,12.4,-7.3,8,0,rnd)
  S.mass(0,-.3,.35,12.4,.3,15.3,null,{tag:'pier'}); S.far.box(0,-.15,.35,12.4,.3,15.3,{color:0x9c8566,kind:'wood'})
  // The way over from the boardwalk.
  planks(S,1.7,-off+1.2,-7.3,0,rnd); S.mass(0,-.3,(-off+1.2-7.3)/2,1.7,.3,off-8.5+.6,null,{tag:'pier'})
  for (const s of [1,-1]) b.box(s*.7,-.16,(-off+1.2-7.3)/2,.12,.2,off-8.5,dark)
  // Walls of boards between posts, and the front all windows.
  const mid = (back+front)/2, D = front-back
  S.mass(0,0,mid,2*W,H,D,null); S.far.box(0,H/2,mid,2*W,H,D,{color:0x8a6844,kind:'wood'})
  for (const s of [1,-1]) {
    b.box(s*W,H/2,mid,.14,H,D,walls)
    for (let i = 0; i < 9; i++) b.box(s*(W+.08),.28+i*.30,mid,.04,.035,D-.1,dark)
    b.box(s*(W+.10),1.45,mid+.6,.06,1.25,1.7,glass); for (const q of [-.9,0,.9]) b.box(s*(W+.13),1.45,mid+.6+q,.07,1.35,.08,dark); for (const q of [-.67,.67]) b.box(s*(W+.13),1.45+q,mid+.6,.07,.08,1.9,dark)
    for (const z of [back,mid-1.2,front]) b.rod([s*(W+.02),0,z],[s*(W+.02),H+.2,z],.13,dark,8)
  }
  b.box(0,H/2,back,2*W,H,.14,walls); b.box(-1.9,1.05,back-.09,1,2.1,.08,dark); b.box(1.5,1.6,back-.09,1.5,.8,.06,glass)
  for (let i = 0; i < 4; i++) {
    const x = (i-1.5)*2.08
    b.box(x,1.18,front+.0,1.92,2.24,.06,glass)
    for (const s of [1,-1]) b.box(x+s*.96,1.2,front+.03,.09,2.34,.10,pale)
    b.box(x,2.34,front+.03,2,.10,.10,pale); b.box(x,.10,front+.03,2,.14,.10,pale)
    // Curtains drawn to the sides.
    if (i === 0 || i === 3) for (let q = 0; q < 5; q++) b.box(x+(i ? 1 : -1)*(.78-q*.12),1.2,front+.045+.012*(q&1),.10,2.05,.03,linen)
  }
  b.box(0,2.58,front,2*W,.34,.16,walls)
  // The eaves come forward over the porch on posts.
  for (const x of [-5.1,5.1]) { b.rod([x,0,4.1],[x,H+.05,4.1],.12,dark,8); b.beam([x,H-.65,4.1],[x-Math.sign(x)*.8,H,4.1],.09,.09,dark) }
  b.box(0,H+.05,4.1,10.6,.2,.2,dark)
  within(S,0,mid+.9,0,() => roof(S,11.8,11.4,H+.1,3.9,rnd))
  // The deck: two loungers under straw, a table, a rail of rope, steps down
  // into the sea.
  lounger(S,-4.3,0,5.6,.18); lounger(S,-2.9,0,5.7,.10); parasol(S,-3.6,0,4.75,rnd)
  b.rod([3.6,0,5.4],[3.6,.55,5.4],.05,dark,6); b.rod([3.6,.55,5.4],[3.6,.60,5.4],.42,pale,12)
  for (const s of [1,-1]) { b.box(3.6+s*.8,.42,5.4,.5,.07,.5,pale); for (const p of [.2,-.2]) for (const q of [.2,-.2]) b.box(3.6+s*.8+p,.2,5.4+q,.05,.4,.05,dark); b.box(3.6+s*1.03,.70,5.4,.05,.5,.5,pale) }
  for (const s of [1,-1]) for (let i = 0; i < 4; i++) { const z = 3.4+i*1.5, x = s*6.1; b.rod([x,-.2,z],[x,.95,z],.055,dark,6); if (i < 3) for (const y of [.5,.88]) { b.beam([x,y,z],[x,y-.07,z+.75],.03,.03,rope); b.beam([x,y-.07,z+.75],[x,y,z+1.5],.03,.03,rope) } }
  const x0 = k%2 ? 2.6 : -.2, run = 4.4, drop = DECK+1.0
  for (let i = 0; i < 10; i++) b.box(x0,-(i+.5)/10*drop-.02,8+(i+.5)/10*run,1.5,.07,.34,boards[i%4])
  for (const s of [1,-1]) { b.beam([x0+s*.78,-.05,8],[x0+s*.78,-drop-.05,8+run],.09,.22,dark,[0,1,0]); b.rod([x0+s*.78,-.9,8.7],[x0+s*.78,.95,8.1],.04,dark,5) }
  ramp(S,x0,8,run,1.6,0,-drop)
  // A net slung over the water at the deck's corner.
  if (k%3 === 0) { const X = k%2 ? -4.4 : 4.4; for (let i = 0; i <= 8; i++) { b.beam([X-1.4+i*.35,-.05-.12*Math.sin(i/8*3.14),8],[X-1.4+i*.35,-.05-.12*Math.sin(i/8*3.14),10.4],.025,.025,rope); b.beam([X-1.4,-.08,8+i*.3],[X+1.4,-.08,8+i*.3],.025,.025,rope) } for (const s of [1,-1]) { b.rod([X+s*1.45,-.05,7.8],[X+s*1.45,-.05,10.5],.06,dark,6); b.rod([X+s*1.45,-DECK-2.6,10.4],[X+s*1.45,.05,10.4],.10,pile,7) } b.rod([X-1.5,-.05,10.4],[X+1.5,-.05,10.4],.06,dark,6); S.mass(X,-.2,9.2,2.8,.2,2.4,null,{tag:'pier'}) }
  for (const x of [-4,0,4]) { b.rod([x,H,3.4],[x,H-.35,3.4],.012,iron,4); lantern(S,x,H-.45,3.4,.14,1) }
  lantern(S,-1.05,2.3,back-.2); for (const s of [1,-1]) lantern(S,s*6.1,1.06,7.9,.10,.7)
}
// A frame within the frame: the batches' own go one inside the other.
function within(S,u,v,yaw,draw) {
  const old = S.frame, [x,y,z] = S.world(u,0,v), all = old.yaw+yaw
  S.frame = {x,y,z,yaw:all,c:Math.cos(all),s:Math.sin(all)}
  S.near.push(u,0,v,yaw); S.far.push(u,0,v,yaw)
  draw()
  S.near.pop(); S.far.pop()
  S.frame = old
}
// A slope to walk, from y0 at z0 out over `run` to y1.
function ramp(S,u,z0,run,w,y0,y1) {
  const [x,y,z] = S.world(u,(y0+y1)/2-.5,z0+run/2)
  S.box.list.push({x,y,z,w,h:1,d:run+.2,yaw:S.frame.yaw,slope:(y1-y0)/run,tag:'pier',grip:true,roof:true,camera:true})
}

// A hut on the sand with a porch, its floor a step over it.
function hut(S,rnd,k) {
  const b = S.near, H = 2.5, F = .32
  for (const x of [-3,0,3]) for (const z of [-2.7,.6,3.6]) b.rod([x,-.8,z],[x,F-.05,z],.14,pile,7)
  planks2(S,6.8,-2.9,4,F,rnd); S.mass(0,-.8,.55,6.8,.8+F,6.9,null,{tag:'pier'})
  S.mass(0,F,-.9,6,H,4,null); S.far.box(0,F+H/2,-.9,6,H,4,{color:0x8a6844,kind:'wood'})
  for (const s of [1,-1]) { b.box(s*3,F+H/2,-.9,.12,H,4,walls); b.box(s*3.05,F+1.45,-.9,.06,1,1.2,glass); for (const z of [-2.9,1.1]) b.rod([s*3,F,z],[s*3,F+H+.1,z],.11,dark,7); b.rod([s*3,F,3.7],[s*3,F+H,3.7],.10,dark,7) }
  b.box(0,F+H/2,-2.9,6,H,.12,walls); b.box(-1.75,F+H/2,1.1,2.5,H,.12,walls); b.box(2.1,F+H/2,1.1,1.8,H,.12,walls); b.box(.35,F+1.05,1.08,1.7,2.1,.06,glass); b.box(.35,F+2.3,1.1,1.7,.4,.12,walls)
  for (const x of [-.5,.35,1.2]) b.box(x,F+1.08,1.13,.07,2.16,.08,pale)
  b.box(-1.75,F+1.45,1.17,1.3,1,.05,glass); for (const q of [-.7,0,.7]) b.box(-1.75+q,F+1.45,1.2,.06,1.1,.06,pale)
  b.box(0,F+H,3.7,6.6,.16,.16,dark)
  within(S,0,.45,0,() => roof(S,8.4,8.6,F+H+.05,3.1,rnd,{courses:5}))
  b.box(.35,.14,4.25,1.6,.12,.5,boards[k%4])
  // A hammock on the porch or a bench.
  if (k%2) hammock(S,-2.4,F+1.25,2.5,2.6,F); else { b.box(-1.7,F+.42,1.75,1.9,.06,.5,pale); for (const x of [-2.5,-.9]) b.box(x,F+.2,1.75,.07,.4,.44,dark) }
  for (const x of [-2.6,2.6]) lantern(S,x,F+H-.25,3.6,.13,1)
}
const planks2 = (S,w,z0,z1,y,rnd) => planks(S,w,z0,z1,y,rnd,.24)
// A net hung from (x, y, z) over `long` metres along the width.
function hammock(S,x,y,z,long) {
  const b = S.near, n = 12, wide = .72, at = (i,j) => { const t = i/n, s = Math.sin(t*Math.PI); return [x+long*t,y-.62*s+Math.abs(j)*.16*s,z+j*wide/2*Math.min(1,s*1.8)] }
  for (let i = 0; i < n; i++) for (const [p,q,c] of [[-1,-.34,aqua],[-.34,.34,linen],[.34,1,aqua]]) b.quad(at(i,p),at(i+1,p),at(i+1,q),at(i,q),c)
}

// A dhoni, bow along +z: a broad hull of planks, its stem curved up high.
function dhoni(S,k) {
  const b = S.near, paint = [{color:0x2f9c9a,kind:'paint'},{color:0xf0ebdc,kind:'paint'},{color:0x2d6fa8,kind:'paint'}][k%3], n = 16, L = 4.9
  const half = t => .06+1.12*Math.sin(Math.min(1,.10+t*.95)*Math.PI)**.62*(t > .9 ? (1-t)*8+.2 : 1), rail = t => .78+1.0*Math.max(0,(t-.62)/.38)**2.1+.42*Math.max(0,(.2-t)/.2)**2, keel = t => .05+.62*Math.max(0,(t-.72)/.28)**2+.34*Math.max(0,(.15-t)/.15)**2
  const at = (i,j,s) => { const t = i/n, c = j/5, w = half(t), y0 = keel(t), y1 = rail(t); return [s*w*Math.sin(c*1.45)/.993,y0+(y1-y0)*(1-Math.cos(c*1.571)*(1-.12*c)),-L+2*L*t] }
  for (const s of [1,-1]) for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
    const c = j === 4 ? paint : j === 3 ? linen === paint ? pale : {color:0xf0ebdc,kind:'paint'} : boards[(i*3+j)%4]
    b.quad(at(i,j,s),at(i+1,j,s),at(i+1,j+1,s),at(i,j+1,s),j < 3 ? walls : c)
    if (j === 4) b.beam(at(i,5,s),at(i+1,5,s),.09,.07,dark,[0,1,0])
    if (j > 0 && j < 5) b.beam(at(i,j,s),at(i+1,j,s),.018,.018,dark,[0,1,0])
  }
  // The stem, carved and curling back.
  const z = L, stem = [[0,.55,z-.25],[0,1.35,z+.12],[0,2.15,z+.30],[0,2.75,z+.18],[0,3.02,z-.08]]
  for (let i = 0; i+1 < stem.length; i++) b.beam(stem[i],stem[i+1],.13,.30-.05*i,i > 1 ? paint : dark,[1,0,0])
  b.beam([0,.35,-z+.1],[0,1.45,-z-.12],.12,.26,dark,[1,0,0])
  // Floor, thwarts, a tiller, an awning on some.
  for (let i = 2; i < 14; i++) b.box(0,.34,-L+2*L*(i+.5)/n,half((i+.5)/n)*1.35,.05,.5,boards[i%4])
  for (const t of [.22,.40,.58,.76]) b.box(0,.68,-L+2*L*t,half(t)*1.86,.06,.34,pale)
  b.beam([0,1.25,-z-.05],[.25,1.35,-z+1.5],.06,.06,dark)
  if (k%3 !== 1) {
    for (const s of [1,-1]) for (const q of [-2.6,0]) b.rod([s*.9,.8,q],[s*.82,2.35,q],.04,dark,5)
    for (let i = 0; i < 6; i++) { const f = c => { const a = (c/6-.5)*2.2; return [Math.sin(a)*1.02,2.30+Math.cos(a)*.34-.14] }, [x0,y0] = f(i), [x1,y1] = f(i+1); b.quad([x0,y0,.25],[x1,y1,.25],[x1,y1,-2.85],[x0,y0,-2.85],i%2 ? linen : aqua) }
  }
  S.far.box(0,.5,0,2,.9,9,{color:0x6f8a80,kind:'wood'})
  S.mass(0,-.2,0,2.1,1.0,8.6,null,{tag:'pier'})
}

export function houses({plain = false} = {}) {
  const S = new Site(plain), rnd = rng(5150), {near,far} = S, turn = PLACE.yaw
  // (u, v) of the island, y over the water, its front turned to `yaw`.
  const put = (u,v,y,yaw,draw) => { const [x,z] = world(u,v); S.at(x,WATER+y,z,yaw+turn,draw) }
  // Which way the water is from a point, and a point `d` metres inland there.
  const out = (u,v) => Math.atan2(inland(u-.5,v)-inland(u+.5,v),inland(u,v-.5)-inland(u,v+.5))
  const along = (u,v,d) => { for (let k = 0; k < 24; k++) { const a = out(u,v), e = inland(u,v)-d; u += Math.sin(a)*e*.8; v += Math.cos(a)*e*.8 } return [u,v,out(u,v)] }

  villas().forEach((q,k) => put(q.u,q.v,DECK,q.yaw,() => villa(S,rnd,q.off,k)))
  HUTS.forEach(([u,v,yaw],k) => put(u,v,slope(inland(u,v)),yaw,() => hut(S,rnd,k)))

  // The boardwalk: boards across it, all along its curve.
  for (let k = 0; k+1 < WALK.length; k++) {
    const [a,b] = [WALK[k],WALK[k+1]], l = Math.hypot(b[0]-a[0],b[1]-a[1]), yaw = Math.atan2(b[0]-a[0],b[1]-a[1])
    put(a[0],a[1],DECK,yaw,() => {
      planks(S,2.6,0,l,0,rnd)
      for (const s of [1,-1]) near.box(s*1.0,-.16,l/2,.14,.2,l+.06,dark)
      far.box(0,-.12,l/2,2.6,.24,l+.1,{color:0x9c8566,kind:'wood'})
      if (k%2 === 0) {
        near.box(0,-.22,0,2.7,.18,.18,dark)
        for (const s of [1,-1]) { near.rod([s*1.22,-DECK-2.8,0],[s*1.22,k%6 === 0 && s === (k%12 ? 1 : -1) ? 1.05 : .10,0],.115,pile,8,.10); if (k%6 === 0 && s === (k%12 ? 1 : -1)) lantern(S,s*1.22,1.16,0,.15,.9) }
      }
    })
    if (k%2 === 0) { const c = WALK[Math.min(WALK.length-1,k+2)], [x,z] = world((a[0]+c[0])/2,(a[1]+c[1])/2); S.box.plain(x,WATER+DECK-.15,z,2.6,.3,Math.hypot(c[0]-a[0],c[1]-a[1])+.7,{yaw:Math.atan2(c[0]-a[0],c[1]-a[1])+turn,tag:'pier'}) }
  }
  {
    // Up onto it from the sand.
    const [a,b] = WALK, yaw = Math.atan2(a[0]-b[0],a[1]-b[1]), run = 5, [u,v] = [a[0]+Math.sin(yaw)*run,a[1]+Math.cos(yaw)*run], y = slope(inland(u,v))
    put(a[0],a[1],DECK,yaw,() => { climb(S,run,2.6,y-DECK,rnd) })
  }

  // The jetty.
  const [hw,hd] = JETTY.head, long = JETTY.to-hd/2-JETTY.from
  put(JETTY.u,JETTY.from,DECK,0,() => {
    planks(S,JETTY.width,0,long,0,rnd); S.mass(0,-.3,long/2,JETTY.width,.3,long+.4,null,{tag:'pier'}); far.box(0,-.15,long/2,JETTY.width,.3,long,{color:0x9c8566,kind:'wood'})
    for (const s of [1,-1]) near.box(s*1.3,-.16,long/2,.16,.22,long,dark)
    for (let z = 1; z < long; z += 4.4) for (const s of [1,-1]) near.rod([s*1.62,-DECK-3.2,z],[s*1.62,.45,z],.14,pile,8,.12)
    for (let z = 5.4; z < long; z += 13.2) for (const s of [1]) { near.rod([s*1.62,.4,z],[s*1.62,2.6,z],.07,dark,7); near.beam([s*1.62,2.5,z],[s*.9,2.62,z],.06,.06,dark); lantern(S,s*.95,2.4,z,.16,1) }
    // Steps down into the water on one side, for swimmers.
    within(S,JETTY.width/2,47,Math.PI/2,() => {
      for (let i = 0; i < 10; i++) near.box(0,-(i+.5)/10*(DECK+1)-.02,(i+.5)/10*4.6,2,.07,.36,boards[i%4])
      for (const s of [1,-1]) near.beam([s*1.02,-.05,0],[s*1.02,-DECK-1.05,4.6],.09,.22,dark,[0,1,0])
      ramp(S,0,0,4.6,2.1,0,-DECK-1)
    })
  })
  put(JETTY.u,JETTY.from,DECK,Math.PI,() => climb(S,7,JETTY.width,slope(inland(JETTY.u,JETTY.from-7))-DECK,rnd))
  put(JETTY.u,JETTY.to,DECK,0,() => {
    planks(S,hw,-hd/2,hd/2,0,rnd); S.mass(0,-.3,0,hw,.3,hd,null,{tag:'pier'}); far.box(0,-.15,0,hw,.3,hd,{color:0x9c8566,kind:'wood'})
    for (let x = -hw/2+.2; x <= hw/2; x += 4.92) { for (const z of [-hd/2+.15,0,hd/2-.15]) near.rod([x,-DECK-3.4,z],[x,z ? .55 : -.1,z],.16,pile,8,.14); near.box(x,-.2,0,.2,.2,hd,dark) }
    // Posts to make fast to, wound with rope.
    for (const x of [-hw/2+.35,hw/2-.35]) for (const z of [-2.6,2.6]) { near.rod([x,-.1,z],[x,.62,z],.13,dark,8); for (let i = 0; i < 4; i++) near.rod([x,.24+i*.07,z],[x,.30+i*.07,z],.165,rope,9) }
    for (const x of [-9,0,9]) { near.rod([x,-.1,3.7],[x,.5,3.7],.11,dark,8); for (let i = 0; i < 3; i++) near.rod([x,.2+i*.07,3.7],[x,.26+i*.07,3.7],.14,rope,9) }
    // A shelter of straw on it, with benches.
    within(S,-9.5,-.6,0,() => {
      for (const x of [-2.2,2.2]) for (const z of [-1.9,1.9]) { near.rod([x,0,z],[x,2.6,z],.11,dark,8); S.drum(x,0,z,2.6,.12,null) }
      for (const z of [-1.9,1.9]) near.box(0,2.55,z,4.6,.16,.16,dark)
      near.box(0,.44,-1.7,4,.07,.5,pale); for (const x of [-1.8,0,1.8]) near.box(x,.22,-1.7,.08,.44,.44,dark)
      roof(S,6,5.4,2.65,2.1,rnd,{courses:4}); lantern(S,0,2.2,0,.17,1.1)
    })
    for (const x of [-14.6,3,14.6]) { near.rod([x,0,-3.6],[x,2.7,-3.6],.07,dark,7); lantern(S,x,2.75,-3.6,.17,1) }
  })

  // The bar under a round roof.
  put(BAR[0],BAR[1],slope(inland(BAR[0],BAR[1])),BAR[2],() => {
    for (let i = 0; i < 8; i++) { const a = (i+.5)*Math.PI/4, x = Math.sin(a)*3.9, z = Math.cos(a)*3.9; near.rod([x,-.4,z],[x,2.75,z],.13,dark,8); S.drum(x,0,z,2.7,.14,null); near.beam([x,2.7,z],[Math.sin(a+Math.PI/4)*3.9,2.7,Math.cos(a+Math.PI/4)*3.9],.13,.15,dark,[0,1,0]); lantern(S,x*.98,2.35,z*.98,.13,.9) }
    for (let i = 0; i < 14; i++) { const a = (i+1)*2*Math.PI/16; near.box(Math.sin(a)*2.1,.52,Math.cos(a)*2.1,.86,1.05,.10,walls,a); near.box(Math.sin(a)*2.18,1.08,Math.cos(a)*2.18,.94,.07,.52,pale,a); if (i%2) { const s = [Math.sin(a)*3,Math.cos(a)*3]; near.rod([s[0],0,s[1]],[s[0],.7,s[1]],.05,dark,6); near.rod([s[0],.7,s[1]],[s[0],.77,s[1]],.19,pale,10) } }
    S.drum(0,0,0,1.05,2.4,null)
    near.rod([0,0,0],[0,4.8,0],.17,dark,9); for (const y of [1.3,1.75]) { near.rod([0,y,0],[0,y+.05,0],.62,pale,14); for (let i = 0; i < 11; i++) { const a = i*.57; near.rod([Math.sin(a)*.5,y+.05,Math.cos(a)*.5],[Math.sin(a)*.5,y+.32,Math.cos(a)*.5],.045,{color:[0x4a7a4c,0xb98a3a,0xd8e6e2][i%3],kind:'glass',glow:0},6,.02) } }
    cone(S,0,2.7,0,5.1,3.1,rnd,{sides:28,courses:7})
  })

  // Loungers in pairs under straw, down both beaches.
  const clear = palms(), open = (u,v,r) => free(u,v,r) && clear.every(p => Math.hypot(p.u-u,p.v-v) > r)
  let set = 0
  for (let i = 3; i < SHORE.length; i += 7) {
    const [u,v,a] = along(...SHORE[i],10.5)
    if (u < -112 || Math.abs(u-JETTY.u) < 7 || Math.abs(inland(u,v)-10.5) > 1.2 || !open(u,v,1.9)) continue
    const y = slope(10.5)
    put(u,v,y,a,() => { parasol(S,0,0,-.4,rnd); for (const s of [1,-1]) lounger(S,s*1.15,.02,.1,s*-.06,set%3 === 1 ? aqua : linen); near.rod([0,-.1,.35],[0,.42,.35],.05,dark,6); near.rod([0,.42,.35],[0,.46,.35],.26,pale,10) })
    set++
  }
  // Swings and hammocks standing in the shallows.
  for (const [i,[u0,v0]] of [[-38,-70],[-66,72],[84,-66],[100,48]].entries()) {
    const [u,v,a] = along(u0,v0,-8), y = slope(-8)
    put(u,v,0,a,() => {
      const w = i%2 ? 1.75 : 1.5
      for (const s of [1,-1]) { near.rod([s*w,y-.6,0],[s*w*.96,2.55,0],.095,pile,8,.075); near.beam([s*w,1.9,0],[s*(w-.55),2.45,0],.07,.07,dark) }
      if (i%2) hammock(S,-w,1.45,0,2*w)
      else {
        near.rod([-w-.3,2.5,0],[w+.3,2.5,0],.085,dark,8)
        for (const s of [1,-1]) near.rod([s*.62,2.5,0],[s*.62,.52,.0],.018,rope,4)
        near.box(0,.5,0,1.5,.055,.40,pale)
      }
    })
  }
  // Dhonis drawn up on the sand.
  for (const [i,[u0,v0]] of [[-96,46],[-84,51],[70,52],[-118,-20]].entries()) {
    const [u,v,a] = along(u0,v0,5.2)
    put(u,v,slope(5.2)-.10,a+(i%2 ? .35 : -.2),() => dhoni(S,i))
  }
  return {name:'Coral island',near:plain ? new Batch() : near,far,solids:S.box.list,strokes:S.lamps.list,centre:[PLACE.x+60,0,PLACE.z],reach:260,mirrored:false,photo:true}
}
// A slope of boards from (0, 0, 0) down to y over `run`.
function climb(S,run,w,y,rnd) {
  const n = Math.round(run/.27)
  for (let i = 0; i < n; i++) S.near.box(0,y*(i+.5)/n-.03,(i+.5)/n*run,w,.06,run/n-.02,boards[Math.floor(rnd()*4)])
  for (const s of [1,-1]) S.near.beam([s*w*.42,-.16,0],[s*w*.42,y-.16,run],.14,.2,dark,[0,1,0])
  const [x,Y,z] = S.world(0,y/2-.5,run/2)
  S.box.list.push({x,y:Y,z,w,h:1,d:run+.1,yaw:S.frame.yaw,slope:y/run,tag:'pier',grip:true,roof:true,camera:true})
}
