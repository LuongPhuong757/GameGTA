// What a shot leaves in the world: the flash and the round's streak, dust
// and sparks off what it strikes, the hole it leaves there, and the brass
// and the empty magazine on the ground. A few instanced meshes of a fixed
// size, the oldest given up first.
import * as T from 'three'

const HOLES = 160, DUST = 120, SPARKS = 140, BRASS = 48
const any = (a,b) => a+(b-a)*Math.random()

// `reach`: how far before its place, in metres, a thing still shows. A shop
// front is drawn standing out from the solid that stops the round.
const flatShader = reach => ({
  vertexShader:/* glsl */`
attribute vec3 state;
varying vec2 at_;
varying vec3 state_;
void main(){
  at_=position.xy;
  state_=state;
  vec4 v=viewMatrix*instanceMatrix*vec4(position,1.);
  float d=length(v.xyz);
  vec4 near=projectionMatrix*vec4(v.xyz*(1.-min(.5,${reach.toFixed(2)}/d)),1.);
  gl_Position=projectionMatrix*v;
  gl_Position.z=near.z/near.w*gl_Position.w;
}`})
// state: age 0 to 1, a seed, how light the stuff is.
const holeFragment = /* glsl */`
uniform float night;
varying vec2 at_;
varying vec3 state_;
void main(){
  float r=length(at_),a=atan(at_.y,at_.x),s=state_.y*30.;
  float chip=.62+.16*sin(a*3.+s)+.10*sin(a*7.-s*2.)+.06*sin(a*13.+s);
  float crater=1.-smoothstep(chip-.10,chip,r);
  float pit=1.-smoothstep(.20,.30,r);
  float rim=smoothstep(.22,.34,r)*crater;
  vec3 raw=mix(vec3(.60,.58,.54),vec3(.10,.095,.09),night)*(.72+.38*at_.y);
  vec3 c=mix(raw,vec3(.035,.033,.035),pit);
  float soot=(1.-smoothstep(.45,1.,r))*.34;
  float cover=max(max(pit*.96,rim*.78),soot*(1.-crater));
  c=mix(vec3(.06,.055,.05),c,crater);
  gl_FragColor=vec4(c,cover*(1.-smoothstep(.86,1.,state_.x)));
}`
const dustFragment = /* glsl */`
uniform float night;
varying vec2 at_;
varying vec3 state_;
void main(){
  float r=length(at_),a=atan(at_.y,at_.x),s=state_.y*30.;
  float edge=.72+.12*sin(a*3.+s)+.10*sin(a*5.-s*1.7)+.05*sin(a*9.+s*3.);
  float body=1.-smoothstep(edge*.25,edge,r);
  vec3 c=mix(vec3(.56,.54,.50),vec3(.13,.12,.12),night)*(.86+.22*at_.y);
  gl_FragColor=vec4(c,body*body*.52*pow(1.-state_.x,1.6));
}`
const sparkFragment = /* glsl */`
varying vec2 at_;
varying vec3 state_;
void main(){
  float k=(1.-smoothstep(.2,1.,abs(at_.x)))*(1.-smoothstep(.1,1.,abs(at_.y)));
  float a=k*(1.-state_.x);
  gl_FragColor=vec4(vec3(1.9,1.1,.42)*a,a);
}`
const brassShader = {
  vertexShader:/* glsl */`
varying vec3 n_,w_;
void main(){
  n_=normalize(mat3(instanceMatrix)*normal);
  vec4 w=instanceMatrix*vec4(position,1.);
  w_=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`,
  fragmentShader:/* glsl */`
uniform float night;
uniform vec3 sun;
varying vec3 n_,w_;
void main(){
  vec3 n=normalize(n_),v=normalize(cameraPosition-w_);
  float hot=pow(max(0.,dot(n,normalize(v+sun))),24.);
  vec3 c=vec3(.62,.45,.20)*(.45+.4*n.y+.35*max(0.,dot(n,sun)))+vec3(1.2,1.,.6)*hot;
  gl_FragColor=vec4(c*mix(1.,.3,night),1.);
}`}
// The flash: a star across the muzzle and tongues along the barrel.
const flashShader = {
  vertexShader:/* glsl */`
varying vec2 uv_;
varying float part_;
attribute float part;
void main(){uv_=uv*2.-1.;part_=part;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:/* glsl */`
uniform float power,seed;
varying vec2 uv_;
varying float part_;
void main(){
  float f;
  if(part_<.5){
    float r=length(uv_),a=atan(uv_.y,uv_.x);
    float star=.34+.30*pow(abs(cos(a*2.5+seed*6.)),6.)+.14*sin(a*7.+seed*20.);
    f=pow(max(0.,1.-r/max(.05,star)),1.3);
  }else{
    float x=uv_.x*.5+.5,wide=.62*sin(3.14*pow(x,.55))*(1.-.45*x)+.02*sin(x*30.+seed*30.);
    f=pow(max(0.,1.-abs(uv_.y)/max(.02,wide)),1.2)*(1.-x);
  }
  f*=power;
  vec3 c=mix(vec3(1.7,.62,.16),vec3(2.1,1.8,1.2),smoothstep(.25,.8,f));
  float a=min(1.,f*1.4);
  gl_FragColor=vec4(c*a,a);
}`}
const streakShader = {
  vertexShader:/* glsl */`
uniform vec3 from,to;
uniform float width;
varying vec2 uv_;
void main(){
  uv_=uv;
  vec3 p=mix(from,to,uv.x),w=normalize(cross(to-from,cameraPosition-p));
  float d=length(cameraPosition-p);
  gl_Position=projectionMatrix*viewMatrix*vec4(p+w*(uv.y-.5)*max(width,d*.0016),1.);
}`,
  fragmentShader:/* glsl */`
uniform float power;
varying vec2 uv_;
void main(){
  float a=power*pow(max(0.,1.-abs(uv_.y*2.-1.)),1.6)*smoothstep(0.,.5,uv_.x);
  gl_FragColor=vec4(vec3(2.,1.35,.62)*a,a);
}`}

export function createMarks(ctx, magazine) {
  const night = ctx.u.night, sun = ctx.u.sun
  const layers = {}
  function layer(name, geometry, shader, most, dress = m => m) {
    const material = dress(new T.ShaderMaterial({...shader,uniforms:{night,sun},side:T.DoubleSide}))
    const mesh = new T.InstancedMesh(geometry,material,most)
    const state = new T.InstancedBufferAttribute(new Float32Array(most*3),3).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('state',state)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.count = 0
    mesh.name = 'Shot '+name
    ctx.scene.add(mesh)
    layers[name] = {mesh,state,most,list:[]}
  }
  const paint = m => ctx.mark ? ctx.mark(m) : Object.assign(m,{transparent:true,depthWrite:false})
  const glow = m => ctx.beam ? ctx.beam(m) : Object.assign(m,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const quad = () => new T.PlaneGeometry(2,2)
  layer('holes',quad(),{...flatShader(.45),fragmentShader:holeFragment},HOLES,m => Object.assign(paint(m),{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6}))
  layer('dust',quad(),{...flatShader(.3),fragmentShader:dustFragment},DUST,paint)
  layer('sparks',quad(),{...flatShader(.3),fragmentShader:sparkFragment},SPARKS,glow)
  layer('brass',new T.CylinderGeometry(.0052,.0056,.044,7).rotateX(Math.PI/2),brassShader,BRASS)
  layers.holes.mesh.renderOrder = 2
  layers.dust.mesh.renderOrder = 6
  layers.sparks.mesh.renderOrder = 7

  // The flash rides on the rifle.
  const star = new T.PlaneGeometry(.52,.52), tongues = [0,1,2].map(k =>
    new T.PlaneGeometry(.46,.24).translate(.23,0,0).rotateY(-Math.PI/2).rotateZ(k*Math.PI/3))
  const flare0 = join([star,...tongues])
  const flash = new T.Mesh(flare0,glow(new T.ShaderMaterial({...flashShader,side:T.DoubleSide,uniforms:{power:{value:0},seed:{value:0}}})))
  flash.name = 'Muzzle flash'
  flash.visible = false
  flash.frustumCulled = false
  flash.renderOrder = 8
  flash.position.set(0,.057,.465)
  const streaks = Array.from({length:10},() => {
    const mesh = new T.Mesh(new T.PlaneGeometry(1,1,1,1),glow(new T.ShaderMaterial({...streakShader,side:T.DoubleSide,
      uniforms:{from:{value:new T.Vector3()},to:{value:new T.Vector3()},width:{value:.012},power:{value:0}}})))
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.renderOrder = 7
    mesh.name = 'Tracer'
    ctx.scene.add(mesh)
    return {mesh,age:1,from:new T.Vector3(),way:new T.Vector3(),length:0}
  })
  // The magazine let go.
  const shell = magazine.clone()
  shell.name = 'Spent magazine'
  shell.matrixAutoUpdate = true
  shell.visible = false
  shell.userData.dynamic = true
  ctx.scene.add(shell)
  const drop = {on:false,v:new T.Vector3(),spin:new T.Vector3(),floor:0,age:0}

  const front = new T.Vector3(0,0,1), way = new T.Vector3()
  const add = (name,thing) => { const l = layers[name]; l.list.push(thing); if (l.list.length > l.most) l.list.shift() }
  // A round into something, `normal` off it, `floor` the height of the street.
  function hit(at, normal, {soft = false,small = false,metal = false} = {}) {
    if (!soft && !small && !metal) add('holes',{p:at.clone().addScaledVector(normal,.012),turn:new T.Quaternion().setFromUnitVectors(front,normal)
      .multiply(new T.Quaternion().setFromAxisAngle(front,any(0,6.28))),t:0,life:45,r:any(.045,.062),seed:Math.random()})
    for (let i = 0; i < (small ? 3 : 5); i++) add('dust',{p:at.clone().addScaledVector(normal,.05),v:way.randomDirection().multiplyScalar(any(.2,.8)).addScaledVector(normal,any(.6,2.6)).clone(),
      t:0,life:any(.35,.9),r:any(.05,.10),grow:any(.22,.46),seed:Math.random()})
    if (!small) for (let i = 0; i < 6; i++) add('sparks',{p:at.clone().addScaledVector(normal,.02),v:way.randomDirection().addScaledVector(normal,1).normalize().multiplyScalar(any(3,10)).clone(),
      t:0,life:any(.08,.26),r:.006,seed:0})
  }
  let burn = 0
  function shot(muzzle, end) {
    burn = 1
    flash.material.uniforms.seed.value = Math.random()
    flash.rotation.z = any(0,6.28)
    flash.scale.setScalar(any(.75,1.15))
    trace(muzzle,end)
  }
  // A round's streak, whoever fired it.
  function trace(muzzle, end) {
    const s = streaks.reduce((a,b) => a.age > b.age ? a : b)
    s.age = 0
    s.from.copy(muzzle)
    s.way.subVectors(end,muzzle)
    s.length = s.way.length()
    s.way.normalize()
  }
  // The flash at someone else's muzzle: show(the rifle's place), step(dt).
  function flare() {
    const mesh = new T.Mesh(flare0,glow(new T.ShaderMaterial({...flashShader,side:T.DoubleSide,uniforms:{power:{value:0},seed:{value:0}}})))
    const seat = new T.Matrix4()
    let left = 0
    mesh.name = 'Hired muzzle flash'
    mesh.visible = mesh.frustumCulled = mesh.matrixAutoUpdate = false
    mesh.renderOrder = 8
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
    return {
      show(gun) {
        left = 1
        mesh.material.uniforms.seed.value = Math.random()
        seat.makeRotationZ(any(0,6.28)).scale(size.setScalar(any(.95,1.4))).setPosition(0,.057,.465)
        mesh.matrix.multiplyMatrices(gun,seat)
        mesh.matrixWorldNeedsUpdate = true
      },
      step(dt) {
        mesh.visible = left > 0
        mesh.material.uniforms.power.value = left > .5 ? 1 : left*2
        left = Math.max(0,left-dt*20)
      },
      off() { left = 0; mesh.visible = false }}
  }
  function brass(at, v, floor) {
    add('brass',{p:at.clone(),v:v.clone(),turn:new T.Quaternion().random(),axis:new T.Vector3().randomDirection(),spin:any(14,30),t:0,life:9,r:1,floor,seed:0})
  }
  function letGo(matrix, v, floor) {
    matrix.decompose(shell.position,shell.quaternion,shell.scale)
    shell.visible = drop.on = true
    drop.v.copy(v)
    drop.spin.set(any(-3,3),any(-2,2),any(-3,3))
    drop.floor = floor
    drop.age = 0
  }

  const turned = new T.Quaternion(), m = new T.Matrix4(), size = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3()
  function fall(b, dt, rest, bounce) {
    b.v.y -= 9.8*dt
    b.p.addScaledVector(b.v,dt)
    if (b.p.y > b.floor+rest) return true
    b.p.y = b.floor+rest
    if (Math.abs(b.v.y) < .5) { b.v.set(0,0,0); return false }
    b.v.set(b.v.x*.5,-b.v.y*bounce,b.v.z*.5)
    b.spin *= .6
    return true
  }
  function draw(dt) {
    burn = Math.max(0,burn-dt*22)
    flash.visible = burn > 0
    flash.material.uniforms.power.value = burn > .5 ? 1 : burn*2
    for (const s of streaks) {
      s.age += dt
      // A round is gone in a moment: a dash that runs the way out.
      const head = Math.min(s.length,14+s.age*420), tail = Math.max(2.5,head-26)
      s.mesh.visible = s.age < .22 && tail < s.length && head > tail+.5
      if (!s.mesh.visible) continue
      const {from,to,power} = s.mesh.material.uniforms
      from.value.copy(s.from).addScaledVector(s.way,Math.min(tail,s.length))
      to.value.copy(s.from).addScaledVector(s.way,head)
      power.value = .62*(1-s.age/.22)
    }
    for (const [name,l] of Object.entries(layers)) {
      if (!l.list.length) { if (l.mesh.visible) { l.mesh.visible = false; l.mesh.count = 0 } continue }
      let n = 0
      l.list = l.list.filter(b => (b.t += dt) < b.life)
      for (const b of l.list) {
        const age = b.t/b.life
        if (name === 'dust') {
          b.v.multiplyScalar(Math.exp(-5*dt))
          b.p.addScaledVector(b.v,dt)
          const r = b.r+b.grow*(1-Math.exp(-3.2*age))
          m.compose(b.p,ctx.camera.quaternion,size.setScalar(r))
        } else if (name === 'sparks') {
          b.v.y -= 12*dt
          b.p.addScaledVector(b.v,dt)
          x.copy(b.v).normalize()
          y.crossVectors(x,z.subVectors(ctx.camera.position,b.p)).normalize()
          z.crossVectors(x,y)
          m.makeBasis(x,y,z).scale(size.set(Math.min(.16,b.v.length()*.016),b.r,1)).setPosition(b.p)
        } else if (name === 'brass') {
          if (b.v.lengthSq()) { fall(b,dt,.006,.34); b.turn.premultiply(turned.setFromAxisAngle(b.axis,b.spin*dt)) }
          m.compose(b.p,b.turn,size.setScalar(age > .9 ? (1-age)*10 : 1))
        } else m.compose(b.p,b.turn,size.setScalar(b.r))
        l.mesh.setMatrixAt(n,m)
        l.state.setXYZ(n++,age,b.seed,0)
      }
      l.mesh.count = n
      l.mesh.visible = n > 0
      l.mesh.instanceMatrix.needsUpdate = l.state.needsUpdate = true
    }
    if (drop.on) {
      drop.age += dt
      drop.v.y -= 9.8*dt
      shell.position.addScaledVector(drop.v,dt)
      if (shell.position.y < drop.floor+.02) {
        shell.position.y = drop.floor+.02
        drop.v.set(drop.v.x*.4,Math.abs(drop.v.y) > 1 ? -drop.v.y*.22 : 0,drop.v.z*.4)
        drop.spin.multiplyScalar(.4)
        // It comes to rest on its side.
        shell.rotation.set(Math.PI*.0,shell.rotation.y,Math.PI/2)
      } else if (drop.v.y) { shell.rotation.x += drop.spin.x*dt; shell.rotation.z += drop.spin.z*dt }
      if (drop.age > 14) shell.visible = drop.on = false
    }
  }
  function clear() {
    for (const l of Object.values(layers)) { l.list = []; l.mesh.visible = false }
    for (const s of streaks) { s.age = 1; s.mesh.visible = false }
    shell.visible = drop.on = flash.visible = false
    burn = 0
  }
  return {hit,shot,trace,flare,brass,letGo,draw,clear,flash,get burn() { return burn }}
}
function join(list) {
  const pos = [], uv = [], part = [], index = []
  for (const [k,g] of list.entries()) {
    const at = pos.length/3
    pos.push(...g.attributes.position.array)
    uv.push(...g.attributes.uv.array)
    for (let i = 0; i < g.attributes.position.count; i++) part.push(Math.min(1,k))
    for (const i of g.index.array) index.push(at+i)
    g.dispose()
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('part',new T.Float32BufferAttribute(part,1))
  g.setIndex(index)
  return g
}
