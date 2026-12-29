// A boat as a body on the water: how it gathers way, climbs onto the plane,
// leans and slides through a turn, strikes what stands there and runs
// aground. Plain sums on one flat record, so that tests can run them.
//
// A boat: {id, kind, x, z, yaw, vx, vz, spin, seats, ...}. Its bow points to
// (sin yaw, cos yaw), as a car's does.

export const WATER = -22.2
const {abs,sin,cos,exp,min,max,hypot,sign} = Math
const clamp = (x, a, b) => min(max(x,a),b)
const smooth = (a, b, x) => { const t = clamp((x-a)/(b-a),0,1); return t*t*(3-2*t) }

// top, back: metres a second at most, ahead and astern. pull: how it gathers
// way. turn: radians a second at most; side: the sideways pull a turn can
// have; hold: how soon it stops sliding. size: width, height over the water,
// length. rounds: the hull as circles along it, [ahead of its middle, radius].
export const KINDS = {
  boat:{top:24,back:5,pull:6.4,turn:.78,side:13,hold:1.7,mass:1.6,draught:.42,lean:.024,most:.3,squat:.115,size:[2.5,1,8.5],hp:130,
    rounds:[[-3.2,1],[-1.7,1.08],[-.2,1.18],[1.2,1.24],[2.5,1.05],[3.45,.72]]},
  ski:{top:28,back:4,pull:10.5,turn:1.55,side:22,hold:2.8,mass:.45,draught:.28,lean:.021,most:.52,squat:.10,size:[1.44,.9,3.4],hp:60,
    rounds:[[-1.02,.66],[0,.68],[1.12,.56]]}
}

// The same on every machine, whatever the order the places were given in.
export function names(moorings) {
  const seen = new Map()
  return moorings.map(({kind,x,z}) => {
    const id = kind+':'+Math.round(x)+':'+Math.round(z), n = seen.get(id) ?? 0
    seen.set(id,n+1)
    return n ? id+':'+n : id
  })
}

export function launch({kind = 'boat',x,z,yaw = 0}, id = names([{kind,x,z}])[0]) {
  let seed = 0
  for (const c of id) seed = (seed*31+c.charCodeAt(0))%997
  return {id,kind,x,z,yaw,vx:0,vz:0,spin:0,seats:kind === 'ski' ? [null,null] : [null,null,null,null],
    home:[x,z,yaw],seed:seed*.0063,steer:0,f:0,slip:0,pull:0,plane:0,trim:0,roll:0,rise:0,aground:0,bed:0,tilt:0,gas:0,
    hp:KINDS[kind].hp,fire:-1,sunk:-1,taken:false,since:-99}
}

// What of a boat others need to know, and the same put back. A boat that
// someone else drives is only ever moved by `place`, and by its own way
// between two of these.
export const packed = b => ({id:b.id,x:b.x,z:b.z,yaw:b.yaw,speed:b.vx*sin(b.yaw)+b.vz*cos(b.yaw),seats:[...b.seats]})
export function place(b, {x,z,yaw,speed,seats}, me = null) {
  const was = b.yaw
  Object.assign(b,{x,z,yaw,vx:sin(yaw)*speed,vz:cos(yaw)*speed,f:speed,slip:0})
  b.spin = clamp(Math.atan2(sin(yaw-was),cos(yaw-was))*8,-1.5,1.5)
  b.taken = true
  // One's own seat is one's own to leave.
  for (let k = 0; k < b.seats.length; k++) if (me === null || b.seats[k] !== me) b.seats[k] = seats[k] === me && me !== null ? null : seats[k] ?? null
}
// Whether someone at another machine has the helm.
export const elsewhere = (b, me) => b.seats[0] !== null && b.seats[0] !== me

