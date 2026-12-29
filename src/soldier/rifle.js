// The gun in his hands, whichever it is (ordnance/guns.js): when it fires,
// where its rounds go, its kick, its magazine and what the picture needs to
// know of it (`arms`).
import {MathUtils,Vector3} from 'three'
import {GUNS,reaches} from '../ordnance/guns.js'
import {trial} from './trial.js'
import {HALF,OUT,gunOf,newLow,pivotOf} from './stance.js'

const ROUNDS = GUNS.rifle.size
// How far out a round goes, and how long he keeps the rifle up after it.
const REACH = 420, STAY = 1.7
const {clamp} = MathUtils

export const newArms = () => ({ready:false,sights:false,sightsNow:0,rounds:ROUNDS,size:ROUNDS,reload:-1,kick:0,spread:.01,tuck:0,shots:0,
  // `slot`: the gun's own count (ordnance/guns.js); `scoped`: his eye is at
  // the scope, which brings things `power` times closer; `breath` 1 to 0.
  gun:GUNS.rifle,slot:null,slow:1,spin:0,scoped:false,power:4,breath:1,held:false,busy:0,shaky:0,
  // How he stands, and leans (stance.js).
  low:newLow(),
  point:new Vector3(),far:REACH,
  // `shut`: something right before the barrel stops the round short.
  shut:false})

