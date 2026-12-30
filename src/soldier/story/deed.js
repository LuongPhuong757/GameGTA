// What the soldier does by himself though the player does not ask for it: his
// rifle comes up at someone who stands before him, and at the moment that one
// falls it goes off. `by`: whose rifle it is, by his number in the squad; every
// machine is told of him, and shows it for its own player.
import {Vector3} from 'three'

// How fast he turns to him; how high on him he aims; how long the rifle is
// still up after it; and with how much of a kick.
const TURN = 5, CHEST = 1.35, STAYS = .7
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))

// `env`: see ../index.js; without a view of his own there is nothing to show.
export function createDeed({crew, lens, motor, arms, marks, figure, gear, say, last}) {
  const deed = {by:null,done:false,step,hands,reset,get mine() { return mine() }}, at = new Vector3(), muzzle = new Vector3()
  let man = null, gen = 0, since = 0
  const mine = () => deed.by !== null && deed.by === (crew?.self?.id ?? 0)
  function reset() { deed.by = man = null; deed.done = false; since = 0 }
  // `one`: he who stands there, while he does.
  function step(dt, one) {
    if (deed.by === null) return
    if (one && !man) { man = one; gen = one.gen }
    if (deed.done) { since += dt; return }
    if (!man || man.gen === gen && !man.dead && man.on) return
    deed.done = true
    since = 0
    if (mine()) fire()
  }
  function fire() {
    // Where that shot has a sound of its own every machine makes it (stealth.js).
    if (!last) say('shot')
    if (!lens || !marks || !figure) return
    at.copy(man.march.position).y += CHEST
    muzzle.fromArray(arms.gun.muzzle).applyMatrix4(figure().gun.matrixWorld)
    marks.shot(muzzle,at)
    arms.shots++
    arms.kick = 1
    lens.kick(.012,.003)
  }
  // Till then neither his feet nor his hands are the player's.
  function hands(input) {
    if (!mine() || !man || deed.done && since > STAYS || !lens) return
    for (const key of ['x','y','jump','jumpDown','run','walk','trigger','sights','nade','throw','knife','use','seat']) input[key] = 0
    gear?.()?.hold('rifle')
    input.raise = 1
    if (deed.done) return
    const p = man.march.position, q = motor.position, dx = p.x-q.x, dz = p.z-q.z, k = TURN/60
    lens.yaw += wrap(Math.atan2(-dx,-dz)-lens.yaw)*k
    lens.pitch += (.05-lens.pitch)*k
  }
  return deed
}