// One tick of the engine and the water. `ask`: {y throttle and astern, x
// helm, hand}, or null with no one at the helm. `b.swift`: how much more its
// engine has than others of its kind (../quarry.js).
export function sail(b, dt, ask) {
  const k = KINDS[b.kind], dx = sin(b.yaw), dz = cos(b.yaw), rx = -dz, rz = dx
  let f = b.vx*dx+b.vz*dz, r = b.vx*rx+b.vz*rz
  const was = f, x = ask?.x ?? 0, y = ask?.y ?? 0, hand = !!ask?.hand, stuck = b.aground, swift = b.swift ?? 1
  b.steer += clamp(x-b.steer,-3.4*dt,3.4*dt)
  // Getting over its own bow wave takes a boat a moment; past it, it runs.
  const hump = b.kind === 'boat' ? 1-.38*smooth(1.5,4,f)*(1-smooth(5,8.5,f)) : 1
  if (y > 0) f += k.pull*swift*y*hump*max(f < 0 ? 1 : 0,1-(f/k.top/swift)**2)*(1-.8*stuck)*dt
  else if (y < 0) f = f > .3 ? max(0,f+k.pull*1.1*y*dt) : max(-k.back,f+3.6*y*dt)
  // The water holds it: a little at a crawl, a lot once it is off the plane.
  if (!(y > 0)) f -= sign(f)*min(abs(f),(.25+.30*abs(f)+.012*f*f)*dt)
  if (hand) f -= sign(f)*min(abs(f),(2+.16*abs(f))*dt)
  const v = abs(f), way = v > .4 ? sign(f) : sign(y || 1)
  // The stern is pushed round, so with the engine on it turns from a stand.
  let turn = -b.steer*way*k.turn*max(clamp(v/5,0,1),.42*abs(y))*(hand ? 1.45 : 1)
  const most = k.side*(hand ? 1.35 : 1)/max(v,1)
  turn = clamp(turn,-most,most)*(1-.75*stuck)
  b.spin += (turn-b.spin)*(1-exp(-(b.kind === 'ski' ? 6.5 : 3.6)*dt))
  r *= exp(-(hand ? .55 : 1)*k.hold*dt)
  if (stuck) {
    // Sand under the keel. Astern always gets it off.
    const drag = (y < 0 ? 1.2 : 9)*stuck*dt
    f -= sign(f)*min(abs(f),drag)
    r -= sign(r)*min(abs(r),9*stuck*dt)
  }
  b.vx = dx*f+rx*r
  b.vz = dz*f+rz*r
  b.pull += ((f-was)/max(dt,1e-4)-b.pull)*(1-exp(-6*dt))
  b.gas = max(0,y)
  b.f = f
  b.slip = r
  lie(b,dt)
}
// How it lies on the water at the way it has: the bow up as it climbs, less
// once it planes, leaning into a turn.
export function lie(b, dt) {
  const k = KINDS[b.kind], v = max(0,b.f), ease = 1-exp(-3.2*dt)
  b.plane += (smooth(k.top*.2,k.top*.5,v)-b.plane)*ease
  const climb = smooth(1,k.top*.24,v)*(1-smooth(k.top*.3,k.top*.62,v))
  b.trim += (clamp(k.squat*climb+.042*b.plane+b.pull*.006,-.07,.2)-b.trim)*ease
  b.roll += (clamp(-b.spin*b.f*k.lean,-k.most,k.most)-b.roll)*(1-exp(-5*dt))
  b.rise += (.16*b.plane-b.rise)*ease
}
export function advance(b, dt) {
  b.x += b.vx*dt
  b.z += b.vz*dt
  b.yaw += b.spin*dt
}

// Meets something `ax, az` from its middle that faces (nx, nz), at rest or
// another boat. Hands back how hard, in metres a second.
export function bump(b, ax, az, nx, nz, o = null, bx = 0, bz = 0) {
  const k = KINDS[b.kind], q = o && KINDS[o.kind]
  let closing = (b.vx+b.spin*az)*nx+(b.vz-b.spin*ax)*nz
  if (o) closing -= (o.vx+o.spin*bz)*nx+(o.vz-o.spin*bx)*nz
  if (closing >= 0) return 0
  const im = 1/k.mass, io = q ? 1/q.mass : 0, ib = im*12/(k.size[0]**2+k.size[2]**2), iq = q ? io*12/(q.size[0]**2+q.size[2]**2) : 0
  const arm = az*nx-ax*nz, other = bz*nx-bx*nz
  const j = -1.22*closing/(im+io+arm*arm*ib+other*other*iq)
  b.vx += nx*j*im
  b.vz += nz*j*im
  b.spin = clamp(b.spin+arm*j*ib,-2,2)
  if (o) {
    o.vx -= nx*j*io
    o.vz -= nz*j*io
    o.spin = clamp(o.spin-other*j*iq,-2,2)
  }
  return -closing
}
// How far a point is from a boat's side.
export function beside(b, x, z) {
  const [w,,d] = KINDS[b.kind].size, px = x-b.x, pz = z-b.z, dx = sin(b.yaw), dz = cos(b.yaw)
  return hypot(max(0,abs(px*dz-pz*dx)-w/2),max(0,abs(px*dx+pz*dz)-d/2))
}
// The swell, as the ferries and tugs ride it (island/water/boats.js): metres
// up, and how it pitches and rolls a boat. Less of it on the plane.
export function swell(b, t, out) {
  const s = b.seed*6, calm = (1-.75*b.plane)*(1-b.aground), k = b.kind === 'ski' ? 1.5 : 1, v = abs(b.f)
  out.y = .062*sin(1.34*t+s)*calm+.018*b.plane*sin(t*7.3+s)*min(1,v/14)
  out.pitch = (.016*sin(1.12*t-s)*calm+.011*b.plane*sin(t*6.1+s*2))*k
  out.roll = (.030*sin(.83*t+s)*calm+.010*b.plane*sin(t*4.7-s))*k
  return out
}
