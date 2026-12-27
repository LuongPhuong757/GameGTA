// What chapter 6 has besides its fights: marksmen on the castle's walls,
// Khôi on his balcony, and the shot that Lâm steps into.
import * as T from 'three'
import {createKhoi} from './khoi.js'
import {BALCONY,PASS,WALLS,castle} from './castle.js'

// A marksman on a wall belongs to no post: nothing is counted when he falls.
const nobody = {includes:() => true}
export function scene({ctx, kit, arms, foes, motor, marks, say, battle}) {
  const khoi = createKhoi(ctx,kit,BALCONY), eye = new T.Vector3(), way = new T.Vector3(), from = new T.Vector3(), to = new T.Vector3()
  let beat = -1, due = null, men = []
  const court = b => b?.goal === 'Đánh chiếm sân trước' ? 'north' : b?.kind === 'hold' && b.place === 'lam' || b?.scene === 'out' ? 'south' : null
  function enter(now, b) {
    // Those of the last fight still up there hold their fire, and are gone
    // once a new one begins.
    if (!foes.following) for (const m of men) if (m.on && !m.dead) { m.calm = true; if (court(b) || now.at < 0) foes.dismiss(m) }
    due = foes.following ? null : court(b)
    // No one shoots while he speaks.
    if (b?.scene === 'khoi' && !foes.following) battle?.prowl?.release(PASS.away)
    if (b?.scene === 'khoi') khoi.show()
    else if (khoi.state === 'here') khoi.leave()
    if (b?.scene === 'shot') shoot()
  }
  function shoot() {
    const wall = WALLS[1], [x,z,y] = castle(15.2,8.6)
    from.set(wall.x,-19.2+wall.high+1.4,wall.z)
    to.set(x,y+1.2,z)
    marks.trace(from,to)
    say('distant',.9,0)
    say('hurt')
  }
  return {khoi,get men() { return men },
    step(dt, now, story) {
      if (now.at !== beat) { beat = now.at; enter(now,story.beat) }
      // Up on the wall as soon as there is room among the men.
      if (due && now.clock > (due === 'north' ? 3 : 14)) {
        const w = WALLS.find(w => w.court === due), man = foes.enlist({x:w.x,z:w.z},1,{high:w.high,home:{id:'wall',x:w.x,z:w.z,r:2,yaw:w.yaw,down:nobody},post:0,fresh:0})
        if (man) { man.calm = false; men = [...men.filter(m => m.on && m !== man),man] }
        due = null
      }
      // He does not wait to be shot at.
      if (khoi.state === 'here' && arms.kick > .8) {
        way.set(0,0,-1).applyQuaternion(ctx.camera.quaternion)
        eye.set(BALCONY.x,BALCONY.y+1.2,BALCONY.z).sub(ctx.camera.position).normalize()
        if (eye.dot(way) > .985) khoi.leave()
      }
      khoi.step(dt,motor.position)
    },
    // Where another machine has the men: only what is to be seen.
    watch(dt, told, now, story) {
      this.step(dt,now,story)
    },
    reset() { beat = -1; due = null; men = []; khoi.leave(true) }}
}
