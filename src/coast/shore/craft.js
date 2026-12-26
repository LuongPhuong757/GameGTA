// The boats that lie at the pontoons and on the sand: sailing yachts, motor
// yachts, a launch, rowing boats and kayaks. Each is drawn with its bow
// toward +z round (0, 0), the water at y 0, through a site (../../island/
// sights/kit.js), which makes solid what is stood on.
import {BufferAttribute,BufferGeometry} from 'three'
import {dyed} from '../../island/real/layers.js'

const teak = dyed('wood',0xb08a5c,{kind:'wood'}), glass = {color:0x1d2a33,kind:'glass'}, steel = {color:0xc9ced2,kind:'iron'}, black = {color:0x1c2024,kind:'paint'}
// Enamel: what is brightly painted is told as metal, whose colour the
// island's plain light leaves alone.
const cloth = color => ({color,kind:'paper'}), gel = color => { const c = [16,8,0].map(s => color>>s&255); return {color,kind:Math.max(...c)-Math.min(...c) > 45 ? 'iron' : 'ceramic'} }
const white = gel(0xeef0ee), cream = gel(0xe6dfcf), fender = {color:0x2c4a70,kind:'paint'}

// A hull: rings of points from the keel up to the sheer, from the transom to
// the stem, smooth all over. half(t), rise(t), keel(t): its half breadth at
// the sheer, the sheer's height and the keel's, t from stern (0) to bow (1).
export function hull(b,{L,half,rise,keel,bands,full = .5,rake = .5,n = 16}) {
  const at = (t,h) => {
    // h: 0 at the keel, 1 at the sheer. Fuller aft, sharper forward.
    const w = half(t)*Math.pow(h,full+(1-full)*.55*t*t), y = keel(t)+(rise(t)-keel(t))*h
    return [w,y,L*(t-.5)+rake*h*t**6]
  }
  for (const [h0,h1,style] of bands) {
    const m = 4, position = [], index = []
    for (const side of [1,-1]) {
      const base = position.length/3
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const [w,y,z] = at(i/n,h0+(h1-h0)*j/m); position.push(side*w,y,z) }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const a = base+i*(m+1)+j, c = a+m+1
        side > 0 ? index.push(a,a+1,c+1,a,c+1,c) : index.push(a,c+1,a+1,a,c,c+1)
      }
    }
    b.mesh(new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array(position),3)).setIndex(index),style)
    // The transom.
    for (let j = 0; j < m; j++) { const [w0,y0,z] = at(0,h0+(h1-h0)*j/m), [w1,y1] = at(0,h0+(h1-h0)*(j+1)/m); b.quad([w0,y0,z],[-w0,y0,z],[-w1,y1,z],[w1,y1,z],style) }
  }
  return at
}
// The deck inside a hull, sunk a little under its sheer, and the rail round it.
function deck(b,at,style,rail,{sink = .08,from = 0,to = 1,n = 16,wide = .07} = {}) {
  const row = t => { const [w,y,z] = at(t,1); return [Math.max(.01,w-wide),y-sink,z,w,y] }
  for (let i = 0; i < n; i++) {
    const t0 = from+(to-from)*i/n, t1 = from+(to-from)*(i+1)/n, a = row(t0), c = row(t1)
    if (style) b.quad([-c[0],c[1],c[2]],[-a[0],a[1],a[2]],[a[0],a[1],a[2]],[c[0],c[1],c[2]],style)
    if (rail) for (const s of [1,-1]) b.beam([s*(a[3]-.03),a[4]+.03,a[2]],[s*(c[3]-.03),c[4]+.03,c[2]],.09,.07,rail)
  }
}
// A house on deck with raked ends: corners at its foot and at its top.
function house(b,z0,z1,w,y,h,style,{back = 0,front = .4,tuck = .12,roof = style} = {}) {
  const f = [[-w/2,y,z0],[w/2,y,z0],[w/2,y,z1],[-w/2,y,z1]], t = [[-w/2+tuck,y+h,z0+back],[w/2-tuck,y+h,z0+back],[w/2-tuck,y+h,z1-front],[-w/2+tuck,y+h,z1-front]]
  for (let k = 0; k < 4; k++) { const j = (k+1)%4; b.quad(f[j],f[k],t[k],t[j],style) }
  b.quad(t[3],t[2],t[1],t[0],roof)
  // Its windows, a finger's breadth proud of the side: a stretch of side k.
  return (k,u0,u1,h0,h1,pane = glass) => {
    const j = (k+1)%4, p = (u,v) => { const l = f[k].map((q,i) => q+(f[j][i]-q)*u), m = t[k].map((q,i) => q+(t[j][i]-q)*u); return l.map((q,i) => q+(m[i]-q)*v) }
    const a = p(0,0), c = p(1,0), n = [c[2]-a[2],0,a[0]-c[0]], l = Math.hypot(n[0],n[2]) || 1, o = q => [q[0]+n[0]/l*.02,q[1]+.01,q[2]+n[2]/l*.02]
    b.quad(o(p(u1,h0)),o(p(u0,h0)),o(p(u0,h1)),o(p(u1,h1)),pane)
  }
}
// Posts and two wires round the deck.
function rails(S,at,from,to,h,n = 9) {
  const b = S.near
  for (const s of [1,-1]) {
    let last = null
    for (let i = 0; i <= n; i++) {
      const [w,y,z] = at(from+(to-from)*i/n,1), p = [s*Math.max(0,w-.1),y,z], q = [p[0],y+h,z]
      b.rod(p,q,.014,steel,4)
      if (last) { b.rod(last,q,.013,steel,4); S.lamps.line(S.world(last[0],last[1]-h*.5,last[2]),S.world(q[0],q[1]-h*.5,q[2]),.02,0x9aa2a8) }
      last = q
    }
  }
}
const fenders = (b,at,ts) => { for (const t of ts) for (const s of [1,-1]) { const [w,y,z] = at(t,.92); b.rod([s*(w+.12),y-.75,z],[s*(w+.12),y-.12,z],.11,fender,7); b.rod([s*(w+.1),y-.12,z],[s*(w-.02),y+.18,z],.012,cloth(0xd8d4c8),3) } }

