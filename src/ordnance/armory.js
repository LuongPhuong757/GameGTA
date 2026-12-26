// The guns but the first rifle, made here of outlines and turned parts, in
// the first rifle's own frame: +Z the muzzle, +Y up, the right hand's grip at
// z -.18, the butt at z -.45, the bore at y .057. `kind` is what a part is
// made of (soldier/paint.js, PLAIN).
import * as T from 'three'

export const [POLYMER,STEEL,WALNUT,BRIGHT,OLIVE,GLASS,TAN,BRASS] = [0,1,2,3,4,5,6,7]

// An outline of [z, y] drawn out to a width, its edges broken a little.
function plate(kind, w, points, {x = 0,edge = .003,holes = []} = {}) {
  const line = list => list.map(([z,y]) => new T.Vector2(z,y)), shape = new T.Shape(line(points))
  for (const h of holes) shape.holes.push(new T.Path(line(h)))
  const g = new T.ExtrudeGeometry(shape,{depth:Math.max(.0005,w-2*edge),bevelEnabled:edge > 0,bevelThickness:edge,bevelSize:edge*.8,bevelOffset:-edge*.8,bevelSegments:2,curveSegments:6})
  return [g.translate(0,0,-(w-2*edge)/2).rotateY(-Math.PI/2).translate(x,0,0),kind]
}
const block = (kind, x, y, z, w, h, d, edge = .002) => plate(kind,w,[[z-d/2,y-h/2],[z+d/2,y-h/2],[z+d/2,y+h/2],[z-d/2,y+h/2]],{x,edge:Math.min(edge,w/3)})
// Turned along the bore from z0 to z1.
const rod = (kind, x, y, z0, z1, r0, r1 = r0, n = 20) => [new T.CylinderGeometry(r1,r0,z1-z0,n).rotateX(Math.PI/2).translate(x,y,(z0+z1)/2),kind]
// Across it, or any other way: from a to b.
function bar(kind, a, b, r, n = 12) {
  const p = new T.Vector3(...a), q = new T.Vector3(...b), d = q.clone().sub(p)
  const g = new T.CylinderGeometry(r,r,d.length(),n).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()))
  return [g.translate(...p.add(q).multiplyScalar(.5).toArray()),kind]
}
const ball = (kind, x, y, z, r) => [new T.SphereGeometry(r,14,10).translate(x,y,z),kind]
// A smooth line through [z, y] points.
const curve = (points, n = 14) => new T.SplineCurve(points.map(([z,y]) => new T.Vector2(z,y))).getPoints(n).map(p => [p.x,p.y])
const guard = (z, y = -.002) => [plate(STEEL,.010,[[z-.034,y],[z-.030,y-.034],[z+.028,y-.036],[z+.036,y],[z+.031,y],[z+.024,y-.031],[z-.026,y-.029],[z-.029,y]],{edge:.001}),
  plate(STEEL,.006,[[z-.006,y],[z-.002,y-.020],[z+.003,y-.020],[z+.002,y]],{edge:.001})]

