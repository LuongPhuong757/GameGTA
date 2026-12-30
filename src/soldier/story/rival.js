// A duel with one of those who once belonged to the squad: Kền (ken.js), Vạc
// (vac.js), Nhạn (nhan.js). Here is what the three have in common; how each of
// them fights is his own file's, and asks for something else every time.
//
// He is one of the hired guns (../foes.js), whose last body is kept for him,
// and he is `led`: where he goes, when he fires and at what is settled here
// and nowhere else. What he can take is kept apart from their hundred, a part
// at a time, and each part goes by steps: more than what is left of a step no
// round and no blast takes off him, so that the best rifle in the world does
// not end it at once; then for a moment nothing goes through, and he does
// something else. So it takes about as long for one player as for five, for
// whom he can take more (TOUGH).
//
// He always gives warning: a red ground, a red line, or his own voice. When
// someone gets nowhere for a while he is told what to look for (`hint`).
//
// A beat of kind 'boss' with a `phase` is a part of the duel. What he does
// before and after it hangs on the beat's `rival`: 'wait' he stands there and
// can be spoken to; 'down' he is on his knees; 'gone' he gets up and leaves;
// 'dead' he falls and lies there; 'laid' he lies there already, at his `grave`.
// In any other beat he is not there. `bare`: the mask is off, if there is one.
import * as T from 'three'
import {createPart,STATURE} from '../heroes.js'
import {createDanger} from '../danger.js'
import {createCrew} from '../../squad/crew.js'
import {wrap} from '../march.js'
import {listen} from './houses.js'

// How much more he can take from two players, three, and so on: less than so
// many times as much, for they cannot all have him before them at once.
export const TOUGH = [1,1.6,2.1,2.5,2.8]
export const toughOf = players => TOUGH[Math.max(0,Math.min(TOUGH.length,Math.floor(players) || 1)-1)]
// The most that one tick can do to him, by a round and by a blast.
export const ROUND = 62, BLAST = 210
// How long nothing goes through after a step; after how long without one a hint
// is given, and again.
export const SHUT = 2.2, SLOW = 38, AGAIN = 26
const HP = 1000

/* What is left of a part after a tick that would have taken off `lost`: no
   further than to the end of the step it was in. `whole`, of so many `steps`. */
export function worn(left, lost, whole, steps) {
  const one = whole/steps, floor = one*Math.max(0,Math.ceil(left/one-1e-6)-1)
  return Math.max(floor,left-Math.min(lost,lost > 125 ? BLAST : ROUND))
}
// How far from the way he looks a round comes from, 0 before him, pi behind.
export const behind = (yaw, way) => { const l = Math.hypot(way.x,way.z); return l > 1e-6 ? Math.acos(Math.max(-1,Math.min(1,(way.x*Math.sin(yaw)+way.z*Math.cos(yaw))/l))) : Math.PI/2 }

/* `spec`: {id: of his body (../heroes.js) and face, name, about: who that is, under it, gun, hold, worth, first: where
   he stands [x, z, y], yaw, exit: which way he leaves, grave: where he is found, parts: [{whole, steps,
   hint: [head, line], begin(r), step(r, dt), turned(r, n): a step done}],
   mail(r, part, way): how much of a round goes through, struck(r, from, to),
   blast(r, at, near): what the squad fires, show(r, dt): on every machine, off(r), pack(r),
   watch(r, told)}. `r`: what is given to all of these. */
