// What chapter 7 shows besides its fights: where the people are held, on the
// maps from the start on if the colonel's safe was opened in chapter 6, and
// the bus on fire once the riddle by it was lost (`now.broken.lua`, seven.js).
import * as T from 'three'

// Seconds of flame before only smoke is left, and from how far it is seen.
const FLAMES = 75, SEEN = 260

export function scene({ctx, blaze}, bus) {
  const at = new T.Vector3()
  let now = null, burnt = 0
  function step(dt, state) {
    now = state
    if (!now.broken.lua) { burnt = 0; return }
    burnt += dt
    const eye = ctx.camera.position
    if (Math.hypot(eye.x-bus.x,eye.z-bus.z) > SEEN) return
    for (const x of [-3.2,2.4]) blaze?.burn(at.set(bus.x+x,bus.y+1.5,bus.z),dt,Math.max(0,1-burnt/FLAMES),3)
  }
  return {step,watch:(dt, told, state) => step(dt,state),
    marks:() => now && !now.done && now.facts.safe === 'open' && !(now.facts.folk || now.facts.bus === 'on') ? [{kind:'goal',x:bus.x,z:bus.z,name:'Xe buýt nhốt người'}] : [],
    reset(state) { now = state ?? now; if (!now?.broken.lua) burnt = 0 }}
}
