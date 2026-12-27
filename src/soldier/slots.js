// Solids that come and go: a few places kept among the city's movers, always
// as many, so that no one else's number shifts (drums.js). Before the march
// is made.
const none = {x:0,y:-900,z:0,w:.1,h:.1,d:.1,r:0,yaw:0,vx:0,vz:0,omega:0,grip:false}
export function createSlots(ctx, n, tag) {
  const slots = Array.from({length:n},() => ({...none,tag})), before = ctx.movers
  if (n) ctx.movers = (t,p) => slots.concat(before ? before(t,p) : [])
  return {slots,
    // {x, y: its foot, z, w, h, d, yaw}, or null for nothing there.
    put(k, o) { Object.assign(slots[k],none,o ? {...o,y:o.y+o.h/2} : null) }}
}
// How far a point is from such a solid, on the level.
export function gap(o, x, z) {
  const c = Math.cos(o.yaw ?? 0), s = Math.sin(o.yaw ?? 0), u = (x-o.x)*c-(z-o.z)*s, v = (x-o.x)*s+(z-o.z)*c
  return Math.hypot(Math.max(0,Math.abs(u)-o.w/2),Math.max(0,Math.abs(v)-o.d/2))
}
