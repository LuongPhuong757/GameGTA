// Fire in the street: a car or a drum going up, what burns on after it, the
// smoke over it, the bits thrown and the black left on the ground. Soft
// sheets that face the eye, a few instanced meshes of a fixed size, the
// oldest given up first.
import * as T from 'three'

const any = (a,b) => a+(b-a)*Math.random()
// The turbulence in it all, worked out once into a picture that repeats every
// 32: some sheets lie a dozen deep over the whole view, and each of their
// pixels asked for it anew, two deep, with every frame.
const TILE = 32, SIDE = 512
let picture = null
export function clouds() {
  if (picture) return picture
  const bytes = new Uint8Array(SIDE*SIDE), layers = [[1,.55],[2,.28],[4,.17]].map(([f,part],k) => {
    const n = TILE*f, grid = new Float32Array(n*n)
    let seed = 7919*(k+1)
    for (let i = 0; i < grid.length; i++) { seed = seed*1664525+1013904223>>>0; grid[i] = (seed>>>8)/16777216 }
    return {n,part,grid,f}
  })
  for (let y = 0, i = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++, i++) {
    let v = 0
    for (const {n,part,grid,f} of layers) {
      const px = x*TILE*f/SIDE, py = y*TILE*f/SIDE, ix = px|0, iy = py|0, kx = (ix+1)%n, ky = (iy+1)%n
      let fx = px-ix, fy = py-iy
      fx *= fx*(3-2*fx); fy *= fy*(3-2*fy)
      const a = grid[iy*n+ix], b = grid[iy*n+kx], c = grid[ky*n+ix], d = grid[ky*n+kx]
      v += part*(a+(b-a)*fx+(c+(d-c)*fx-a-(b-a)*fx)*fy)
    }
    bytes[i] = Math.round(v*255)
  }
  picture = new T.DataTexture(bytes,SIDE,SIDE,T.RedFormat)
  Object.assign(picture,{name:'Blaze clouds',wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,magFilter:T.LinearFilter,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,unpackAlignment:1,needsUpdate:true})
  return picture
}
const noise = /* glsl */`
uniform sampler2D clouds;
float fbm(vec2 p){return texture2D(clouds,p*${(1/TILE).toFixed(5)}).r;}`
const vertexShader = /* glsl */`
attribute vec3 state;
varying vec2 at_;
varying vec3 state_;
varying float up_;
void main(){
  at_=position.xy;
  state_=vec3(state.xy,abs(state.z));
  vec4 w=instanceMatrix*vec4(position,1.);
  // How far over the street: fire and smoke thin out into it.
  up_=w.y+(state.z<0.?22.2:19.2);
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const head = `uniform float night;
varying vec2 at_;
varying vec3 state_;
varying float up_;
${noise}`
// state: age 0 to 1, a seed, how strong.
const flame = head+/* glsl */`
void main(){
  float r=length(at_),age=state_.x;
  vec2 q=at_*1.7+vec2(state_.y*37.,state_.y*19.-age*2.2);
  float n=fbm(q*1.4+fbm(q*2.)*.9);
  float body=1.-smoothstep(.15,1.,r+(n-.5)*1.15);
  float heat=body*(1.35-age*1.25)*(.55+.9*n);
  vec3 c=mix(vec3(.55,.06,.01),vec3(1.7,.48,.07),smoothstep(.10,.45,heat));
  c=mix(c,vec3(2.2,1.45,.60),smoothstep(.55,1.15,heat));
  float a=smoothstep(.02,.35,heat)*state_.z*(1.-smoothstep(.7,1.,age))*smoothstep(.0,.85,up_);
  gl_FragColor=vec4(c*a,a);
}`
const smoke = head+/* glsl */`
void main(){
  float r=length(at_),age=state_.x;
  vec2 q=at_*1.25+vec2(state_.y*41.,state_.y*23.-age*.8);
  float n=fbm(q*1.6+fbm(q*2.3)*.7);
  float body=1.-smoothstep(.25,1.,r+(n-.5)*1.0);
  float lit=.55+.45*at_.y+.7*(n-.5);
  vec3 soot=mix(vec3(.075,.070,.068),vec3(.30,.29,.28),clamp(lit*(.45+.6*age),0.,1.));
  soot=mix(soot,soot*.34,night);
  // Lit from below while it is young.
  soot+=vec3(.75,.24,.05)*(1.-smoothstep(0.,.22,age))*max(0.,.5-.5*at_.y)*state_.z;
  gl_FragColor=vec4(soot,body*state_.z*smoothstep(0.,.06,age)*pow(1.-age,1.2)*.86*smoothstep(.0,.9,up_));
}`
const dust = head+/* glsl */`
void main(){
  float r=length(at_),age=state_.x,n=fbm(at_*2.+state_.y*31.);
  vec3 c=mix(vec3(.50,.47,.42),vec3(.12,.115,.11),night)*(.8+.4*n);
  gl_FragColor=vec4(c,(1.-smoothstep(.1,1.,r+(n-.5)*.9))*.42*pow(1.-age,1.5)*state_.z);
}`
const glow = head+/* glsl */`
void main(){
  float k=pow(max(0.,1.-length(at_)),2.2)*state_.z*pow(1.-state_.x,1.6);
  gl_FragColor=vec4(vec3(1.7,.72,.20)*k*mix(.55,1.,night),k);
}`
const scorch = head+/* glsl */`
void main(){
  float r=length(at_),a=atan(at_.y,at_.x),n=fbm(at_*3.+state_.y*29.);
  float streak=.12*sin(a*9.+state_.y*20.)+.09*sin(a*17.-state_.y*31.);
  float k=1.-smoothstep(.22,.96,r+streak*r+(n-.5)*.42);
  gl_FragColor=vec4(vec3(.022,.020,.019),k*.86*smoothstep(0.,.004,state_.x)*(1.-smoothstep(.85,1.,state_.x)));
}`
const spark = head+/* glsl */`
void main(){
  float k=(1.-smoothstep(.2,1.,abs(at_.x)))*(1.-smoothstep(.1,1.,abs(at_.y)))*(1.-state_.x*state_.x);
  gl_FragColor=vec4(vec3(2.1,1.05,.34)*k,k);
}`
const chunkShader = {
  vertexShader:/* glsl */`
