// What floats on the river in a chase (chase.js): the fuel drums her men throw
// overboard, and the officer's case once she has gone down, held up by an
// orange ring with a lamp on it. Boxes and barrels in the city's plain light;
// where they are is chase.js's to say.
import * as T from 'three'
import {WATER} from './afloat/hull.js'

export const MOST = 6
// part: 0 dark, 1 orange, 2 pale, 3 lamp.
function join(list) {
  const pos = [], nor = [], part = [], index = []
  for (const [g,k] of list) {
    const at = pos.length/3
    pos.push(...g.attributes.position.array)
    nor.push(...g.attributes.normal.array)
    for (let i = 0; i < g.attributes.position.count; i++) part.push(k)
    for (const i of g.index.array) index.push(at+i)
    g.dispose()
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('part',new T.Float32BufferAttribute(part,1))
  g.setIndex(index)
  return g
}
const box = (x, y, z, w, h, d) => new T.BoxGeometry(w,h,d).translate(x,y,z)
const drum = () => join([[new T.CylinderGeometry(.42,.42,1.15,14).rotateZ(Math.PI/2),1],...[-.42,0,.42].map(x => [new T.CylinderGeometry(.46,.46,.09,14).rotateZ(Math.PI/2).translate(x,0,0),0]),
  [box(0,.52,0,.12,.22,.12),2],[box(0,.68,0,.16,.12,.16),3]])
const satchel = () => join([[new T.TorusGeometry(.82,.17,8,22).rotateX(Math.PI/2),1],...[0,1,2,3].map(k => [box(Math.cos(k*Math.PI/2)*.82,0,Math.sin(k*Math.PI/2)*.82,.38,.37,.38),2]),
  [box(0,.2,0,1.0,.62,.3),0],[box(0,.2,0,1.04,.05,.34),2],[box(0,.57,0,.34,.07,.09),2],[box(-.3,.34,.16,.12,.12,.03),2],[box(.3,.34,.16,.12,.12,.03),2],[box(.48,.95,0,.04,.95,.04),2],[box(.48,1.46,0,.2,.16,.2),3]])

export function createFlotsam(ctx, {load = false} = {}) {
  const pulse = {value:0}, m = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), at = new T.Vector3(), one = new T.Vector3(1,1,1)
  const paint = new T.ShaderMaterial({name:'Flotsam',uniforms:{night:ctx.u.night,sun:ctx.u.sun,pulse},
    vertexShader:`attribute float part; varying vec3 n_; varying float part_;
void main(){ part_=part;
#ifdef USE_INSTANCING
  mat4 m=modelMatrix*instanceMatrix;
#else
  mat4 m=modelMatrix;
#endif
  n_=mat3(m)*normal; gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.); }`,
    fragmentShader:`uniform float night,pulse; uniform vec3 sun; varying vec3 n_; varying float part_;
void main(){
  vec3 n=normalize(n_);
  if(part_>2.5){ gl_FragColor=vec4(mix(vec3(.5,.08,.04),vec3(2.2,.55,.22),pulse),1.); return; }
  vec3 base=part_<.5?vec3(.09,.075,.06):part_<1.5?vec3(.86,.27,.04):vec3(.78,.77,.72);
  float light=.46+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night);
  gl_FragColor=vec4(base*light*mix(1.2,.6,night),1.);
}`})
  const make = (mesh, name) => { mesh.name = 'Flotsam · '+name; mesh.visible = false; mesh.frustumCulled = false; mesh.userData.dynamic = true; ctx.scene.add(mesh); return mesh }
  const drums = make(new T.InstancedMesh(drum(),paint,MOST),'drums'), satchel_ = load ? make(new T.Mesh(satchel(),paint),'case') : null
  drums.count = 0
  let clock = 0
  const bob = (seed, k = 1) => .07*Math.sin(clock*1.7+seed)*k
  return {drums,case:satchel_,
    // `list`: [{id, x, z, t}], t seconds afloat, of `floats`; `lies`: {x, z,
    // up}, the case, 0 to 1 of the way up, or null.
    draw(dt, list, floats, lies) {
      clock += dt
      pulse.value = Math.max(0,Math.sin(clock*7))
      let n = 0
      for (const d of list) {
        if (n === MOST) break
        // Up out of her wake, and down again in the end.
        const under = Math.max(0,1-d.t/.5)+Math.max(0,d.t-floats+1.5)
        q.setFromEuler(e.set(bob(d.id,2),d.id*1.9+clock*.12,bob(d.id+2,3)))
        drums.setMatrixAt(n++,m.compose(at.set(d.x,WATER+.12+bob(d.id)-under,d.z),q,one))
      }
      drums.count = n
      drums.visible = n > 0
      if (n) drums.instanceMatrix.needsUpdate = true
      if (!satchel_) return
      satchel_.visible = !!lies
      if (lies) { satchel_.position.set(lies.x,WATER+.12+bob(1)-1.8*(1-lies.up),lies.z); satchel_.rotation.set(bob(3,1.6),clock*.25,bob(5,1.6)) }
    }}
}