// A sailing yacht, L metres long.
export function sailer(S,{L = 11,color = 0xf0f1ee,stripe = 0x24405e,cover = 0x24405e} = {}) {
  const b = S.near, B = L*.31
  const half = t => B/2*(t < .42 ? .74+.26*Math.sin(t/.42*Math.PI/2) : Math.max(0,Math.cos(((t-.42)/.58)**1.75*Math.PI/2))**.85), rise = t => L*(.085+.045*t*t+.008*(1-t)**2), keel = t => -L*.04*Math.max(0,Math.sin(Math.PI*Math.min(1,.18+t*.82)))**.6
  const at = hull(b,{L,half,rise,keel,full:.42,rake:.7,bands:[[0,.40,gel(0x7a2a22)],[.40,.86,gel(color)],[.86,.93,gel(stripe)],[.93,1,gel(color)]]})
  deck(b,at,teak,white)
  const d = L*.1
  const pane = house(b,-L*.12,L*.24,B*.56,d-.02,L*.042,white,{back:.05,front:L*.07,tuck:.16})
  for (const k of [1,3]) for (let i = 0; i < 4; i++) pane(k,.10+i*.2,.24+i*.2,.35,.78)
  pane(0,.32,.68,0,.96,black)
  // The well: coamings, seats, the wheel.
  for (const s of [1,-1]) { b.box(s*B*.27,d+.16,-L*.27,.12,.34,L*.29,white); b.box(s*B*.18,d+.1,-L*.27,B*.16,.12,L*.27,teak); b.rod([s*B*.27,d+.33,-L*.18],[s*B*.27,d+.5,-L*.18],.07,steel,7) }
  b.rod([0,d,-L*.36],[0,d+.8,-L*.36],.07,white,6)
  for (let i = 0; i < 12; i++) { const a = i*Math.PI/6, c = a+Math.PI/6, p = q => [.42*Math.sin(q),d+.85+.42*Math.cos(q),-L*.36-.08]; b.rod(p(a),p(c),.018,steel,4); if (i%2 === 0) b.rod([0,d+.85,-L*.36-.08],p(a),.01,steel,3) }
  // Mast, boom with the sail furled on it under its cover, the headsail
  // rolled on its stay, spreaders and shrouds.
  const H = L*1.32, m = L*.07, foot = d+L*.042, spar = {color:0xa4abb0,kind:'iron'}
  b.rod([0,foot,m],[0,foot+H,m],.095,spar,8,.065)
  b.rod([0,foot+.85,m],[0,foot+.75,m-L*.42],.055,spar,7)
  b.rod([0,foot+1.02,m-.1],[0,foot+.9,m-L*.40],.15,cloth(cover),8,.10)
  const bow = [0,at(1,1)[1]+.1,L*.5+.35], head = [0,foot+H*.94,m+.05]
  const lerp = (p,q,t) => p.map((v,i) => v+(q[i]-v)*t)
  b.rod(lerp(bow,head,.05),lerp(bow,head,.9),.075,cloth(0xe9e6dc),7,.03)
  const wire = (p,q) => S.lamps.line(S.world(...p),S.world(...q),.02,0x8b9297)
  wire(bow,head); wire([0,foot+H,m],[0,at(0,1)[1],-L*.5])
  for (const f of [.42,.7]) { const h = foot+H*f, r = B*.34*(1.2-f*.6); for (const s of [1,-1]) b.rod([0,h,m],[s*r,h+.05,m-.12],.025,spar,5) }
  for (const s of [1,-1]) { const p = [s*B*.46,rise(.5)+.05,m-.2], r1 = [s*B*.34*(1.2-.42*.6),foot+H*.42+.05,m-.12], r2 = [s*B*.34*(1.2-.7*.6),foot+H*.7+.05,m-.12]; wire(p,r1); wire(r1,r2); wire(r2,[0,foot+H*.96,m]) }
  rails(S,at,.04,.97,.6)
  fenders(b,at,[.3,.5,.66])
  // Far off: a hull and a stick.
  S.far.box(0,L*.02,-L*.04,B*.8,L*.14,L*.82,gel(color)); S.far.rod([0,foot,m],[0,foot+H,m],.1,spar,4)
  S.mass(0,-.9,-L*.06,B*.86,d+.88,L*.80,null,{tag:'pier'}); S.mass(0,-.6,L*.38,B*.42,d+.72,L*.18,null,{tag:'pier'})
  S.mass(0,d,L*.05,B*.5,L*.04,L*.3,null,{tag:'pier'})
  S.drum(0,foot,m,H,.09,null,{far:false})
}

