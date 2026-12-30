// How they are stopped, on the water or on the road, between the two pictures
// of the film before chapter 3 (script.js, BETWEEN): the two of them by night,
// a searchlight, the engine that dies, and one who gets away. Everything of it
// is there already: the boats' own shapes, two of the city's cars, the two as
// the story has them; the light alone is made here. What is seen follows from
// the time and from when each line is said, so that every machine has the same
// and it can be gone through from anywhere.
//
// const taken = createTaken(env); taken.draw(id, t, long, dt, said, sound)
// each tick, `said`: [{at, end}] from the picture's own beginning;
// taken.clear() after it; taken.strike() for good.
import * as T from 'three'
import {createPerson} from '../story/friend.js'
import {SEATS} from '../afloat/models.js'
import {WATER} from '../afloat/hull.js'
import {createLoan} from './loan.js'

const {lerp,smoothstep:step,clamp} = T.MathUtils, PI = Math.PI, STREET = -19.2
const LAM = 21, VY = 22
// When the light finds them, once the first line is said; when she goes, once
// the last is; and how long she is in the air.
export const LIT = .7, GOES = .25, AIR = .85
// On the river before the marina, the bow to the west: where they are at first,
// how fast, how long the boat runs on, and how far off the other is, then and last.
export const RIVER = {x:98,z:-2150,v:3.2,glide:1.2,far:62,near:15}
// On the avenue that leads down to it, bound south.
export const ROAD = {x:51,z:-1645,v:8,glide:.8,far:30}

// How far either has gone: at its pace till `on`, then slower and slower.
export const gone = ({v, glide}, t, on) => v*Math.min(t,on)+(t > on ? v*glide*(1-Math.exp(-(t-on)/glide)) : 0)
export const marks = said => ({on:said[0].end+LIT,jump:said.at(-1).end+GOES,speaks:said.at(-1).at})

