// Someone of the squad's in the city: one of its own people, as detailed as
// those who used to walk its pavements (world/sidewalk), waiting where the
// story has them. `who`: {place, yaw, seed, hide, hurt}: which of a chapter's
// places they are at; the beats, by their kind, in which they keep low; and
// the one from which they hold their arms about them, badly hurt; `gone`: the
// one from which they have left; `dx`, `dz`: how far they are from the place.
import * as T from 'three'
import {bodies} from '../../world/sidewalk/bodies.js'
import {paletteRow} from '../../world/sidewalk/company.js'

// They sit on a suitcase of their own, and stand a step before it.
const SIT = .3, GIRTH = .5, STEP = .42
export function createFriend(ctx, {place, yaw = 0, seed = 1, hide = [], hurt = Infinity, gone = Infinity, dx:aside = 0, dz:along = 0}) {
  const data = new Float32Array(256), sheet = new T.DataTexture(data,64,1,T.RGBAFormat,T.FloatType)
  sheet.name = 'Friend · gestures and dyes'
  // An even seed is a woman's, an odd one a man's (bodies.js).
  const actor = {design:0,role:'wait',x:0,y:0,z:0,yaw,scale:1,side:1,phase:0,seed:seed/7919+1e-6,distance:0,coverage:1,aside:0,glance:0,notice:0,lookSide:0,lookHeight:0,posture:0,phase0:0}
  const list = [actor], shade = new T.Mesh(new T.PlaneGeometry(1.5,1.5).rotateX(-Math.PI/2),(ctx.mark ?? (m => Object.assign(m,{transparent:true,depthWrite:false})))(new T.ShaderMaterial({name:'Friend shade',
    vertexShader:'varying vec2 at_; void main(){ at_=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 at_; void main(){ gl_FragColor=vec4(.03,.03,.05,.5*(1.-smoothstep(.08,.6,length(at_)))); }'})))
  Object.assign(shade.material,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4})
  shade.name = 'Friend shade'
  shade.visible = false
  shade.userData.dynamic = true
  ctx.scene.add(shade)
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
  let real = null, clock = 0, forward = STEP, hit = 0
  ctx.kit?.then(kit => { if (kit) { real = bodies(ctx,kit,sheet,1); real.dress(list,1) } })
  return {actor,
    step(dt, now, body, eye) {
      clock += dt
      const spot = now.places[place], at = spot && now.at < gone ? {x:spot.x+aside,y:spot.y,z:spot.z+along} : null, far = at ? Math.hypot(at.x-eye.x,at.z-eye.z) : Infinity
      const seen = far < 160
      shade.visible = luggage.visible = seen
      if (!real) return
      if (!seen) return real.draw(list,0)
      const low = hide.includes(now.at)
      forward += ((low ? .06 : STEP)-forward)*(1-Math.exp(-6*dt))
      luggage.position.set(at.x,at.y,at.z)
      luggage.rotation.y = yaw
      // Hit, they sink down within a second or so, and their head bows by and by.
      hit = now.at < hurt ? 0 : now.at > hurt ? 99 : hit+dt
      const sunk = T.MathUtils.smoothstep(hit,0,1.3), bow = T.MathUtils.smoothstep(hit,1,3)*.5+T.MathUtils.smoothstep(hit,11,15)*.5
      actor.posture = hit ? 1 : 0
      actor.notice = hit ? bow : 0
      actor.lookHeight = hit ? -.72*bow : 0
      Object.assign(actor,{x:at.x+Math.sin(yaw)*forward,y:at.y,z:at.z+Math.cos(yaw)*forward,distance:far*far,role:low ? 'sit' : 'wait',seatHeight:low ? hit ? .82+(SIT-.82)*sunk : SIT : undefined})
      // Turned to the player once they are near, and not while hiding.
      const dx = body.x-at.x, dz = body.z-at.z, l = Math.hypot(dx,dz)
      const want = !low && l < 9 ? Math.atan2(dx,dz) : yaw, d = Math.atan2(Math.sin(want-actor.yaw),Math.cos(want-actor.yaw))
      actor.yaw += d*(1-Math.exp(-4*dt))
      paletteRow(actor,0,data,clock)
      sheet.needsUpdate = true
      real.draw(list,1)
      shade.position.set(actor.x,at.y+.015,actor.z)
      if (l < GIRTH && Math.abs(body.y-at.y) < 1.5) { body.x = at.x+(l > .01 ? dx/l : 1)*GIRTH; body.z = at.z+(l > .01 ? dz/l : 0)*GIRTH }
    }}
}