// A motor yacht with a saloon and a bridge on its roof.
export function cruiser(S,{L = 14,color = 0xf2f3f1,stripe = 0x1f3550,bridge = true} = {}) {
  const b = S.near, B = L*.3
  const half = t => B/2*(t < .55 ? .93+.07*Math.sin(t/.55*Math.PI/2) : Math.max(0,Math.cos(((t-.55)/.45)**1.9*Math.PI/2))**.8), rise = t => L*(.105+.075*t**1.6), keel = t => -L*.05*(1-.75*t**5)
  const at = hull(b,{L,half,rise,keel,full:.3,rake:1.3,bands:[[0,.36,gel(0x23282d)],[.36,.72,gel(color)],[.72,.80,gel(stripe)],[.80,1,gel(color)]]})
  const d = L*.105
  deck(b,at,teak,white,{sink:.05})
  // A bathing platform at the stern, a hand over the water.
  b.box(0,.30,-L*.5-.55,B*.86,.14,1.15,white); b.box(0,.38,-L*.5-.55,B*.80,.03,1.05,teak)
  b.box(0,d+.35,-L*.5+.12,B*.84,.8,.16,white)
  const h = L*.135, z0 = -L*.24, z1 = L*.2
  const pane = house(b,z0,z1,B*.76,d-.03,h,white,{back:.1,front:L*.115,tuck:.14})
  for (const k of [1,3]) { for (let i = 0; i < 4; i++) pane(k,.05+i*.2,.23+i*.2,.42,.86); pane(k,.85,.93,.42,.72) }
  for (let i = 0; i < 3; i++) pane(2,.06+i*.3,.33+i*.3,.30,.92)
  pane(0,.1,.9,.03,.9)
  // The foredeck: a lower house with a sun bed.
  const low = house(b,z1-.4,L*.37,B*.56,d+.12,L*.045,white,{front:.9,tuck:.2})
  low(1,.2,.7,.3,.75); low(3,.3,.8,.3,.75)
  b.box(0,d+.14+L*.045,L*.28,B*.36,.1,L*.10,cloth(0xd9cdb6))
  const top = d+h
  // The brow over the after deck, on two legs.
  b.box(0,top+.03,(z0-L*.38)/2+.4,B*.74,.12,L*.38+z0+1,white)
  for (const s of [1,-1]) b.beam([s*B*.34,d,-L*.36],[s*B*.33,top,-L*.33],.12,.2,white)
  b.box(0,d+.27,-L*.40,B*.62,.42,.7,cream); b.box(0,d+.55,-L*.40,B*.6,.14,.62,cloth(0xe7e0d0)); b.box(0,d+.62,-L*.31,1.1,.06,.7,teak); b.rod([0,d,-L*.31],[0,d+.6,-L*.31],.05,steel,6)
  if (bridge) {
    const w = B*.68
    for (const s of [1,-1]) b.box(s*w/2,top+.42,-L*.04,.09,.72,L*.26,white)
    b.box(0,top+.42,-L*.17,w,.72,.09,white)
    b.quad([-w/2,top+.1,L*.1],[w/2,top+.1,L*.1],[w*.46,top+1.15,L*.1-.55],[-w*.46,top+1.15,L*.1-.55],{color:0x24333d,kind:'glass'}); b.box(0,top+.55,L*.055,w*.8,.7,.5,white)
    b.box(0,top+.42,-L*.10,w*.8,.4,.6,cream); b.box(0,top+.42,-L*.02,.6,.4,.55,cream); b.box(0,top+.85,-L*.045,.6,.6,.1,cream)
    // The arch, its dome, bar and staff.
    for (const s of [1,-1]) b.beam([s*w/2,top+.7,-L*.19],[s*w*.42,top+1.95,-L*.14],.12,.4,white)
    b.box(0,top+1.95,-L*.14,w*.86,.13,.5,white); b.sphere(-w*.2,top+2.2,-L*.14,.26,.2,.26,white,9,5); b.rod([w*.2,top+2,-L*.14],[w*.2,top+3.6,-L*.16],.015,steel,4); b.box(0,top+2.2,-L*.14,.9,.1,.12,black)
    S.mass(0,top,-L*.04,w,.35,L*.26,null,{tag:'pier'})
  }
  rails(S,at,.42,.98,.72,8)
  fenders(b,at,[.2,.45,.62])

  S.far.box(0,L*.02,-L*.03,B*.9,L*.17,L*.84,gel(color)); S.far.box(0,d+h/2,-L*.05,B*.72,h,L*.36,{color:0xb9c0c4,kind:'ceramic'})
  S.mass(0,-.8,-L*.08,B*.94,d+.78,L*.82,null,{tag:'pier'}); S.mass(0,-.6,L*.38,B*.5,d+.8,L*.16,null,{tag:'pier'}); S.mass(0,d-.1,-.02*L,B*.72,h+.12,L*.40,null,{tag:'pier'})
  S.mass(0,-.4,-L*.5-.55,B*.84,.79,1.1,null,{tag:'pier'})
}

