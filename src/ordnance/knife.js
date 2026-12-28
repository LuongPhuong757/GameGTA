// The dagger, for when there is no round left, or for one who does not want
// to be heard. In his hand, a short press of the left button cuts; held, it is
// aimed, and let go it is thrown. It stays where it strikes till he comes for it, and there is
// never a second one, but one lost for good is made up for.
import * as T from 'three'
import {HARDY} from '../soldier/growth.js'
import {STEP} from './flight.js'
import {join} from './models.js'

// How long the button is held before it is to be thrown; the arm drawn back, the
// throw and the cut in seconds, and at what share of them it leaves the hand,
// or strikes.
export const HELD = .19, WIND = .16, FLING = .50, LET = .36, CUT = .42, STRIKES = .38
// Metres a second, how it sinks, and how far it still goes where it was aimed.
export const SPEED = 44, SINK = 9, RANGE = 45
// How far a cut reaches, and how far to the sides of where he looks.
export const REACH = 2.35, WIDE = 1.15
// What it does to a man (soldier/growth.js): a cut from before him, or one he does not
// see coming; thrown, by where it strikes.
export const HARM = {front:62,unseen:160*HARDY}, THROWN = {head:200,body:125,limb:62}
// How near he must come to have it back; when he has another one instead.
const NEAR = 1.6, FAR = 60, LONG = 45, HIGH = 2.1, LIFE = 6

// The blade along +Y, the hand round the origin.
export const dagger = () => join([
  [new T.CylinderGeometry(.0125,.0115,.112,10).scale(1,1,1.35),0],[new T.CylinderGeometry(.0145,.0145,.012,10).scale(1,1,1.3).translate(0,-.060,0),3],
  [new T.BoxGeometry(.016,.010,.066).translate(0,.060,0),3],
  [new T.CylinderGeometry(.021,.021,.115,4,1).scale(.24,1,1).translate(0,.122,0),13],[new T.CylinderGeometry(.0005,.021,.062,4,1).scale(.24,1,1).translate(0,.2105,0),13]])

// How to throw from `at` for it to pass through `to`.
export function loose(at, to) {
  const v = to.clone().sub(at), far = Math.max(.01,v.length())
  v.multiplyScalar(SPEED/far)
  v.y += SINK*Math.min(far,RANGE)/SPEED/2
  return v
}
export const thrown = (at, v) => ({p:at.clone(),v:v.clone(),way:v.clone().normalize(),t:0,spin:0,spent:false,rest:false,lost:false,prey:null})
/* One tick of its flight. `wall(o, d, most)`: {d, n} or null; `man(o, d, most)`:
   whom it meets, {d, ...} or null; `floor(p)`: how high the ground is under
   it, or null. */
const d = new T.Vector3()
export function glide(o, wall, man, floor) {
  o.prey = null
  if (o.rest || o.lost) return o
  if ((o.t += STEP) > LIFE) { o.lost = true; return o }
  d.copy(o.v).multiplyScalar(STEP).y -= SINK*STEP*STEP/2
  o.v.y -= (o.spent ? 14 : SINK)*STEP
  const most = d.length()
  d.divideScalar(most)
  const hit = wall(o.p,d,most+.03), prey = !o.spent && man(o.p,d,hit ? Math.min(hit.d,most) : most)
  if (prey) {
    // Out of him again, and down at his feet.
    o.p.addScaledVector(d,prey.d)
    o.prey = prey
    o.spent = true
    o.v.set(-d.x*.7,1.4,-d.z*.7)
    return o
  }
  if (!hit) { o.p.addScaledVector(d,most); if (!o.spent) o.way.copy(d); return o }
  o.p.addScaledVector(d,Math.max(0,hit.d-.02))
  const level = floor(o.p)
  if (level === null) { o.lost = true; return o }
  if (hit.n.y > .6 || !o.spent && o.p.y-level < HIGH) {
    o.rest = true
    // It sticks in what it was thrown at; fallen, it lies flat.
    o.lies = o.spent
    if (o.lies) o.p.y = hit.d >= 0 ? Math.max(o.p.y,level+.02) : level+.02
    else if (hit.n.y > .6 && o.way.y > -.5) o.way.setY(-.5).normalize()
    return o
  }
  // Too high up to be reached: it falls.
  o.spent = true
  o.v.addScaledVector(hit.n,-o.v.dot(hit.n)).multiplyScalar(.12).addScaledVector(hit.n,1.1)
  return o
}
// It has come loose: what it was in has gone.
export function drop(o) { Object.assign(o,{rest:false,spent:true,t:0}); o.v.set(0,0,0); return o }