function join(list) {
  const pos = [], nor = [], kind = [], index = []
  for (const [g,k] of list) {
    const at = pos.length/3, p = g.attributes.position, i0 = g.index
    pos.push(...p.array)
    nor.push(...g.attributes.normal.array)
    for (let i = 0; i < p.count; i++) { kind.push(k); if (!i0) index.push(at+i) }
    if (i0) for (const i of i0.array) index.push(at+i)
    g.dispose()
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('kind',new T.Float32BufferAttribute(kind,1))
  g.setIndex(index)
  g.computeBoundingSphere()
  return g
}

const pistolGrip = (kind, w = .030) => plate(kind,w,[[-.152,.006],[-.166,-.045],[-.178,-.094],[-.184,-.102],[-.216,-.094],[-.213,-.080],[-.200,-.035],[-.200,.006]],{edge:.007})
// A telescope over the bore: its middle at `y`, from z0 to z1.
const scope = (y, z0, z1, r, bell) => [rod(STEEL,0,y,z0+.05,z1-.07,r),rod(STEEL,0,y,z0,z0+.05,r*1.5),rod(STEEL,0,y,z1-.07,z1-.045,r,bell),rod(STEEL,0,y,z1-.045,z1,bell),
  rod(GLASS,0,y,z0-.0006,z0+.001,r*1.25),rod(GLASS,0,y,z1-.001,z1+.0006,bell*.88),
  rod(STEEL,0,y,(z0+z1)/2-.018,(z0+z1)/2+.018,r*1.35),bar(STEEL,[0,y,(z0+z1)/2],[0,y+r*2.5,(z0+z1)/2],r*.75),bar(STEEL,[0,y,(z0+z1)/2],[-r*2.5,y,(z0+z1)/2],r*.75),
  ...[z0+.075,z1-.095].flatMap(z => [rod(STEEL,0,y,z-.009,z+.009,r*1.32),block(STEEL,0,(y+.075)/2,z,.018,y-.075,.018)])]

const SHAPES = {
  ak:() => [
    plate(WALNUT,.036,[[-.198,.050],[-.45,.030],[-.458,.022],[-.450,-.088],[-.442,-.092],[-.290,-.012],[-.198,.004]],{edge:.008}),
    block(STEEL,0,-.030,-.452,.034,.112,.006),
    plate(STEEL,.036,[[-.200,.002],[.062,.002],[.062,.060],[-.200,.060]]),
    plate(STEEL,.030,[[-.196,.058],[.018,.058],[.018,.074],[.004,.084],[-.186,.084],[-.196,.076]],{edge:.006}),
    pistolGrip(WALNUT,.028),...guard(-.108),
    plate(STEEL,.026,[...curve([[.034,.010],[.042,-.060],[.066,-.130],[.098,-.178]]),...curve([[.046,-.206],[.012,-.150],[-.018,-.075],[-.028,.010]])],{edge:.003}),
    ...[.02,.045,.07].map((d,k) => plate(STEEL,.029,[[.000+k*.012,-.050-k*.038],[.040+k*.016,-.056-k*.038],[.041+k*.016,-.061-k*.038],[.001+k*.012,-.055-k*.038]],{edge:.001})),
    plate(WALNUT,.044,[[.062,.018],[.245,.024],[.245,.056],[.062,.056]],{edge:.009}),
    rod(WALNUT,0,.080,.072,.232,.0165),rod(STEEL,0,.080,.232,.335,.0085),block(STEEL,0,.068,.332,.020,.040,.026),
    rod(STEEL,0,.057,.06,.47,.0080),block(STEEL,0,.078,.052,.026,.022,.044),block(STEEL,0,.092,.036,.016,.010,.050),
    plate(STEEL,.014,[[.410,.050],[.440,.050],[.436,.104],[.416,.104]]),block(STEEL,.008,.104,.426,.004,.020,.012),block(STEEL,-.008,.104,.426,.004,.020,.012),
    rod(STEEL,0,.057,.468,.500,.0125,.0125),bar(STEEL,[0,.036,.10],[0,.036,.44],.0030),
    bar(BRIGHT,[-.016,.066,-.030],[-.044,.066,-.030],.0045),block(STEEL,-.0195,.034,-.110,.004,.012,.080,.001)],
  smg:() => [
    plate(POLYMER,.034,[[-.196,.066],[-.435,.056],[-.452,.048],[-.452,-.070],[-.436,-.070],[-.420,-.040],[-.330,.000],[-.196,.010]],{edge:.009,holes:[[[-.240,.024],[-.270,.022],[-.330,.018],[-.390,-.010],[-.415,-.020],[-.420,.030],[-.300,.044],[-.240,.046]]]}),
    plate(STEEL,.040,[[-.198,.014],[.080,.014],[.080,.062],[.066,.080],[-.180,.080],[-.198,.070]],{edge:.008}),
    pistolGrip(POLYMER,.032),plate(POLYMER,.036,[[-.198,.018],[-.050,.018],[-.050,-.002],[-.198,-.002]],{edge:.005}),...guard(-.108),
    plate(POLYMER,.048,[[.078,.014],[.226,.020],[.236,.030],[.236,.070],[.078,.074]],{edge:.012}),
    rod(STEEL,0,.088,.04,.262,.0105),rod(STEEL,0,.057,.23,.300,.0085),rod(STEEL,0,.057,.284,.302,.0115),
    plate(STEEL,.012,[[.240,.044],[.258,.044],[.258,.112],[.244,.112]]),[new T.TorusGeometry(.016,.0028,8,20).translate(0,.112,.250),STEEL],
    rod(STEEL,0,.098,-.150,-.118,.015),block(STEEL,0,.086,-.134,.020,.014,.030),
    plate(STEEL,.021,[...curve([[.036,.016],[.040,-.060],[.054,-.120],[.076,-.172]]),...curve([[.044,-.184],[.018,-.128],[.004,-.060],[.000,.016]])],{edge:.003}),
    bar(BRIGHT,[.012,.090,.150],[.040,.098,.150],.0045)],
  shotgun:() => [
    plate(WALNUT,.038,[[-.160,.058],[-.215,.046],[-.450,.034],[-.458,.026],[-.452,-.092],[-.444,-.096],[-.300,-.040],[-.232,-.030],[-.196,-.018],[-.160,.004]],{edge:.012}),
    block(POLYMER,0,-.032,-.456,.036,.124,.014,.004),
    plate(STEEL,.034,[[-.168,.006],[.060,.010],[.070,.022],[.070,.076],[.040,.084],[-.130,.084],[-.168,.060]],{edge:.006}),...guard(-.112,.006),
    rod(STEEL,0,.066,.06,.520,.0115),rod(STEEL,0,.066,.512,.522,.0128),rod(STEEL,0,.034,.06,.470,.0125),rod(STEEL,0,.034,.462,.480,.0140),
    rod(WALNUT,0,.036,.130,.285,.0235),...Array.from({length:9},(_,k) => rod(WALNUT,0,.036,.140+k*.016,.146+k*.016,.0252)),
    block(STEEL,0,.050,.455,.016,.040,.012),ball(BRASS,0,.082,.508,.0036),block(BRIGHT,-.0172,.052,-.040,.003,.022,.075,.001),
    ...[0,1,2,3].map(k => bar(BRASS,[.0205,.040,-.090+k*.026],[.0205,.070,-.090+k*.026],.0095)),...[0,1,2,3].map(k => bar(OLIVE,[.0205,.060,-.090+k*.026],[.0205,.094,-.090+k*.026],.0090))],
  kar:() => [
    plate(WALNUT,.040,[[.460,.030],[.460,.052],[-.110,.052],[-.170,.048],[-.225,.026],[-.300,.036],[-.450,.026],[-.458,.018],[-.452,-.098],[-.444,-.100],[-.300,-.050],[-.225,-.030],[-.190,-.040],[-.165,-.030],[-.140,.004],[-.060,-.004],[.040,-.002],[.080,.012]],{edge:.012}),
    block(STEEL,0,-.040,-.455,.038,.112,.008),block(STEEL,0,-.030,-.350,.042,.016,.040),
    rod(STEEL,0,.057,-.150,.070,.0165),rod(STEEL,0,.057,.06,.660,.0100,.0082),rod(STEEL,0,.057,.655,.672,.0100),
    rod(BRIGHT,0,.057,-.196,-.110,.0100),rod(STEEL,0,.057,-.215,-.190,.0125),
    bar(BRIGHT,[-.012,.057,-.105],[-.046,.034,-.108],.0052),ball(BRIGHT,-.052,.029,-.109,.0100),
    ...guard(-.098,-.002),plate(STEEL,.024,[[-.060,-.002],[.034,.000],[.030,-.014],[-.050,-.018]],{edge:.003}),
    plate(WALNUT,.030,[[.085,.056],[.330,.056],[.330,.070],[.085,.074]],{edge:.006}),
    rod(STEEL,0,.046,.322,.338,.0245),rod(STEEL,0,.046,.440,.462,.0220),plate(STEEL,.006,[[.628,.062],[.650,.062],[.645,.084],[.636,.084]],{edge:.001}),
    ...scope(.112,-.150,.130,.0125,.0185)],
  awm:() => [
    plate(OLIVE,.044,[[.330,.012],[.330,.046],[.060,.052],[-.130,.052],[-.190,.044],[-.215,.050],[-.445,.056],[-.452,.048],[-.452,-.080],[-.440,-.084],[-.330,-.058],[-.262,-.076],[-.216,-.096],[-.184,-.098],[-.170,-.066],[-.152,-.006],[-.060,-.004],[.060,-.004]],{edge:.012,holes:[[[-.212,.020],[-.205,-.030],[-.222,-.060],[-.262,-.040],[-.296,-.018],[-.292,.018],[-.250,.026]]]}),
    block(POLYMER,0,-.016,-.460,.042,.132,.022,.006),block(OLIVE,0,.072,-.350,.032,.030,.110,.008),
    plate(STEEL,.040,[[-.170,.044],[.080,.044],[.080,.072],[-.170,.072]],{edge:.008}),block(STEEL,0,.078,-.040,.022,.010,.190,.002),
    rod(STEEL,0,.057,.07,.700,.0140,.0115),rod(STEEL,0,.057,.692,.762,.0175),...[.706,.724,.742].map(z => block(POLYMER,0,.057,z,.0362,.010,.006,.001)),
    rod(BRIGHT,0,.057,-.232,-.160,.0110),bar(BRIGHT,[-.012,.057,-.150],[-.050,.030,-.154],.0058),ball(POLYMER,-.056,.026,-.155,.0125),
    ...guard(-.098,-.004),plate(POLYMER,.030,[[-.040,.000],[.050,.000],[.046,-.066],[-.034,-.062]],{edge:.004}),
    ...[-1,1].flatMap(s => [bar(STEEL,[s*.016,.020,.310],[s*.030,.008,.120],.0060),bar(STEEL,[s*.030,.008,.120],[s*.034,.004,.080],.0085)]),block(STEEL,0,.018,.316,.046,.022,.030),
    ...scope(.124,-.180,.170,.0160,.0270)],
  minigun:() => [
    rod(STEEL,0,.02,-.130,.020,.056),rod(BRIGHT,0,.02,.020,.034,.060,.046),rod(STEEL,0,.02,-.150,-.130,.040,.056),
    rod(OLIVE,.040,-.052,-.130,.030,.032),rod(BRIGHT,.040,-.052,.030,.038,.026),
    block(STEEL,0,.010,-.190,.040,.050,.100,.006),pistolGrip(POLYMER,.032),...guard(-.112,-.010),
    plate(STEEL,.018,[[-.120,.060],[-.120,.150],[.085,.150],[.085,.080],[.070,.080],[.070,.132],[-.104,.132],[-.104,.060]],{edge:.003}),rod(POLYMER,0,.145,-.080,.070,.0165),
    // The belt's box under his left hand, and the way it comes in.
    block(OLIVE,.128,-.105,-.060,.120,.170,.230,.006),block(STEEL,.128,-.014,-.060,.126,.014,.236,.003),block(BRASS,.128,-.105,.0565,.060,.040,.002,.0004),
    plate(BRASS,.050,[[-.085,-.010],[-.035,-.010],[-.035,.012],[-.085,.012]],{x:.105}),bar(STEEL,[.105,.002,-.060],[.040,.030,-.060],.020)],
  pistol:() => [
    plate(STEEL,.027,[[-.206,.044],[.010,.044],[.012,.066],[.004,.073],[-.196,.073],[-.206,.064]],{edge:.004}),
    plate(POLYMER,.025,[[-.196,.028],[-.010,.030],[-.004,.045],[-.200,.045]],{edge:.003}),
    plate(POLYMER,.031,[[-.142,.034],[-.160,-.010],[-.168,-.070],[-.172,-.080],[-.214,-.076],[-.208,-.040],[-.196,.010],[-.206,.034]],{edge:.007}),
    block(STEEL,0,-.080,-.194,.028,.010,.046),...guard(-.118,.032),rod(BRIGHT,0,.057,.006,.020,.0068),
    block(STEEL,0,.077,-.004,.004,.008,.008,.001),block(STEEL,0,.077,-.190,.018,.008,.010,.001),plate(STEEL,.007,[[-.206,.050],[-.220,.066],[-.214,.074],[-.202,.066]],{edge:.001}),
    ...Array.from({length:6},(_,k) => block(POLYMER,0,.059,-.196+k*.006,.0278,.020,.002,.0005))],
  deagle:() => [
    plate(BRIGHT,.032,[[-.208,.040],[.070,.040],[.070,.066],[.062,.082],[-.110,.082],[-.140,.078],[-.208,.074]],{edge:.006}),
    plate(BRIGHT,.029,[[-.200,.020],[.030,.024],[.040,.042],[-.204,.042]],{edge:.004}),
    plate(POLYMER,.035,[[-.138,.028],[-.156,-.014],[-.164,-.084],[-.168,-.094],[-.218,-.090],[-.212,-.044],[-.198,.006],[-.210,.030]],{edge:.008}),
    block(BRIGHT,0,-.094,-.194,.032,.010,.054),...guard(-.112,.024),rod(STEEL,0,.057,.066,.0755,.0098),rod(POLYMER,0,.057,.0750,.0760,.0064),
    block(STEEL,0,.087,.052,.005,.010,.014,.001),block(STEEL,0,.084,-.190,.022,.010,.012,.001),plate(STEEL,.008,[[-.206,.050],[-.226,.070],[-.218,.080],[-.202,.068]],{edge:.001}),
    ...Array.from({length:7},(_,k) => block(STEEL,0,.058,-.200+k*.007,.0328,.024,.0025,.0005))]
}
// The six barrels, about their own middle (0, .02).
const barrels = () => join([...Array.from({length:6},(_,k) => { const a = k*Math.PI/3; return rod(STEEL,.030*Math.cos(a),.030*Math.sin(a),.02,.600,.0088,.0082,12) }),
  rod(BRIGHT,0,0,.02,.050,.041),rod(BRIGHT,0,0,.270,.288,.042),rod(BRIGHT,0,0,.545,.565,.042),rod(STEEL,0,0,.02,.54,.012)])

const made = {}
// The shape of one of them, or null for the first rifle, which has a model.
export const shapeOf = id => SHAPES[id] ? made[id] ??= join(SHAPES[id]()) : null
export const barrelsOf = id => id === 'minigun' ? made.barrels ??= barrels() : null

/* A gun as it is seen, whoever holds it, or lying about: a mesh that can be
   made any of them. `first` {gun, steel}: the first rifle's shape and paint;
   `plain`: the paint of the rest. */
export function dressGun(mesh, id, first, plain) {
  if (mesh.userData.gun === id) return mesh
  mesh.userData.gun = id
  const shape = shapeOf(id)
  mesh.geometry = shape ?? first.gun
  mesh.material = shape ? plain : first.steel
  let turning = mesh.userData.barrels
  if (id === 'minigun' && !turning) {
    turning = mesh.userData.barrels = new T.Mesh(barrelsOf(id),plain)
    Object.assign(turning,{name:'Barrels',frustumCulled:false})
    turning.position.y = .02
    turning.userData.dynamic = true
    mesh.add(turning)
  }
  if (turning) turning.visible = id === 'minigun'
  return mesh
}
