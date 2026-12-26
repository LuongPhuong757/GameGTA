// Explosions on the city: balls of fire that turn to smoke, broken bits
// thrown off the surface, and the burn left on it. Drawn as solid, flat-toned
// shapes, so that the print's own ink outlines them (render/finish.frag).
// Everything is a few instanced meshes of a fixed size, oldest given up first.
import * as T from 'three'

const PUFFS = 420, BITS = 220, BURNS = 28, RINGS = 12
const BURN_LIFE = 9

const puffShader = {
  vertexShader:/* glsl */`
attribute vec3 state;
varying vec3 n_;
varying vec3 at_;
varying vec3 local;
varying vec3 state_;
void main(){
  state_=state;
  local=position;
  // Lumps, so that no ball reads as a ball.
  float lump=1.+.16*sin(position.x*5.+state.z*9.)*sin(position.y*6.+state.z*5.)+.1*sin(position.z*9.+state.z*13.);
  vec4 w=modelMatrix*instanceMatrix*vec4(position*lump,1.);
  at_=w.xyz;
  n_=normalize(mat3(instanceMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*w;
}`,
  // state: age 0 to 1, how much of it is fire, a seed.
  fragmentShader:/* glsl */`
uniform float night;
uniform vec3 body;
varying vec3 n_;
varying vec3 at_;
varying vec3 local;
varying vec3 state_;
void main(){
  float age=state_.x;
  vec3 q=local*3.1+state_.z*17.;
  float grain=.5+.25*(sin(q.x+sin(q.y*1.7))+sin(q.z*1.3+sin(q.x*2.1)));
  if(grain<smoothstep(.55,1.,age)*1.05)discard;
  // Never a wall of smoke before the eye, nor over the player: what would
  // cover either is cut to a scatter of dots.
  vec3 ray=at_-cameraPosition;
  float far=length(ray);
  vec3 to=body-cameraPosition;
  float along=dot(to,ray)/far;
  float cut=1.-smoothstep(4.5,10.,far);
  if(along>far)cut=max(cut,1.-smoothstep(.7,1.5,length(to-ray/far*along)));
  if(length(fract(gl_FragCoord.xy/6.)-.5)<cut*.75)discard;
  float up=dot(normalize(n_),normalize(vec3(-.45,.75,.35)));
  float core=max(0.,dot(normalize(n_),normalize(cameraPosition-at_)));
  float heat=state_.y*(1.-smoothstep(.05,.62,age))+core*.25*state_.y*(1.-age)-(1.-grain)*.22;
  #ifdef CLEAR
  vec3 ash=mix(vec3(.40,.38,.36),vec3(.13,.12,.12),night);
  #else
  vec3 ash=mix(vec3(.36,.29,.44),vec3(.17,.14,.3),night);
  #endif
  vec3 smoke=ash*(.62+.32*step(-.1,up)+.34*step(.45,up));
  vec3 c=smoke;
  c=mix(c,vec3(1.05,.2,.12),step(.16,heat));
  c=mix(c,vec3(1.55,.56,.12),step(.4,heat));
  c=mix(c,vec3(1.7,1.15,.36),step(.72,heat));
  c=mix(c,vec3(1.8,1.7,1.4),step(.98,heat));
  gl_FragColor=vec4(c,1.);
}`
}
const bitShader = {
  vertexShader:/* glsl */`
attribute vec3 state;
varying vec3 n_;
varying vec3 state_;
void main(){
  state_=state;
  n_=normalize(mat3(instanceMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
}`,
  fragmentShader:/* glsl */`
uniform float night;
varying vec3 n_;
varying vec3 state_;
void main(){
  float up=dot(normalize(n_),normalize(vec3(-.45,.75,.35)));
  #ifdef CLEAR
  const vec3 chip=vec3(.50,.49,.47);
  #else
  const vec3 chip=vec3(.5,.48,.58);
  #endif
  vec3 c=mix(vec3(.62,.36,.34),chip,step(.5,state_.z))*mix(1.,.6,night)*(.55+.3*step(-.1,up)+.4*step(.45,up));
  c=mix(c,vec3(1.6,.6,.15),state_.y*(1.-smoothstep(0.,.35,state_.x)));
  gl_FragColor=vec4(c,1.);
}`
}
const burnShader = {
  vertexShader:/* glsl */`
attribute vec3 state;
varying vec2 at_;
varying vec3 state_;
void main(){
  state_=state;
  at_=position.xy;
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
}`,
  fragmentShader:/* glsl */`
varying vec2 at_;
varying vec3 state_;
void main(){
  float r=length(at_),a=atan(at_.y,at_.x),s=state_.z*20.;
  float edge=.62+.13*sin(a*5.+s)+.1*sin(a*11.+s*2.)+.08*sin(a*19.-s);
  float cover=1.-smoothstep(edge-.12,edge,r);
  if(cover<.01)discard;
  // Embers near the middle, which die down first.
  float ember=(1.-smoothstep(.0,.4,state_.x))*(1.-smoothstep(.1,.5,r+.12*sin(a*7.+s)));
  vec3 c=mix(vec3(.05,.035,.09),vec3(1.5,.42,.1),ember);
  gl_FragColor=vec4(c,cover*(1.-smoothstep(.6,1.,state_.x))*.86);
}`
}

