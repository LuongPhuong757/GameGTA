// The action modes, played in free roam beside the race: Săn drone (waves
// of drones), Rượt đuổi (one craft to run down) and Né đạn (drones to
// outlast, with no blow struck). fight.js has
// their rules. Here they meet the game: the city's solids, the player's
// motor and view, the picture, the sound and the read-outs. The motor's own
// physics are left as they are; a zip only gives it a velocity to fly with.
import { Vector3 } from 'three'
import { edgesOf } from '../game/courses/place.js'
import { createFight, STAGE_TIME } from './fight.js'
import { models } from './models.js'
import { sounds } from './sounds.js'
import { hud, clock } from './hud.js'

const KEY = 'swingverse-action'
const ALOFT = new Set(['air','jump','swing'])
// How long the card at the end stays up.
const CARD = 14

function records() {
  let kept = {}
  try { kept = JSON.parse(localStorage.getItem(KEY)) || {} } catch {}
  return {
    best:kind => Number.isFinite(kept[kind]) ? kept[kind] : 0,
    save(kind,score) {
      kept[kind] = score
      try { localStorage.setItem(KEY,JSON.stringify(kept)) } catch {}
    }
  }
}

// `may`: whether a mode can start now; `begin`: the race gives way to it;
// `pointing(out)`: the way a free cursor points, or null without one.
export function action({ctx, game, ui, sound, may = () => true, begin = () => {}, pointing = () => null}) {
  const {motor} = game, {camera} = ctx
  const inside = edgesOf(ctx)
  const fight = createFight({cast:(a,b,r) => motor.cast(a,b,r,false),within:inside})
  const kept = records()
  const player = {position:motor.position,velocity:motor.velocity,aloft:false}
  const view = {eye:new Vector3(),dir:new Vector3()}
  const body = new Vector3()
  let scene = null, hold = 0, slow = 0, shake = 0, after = 0, level = 1
  const play = (name,...more) => sound.effect((bell,out) => sounds[name](bell,out,...more))
  const read = hud({camera,start,leave,strike,yank})

  function start(kind) {
    if (!may()) return
    // The same key again leaves the mode, or plays it once more at its end.
    if (fight.on && fight.kind === kind) return leave()
    if (kind === 'chase') level = fight.kind === 'chase' && fight.state === 'won' ? level+1 : fight.kind === 'chase' ? level : 1
    begin()
    scene ??= models(ctx)
    scene.hide()
    hold = slow = shake = after = 0
    fight.start(kind,level)
  }
  function leave() {
    if (fight.state === 'off') return
    fight.stop()
    scene?.hide()
    hold = slow = shake = 0
  }
  function look() {
    view.eye.copy(camera.position)
    if (!pointing(view.dir)) camera.getWorldDirection(view.dir)
    body.copy(motor.position)
    body.y += 1
  }
  function strike(foe) {
    if (!fight.on) return false
    look()
    const caught = fight.strike(foe)
    if (caught) motor.drop()
    heard()
    return caught
  }
  // The drone a click at (x, y) on the screen is on, with room to spare.
  const spot = new Vector3()
  function under(x, y) {
    if (fight.state !== 'play' || fight.kind === 'dodge' || fight.zip) return null
    let best = null, least = 1
    camera.updateMatrixWorld()
    for (const foe of fight.foes) {
      spot.copy(foe.p).applyMatrix4(camera.matrixWorldInverse)
      if (spot.z > -1) continue
      const wide = foe.size*1.5*camera.projectionMatrix.elements[5]*innerHeight*.5/-spot.z
      spot.applyMatrix4(camera.projectionMatrix)
      const off = Math.hypot((spot.x*.5+.5)*innerWidth-x,(.5-spot.y*.5)*innerHeight-y)/Math.max(34,wide)
      if (off < least && fight.reachable(foe)) { least = off; best = foe }
    }
    return best
  }
  const missed = () => play('miss')
  function yank() { if (fight.on) { look(); fight.yank(view); heard() } }

  // What the fight has said since the last tick, seen, heard and felt.
  function heard() {
    for (let n; (n = fight.poll());) {
      switch (n.type) {
        case 'ready':
          read.say(n.kind === 'dodge' ? 'Né đạn' : n.kind === 'hunt' ? 'Săn drone' : 'Rượt đuổi · Cấp '+n.level,
            n.kind === 'dodge' ? 'Đừng đứng yên: đu dây và đổi hướng để né' : ui.device === 'touch' ? 'Lao: phóng tới đạp · Giật: kéo rồi ném' : 'Bấm vào drone: lao tới đạp · F: giật ném',3.4)
          play('wave')
          break
        case 'wave':
          if (fight.kind === 'dodge') read.say('Màn '+n.wave,'Trụ '+STAGE_TIME+' giây · '+n.count+' drone'+(motor.position.y > 190 ? ' · Nhảy xuống!' : ''),2.4)
          else read.say('Đợt '+n.wave,n.count+' drone đang tới'+(motor.position.y > 190 ? ' · Nhảy xuống!' : ''),2.2)
          play('wave')
          break
        case 'clear': read.say(fight.kind === 'dodge' ? 'Sống sót!' : 'Sạch bóng!',fight.kind === 'dodge' ? '+50 máu' : '+30 máu',1.8); play('clear'); break
        case 'engage': read.say('Đuổi theo!','Đừng để nó thoát',1.8); play('wave'); break
        case 'guards': read.say('Viện binh!','2 drone tới cứu',1.6); play('wave'); break
        case 'web': scene.thread(n.foe); play('web'); ui.rumble?.(.15,.5,60); break
        case 'miss': play('miss'); break
        case 'lock': play('lock'); break
        case 'aim': play('aim'); break
        case 'shot': play('shot'); break
        case 'graze': read.pop(); play('graze'); break
        case 'spent': scene.blast(n.at,n.foe.size,n.v); shake = Math.max(shake,.4); play('boom',.5); break
        // Felt and heard by how near it is, and harmless.
        case 'boom': {
          const near = Math.max(0,1-n.at.distanceTo(body)/70)
          scene.boom(n.at,n.normal,n.size)
          shake = Math.max(shake,.8*near*near)
          play('boom',near)
          if (near > .6) ui.rumble?.(.35*near,.5*near,110)
          break
        }
        case 'hit':
          scene.spark(n.at)
          ctx.flourish?.('burst',n.at,.8)
          hold = .06
          shake = Math.max(shake,.4)
          read.pop()
          play('hit')
          ui.rumble?.(.4,.7,90)
          break
        case 'smash':
          scene.blast(n.at,n.foe.size,n.v)
          ctx.flourish?.('burst',n.at,1.3)
          hold = n.foe.kind === 'scout' ? .06 : .1
          shake = Math.max(shake,n.foe.kind === 'scout' ? .55 : .9)
          read.pop()
          play('smash',n.combo)
          ui.rumble?.(.7,.9,140)
          break
        case 'hurt':
          shake = Math.max(shake,.45)
          read.hurt(.4+n.amount/25)
          play('hurt')
          ui.rumble?.(.8,.4,160)
          break
        case 'won': case 'lost': {
          const won = n.type === 'won', best = kept.best(fight.kind)
          fight.score = Math.round(fight.score)
          const record = fight.score > best
          if (record) kept.save(fight.kind,fight.score)
          const facts = fight.kind === 'hunt' ? [['Đợt',fight.wave],['Hạ',fight.kills],['Combo','×'+fight.best]]
            : fight.kind === 'dodge' ? [['Màn',fight.wave],['Trụ được',clock(fight.lasted)],['Suýt trúng',fight.grazes]]
            : [['Cấp',fight.level],['Còn',clock(fight.left)],['Combo','×'+fight.best]]
          facts.best = Math.max(best,fight.score).toLocaleString('vi')
          slow = .7
          after = CARD
          read.result({kind:fight.kind,won,reason:n.reason,score:fight.score,facts,record})
          play(n.type)
        }
      }
    }
  }

  // Before the game's tick: a zip takes the line and the dive off the
  // player's hands, and jumps them off whatever they stand on.
  function steer(input) {
    if (!fight.zip) return
    input.grip = input.gripDown = input.gripUp = input.dive = false
    const {mode} = motor.action
    input.jump = input.jumpDown = !ALOFT.has(mode) && fight.zip.age < .2
  }
  // After it.
  function step(dt) {
    if (fight.state === 'off') return
    // A restart, or a course, puts the race back: the mode is over.
    if (!game.race.roaming) return leave()
    if (!fight.on && (after -= dt) <= 0) return leave()
    look()
    player.aloft = ALOFT.has(motor.action.mode)
    fight.step(dt,player,view)
    if (fight.pull && player.aloft && motor.action.mode !== 'swing') motor.velocity.copy(fight.pull)
    heard()
  }

  // The share of real time the game runs at now: a blow all but stops it
  // for a moment, and the last one slows it.
  function pace(elapsed) {
    if (hold > 0) { hold -= elapsed; return .04 }
    if (slow > 0) { slow -= elapsed; return .35 }
    return 1
  }

  // Before the picture is made. The view is set afresh every tick, so the
  // shake never adds up.
  function draw(dt, off) {
    read.draw(fight,dt,{idle:may() && game.race.state !== 'run',touch:ui.device === 'touch',off,body})
    if (fight.state === 'off') return
    if (dt > 0 && shake > .01) {
      camera.position.x += (Math.random()-.5)*shake
      camera.position.y += (Math.random()-.5)*shake
      camera.position.z += (Math.random()-.5)*shake
      shake *= Math.exp(-dt*9)
    }
    const hand = motor.action.hand === 1 ? 1 : 0
    scene.draw(fight,dt,fight.zip ? game.actor.wrists : [game.actor.wrists[hand]],body)
  }
  return {start,leave,strike,under,missed,yank,steer,step,pace,draw,fight,get on(){return fight.on}}
}
