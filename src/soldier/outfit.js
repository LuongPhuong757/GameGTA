// What a player wears besides his kit, chosen by himself (../squad/looks.js):
// a hat, something on his face, something on his back. Made here of plain
// solids, in the place where they are on the body at rest, and moved by its
// bones: all on the head is one shape, all on the back another, so that a
// player costs two draws more at the most.
import * as T from 'three'
import {join} from '../ordnance/models.js'
import {soldierPaint} from './paint.js'

// The stuff of each part (paint.js, PLAIN and TEAM): 0 polymer, 3 bright
// steel, 4 olive, 5 glass; 8 cloth of his own colour, 9 darker, 10 black
// cloth, 11 checked, 12 the plate with his number; 13 cloth of the uniform, 14 darker.
// His own colour is a mark on it only: a band, a lid, a flap.
const OWN = 8, DARK = 9, BLACK = 10, CHECK = 11, PLATE = 12, CLOTH = 13, SHADE = 14
const box = (x, y, z, w, h, d) => new T.BoxGeometry(w,h,d).translate(x,y,z)
// A box with round edges, as filled cloth has.
function puff(x, y, z, w, h, d, r = .03) {
  const g = new T.BoxGeometry(w,h,d,4,4,4), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3()
  const half = new T.Vector3(w/2-r,h/2-r,d/2-r)
  // The rows next to an edge lie on its rounding.
  const row = (a, whole, inner) => Math.abs(Math.abs(a)-whole/4) < 1e-6 ? Math.sign(a)*(inner+r*.45) : a
  for (let i = 0; i < p.count; i++) {
    v.set(row(p.getX(i),w,half.x),row(p.getY(i),h,half.y),row(p.getZ(i),d,half.z))
    c.copy(v).clamp(half.clone().negate(),half)
    v.sub(c).normalize()
    n.setXYZ(i,v.x,v.y,v.z)
    v.multiplyScalar(r).add(c)
    p.setXYZ(i,v.x+x,v.y+y,v.z+z)
  }
  return g
}
// Rings one over another round the head or the neck: [y, across, along, z].
function loft(rings, n = 24, from = 0, all = Math.PI*2) {
  const pos = [], index = [], g = new T.BufferGeometry()
  for (const [y,a,b,z] of rings) for (let i = 0; i <= n; i++) { const t = from+all*i/n; pos.push(MID+a*Math.sin(t),y,z+b*Math.cos(t)) }
  for (let k = 0; k+1 < rings.length; k++) for (let i = 0; i < n; i++) { const p = k*(n+1)+i, q = p+n+1; index.push(p,p+1,q,p+1,q+1,q) }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(index)
  g.computeVertexNormals()
  // One smooth way round where the ring closes.
  const v = g.attributes.normal
  if (all > 6.28) for (let k = 0; k < rings.length; k++) { const p = k*(n+1), q = p+n, s = new T.Vector3(v.getX(p)+v.getX(q),v.getY(p)+v.getY(q),v.getZ(p)+v.getZ(q)).normalize(); v.setXYZ(p,s.x,s.y,s.z); v.setXYZ(q,s.x,s.y,s.z) }
  return g
}
// The head at rest: its middle, and half its width and length over the ears.
const MID = -.005, Z = .054, A = .092, B = .112
const rod = (a, b, r, r1 = r, n = 8) => {
  const u = new T.Vector3(...a), v = new T.Vector3(...b), l = u.distanceTo(v)
  return new T.CylinderGeometry(r1,r,l,n).translate(0,l/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().sub(u).normalize())).translate(u.x,u.y,u.z)
}
// Two ends of a knot, hanging down behind.
const ends = (y, z, stuff, long = .15) => [[puff(MID,y,z-.006,.045,.040,.034,.014),stuff],
  ...[-1,1].map(s => [box(0,-long/2,0,.034,long,.007).rotateZ(s*.24).rotateX(.20).translate(MID+s*.012,y-.012,z-.012),stuff])]

