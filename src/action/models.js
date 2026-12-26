// What the action modes draw in the city: the drones and the craft, their
// shots, aims and wrecks, and the player's own line onto them. All is made
// when a mode is first played and hidden outside one.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createNib } from '../game/fiber/nib.js'
import { blasts } from './blasts.js'

const INK = [.24,.2,.4], STEEL = [.52,.56,.72], PALE = [.92,.9,.98], HOT = [1.5,.32,.2]
const POOL = {scout:10, heavy:4, craft:1}

// A part: its colour, how much of it glows, and the axle it turns on, if it
// does: [x, y, z, which way].
function part(geometry, color, glow = 0, axle = [0,0,0,0]) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  g.deleteAttribute('uv')
  g.computeVertexNormals()
  const n = g.attributes.position.count
  const fill = (size,values) => {
    const data = new Float32Array(n*size)
    for (let i = 0; i < n; i++) data.set(values,i*size)
    return new T.BufferAttribute(data,size)
  }
  g.setAttribute('tint',fill(4,[...color,glow]))
  g.setAttribute('axle',fill(4,axle))
  return g
}
const box = (w,h,d,x,y,z,turn = 0) => new T.BoxGeometry(w,h,d).rotateY(turn).translate(x,y,z)

// A drone of radius about 1: a squat hull with one eye ahead (+z), and four
// ringed rotors on arms.
function drone(heavy) {
  const parts = [
    part(new T.SphereGeometry(.52,12,8).scale(1,.62,1.12),heavy ? [.62,.16,.2] : STEEL),
    part(new T.CylinderGeometry(.3,.4,.16,10).translate(0,.3,0),INK),
    part(new T.TorusGeometry(.24,.07,6,14).translate(0,-.02,.53),INK),
    part(new T.SphereGeometry(.2,10,8).translate(0,-.02,.5),HOT,1),
    part(box(.1,.1,.62,-.2,-.36,.18),INK), part(box(.1,.1,.62,.2,-.36,.18),INK)
  ]
  for (const [x,z] of [[1,1],[-1,1],[1,-1],[-1,-1]]) {
    const cx = x*.86, cz = z*.74, angle = Math.atan2(cx,cz)
    parts.push(part(box(.11,.09,.8,cx*.55,.06,cz*.55,angle),INK),
      part(new T.TorusGeometry(.42,.055,6,18).rotateX(Math.PI/2).translate(cx,.14,cz),heavy ? [.9,.3,.25] : PALE),
      part(box(.78,.025,.09,cx,.15,cz),INK,0,[cx,.15,cz,x*z]),
      part(box(.09,.025,.78,cx,.15,cz),INK,0,[cx,.15,cz,x*z]))
  }
  if (heavy) parts.push(part(box(.2,.36,.9,.62,-.02,.1),INK),part(box(.2,.36,.9,-.62,-.02,.1),INK))
  return mergeGeometries(parts)
}

// The craft: a long hull, swept wings, two burning engines.
function craft() {
  const wing = side => {
    const shape = new T.Shape([[0,.5],[1.35,-.62],[1.35,-.95],[0,-.5]].map(([x,y]) => new T.Vector2(x*side,y)))
    return new T.ExtrudeGeometry(shape,{depth:.09,bevelEnabled:false}).rotateX(Math.PI/2).translate(0,.04,0)
  }
  const parts = [
    part(new T.ConeGeometry(.42,1.5,8).rotateX(Math.PI/2).scale(1,.6,1).translate(0,0,.75),PALE),
    part(new T.CylinderGeometry(.42,.34,1.1,8).rotateX(Math.PI/2).scale(1,.6,1).translate(0,0,-.5),[.95,.62,.16]),
    part(new T.SphereGeometry(.24,10,8).scale(1,.8,2).translate(0,.2,.45),[.2,.95,1.1],.7),
    part(wing(1),[.95,.62,.16]), part(wing(-1),[.95,.62,.16]),
    part(box(.06,.5,.42,.42,.3,-.82),INK), part(box(.06,.5,.42,-.42,.3,-.82),INK)
  ]
  for (const x of [-.36,.36]) parts.push(
    part(new T.CylinderGeometry(.2,.24,.62,10).rotateX(Math.PI/2).translate(x,-.04,-.85),INK),
    part(new T.CylinderGeometry(.17,.17,.05,10).rotateX(Math.PI/2).translate(x,-.04,-1.18),[1.7,.7,.2],1))
  return mergeGeometries(parts)
}

