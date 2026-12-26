// What a boat does to the water behind it: a trail of foam that lies where
// it went, widening and fading, and the spray off its bow and stern. Two
// meshes of a fixed size, with nothing made as they run.
import * as T from 'three'
import {surfaceOffset} from '../../render/offset.js'
import {WATER} from './hull.js'

const LINES = 3, POINTS = 84, APART = 1.5, LAST = 7.5, DROPS = 260
const any = (a, b) => a+(b-a)*Math.random()
const noise = /* glsl */`
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}`

export function createSpray(ctx) {
  const {night} = ctx.u, now = {value:0}
  const mark = m => ctx.mark ? ctx.mark(m) : Object.assign(m,{transparent:true,depthWrite:false})

  // ---- the trails -------------------------------------------------------
  // For each of a few boats a ribbon: a point of its way, across it, when it
  // was there, how hard it went, and which edge.
  const n = LINES*POINTS*2, geometry = new T.BufferGeometry()
  const place = new T.BufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage), when = new T.BufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage)
  const index = []
  for (let l = 0; l < LINES; l++) for (let i = 0; i+1 < POINTS; i++) { const a = (l*POINTS+i)*2; index.push(a,a+1,a+2,a+1,a+3,a+2) }
  // Three asks for a position; the shader makes its own.
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3))
  geometry.setAttribute('place',place)
  geometry.setAttribute('way',when)
  geometry.setIndex(index)
  const foam = mark(new T.ShaderMaterial({name:'Wake',side:T.DoubleSide,uniforms:{night,now},
    vertexShader:/* glsl */`
attribute vec4 place,way;
uniform float now;
varying vec2 at_;
varying vec4 way_;
varying float age_;
void main(){
  age_=max(0.,now-way.x);
  way_=way;
  float wide=way.w*(1.+.35*min(age_,.6))+(.55+.055*way.y*8.)*age_*(1.-.05*age_);
  vec3 w=vec3(place.x+place.z*wide*way.z,${(WATER+.075).toFixed(3)},place.y+place.w*wide*way.z);
  at_=w.xz;
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`,
    fragmentShader:/* glsl */`
uniform float night;
varying vec2 at_;
varying vec4 way_;
varying float age_;
${noise}
void main(){
  float u=abs(way_.z),t=age_/${LAST.toFixed(1)};
  float n=.6*n2(at_*1.7)+.4*n2(at_*4.6+9.);
  float lace=smoothstep(.30+.42*t,.62+.36*t,n+.16*(1.-t));
  // Two crests that run out to the sides, and the churned water between.
  float arm=exp(-pow((u-.80-.12*(n-.5))/(.07+.13*n),2.))*(1.-smoothstep(.35,1.,t))*smoothstep(.02,.45,age_)*(1.-smoothstep(.86,1.,u));
  float wash=(1.-smoothstep(.16,.62+.1*n,u))*(1.-smoothstep(.0,.8,t));
  float a=(arm*(.10+.62*lace)+wash*(.30+.70*lace))*way_.y*pow(max(0.,1.-t),1.3);
  vec3 c=mix(vec3(.80,.86,.87),vec3(.17,.20,.24),night)*(.90+.16*n);
  gl_FragColor=vec4(c,clamp(a,0.,.86));
}`}))
  Object.assign(foam,surfaceOffset(ctx,2,6))
  const ribbon = new T.Mesh(geometry,foam)
  Object.assign(ribbon,{name:'Boats · wake',frustumCulled:false,visible:false,renderOrder:1})
  ribbon.userData.dynamic = true
  ctx.scene.add(ribbon)
  const trails = Array.from({length:LINES},() => ({boat:null,x:0,z:0,last:-99,seen:-99}))
  const dead = l => { for (let k = l*POINTS*2; k < (l+1)*POINTS*2; k++) when.array[4*k] = -1e3, when.array[4*k+1] = 0 }
  for (let l = 0; l < LINES; l++) dead(l)
  function put(l, i, x, z, sx, sz, power, half) {
    for (let e = 0; e < 2; e++) {
      const k = ((l*POINTS+i)*2+e)*4, p = place.array, w = when.array
      p[k] = x; p[k+1] = z; p[k+2] = sx; p[k+3] = sz
      w[k] = now.value; w[k+1] = power; w[k+2] = e ? 1 : -1; w[k+3] = half
    }
  }
  // A boat's stern is at (x, z) now; (sx, sz) is across it.
  function trail(boat, x, z, sx, sz, power, half) {
    let l = 0
    while (l < LINES && trails[l].boat !== boat) l++
    if (l === LINES) {
      if (power < .04) return
      l = 0
      for (let k = 1; k < LINES; k++) if (trails[k].seen < trails[l].seen) l = k
      Object.assign(trails[l],{boat,x,z,last:-99})
      dead(l)
    }
    const t = trails[l], start = l*POINTS*8, size = POINTS*8
    const far = Math.hypot(x-t.x,z-t.z)
    if (far > 12) dead(l)
    if (far > APART || t.last < 0) {
      // Along by one: the newest is always the first.
      place.array.copyWithin(start+8,start,start+size-8)
      when.array.copyWithin(start+8,start,start+size-8)
      if (t.last < 0 || far > 12) for (let i = 0; i < POINTS; i++) { put(l,i,x,z,sx,sz,0,half); if (i) for (let e = 0; e < 2; e++) when.array[((l*POINTS+i)*2+e)*4] = -1e3 }
      t.x = x; t.z = z; t.last = now.value
    }
    put(l,0,x,z,sx,sz,power,half)
    if (power > .02) t.seen = now.value
  }

  // ---- the spray ---------------------------------------------------------
  const sheet = new T.InstancedBufferGeometry(), quad = new T.PlaneGeometry(2,2)
  sheet.setAttribute('position',quad.getAttribute('position'))
  sheet.setIndex(quad.index)
  const spot = new T.InstancedBufferAttribute(new Float32Array(DROPS*4),4).setUsage(T.DynamicDrawUsage), kind = new T.InstancedBufferAttribute(new Float32Array(DROPS*4),4).setUsage(T.DynamicDrawUsage)
  sheet.setAttribute('spot',spot)
  sheet.setAttribute('kind',kind)
  sheet.instanceCount = 0
  const mist = mark(new T.ShaderMaterial({name:'Spray',side:T.DoubleSide,uniforms:{night},
    vertexShader:/* glsl */`
attribute vec4 spot,kind;
varying vec2 at_;
varying vec4 kind_;
varying float up_;
void main(){
  at_=position.xy;
  kind_=kind;
  vec4 v=viewMatrix*vec4(spot.xyz,1.);
  // Drawn out along the way it flies, on the picture.
  v.xy+=position.xy*spot.w;
  up_=spot.y+position.y*spot.w+${(-WATER).toFixed(1)};
  gl_Position=projectionMatrix*v;
}`,
    fragmentShader:/* glsl */`
uniform float night;
varying vec2 at_;
varying vec4 kind_;
varying float up_;
${noise}
void main(){
  float r=length(at_),age=kind_.x;
  vec2 q=at_*2.1+kind_.y*37.;
  float n=.6*n2(q*1.6)+.4*n2(q*4.3+5.);
  float body=1.-smoothstep(.12,1.,r+(n-.5)*1.25);
  // Broken into drops as it thins.
  body*=smoothstep(.18+.5*age,.52+.42*age,n+.22);
  vec3 c=mix(vec3(.86,.91,.93),vec3(.20,.23,.27),night)*(.86+.2*at_.y);
  gl_FragColor=vec4(c,body*kind_.z*pow(max(0.,1.-age),.8)*smoothstep(-.02,.22,up_));
}`}))
  const cloud = new T.Mesh(sheet,mist)
  Object.assign(cloud,{name:'Boats · spray',frustumCulled:false,visible:false,renderOrder:6})
  cloud.userData.dynamic = true
  ctx.scene.add(cloud)
  // Place, speed, age, life, size, growth, strength of each drop.
  const D = 12, drops = new Float32Array(DROPS*D)
  let next = 0
  function drop(x, y, z, vx, vy, vz, life, size, grow, power) {
    const o = next*D, d = drops
    d[o] = x; d[o+1] = y; d[o+2] = z; d[o+3] = vx; d[o+4] = vy; d[o+5] = vz
    d[o+6] = 0; d[o+7] = life; d[o+8] = size; d[o+9] = grow; d[o+10] = power; d[o+11] = Math.random()
    next = (next+1)%DROPS
  }

  let owed = 0
  // What a boat at (b.x, b.z) throws up this tick. `len`, `half`: its size.
  function throwUp(b, dt, len, half, ski) {
    const v = Math.abs(b.f), dx = Math.sin(b.yaw), dz = Math.cos(b.yaw), sx = dz, sz = -dx
    if (v > 1.5) {
      const turn = Math.min(1,Math.abs(b.spin)*v/14), much = Math.min(1,(v-1.5)/14)
      owed += dt*(26+64*much+50*turn)
      for (; owed > 1; owed--) {
        const side = Math.random() < .5+.38*Math.sign(b.roll)*turn ? 1 : -1, r = Math.random()
        if (r < .62) {
          // Off the chine, from where the hull meets the water: further aft
          // the faster it goes.
          const o = len*(.30-.34*b.plane)+any(-.6,.6)*len*.14, out = half*.92, k = .5+much
          drop(b.x+dx*o+sx*side*out,WATER+any(.02,.12),b.z+dz*o+sz*side*out,b.vx*.55+sx*side*any(1.6,3.6)*k,any(.7,2.1)*k,b.vz*.55+sz*side*any(1.6,3.6)*k,any(.35,.75),any(.10,.20)*(ski ? .8 : 1),any(.5,1.1)*k,.30+.34*much)
        } else {
          // Off the stern: the ski's jet throws a plume.
          const o = -len*.5, u = any(-.7,.7)*half, k = ski ? 1.5 : 1
          drop(b.x+dx*o+sx*u,WATER+any(.02,.15),b.z+dz*o+sz*u,b.vx*.35+any(-.8,.8),any(.8,2.2)*k*(.4+much)*(.5+.5*b.gas),b.vz*.35+any(-.8,.8),any(.4,.9),any(.14,.26),any(.6,1.3),.26+.3*much)
        }
      }
    }
    const power = Math.min(1,Math.max(0,(v-.8)/9))*(b.aground > .5 ? .3 : 1)
    trail(b,b.x-dx*len*.46,b.z-dz*len*.46,sx,sz,power,half*.95)
  }
  // Something falls in: a ring of it.
  function splash(x, z, size = 1, y = WATER) {
    for (let i = 0; i < 16; i++) { const a = i*.3927+any(-.2,.2), v = any(1,2.6)*size; drop(x+Math.cos(a)*.3*size,y+.05,z+Math.sin(a)*.3*size,Math.cos(a)*v,any(1.6,4)*size,Math.sin(a)*v,any(.4,.8),.16*size,.8*size,.6) }
  }
  function draw(dt) {
    now.value += dt
    let on = false
    for (const t of trails) if (now.value-t.seen < LAST) on = true
    ribbon.visible = on
    if (on) place.needsUpdate = when.needsUpdate = true
    let k = 0
    const eye = ctx.camera.position
    for (let i = 0; i < DROPS; i++) {
      const o = i*D, life = drops[o+7]
      if (!life) continue
      const age = drops[o+6] += dt
      if (age >= life) { drops[o+7] = 0; continue }
      const drag = Math.exp(-1.6*dt)
      drops[o+3] *= drag; drops[o+5] *= drag; drops[o+4] -= 7.5*dt
      for (let a = 0; a < 3; a++) drops[o+a] += drops[o+3+a]*dt
      if (drops[o+1] < WATER-.1) { drops[o+7] = 0; continue }
      const q = age/life, r = drops[o+8]+drops[o+9]*q, d = Math.hypot(drops[o]-eye.x,drops[o+1]-eye.y,drops[o+2]-eye.z)
      spot.array[4*k] = drops[o]; spot.array[4*k+1] = drops[o+1]; spot.array[4*k+2] = drops[o+2]; spot.array[4*k+3] = r
      // Nothing right before the eye.
      kind.array[4*k] = q; kind.array[4*k+1] = drops[o+11]; kind.array[4*k+2] = drops[o+10]*T.MathUtils.smoothstep(d,.8,2.6)
      k++
    }
    sheet.instanceCount = k
    cloud.visible = k > 0
    if (k) spot.needsUpdate = kind.needsUpdate = true
  }
  // Both drawn at no size (index.js warm): the trails are dead, and one drop has none.
  function warm() { ribbon.visible = cloud.visible = true; sheet.instanceCount = 1 }
  function clear() {
    drops.fill(0)
    for (let l = 0; l < LINES; l++) { dead(l); Object.assign(trails[l],{boat:null,last:-99,seen:-99}) }
    ribbon.visible = cloud.visible = false
  }
  return {throwUp,splash,draw,clear,warm}
}
