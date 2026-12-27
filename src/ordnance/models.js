// The grenade, the launcher with its rocket, and the box they come in, made
// here of plain solids. Each stands in for a finished model: a geometry with
// a `part` for its stuff, in metres, the launcher in the rifle's own frame
// (+Z the muzzle, the pistol grip where the rifle's is).
import * as T from 'three'

// 0 black steel, 1 olive, 2 brown wood, 3 bare metal, 4 yellow, 5 lit,
// 6 white cloth, 7 red, 8 green, 9 brown glass, 10 orange, 11 slate, 12 blue,
// 13 polished steel.
export function join(list) {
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
const box = (x,y,z,w,h,d) => new T.BoxGeometry(w,h,d).translate(x,y,z)
// A round thing along z from z0 to z1.
const tube = (x,y,z0,z1,r0,r1 = r0,n = 16) => new T.CylinderGeometry(r1,r0,z1-z0,n).rotateX(Math.PI/2).translate(x,y,(z0+z1)/2)

export const grenade = () => join([
  [new T.SphereGeometry(.034,16,12),1],
  [new T.CylinderGeometry(.0352,.0352,.004,20),3],
  [new T.CylinderGeometry(.013,.016,.02,12).translate(0,.04,0),3],
  [box(0,.056,0,.02,.016,.018),3],
  [box(.022,.035,0,.004,.06,.012).rotateZ(.12),1],
  [new T.TorusGeometry(.013,.0016,6,16).translate(-.022,.056,0),3]])
// A bottle with a rag in its neck, and a can that pours smoke: both held
// where the grenade is.
export const bottle = () => join([
  [new T.CylinderGeometry(.034,.034,.105,18).translate(0,-.012,0),9],[new T.CylinderGeometry(.013,.034,.034,18).translate(0,.0575,0),9],[new T.CylinderGeometry(.0125,.013,.045,14).translate(0,.097,0),9],
  [new T.CylinderGeometry(.0345,.0345,.040,18).translate(0,-.016,0),6],[new T.CylinderGeometry(.016,.013,.026,10).translate(0,.128,0),6],[box(.012,.112,.008,.012,.055,.010).rotateZ(-.25),6],[new T.SphereGeometry(.012,8,6).translate(0,.146,0),10]])
export const can = () => join([
  [new T.CylinderGeometry(.031,.031,.112,18),1],[new T.CylinderGeometry(.0316,.0316,.018,18).translate(0,.022,0),4],[new T.CylinderGeometry(.0316,.0316,.007,18).translate(0,-.030,0),6],
  [new T.CylinderGeometry(.026,.031,.010,18).translate(0,.061,0),3],[new T.CylinderGeometry(.011,.014,.020,12).translate(0,.074,0),3],[box(.020,.045,0,.004,.070,.012).rotateZ(.12),3],[new T.TorusGeometry(.013,.0016,6,16).translate(-.022,.076,0),3]])
// The one that stuns: a black tube with holes all round, between two caps.
export const stunner = () => join([
  [new T.CylinderGeometry(.024,.024,.092,18),3],[new T.CylinderGeometry(.031,.031,.016,6).translate(0,.050,0),0],[new T.CylinderGeometry(.031,.031,.016,6).translate(0,-.050,0),0],
  ...[-.022,0,.022].flatMap((y,k) => Array.from({length:6},(_,i) => { const a = (i+k/2)*Math.PI/3; return [new T.SphereGeometry(.0072,8,6).translate(Math.cos(a)*.0215,y,Math.sin(a)*.0215),0] })),
  [new T.CylinderGeometry(.0247,.0247,.006,18).translate(0,.035,0),12],[new T.CylinderGeometry(.011,.014,.018,12).translate(0,.066,0),3],[box(.020,.036,0,.004,.066,.012).rotateZ(.12),3],[new T.TorusGeometry(.013,.0016,6,16).translate(-.022,.068,0),3]])
// A vest and a helmet lying about, by level: a band of white, blue or gold.
const BANDS = [6,6,12,4], CLOTHS = [1,1,11,0]
export const vest = level => { const c = CLOTHS[level], b = BANDS[level]; return join([
  [box(0,0,.075,.40,.46,.055),c],[box(0,.01,-.075,.40,.48,.055),c],...[-1,1].flatMap(s => [[box(s*.135,.255,0,.075,.03,.20),c],[box(s*.205,-.06,0,.03,.24,.13),c]]),
  [box(0,.095,.105,.36,.045,.012),b],[box(0,.095,-.105,.36,.045,.012),b],...[-.115,0,.115].map(x => [box(x,-.105,.120,.095,.14,.045),level > 1 ? 0 : 1]),
  ...level > 2 ? [-1,1].map(s => [box(s*.235,-.03,0,.02,.17,.15),3]) : []]) }
export const helmet = level => { const c = CLOTHS[level], b = BANDS[level]; return join([
  [new T.SphereGeometry(.150,26,14,0,Math.PI*2,0,Math.PI*.52).scale(.92,1.02,1.12),c],[new T.TorusGeometry(.145,.009,8,30).rotateX(Math.PI/2).scale(.94,1,1.13).translate(0,-.006,0),0],
  [new T.SphereGeometry(.1525,26,14,0,Math.PI*2,Math.PI*.30,Math.PI*.09).scale(.92,1.02,1.12),b],...[-1,1].map(s => [box(s*.135,-.055,-.01,.02,.10,.10),c]),
  ...level > 1 ? [[box(0,.075,.150,.055,.055,.03),0]] : [],...level > 2 ? [-1,1].map(s => [box(s*.142,.035,-.01,.014,.03,.17),3]) : []]) }
// What is found besides: a box of rounds, a roll of bandage, a first-aid bag.
export const rounds = () => join([
  [box(0,.075,0,.30,.15,.15),1],[box(0,.158,0,.31,.018,.16),1],[box(0,.178,0,.12,.022,.02),3],[box(0,.080,.0765,.16,.055,.004),4],[box(0,.080,-.0765,.16,.055,.004),4],
  ...[-.09,-.045,0,.045,.09].map(x => [new T.CylinderGeometry(.008,.008,.05,10).translate(x,.192,.045),4]),...[-.09,-.045,0,.045,.09].map(x => [new T.ConeGeometry(.008,.022,10).translate(x,.228,.045),3])])
export const bandage = () => join([
  [new T.CylinderGeometry(.075,.075,.13,24).rotateZ(Math.PI/2),6],[new T.CylinderGeometry(.022,.022,.133,14).rotateZ(Math.PI/2),0],[box(0,-.072,.055,.128,.008,.13),6],
  [box(0,.074,0,.062,.006,.020),7],[box(0,.075,0,.020,.006,.062),7]])
export const medkit = () => join([
  [box(0,0,0,.44,.28,.20),8],[box(0,.16,0,.2,.05,.05),0],[box(0,.05,0,.45,.025,.21),0],
  ...[-1,1].flatMap(s => [[box(0,-.02,s*.103,.17,.052,.012),6],[box(0,-.02,s*.103,.052,.17,.012),6]])])
// Over the right shoulder, beside the head: the bore's middle.
export const BORE = [-.055,.165], MUZZLE = .56
const [X,Y] = BORE
export const launcher = () => join([
  [tube(X,Y,-.52,MUZZLE,.031),0],[tube(X,Y,-.40,-.04,.046),2],[tube(X,Y,-.62,-.52,.062,.034),0],
  [tube(X,Y,.02,.06,.038),3],[tube(X,Y,MUZZLE-.05,MUZZLE,.037),0],
  [box(X/2,.075,-.005,.03,.13,.05),0],[box(0,-.035,-.02,.03,.11,.045).rotateX(.12),2],
  [box(X/2,.085,.19,.03,.11,.04),0],
  [box(X+.03,Y+.075,.10,.014,.11,.03),0],[box(X+.03,Y+.075,.36,.012,.10,.012),0]])
export const rocket = () => join([
  [tube(X,Y,MUZZLE-.12,MUZZLE+.03,.021),3],[tube(X,Y,MUZZLE+.03,MUZZLE+.12,.024,.046),1],[tube(X,Y,MUZZLE+.12,MUZZLE+.18,.046),1],
  [tube(X,Y,MUZZLE+.18,MUZZLE+.36,.046,.016),1],[tube(X,Y,MUZZLE+.36,MUZZLE+.40,.013,.009),3]])
export const crate = () => join([
  [box(0,.17,0,.78,.34,.44),1],[box(0,.355,0,.82,.035,.48),1],[box(0,.2,.225,.5,.1,.012),4],[box(0,.2,-.225,.5,.1,.012),4],
  [box(-.28,.24,.235,.05,.1,.03),3],[box(.28,.24,.235,.05,.1,.03),3],[box(-.41,.2,0,.03,.05,.2),0],[box(.41,.2,0,.03,.05,.2),0],[box(0,.377,0,.3,.01,.06),5]])

// The city's plain light on them; `INSTANCED` for the many.
export const paint = ctx => new T.ShaderMaterial({name:'Ordnance',uniforms:{night:ctx.u.night,sun:ctx.u.sun},
  vertexShader:`attribute float part; varying vec3 n_; varying float part_;
void main(){
  part_=part;
  mat4 m=modelMatrix;
  #ifdef USE_INSTANCING
  m=m*instanceMatrix;
  #endif
  n_=mat3(m)*normal; gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.);
}`,
  fragmentShader:`uniform float night; uniform vec3 sun; varying vec3 n_; varying float part_;
void main(){
  if(part_>4.5&&part_<5.5){ gl_FragColor=vec4(1.,.78,.24,1.); return; }
  vec3 n=normalize(n_);
  vec3 base=part_<.5?vec3(.055,.058,.065):part_<1.5?vec3(.17,.19,.10):part_<2.5?vec3(.30,.15,.07):part_<3.5?vec3(.30,.31,.33):part_<4.5?vec3(.62,.45,.08)
    :part_<6.5?vec3(.86,.84,.78):part_<7.5?vec3(.70,.06,.05):part_<8.5?vec3(.10,.42,.24):part_<9.5?vec3(.30,.13,.04):part_<10.5?vec3(1.25,.52,.10):part_<11.5?vec3(.115,.135,.165):part_<12.5?vec3(.10,.42,.78):vec3(.66,.69,.74);
  float light=.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night);
  gl_FragColor=vec4(base*light*mix(1.25,.5,night)+base*.06,1.);
}`})
// Four sticks of TNT bound together, a clock on them with a red light.
export const tnt = () => join([
  ...[-.075,-.025,.025,.075].map(x => [new T.CylinderGeometry(.026,.026,.26,14).rotateX(Math.PI/2).translate(x,.03,0),7]),
  ...[-.05,0,.05].map(x => [new T.CylinderGeometry(.026,.026,.26,14).rotateX(Math.PI/2).translate(x,.074,0),7]),
  [box(0,.05,-.07,.215,.125,.03),0],[box(0,.05,.07,.215,.125,.03),0],[box(0,.118,0,.11,.036,.075),0],[box(-.012,.138,0,.066,.006,.04),4],[box(.042,.14,0,.012,.012,.012),5]])