const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
// Whether he does not see it coming: he is after no one, he is stunned, or
// his back is turned to `from`.
export function unaware(man, from) {
  const p = man.march.position, x = from.x-p.x, z = from.z-p.z, l = Math.hypot(x,z) || 1
  return !!man.calm || man.daze > 0 || (-Math.sin(man.yaw)*x-Math.cos(man.yaw)*z)/l < -.25
}
// The man a cut would strike from `at`, looking along `yaw`: the nearest,
// those straight ahead first; null if there is none.
export function within(men, at, yaw, open = () => true, reach = REACH) {
  let best = null, least = Infinity
  for (const man of men) {
    if (!man.on || man.dead || man.safe) continue
    const p = man.march.position, x = p.x-at.x, z = p.z-at.z, l = Math.hypot(x,z)
    if (l > reach || Math.abs(p.y-at.y) > 1.4) continue
    const off = l < .7 ? 0 : Math.abs(wrap(Math.atan2(-x,-z)-yaw))
    if (off > WIDE || l+off >= least || !open(p)) continue
    best = man; least = l+off
  }
  return best
}

// The blade in the hand of a figure posed for it (soldier/rig.js), in its own frame.
const cock = new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.30), palm = new T.Vector3(), turned = new T.Quaternion(), one = new T.Vector3(1,1,1)
export function inHand(mesh, out) {
  mesh.matrix.compose(palm.copy(out.spots[out.palm]).add(out.reach),turned.copy(out.grip).multiply(cock),one)
  mesh.matrixWorldNeedsUpdate = true
}

/* `free()`: whether it is in his hand to be used; `origin()`: where a throw
   leaves the hand; `gone()`, `back()`: it has been thrown, or is his again. */