attribute vec3 state;
varying vec3 n_,state_;
void main(){ state_=state; n_=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
  fragmentShader:/* glsl */`
uniform float night; uniform vec3 sun; varying vec3 n_,state_;
void main(){
  vec3 n=normalize(n_);
  vec3 c=mix(vec3(.05,.047,.045),vec3(.16,.155,.15),state_.y)*(.6+.35*n.y+.6*max(0.,dot(n,sun)))*mix(1.,.35,night);
  c+=vec3(1.5,.42,.06)*state_.z*(1.-smoothstep(0.,.3,state_.x));
  gl_FragColor=vec4(c,1.);
}`}

export function createBlaze(ctx) {
  const {night,sun} = ctx.u, layers = {}
  const sheet = m => ctx.mark ? ctx.mark(m) : Object.assign(m,{transparent:true,depthWrite:false})
  const light = m => ctx.beam ? ctx.beam(m) : Object.assign(m,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  function layer(name, most, geometry, shader, dress, order) {
    const material = dress(new T.ShaderMaterial({name:'Blaze '+name,...shader,uniforms:{night,sun,clouds:{value:clouds()}},side:T.DoubleSide}))
    const mesh = new T.InstancedMesh(geometry,material,most)
    const state = new T.InstancedBufferAttribute(new Float32Array(most*3),3).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('state',state)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    Object.assign(mesh,{frustumCulled:false,visible:false,count:0,name:'Blaze '+name,renderOrder:order})
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
    layers[name] = {mesh,state,most,list:[]}
  }
  const quad = () => new T.PlaneGeometry(2,2), soft = fragmentShader => ({vertexShader,fragmentShader})
  const flat = m => Object.assign(m,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6})
  layer('scorch',24,quad(),soft(scorch),m => flat(sheet(m)),2)
  layer('pool',24,quad(),soft(glow),m => flat(light(m)),3)
  layer('dust',90,quad(),soft(dust),sheet,5)
  layer('smoke',240,quad(),soft(smoke),sheet,6)
  layer('fire',260,quad(),soft(flame),light,7)
  layer('sparks',160,quad(),soft(spark),light,8)
  layer('halo',12,quad(),soft(glow),light,9)
  layer('chunks',90,new T.BoxGeometry(1,.35,.7),chunkShader,m => m,0)

  const add = (name, thing) => {
    const {list,most} = layers[name]
    thing.t ??= 0
    thing.seed ??= Math.random()
    thing.power ??= 1
    thing.wet = blaze.wet
    list.push(thing)
    if (list.length > most) list.shift()
  }
  const way = new T.Vector3(), V = (x,y,z) => new T.Vector3(x,y,z)
  const round = (at,r,up = .5) => at.clone().add(way.randomDirection().multiplyScalar(r*Math.sqrt(Math.random())).multiply(V(1,up,1)))
  const level = new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI/2)
  const laid = () => level.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),any(0,6.28)))

  // `at`: its middle; `floor`: the ground's height; `size`: 1 for a car.
  function boom(at, floor, size = 1) {
    const s = size, k = Math.sqrt(s)
    add('halo',{p:at.clone(),life:.24,r:9*s})
    add('pool',{p:V(at.x,floor+.05,at.z),turn:laid(),life:.8,r:12*s,power:1.3})
    add('scorch',{p:V(at.x,floor+.03,at.z),turn:laid(),life:75,r:any(3.3,3.9)*s})
    for (let i = 0; i < 24; i++) {
      way.randomDirection(); way.y = Math.abs(way.y)
      add('fire',{p:round(at,1.1*s),v:way.clone().multiplyScalar(any(2,8)*k),t:-any(0,.09),life:any(.45,1.05),r:any(.6,1.1)*s,grow:any(1.4,2.5)*s,lift:3.2,drag:3})
    }
    for (let i = 0; i < 18; i++) {
      way.randomDirection(); way.y = Math.abs(way.y)
      add('smoke',{p:round(at,1.2*s),v:way.clone().multiplyScalar(any(1,4.5)*k).setY(any(1.5,6)*k),t:-any(.08,.4),life:any(2.2,4.8),r:any(.8,1.4)*s,grow:any(2,3.6)*s,lift:1.5,drag:1.5})
    }
    for (let i = 0; i < 16; i++) {
      const a = i/16*6.283+any(-.2,.2)
      add('dust',{p:V(at.x+Math.cos(a)*1.2*s,floor+.35,at.z+Math.sin(a)*1.2*s),v:V(Math.cos(a),.05,Math.sin(a)).multiplyScalar(any(8,14)*k),life:any(.7,1.4),r:.5*s,grow:any(1.4,2.2)*s,lift:.5,drag:3.2})
    }
    for (let i = 0; i < 34*k; i++) {
      way.randomDirection(); way.y = Math.abs(way.y)*1.2
      add('sparks',{p:round(at,.7*s),v:way.clone().multiplyScalar(any(8,24)*k),life:any(.4,1.2),r:.022,floor})
    }
    for (let i = 0; i < 18*k; i++) {
      way.randomDirection(); way.y = Math.abs(way.y)+.5
      add('chunks',{p:round(at,.7*s),v:way.clone().multiplyScalar(any(4,11)*k),life:any(5,9),r:any(.07,.26)*k,floor,power:Math.random() < .5 ? 1 : 0,
        turn:new T.Quaternion().random(),axis:V(0,0,0).randomDirection(),spin:any(6,18)})
    }
  }
  // What still burns, called each tick: `heat` 0 (smoke alone) to 1, over a
  // body `long` metres along (dx, dz).
  function burn(at, dt, heat, long = 2.6, dx = 0, dz = 1) {
    const place = up => { const l = any(-.5,.5)*long, w = any(-.55,.55); return V(at.x+dx*l+dz*w,at.y+up,at.z+dz*l-dx*w) }
    if (Math.random() < dt*22*heat) add('fire',{p:place(any(-.2,.35)),v:V(any(-.3,.3),any(1,2.2),any(-.3,.3)),life:any(.4,.85),r:any(.34,.6),grow:any(.15,.5),lift:2.2,drag:1.2,power:.9})
    if (Math.random() < dt*(3+4*heat)) add('smoke',{p:place(.6),v:V(any(-.3,.5),any(1.5,2.6),any(-.3,.3)),life:any(2.4,4.4),r:any(.35,.6)*(.7+.5*heat),grow:any(1,2)*(.6+.6*heat),lift:.6,drag:.4,power:.42+.45*heat})
    if (Math.random() < dt*5*heat) add('sparks',{p:place(.2),v:V(any(-1,1),any(2,5),any(-1,1)),life:any(.4,1),r:.012,floor:at.y-2})
    if (heat > .3 && Math.random() < dt*7) add('pool',{p:V(at.x,at.y-.78,at.z),turn:laid(),life:.3,r:any(3.4,4.4),power:.42*heat})
  }

  // A bottle of fire breaking: a sheet of it over the ground at once.
  function splash(at, r) {
    add('halo',{p:V(at.x,at.y+.5,at.z),life:.2,r:5})
    add('scorch',{p:V(at.x,at.y+.03,at.z),turn:laid(),life:60,r:r*.95})
    for (let i = 0; i < 26; i++) {
      const a = any(0,6.283), v = any(2,8)
      add('fire',{p:V(at.x,at.y+.25,at.z),v:V(Math.cos(a)*v,any(.6,2.6),Math.sin(a)*v),life:any(.4,.8),r:any(.3,.55),grow:any(.5,1),lift:1.5,drag:3})
    }
    for (let i = 0; i < 24; i++) {
      way.randomDirection(); way.y = Math.abs(way.y)
      add('sparks',{p:V(at.x,at.y+.2,at.z),v:way.clone().multiplyScalar(any(3,9)),life:any(.3,.8),r:.014,floor:at.y})
    }
  }
  // Ground that burns, called each tick: from `spots`, about `at`, `r` across.
  function floor(spots, at, r, dt, heat) {
    let n = dt*105*heat
    for (n = Math.floor(n)+(Math.random() < n%1 ? 1 : 0); n > 0; n--) {
      const p = spots[Math.floor(Math.random()*spots.length)]
      add('fire',{p:V(p.x+any(-.4,.4),p.y+any(.1,.3),p.z+any(-.4,.4)),v:V(any(-.3,.3),any(.8,2.2),any(-.3,.3)),life:any(.4,.85),r:any(.30,.55),grow:any(.1,.45),lift:1.8,drag:1.2,power:.95})
    }
    if (Math.random() < dt*7*heat) { const p = spots[Math.floor(Math.random()*spots.length)]; add('smoke',{p:V(p.x,p.y+.9,p.z),v:V(any(-.2,.4),any(1.4,2.4),any(-.2,.2)),life:any(2,3.4),r:any(.4,.7),grow:any(1,1.8),lift:.6,drag:.4,power:.5}) }
    if (Math.random() < dt*9*heat) { const p = spots[Math.floor(Math.random()*spots.length)]; add('sparks',{p:p.clone().setY(p.y+.3),v:V(any(-1,1),any(2,4.5),any(-1,1)),life:any(.4,1),r:.011,floor:p.y}) }
    if (Math.random() < dt*8) add('pool',{p:V(at.x,at.y+.06,at.z),turn:laid(),life:.32,r:any(r*1.5,r*1.8),power:.55*heat})
  }
  // Someone's clothes alight.
  function lick(at, dt, heat) {
    if (Math.random() < dt*26*heat) add('fire',{p:V(at.x+any(-.2,.2),at.y+any(-.7,.45),at.z+any(-.2,.2)),v:V(any(-.2,.2),any(.8,1.8),any(-.2,.2)),life:any(.25,.5),r:any(.16,.28),grow:any(.05,.2),lift:1.6,drag:1.4,power:.9})
    if (Math.random() < dt*4*heat) add('smoke',{p:V(at.x,at.y+.7,at.z),v:V(any(-.2,.2),any(1,1.8),any(-.2,.2)),life:any(1,1.8),r:.25,grow:any(.5,.9),lift:.5,drag:.6,power:.35})
  }

  // The stunning grenade: one white flash, a ring of dust and a rag of smoke.
  function glare(at) {
    add('halo',{p:at.clone(),life:.30,r:7})
    add('halo',{p:at.clone(),life:.16,r:3.2,power:1.5})
    add('pool',{p:V(at.x,at.y-.4,at.z),turn:laid(),life:.45,r:11,power:1.2})
    for (let i = 0; i < 9; i++) { way.randomDirection(); way.y = Math.abs(way.y); add('smoke',{p:round(at,.25),v:way.clone().multiplyScalar(any(.6,2.4)),life:any(.9,2),r:any(.2,.4),grow:any(.6,1.2),lift:.5,drag:2,power:.45}) }
    for (let i = 0; i < 22; i++) { way.randomDirection(); way.y = Math.abs(way.y); add('sparks',{p:at.clone(),v:way.clone().multiplyScalar(any(5,15)),life:any(.2,.6),r:.014,floor:at.y-.45}) }
  }

  // What a rocket leaves: a thin smoke and a lick of fire, `way` theirs.
  // Small, for it starts beside the eye.
  function puff(at, way, fire = true) {
    const p = () => V(at.x+any(-.05,.05),at.y+any(-.05,.05),at.z+any(-.05,.05))
    if (fire) add('fire',{p:p(),v:V(way.x,way.y,way.z),life:any(.07,.13),r:any(.08,.13),grow:.4,lift:0,drag:2,power:.8})
    add('smoke',{p:p(),v:V(way.x+any(-.3,.3),way.y+any(0,.4),way.z+any(-.3,.3)),life:any(.5,1.1),r:any(.08,.14),grow:any(.5,.9),lift:.3,drag:2.5,power:.28})
  }

  const m = new T.Matrix4(), size = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(), turned = new T.Quaternion()
  // Until the first tick each sheet is drawn once at no size, under the
  // loading screen, for the graphics card to ready it: not in the first blast.
  let cold = true
  for (const {mesh} of Object.values(layers)) { mesh.setMatrixAt(0,m.makeScale(0,0,0)); mesh.count = 1; mesh.visible = true }
  function draw(dt) {
    cold = false
    const eye = ctx.camera.position
    for (const [name,l] of Object.entries(layers)) {
      const {mesh,state} = l
      if (!l.list.length) { if (mesh.visible) { mesh.visible = false; mesh.count = 0 } continue }
      l.list = l.list.filter(b => (b.t += dt) < b.life)
      let n = 0
      for (const b of l.list) {
        if (b.t < 0) continue
        const age = b.t/b.life
        let power = b.power
        if (name === 'sparks') {
          b.v.y -= 11*dt
          b.p.addScaledVector(b.v,dt)
          if (b.p.y < b.floor+.03) { b.p.y = b.floor+.03; b.v.y *= -.35; b.v.multiplyScalar(.6) }
          x.copy(b.v).normalize()
          y.crossVectors(x,z.subVectors(eye,b.p)).normalize()
          z.crossVectors(x,y)
          m.makeBasis(x,y,z).scale(size.set(Math.max(b.r,Math.min(.4,b.v.length()*.022)),b.r,1)).setPosition(b.p)
        } else if (name === 'chunks') {
          if (b.v.lengthSq()) {
            b.v.y -= 15*dt
            b.p.addScaledVector(b.v,dt)
            if (b.p.y < b.floor+b.r*.2) {
              b.p.y = b.floor+b.r*.2
              if (Math.abs(b.v.y) < 1.4) b.v.set(0,0,0)
              else { b.v.set(b.v.x*.5,-b.v.y*.3,b.v.z*.5); b.spin *= .5 }
            }
            b.turn.premultiply(turned.setFromAxisAngle(b.axis,b.spin*dt))
          }
          m.compose(b.p,b.turn,size.setScalar(b.r*Math.min(1,(1-age)*8)))
        } else if (b.turn) m.compose(b.p,b.turn,size.setScalar(b.r))
        else {
          if (b.v) {
            b.v.multiplyScalar(Math.exp(-b.drag*dt))
            b.v.y += b.lift*dt
            b.p.addScaledVector(b.v,dt)
          }
          const r = b.r+(b.grow ?? 0)*(1-Math.exp(-3.4*age))
          // Nothing right before the eye: it thins out as it nears it.
          power *= T.MathUtils.smoothstep(b.p.distanceTo(eye),r*.35,r*.9+1.2)
          // Too thin to be seen, and a whole view of it to draw.
          if (power < .012 && !cold) continue
          m.compose(b.p,ctx.camera.quaternion,size.setScalar(r))
        }
        mesh.setMatrixAt(n,m)
        state.setXYZ(n++,age,b.seed,b.wet && name !== 'chunks' ? -power : power)
      }
      mesh.count = n
      mesh.visible = n > 0
      mesh.instanceMatrix.needsUpdate = state.needsUpdate = true
    }
  }
  function clear() { if (!cold) for (const l of Object.values(layers)) { l.list = []; l.mesh.visible = false; l.mesh.count = 0 } }
  // wet: while set, what is added burns over the water, not over the street.
  const blaze = {boom,burn,splash,floor,lick,puff,glare,draw,clear,layers,wet:false}
  return blaze
}
