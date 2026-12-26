// A car as a body on the street: how it drives, slides, strikes what stands
// there and is thrown by it. Plain sums on {x, z, dx, dz} and its `loose`
// (drive.js), so that tests can run them.
import {GARAGE} from './garage.js'

// Metres a second at most, pull and weight; the rest are sedans.
const MAKES = {bus:[19,4.2,3.4],truck:[21,5,2.4],van:[26,7,1.5],ambulance:[30,8.5,1.6],police:[36,11,1.1],taxi:[31,9,1]}
// How all of those brake and hold the road; the rare ones differ (garage.js).
const ORDINARY = {top:31,pull:9,mass:1,brake:19,grip:12,hold:8,turn:1,ram:1,armour:1,rev:1}
const made = {...GARAGE}
for (const [type,[top,pull,mass]] of Object.entries(MAKES)) made[type] = {...ORDINARY,top,pull,mass}
export const make = type => made[type] ?? ORDINARY
const clamp = (x, a, b) => Math.min(Math.max(x,a),b)

// One tick of the engine, the wheel and the tyres. `ask`: {y throttle and
// brake, x wheel, hand}, or null for a car no one is in, which brakes.
export function roll(car, dt, ask) {
  const l = car.loose, {top,pull,brake,grip:tyres,hold,turn:lock} = make(car.type), rx = -car.dz, rz = car.dx
  let f = l.vx*car.dx+l.vz*car.dz, r = l.vx*rx+l.vz*rz
  if (ask) {
    const {y = 0,x = 0,hand = false} = ask
    // The wheel turns less the faster he goes, and takes a moment.
    const most = .62*lock/(1+Math.abs(f)*.085)
    l.steer += clamp(x*most-l.steer,-dt*2.6*lock,dt*2.6*lock)
    const braking = y*f < -.5
    if (braking) f -= Math.sign(f)*Math.min(Math.abs(f),brake*dt)
    else if (y > 0) f += pull*y*Math.max(0,1-(f/top)**2)*dt
    else if (y < 0) f = Math.max(-9,f+7*y*dt)
    if (!y) f -= Math.sign(f)*Math.min(Math.abs(f),(1.6+.05*Math.abs(f))*dt)
    if (hand) f -= Math.sign(f)*Math.min(Math.abs(f),7*dt)
    l.brake = braking || hand ? 1 : 0
    const long = l.size[2]*.6, grip = hand ? tyres+3 : tyres
    let turn = -f*Math.tan(l.steer)/long*(hand ? 1.5 : 1)
    if (Math.abs(turn*f) > grip) turn = Math.sign(turn)*grip/Math.abs(f)
    l.spin += (turn-l.spin)*(1-Math.exp(-(hand ? 5 : 11)*dt))
    // The tyres give, more with the hand brake on.
    r *= Math.exp(-(hand ? 1.5 : hold)*dt)
  } else {
    f -= Math.sign(f)*Math.min(Math.abs(f),8*dt)
    r -= Math.sign(r)*Math.min(Math.abs(r),9*dt)
    l.spin *= Math.exp(-2.8*dt)
    l.steer *= Math.exp(-4*dt)
    l.brake = Math.abs(f) > .4 ? 1 : 0
  }
  l.vx = car.dx*f+rx*r
  l.vz = car.dz*f+rz*r
  l.pull = (f-(l.f ?? f))/Math.max(dt,1e-4)
  l.f = f
  l.slip = r
  l.travel += f*dt
}
export function advance(car, dt) {
  const l = car.loose
  car.x += l.vx*dt
  car.z += l.vz*dt
  const a = Math.atan2(car.dx,car.dz)+l.spin*dt
  car.dx = Math.sin(a)
  car.dz = Math.cos(a)
}
// A car's outline as circles along it: [x, z, r].
export function rounds(car, [w,,d]) {
  const r = w/2, reach = d/2-r, n = Math.max(3,Math.ceil(2*reach/(1.5*r))+1), list = []
  for (let k = 0; k < n; k++) { const o = -reach+2*reach*k/(n-1); list.push([car.x+car.dx*o,car.z+car.dz*o,r]) }
  return list
}
// How a circle lies in a car's box: the way out of it and how deep, or null.
export function inside(car, [w,,d], x, z, r) {
  const px = x-car.x, pz = z-car.z, u = px*car.dz-pz*car.dx, v = px*car.dx+pz*car.dz
  const du = Math.abs(u)-w/2, dv = Math.abs(v)-d/2
  if (du >= r || dv >= r) return null
  const su = u < 0 ? -1 : 1, sv = v < 0 ? -1 : 1
  const out = (a, b, depth) => ({nx:a*car.dz+b*car.dx,nz:-a*car.dx+b*car.dz,depth})
  if (du <= 0 || dv <= 0) return du > dv ? out(su,0,r-du) : out(0,sv,r-dv)
  const l = Math.hypot(du,dv)
  return l >= r ? null : out(su*du/l,sv*dv/l,r-l)
}
const speedAt = (l, ax, az) => [l.vx+l.spin*az,l.vz-l.spin*ax]
// Meets something at a point `ax, az` from its middle, facing (nx, nz). With
// `other`, a car too, each takes its share. Hands back how hard, in m/s.
export function strike(car, ax, az, nx, nz, other = null, bx = 0, bz = 0) {
  const l = car.loose, m = make(car.type).mass, [ux,uz] = speedAt(l,ax,az)
  const o = other?.loose, [wx,wz] = o ? speedAt(o,bx,bz) : [0,0]
  const closing = (ux-wx)*nx+(uz-wz)*nz
  if (closing >= 0) return 0
  const im = 1/m, io = o ? 1/make(other.type).mass : 0
  const turn = (x, z, i, size) => (x*nz-z*nx)**2*i*12/(size[0]**2+size[2]**2)
  const j = -1.18*closing/(im+io+turn(ax,az,im,l.size)+(o ? turn(bx,bz,io,o.size) : 0))
  l.vx += nx*j*im
  l.vz += nz*j*im
  l.spin += clamp((az*nx-ax*nz)*j*im*12/(l.size[0]**2+l.size[2]**2),-3.5,3.5)
  if (o) {
    o.vx -= nx*j*io
    o.vz -= nz*j*io
    o.spin -= clamp((bz*nx-bx*nz)*j*io*12/(o.size[0]**2+o.size[2]**2),-3.5,3.5)
  }
  return -closing
}
