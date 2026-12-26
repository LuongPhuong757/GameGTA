// The spot the player marked on the big map to swing to: a column of pink
// light over it, a pin on both maps and the pointer with the metres left
// (hud.js), until they get there or take the mark off.
import { Vector3 } from 'three'
import { beam } from './columns.js'

// Near enough to have arrived, in metres along the ground.
export const ARRIVED = 40
export const pink = '#ff5fae'

export function goals(ctx) {
  // Made with the scene, hidden, so its program builds under the loading screen.
  const light = ctx.scene ? beam(ctx) : null
  let at = null, since = 0
  return {
    get at(){ return at },
    set(x,z,name = '') {
      const ground = ctx.island ? -19.2 : -19
      at = {x,z,y:ground,r:9,name,kind:'column',ground,top:Infinity,nx:0,nz:1,point:new Vector3(x,0,z)}
      since = null
    },
    clear(){ at = null },
    // Whether the player, at p, has just got there: the mark goes with it.
    step(p) {
      if (!at) return null
      // Looked at across, never up or down it.
      at.point.y = p.y+1
      if (Math.hypot(p.x-at.x,p.z-at.z) > ARRIVED) return null
      const done = at
      at = null
      return done
    },
    draw(t,body,hidden) {
      if (!light) return
      since ??= t
      light.draw(hidden ? null : at,(t-since)/.45,body)
    }
  }
}