export function createRival(env, spec) {
  const {ctx, motor, player, ground, foes, battle, blaze, far, marks, loot = null, crew = createCrew({motor,player,ground})} = env
  const man = foes.men.at(-1), danger = createDanger(ctx)
  // His own body in place of the man's.
  const looks = createPart(ctx,spec.id)
  man.kept = true
  man.figure.root.scale?.setScalar(STATURE[spec.id] ?? 1)
  const boss = {name:spec.name,about:spec.about,on:false,phase:1,share:0,left:0,parts:spec.parts.length,step:0,mode:''}
  const a = new T.Vector3(), b = new T.Vector3(), aim = new T.Vector3()
  let beat = -1, part = null, whole = 1, over = false, shut = 0, slow = 0, flinch = 0, bared = false, gone = 0, role = '', spark = 0

  const at = () => (man.prey && !man.prey.down && !man.prey.away ? man.prey : crew.nearest(man.march.position.x,man.march.position.z))
  const tell = (head, line = '', cue = null) => { const news = {head,line,time:2.8}; battle.news = news; battle.told?.({news,...cue && {cue}}) }
  function smoke(p = man.march.position, n = 22) {
    for (let k = 0; k < n; k++) blaze.puff(a.set(p.x+(Math.random()-.5)*1.2,p.y+Math.random()*1.9,p.z+(Math.random()-.5)*1.2),b.set((Math.random()-.5)*2,Math.random(),(Math.random()-.5)*2),false)
  }
  const r = {man,boss,env,crew,danger,tell,smoke,at,spec,mode:'',t:0,data:{},
    // On to doing something else, for the time being (`mode`, `t`).
    turn(mode) { r.mode = boss.mode = mode; r.t = 0 },
    // Looks that way, no faster than `rate` radians a second.
    face(yaw, rate, dt) { const by = wrap(yaw-r.yaw); r.yaw += Math.max(-rate*dt,Math.min(rate*dt,by)); man.turn = r.yaw; return Math.abs(by) },
    toward:p => Math.atan2(man.march.position.x-p.x,man.march.position.z-p.z),
    away:p => Math.hypot(man.march.position.x-p.x,man.march.position.z-p.z),
    // Whether nothing stands between his eyes and a place.
    sees:(p, up = 1.2) => motor.geo.cast(a.copy(man.march.position).setY(man.march.position.y+1.5),b.set(p.x,p.y+up,p.z),.03,false) > a.distanceTo(b)-.05,
    go(x, z, hurry = false) { const p = man.march.position; man.way = ground.route(p.x,p.z,x,z,5000); man.hurry = hurry; man.halt = false; return !!man.way },
    stop() { man.way = null; man.hurry = false },
    // Hands down and dazed: that is when to shoot him.
    open(s) { man.daze = s; man.aim = false; r.stop() },
    get opened() { return man.daze > .05 },
    // A round along the way he looks, `wide` radians astray, at whoever is
    // nearest to that line.
    fire(wide, harm, reach = 30) {
      const p = man.march.position, sx = -Math.sin(man.yaw), sz = -Math.cos(man.yaw)
      let near = null, least = Infinity
      for (const c of crew.up()) {
        const dx = c.position.x-p.x, dz = c.position.z-p.z, along = dx*sx+dz*sz, off = Math.abs(dx*sz-dz*sx)
        if (along > 0 && off/Math.max(2,along) < least) { least = off/Math.max(2,along); near = {c,along} }
      }
      if (near) man.prey = near.c
      const l = near && least < .5 ? near.along : reach*.6, q = man.prey.position
      aim.set(p.x+sx*l,near && least < .5 ? q.y+(man.prey.low?.stance === 2 ? .3 : man.prey.low?.stance ? .7 : 1.15) : p.y+.6,p.z+sz*l)
      man.mind = aim
      foes.fire(man,l,{at:aim,wide,harm})
    },
    hurt(c, harm) { c.struck(harm,man,'round') }}

  // Rounds that glance off him: sparks, and the ring of it.
  man.mail = null
  const mail = (what, way, p) => {
    if (shut > 0 || !boss.on) return 0
    const k = spec.mail?.(r,what,way) ?? 1
    if (k < .5 && performance.now()-spark > 70 && p) { spark = performance.now(); marks?.hit?.(p,a.copy(way).negate().normalize(),{small:false,metal:true}); far('ricochet',p,p.distanceTo(ctx.camera.position)) }
    return k
  }
  // His own body and no other: the rest are passed over for a moment.
  function stand([x,z,y = -19.2]) {
    const spare = foes.men.filter(m => m !== man && !m.on)
    for (const m of spare) m.on = true
    man.on = man.dead = man.kept = false
    foes.enlist({x,z},spec.skill ?? 2,{fresh:4})
    for (const m of spare) m.on = false
    man.kept = true
    man.march.position.y = y+.1
    man.yaw = r.yaw = spec.yaw ?? r.toward(at().position)
  }
  // Where he is, or, if he is nowhere, at his place: a free spot by it.
  function here(place = spec.first) {
    if (!man.on || man.dead) { const s = ground.settle(place[0],place[1]); stand(s ? [s[0]+.5,s[1]+.5,place[2]] : place) }
    Object.assign(man,{hp:HP,lord:true,led:true,sure:true,worth:spec.worth ?? 1,mail,known:1,adrift:0,rests:true})
    man.arms.slow = 1
    dress()
  }
  const dress = () => { man.figure.wear(spec.gun); man.pose.hold = spec.hold ?? 'rifle' }
  function still(low) { r.stop(); Object.assign(man,{safe:true,halt:true,aim:false,daze:0,plate:0}); man.lowly = low }
  function begin(n) {
    here()
    part = spec.parts[n-1]
    whole = part.whole*toughOf(crew.list.length)
    Object.assign(man,{safe:false,halt:false,lowly:0,low:0})
    Object.assign(boss,{on:true,phase:n,share:0,left:whole,step:0})
    over = false
    shut = slow = 0
    danger.off()
    r.yaw = man.yaw
    part.begin(r)
  }
  function off() {
    if (man.on) { foes.dismiss(man); man.dead = false }
    man.rests = false
    boss.on = false
    boss.mode = r.mode = ''
    danger.off()
    spec.off?.(r)
  }
  function fall() {
    if (!man.on || man.dead) return
    Object.assign(man,{safe:false,mail:null,rests:true})
    const p = man.march.position
    foes.wound({man,damage:HP*20,part:'body',at:a.copy(p).setY(p.y+1.1).clone()},b.subVectors(p,at().position).setY(0).normalize().clone())
  }
  // Towards where he leaves, as far as the ground is known; that is no more
  // than some dozen metres about the players.
  function leave() {
    const [x,z] = spec.exit ?? spec.first, p = man.march.position
    return Math.hypot(x-p.x,z-p.z) > 3 && [1,.7,.5,.35,.22,.12].some(k => r.go(p.x+(x-p.x)*k,p.z+(z-p.z)*k))
  }
  // What he is about in a beat that is no fight.
  function act(what, dt) {
    boss.on = false
    danger.off()
    if (role !== what) {
      if (what === 'laid' && man.on) { foes.dismiss(man); man.dead = false }
      if (what !== 'dead' || man.on) here(what === 'wait' ? spec.first : what === 'laid' ? spec.grave : spec.last ?? spec.first)
      role = what
      gone = 0
      spec.off?.(r)
      if (what === 'dead') return fall()
      still(what === 'down' || what === 'laid' ? 1 : 0)
      if (what === 'gone') { man.halt = false; man.turn = null; man.safe = true; leave() }
    }
    // He has to have stood there for a moment before he can fall from it; that
    // is not seen, nor heard.
    if (what === 'laid' && (gone += dt) > .4 && man.on && !man.dead) { fall(); heard = true }
    if (man.dead || !man.on) return
    man.adrift = 0
    man.low += ((man.lowly ?? 0)-man.low)*Math.min(1,3*dt)
    if (what === 'gone') {
      const p = man.march.position, was = Math.floor(gone*2)
      gone += dt
      if (Math.floor(gone*2) === was) return
      // On again from where the known ground ended.
      const on = !!man.way || leave(), far = crew.off(p.x,p.z)
      // Taken away behind a corner or far off, not under their eyes.
      if (gone > 3 && (far > 70 || far > 14 && !crew.up().some(c => r.sees(c.position))) || !on && (far > 40 || gone > 40)) foes.dismiss(man)
      return
    }
    r.face(r.toward(at().position),2.4,dt)
  }

  function step(dt, now, story) {
    const beatNow = story.beat, what = beatNow?.kind === 'boss' ? 'fight' : beatNow?.rival ?? null
    r.now = now; r.story = story
    // He is on his way out, or lies there: no one takes him off while he is seen.
    if (!what && role === 'gone' && man.on && !man.dead) return act('gone',dt)
    if (!what && (role === 'dead' || role === 'laid') && man.on && crew.off(man.march.position.x,man.march.position.z) < 45) return
    if (!what) { if (role === 'dead' || role === 'laid') { role = ''; man.rests = false } else if (role || boss.on) { role = ''; off() } beat = -1; return }
    if (!ground.ready || crew.idle) return
    looks.bare(bared = !!beatNow.bare)
    if (what !== 'fight') { beat = -1; return act(what,dt) }
    if (beat !== now.at) { beat = now.at; role = 'fight'; begin(beatNow.phase) }
    man.adrift = 0
    man.known = 1
    if (over) return
    const lost = HP-man.hp
    man.hp = HP
    shut = Math.max(0,shut-dt)
    slow += dt
    if (lost > .01) {
      const n = part.steps, was = Math.ceil(boss.left/whole*n-1e-6)
      boss.left = worn(boss.left,lost,whole,n)
      boss.share = Math.min(1,1-boss.left/whole)
      flinch = Math.max(0,flinch)
      man.flinch = Math.min(man.flinch,flinch > 0 ? 0 : .3)
      if (flinch <= 0) flinch = 2.2
      if (Math.ceil(boss.left/whole*n-1e-6) < was) { boss.step++; shut = SHUT; slow = 0; man.daze = 0; if (boss.left > 0) { boon(); part.turned?.(r,boss.step) } }
    }
    flinch -= dt
    // As it may be told to be over from without (tools/soldier/play.mjs).
    if (boss.left <= 0 || boss.share >= 1) {
      over = true
      boss.share = 1
      danger.off()
      still(1)
      boss.on = beatNow.phase < boss.parts
      spec.off?.(r)
      return
    }
    r.t += dt
    part.step(r,dt)
    if (slow > SLOW) { slow = SLOW-AGAIN; tell(...part.hint) }
  }
  // The one round that fells him is not the squad's.
  let heard = false
  function shot() { if (!man.on || !man.dead) heard = false; else if (!heard) { heard = true; far('distant',man.march.position,30) } }
  // No men fall here whose rounds could be picked up: at each step some lie
  // where he was, and something to bind a wound with by whoever is badly hurt.
  function boon() {
    if (!loot) return
    const p = man.march.position
    if (env.gear?.()?.rack?.short !== false) loot.add('ammo',a.copy(p).setX(p.x+.8).clone())
    if (battle.health < 62) loot.add('bandage',a.copy(motor.position).add(b.set(1,0,.6)).clone())
  }

  // What the squad fires and throws, wherever it lands: for what he has by him.
  if (env.fired && (spec.struck || spec.blast)) listen({crew,foes,marks,wrecks:env.wrecks,fired:env.fired,geo:motor.geo},{counts:() => boss.on && !over && !foes.following,
    round:(from, to) => { if (from) spec.struck?.(r,from,to) },blast:(p, near) => spec.blast?.(r,p,near)})
  return Object.assign(r,{step,reset() { off(); beat = -1; role = ''; over = false },
    show(dt) { looks.step(man.on ? man : null); if (boss.on || role) dress(); if (role === 'laid' && man.on) man.figure.root.visible = gone > 2.4; shot(); spec.show?.(r,dt) },
    // For the other machines: how he stands, what is red on the ground, and
    // what else he has of his own. The first: whether it is a fight, 1, and whether the mask is off, 2.
    pack:() => [(boss.on ? 1 : 0)+(bared ? 2 : 0),boss.phase,Math.round(boss.share*1000)/1000,boss.step,boss.mode,shut > 0 ? 1 : 0,danger.pack(),spec.pack?.(r) ?? 0],
    watch(dt, told) {
      looks.step(man.on ? man : null)
      if (!Array.isArray(told)) return
      const on = told[0]&1, [,phase,share,n,mode,closed,red,more] = told
      if (on && n > boss.step) boon()
      looks.bare(!!(told[0]&2))
      Object.assign(boss,{on:!!on,phase,share,step:n,mode})
      r.mode = mode
      shut = closed ? .2 : 0
      man.mail = on ? mail : null
      if (man.on && !man.dead) dress()
      shot()
      if (danger.watch(red)) far('pin',man.march.position,8)
      spec.watch?.(r,more,dt)
      spec.show?.(r,dt)
    }})
}
