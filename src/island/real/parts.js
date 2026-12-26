// The parts of a place in full detail, as they are shown: each a mesh that
// a worker fills as the player nears it, and a plain one of the same thing
// that stands for it from further off, within the place's own reach.
import {BufferGeometry,BufferAttribute,Mesh} from 'three'

const none = () => new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array(0),3)).setIndex(new BufferAttribute(new Uint16Array(0),1))
const off = ([x0,x1,z0,z1],p) => Math.hypot(Math.max(x0-p.x,0,p.x-x1),Math.max(z0-p.z,0,p.z-z1))
export const around = (x,z,r) => [x-r*.7,x+r*.7,z-r*.7,z+r*.7]
// list: {name, box: [x0, x1, z0, z1] on the ground, near: how far off it is
// still full, full and plain: what the maker is asked}. make: that maker,
// where there are no workers to ask.
export function parts(ctx,paint,{title,centre,reach,maker,make,list}) {
  const out = []
  const mesh = (name,ask,at,show,far) => {
    const m = new Mesh(none(),paint)
    m.name = `${title} · ${name}`; m.matrixAutoUpdate = false; m.userData.dynamic = false; m.castShadow = true; m.visible = false
    out.push(m)
    if (!ctx.approach) { m.geometry = make(ask); return {m,part:{up:true}} }
    const part = ctx.approach({name:m.name,at,show,make:{maker,...ask},...far ? {} : {margin:130,linger:120}})
    part.hold(m)
    return {m,part}
  }
  const all = list.map(({name,box,near,full,plain}) => {
    const [x0,x1,z0,z1] = box, at = [(x0+x1)/2,(z0+z1)/2]
    return {box,near,full:mesh(name,full,at,near+Math.hypot(x1-x0,z1-z0)/2+12),plain:mesh(name+' · plain',plain,[centre[0],centre[2]],reach,true),on:false}
  })
  ctx.tick((t,dt,camera) => {
    if (!camera) return
    const p = camera.position, whole = Math.hypot(p.x-centre[0],p.z-centre[2]) < reach
    let changed = false
    for (const q of all) {
      const on = whole && q.full.part.up && off(q.box,p) < q.near+(q.on ? 12 : 0)
      if (on !== q.on) { q.on = on; changed = true }
      q.full.m.visible = on; q.plain.m.visible = whole && !on && q.plain.part.up
    }
    if (changed) ctx.relight?.()
  })
  return out
}
