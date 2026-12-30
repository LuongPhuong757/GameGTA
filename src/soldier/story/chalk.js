// Doors on the fronts of a chapter's houses, each with a mark in chalk on it,
// all of them one mesh and one draw. A mark that has an `id` can be wiped off
// (director.js, 'wipe'): it goes little by little as that is done, and is gone
// for good with it. The door of one can be knocked at too ('hide'): there is light
// under the one whose turn it is, and behind the one that is open.
import * as T from 'three'
import {shape} from './props.js'
import {unwiped} from './director.js'

// How wide and high a door is; where on it the mark is, and how far across.
export const WIDE = 1.1, HIGH = 2.5, AT = 1.5, ACROSS = .3
// Never more marks to be wiped than this.
export const MOST = 6

// [x, y, z, w, h, d, stuff]: 0 its frame, 1 brass, 2 its wood, 4 the panels. It looks along +z.
const frame = [
  [-WIDE/2-.05,HIGH/2,-.13,.1,HIGH+.1,.46,0],[WIDE/2+.05,HIGH/2,-.13,.1,HIGH+.1,.46,0],[0,HIGH+.07,-.13,WIDE+.24,.14,.48,0],[0,.04,.1,WIDE+.2,.08,.3,0]], leaf = [
  [0,HIGH/2,0,WIDE,HIGH,.09,2],...[-.27,.27].flatMap(x => [[x,.52,.05,.4,.66,.02,4]]),[0,2.12,.05,.94,.5,.02,4],[WIDE/2-.12,1.02,.09,.05,.05,.1,1],[WIDE/2-.12,1.02,.14,.09,.09,.04,1]]
// Figures in brass, of seven strokes: over, right above, right below, under,
// left below, left above, middle.
const STROKES = [[0,1,1,0],[.5,.5,0,1],[.5,-.5,0,1],[0,-1,1,0],[-.5,-.5,0,1],[-.5,.5,0,1],[0,0,1,0]], FIGURES = {2:[0,1,6,4,3],7:[0,1,2]}
const figure = (n, x, y, s = .1) => FIGURES[n].map(k => { const [u,v,flat,up] = STROKES[k]; return [x+u*s,y+v*s,.075,flat ? s+.03 : .03,up ? s+.03 : .03,.03,1] })
const number = text => [...String(text)].flatMap((n,k,all) => figure(n,(k-(all.length-1)/2)*.2,2.12))

// Drawn by hand: a ring that is not quite round and does not quite close, or
// one stroke, a little aslant.
export function drawn(kind) {
  const pos = [], quad = (a, b, c, d) => pos.push(...a,...b,...c,...a,...c,...d), z = .056, long = 40
  if (kind === 'ring') {
    const at = (k, out) => { const a = .5+k/long*6.16, r = ACROSS*(1+.05*Math.sin(2*a+.6)+.02*Math.sin(5*a))+out; return [Math.cos(a)*r*.94,AT+Math.sin(a)*r,z] }
    for (let k = 0; k < long; k++) { const w = .023+.007*Math.sin(k*1.7), v = .023+.007*Math.sin((k+1)*1.7); quad(at(k,-w),at(k,w),at(k+1,v),at(k+1,-v)) }
  } else quad([-.11,AT-.27,z],[-.07,AT-.28,z],[.11,AT+.27,z],[.07,AT+.28,z])
  return pos
}

/* `list`: [{x, z, y, yaw, mark: 'ring' or 'stroke', id, number, leaf: one that
   stands open, without its frame}], where the foot of each door is; at a yaw
   of 0 it looks south. */
export function createChalk(ctx, list) {
  const ids = list.filter(d => d.id).map(d => d.id), wiped = {value:Array(MOST).fill(0)}, ajar = {value:Array(MOST).fill(0)}, pos = [], nor = [], part = [], own = [], door = []
  const m = new T.Matrix4(), v = new T.Vector3(), up = new T.Vector3(0,1,0)
  for (const d of list) {
    m.makeRotationAxis(up,d.yaw).setPosition(d.x,d.y ?? -19.2,d.z)
    const g = shape([...d.leaf ? [] : frame,...leaf,...d.number ? number(d.number) : []]), p = g.attributes.position, n = g.attributes.normal, k = g.attributes.part
    const put = (x, y, z, a, b, c, stuff, id) => { v.set(x,y,z).applyMatrix4(m); pos.push(v.x,v.y,v.z); v.set(a,b,c).transformDirection(m); nor.push(v.x,v.y,v.z); part.push(stuff); own.push(id); door.push(d.id ? ids.indexOf(d.id) : -1) }
    for (const i of g.index.array) put(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),k.getX(i),-1)
    g.dispose()
    const q = drawn(d.mark)
    for (let i = 0; i < q.length; i += 3) put(q[i],q[i+1],q[i+2],0,0,1,5,d.id ? ids.indexOf(d.id) : -1)
  }
  const g = new T.BufferGeometry()
  for (const [name,data,size] of [['position',pos,3],['normal',nor,3],['part',part,1],['own',own,1],['door',door,1]]) g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  g.computeBoundingSphere()
  const mesh = new T.Mesh(g,new T.ShaderMaterial({name:'Story chalk',uniforms:{night:ctx.u.night,sun:ctx.u.sun,wiped,ajar},
    vertexShader:`attribute float part,own,door; uniform float wiped[${MOST}],ajar[${MOST}]; varying vec3 n_,p_; varying float part_,gone_,ajar_;
void main(){ part_=part; n_=normal; p_=position; gone_=0.; ajar_=0.;
  for(int i=0;i<${MOST};i++) if(abs(own-float(i))<.5) gone_=wiped[i];
  for(int i=0;i<${MOST};i++) if(abs(door-float(i))<.5) ajar_=ajar[i];
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform float night; uniform vec3 sun; varying vec3 n_,p_; varying float part_,gone_,ajar_;
float grain(vec3 p){ p=floor(p); return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
void main(){
  vec3 n=normalize(n_), base;
  if(part_>4.5){ if(grain(p_*110.)<.16+1.1*gone_||grain(p_*26.)<1.2*gone_-.1) discard; gl_FragColor=vec4(vec3(.86,.86,.80)*mix(1.,.8,night),1.); return; }
  base=part_<.5?vec3(.10,.085,.07):part_<1.5?vec3(.62,.46,.17):part_<3.?vec3(.17,.27,.23):vec3(.12,.20,.17);
  float light=.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night);
  vec3 seen=base*light*mix(1.2,.78,night);
  // By the height over the street: a hall with a lamp somewhere low, or only the gap under it.
  if(ajar_>0.&&part_>1.5){ float h=p_.y+19.2;
    seen=mix(seen,mix(vec3(.05,.03,.02),vec3(.62,.36,.14),exp(-h*.9)),max(0.,ajar_*2.-1.));
    seen+=vec3(.95,.58,.24)*min(1.,ajar_*2.)*smoothstep(.24,.07,h); }
  gl_FragColor=vec4(seen,1.);
}`,side:T.DoubleSide}))
  mesh.name = 'Story chalk'
  // Drawn once while loading, with the rest of the city's programs (props.js).
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  return {mesh,wiped,ajar,
    // `now`: the director's, on every machine; `beat`: what it is at.
    step(now, beat = null) {
      const due = beat?.kind === 'hide' && !now.hunted ? unwiped(beat,now)[0]?.door : null
      for (const [k,id] of ids.entries()) {
        wiped.value[k] = now.broken[id] ? 1 : now.hands?.[id] ?? 0
        ajar.value[k] = now.door === id ? 1 : due === id ? .5 : 0
      }
    }}
}
