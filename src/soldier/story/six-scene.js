// What chapter 6 has besides its fights: the marksmen who have to be beaten
// one by one (snipers.js; a beat's `duel` {at, men, after}), Vạc in the village
// (vac.js, rival.js), what is laid on
// the way (traps.js), Khôi on his balcony, and the shot that Lâm, or Hà, steps
// into; who fires it, and who comes by boat for the one that is hurt: court.js.
import * as T from 'three'
import {createKhoi} from './khoi.js'
import {createGlints,createSnipers} from './snipers.js'
import {createTraps} from './traps.js'
import {createRival} from './rival.js'
import {vacSpec} from './vac.js'
import {createCourt,muzzle} from './court.js'
import {BALCONY,BRIDGE,OVER,PASS,TRAPS,VAC,VILLAGE,WALLS,YARD,castle} from './castle.js'

const PERCHES = {village:VILLAGE,bridge:BRIDGE,north:WALLS.north,south:WALLS.south}
// How many there are for so many players: one more for every two besides.
export const hunters = (men, squad) => men+Math.floor((squad-1)/2)

export function scene(env) {
  const {ctx, kit, arms, foes, motor, marks, say, battle, crew, wrecks, spoil} = env, vac = createRival(env,vacSpec(ctx,VAC)), court = createCourt(env,vac)
  const khoi = createKhoi(ctx,kit,BALCONY), eye = new T.Vector3(), way = new T.Vector3(), from = new T.Vector3(), to = new T.Vector3()
  let beat = -1, now = null
  const snipers = createSnipers({foes,crew,say,tell:line => now?.queue.push(['Vy',line])}), glint = createGlints(ctx,foes)
  // Behind him what he has come through is no longer minded.
  let gates = {}
  const traps = createTraps(ctx,{zones:TRAPS,crew,marks,wrecks,battle,say,on:zone => zone.name === 'main' ? now.run.rolls.way === 1 && now.at <= gates.court : zone.name === 'bridge' ? now.at <= gates.gate : now.at <= gates.shore})
  const count = n => n ? 'Còn '+n+' tên bắn tỉa' : ''
  function enter(b, story) {
    const {beats} = story.chapter, last = f => beats.findLastIndex(f)
    gates = {shore:last(b => b.place === 'shore'),gate:last(b => b.place === 'gate'),court:last(b => b.place === 'court')}
    if (!foes.following) {
      const d = b?.duel
      now.note = ''
      if (d) {
        // One less of them where Vạc has seen to it.
        const men = Math.max(0,hunters(d.men,crew.list.length)-(d.at === 'south' && now.facts.vac === 'asked' ? 1 : 0))
        snipers.begin({name:d.at,perches:PERCHES[d.at],men,after:d.after,skill:d.skill},now,left => fallen(b,left))
        if (b.kind === 'clear') { now.note = count(snipers.left); if (!snipers.left) battle.prowl?.cleared.add(b.place) }
      } else snipers.end()
      // No one shoots while he speaks.
      if (b?.scene === 'khoi') { battle.prowl?.release(PASS.away); battle.prowl?.release(YARD.away) }
      if (b?.scene === 'gun') { spoil('kar',false); battle.news = {head:'Khẩu Kar98k có ống ngắm',line:'Lại gần, bấm F để nhặt · giữ chuột phải để ngắm',time:4.5} }
      // What he let fall as he went over the rail.
      if (b?.scene === 'won') spoil('awm')
    }
    if (b?.scene === 'khoi' || b?.scene === 'order') khoi.show()
    else if (khoi.state === 'here') khoi.leave()
    if (b?.scene === 'shot') shoot()
  }
  function fallen(b, left) {
    if (b.kind !== 'clear') return
    now.note = count(left)
    const news = {head:left ? 'Hạ một tên bắn tỉa' : 'Hết lính bắn tỉa',line:left ? 'Còn '+left+' tên' : '',time:2.4}
    battle.news = news
    say('rest')
    battle.told?.({news,cue:'rest'})
    if (!left) battle.prowl?.cleared.add(b.place)
  }
  function shoot() {
    // From the one who was told to: Vạc, or, he having asked why, his neighbour.
    const wall = OVER[now.facts.vac === 'asked' ? 1 : 0], [x,z,y] = castle(15.2,8.6)
    muzzle(wall,from)
    to.set(x,y+1.2,z)
    marks.trace(from,to)
    say('distant',.9,0)
    say('hurt')
  }
  return {khoi,snipers,traps,boss:vac.boss,rival:vac,
    step(dt, state, story) {
      now = state
      if (!foes.following) { court.step(dt,now,story); vac.show(dt) }
      court.row(dt,now)
      if (now.at !== beat) { beat = now.at; enter(story.beat,story) }
      if (!foes.following) snipers.step(dt)
      traps.step(dt,now,!foes.following)
      glint(dt)
      // He does not wait to be shot at.
      if (khoi.state === 'here' && arms.kick > .8) {
        way.set(0,0,-1).applyQuaternion(ctx.camera.quaternion)
        eye.set(BALCONY.x,BALCONY.y+1.2,BALCONY.z).sub(ctx.camera.position).normalize()
        if (eye.dot(way) > .985) khoi.leave()
      }
      khoi.step(dt,motor.position)
    },
    // Where another machine has the men: only what is to be seen.
    pack:() => vac.pack(),
    watch(dt, told, state, story) { this.step(dt,state,story); vac.watch(dt,told) },
    reset(state) {
      beat = -1
      now = state ?? now
      snipers.reset()
      snipers.end()
      traps.reset()
      khoi.leave(true)
      court.reset()
      vac.reset()
    }}
}
