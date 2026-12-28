// What stops a boat: the land and the shores drawn across the rivers, the
// quays, piers and bridges' feet that stand in the water, the city's own
// ferries and tugs, and the shallows of a beach, which let it run up.
import {landMask} from '../../island/land.js'
import {LAND,JERSEY} from '../../island/water/shores-data.js'
import {KINDS,WATER,bump} from './hull.js'

const {sin,cos,max,min,abs,hypot} = Math
// How high over the water a wall still meets a hull; what stands lower than
// SAND, or slopes, is a bed the hull runs up on.
const HEAD = 1.35, SAND = .5
const RING = Array.from({length:8},(_,k) => [Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)])

// The far shores: `ctx.waterAt` calls them water, for the city ends before
// them (island/water/shores.js draws them from the same lines).
export function farShores() {
  const jersey = [...JERSEY], first = JERSEY[0], last = JERSEY.at(-2)
  jersey.push(last,-6000,first,-6000)
  const masks = [...LAND,jersey].map(ring => {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
    for (let i = 0; i < ring.length; i += 2) { x0 = min(x0,ring[i]); x1 = max(x1,ring[i]); z0 = min(z0,ring[i+1]); z1 = max(z1,ring[i+1]) }
    // No boat gets further north than the map does.
    if (z0 < -4000) z0 = -4000
    return {x0,z0,x1,z1,at:landMask([ring],[x0,z0,x1,z1])}
  })
  return (x, z) => { for (const m of masks) if (x >= m.x0 && x <= m.x1 && z >= m.z0 && z <= m.z1 && m.at(x,z)) return true; return false }
}

