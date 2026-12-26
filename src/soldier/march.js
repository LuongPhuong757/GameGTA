// The soldier on foot: walk, jog, sprint, jump, fall and swim. It stands in
// for the swinging game's motor (game/motor.js) and answers to the same
// names, on the same solids, stairs, cars and water, without lines or walls.
import {MathUtils,Vector3} from 'three'
import {geometry} from '../game/motion/geometry.js'
import {body} from '../game/motion/body.js'
import {limits} from '../game/motion/limits.js'
import {water} from '../game/motion/water.js'
import {winds} from '../game/motion/wind.js'
import {AFT,FORE} from './stance.js'

const {clamp} = MathUtils
const G = 23.5
// Metres a second: at a walk, on the move, at a sprint; and with the rifle
// up or the sights on.
export const PACE = {walk:1.8,jog:5.2,sprint:9,ready:3.5,sights:2.3}
// Crouched, and at a crawl: on the move, in a hurry, with the rifle up, with
// the sights on.
const LOW = [null,[2.4,3.9,2,1.5],[.9,1.35,.6,.45]]
const LIFT = 8.3, OUT = 14.6
const flat = v => Math.hypot(v.x,v.z)
export const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
const home = new Vector3(-1.5,0,13.5)

// `arms`: {ready, sights}, kept by the rifle (rifle.js); `low`, the player's
// alone: how he stands (stance.js).
// `shared`: the city's solids as the player's own march keeps them, for
// everyone else on foot.
export function createMarch(ctx, arms, shared = null) {
  const geo = shared ?? geometry(ctx,home)
  const waterAt = ctx.crossing ? ctx.waterAt || ((x,z) => z < -135 && z > -662) : null
  const {wind,leaving,boundary} = winds(ctx)
  const feet = body(geo,waterAt,leaving,ctx.pond)
  const p = new Vector3(), v = new Vector3(), ride = new Vector3()
  const action = {mode:'ground',age:0,velocity:v,hand:0,anchor:null,wall:null,support:null,grade:null,sample:null,
    impact:0,tension:0,dive:false,touchdown:Infinity,rise:0,crest:0,boundary:false,ascent:null,hoist:null,holdDist:0,releaseRise:0,
    move:null,moveAge:0,flow:0,slack:0,releaseQuality:0,releaseAge:Infinity,hang:0,speed:0,swivel:0,cornerLeft:null,cornerRight:null,
    runWall:null,mark:null,lip:null,ironwork:null,ironCast:null,beam:null,beamAxis:null,beamRadius:0,beamJoint:null,
    windup:false,drop:0,catchSpeed:0,catchAge:Infinity,clearance:0,impactSpeed:0,landSpeed:0,pulled:false,brisk:1,
    // What the legs do under the rifle: turned from the hips, and backward.
    twist:0,back:false,push:0}
  const motor = {position:p,velocity:v,yaw:Math.PI,runSpeed:0,action,reset,step,cast:geo.cast,geo,easy:false,brisk:1,street:feet.street,
    limits:shared ? null : limits(geo),feet,shoot(){},loose(){},drop(){}}
  const river = waterAt && water(waterAt,feet,p,v,action,ctx.pond)
  const forward = new Vector3(), intent = new Vector3(), heading = new Vector3(), delta = new Vector3(), from = new Vector3(), to = new Vector3()
  let support = null, grace = 0, buffer = 0, lastJump = false, apex = 0, turning = false

  function mode(name) {
    if (action.mode !== name || name === 'land') action.age = 0
    if (name !== 'land' && name !== 'swim') action.impact = 0
    action.mode = name
  }
  function reset(position = home, yaw = Math.PI, start = 0) {
    if (Array.isArray(position)) p.fromArray(position)
    else p.copy(position)
    v.set(0,0,0)
    motor.yaw = yaw
    motor.runSpeed = grace = buffer = action.twist = action.push = 0
    action.back = lastJump = turning = false
    action.move = null
    feet.reset()
    if (!shared) geo.update(start,p)
    river?.reset()
    feet.separate(p)
    if (!feet.clear(p.x,p.y,p.z)) p.y = feet.below(p.x,1e4,p.z)?.y ?? p.y
    support = feet.below(p.x,p.y+.055,p.z,.11)
    if (support) {
      p.y = support.y
      v.set(support.vx,support.s?.vy || 0,support.vz)
    }
    const swimming = river?.contact()
    if (swimming) { support = null; v.set(0,0,0) }
    mode(swimming ? 'swim' : support ? 'ground' : 'air')
    apex = p.y
    action.drop = action.clearance = 0
    action.wetTouch = false
    river?.observe()
    action.boundary = false
  }

  const turnTo = (yaw,dt,rate = 13) => {
    const error = wrap(yaw-motor.yaw)
    motor.yaw += clamp(error*(1-Math.exp(-rate*dt)),-11*dt,11*dt)
    return Math.abs(error)
  }
  // Lying down he points the way he looks, and slides off what his head or his
  // feet would be in.
  function flat1(dt, aim) {
    const off = wrap(aim-motor.yaw), x = v.x-(support?.vx ?? 0), z = v.z-(support?.vz ?? 0)
    if (Math.abs(off) > .5 || Math.hypot(x,z) > .2 || arms.ready) turning = true
    if (turning) { motor.yaw += clamp(off*(1-Math.exp(-7*dt)),-2.6*dt,2.6*dt); if (Math.abs(off) < .04) turning = false }
    action.twist = 0
    action.back = x*Math.sin(motor.yaw)+z*Math.cos(motor.yaw) < -.1
  }
  function squeeze(way) {
    const x = Math.sin(motor.yaw), z = Math.cos(motor.yaw), y = p.y+.34
    const room = (s, far) => far-geo.cast(from.set(p.x,y,p.z),to.set(p.x+x*s*far,y,p.z+z*s*far),.14,false)
    const ahead = room(1,FORE), behind = room(-1,AFT)
    if (ahead < .02 && behind < .02) return
    const push = clamp((behind-ahead)*7,-1.6,1.6)
    // What he asks for into the wall is taken off first.
    const along = way.x*x+way.z*z
    if (along*push < 0) way.addScaledVector(from.set(x,0,z),-along)
    way.x += x*push
    way.z += z*push
  }
  // Which way the hips face, and how the legs step under them.
  function face(dt, aim, moving) {
    if (arms.low?.stance === 2 && action.mode !== 'swim') return flat1(dt,aim)
    const x = v.x-(support?.vx ?? 0), z = v.z-(support?.vz ?? 0), way = Math.atan2(x,z)
    if (!arms.ready || action.mode === 'swim') {
      action.twist = 0
      action.back = false
      if (moving > .35) turnTo(way,dt,action.mode === 'swim' ? 6 : 12)
      return
    }
    if (moving > .5) {
      const off = wrap(way-aim)
      if (Math.abs(off) > 1.92) action.back = true
      else if (Math.abs(off) < 1.45) action.back = false
      const step = action.back ? wrap(off+Math.PI) : off
      // The hips give half the way, the legs step the rest.
      const hips = clamp(step*.5,-.6,.6)
      turnTo(aim+hips,dt)
      action.twist = clamp(wrap(step-wrap(motor.yaw-aim)),-1.25,1.25)
      turning = false
      return
    }
    action.twist = 0
    // Standing, the feet stay put until the aim has gone too far round.
    const want = aim-.32, error = Math.abs(wrap(want-motor.yaw))
    if (error > .85) turning = true
    if (turning && turnTo(want,dt,9) < .06) turning = false
  }

  function takeOff(lift) {
    v.y = lift
    support = null
    grace = buffer = 0
    mode('jump')
  }
  function walk(dt, input, pace) {
    delta.copy(intent).multiplyScalar(pace)
    if (arms.low?.stance === 2) squeeze(delta)
    const vx = support.vx || 0, vz = support.vz || 0, speed = Math.hypot(v.x-vx,v.z-vz)
    delta.x += vx-v.x
    delta.z += vz-v.z
    if (action.mode === 'land' && action.age < .16) delta.multiplyScalar(.6)
    const slowing = (v.x-vx)*delta.x+(v.z-vz)*delta.z < 0 || !intent.lengthSq()
    action.push = slowing ? -speed : flat(delta)
    delta.clampLength(0,dt*(slowing ? 34 : 27))
    v.add(delta)
    v.y = support.s?.vy || 0
    wind(p,v,dt,false,heading)
    const result = feet.move(p,v,dt,support,flat(intent) > .05 ? heading : null)
    support = result.support
    if (!support) { grace = .11; mode('air'); return }
    motor.runSpeed = Math.hypot(v.x-support.vx,v.z-support.vz)
    if (action.mode === 'land' && action.age > .22) mode('ground')
  }
  function fly(dt) {
    // A jump keeps its way, and can be bent a little.
    delta.copy(intent).multiplyScalar(5)
    delta.set(delta.x-v.x,0,delta.z-v.z)
    if (intent.lengthSq() > .01) v.add(delta.clampLength(0,8*dt))
    v.y = Math.max(-62,v.y-G*dt)
    wind(p,v,dt,true,heading)
    const falling = -v.y
    const {support:floor,impact} = feet.move(p,v,dt,false,null,false)
    if (river?.contact()) {
      if (river.enter(false,falling)) mode('air')
      else mode('swim')
      support = null
      return
    }
    if (floor) {
      support = floor
      mode('land')
      action.impact = impact
      motor.runSpeed = action.landSpeed = Math.hypot(v.x-floor.vx,v.z-floor.vz)
      action.impactSpeed = Math.hypot(motor.runSpeed,impact)
    } else if (action.mode === 'jump' && v.y < 0) mode('air')
  }
  function swim(dt, input) {
    if (buffer > 0 && river.launchClear()) {
      v.x = heading.x*3.2; v.z = heading.z*3.2
      return takeOff(OUT)
    }
    const result = river.swim(dt,intent,input,wind,heading)
    motor.runSpeed = flat(v)
    // Where he floats with his feet on the bottom he stands up, and wades.
    if (result.support && result.support.y > (action.water ?? -22.2)-.85) {
      support = result.support
      mode('ground')
    }
  }

  function step(t, dt, input = {}, viewYaw = 0) {
    if (!(dt > 0)) return
    if (river) { action.splashAge += dt; action.wetTouch = false }
    if (!shared) geo.update(t,p,dt)
    // Riding a tram keeps the rider's own stride.
    if (support?.s?.tag === 'tram') {
      v.x += support.s.vx-support.vx
      v.z += support.s.vz-support.vz
      support.vx = support.s.vx
      support.vz = support.s.vz
    }
    action.age += dt
    motor.runSpeed = 0
    buffer -= dt
    grace -= dt
    const x = input.x || 0, y = input.y || 0
    forward.set(-Math.sin(viewYaw),0,-Math.cos(viewYaw))
    intent.set(-forward.z*x+forward.x*y,0,forward.x*x+forward.z*y).clampLength(0,1)
    heading.copy(intent.lengthSq() > .0025 ? intent : forward).normalize()
    action.boundary = boundary(p,heading)
    if (input.jumpDown || input.jump && !lastJump) buffer = .14
    lastJump = !!input.jump
    const sprint = input.run && !arms.ready && y > -.1, low = LOW[arms.low?.stance ?? 0]
    let pace = low ? low[arms.sights ? 3 : arms.ready ? 2 : input.run && !input.walk ? 1 : 0] : input.walk ? PACE.walk : arms.sights ? PACE.sights : arms.ready ? PACE.ready : sprint ? PACE.sprint : PACE.jog
    if (action.back) pace *= .85
    // A heavy gun slows him down.
    pace *= arms.slow ?? 1
    if (action.mode === 'swim') swim(dt,input)
    else {
      if (buffer > 0 && (support || grace > 0)) takeOff(LIFT+(support?.s?.vy || 0))
      else if (support && ctx.movers && (p.y < 0 || support.s?.tag === 'bridge')) {
        // Clear of a car about to run him down, or leaving the map.
        const s = support.s
        const lift = s?.dynamic && (s.portal || leaving(p,s)) ? feet.dismount(p,v,s,G,heading) : feet.hurdle(p,v,G,null,null)
        if (lift) takeOff(lift)
      }
      if (support) walk(dt,input,pace)
      else fly(dt)
    }
    face(dt,viewYaw+Math.PI,support || action.mode === 'swim' ? motor.runSpeed : 0)
    action.speed = support || action.mode === 'swim' ? motor.runSpeed : v.length()
    if (support || action.mode === 'swim') { apex = p.y; action.clearance = 0 }
    else {
      apex = v.y > 0 ? p.y : Math.max(apex,p.y)
      action.clearance = clamp(p.y-(feet.below(p.x,p.y+.03,p.z,151)?.y ?? -22.2),0,150)
    }
    action.drop = apex-p.y
    action.support = support?.s?.dynamic ? ride.set(support.vx,support.s.vy,support.vz) : null
    river?.observe()
  }
  reset()
  return motor
}
