// The view over the soldier's right shoulder. It answers to the same names
// as the swinging game's lens (game/camera.js). The middle of the picture is
// where the rifle points: nothing but the hand on the mouse, and the
// rifle's own kick, turns it.
import {MathUtils,Vector3} from 'three'
import {OUT,headOf,pivotOf} from './stance.js'

const {clamp,lerp} = MathUtils
// Metres right of, over and behind the shoulders, and the angle of view:
// on the move, at a sprint, with the rifle up, and with the sights on.
const VIEWS = {
  throw:[.56,.30,2.9,56],move:[.42,.16,3.05,54],sprint:[.34,.14,3.35,60],ready:[.52,.15,2.35,52],sights:[.47,.13,1.32,37],down:[0,.55,4.3,54]}

export function createSight(camera, motor, ctx, arms) {
  const lens = {look,reset,update,face(){},yaw:0,pitch:0,focus:3,flight:0,speed:0,assist:false,still:true,rise:0,arm:3,close:false,peep:null}
  const pivot = new Vector3(), way = new Vector3(), right = new Vector3(), up = new Vector3(), eye = new Vector3(), side = new Vector3(), to = new Vector3()
  const now = [...VIEWS.move]
  // How far he is behind a door that stands ajar (story/refuge.js), and which: `peep`, {x, y, z, yaw}.
  let door = null, ajar = 0
  let zoom = 1, height = 0, arm = 3, sway = 0, kickYaw = 0, kickPitch = 0, bob = 0, shoulder = 1, hand = 1, settled = 0
  // The street is no solid of the city's (camera.js): the eye keeps over it.
  function cast(a, b, r) {
    const d = motor.cast(a,b,r,true,0)
    if (b.y >= a.y) return d
    let level = motor.street(b.x,b.z)
    if (level === -Infinity) level = motor.street(a.x,a.z)
    const low = Math.min(a.y,level+r)
    if (b.y >= low) return d
    return Math.min(d,(a.y-low)/(a.y-b.y)*a.distanceTo(b))
  }
  function reset(state = {}) {
    lens.yaw = state.yaw ?? 0
    lens.pitch = state.pitch ?? .06
    zoom = 1
    height = motor.position.y
    lens.fallen = false
    kickYaw = kickPitch = sway = bob = settled = 0
    shoulder = hand = 1
    now.splice(0,4,...VIEWS.move)
    arm = now[2]
    update(0,{})
  }
  function look({dx = 0,dy = 0,zoom:change = 0} = {}) {
    // Fine aim with the sights on, by as much as they bring things closer.
    // The player's own speed for it comes on top (game/input/sense.js).
    const fine = (arms.scoped ? 1.05/arms.power : lerp(1,.52,arms.sightsNow ?? 0))*lerp(1,arms.sense?.aim ?? 1,arms.scoped ? 1 : arms.sightsNow ?? 0)
    lens.yaw += dx*fine
    lens.pitch = clamp(lens.pitch+dy*fine,-1.15,1.2)
    // At the scope the wheel is the scope's.
    if (arms.scoped) arms.power = clamp(arms.power*(1-change*.12),...arms.gun.scope)
    else zoom = clamp(zoom*(1+change*.12),.72,1.7)
  }
  // The rifle's kick: up, and a little to a side. Most of it comes back.
  function kick(rise, turn) {
    lens.pitch = clamp(lens.pitch-rise,-1.15,1.2)
    lens.yaw += turn
    kickPitch += rise*.72
    kickYaw -= turn*.6
  }
  lens.kick = kick
  // How far back the eye can go from a shoulder, `at` of the way out to the
  // right (-1 is all the way out to the left). `side` is left there.
  // `strict`: nothing, if it cannot get all the way out over that shoulder.
  function behind(at, want, strict = false) {
    side.copy(pivot).addScaledVector(right,now[0]*at).addScaledVector(up,now[1])
    const out = pivot.distanceTo(side), free = cast(pivot,side,.2)
    if (strict && free < out*.95) return 0
    // Held a little off what is there: an eye that touches it cannot back off.
    if (free < out) side.lerpVectors(pivot,side,Math.max(0,free-.05)/out)
    to.copy(side).addScaledVector(way,-want)
    return Math.max(.12,Math.min(want,cast(side,to,.17)-.02))
  }
  function update(dt, input = {}, p = motor.position) {
    if (kickPitch || kickYaw) {
      const k = 1-Math.exp(-7*dt)
      lens.pitch += kickPitch*k; kickPitch *= 1-k
      lens.yaw += kickYaw*k; kickYaw *= 1-k
      if (Math.abs(kickPitch)+Math.abs(kickYaw) < 1e-6) kickPitch = kickYaw = 0
    }
    // Lying down a neck bends only so far.
    if (arms.low?.prone > .5) lens.pitch += (clamp(lens.pitch,-.62,.42)-lens.pitch)*(1-Math.exp(-12*dt))
    const speed = motor.runSpeed
    const view = lens.fallen ? VIEWS.down : arms.throwing ? VIEWS.throw : arms.sights ? VIEWS.sights : arms.ready ? VIEWS.ready : speed > 5.4 ? VIEWS.sprint : VIEWS.move
    const k = dt ? 1-Math.exp(-(arms.sights ? 13 : 7)*dt) : 1
    for (let i = 0; i < 4; i++) now[i] += (view[i]-now[i])*k
    // Kerbs and stairs come through softened; a fall does not lag.
    const ground = motor.action.mode === 'ground' || motor.action.mode === 'land'
    // In a long fall it trails by no more than so much, and never catches up
    // with a start.
    height = dt && Math.abs(p.y-height) < 4 ? p.y+clamp((height-p.y)*Math.exp(-(ground ? 12 : 26)*dt),-1.2,1.2) : p.y
    bob += dt*speed*1.9
    sway += ((ground ? clamp(speed/7,0,1) : 0)-sway)*(1-Math.exp(-6*dt))
    const {yaw,pitch} = lens
    way.set(-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
    right.set(Math.cos(yaw),0,-Math.sin(yaw))
    up.crossVectors(right,way)
    const soft = 1-.8*(arms.sightsNow ?? 0)
    const {low} = arms, out = low ? low.lean*OUT : 0
    pivot.set(p.x+right.x*out,height+(lens.fallen ? .55 : motor.action.mode === 'swim' ? 1.05 : pivotOf(low)),p.z+right.z*out)
    pivot.y += Math.sin(bob*2)*.014*sway*soft
    // Out over the shoulder first, then back: a wall beside him brings the
    // eye in behind his head, a wall behind him brings it closer.
    const want = now[2]*(arms.sights ? 1 : zoom)
    // With something against his right side, a van or a wall, the eye goes over
    // his left shoulder, and comes back once the right has been free a while.
    const good = Math.min(want,1.5), over = behind(1,want,true), to1 = low && Math.abs(low.lean) > .15 && !lens.fallen ? Math.sign(low.lean) : 0
    // Leaning out, it looks over the shoulder on that side, as far out as
    // there is room: over the other one it would be behind the corner again.
    if (to1 && behind(to1,want) >= Math.min(good,.9)) { hand = to1; settled = 0 }
    else if (over >= good) { if ((settled = Math.max(0,settled)+dt) > .9) hand = 1 }
    else {
      // Not for a post he only runs by.
      settled = Math.min(0,settled)-dt
      if (hand > 0 && (settled < -.3 || !dt) && behind(-1,want,true) > over+.4) hand = -1
    }
    shoulder = dt ? shoulder+(hand-shoulder)*(1-Math.exp(-7*dt)) : hand
    const room = behind(shoulder,want)
    // In quickly, when something comes between, but not from one picture to
    // the next: that reads as the view jumping.
    arm = dt ? arm+(room-arm)*(1-Math.exp(-(room < arm ? 15 : 5)*dt)) : room
    eye.copy(side).addScaledVector(way,-arm)
    camera.position.copy(eye)
    camera.rotation.set(-pitch,yaw,Math.sin(bob)*.0022*sway*soft-.035*(low?.lean ?? 0),'YXZ')
    if (Math.abs(camera.fov-now[3]) > .005) {
      camera.fov = now[3]
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
    lens.arm = arm
    lens.focus = arm+.4
    lens.speed = speed
    // So close that he would fill the picture, he is left out of it.
    lens.close = arm < .62
    if (arms.scoped && !lens.fallen) through(dt,p,ground)
    else if (lens.peep || ajar) behindDoor(dt)
  }
  // Out through the gap, which he can turn in only so far.
  const GAP = 1.05
  function behindDoor(dt) {
    if (lens.peep && !lens.fallen) {
      door = lens.peep
      const off = Math.atan2(Math.sin(lens.yaw-door.yaw),Math.cos(lens.yaw-door.yaw)), k = 1-Math.exp(-9*dt)
      lens.yaw += (clamp(off,-GAP,GAP)-off)*k
      lens.pitch += (clamp(lens.pitch,-.3,.35)-lens.pitch)*k
    }
    ajar += ((lens.peep && !lens.fallen ? 1 : 0)-ajar)*(1-Math.exp(-8*dt))
    if (ajar < .01 && !lens.peep) { ajar = 0; return }
    camera.position.lerp(eye.set(door.x,door.y,door.z),ajar)
    camera.updateMatrixWorld()
    lens.close ||= ajar > .4
  }
  // His own eye at the scope. It never lies quite still, less so on his feet;
  // while he holds his breath it nearly does.
  let time = 0, calm = 0
  function through(dt, p, ground) {
    time += dt
    calm += ((arms.held ? 1 : 0)-calm)*(1-Math.exp(-7*dt))
    const wide = .0040*(1-.35*(arms.low?.crouch ?? 0)-.35*(arms.low?.prone ?? 0))*(1-.9*calm)*(1+1.6*clamp(motor.runSpeed/2,0,1)+(ground ? 0 : 3))
    const yaw = lens.yaw+wide*(Math.sin(time*.83)+.45*Math.sin(time*2.1+1)), pitch = lens.pitch+wide*(.8*Math.sin(time*1.27+2)+.35*Math.sin(time*2.9))
    way.set(-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
    const {low} = arms, out = low ? low.lean*OUT : 0
    camera.position.set(p.x+Math.cos(yaw)*out,height+headOf(low)-.02,p.z-Math.sin(yaw)*out).addScaledVector(way,.14+.5*(low?.prone ?? 0))
    camera.rotation.set(-pitch,yaw,-.05*(low?.lean ?? 0),'YXZ')
    const fov = 2*Math.atan(Math.tan(26*Math.PI/180)/arms.power)*180/Math.PI
    if (Math.abs(camera.fov-fov) > .005) { camera.fov = fov; camera.updateProjectionMatrix() }
    camera.updateMatrixWorld()
    lens.arm = 0
    lens.focus = 3
    lens.close = true
  }
  return lens
}
