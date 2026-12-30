// Someone of the squad's in the city: one of its own people, as detailed as
// those who used to walk its pavements (world/sidewalk), waiting where the
// story has them. `who`: {place, yaw, seed, hide, hurt}: which of a chapter's
// places they are at; the beats, by their kind, in which they keep low; and
// the one from which they hold their arms about them, badly hurt; `gone`: the
// one from which they have left; `dx`, `dz`: how far they are from the place,
// turned with it where it has a `yaw` of its own (houses.js); `bound`: the last
// beat in which they are tied up, and a round at them is paid for. A place that is
// {boat: its id} is a free seat in that boat (../afloat), or its `seat`, wherever it goes.
import * as T from 'three'
import {attire,bodies} from '../../world/sidewalk/bodies.js'
import {company,paletteRow} from '../../world/sidewalk/company.js'
import {SEATS} from '../afloat/models.js'
import {HEROES,createHero} from '../heroes.js'

// They sit on a suitcase of their own, and stand a step before it.
export const SIT = .3
const GIRTH = .5, STEP = .42
// One of the city's people by himself: `actor` is how he stands
// (world/sidewalk/pose.js), `draw(clock)` shows him so; with a `role` and how
// much of it, 0 to 1, he is that far on his way from the one to the other.
export function createPerson(ctx, seed, yaw = 0) {
  const data = new Float32Array(256), sheet = new T.DataTexture(data,64,1,T.RGBAFormat,T.FloatType)
  sheet.name = 'Friend · gestures and dyes'
  // An even seed is a woman's, an odd one a man's (bodies.js).
  const actor = {design:0,role:'wait',x:0,y:0,z:0,yaw,scale:1,side:1,phase:0,seed:seed/7919+1e-6,distance:0,coverage:1,aside:0,glance:0,notice:0,lookSide:0,lookHeight:0,posture:0,phase0:0}
  const list = [actor], other = new Float32Array(256), shade = new T.Mesh(new T.PlaneGeometry(1.5,1.5).rotateX(-Math.PI/2),(ctx.mark ?? (m => Object.assign(m,{transparent:true,depthWrite:false})))(new T.ShaderMaterial({name:'Friend shade',
    vertexShader:'varying vec2 at_; void main(){ at_=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 at_; void main(){ gl_FragColor=vec4(.03,.03,.05,.5*(1.-smoothstep(.08,.6,length(at_)))); }'})))
  Object.assign(shade.material,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4})
  shade.name = 'Friend shade'
  shade.visible = false
  shade.userData.dynamic = true
  ctx.scene.add(shade)
  let real = null, plain = null, hero = null
  // On the low setting there are no detailed bodies: the drawn ones do.
  if (!ctx.kit) { attire(actor,Math.floor(actor.seed*7919)); plain = company({...ctx,crowdTiers:() => [1,0,0]}) }
  // One of the story's own has a body of their own; till it is here, or if it
  // cannot be had, another's does.
  if (ctx.kit && HEROES[seed]) attire(actor,seed), createHero(ctx,HEROES[seed],data).then(h => { hero = h; real?.draw(list,0) },error => console.warn('hero',error))
  ctx.kit?.then(kit => { if (kit) { real = bodies(ctx,kit,sheet,1); real.dress(list,1) } })
  return {actor,shade,
    // Where his joints are as he was last drawn (pose.js), for what he wears.
    joints(into) { into.forEach((m,j) => { const k = 12*j; m.set(data[k],data[k+1],data[k+2],data[k+3],data[k+4],data[k+5],data[k+6],data[k+7],data[k+8],data[k+9],data[k+10],data[k+11],0,0,0,1) }) },
    get ready() { return !!(hero ?? real ?? plain) },get hero() { return hero },
    hide() { shade.visible = false; hero?.hide(); real?.draw(list,0); plain?.update(0,[],() => {}) },
    draw(clock, role = null, share = 0) {
      const was = actor.role
      shade.visible = true
      shade.position.set(actor.x,actor.y+.015,actor.z)
      if (plain) {
        const far = actor.distance
        if (role && share > .5) actor.role = role
        actor.distance = 0
        plain.update(clock,list,() => {})
        paletteRow(actor,0,data,clock)
        Object.assign(actor,{role:was,distance:far})
        return
      }
      if (!real && !hero) return
      if (role && share >= 1) actor.role = role
      paletteRow(actor,0,data,clock)
      if (role && share > 0 && share < 1) {
        actor.role = role
        paletteRow(actor,0,other,clock)
        for (let k = 0; k < 256; k++) data[k] += (other[k]-data[k])*share
      }
      actor.role = was
      if (hero) return hero.draw()
      sheet.needsUpdate = true
      real.draw(list,1)
    }}
}
// What they sit on.
export function suitcase(ctx) {
  const luggage = new T.Mesh(new T.BoxGeometry(.66,.3,.34).translate(0,.15,-.08),new T.ShaderMaterial({name:'Friend luggage',uniforms:{night:ctx.u.night,sun:ctx.u.sun},
    vertexShader:'varying vec3 n_,p_; void main(){ p_=position; n_=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform float night; uniform vec3 sun; varying vec3 n_,p_;
void main(){ vec3 n=normalize(n_); float strap=step(abs(abs(p_.x)-.2),.022),seam=1.-smoothstep(.004,.008,abs(p_.y-.2));
  vec3 base=mix(mix(vec3(.30,.16,.08),vec3(.12,.065,.035),strap),vec3(.05,.03,.02),seam*.8);
  gl_FragColor=vec4(base*(.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night))*mix(1.2,.5,night),1.); }`}))
  luggage.name = 'Friend luggage'
  luggage.visible = false
  luggage.userData.dynamic = true
  ctx.scene.add(luggage)
  return luggage
}
export function createFriend(ctx, {place, yaw:own = 0, seed = 1, hide = [], hurt = Infinity, gone = Infinity, bound = -1, dx:aside = 0, dz:along = 0}) {
  const person = createPerson(ctx,seed,own), {actor,shade} = person
  const luggage = suitcase(ctx)
  let clock = 0, forward = STEP, hit = 0, yaw = own, facing = null
  const on = new T.Vector3()
  // Aboard, on every machine by where it has the boat.
  function seated({boat, seat}, boats) {
    const b = boats?.fleet.find(b => b.id === boat), k = b?.sunk < 0 ? seat ?? [3,2,1,4].find(k => b.seats[k] === null) : undefined
    if (k === undefined) return null
    const {at,hip} = SEATS[b.kind][k] ?? {}
    return at ? {...boats.aboard(b,at,on),turn:b.yaw,hip:hip[1]} : null
  }
  const where = (now, boats) => {
    const spot = now.places[place]
    if (!spot || now.at >= gone) return null
    if (spot.boat !== undefined) return seated(spot,boats)
    const c = Math.cos(spot.yaw ?? 0), s = Math.sin(spot.yaw ?? 0)
    return {x:spot.x+aside*c+along*s,y:spot.y,z:spot.z-aside*s+along*c,turn:spot.yaw ?? 0}
  }
  return {actor,
    // Where they sit bound, or null.
    held:now => now.at <= bound ? where(now) : null,
    step(dt, now, body, eye, boats = null) {
      clock += dt
      const at = where(now,boats), aboard = !!at?.hip, far = at ? Math.hypot(at.x-eye.x,at.z-eye.z) : Infinity
      // Out on the water one looks further, and a boat with nobody in it is wrong.
      const seen = far < (aboard ? 280 : 160)
      shade.visible = seen
      luggage.visible = seen && !aboard
      if (!person.ready) return
      if (!seen) return person.hide()
      const low = aboard || hide.includes(now.at)
      if (at.turn !== facing) { facing = at.turn; actor.yaw = yaw = own+facing }
      forward = aboard ? -.1 : forward+((low ? .06 : STEP)-forward)*(1-Math.exp(-6*dt))
      luggage.position.set(at.x,at.y,at.z)
      luggage.rotation.y = yaw
      // Hit, they sink down within a second or so, and their head bows by and by.
      hit = now.at < hurt ? 0 : now.at > hurt ? 99 : hit+dt
      const sunk = T.MathUtils.smoothstep(hit,0,1.3), bow = T.MathUtils.smoothstep(hit,1,3)*.5+T.MathUtils.smoothstep(hit,11,15)*.5
      actor.posture = hit ? 1 : 0
      actor.notice = hit ? bow : 0
      actor.lookHeight = hit ? -.72*bow : 0
      Object.assign(actor,{x:at.x+Math.sin(yaw)*forward,y:at.y,z:at.z+Math.cos(yaw)*forward,distance:far*far,role:low ? 'sit' : 'wait',seatHeight:aboard ? at.hip : low ? hit ? .82+(SIT-.82)*sunk : SIT : undefined})
      // Turned to the player once they are near, and not while hiding.
      const dx = body.x-at.x, dz = body.z-at.z, l = Math.hypot(dx,dz)
      const want = !low && l < 9 ? Math.atan2(dx,dz) : yaw, d = Math.atan2(Math.sin(want-actor.yaw),Math.cos(want-actor.yaw))
      actor.yaw += d*(1-Math.exp(-4*dt))
      person.draw(clock)
      if (!aboard && l < GIRTH && Math.abs(body.y-at.y) < 1.5) { body.x = at.x+(l > .01 ? dx/l : 1)*GIRTH; body.z = at.z+(l > .01 ? dz/l : 0)*GIRTH }
    }}
}
