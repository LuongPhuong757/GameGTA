// Several who stand about and do nothing else: those out of the bus, those who
// have come to help, those before the wall. All are drawn in one go, by body:
// as many draws as there are different bodies among them, and none at all from
// afar or once they are gone. One of the story's own (../heroes.js) is one more.
import * as T from 'three'
import {attire,bodies} from '../../world/sidewalk/bodies.js'
import {company,paletteRow} from '../../world/sidewalk/company.js'
import {HEROES} from '../heroes.js'
import {createPerson} from './friend.js'

export const SEEN = 130, NEAR = 7, GIRTH = .5
// The seven of the bus in chapter 7, the same wherever they are met again: who
// they are, how far from the place by it each stands, and which way he looks.
// Four of them if it burnt: the others are the last three, of whom she who
// counts is one (wall.js has her too).
export const SEVEN = [{seed:63,dx:1.7,dz:.4,yaw:-2.8},{seed:44,dx:-1.5,dz:.9,yaw:2.7},{seed:35,dx:.5,dz:1.7,yaw:3.1},{seed:70,dx:2.9,dz:1.5,yaw:-2.5},{seed:37,dx:-2.8,dz:1.8,yaw:2.4},{seed:54,dx:-.7,dz:2.7,yaw:3},{seed:78,dx:0,dz:-.1,yaw:3.1}], OUT = 4
/* `given`: [{seed, x, y, z, yaw, role}] (friend.js: an even seed is a woman's).
   `n`: how many of them are there, from the first on; `actors`: how each of
   them stands. step(dt, eye, body): with a `body` they look
   round at whoever comes near, and he does not walk through them. */
export function createCrowd(ctx, given, {notice = 0} = {}) {
  const list = given.map(p => ({...p}))
  const own = list.filter(p => HEROES[p.seed]), rest = list.filter(p => !own.includes(p)), size = Math.max(1,rest.length)
  const persons = own.map(p => { const o = createPerson(ctx,p.seed,p.yaw); Object.assign(o.actor,{x:p.x,y:p.y,z:p.z,yaw:p.yaw}); return o })
  const actors = rest.map(p => ({design:0,role:p.role ?? 'wait',x:p.x,y:p.y,z:p.z,yaw:p.yaw,scale:1,side:1,phase:0,seed:p.seed/7919+1e-6,distance:0,coverage:1,aside:0,glance:0,notice,lookSide:0,lookHeight:0,posture:0,phase0:0}))
  const data = new Float32Array(256*size), sheet = new T.DataTexture(data,64,size,T.RGBAFormat,T.FloatType), both = list.map(p => own.includes(p) ? persons[own.indexOf(p)].actor : actors[rest.indexOf(p)])
  let real = null, plain = null, clock = 0, gone = false, shown = false
  if (!ctx.kit) { for (const a of actors) attire(a,Math.floor(a.seed*7919)); plain = company({...ctx,crowdTiers:() => [size,0,0]}) }
  ctx.kit?.then(kit => { if (kit && !gone) { real = bodies(ctx,kit,sheet,size); real.dress(actors,actors.length) } })
  function hide() {
    if (!shown) return
    shown = false
    for (const o of persons) o.hide()
    real?.draw(actors,0); plain?.update(0,[],() => {})
  }
  return {n:list.length,actors:both,hide,
    // One of them put somewhere else.
    place(k, x, y, z, yaw) { Object.assign(both[k],{x,y,z,yaw}); list[k].yaw = yaw },
    step(dt, eye, body = null) {
      clock += dt
      const up = list.map((_,k) => k < this.n), first = both.find((_,k) => up[k])
      if (!first || Math.hypot(first.x-eye.x,first.z-eye.z) > SEEN) return hide()
      shown = true
      for (const [k,a] of both.entries()) {
        if (!up[k]) continue
        a.distance = (a.x-eye.x)**2+(a.z-eye.z)**2
        if (!body) continue
        const dx = body.x-a.x, dz = body.z-a.z, l = Math.hypot(dx,dz), to = l < NEAR ? Math.atan2(dx,dz) : list[k].yaw, d = Math.atan2(Math.sin(to-a.yaw),Math.cos(to-a.yaw))
        a.yaw += d*(1-Math.exp(-4*dt))
        if (l < GIRTH && Math.abs(body.y-a.y) < 1.5) { body.x = a.x+(l > .01 ? dx/l : 1)*GIRTH; body.z = a.z+(l > .01 ? dz/l : 0)*GIRTH }
      }
      for (const [k,o] of persons.entries()) if (!up[list.indexOf(own[k])]) o.hide(); else if (o.ready) o.draw(clock)
      const there = actors.filter((_,k) => up[list.indexOf(rest[k])])
      if (plain) plain.update(clock,there,() => {})
      if (!real) return
      for (const [k,a] of there.entries()) paletteRow(a,k,data,clock)
      sheet.needsUpdate = true
      real.draw(there,there.length)
    },
    dispose() { gone = true; shown = true; hide() }}
}