// An open launch with a windscreen and an outboard motor.
export function launch(S,{L = 6.4,color = 0xb23a2e} = {}) {
  const b = S.near, B = L*.34
  const half = t => B/2*(t < .5 ? .95 : Math.max(0,.95*Math.cos(((t-.5)/.5)**2*Math.PI/2))**.75), rise = t => .62+.34*t*t, keel = t => -.34*(1-.7*t**5)
  const at = hull(b,{L,half,rise,keel,full:.32,rake:.5,bands:[[0,.42,white],[.42,.85,gel(color)],[.85,1,white]]})
  deck(b,at,teak,white,{sink:.42,to:.66,wide:.2}); deck(b,at,white,null,{sink:.02,from:.62,n:8})
  for (const s of [1,-1]) for (let i = 0; i < 8; i++) { const p = at(i/8*.66,1), q = at((i+1)/8*.66,1); b.quad([s*(p[0]-.02),p[1],p[2]],[s*(q[0]-.02),q[1],q[2]],[s*(q[0]-.2),q[1]-.42,q[2]],[s*(p[0]-.2),p[1]-.42,p[2]],white) }
  b.quad([-B*.4,.74,L*.13],[B*.4,.74,L*.13],[B*.34,1.22,L*.05],[-B*.34,1.22,L*.05],{color:0x3a4c56,kind:'glass'})
  for (const z of [-.03,-.3]) { b.box(0,.42,L*z,B*.7,.34,.5,cream); b.box(0,.74,L*z-.24,B*.7,.4,.1,cream) }
  b.box(0,.72,-L*.5-.12,.36,.5,.4,black); b.box(0,.2,-L*.5-.2,.14,.8,.2,black)
  S.far.box(0,.2,0,B*.85,.9,L*.8,gel(color))
  S.mass(0,-.5,-L*.05,B*.9,.85,L*.85,null,{tag:'pier'})
}