export function createTaken(env) {
  const {ctx,kit,drive,boats,motor} = env, {scene,camera,u} = ctx
  const group = Object.assign(new T.Group(),{name:'Film taken'}), inner = {...ctx,scene:group}
  scene.add(group)
  const lam = createPerson(inner,LAM), vy = createPerson(inner,VY), loan = createLoan(ctx,drive)
  const lamp = {value:new T.Vector4(0,-900,0,1)}, glow = {value:new T.Color(0,0,0)}
  const m = new T.Matrix4(), e = new T.Euler(0,0,0,'YXZ'), q = new T.Quaternion(), p = new T.Vector3(), a = new T.Vector3(), one = new T.Vector3(1,1,1)

  // The boats' shape and sheet, with one light to stand in.
  const hull = kit.boats?.boat && new T.ShaderMaterial({name:'Film boat',side:T.DoubleSide,uniforms:{night:u.night,sun:u.sun,lamp,glow,map:{value:kit.boats.sheets.boat},coat:{value:new T.Color(.80,.74,.60)}},
    vertexShader:'varying vec2 uv_; varying vec3 n_,at_; void main(){ uv_=uv; n_=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); at_=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`uniform float night; uniform vec3 sun,glow,coat; uniform vec4 lamp; uniform sampler2D map; varying vec2 uv_; varying vec3 n_,at_;
void main(){ vec3 n=normalize(n_); if(!gl_FrontFacing)n=-n; vec4 s=texture2D(map,uv_);
  vec3 base=s.rgb*mix(vec3(1.),coat,clamp((1.-s.a)*2.008,0.,1.)),l=lamp.xyz-at_; float d=length(l),day=1.-night;
  vec3 light=mix(vec3(.13,.15,.21),vec3(.62,.66,.70),day)*(.74+.26*n.y)+vec3(1.,.92,.78)*max(0.,dot(n,sun))*day*.5;
  light+=glow*(.10+.90*max(0.,dot(n,l/max(d,.001))))*lamp.w*lamp.w/(lamp.w*lamp.w+d*d);
  gl_FragColor=vec4(base*light,1.); }`})
  const made = []
  const mesh = (geometry, material, name) => {
    const o = Object.assign(new T.Mesh(geometry,material),{name:'Film '+name,visible:false,frustumCulled:false})
    o.userData.dynamic = true
    group.add(o)
    made.push(o)
    return o
  }
  const [ours,theirs] = [0,1].map(k => hull && Object.assign(mesh(kit.boats.boat.near,hull,'boat '+k),{matrixAutoUpdate:false}))

  // The searchlight: its shaft, its eye, and where it lies on the water.
  const ray = kind => {
    const material = new T.ShaderMaterial({name:'Film searchlight',side:T.DoubleSide,uniforms:{power:{value:0},kind:{value:kind}},
      vertexShader:'varying vec2 at_; varying float rim_; void main(){ at_=uv; vec4 v=modelViewMatrix*vec4(position,1.); rim_=abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz))); gl_Position=projectionMatrix*v; }',
      fragmentShader:`uniform float power,kind; varying vec2 at_; varying float rim_;
void main(){ float r=length(at_*2.-1.),a=kind<.5?.20*pow(rim_,1.6)*pow(max(0.,1.-at_.y),1.1):kind<1.5?min(1.,.5*pow(max(0.,1.-r),2.4)+1.-smoothstep(.10,.20,r)):.34*pow(max(0.,1.-r),1.5);
  a*=power; gl_FragColor=vec4(vec3(1.,.96,.86)*a,a); }`})
    return ctx.beam ? ctx.beam(material) : Object.assign(material,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  }
  // From its lamp along +z, a metre long, wider and wider.
  const shaft = mesh(new T.CylinderGeometry(3.2,.16,1,28,1,true).translate(0,.5,0).rotateX(PI/2),ray(0),'shaft')
  const disc = mesh(new T.PlaneGeometry(1,1),ray(1),'glare'), pool = mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),ray(2),'pool')
  const beacon = ctx.beacon ??= {value:new T.Vector4()}
  let before = null, played = null, last = 0

  function shine(x, y, z, tx, ty, tz, power, wet) {
    lamp.value.set(x,y,z,24)
    glow.value.setRGB(2.4,2.2,1.85).multiplyScalar(power)
    beacon.value.set(x,y,z,3.4*power)
    for (const o of [shaft,disc,pool]) { o.visible = power > .01; o.material.uniforms.power.value = power }
    pool.visible &&= wet
    shaft.position.set(x,y,z)
    shaft.lookAt(a.set(tx,ty,tz))
    shaft.scale.set(1,1,Math.hypot(tx-x,ty-y,tz-z)*1.25)
    disc.position.set(x,y,z)
    disc.quaternion.copy(camera.quaternion)
    disc.scale.setScalar(Math.max(2.6,.16*camera.position.distanceTo(disc.position)))
    pool.position.set(tx,WATER+.10,tz)
    pool.scale.set(15,1,7)
  }
  // It finds them, and does not let go.
  const found = (t, on) => t < on ? 0 : t < on+.09 ? .55 : t < on+.16 ? .25 : 1
  function eye(x, y, z, tx, ty, tz, fov) {
    camera.position.set(x,y,z)
    camera.up.set(0,1,0)
    camera.lookAt(a.set(tx,ty,tz))
    camera.fov = fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  // A boat on small water, slower and slower.
  function lay(boat, x, z, yaw, t, s) {
    e.set(.016*Math.sin(1.12*t-s),yaw,.030*Math.sin(.83*t+s))
    m.compose(p.set(x,WATER+.062*Math.sin(1.34*t+s),z),q.setFromEuler(e),one)
    if (boat) { boat.matrix.copy(m); boat.matrixWorldNeedsUpdate = true; boat.visible = true }
  }
  // Someone, at a point of the city; `more`: how he holds himself.
  function put(who, t, x, y, z, yaw, more = {}, role = null, share = 0) {
    if (!who.ready) return
    const {actor} = who
    Object.assign(actor,{x,y,z,yaw,distance:camera.position.distanceToSquared(p.set(x,y,z)),coverage:1,posture:0,glance:0,notice:0,lookSide:0,lookHeight:0,role:'wait',seatHeight:undefined},more)
    if (role) { actor.stride = 2.4; actor.phase = t*2.1%1 }
    who.draw(t,role,share)
  }
  // Once, as the time goes past it; not where it was jumped over.
  const once = (at, t, f) => { if (last < at && t >= at && t-at < .5) f() }

  const scenes = {
    thuyen(t, long, dt, said, sound) {
      const {on,jump,speaks} = marks(said), power = found(t,on), x = RIVER.x-gone(RIVER,t,on), {z} = RIVER, yaw = -PI/2
      const off = lerp(RIVER.far,RIVER.near,step(t,on,long)), ex = x-off, ez = z-3
      once(.02,t,() => { sound('engine',on+.6,.05); sound('water',long) })
      once(on,t,() => env.say('snap',.5))
      once(on+.8,t,() => sound('engine',long-on,.035))
      const k = t/long, after = step(t,jump+.4,long)
      eye(x+lerp(6.4,4.6,k),WATER+lerp(2.35,1.85,k),z-lerp(8.6,6.8,k),x-lerp(.4,1.2,after),WATER+lerp(1.05,1.2,after),z+.3,lerp(38,33,k))
      lay(theirs,ex,ez,PI/2,t,3.1)
      lay(ours,x,z,yaw,t,1.4)
      // He at the helm, she beside him, on the side of whoever looks.
      const [helm,by] = SEATS.boat, seat = (at, dx = 0, dy = 0) => p.set(at.at[0]+dx,at.at[1]+.08+dy,at.at[2]-.2).applyMatrix4(m)
      seat(helm)
      const asks = step(t,said[0].at-.3,said[0].at+.4)*(1-step(t,said[0].end+.2,on)), tells = step(t,speaks-.3,speaks+.2)*(1-step(t,jump+2.4,jump+4))
      put(lam,t,p.x,p.y,p.z,yaw,{role:'sit',seatHeight:helm.hip[1]-.08,notice:Math.max(asks,tells,after),lookSide:-1.05*Math.max(asks,tells),lookHeight:after > tells ? .05 : -.05-.35*step(t,jump+.3,jump+.9)*tells})
      if (lam.shade) lam.shade.visible = false
      // Up, over the side, and she is gone.
      const up = step(t,jump-.75,jump-.1), f = clamp((t-jump)/AIR,0,1.4), h = f <= 0 ? 0 : 3.1*f*(1-f)*.55-2.05*f*f
      if (f < 1.4) {
        seat(by,-(.35*up+2.0*f),h)
        put(vy,t,p.x,p.y,p.z,yaw-1.35*up,up > .5 ? {} : {role:'sit',seatHeight:by.hip[1]-.08,notice:step(t,on+.1,on+.4),lookSide:0,lookHeight:.05},f > 0 ? 'jog' : null,f > 0 ? 1 : 0)
        if (vy.shade) vy.shade.visible = false
      } else vy.hide()
      seat(by,-2.2)
      const sx = p.x, sz = p.z
      once(jump+AIR*.8,t,() => { boats?.splash?.(sx,sz,1.2); sound('water',4) })
      shine(ex+3.2,WATER+1.75,ez,x+1.5,WATER+.9,z,power,true)
    },
    xe(t, long, dt, said, sound) {
      const {on,jump} = marks(said), power = found(t,on), {x} = ROAD, z = ROAD.z-gone(ROAD,t,on), end = ROAD.z-gone(ROAD,1e3,on), far = end-ROAD.far, k = t/long
      const floor = (px, pz) => motor.feet.below(px,STREET+1.6,pz,60)?.y ?? STREET
      once(.02,t,() => sound('engine',on+1,.08))
      once(on,t,() => env.say('snap',.5))
      eye(x-lerp(6.6,5.4,k),STREET+lerp(1.7,1.5,k),z+lerp(7.4,6.2,k),x+lerp(.2,.9,step(t,on,jump)),STREET+1.25,z-lerp(2,4.6,step(t,on,on+2)),lerp(40,36,k))
      loan.car('van',x,z,PI,{lights:t < on+1.6,travel:-z,dip:.035*step(t,on,on+.5)*(1-step(t,on+.7,on+1.2))})
      loan.car('truck',x-.6,far-3.4,0,{lights:t >= on,paint:0x2c302c})
      // Out on the far side of it: he forward, into the light; she off to the
      // side, where there is none.
      const w = step(t,on+.7,on+2.9), stands = on+.7
      if (t >= stands) {
        const lx = x+lerp(1.5,-.7,w*w), lz = z+lerp(-.6,-4.7,w), still = step(t,on+2.5,on+3)
        put(lam,t,lx,floor(lx,lz),lz,PI+.25*(1-w),{notice:still,lookSide:0,lookHeight:.1},still < 1 ? 'walk' : null,1-still)
      } else lam.hide()
      const r = Math.max(0,t-jump+.6)
      if (t >= stands && r < 3) { const vx = x+1.6+5.4*r, vz = z+.4+1.3*r; put(vy,t,vx,floor(vx,vz),vz,r ? PI/2-.24 : PI,{},r ? 'jog' : null,clamp(r*5,0,1)) } else vy.hide()
      shine(x-.6,STREET+2.5,far,x-.4,STREET+1.2,z-2,power,false)
    }
  }
  function clear() {
    for (const o of made) o.visible = false
    lam.hide(); vy.hide()
    loan.giveBack()
    if (before) { beacon.value.copy(before); before = null }
    lamp.value.set(0,-900,0,1); glow.value.setRGB(0,0,0)
    played = null
  }
  return {clear,get ready() { return lam.ready && vy.ready },
    draw(id, t, long, dt, said, sound) {
      if (played !== id) { clear(); played = id; before = beacon.value.clone(); last = t > .5 ? t : -1 }
      u.night.value = u.dusk.value = .92
      scenes[id](t,long,dt,said,sound)
      last = t
    },
    strike() {
      clear()
      scene.remove(group)
      // The boats' shape and sheet are the game's.
      hull?.dispose()
      for (const o of [shaft,disc,pool]) { o.geometry.dispose(); o.material.dispose() }
    }}
}