// A shock ring, flat to the eye: thin, bright and gone at once.
const ringShader = {
  vertexShader:burnShader.vertexShader,
  fragmentShader:/* glsl */`
varying vec2 at_;
varying vec3 state_;
void main(){
  float r=length(at_),age=state_.x;
  float wide=.05*(1.-age)+.008;
  float line=smoothstep(.98-wide*1.6,.98-wide,r)*(1.-smoothstep(.96,.99,r));
  // The flash inside it, a frame or two long.
  float flash=(1.-smoothstep(0.,.18,age))*(1.-smoothstep(.05,.5,r));
  float a=max(line*(1.-age),flash);
  if(a<.01)discard;
  gl_FragColor=vec4(mix(vec3(1.6,.8,.3),vec3(1.8,1.7,1.45),max(flash,1.-age)),min(1.,a));
}`
}

export function blasts(ctx) {
  const night = ctx.u.night ?? {value:0}, body = {value:new T.Vector3(0,-1e4,0)}
  const layers = []
  function layer(geometry, shader, most, name, options = {}) {
    const mesh = new T.InstancedMesh(geometry,new T.ShaderMaterial({...shader,uniforms:{night,body},...options}),most)
    const state = new T.InstancedBufferAttribute(new Float32Array(most*3),3).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('state',state)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.name = name
    ctx.scene.add(mesh)
    const made = {mesh,state,most,list:[]}
    layers.push(made)
    return made
  }
  const puffs = layer(new T.IcosahedronGeometry(1,4),puffShader,PUFFS,'Action fire')
  const bits = layer(new T.DodecahedronGeometry(.8,0).scale(1.2,.55,.8),bitShader,BITS,'Action bits')
  const burns = layer(new T.PlaneGeometry(2,2),burnShader,BURNS,'Action burns',
    {transparent:true,depthWrite:false,side:T.DoubleSide})
  burns.mesh.renderOrder = 3
  const rings = layer(new T.PlaneGeometry(2,2),ringShader,RINGS,'Action rings',
    {transparent:true,depthWrite:false,side:T.DoubleSide})
  rings.mesh.renderOrder = 10
  // Blows still to come, and burning wreckage on its way down.
  const later = [], falling = []

  const any = (a,b) => a+(b-a)*Math.random()
  const way = new T.Vector3(), flat = new T.Vector3(0,0,1), m = new T.Matrix4(), size = new T.Vector3()
  const add = (made,thing) => { made.list.push(thing); if (made.list.length > made.most) made.list.shift() }

  // `normal`: off the surface struck, or null in the open air. `r`: how big.
  function boom(at, normal, r = 3) {
    const out = normal ?? new T.Vector3(0,1,0)
    for (let i = 0; i < 15; i++) {
      way.randomDirection()
      // Thrown off the surface, never into it.
      if (normal && way.dot(normal) < 0) way.reflect(normal)
      const fire = i < 10 ? 1 : .35, pace = any(1.5,6)*r/2
      add(puffs,{p:new T.Vector3().copy(at).addScaledVector(out,r*.25).addScaledVector(way,r*any(.05,.4)),
        v:way.clone().multiplyScalar(pace).addScaledVector(out,r*.9),t:-any(0,.07),life:fire === 1 ? any(.55,1) : any(1.1,1.9),
        r:r*any(.28,.58),fire,seed:Math.random(),turn:new T.Quaternion().random()})
    }
    for (let i = 0; i < 12; i++) {
      way.randomDirection()
      if (normal && way.dot(normal) < 0) way.reflect(normal)
      add(bits,{p:new T.Vector3().copy(at).addScaledVector(out,.4),v:way.clone().multiplyScalar(any(6,17)).addScaledVector(out,any(4,11)),
        t:0,life:any(1,2),r:any(.07,.24),fire:Math.random() < .5 ? 1 : 0,seed:Math.random(),
        turn:new T.Quaternion().random(),axis:new T.Vector3().randomDirection(),spin:any(4,15)})
    }
    if (normal) add(burns,{p:new T.Vector3().copy(at).addScaledVector(normal,.07),t:0,life:BURN_LIFE,r:r*any(.85,1.1),fire:1,
      seed:Math.random(),turn:new T.Quaternion().setFromUnitVectors(flat,normal)})
  }

  // A drone's end: a flash and a ring, a great ball of fire, two or three
  // more as its cells go, and its arms falling away with smoke behind them.
  function wreck(spot, size, v) {
    // Met at arm's length, it is carried on past the player, to be seen
    // whole and not from inside.
    const at = new T.Vector3().copy(spot), near = at.distanceTo(body.value)
    if (near < 7) at.addScaledVector(way.copy(spot).sub(ctx.camera.position).normalize(),7-near)
    boom(at,null,size*1.55)
    add(rings,{p:new T.Vector3().copy(at),t:0,life:.42,r:size*4.6,fire:1,seed:0,turn:new T.Quaternion()})
    for (let i = 0; i < (size > 2 ? 4 : 2); i++) later.push({t:.09+i*.11+any(0,.05),r:size*any(.7,1.1),
      p:new T.Vector3().copy(at).addScaledVector(way.randomDirection(),size*any(1,2.2)),v:v.clone().multiplyScalar(.25)})
    for (let i = 0; i < 5; i++) falling.push({p:new T.Vector3().copy(at),t:0,next:0,life:any(1,1.8),r:size*any(.2,.34),
      v:way.randomDirection().clone().multiplyScalar(any(9,20)).addScaledVector(v,.35).add(new T.Vector3(0,any(3,11),0))})
    falling.splice(0,Math.max(0,falling.length-20))
  }
  function burning(dt) {
    for (let i = later.length-1; i >= 0; i--) {
      const l = later[i]
      l.p.addScaledVector(l.v,dt)
      if ((l.t -= dt) > 0) continue
      later.splice(i,1)
      boom(l.p,null,l.r)
    }
    for (let i = falling.length-1; i >= 0; i--) {
      const f = falling[i]
      f.t += dt
      if (f.t > f.life) { falling.splice(i,1); continue }
      f.v.y -= 21*dt
      f.p.addScaledVector(f.v,dt)
      if ((f.next -= dt) > 0) continue
      f.next = .045
      add(puffs,{p:f.p.clone(),v:f.v.clone().multiplyScalar(.12),t:0,life:any(.4,.75),r:f.r*(1.3-f.t/f.life*.6),fire:.95,
        seed:Math.random(),turn:new T.Quaternion().random()})
    }
  }

  const turned = new T.Quaternion()
  // `player`: their middle, kept in sight through the smoke.
  function draw(dt, player) {
    body.value.copy(player)
    burning(dt)
    for (const made of layers) {
      let n = 0
      made.list = made.list.filter(b => (b.t += dt) < b.life)
      for (const b of made.list) {
        const age = Math.max(0,b.t)/b.life
        let r = b.r
        if (made === puffs) {
          if (b.t < 0) continue
          b.v.multiplyScalar(Math.exp(-3.2*dt))
          b.v.y += 3.4*dt
          b.p.addScaledVector(b.v,dt)
          // Out in a moment, then slowly wider.
          r *= .35+.95*(1-Math.exp(-age*9))+.22*age
        } else if (made === bits) {
          b.v.y -= 24*dt
          b.p.addScaledVector(b.v,dt)
          b.turn.premultiply(turned.setFromAxisAngle(b.axis,b.spin*dt))
          r *= 1-age**4
        } else if (made === rings) {
          b.turn.copy(ctx.camera.quaternion)
          r *= 1-(1-age)**3*.85
        } else r *= Math.min(1,.4+b.t*9)
        made.mesh.setMatrixAt(n,m.compose(b.p,b.turn,size.setScalar(r)))
        made.state.setXYZ(n++,age,b.fire,b.seed)
      }
      made.mesh.count = n
      made.mesh.visible = n > 0
      if (n) made.mesh.instanceMatrix.needsUpdate = made.state.needsUpdate = true
    }
  }
  function hide() {
    later.length = falling.length = 0
    for (const made of layers) { made.list = []; made.mesh.visible = false }
  }
  return {boom,wreck,draw,hide}
}