const HEAD = [null,
  // A beret, drawn down over the right ear.
  () => [[loft([[1.758,A+.003,B+.003,Z],[1.786,A+.002,B+.002,Z]]),OWN],
    [loft([[1.782,A,B,Z],[1.797,.108,.122,Z-.006],[1.815,.116,.128,Z-.012],[1.833,.106,.116,Z-.014],[1.845,.072,.080,Z-.014],[1.849,.001,.001,Z-.014]]).applyMatrix4(new T.Matrix4().makeTranslation(-.016,1.800,0).multiply(new T.Matrix4().makeRotationZ(.25)).multiply(new T.Matrix4().makeTranslation(0,-1.788,0))),SHADE],
    [box(MID+.036,1.790,Z+B-.004,.026,.032,.010).rotateY(0),3]],
  // The soft hat with a brim all round, of the south's old fighters.
  () => [[loft([[1.772,A+.004,B+.004,Z],[1.815,A+.002,B+.002,Z],[1.852,.086,.104,Z],[1.866,.070,.086,Z],[1.868,.001,.001,Z]]),CLOTH],
    [loft([[1.774,A+.007,B+.007,Z],[1.796,A+.006,B+.006,Z]]),OWN],
    [loft([[1.778,A+.002,B+.002,Z],[1.770,.128,.148,Z],[1.752,.166,.186,Z]],30),CLOTH]],
  // A cap with a peak.
  () => [[loft([[1.764,A+.003,B+.003,Z],[1.806,A,B,Z],[1.842,.076,.092,Z],[1.862,.044,.054,Z],[1.868,.001,.001,Z]]),CLOTH],
    [new T.CylinderGeometry(.100,.106,.008,20,1,false,-1.12,2.24).scale(.86,1,1.10).rotateX(.20).translate(MID,1.762,Z+.075),OWN],
    [new T.SphereGeometry(.009,8,6).translate(MID,1.869,Z),DARK]],
  // A band tied behind.
  () => [[loft([[1.752,A+.003,B+.003,Z],[1.770,A+.007,B+.007,Z],[1.792,A+.002,B+.001,Z]]),OWN],...ends(1.768,Z-B-.004,OWN,.21)]]
const FACE = [null,
  // Dark glasses.
  () => [...[-1,1].map(s => [new T.CylinderGeometry(.030,.026,.008,14).rotateX(Math.PI/2).scale(1.12,.86,1).rotateY(s*.26).translate(MID+s*.036,1.702,.171),5]),
    [box(MID,1.712,.176,.030,.007,.008),0],...[-1,1].map(s => [rod([MID+s*.070,1.712,.162],[MID+s*.092,1.712,.046],.0035),0])],
  // Goggles, their strap round the head.
  () => [[loft([[1.692,A+.003,B+.004,Z],[1.722,A+.003,B+.004,Z]],24,.72,Math.PI*2-1.44),OWN],
    [loft([[1.672,.080,.124,Z],[1.676,.086,.132,Z],[1.734,.086,.130,Z],[1.738,.080,.122,Z]],14,-.80,1.60),0],
    [loft([[1.682,.0865,.1335,Z],[1.727,.0865,.1325,Z]],14,-.62,1.24),5]],
  // The checked scarf, up over the mouth.
  () => [[loft([[1.670,.091,.120,Z],[1.652,.095,.127,Z],[1.620,.093,.122,Z-.006],[1.590,.098,.114,.040],[1.556,.114,.114,.026],[1.526,.130,.118,.018],[1.508,.124,.112,.016]],28),CHECK],...ends(1.585,-.074,CHECK,.18)]]
// `z`: how much further back it sits, over a vest.
const BACK = [null,
  // A pack: its bag, the lid, a pocket each side, and the roll under the lid.
  z => [[puff(0,1.265,-.235-z,.310,.370,.180,.045),CLOTH],[puff(0,1.440,-.232-z,.316,.070,.200,.032),OWN],
    ...[-1,1].map(s => [puff(s*.172,1.200,-.225-z,.060,.180,.120,.022),SHADE]),
    [new T.CylinderGeometry(.052,.052,.330,14).rotateZ(Math.PI/2).translate(0,1.525,-.200-z),4],...[-.10,.10].map(x => [new T.TorusGeometry(.054,.007,6,14).rotateY(Math.PI/2).translate(x,1.525,-.200-z),BLACK]),
    [box(0,1.262,-.327-z,.150,.180,.006),PLATE],...[-.10,.10].map(x => [box(x,1.385,-.326-z,.022,.120,.010),BLACK]),...straps(z)],
  // A radio, its case, the handset and a long aerial with a small flag.
  z => [[puff(0,1.270,-.205-z,.270,.330,.120,.022),4],[puff(0,1.300,-.236-z,.276,.150,.070,.020),OWN],[box(0,1.446,-.205-z,.240,.022,.100),0],
    ...[-.07,-.02].map(x => [new T.CylinderGeometry(.013,.015,.024,10).translate(x,1.466,-.200-z),0]),[puff(-.152,1.360,-.200-z,.036,.170,.045,.014),0],
    [rod([.095,1.45,-.205-z],[.118,2.13,-.265-z],.0055,.0025),0],[flag(z),OWN],
    [box(0,1.262,-.274-z,.140,.180,.006),PLATE],...straps(z)]]