// `geo`: the city's solids as the player's march keeps them.
export function createBanks(ctx, geo, far = farShores()) {
  const list = [], found = {nx:0,nz:0,depth:0}
  const wet = (x, z) => ctx.waterAt(x,z) && !far(x,z) && !ctx.shoal?.(x,z)
  // The far shores' ground is filed in strips thirty metres wide, which cut
  // the drawn waterline's corners; the lines themselves are asked above.
  const strip = s => s.tag === 'pier' && s.w === 30.2
  // How high the ground lies under a point, if near enough the surface to
  // touch a keel, or -Infinity.
  function bed(x, z) {
    let best = -Infinity
    for (const s of geo.query(x,z,x,z,list,WATER-1.2,WATER+2)) {
      if (s.player === false || s.dynamic || strip(s) || s.r) continue
      const y = geo.top(s,x,z)
      if (y > best && (s.slope || y < WATER+SAND) && geo.overlap(s,x,z,.01)) best = y
    }
    return best
  }
  // Which way off the land from a circle that reaches over it.
  function shore(x, z, r) {
    let nx = 0, nz = 0, n = 0
    for (const [a,b] of RING) if (!wet(x+a*r,z+b*r)) { nx -= a; nz -= b; n++ }
    if (!n) return null
    const l = hypot(nx,nz)
    if (l < .2) return undefined
    found.nx = nx/l; found.nz = nz/l; found.depth = min(.3,.07*n)
    return found
  }
  // Whether a solid is one a hull is stopped by.
  const stands = (s, x, z, r) => s.player !== false && s.tag !== 'skiff' && !(s.slope && s.tag !== 'bridge') && !strip(s)
    && geo.top(s,x,z) >= WATER+SAND && geo.bottom(s,x,z,r) <= WATER+HEAD
  // Whether a circle on the water meets nothing at all but other small boats:
  // for one who has to look ahead (../quarry.js).
  function free(x, z, r) {
    if (shore(x,z,r) !== null) return false
    for (const s of geo.query(x-r,z-r,x+r,z+r,list,WATER+.1,WATER+HEAD)) if (stands(s,x,z,r) && geo.overlap(s,x,z,r)) return false
    return !(ctx.shipping ?? []).some(s => { const c = cos(s.yaw), q = -sin(s.yaw), dx = x-s.x, dz = z-s.z; return s.on && abs(dx*c+dz*q) < s.long+r && abs(dz*c-dx*q) < s.wide+r })
  }
  // A boat that has just moved, from (x0, z0): put back out of whatever it
  // meets, and turned or stopped by it. Hands back how hard it struck.
  function meet(b, x0, z0, yaw0) {
    const {rounds} = KINDS[b.kind]
    let hard = 0
    for (const [o,r] of rounds) {
      const ax = sin(b.yaw)*o, az = cos(b.yaw)*o
      for (let n = 0; n < 4; n++) {
        const hit = shore(b.x+ax,b.z+az,r)
        if (hit === null) break
        // Land on every side: back to where it was.
        if (hit === undefined) { b.x = x0; b.z = z0; b.yaw = yaw0; hard = max(hard,hypot(b.vx,b.vz)); b.vx *= -.2; b.vz *= -.2; b.spin = 0; return hard }
        b.x += hit.nx*hit.depth; b.z += hit.nz*hit.depth
        hard = max(hard,bump(b,ax-hit.nx*r,az-hit.nz*r,hit.nx,hit.nz))
      }
      const x = b.x+ax, z = b.z+az
      for (const s of geo.query(x-r,z-r,x+r,z+r,list,WATER+.1,WATER+HEAD)) {
        if (!stands(s,x,z,r)) continue
        const hit = geo.overlap(s,b.x+ax,b.z+az,r)
        if (!hit) continue
        b.x += hit.nx*hit.depth; b.z += hit.nz*hit.depth
        hard = max(hard,bump(b,ax-hit.nx*r,az-hit.nz*r,hit.nx,hit.nz))
        // A ferry shoves it along.
        const push = (s.vx-b.vx)*hit.nx+(s.vz-b.vz)*hit.nz
        if (s.dynamic && push > 0) { b.vx += hit.nx*push; b.vz += hit.nz*push }
      }
      for (const s of ctx.shipping ?? []) {
        if (!s.on || abs(s.x-b.x) > 45 || abs(s.z-b.z) > 45) continue
        // Its bow points to (cos yaw, -sin yaw).
        const c = cos(s.yaw), q = -sin(s.yaw), px = b.x+ax-s.x, pz = b.z+az-s.z, u = px*c+pz*q, v = pz*c-px*q
        const du = abs(u)-s.long, dv = abs(v)-s.wide
        if (du >= r || dv >= r) continue
        const su = u < 0 ? -1 : 1, sv = v < 0 ? -1 : 1, end = du > dv
        const nx = end ? su*c : -sv*q, nz = end ? su*q : sv*c, depth = r-(end ? du : dv)
        b.x += nx*min(depth,.4); b.z += nz*min(depth,.4)
        hard = max(hard,bump(b,ax-nx*r,az-nz*r,nx,nz))
      }
    }
    for (const [axis,limit,way] of ctx.edges ?? []) if ((b[axis]-limit)*way < 12) {
      b[axis] = limit+12*way
      const v = axis === 'x' ? 'vx' : 'vz'
      if (b[v]*way < 0) b[v] = 0
    }
    return hard
  }
  // The sand under its keel: how much of its weight is on it (0 to 1), how
  // high that holds it, and how it tips it up by the bow. It slows a boat
  // that runs up a beach, and stops it before it is out of the water.
  function touch(b, dt) {
    const k = KINDS[b.kind], dx = sin(b.yaw), dz = cos(b.yaw), h = k.size[2]*.4
    const bow = bed(b.x+dx*h,b.z+dz*h), mid = bed(b.x,b.z), stern = bed(b.x-dx*h,b.z-dz*h)
    const keel = WATER-k.draught, over = y => y === -Infinity ? 0 : max(0,y-keel)
    const a = over(bow), m = over(mid), s = over(stern), most = max(a,m,s)
    const ease = 1-Math.exp(-9*dt)
    b.aground += (min(1,most/.55)-b.aground)*ease
    b.bed += (min(1.1,max(m,(a+s)/2))-b.bed)*ease
    b.tilt += (min(.2,max(-.2,Math.atan2(a-s,2*h)))-b.tilt)*ease
    if (most > .75) {
      // No further up; it slides back a little of itself.
      const way = a >= s ? 1 : -1, f = b.vx*dx+b.vz*dz
      if (f*way > 0) { b.vx -= dx*f; b.vz -= dz*f }
      b.vx -= dx*way*.8*dt; b.vz -= dz*way*.8*dt
    }
    return most
  }
  return {wet,bed,meet,touch,far,free}
}
