// What chapter 3 shows besides its fights: Kền on the open quay before the
// jetty (ken.js, rival.js).
import {createRival} from './rival.js'
import {kenSpec} from './ken.js'
import {KEN} from './marina.js'

export function scene(env) {
  const ken = createRival(env,kenSpec(env.ctx,KEN,env))
  return {boss:ken.boss,rival:ken,
    step(dt, now, story) { ken.step(dt,now,story); ken.show(dt) },
    pack:() => ken.pack(),
    watch(dt, told) { ken.watch(dt,told) },
    reset() { ken.reset() }}
}
