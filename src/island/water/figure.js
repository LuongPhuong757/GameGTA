// The copper figure of Liberty, modelled as a solid told by its distance
// (metres, her heel at y 0, facing +z, so her right hand is at -x) and
// skinned from that: the pleated gown, the mantle thrown over her left
// shoulder and gathered up across her, the raised arm in its fallen sleeve,
// the tablet in the crook of the other, and her face under the diadem.
// Proportions are the statue's own: 34 m to the crown of her head, 46 to
// the flame, the head 5.3 m from chin to crown, the tablet 7.2 by 4.1.
const {min,max,abs,sin,cos,sqrt,hypot,atan2,exp,PI} = Math
const clamp = (v,a,b) => v < a ? a : v > b ? b : v
const ramp = (a,b,v) => { const t = clamp((v-a)/(b-a),0,1); return t*t*(3-2*t) }
// Two distances run together over k metres, and one cut from another.
const melt = (a,b,k) => { const h = max(k-abs(a-b),0)/k; return min(a,b)-h*h*k*.25 }
const carve = (a,b,k) => -melt(-a,b,k)
// A limb: from a to b, its radius from r to s.
const limb = (x,y,z,ax,ay,az,bx,by,bz,r,s) => {
  const dx = bx-ax, dy = by-ay, dz = bz-az, t = clamp(((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/(dx*dx+dy*dy+dz*dz),0,1)
  return hypot(x-ax-dx*t,y-ay-dy*t,z-az-dz*t)-r-(s-r)*t
}
const egg = (x,y,z,rx,ry,rz) => { const k = sqrt(x*x/(rx*rx)+y*y/(ry*ry)+z*z/(rz*rz)); return (k-1)*min(rx,ry,rz)*(k < 1 ? 1 : .5+.5*min(1,1/k)+.0) }
// A row of values by height, eased between.
const along = rows => y => {
  if (y <= rows[0][0]) return rows[0]
  for (let k = 1; k < rows.length; k++) if (y < rows[k][0]) {
    const a = rows[k-1], b = rows[k], t = ramp(a[0],b[0],y)
    return a.map((v,i) => v+(b[i]-v)*t)
  }
  return rows.at(-1)
}
// Height, half across, half through, and how far she leans off the middle.
const rows = [[0,5.7,5.1,0,0],[2,5.35,4.8,0,0],[7,4.95,4.5,.1,.15],[13,4.75,4.25,.2,.2],[18,4.45,3.75,.15,.1],[21.5,4.35,3.45,0,.05],
  [24,4.45,3.3,0,.1],[25.6,4.1,2.75,0,.05],[26.8,2.9,2.1,0,0],[27.8,1.6,1.5,0,.05],[28.6,1.2,1.2,0,.1]]
const table = Array.from({length:301},(_,k) => along(rows)(k*.1))
const pleat = v => { const s = sin(v); return 1-abs(s)**.7 }

// The gown and mantle, neck to hem.
function gown(x,y,z) {
  const q = table[clamp(Math.round(y*10),0,300)], a = q[1], c = q[2]
  const u = x-q[3], v = z-q[4], turn = atan2(u,v), k = hypot(u/a,v/c)
  let d = (k-1)*min(a,c)*1.02
  const front = cos(turn)
  // The gown's deep pleats, falling from the waist, broken over the feet.
  const low = 1-ramp(9,22,y), wave = turn*11+sin(turn*3+1)*1.3+sin(y*.35+turn*5)*.22
  const stola = .62*pleat(wave)*(.35+.65*low)+.16*pleat(wave*2.1+.7)*low
  // The mantle's edge: high at her left hip behind, low before the right
  // knee; above it the cloth lies over the gown in long slanting folds.
  const hem = 9.2-3.2*sin(turn-.35)+1.1*sin(turn*2+.4)
  const over = ramp(hem-.25,hem+.15,y)*(1-ramp(24.8,26.4,y))
  const drag = y*1.02+turn*5.5+sin(turn*2)*1.1
  const palla = .55*pleat(drag)+.20*pleat(drag*2+1.1)
  // Bare of the mantle over her right breast, where the gown gathers fine.
  const bodice = ramp(17.5,19.5,y+u*.75)*ramp(-.9,.6,-u+.6*front)*ramp(-.1,.4,front)
  d += stola*(1-over)*ramp(28.4,25,y)
  d += over*(palla*(1-bodice*.85)-.62*(1-bodice))+bodice*over*.22*pleat(turn*26)
  // Her knee comes forward under it, and the breast.
  d = melt(d,egg(x+1.9,y-9.2,z-2.7,1.9,4.2,2.0)+.16*pleat(y*1.3+x*1.2),1.8)
  d = melt(d,egg(x+1.75,y-22.6,z-2.35,1.65,1.6,1.45)+.10*pleat(turn*22),.9)
  d = melt(d,egg(x-1.75,y-22.6,z-2.35,1.65,1.6,1.45)+.18*pleat(drag),.9)
  // The girdle.
  if (abs(y-19.4) < 1.2 && front > .1) d += .3*exp(-((y-19.4+.1*u)**2)*9)*bodice
  return max(d,-y,y-28.8)
}

// The two arms, the tablet and the torch's stem.
function arms(x,y,z) {
  // Right: the sleeve has slipped down to the shoulder in rings.
  let d = limb(x,y,z,-3.5,25.0,0,-5.15,30.2,-.15,2.15,1.45)+.30*pleat(y*1.9+x*.9+z*.5)+.12*pleat(y*4.1-z)
  d = max(d,(y-30.4)*.95-x*.15-.75)
  d = melt(d,limb(x,y,z,-4.6,27,-.05,-5.5,32.2,-.15,1.35,1.12),.35)
  d = melt(d,limb(x,y,z,-5.5,32.2,-.15,-5.65,37.2,.1,1.14,.66),.5)
  // The hand about the stem: a palm, four fingers and a thumb.
  d = melt(d,egg(x+5.6,y-38.4,z-.05,.74,1.05,.62),.4)
  for (let k = 0; k < 4; k++) d = melt(d,limb(x,y,z,-6.15,37.95+k*.42,.1,-5.35,38.1+k*.42,.78,.27,.24),.12)
  d = melt(d,limb(x,y,z,-5.1,38.2,.0,-5.15,39.7,.55,.3,.24),.15)
  d = min(d,limb(x,y,z,-5.6,36.2,.35,-5.6,41.2,.35,.36,.62))
  // Left: down from the shoulder and forward under the tablet.
  let e = limb(x,y,z,3.6,25.1,0,4.9,20.2,.35,1.95,1.75)+.32*pleat(y*1.25-x*.8+z*.9)
  e = melt(e,limb(x,y,z,4.9,20.0,.4,4.5,18.9,3.6,1.55,.95)+.2*pleat(z*2.2+y),.6)
  // The mantle's end hangs from that arm in a sheaf of folds.
  const s = x-4.95, t = z-1.1, sheaf = max(hypot(s/1.35,t/2.1)-1+.30*pleat(atan2(s,t)*4.5+y*.12),(7.4+.9*sin(x*3+z*2.2)-y),y-20.4)
  e = melt(e,sheaf*.95,.5)
  e = melt(e,egg(x-4.15,y-18.75,z-4.25,.75,.55,.95),.35)
  for (let k = 0; k < 4; k++) e = melt(e,limb(x,y,z,3.55+k*.36,18.9,4.7,3.4+k*.4,19.8,5.05,.24,.2),.12)
  return min(d,e)
}
// The tablet's frame: turned out a little and leaning back on her arm.
const TX = 4.7, TY = 21.75, TZ = 3.35, TA = .42, TB = -.20
function tablet(x,y,z) {
  let u = x-TX, v = y-TY, w = z-TZ
  const c = cos(TA), s = sin(TA), p = c*u-s*w, q = s*u+c*w, e = cos(TB), f = sin(TB), g = e*v+f*q, h = -f*v+e*q
  const a = abs(p)-2.07+.12, b = abs(g)-3.6+.12, i = abs(h)-.34+.12
  let d = hypot(max(a,0),max(b,0),max(i,0))+min(max(a,b,i),0)-.12
  // A raised border round its face.
  if (h > 0) d = max(d,-max(abs(p)-1.72,abs(g)-3.24,.24-h))
  return d
}

// Her head. Chin at 28.3, crown at 33.9.
const HY = 31.05, HZ = .55
function head(x,y,z) {
  const X = abs(x), v = y-HY, w = z-HZ
  let d = limb(x,y,z,0,26.6,-.1,0,29.4,.2,1.28,1.12)
  // Skull, jaw and chin.
  d = melt(d,egg(x,v-.45,w+.1,1.52,2.15,1.78),.3)
  d = melt(d,egg(x,v+1.35,w-.5,1.13,1.25,1.12),.75)
  d = melt(d,egg(x,v+2.18,w-1.12,.46,.40,.42),.45)
  d = melt(d,egg(X-.82,v+.62,w-1.0,.5,.62,.5),.5)
  // Brow, the long straight nose, the eyes under it, the lips.
  d = melt(d,limb(X,v,w,.12,.62,1.66,1.0,.55,1.25,.17,.13),.28)
  d = carve(d,egg(X-.60,v-.18,w-1.80,.40,.27,.36),.18)
  d = min(d,egg(X-.60,v-.20,w-1.27,.34,.25,.30))
  d = melt(d,limb(X,v,w,.32,.36,1.56,.92,.30,1.36,.07,.05),.05)
  d = melt(d,limb(x,v,w,0,.60,1.62,0,-.62,1.98,.15,.21),.2)
  d = melt(d,egg(X-.20,v+.72,w-1.76,.15,.13,.2),.1)
  d = melt(d,egg(x,v+1.24,w-1.56,.50,.115,.22),.09)
  d = melt(d,egg(x,v+1.46,w-1.54,.40,.13,.23),.08)
  d = carve(d,limb(X,v,w,0,-1.35,1.80,.50,-1.33,1.62,.03,.02),.05)
  // The hair, parted and drawn back in waves over the ears to a knot.
  const wave = .13*sin(v*5.2+w*3.1+X*2)+.07*sin(v*11-w*6)
  let hair = egg(x,v-.62,w+.30,1.86,1.98,1.98)+wave
  hair = max(hair,(w-1.02)+.9*ramp(.6,-1.6,v)-.55*ramp(.2,1.7,v)+.10*X)
  hair = melt(hair,limb(X,v,w,1.45,.6,.45,1.38,-1.0,-.35,.42,.5)+wave,.3)
  hair = melt(hair,egg(x,v+.5,w+2.05,.95,1.05,.85)+wave,.4)
  // Two locks down behind the shoulders.
  hair = min(hair,limb(X,v,w,.9,-1.1,-.9,1.35,-3.9,-.5,.36,.24)+.07*sin(v*7))
  d = min(d,hair)
  // The diadem, wide at the brow and swept up, its band of windows sunk.
  const b = v-1.22-(w+.2)*.24, r = hypot(x/1.0,(w+.05)/1.04)-(1.98+.16*b)
  const band = max(abs(r)-.17,abs(b)-.44)
  d = min(d,band,max(abs(r)-.27,abs(b+.40)-.11),max(abs(r)-.27,abs(b-.42)-.10))
  return d
}
// Where a ray of the diadem starts and points: a from -3 to 3.
export const ray = a => {
  const t = a*.44, y = HY+1.75+cos(t)*.42
  return [[sin(t)*2.08,y,HZ-.05+cos(t)*2.12],[sin(t)*(4.75),y+2.35-abs(a)*.12,HZ-.05+cos(t)*4.15]]
}
export const pane = k => { const t = (k-12)*.115, y = HY+1.30+cos(t)*.44; return [sin(t)*2.21,y,HZ-.05+cos(t)*2.30,t] }

const body = (x,y,z) => {
  let d = Infinity
  if (y < 29.5) d = gown(x,y,z)
  if (x < -1.2 && y > 21 || x > 1.2 && y > 5 && y < 28) d = melt(d,arms(x,y,z),.45)
  if (x > 1 && y > 16 && y < 27) d = min(d,tablet(x,y,z))
  // A sandal before the hem.
  if (y < 2) d = min(d,max(egg(x-1.6,y-.35,z-5.1,.95,.75,1.7),-y),max(egg(x+2.1,y-.3,z-4.6,.9,.7,1.5),-y))
  return d
}

// A skin over where f is nought inside the box, in cells of `cell` metres
// (surface nets): only the blocks near the surface are looked into.
function skin(f,[x0,y0,z0],[x1,y1,z1],cell) {
  const nx = Math.ceil((x1-x0)/cell)+1, ny = Math.ceil((y1-y0)/cell)+1, nz = Math.ceil((z1-z0)/cell)+1
  const grid = new Float32Array(nx*ny*nz).fill(1e3), at = (i,j,k) => i+nx*(j+ny*k), B = 6, wide = B*cell*.5*sqrt(3)*1.35+.75
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const m = f(x0+(i+B/2)*cell,y0+(j+B/2)*cell,z0+(k+B/2)*cell)
    const near = abs(m) < wide
    for (let c = k; c < min(nz,k+B); c++) for (let b = j; b < min(ny,j+B); b++) for (let a = i; a < min(nx,i+B); a++)
      grid[at(a,b,c)] = near ? f(x0+a*cell,y0+b*cell,z0+c*cell) : m
  }
  const own = new Int32Array(nx*ny*nz).fill(-1), points = [], index = []
  for (let k = 0; k+1 < nz; k++) for (let j = 0; j+1 < ny; j++) for (let i = 0; i+1 < nx; i++) {
    let mask = 0
    const v = []
    for (let c = 0; c < 8; c++) { v[c] = grid[at(i+(c&1),j+(c>>1&1),k+(c>>2))]; if (v[c] < 0) mask |= 1<<c }
    if (!mask || mask === 255) continue
    let n = 0, sx = 0, sy = 0, sz = 0
    for (let c = 0; c < 8; c++) for (const bit of [1,2,4]) {
      const e = c|bit
      if (e === c || (v[c] < 0) === (v[e] < 0)) continue
      const t = v[c]/(v[c]-v[e])
      sx += (c&1)+(bit === 1 ? t : 0); sy += (c>>1&1)+(bit === 2 ? t : 0); sz += (c>>2)+(bit === 4 ? t : 0); n++
    }
    own[at(i,j,k)] = points.length/3
    points.push(x0+(i+sx/n)*cell,y0+(j+sy/n)*cell,z0+(k+sz/n)*cell)
  }
  const face = (a,b,c,d,turn) => { if (min(a,b,c,d) >= 0) turn ? index.push(a,c,b,a,d,c) : index.push(a,b,c,a,c,d) }
  for (let k = 1; k+1 < nz; k++) for (let j = 1; j+1 < ny; j++) for (let i = 1; i+1 < nx; i++) {
    const in_ = grid[at(i,j,k)] < 0
    if (in_ !== grid[at(i+1,j,k)] < 0) face(own[at(i,j-1,k-1)],own[at(i,j,k-1)],own[at(i,j,k)],own[at(i,j-1,k)],!in_)
    if (in_ !== grid[at(i,j+1,k)] < 0) face(own[at(i-1,j,k-1)],own[at(i-1,j,k)],own[at(i,j,k)],own[at(i,j,k-1)],!in_)
    if (in_ !== grid[at(i,j,k+1)] < 0) face(own[at(i-1,j-1,k)],own[at(i,j-1,k)],own[at(i,j,k)],own[at(i-1,j,k)],!in_)
  }
  return {points,index}
}

// The skin laid into a batch at height y, copper gone green: darker in the
// folds, paler and streaked where the rain runs.
export function lay(b,f,{points,index},y,cell) {
  const n = points.length/3, e = cell*.6
  b._reserve(n,index.length,{color:0xffffff,kind:'iron',glow:-.8})
  const base = b._count, V = {isVector3:true}, T = b._transform
  for (let i = 0; i < n; i++) {
    const px = points[3*i], py = points[3*i+1], pz = points[3*i+2]
    let gx = f(px+e,py,pz)-f(px-e,py,pz), gy = f(px,py+e,pz)-f(px,py-e,pz), gz = f(px,py,pz+e)-f(px,py,pz-e)
    const l = hypot(gx,gy,gz) || 1
    gx /= l; gy /= l; gz /= l
    // How shut in the place is: the room a metre out along the normal.
    const open = clamp(f(px+gx*.9,py+gy*.9,pz+gz*.9)/.9,0,1)*.6+clamp(f(px+gx*.35,py+gy*.35,pz+gz*.35)/.35,0,1)*.4
    const run = .5+.5*sin(px*3.1+pz*2.3+sin(py*.4)*1.5), k = (.50+.50*open)*(.93+.10*run+.05*gy)
    b._r = clamp((.55+.11*open)*k,0,1); b._g = clamp((.79+.07*open)*k,0,1); b._b = clamp((.70+.06*open)*k,0,1)
    b._ao = .55+.45*open
    const m = T?.normal.elements
    const x = m ? m[0]*gx+m[3]*gy+m[6]*gz : gx, yy = m ? m[1]*gx+m[4]*gy+m[7]*gz : gy, z = m ? m[2]*gx+m[5]*gy+m[8]*gz : gz
    b._nx = Math.round(x*32767); b._ny = Math.round(yy*32767); b._nz = Math.round(z*32767)
    V.x = px; V.y = py+y; V.z = pz
    b._vertex(V,0,0)
  }
  for (let i = 0; i < index.length; i += 3) b._face(base+index[i],base+index[i+1],base+index[i+2])
}

let full = null, rough = null
// Her skins, made once in this page or worker: the whole of her, and the
// few faces that do for the distance (and for the wide shadow).
export function figure() {
  return full ??= [
    [(x,y,z) => y > 31 ? body(x,y,z) : min(body(x,y,z),head(x,y,z)),skin(body,[-8.4,-.3,-6.6],[7.6,42,8.4],.3),.3],
    [(x,y,z) => min(head(x,y,z),y < 29 ? gown(x,y,z) : Infinity),skin(head,[-2.9,26.4,-3.4],[2.9,34.6,3.6],.11),.11]
  ]
}
export function outline() {
  const all = (x,y,z) => min(body(x,y,z),y > 26 ? head(x,y,z) : Infinity)
  return rough ??= [[all,skin(all,[-8.4,-.8,-6.6],[7.6,42.4,8.4],1),1]]
}