export function createRifle(ctx, arms, sound = () => {}) {
  const {camera} = ctx
  let motor, lens, marks, foes = null, struck = null, wall = null, wait = 0, since = 9, burst = 0, held = false, let1 = false, pull = 0, port = 0
  const eye = new Vector3(), way = new Vector3(), a = new Vector3(), b = new Vector3(), at = new Vector3(), n = new Vector3()
  const x = new Vector3(), y = new Vector3(), p1 = new Vector3(), p2 = new Vector3(), from = new Vector3(), muzzle = new Vector3(), side = new Vector3()

  // How far it is free from `o` along `d`: the city's solids, the cars and
  // the street, which is no solid of the city's.
  function free(o, d, most) {
    let end = most, street = false
    if (d.y < -1e-4) {
      const level = motor.street(motor.position.x,motor.position.z)
      let t = (o.y-(level === -Infinity ? -22.2 : level))/-d.y
      // Out over the river there is no street: on down to the water.
      if (t > 0 && t < end && level !== -Infinity && motor.street(o.x+d.x*t,o.z+d.z*t) === -Infinity) t = (o.y+22.2)/-d.y
      if (t > 0 && t < end) { end = t; street = true }
    }
    for (let s = 0; s < end; s += 48) {
      const length = Math.min(48,end-s)
      a.copy(o).addScaledVector(d,s)
      const f = motor.geo.cast(a,b.copy(a).addScaledVector(d,length),.012,false)
      if (f < length-1e-4) return {d:s+f,street:false}
    }
    return {d:end,street}
  }
  // What a line meets within `most` metres: {d, n}, or null (ordnance/).
  function trace(o, d, most) {
    const met = free(o,d,most)
    if (met.d >= most-1e-4) return null
    return {d:met.d,n:(met.street ? n.set(0,1,0) : facing(o,d)).clone()}
  }
  // What the middle of the picture is on, past the soldier himself.
  function aim() {
    way.set(0,0,-1).applyQuaternion(camera.quaternion)
    const skip = Math.max(.3,lens.arm+.25)
    eye.copy(camera.position).addScaledVector(way,skip)
    arms.far = free(eye,way,REACH).d
    const prey = foes?.meet(eye,way,arms.far)
    arms.on = !!prey
    if (prey) arms.far = prey.d
    arms.point.copy(eye).addScaledVector(way,Math.max(arms.far,1.5))
    return arms.point
  }
  // Which way the surface at `at` faces: two rounds beside the first tell.
  function facing(o, d) {
    x.crossVectors(d,Math.abs(d.y) > .9 ? side.set(1,0,0) : side.set(0,1,0)).normalize()
    y.crossVectors(x,d)
    const e = .025, near = free(o,d,REACH).d
    const f1 = free(p1.copy(o).addScaledVector(x,e),d,near+1).d, f2 = free(p2.copy(o).addScaledVector(y,e),d,near+1).d
    if (Math.abs(f1-near) > .25 || Math.abs(f2-near) > .25) return n.copy(d).negate()
    a.copy(x).multiplyScalar(e).addScaledVector(d,f1-near)
    b.copy(y).multiplyScalar(e).addScaledVector(d,f2-near)
    n.crossVectors(a,b).normalize()
    if (n.dot(d) > 0) n.negate()
    // Built things are square: a wall is upright, a floor is level.
    if (Math.abs(n.y) < .12) n.setY(0).normalize()
    else if (n.y > .97) n.set(0,1,0)
    return n
  }

  // Leaning out, his eye is past the corner before the barrel is: where the
  // eye sees, the round goes, as long as he could lean that far. `o`: the
  // point abreast of him from which the eye looks.
  const LEANT = .3
  function round(o) {
    const {low} = arms
    if (!low || Math.abs(low.lean) < LEANT) return false
    a.copy(motor.position).y += pivotOf(low)
    a.x += Math.cos(lens.yaw)*OUT*low.lean
    a.z -= Math.sin(lens.yaw)*OUT*low.lean
    const far = a.distanceTo(o)
    return far < 1.1 && motor.geo.cast(a,b.copy(o),.02,false) > far-.02
  }
  // Whether a round fired now would stop short of what the middle is on.
  function shut(gun) {
    if (!arms.ready || arms.up < .82 || arms.reload >= 0) return false
    muzzle.fromArray(arms.gun.muzzle).applyMatrix4(gun)
    const far = way.subVectors(arms.point,muzzle).length()
    if (far < 1.5 || free(muzzle,way.normalize(),Math.min(far,3.2)).d >= Math.min(far-.35,3.2)-1e-4) return false
    from.copy(camera.position).addScaledVector(way.set(0,0,-1).applyQuaternion(camera.quaternion),Math.max(.3,lens.arm+.25))
    return !round(from)
  }

  // One round, or one of a shell's many; `k` which of them.
  function one(gun, k) {
    const spec = arms.gun
    // From the eye, a little off the middle; then from the muzzle to there.
    way.set(0,0,-1).applyQuaternion(camera.quaternion)
    x.set(1,0,0).applyQuaternion(camera.quaternion)
    y.set(0,1,0).applyQuaternion(camera.quaternion)
    const r = (arms.spread+(spec.scatter ?? 0))*Math.sqrt(Math.random()), turn = Math.random()*6.2832
    way.addScaledVector(x,r*Math.cos(turn)).addScaledVector(y,r*Math.sin(turn)).normalize()
    from.copy(camera.position).addScaledVector(way,arms.scoped ? .3 : Math.max(.3,lens.arm+.25))
    let met = free(from,way,REACH)
    let prey = foes?.meet(from,way,met.d)
    at.copy(from).addScaledVector(way,prey?.d ?? met.d)
    muzzle.fromArray(spec.muzzle).applyMatrix4(gun)
    const d = side.clone().subVectors(at,muzzle), far = d.length()
    d.normalize()
    const own = free(muzzle,d,far+.5)
    if (own.d < far-.35 && round(from)) muzzle.copy(from)
    else if (own.d < far-.35) { from.copy(muzzle); way.copy(d); met = own; prey = foes?.meet(muzzle,d,own.d); at.copy(muzzle).addScaledVector(d,prey?.d ?? own.d) }
    marks.shot(muzzle,at)
    if (prey) {
      prey.damage *= spec.power*reaches(spec,prey.d)
      marks.hit(at,n.copy(way).negate(),{small:true})
      struck?.(prey,foes.wound(prey,way))
    } else if (met.d < REACH-1) {
      const wet = met.street && motor.street(at.x,at.z) === -Infinity
      const normal = met.street ? n.set(0,1,0) : facing(from,way)
      // A car or a drum: sparks, but no hole left hanging where it stood.
      const metal = !met.street && wall?.(at,spec.power*reaches(spec,met.d))
      marks.hit(at,normal,{soft:wet,metal})
      if (!k) sound('strike',clamp(1-far/60,0,1))
    }
  }
  function fire(gun) {
    const spec = arms.gun
    if (!trial.endless) arms.rounds--
    arms.shots++
    since = 0
    burst++
    for (let k = 0; k < (spec.pellets ?? 1); k++) one(gun,k)
    sound('shot',spec.voice)
    // A gun worked by hand throws its case out only then.
    if (spec.pump) { port = spec.pump; arms.busy = spec.rate } else eject(gun)
    arms.kick = 1
    const first = burst < 4 ? .8 : 1, calm = (arms.sights ? .72 : 1)*(1-.18*arms.low.crouch-.22*arms.low.prone)*spec.kick*(arms.scoped ? .45 : 1)
    lens.kick((.0068+Math.random()*.0028)*first*calm,(Math.random()-.46)*.0060*calm)
  }
  // Out of the port on the right, a hand's breadth over the magazine.
  function eject(gun) {
    a.set(-.03,.055,-.09).applyMatrix4(gun)
    b.set(-1,.55,-.25).transformDirection(gun).multiplyScalar(2.1+Math.random()*.9).add(motor.velocity)
    marks.brass(a,b,motor.position.y)
    if (Math.random() < .4) sound('brass')
  }

  /* One tick, once the rifle has been posed: `gun` its place in the world,
     `mag` its magazine's. */
  function step(dt, input, gun, mag) {
    const spec = arms.gun
    wait -= dt
    since += dt
    pull -= dt
    arms.busy = Math.max(0,arms.busy-dt)
    if (port > 0 && (port -= dt) <= 0) { sound('bolt',spec.pellets ? 1 : 0); eject(gun) }
    const down = !!input.trigger, swim = motor.action.mode === 'swim'
    if (down && !held && arms.rounds < 1 && arms.reload < 0) { sound('dry'); reload() }
    if (!down) burst = 0
    // The barrel has to be up before a round leaves it.
    const up = arms.up > .82
    // One round for each press, however short, whatever the gun. One a little
    // early still counts, and a click with the gun down brings it up first.
    if (down && !held) pull = up || arms.reload >= 0 ? .18 : .8
    held = down
    if (spec.spin) {
      const was = arms.spin
      arms.spin = clamp(arms.spin+(down && up && !swim && arms.reload < 0 && arms.rounds > 0 ? dt/spec.spin : -dt/.9),0,1)
      if (arms.spin > 0 && Math.floor(arms.spin*6) !== Math.floor(was*6)) sound('spin',arms.spin)
    } else arms.spin = 0
    while ((spec.auto && down || !spec.spin && pull > 0) && up && !swim && arms.reload < 0 && arms.rounds > 0 && wait <= 0 && (!spec.spin || arms.spin >= 1)) {
      fire(gun)
      pull = 0
      wait = Math.max(wait,-dt)+spec.rate
    }
    if (arms.reload >= 0) {
      const was = arms.reload
      arms.reload += dt/spec.reload
      if (was < .30 && arms.reload >= .30 && spec.id === 'rifle') marks.letGo(mag,motor.velocity,motor.position.y)
      if (was < .74 && arms.reload >= .74) fill()
      if (arms.reload >= 1 || swim) arms.reload = -1
    } else if (arms.rounds < 1 && since > .35+(spec.pump ?? 0) && !swim) reload()
    if (arms.slot) arms.slot.rounds = arms.rounds
    arms.shut = shut(gun)
  }
  function fill() {
    const want = arms.size-arms.rounds, {slot} = arms, got = slot ? Math.min(want,slot.left) : want
    arms.rounds += got
    if (slot) slot.left -= got
  }
  // Another gun into his hands: `slot`, its count, and what a magazine of it
  // holds.
  function take(slot, size) {
    const spec = GUNS[slot.id]
    if (arms.slot && arms.slot !== slot) arms.slot.rounds = arms.rounds
    Object.assign(arms,{slot,gun:spec,size,rounds:slot.rounds,slow:spec.slow ?? 1,reload:-1,spin:0,scoped:false,busy:0})
    if (spec.scope) arms.power = clamp(arms.power,...spec.scope)
    wait = Math.max(wait,.12)
    port = pull = burst = 0
    held = true
  }
  // Before the pose: whether the rifle is up, and how wide it shoots. `raise`:
  // it is, though he neither fires nor looks along it (story/deed.js).
  function hold(dt, input) {
    const swim = motor.action.mode === 'swim', down = !!input.trigger
    const spec = arms.gun
    arms.sights = !!input.sights && !swim && arms.reload < 0
    // Up at the scope once the gun is all but at his cheek.
    arms.scoped = !!spec.scope && arms.sights && !arms.throwing && !arms.away && (arms.scoped || arms.sightsNow > .82 && arms.up > .8)
    // Running, there, is holding his breath: for a while.
    arms.held = arms.scoped && !!input.run && arms.breath > (arms.held ? 0 : .2)
    arms.breath = clamp(arms.breath+(arms.held ? -dt/5 : dt/4),0,1)
    if (down || input.sights) let1 = true
    // Asked to run, he drops the aim at once.
    else if (input.run && (input.x || input.y > -.1 && input.y)) let1 = false
    arms.ready = !swim && (down || pull > 0 || !!input.sights || !!input.raise || let1 && since < STAY || arms.reload >= 0 && let1)
    if (!arms.ready) let1 = false
    if (input.sights) since = Math.max(0,Math.min(since,STAY-.45))
    arms.sightsNow += ((arms.sights ? 1 : 0)-arms.sightsNow)*(1-Math.exp(-13*dt))
    arms.kick *= Math.exp(-15*dt)
    const moving = clamp(motor.runSpeed/PACE1,0,1), air = motor.action.mode === 'air' || motor.action.mode === 'jump' ? 1 : 0
    let want = ((arms.sights ? .0014+.0032*moving : .0072+.009*moving)+Math.min(burst,12)*(arms.sights ? .0003 : .0009))*(!arms.sights || spec.scope && !arms.scoped ? spec.wide : spec.fine)+.022*air+(arms.scoped ? .003*moving : 0)
    // The lower he is the steadier.
    want *= 1-.2*arms.low.crouch-.25*arms.low.prone
    want += .045*arms.shaky+(arms.jolt ?? 0)
    arms.spread += (want-arms.spread)*(1-Math.exp(-12*dt))
    // The muzzle goes down when there is a wall right before it.
    a.copy(motor.position).y += gunOf(arms.low)
    a.x += Math.cos(lens.yaw)*HALF*arms.low.lean
    a.z -= Math.sin(lens.yaw)*HALF*arms.low.lean
    way.set(0,0,-1).applyQuaternion(camera.quaternion)
    b.copy(a).addScaledVector(way,.95)
    arms.tuck = arms.ready ? clamp((.93-motor.geo.cast(a,b,.05,false))/.3,0,1) : 0
    aim()
  }
  const PACE1 = 3.5
  function reload() {
    if (arms.reload >= 0 || arms.rounds >= arms.size || arms.slot && arms.slot.left < 1 || motor.action.mode === 'swim') return
    arms.reload = 0
    sound('reload',arms.gun.reload/GUNS.rifle.reload)
  }
  function reset() {
    arms.rounds = arms.slot?.rounds ?? arms.size
    arms.reload = -1
    arms.scoped = arms.held = false
    arms.spin = arms.busy = pull = port = 0
    arms.breath = 1
    arms.ready = arms.sights = let1 = held = false
    arms.kick = arms.sightsNow = burst = wait = 0
    since = 9
    marks.clear()
  }
  return {trace,step,hold,reload,reset,take,use(m,l,k,f = null,s = null,w = null) { motor = m; lens = l; marks = k; foes = f; struck = s; wall = w }}
}
