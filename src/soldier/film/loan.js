// Cars of the city's own, lent for a film: put where a picture wants them, held
// by no one, told to no one, and given back after it.
import * as T from 'three'

export function createLoan(ctx, drive) {
  const lent = new Map()
  /* `type`: the nearest of its kind; `fresh`: by what name it is kept, where two
     of one kind are wanted. */
  function car(type, x, z, yaw, {lights = false, travel = 0, dip = 0, fresh = null, paint = null} = {}) {
    let c = lent.get(fresh ?? type)
    if (!c) {
      const taken = new Set(lent.values())
      c = (ctx.mapTraffic?.parked ?? []).filter(o => o.type === type && !o.loose && !o.gone && !o.burnt && !taken.has(o)).sort((p,q) => Math.hypot(q.x-x,q.z-z)-Math.hypot(p.x-x,p.z-z))[0]
      if (!c || !drive.free(c,true)) return null
      lent.set(fresh ?? type,c)
      c.paint0 = c.paint
    }
    const l = c.loose
    if (!l) return null
    if (paint !== null) c.paint = paint
    Object.assign(c,{x,z,dx:Math.sin(yaw),dz:Math.cos(yaw)})
    Object.assign(l,{y:-19.2,vx:0,vz:0,spin:0,f:0,driven:lights,elsewhere:true,far:null,pilot:() => null,kept:true,travel,pull:dip,brake:0})
    c.lift = 0
    ;(c.toss ??= new T.Matrix4()).makeRotationX(dip)
    return c
  }
  function giveBack() {
    for (const c of lent.values()) {
      if (c.paint0 !== undefined) { c.paint = c.paint0; delete c.paint0 }
      if (c.loose) Object.assign(c.loose,{pilot:null,driven:false,elsewhere:false})
      drive.back(c)
    }
    lent.clear()
  }
  return {car,giveBack}
}
