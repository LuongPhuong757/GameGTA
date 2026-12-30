// What chapter 3 shows besides its fights: Kền on the open quay before the
// jetty (ken.js, rival.js), the six on the barge (folk.js), what is seen of the
// bomb if it goes off, and the officer who makes off (officer.js).
import {Vector3} from 'three'
import {createFolk} from './folk.js'
import {createOfficer} from './officer.js'
import {createRival} from './rival.js'
import {kenSpec} from './ken.js'
import {BARGE,FOLK,KEN} from './marina.js'

// Where the barge bursts, and when, in seconds: [t, x, z, size]. No harm in it.
const BANGS = [[0,63.5,-1992.6,1.5],[.35,59,-1995,1.2],[.8,67.5,-1996,1.3]]

export function scene(env) {
  const {ctx,motor,wrecks} = env, {beats} = env.chapter, at = new Vector3()
  const folk = createFolk(ctx,beats), officer = createOfficer(ctx,{feet:motor.feet,boats:() => env.drive?.boats,beats})
  let going = -1, whole = true
  // On every machine by itself.
  function besides(dt, now) {
    const gone = !!now.broken[BARGE.id]
    if (gone && whole && now.clock < 9) going = 0
    whole = !gone
    if (going >= 0) {
      const was = going
      going += dt
      for (const [t,x,z,size] of BANGS) if (t >= was && t < going) wrecks?.blast?.(at.set(x,BARGE.y+BARGE.h+.6,z),size,3,false,1e-3)
      if (going > 1) going = -1
    }
    folk.step(dt,now,motor.position)
    officer.step(dt,now,ctx.camera.position)
  }
  const ken = createRival(env,kenSpec(env.ctx,KEN,env))
  // Whom the goal is about, with a word over them from a little way off: who hears
  // nothing of what is said is to know them (guide.js, `seen`).
  function seen(now) {
    const b = now.done ? null : beats[now.at]
    if (b?.folk === 'aboard') return [{x:BARGE.x,y:FOLK.deck,z:BARGE.z,up:3.4,letter:String(folk.all.length),name:'Người trên sà lan',kin:true}]
    return b?.officer === 'runs' && officer.shown ? [{x:officer.at.x,y:officer.at.y,z:officer.at.z,up:2.5,letter:'!',name:'Tên sĩ quan'}] : []
  }
  return {boss:ken.boss,rival:ken,seen,
    step(dt, now, story) { ken.step(dt,now,story); ken.show(dt); besides(dt,now) },
    pack:() => ken.pack(),
    watch(dt, told, now) { ken.watch(dt,told); if (now) besides(dt,now) },
    reset(now) { ken.reset(); folk.reset(); officer.reset(); going = -1; whole = !now?.broken?.[BARGE.id] }}
}
