// Standing, crouched or lying down, and leaning out to a side: how tall that
// leaves him, where his chest and head are for those who shoot at him, and
// how he comes to change from one to another.
import {MathUtils,Vector3} from 'three'

const {clamp,lerp} = MathUtils
export const STANCES = ['stand','crouch','prone']
// The head, the chest and the shoulder that has the gun, over his feet, and
// where the view turns about, by stance.
const HEAD = [1.62,1.15,.40], CHEST = [1.25,.76,.24], GUN = [1.42,.95,.30], PIVOT = [1.47,1.02,.58]
// How far a lean takes the head, and the chest, to the side.
export const OUT = .46, HALF = .26
// Lying, how far the head is ahead of the middle of him, and the feet behind.
export const FORE = .72, AFT = .92

export const newLow = () => ({stance:0,crouch:0,prone:0,lean:0,want:0,yaw:0,slope:0})
const between = (by, low) => low ? lerp(lerp(by[0],by[1],low.crouch),by[2],low.prone) : by[0]
export const headOf = low => between(HEAD,low), chestOf = low => between(CHEST,low), gunOf = low => between(GUN,low), pivotOf = low => between(PIVOT,low)

/* Where the chest, and the head, of someone at `p` are; `low` as above, `yaw`
   of it the way he looks (along -sin, -cos), or null for one who only stands. */
export function chestAt(into, p, low) {
  into.set(p.x,p.y+chestOf(low),p.z)
  return low ? aside(into,low,HALF) : into
}
export function headAt(into, p, low) {
  into.set(p.x,p.y+headOf(low),p.z)
  if (!low) return into
  into.x -= Math.sin(low.yaw)*FORE*low.prone
  into.z -= Math.cos(low.yaw)*FORE*low.prone
  return aside(into,low,OUT)
}
function aside(into, low, by) {
  into.x += Math.cos(low.yaw)*by*low.lean
  into.z -= Math.sin(low.yaw)*by*low.lean
  return into
}
// The line down the middle of him, from his shins, or his feet as he lies.
export function feetAt(into, p, low) {
  into.set(p.x,p.y+(low ? lerp(.25,.16,low.prone) : .25),p.z)
  if (!low) return into
  into.x += Math.sin(low.yaw)*AFT*low.prone
  into.z += Math.cos(low.yaw)*AFT*low.prone
  return into
}

// What he asks for: `asks` 'crouch' or 'prone', the same key again to be back
// on his feet; rising from the ground by the crouch key he stays low.
export const next = (stance, asks) => { const to = STANCES.indexOf(asks); return stance === to ? 0 : to }

// `low` is moved here each tick, before he is (index.js). `swim`, `away`: in
// the water, or in a car or a boat.
export function createStance({low, motor, arms}) {
  const p = motor.position, a = new Vector3(), b = new Vector3()
  const free = (y, dx, dz, far) => motor.geo.cast(a.set(p.x,p.y+y,p.z),b.set(p.x+dx*far,p.y+y,p.z+dz*far),.16,false)
  // Whether he can lie here, along the way he looks.
  const room = yaw => { const x = -Math.sin(yaw), z = -Math.cos(yaw); return free(.34,x,z,FORE+.95)+free(.34,-x,-z,AFT+.95) >= FORE+AFT }
  const floor = (x, z) => motor.feet.below(x,p.y+.7,z,2)?.y ?? p.y
  const stance = {low,refused:null,
    ask(what, yaw = low.yaw) {
      const to = next(low.stance,what)
      if (motor.action.mode === 'swim' || arms.away) return false
      if (to === 2) {
        if (motor.action.mode !== 'ground' && motor.action.mode !== 'land') return false
        const x = -Math.sin(yaw), z = -Math.cos(yaw), rise = floor(p.x+x*FORE,p.z+z*FORE)-floor(p.x-x*AFT,p.z-z*AFT)
        if (!room(yaw) || Math.abs(rise) > .75) return false
      }
      low.stance = to
      return true
    },
    /* `input` as the player's; `yaw` of the view. Takes out of it what one
       who is low cannot do, and puts in `low`. */
    step(dt, input, yaw) {
      low.yaw = yaw
      const {mode} = motor.action, up = mode === 'swim' || arms.away || arms.down
      if (up) low.stance = 0
      // The jump only gets him up.
      if (low.stance && (input.jump || input.jumpDown)) { if (input.jumpDown) low.stance = 0; stance.rose = true }
      if (stance.rose) { if (input.jump) input.jump = 0; else stance.rose = false; input.jumpDown = 0 }
      const ease = (key, to, rate) => { low[key] += (to-low[key])*(1-Math.exp(-rate*dt)); if (Math.abs(to-low[key]) < .002) low[key] = to }
      ease('crouch',low.stance ? 1 : 0,low.prone > .3 ? 4 : 9)
      ease('prone',low.stance === 2 ? 1 : 0,low.stance === 2 ? 6 : 4.5)
      // Leaning out, as far as there is room for the head, not at a run.
      let to = up || low.prone > .3 || mode === 'air' || mode === 'jump' || arms.throwing ? 0 : clamp(input.lean || 0,-1,1)
      if (to) {
        input.run = 0
        to *= clamp((free(headOf(low),Math.cos(yaw)*to,-Math.sin(yaw)*to,OUT+.12)-.10)/OUT,0,1)
      }
      ease('lean',to,11)
      // Lying on a slope he lies along it.
      let slope = 0
      if (low.stance === 2) {
        const x = Math.sin(motor.yaw), z = Math.cos(motor.yaw)
        slope = clamp(Math.atan2(floor(p.x+x*.7,p.z+z*.7)-floor(p.x-x*.8,p.z-z*.8),1.5),-.5,.5)
      }
      ease('slope',slope,8)
    },
    reset() { Object.assign(low,newLow(),{yaw:low.yaw}); stance.rose = false }}
  return stance
}
