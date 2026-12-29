// Fuel drums and gas bottles stood on the pavements, in twos and threes
// against a wall, near the player. The same corners each time; one that has
// gone up stays gone till the fight starts again.
import * as T from 'three'

export const DRUM = {r:.3,h:.9,hp:26}, BOTTLE = {r:.16,h:1.25,hp:14}
const SITES = 8, EACH = 3, NEAR = 78, FAR = 95, STREET = -19.2
export const luck = (i, j) => { const n = Math.sin(i*127.1+j*311.7)*43758.5453; return n-Math.floor(n) }
const away = {x:0,y:-900,z:0,r:.1,h:.1,tag:'drum'}

export function createDrums(ctx) {
  const list = [], sites = new Map(), spent = new Set()
  // The city's movers with the drums before them, always as many, so that
  // no one else's number shifts (game/motion/geometry.js).
  const slots = Array.from({length:SITES*EACH},() => ({...away})), before = ctx.movers
  ctx.movers = (t,p) => slots.concat(before ? before(t,p) : [])
  // `clear(x, z)`: whether there may be any there; a door that is shut looks
  // like a wall (story/locks.js), and is not to be stood full.
  let clear = () => true
  let ground = null, feet = null, clock = 0, calm = true, cursor = 0

  const shader = {
    vertexShader:`attribute float part; varying vec3 n_,p_; varying float part_;
void main(){ part_=part; p_=position; n_=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform float night; uniform vec3 sun; varying vec3 n_,p_; varying float part_;
float h1(float x){return fract(sin(x*91.7)*4375.5);}
void main(){
  vec3 n=normalize(n_);
  float a=atan(p_.x,p_.z);
  vec3 paint=part_<.5?vec3(.46,.045,.030):part_<1.5?vec3(.30,.31,.32):vec3(.60,.30,.03);
  if(part_<.5){
    // A label with the flame's yellow diamond, and rust along the rims.
    vec2 q=vec2(a*.3,p_.y-.52);
    float d=abs(q.x)+abs(q.y);
    if(d<.15)paint=d<.125?(d<.05?vec3(.05):vec3(.78,.55,.04)):vec3(.05);
    float rust=smoothstep(.55,1.,sin(a*7.)*sin(a*3.1+2.)*.5+.5)*(smoothstep(.74,.9,p_.y)+smoothstep(.2,.0,p_.y));
    paint=mix(paint,vec3(.17,.075,.035),rust*.8);
  }
  float light=.42+.22*n.y+.85*max(0.,dot(n,sun))*(1.-night);
  float shine=pow(max(0.,dot(n,normalize(sun+vec3(0.,.6,0.)))),18.)*.25*(1.-night);
  gl_FragColor=vec4(paint*light*mix(1.25,.42,night)+shine,1.);
}`}
  function build(shapes) {
    const pos = [], nor = [], part = [], index = []
    for (const [g,k] of shapes) {
      const at = pos.length/3
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array)
      for (let i = 0; i < g.attributes.position.count; i++) part.push(k)
      for (const i of g.index.array) index.push(at+i)
      g.dispose()
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
    g.setAttribute('part',new T.Float32BufferAttribute(part,1))
    g.setIndex(index)
    const mesh = new T.InstancedMesh(g,new T.ShaderMaterial({name:'Drums',uniforms:{night:ctx.u.night,sun:ctx.u.sun},...shader}),slots.length)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    Object.assign(mesh,{name:'Drums',frustumCulled:false,visible:false,count:0})
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
    return mesh
  }
  const tube = (r0,r1,h,y,n = 20) => new T.CylinderGeometry(r0,r1,h,n).translate(0,y,0)
  const hoop = y => new T.TorusGeometry(.3,.013,6,20).rotateX(Math.PI/2).translate(0,y,0)
  const drums = build([[tube(.292,.292,.88,.44),0],[hoop(.02),0],[hoop(.3),0],[hoop(.6),0],[hoop(.88),0],[tube(.03,.03,.03,.89,8),1]])
  const bottles = build([[tube(.15,.15,1,.5),2],[new T.SphereGeometry(.15,16,6,0,6.284,0,1.571).scale(1,.7,1).translate(0,1,0),2],[tube(.035,.035,.1,1.14,8),1],[tube(.07,.07,.12,1.2,10),1]])

  const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0,1,0), one = new T.Vector3(1,1,1), p = new T.Vector3()
  function show() {
    list.length = 0
    let d = 0, b = 0
    for (const site of sites.values()) for (const thing of site.things) if (!thing.gone) list.push(thing)
    slots.forEach((s,k) => {
      const t = list[k]
      if (!t) return Object.assign(s,away)
      Object.assign(s,{x:t.p.x,y:t.p.y+t.kind.h/2,z:t.p.z,r:t.kind.r,h:t.kind.h})
      m.compose(p.copy(t.p),q.setFromAxisAngle(up,t.yaw),one)
      if (t.kind === DRUM) drums.setMatrixAt(d++,m)
      else bottles.setMatrixAt(b++,m)
    })
    for (const [mesh,n] of [[drums,d],[bottles,b]]) { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true }
  }
  // Against a wall: shut on one side, a clear pavement on the other.
  function corner(i, j) {
    for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      if (!ground.known(i+a,j+b) || ground.open(i+a,j+b)) continue
      // A wall, that is, and not a tree or a post.
      if ([1,-1].some(s => !ground.known(i+a+s*b,j+b+s*a) || ground.open(i+a+s*b,j+b+s*a))) continue
      if ([[0,0],[-a,-b],[-2*a,-2*b],[b,a],[-b,-a],[b-a,a-b],[-b-a,-a-b]].every(([u,v]) => ground.paved(i+u,j+v))) return [a,b]
    }
    return null
  }
  function place(i, j, [a,b]) {
    const n = 2+Math.floor(luck(i+3,j)*2), things = []
    for (let k = 0; k < n; k++) {
      const kind = k === n-1 && luck(i,j+5) < .7 ? BOTTLE : DRUM, along = (k-(n-1)/2)*.64, out = .12-.1*luck(k,i)
      const x = i+.5+a*out+b*along, z = j+.5+b*out+a*along, floor = feet.below(x,STREET+.5,z,.8)?.y
      if (floor === undefined) return null
      things.push({kind,hp:kind.hp,p:new T.Vector3(x,floor,z),yaw:luck(i+k,j)*6.28,gone:false})
    }
    return things
  }
  // A few squares a tick; `seen(p)`: whether the player would see it appear.
  function step(dt, at, seen) {
    clock += dt
    let changed = false
    for (const [key,site] of sites) if (Math.hypot(site.x-at.x,site.z-at.z) > FAR) { sites.delete(key); changed = true }
    if (ground.ready && sites.size < SITES) for (let k = 0; k < 260; k++) {
      cursor = (cursor+1)%(4*NEAR*NEAR)
      const i = Math.floor(at.x)-NEAR+cursor%(2*NEAR), j = Math.floor(at.z)-NEAR+Math.floor(cursor/(2*NEAR)), key = i+','+j
      if (luck(i,j) > .035 || spent.has(key) || sites.has(key)) continue
      if ([...sites.values()].some(s => Math.hypot(s.x-i,s.z-j) < 24)) continue
      const d = Math.hypot(i-at.x,j-at.z)
      if (d < 7 || !ground.paved(i,j) || !clear(i+.5,j+.5)) continue
      const wall = corner(i,j)
      if (!wall || !calm && seen(p.set(i+.5,STREET+1,j+.5))) continue
      const things = place(i,j,wall)
      if (!things) continue
      sites.set(key,{x:i+.5,z:j+.5,things})
      changed = true
      if (sites.size >= SITES) break
    }
    // The first ones are put out before the player has looked about.
    if (ground.ready && clock > 3) calm = false
    if (changed) show()
  }
  function lose(thing) {
    thing.gone = true
    for (const [key,site] of sites) if (site.things.includes(thing)) spent.add(key)
    show()
  }
  // The drum a round has struck at `at`, or null.
  const struck = at => list.find(({p,kind}) => Math.hypot(at.x-p.x,at.z-p.z) < kind.r+.08 && at.y > p.y-.05 && at.y < p.y+kind.h+.08) ?? null
  function reset() { sites.clear(); spent.clear(); calm = true; clock = 0; cursor = 0; show() }
  return {list,slots,step,struck,lose,reset,use(g,f) { ground = g; feet = f },keep(f) { clear = f }}
}
