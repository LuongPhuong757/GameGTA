// What chapter 8 has besides its fights: Khôi at the crossing, come to deal
// himself, with Vy beside him, whom he leads away again; and his headquarters given up by its guards once they have been
// drawn off, or called away (eight.js, `deal`); and Nhạn before the station
// (nhan.js, rival.js); and a knock at the last of the doors by the park, and at
// each of those he asks to be let in by. `marks`: with the orders out of
// his safe (chapter 6) those who stand guard are on the maps before they are seen.
import * as T from 'three'
import {createKhoi} from './khoi.js'
import {createPerson} from './friend.js'
import {createRival} from './rival.js'
import {nhanSpec} from './nhan.js'
import {KHOI,NHAN} from './dark.js'
import {posted} from './posted.js'

// How far from him she stands, and how she walks.
const BESIDE = 2.3, PACE = 1.45, STRIDE = 1.36
export function scene(env) {
  const {ctx, kit, arms, motor, camps, foes, far} = env, nhan = createRival(env,nhanSpec(ctx,NHAN))
  const khoi = createKhoi(ctx,kit,KHOI), eye = new T.Vector3(), way = new T.Vector3(), post = () => camps?.list.find(c => c.id === 'd')
  const give = c => Object.assign(c,{owner:'mine',men:0,guards:0,teams:0,team:-1,few:0,share:1,alert:false,bare:true,held:false,card:null,chief:-1})
  // As in chapter 10 (ten.js): the same woman.
  const vy = createPerson(ctx,22,0), {actor} = vy
  let beat = -1, clock = 0, open = false
  function stand(dt) {
    clock += dt
    if (khoi.state === 'away') { if (actor.y > -900) { actor.y = -999; if (vy.ready) vy.hide() } return }
    if (actor.y < -900) Object.assign(actor,{x:KHOI.x+BESIDE,y:KHOI.y,z:KHOI.z,yaw:0,role:'wait',stride:STRIDE,phase:0})
    const go = khoi.state === 'going', want = go ? Math.PI : Math.atan2(motor.position.x-actor.x,motor.position.z-actor.z)
    actor.yaw += Math.atan2(Math.sin(want-actor.yaw),Math.cos(want-actor.yaw))*(1-Math.exp(-4*dt))
    actor.role = go ? 'walk' : 'wait'
    if (go) { actor.z -= PACE*dt; actor.phase = (actor.phase+PACE*dt/STRIDE/2)%1 }
    actor.distance = (actor.x-ctx.camera.position.x)**2+(actor.z-ctx.camera.position.z)**2
    if (vy.ready) vy.draw(clock)
  }
  // Twice, as he puts his hand to the last of them (dark.js, RINGS); three
  // times where he wants to be let in.
  let knocks = 0, next = 0
  function rap(dt, now, b) {
    const in_ = b?.kind === 'hide'
    if (in_ ? now.door || now.hunted || !Object.keys(now.hands ?? {}).length : b?.kind !== 'wipe' || !now.told) { knocks = 0; next = 0; return }
    if (knocks > (in_ ? 2 : 1) || (next -= dt) > 0) return
    const id = b.spots.map(s => s.id).find(id => now.hands?.[id]) ?? null, s = b.spots.find(s => s.id === id)
    if (!s) return
    eye.set(s.on[0]+1.2,s.on[2]+1.5,s.on[1])
    far?.('knock',eye,eye.distanceTo(ctx.camera.position))
    knocks++; next = in_ ? .55 : .42
  }
  function look(dt, now, story) {
    const b = story.beat
    rap(dt,now,b)
    open = now.facts.safe === 'open'
    if (now.at !== beat) {
      beat = now.at
      if (b?.scene === 'khoi') khoi.show()
      else if (khoi.state === 'here') khoi.leave()
    }
    // He does not wait to be shot at.
    if (khoi.state === 'here' && arms.kick > .8) {
      way.set(0,0,-1).applyQuaternion(ctx.camera.quaternion)
      eye.set(KHOI.x,KHOI.y+1.2,KHOI.z).sub(ctx.camera.position).normalize()
      if (eye.dot(way) > .985) khoi.leave()
    }
    khoi.step(dt,motor.position)
    stand(dt)
  }
  actor.y = -999
  return {khoi,vy,boss:nhan.boss,rival:nhan,marks:() => open ? posted(foes.men) : [],
    step(dt, now, story) {
      look(dt,now,story)
      nhan.step(dt,now,story)
      nhan.show(dt)
      const c = post()
      if (c?.owner === 'foe' && (now.facts.deal === 'real' || now.facts.deal === 'fake')) { for (const m of foes.men) if (m.on && !m.dead && m.home === c) foes.dismiss(m); give(c) }
    },
    pack:() => nhan.pack(),
    watch(dt, told, now, story) { look(dt,now,story); nhan.watch(dt,told) },
    reset() { beat = -1; khoi.leave(true); nhan.reset() }}
}