// A rowing boat of planks, and a kayak: for the sand and the racks.
export function rowboat(S,color = 0x3f7f86,L = 4.4) {
  const b = S.near, B = 1.6
  const half = t => B/2*(t < .45 ? .66+.34*Math.sin(t/.45*Math.PI/2) : Math.max(0,Math.cos(((t-.45)/.55)**1.8*Math.PI/2))**.8), rise = t => .5+.30*(2*t-1)**2*(t > .5 ? 1 : .6), keel = t => .02+.16*Math.max(0,t-.6)**1.2
  const shape = {L,rise,rake:.25,full:.5,n:12}, wood = dyed('beam',0x8a6846,{kind:'wood'})
  const at = hull(b,{...shape,half,keel,bands:[[0,.55,gel(color)],[.55,.8,gel(0xe9e3d2)],[.8,1,gel(color)]]})
  hull(b,{...shape,half:t => Math.max(0,half(t)-.05),keel:t => keel(t)+.05,bands:[[0,.97,wood]]})
  deck(b,at,null,wood,{n:12})
  for (const t of [.2,.48,.74]) { const [w] = at(t,.72); b.box(0,rise(t)*.72,L*(t-.5),2*w-.06,.05,.26,wood) }
  for (const s of [1,-1]) { b.rod([s*.25,rise(.4)+.1,-L*.35],[s*.42,rise(.6)+.1,L*.3],.028,wood,5); b.box(s*.44,rise(.6)+.1,L*.37,.16,.03,.55,wood) }
  S.mass(0,0,0,B*.86,.62,L*.86,null,{far:false})
}
export function kayak(b,color,L = 3.6) {
  const half = t => .34*Math.sin(Math.PI*Math.min(.985,Math.max(.015,t)))**.75, rise = t => .28+.12*(2*t-1)**2, keel = t => .10*(2*t-1)**4
  const at = hull(b,{L,half,rise,keel,full:.5,rake:0,n:12,bands:[[0,1,gel(color)]]})
  deck(b,at,gel(color),null,{sink:-.03,wide:.01,n:12}); b.sphere(0,.32,-.15,.24,.05,.5,black,9,3)
}