export function createKnife({ctx, motor, lens, arms, figure, foes, battle, player, say, loud, material, trace, origin, free, gone = () => {}, back = () => {}, away = () => false}) {
  const mesh = (name, parent) => {
    const o = new T.Mesh(shape,material)
    Object.assign(o,{name,matrixAutoUpdate:false,frustumCulled:false,visible:false})
    o.userData.dynamic = true
    parent.add(o)
    return o
  }
  const shape = dagger(), hand = mesh('Dagger',figure.root), others = []
  const out = mesh('Dagger thrown',ctx.scene)
  const a = new T.Vector3(), b = new T.Vector3(), side = new T.Vector3(), up = new T.Vector3(0,1,0), q = new T.Quaternion(), r = new T.Quaternion(), big = new T.Vector3(1.35,1.35,1.35)
  let asked = false, since = 0, rest = 0, check = 0, off = false
  const knife = {slash:-1,wind:0,held:false,fling:-1,flying:null,told:null,
    get home() { return !knife.flying },
    get busy() { return knife.slash >= 0 || knife.held || knife.fling >= 0 },
    get far() { return knife.flying ? knife.flying.p.distanceTo(motor.position) : 0 },
    ready,steady,step,show,reset,seen,ease}
  const chest = p => b.copy(p).setY(p.y+1.1)
  const open = p => { const from = a.copy(motor.position).setY(motor.position.y+1.1), l = chest(p).distanceTo(from); return l < .5 || motor.geo.cast(from,b,.03,false) > l-.45 }
  const news = (head, line = '', time = 1.6) => { battle.news = {head,line,time} }
  function begin() {
    knife.slash = 0
    say('slash')
  }
  function harm(man, damage, part, at, way) {
    const prey = {man,part,damage,at}
    battle.hit(prey,foes.wound(prey,way))
    if (man.dead || part === 'plate') return
    man.flinch = Math.max(man.flinch,.75)
    man.jolt = 9
  }
  function strike() {
    const man = within(foes.men,motor.position,lens.yaw,open)
    if (!man) return
    const p = man.march.position, way = new T.Vector3().subVectors(p,motor.position).setY(0).normalize()
    say('stab')
    lens.kick(.004,(Math.random()-.5)*.008)
    // From before him a shield takes the cut.
    const shut = man.plate > 0 && !(man.daze > .2) && -way.x*Math.sin(man.yaw)-way.z*Math.cos(man.yaw) < -.3
    harm(man,!shut && unaware(man,motor.position) ? HARM.unseen/(man.lord ? HARDY : 1) : HARM.front,shut ? 'plate' : 'body',p.clone().setY(p.y+1.2),way)
  }
  function release() {
    const from = origin().clone(), to = a.copy(arms.point)
    // At arm's length: straight ahead.
    if (to.distanceTo(from) < 1.5) to.copy(from).addScaledVector(b.set(0,0,-1).applyQuaternion(ctx.camera.quaternion),4)
    const v = loose(from,to)
    knife.flying = thrown(from,v)
    knife.told?.({kind:'knife',p:from.toArray(),v:v.toArray()})
    say('toss')
  }
  // Before the pose. Hands back the input for the rest of what he holds.
  function ready(dt, input) {
    const now = !!input.trigger, can = free()
    if (knife.slash >= 0) {
      const was = knife.slash
      knife.slash += dt/CUT
      if (was < STRIKES && knife.slash >= STRIKES) strike()
      if (knife.slash >= 1) knife.slash = -1
    } else if (knife.fling >= 0) {
      const was = knife.fling
      knife.fling += dt/FLING
      if (was < LET && knife.fling >= LET) release()
      if (knife.fling >= 1) { knife.fling = -1; gone() }
    } else if (!can) { knife.held = false; knife.wind = 0; asked = false; return input }
    else if (knife.held && input.sights) { knife.held = false; knife.wind = 0; off = true }
    else if (now) {
      since = asked ? since+dt : 0
      if (since >= HELD && !off) { if (!knife.held) say('draw'); knife.held = true; knife.wind = Math.min(1,knife.wind+dt/WIND) }
    } else if (knife.held) { if ((knife.wind = Math.min(1,knife.wind+dt/WIND)) >= 1) { knife.held = false; knife.wind = 0; knife.fling = 0 } }
    else if (asked && !off) begin()
    asked = now
    if (!now) off = false
    return knife.busy ? {...input,trigger:0,sights:0,run:knife.held ? 0 : input.run} : input
  }
  function steady(pose) {
    pose.slash = knife.slash
    if (knife.held) pose.wind = T.MathUtils.smoothstep(knife.wind,0,1)
    if (knife.fling >= 0) pose.fling = knife.fling
  }
  // A little wider than the blade, for a throw at someone who moves.
  function meet(o, d, most) {
    const straight = foes.meet(o,d,most)
    if (straight) return straight
    side.crossVectors(d,up).normalize()
    for (const s of [-.14,.14]) { const prey = foes.meet(b.copy(o).addScaledVector(side,s),d,most); if (prey) return prey }
    return null
  }
  const floor = p => { const y = motor.feet.below(p.x,p.y+.15,p.z,60)?.y; return y === undefined || y < -21.5 ? motor.street(p.x,p.z) === -Infinity ? null : y ?? -19.2 : y }
  const home = () => { knife.flying = null; out.visible = false }
  function step(dt) {
    rest = Math.min(rest+dt,STEP*4)
    while (rest >= STEP-1e-6) {
      rest -= STEP
      const o = knife.flying
      if (o && !o.rest && !o.lost) {
        glide(o,trace,meet,floor)
        if (o.prey) { const {man,part,damage,at} = o.prey; loud('stab',o.p,70); harm(man,unaware(man,motor.position) && part !== 'limb' ? HARM.unseen/(man.lord ? HARDY : 1) : THROWN[part] ?? damage,part,at,o.way.clone()) }
        else if (o.rest || o.lost) loud(o.lost ? 'toss' : 'stuck',o.p,60)
      }
      for (const m of others) if (!m.o.rest && !m.o.lost) glide(m.o,trace,meet,floor); else m.age += STEP
    }
    for (const m of others) { place(m.mesh,m.o,dt); if (m.age > 4 || m.o.lost) m.mesh.visible = false }
    const o = knife.flying
    if (!o) return
    place(out,o,dt)
    if (!o.rest && !o.lost) return
    o.age = (o.age ?? 0)+dt
    // What it was in may have driven off.
    if (!o.lies && (check += dt) > .3) { check = 0; if (!trace(a.copy(o.p).addScaledVector(o.way,-.15),o.way,.45)) drop(o) }
    const p = motor.position
    if (o.lost || o.age > LONG || o.p.distanceTo(p) > FAR) { home(); if (!player.down) news('Bạn rút con dao dự phòng','',1.6); back(); return }
    if (player.down || away() || Math.hypot(o.p.x-p.x,o.p.z-p.z) > NEAR || o.p.y-p.y > HIGH+.6 || p.y-o.p.y > 1.2) return
    home()
    say('draw')
    news('Đã nhặt lại dao','',1.1)
    back()
  }
  // Blade first when it strikes, turning over in the air.
  function place(mesh, o, dt) {
    if (!o.rest) o.spin += dt*(o.spent ? 11 : 26)
    q.setFromUnitVectors(up,o.lies ? a.set(o.way.x,.02,o.way.z).normalize() : o.way)
    if (!o.rest) q.multiply(r.setFromAxisAngle(a.set(1,0,0),-o.spin))
    mesh.matrix.compose(b.copy(o.p).addScaledVector(o.way,o.rest && !o.lies ? -.13 : 0),q,big)
    mesh.matrixWorldNeedsUpdate = true
    mesh.visible = !o.lost
  }
  function show(pose, seen) {
    hand.visible = seen && knife.home && knife.fling < LET
    if (hand.visible) inHand(hand,pose)
  }
  // One a teammate threw: only to be looked at.
  function seen({p, v}) {
    let m = others.find(m => !m.mesh.visible)
    if (!m) { if (others.length >= 3) return; others.push(m = {mesh:mesh('Dagger of a teammate',ctx.scene)}) }
    m.o = thrown(a.fromArray(p),b.fromArray(v))
    m.age = 0
    place(m.mesh,m.o,0)
    loud('toss',m.o.p,60)
  }
  function ease() { Object.assign(knife,{slash:-1,wind:0,held:false,fling:-1}); asked = off = hand.visible = false; since = 0 }
  function reset() {
    ease()
    home()
    for (const m of others) m.mesh.visible = false
  }
  return knife
}