const vertexShader = /* glsl */`
attribute vec4 tint;
attribute vec4 axle;
uniform float spin;
varying vec4 paint_;
varying vec3 normalWorld;
varying vec3 world;
void main(){
  vec3 p=position;
  vec3 n=normal;
  if(axle.w!=0.){
    float s=sin(spin*axle.w),c=cos(spin*axle.w);
    vec2 d=p.xz-axle.xz;
    p.xz=axle.xz+vec2(d.x*c-d.y*s,d.x*s+d.y*c);
    n.xz=vec2(n.x*c-n.z*s,n.x*s+n.z*c);
  }
  paint_=tint;
  normalWorld=normalize(mat3(modelMatrix)*n);
  vec4 w=modelMatrix*vec4(p,1.);
  world=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
// Three flat tones and a lit rim, as the city is printed; an alpha of 1 is
// a solid surface to the finishing pass (render/finish.frag).
const fragmentShader = /* glsl */`
uniform float night,flash,heat;
varying vec4 paint_;
varying vec3 normalWorld;
varying vec3 world;
void main(){
  vec3 n=normalize(normalWorld);
  vec3 eye=normalize(cameraPosition-world);
  float sun=dot(n,normalize(vec3(-.45,.75,.35)));
  float tone=.42+.3*step(-.1,sun)+.36*step(.45,sun);
  vec3 lit=paint_.rgb*mix(vec3(1.5,1.38,1.28),vec3(1.,.98,1.35),night)*tone;
  lit+=vec3(1.,.6,.42)*pow(1.-max(0.,dot(n,eye)),2.4)*.8;
  vec3 glow=paint_.rgb*(1.+1.4*heat);
  vec3 c=mix(lit,glow,paint_.a);
  c=mix(c,vec3(1.6,1.5,1.3),flash);
  gl_FragColor=vec4(c,1.);
}`

export function models(ctx) {
  const shapes = {scout:drone(false),heavy:drone(true),craft:craft()}
  const night = ctx.u.night ?? {value:0}
  const pools = {}, meshes = []
  for (const [kind,n] of Object.entries(POOL)) pools[kind] = Array.from({length:n},() => {
    const uniforms = {night,spin:{value:0},flash:{value:0},heat:{value:0}}
    const mesh = new T.Mesh(shapes[kind],new T.ShaderMaterial({vertexShader,fragmentShader,uniforms}))
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.name = 'Action '+kind
    ctx.scene.add(mesh)
    meshes.push(mesh)
    return mesh
  })
  const nib = createNib(ctx,1600)
  const fire = blasts(ctx)
  const scraps = [], trail = [], point = new T.Vector3(), other = new T.Vector3(), look = new T.Vector3()
  const web = {on:0,to:new T.Vector3(),foe:null}

  // A wreck (blasts.js), with bright scraps thrown far out of it.
  function blast(at, size, v) {
    fire.wreck(at,size,v)
    for (let i = 0; i < 34; i++) {
      const way = new T.Vector3().randomDirection().multiplyScalar(16+Math.random()*38).addScaledVector(v,.3)
      scraps.push({p:new T.Vector3().copy(at),v:way,t:0,life:.45+Math.random()*.7,hot:Math.random() < .8,r:.05+Math.random()*.12})
    }
    scraps.splice(0,Math.max(0,scraps.length-200))
  }
  function spark(at) {
    for (let i = 0; i < 7; i++) scraps.push({p:new T.Vector3().copy(at),v:new T.Vector3().randomDirection().multiplyScalar(5+Math.random()*12),
      t:0,life:.2+Math.random()*.25,hot:true,r:.04})
  }
  function thread(foe) { web.foe = foe; web.on = 1; web.to.copy(foe.p) }

  function line(from, to, radius, color, alpha, minimum = 1, edge = 0, steps = 2, sag = 0) {
    nib.begin()
    for (let i = 0; i <= steps; i++) {
      const k = i/steps
      point.lerpVectors(from,to,k)
      point.y -= sag*4*k*(1-k)
      nib.point(point,radius,color,alpha,minimum,edge)
    }
    nib.end()
  }

  // Everything as the fight has it now; `dt` 0 while the picture holds.
  function draw(fight, dt, hands, player) {
    const used = {scout:0,heavy:0,craft:0}
    for (const mesh of meshes) mesh.visible = false
    for (const foe of fight.foes) {
      const mesh = pools[foe.kind][used[foe.kind]++]
      if (!mesh) continue
      mesh.visible = true
      const {uniforms} = mesh.material
      uniforms.spin.value = foe.age*(foe.stun > 0 ? 5 : 31)
      uniforms.flash.value = Math.min(.8,foe.flash)
      uniforms.heat.value = foe.charge ? 1+Math.sin(foe.age*40)*.5 : 0
      mesh.position.copy(foe.p)
      mesh.position.y += Math.sin(foe.age*3+foe.id)*.18
      mesh.scale.setScalar(foe.size)
      if (foe.state === 'thrown' || foe.state === 'pulled') {
        mesh.rotation.set(foe.age*17,foe.age*11,foe.age*6)
      } else {
        // A drone watches the player; the craft looks where it goes. Both
        // lean into their way.
        const facing = foe.kind === 'craft' && fight.engaged ? foe.v : look.copy(player).sub(foe.p)
        const yaw = Math.atan2(facing.x,facing.z)
        const c = Math.cos(yaw), s = Math.sin(yaw)
        const ahead = foe.v.x*s+foe.v.z*c, side = foe.v.x*c-foe.v.z*s
        const target = Math.atan2(Math.sin(yaw-(foe.yaw ?? yaw)),Math.cos(yaw-(foe.yaw ?? yaw)))
        foe.yaw = (foe.yaw ?? yaw)+target*(1-Math.exp(-9*dt))
        const wobble = foe.stun > 0 ? Math.sin(foe.age*30)*.4 : 0
        mesh.rotation.set(foe.kind === 'craft' ? -foe.v.y*.02 : T.MathUtils.clamp(ahead*.012,-.5,.5),foe.yaw,
          T.MathUtils.clamp(-side*.014-target*(foe.kind === 'craft' ? 2.2 : .3),-.9,.9)+wobble,'YXZ')
      }
      // Its aim: a thin red line that thickens until it fires.
      if (foe.charge) line(foe.p,player,.012+foe.charge*.02,[1.4,.2,.15],Math.min(.75,foe.charge),.5)
      if (foe.kind === 'craft' && fight.engaged && dt) {
        trail.push(foe.p.clone())
        if (trail.length > 26) trail.shift()
      }
    }
    if (!used.craft) trail.length = 0
    if (trail.length > 2) {
      nib.begin()
      trail.forEach((p,i) => nib.point(p,.05+.4*i/trail.length,[1.5,.62,.2],.65*i/trail.length,1))
      nib.end()
    }
    for (const bolt of fight.bolts) {
      point.copy(bolt.v).normalize()
      other.copy(bolt.p).addScaledVector(point,-4.2)
      const head = bolt.p.clone()
      line(other,head,.42,[1.6,.25,.12],.6,3.4)
      line(other.lerp(head,.35),head,.2,[1.8,1.5,1.1],1,1.8)
    }
    for (let i = scraps.length-1; i >= 0; i--) {
      const s = scraps[i]
      s.t += dt
      if (s.t > s.life) { scraps.splice(i,1); continue }
      s.v.y -= 26*dt
      s.v.multiplyScalar(Math.exp(-1.6*dt))
      s.p.addScaledVector(s.v,dt)
      const k = 1-s.t/s.life
      other.copy(s.p).addScaledVector(s.v,-.05)
      line(other,s.p,s.r*(1+k),s.hot ? [1.6,.55+.6*k,.18*k] : INK,Math.min(1,k*2),1,0,1)
    }
    // The player's line: straight while it holds, let go in a moment.
    const foe = web.foe
    if (foe) {
      const held = fight.zip?.foe === foe || foe.state === 'pulled'
      web.on = held ? 1 : web.on-dt*5
      if (web.on <= 0) web.foe = null
      else {
        if (held) web.to.copy(foe.p)
        const reach = held && fight.zip ? Math.min(1,fight.zip.age/.09) : 1
        for (const hand of hands) line(hand,other.lerpVectors(hand,web.to,reach),.028,[1.05,1.08,1.15],web.on,1.4,1,10,(1-web.on)*3)
      }
    }
    nib.flush()
    fire.draw(dt,player)
  }
  function hide() {
    for (const mesh of meshes) mesh.visible = false
    scraps.length = trail.length = 0
    web.foe = null
    nib.flush()
    fire.hide()
  }
  return {draw,hide,blast,spark,thread,boom:fire.boom}
}