// Over the shoulders and down the chest.
function straps(z) {
  return [-1,1].flatMap(s => {
    const x = s*.112, way = [[1.470,-.130-z],[1.522,-.080],[1.535,-.010],[1.505,.090+z*.6],[1.420,.160+z],[1.300,.182+z],[1.200,.176+z],[1.110,.120+z]]
    return way.slice(1).map(([y,d],k) => { const [y0,d0] = way[k], l = Math.hypot(y-y0,d-d0)+.014; return [box(0,0,0,.046,.012,l).rotateX(Math.atan2(y0-y,d-d0)).translate(x,(y+y0)/2,(d+d0)/2),BLACK] })
  })
}
function flag(z) {
  const g = new T.BufferGeometry(), p = [.1165,2.09,-.261-z, .1125,1.97,-.250-z, .1145,2.03,-.45-z]
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex([0,1,2])
  g.computeVertexNormals()
  return g
}

// Each made once, for all who wear it.
const made = new Map()
function shape(key, parts) {
  let g = made.get(key)
  if (!g) {
    g = join(parts())
    g.setAttribute('kind',g.attributes.part)
    g.deleteAttribute('part')
    g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
    g.boundingSphere = new T.Sphere(new T.Vector3(0,1.5,0),1.2)
    made.set(key,g)
  }
  return g
}

/* For one figure: `body`, his mesh, and `rig`, whose bones carry it. `wear`:
   what he chose, {hue, id, head, face, back}; `fit`: the vest and the helmet
   he has on, by level: a hat gives way to a helmet, a pack sits over a vest. */
export function createOutfit(ctx, kit, body, rig) {
  const {uniforms} = body.material, paint = soldierPaint(ctx,kit,false,false,'team')
  Object.assign(paint.uniforms,{team:uniforms.team,flash:uniforms.flash,drench:uniforms.drench})
  paint.name = 'Outfit'
  const on = (name, bone) => {
    const mesh = Object.assign(new T.Mesh(undefined,paint),{name,matrixAutoUpdate:false,frustumCulled:false,visible:false})
    // The bone's own matrix, whoever moves it: the pose or the fall.
    mesh.matrix = rig.out.matrices[rig.id[bone]]
    mesh.userData.dynamic = true
    body.add(mesh)
    return mesh
  }
  const top = on('Outfit head','head'), rear = on('Outfit back','spine_03'), colour = new T.Color()
  let look = null, vest = -1, helmet = -1
  const past = new T.Matrix4(), step = new T.Matrix4().makeTranslation(0,0,-.25)
  function set(mesh, key, parts) {
    mesh.visible = !!parts
    if (parts) mesh.geometry = shape(key,parts)
  }
  function dress() {
    if (!look) return
    const hat = helmet ? null : HEAD[look.head], face = FACE[look.face], back = BACK[look.back], far = vest ? .045 : 0
    set(top,'h'+(hat ? look.head : 0)+look.face,hat || face ? () => [...hat?.() ?? [],...face?.() ?? []] : null)
    set(rear,'b'+look.back+(vest ? 'v' : ''),back ? () => back(far) : null)
  }
  return {top,rear,paint,
    // A gun slung on his back lies over what is there: its place, moved out.
    over(matrix) { if (rear.visible) matrix.premultiply(past.copy(rear.matrix).invert()).premultiply(step).premultiply(rear.matrix) },
    wear(l) { look = l; colour.setStyle(l.hue,T.LinearSRGBColorSpace); uniforms.team.value.set(colour.r,colour.g,colour.b,l.id); dress() },
    fit(v, h) { v = v ? 1 : 0; h = h ? 1 : 0; if (v === vest && h === helmet) return; vest = v; helmet = h; dress() },
    dispose() { paint.dispose() }}
}
