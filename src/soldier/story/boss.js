// Colonel Khôi, fought at the last on the tower's second platform (ten.js), in
// parts that each ask for something else: behind two men with shields, who
// have to go first, for till then hardly a round reaches him; as a marksman
// who goes from tower to tower, so that one has to get into his blind side;
// and alone, close, with grenades, gone in his own smoke at each third of it.
// Hit in chapter 6 (`khoi: 'hurt'`) he limps, stands less, never climbs a
// tower and does not vanish. He is not killed by it: he goes down on his knees
// and stays so till the squad has said what becomes of him (`colonel`).
//
// He is one of the hired guns (../foes.js), told what to do from here, and the
// only one of them to use explosives. What he can take is kept apart from
// their hundred, and only plain numbers of it are told: `boss.share`, how much
// of a part is done, 0 to 1.
//
// He always gives warning: the red line before a marksman's shot, and a ring
// on the ground, WARN seconds before a grenade is even thrown.
import * as T from 'three'
import {khoiPaint,himself} from './khoi.js'
import {SIZE} from '../../ordnance/flight.js'
import {createIncoming} from '../incoming.js'
import {createCrew} from '../../squad/crew.js'
import {chestAt} from '../stance.js'

export const NAME = 'Đại tá Khôi'
// What each part takes: rounds in the body do some 36. What of it is left to
// him who is hurt; and how much of a round goes through while he is guarded.
export const PARTS = [950,700,1500], HURT = .7, GUARDED = .2
// The most that one tick can do to him, by a round and by a blast.
export const ROUND = 62, BLAST = 210
export const WARN = 1.2
const HP = 1000
const BLIND = 7, STREET = -19.2
// How long he stands there, his gun down, at what he is told of Vạc (ten.js):
// once in a run, and not again for those who fall and come back.
export const STILL = 4
const RUSH = [5.5,8], THROW = [6.5,9]
const any = ([a,b]) => a+(b-a)*Math.random()

// What is left of a part after a tick in which `lost` was taken off him.
export const wear = (left, lost, guarded = false) => Math.max(0,left-Math.min(lost,lost > 125 ? BLAST : ROUND)*(guarded ? GUARDED : 1))
// Which parts there are for him, by how he came out of chapter 6.
export const partsOf = khoi => khoi === 'hurt' ? [1,3] : [1,2,3]

export function createBoss({ctx, kit, motor, player, ground, foes, battle, wrecks, blaze, rifle, far, spoil = () => {}, crew = createCrew({motor,player,ground})}, {first, perches, high, last, away:exit = last}) {
  // The last of the men's bodies is kept for him.
  const man = foes.men.at(-1), cloth = khoiPaint(ctx,kit,true)
  man.figure.body.material = cloth
  himself(ctx,kit,man.figure.body)
  man.kept = true
  const boss = {name:NAME,on:false,phase:0,share:0,left:0,parts:PARTS.length,guards:0}
  // `part`: which of PARTS it is, whatever number it has in the row; `knelt`:
  // '' while he fights, then 'down', and what became of him.
  let beat = -1, part = 0, perch = 0, rush = 0, dash = 0, next = 0, warn = 0, over = false, tick = 0, blind = 0, hurt = false, whole = 1, knelt = '', gone = 0, limp = 0, still = 0, told = false, guards = []
  const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3()

  const nade = createIncoming(ctx,{name:'Khôi grenade',trace:(o,way,most) => rifle.trace(o,way,most),burst:at => (wrecks.burst ?? wrecks.blast)(at,SIZE.grenade,3)}), {target} = nade

  function smoke(p) {
    for (let k = 0; k < 26; k++) blaze.puff(a.set(p.x+(Math.random()-.5)*1.2,p.y+Math.random()*1.9,p.z+(Math.random()-.5)*1.2),b.set((Math.random()-.5)*2,Math.random(),(Math.random()-.5)*2),false)
  }
  // His own body and no other: the rest are passed over for a moment.
  function stand([x,z,y = STREET], skill, up = 0) {
    const spare = foes.men.filter(m => m !== man && !m.on)
    for (const m of spare) m.on = true
    man.on = man.dead = man.kept = false
    foes.enlist({x,z},skill,{high:up && y-STREET+up,fresh:4})
    if (!up) man.march.position.y = y+.1
    for (const m of spare) m.on = false
    man.kept = true
    man.hp = HP
    man.lord = true
    man.safe = false
    // He always knows where the player is.
    man.sure = true
    smoke(man.march.position)
  }
  // Somewhere the player is not already, and out of his arms' reach.
  const away = s => crew.off(s[0],s[1]), at = () => (man.prey && !man.prey.down ? man.prey : crew.nearest(man.march.position.x,man.march.position.z))
  // Places are [x, z, y], as the beats have them.
  const flat = s => [s[0],s[1]]
  function climb() {
    // Another than the one he is on: one with the player in sight, if there
    // is any, and the farther the better.
    const worth = s => Math.min(60,away(s))+(motor.geo.cast(a.set(s[0],(s[2] ?? STREET)+high+1.5,s[1]),chestAt(b,at().position,at().low),.03,false) > a.distanceTo(b)-.05 ? 200 : 0)
    const best = perches.map((s,k) => ({k,s,n:worth(s)})).filter(o => o.k !== perch-1).sort((p,q) => q.n-p.n)[0]
    blind = 0
    perch = best.k+1
    stand(best.s,9,high)
    man.next = 1.4
  }
  // Two with shields before him, more for a squad; they keep about him.
  const ring = {id:'khoi',r:3.4,yaw:0,down:[],killed(fallen) {
    if (!guards.includes(fallen)) return
    guards = guards.filter(m => m !== fallen)
    tell(guards.length ? 'Còn '+guards.length+' cận vệ' : 'Khôi không còn ai che','',guards.length ? null : 'goal')
  }}
  const tell = (head, line = '', cue = null) => { const news = {head,line,time:2.4}; battle.news = news; battle.told?.({news,...cue && {cue}}) }
  function cover() {
    const p = man.march.position, q = at().position, away_ = Math.atan2(q.z-p.z,q.x-p.x), y = p.y
    Object.assign(ring,{x:p.x,z:p.z})
    for (let k = 0; k < Math.min(4,1+crew.list.length); k++) {
      const turn = away_+(k%2 ? 1 : -1)*(.5+.5*(k >> 1)), spot = ground.settle(p.x+2.6*Math.cos(turn),p.z+2.6*Math.sin(turn))
      const m = spot && foes.enlist({x:spot[0]+.5,z:spot[1]+.5},1.1,{home:ring,plate:true,fresh:4})
      if (!m) continue
      // They stay with him: none goes round the player by himself.
      Object.assign(m,{calm:false,chief:true,range:12})
      m.march.position.y = y
      guards.push(m)
    }
  }
  function begin(which, story) {
    const {khoi} = story.now.facts, all = partsOf(khoi)
    hurt = khoi === 'hurt'
    part = which
    whole = PARTS[which-1]*(hurt ? HURT : 1)
    knelt = ''
    Object.assign(boss,{on:true,phase:Math.max(1,all.indexOf(which)+1),parts:all.length,share:0,left:whole})
    over = false
    rush = any(RUSH)
    next = 5
    warn = dash = still = 0
    told = !!story.now.broken?.missed
    perch = 0
    if (which === 2) return climb()
    const from = which === 1 ? first : last, spot = [from,...perches].filter(s => away(s) > 12)[0] ?? from
    place(spot,which === 1 ? 2.4 : 3.2)
    man.range = which === 1 ? 22 : 9
    if (which === 1) cover()
  }
  function place(spot, skill) {
    const free = ground.settle(...flat(spot))
    stand(free ? [free[0]+.5,free[1]+.5,spot[2]] : spot,skill)
  }
  function leave() {
    if (still > 0) wakes()
    smoke(man.march.position)
    foes.dismiss(man)
  }
  // On his knees, his rifle down, till they have decided; no round finds him.
  function kneel(where = null) {
    if (where || !man.on || man.dead) { place(where ?? last,1); man.first = true }
    knelt = 'down'
    gone = 0
    boss.on = false
    Object.assign(man,{safe:true,calm:true,halt:true,high:0,way:null,spot:null,burst:0,mark:0,turn:man.yaw,aim:false})
    man.arms.slow = 1
    for (const m of guards.splice(0)) if (m.on && !m.dead) foes.dismiss(m)
  }
  // And what they decided: he falls, he stays as he is, or he gets up and goes.
  function fate(what, dt) {
    man.adrift = 0
    if (man.dead || !man.on) return
    if (knelt === 'down' && what) {
      knelt = what
      if (what === 'kill') {
        man.safe = false
        const p = man.march.position
        far('distant',p,6)
        battle.hit({man,part:'body'},foes.wound({man,damage:HP*9,part:'body',at:a.copy(p).setY(p.y+.8).clone()},d.subVectors(p,at().position).setY(0).normalize()),false)
        return
      }
      if (what === 'spare') { man.halt = false; man.turn = null; const p = man.march.position; man.way = ground.route(p.x,p.z,exit[0],exit[1],5000) }
    }
    if (knelt !== 'spare') { man.low = 1; return }
    man.low = Math.max(0,man.low-1.4*dt)
    if ((gone += dt) > 3 && !man.way) { foes.dismiss(man); knelt = 'gone' }
  }
  // `whole`: with his body, too, if he lies there.
  function off(whole = false) {
    if (man.on && (whole || !man.dead)) { foes.dismiss(man); man.dead = false }
    for (const m of guards.splice(0)) if (m.on && !m.dead) foes.dismiss(m)
    boss.on = false
    knelt = ''
    man.arms.slow = 1
    warn = still = 0
    nade.off()
  }

  // Off to one side of the player, rifle down, and near him.
  function flank() {
    const p = man.march.position, q = at().position, side = Math.random() < .5 ? -1 : 1, from = Math.atan2(p.z-q.z,p.x-q.x)
    for (const turn of [1.5,1,2,.6]) for (const s of [side,-side]) {
      const spot = ground.settle(q.x+Math.cos(from+s*turn)*8.5,q.z+Math.sin(from+s*turn)*8.5)
      const way = spot && ground.route(p.x,p.z,spot[0]+.5,spot[1]+.5,5000)
      if (!way) continue
      man.way = way
      man.spot = null
      man.calm = true
      dash = 2.6
      return
    }
  }
  function alone(dt) {
    man.range = 9
    if (dash > 0 && ((dash -= dt) <= 0 || !man.way)) { dash = 0; man.calm = false; man.next = .35 }
    if ((rush -= dt) <= 0 && warn <= 0) { rush = any(RUSH); flank() }
    if (warn > 0) {
      // He stands and throws: no shot from him meanwhile.
      man.calm = true
      if ((warn -= dt) > 0) return
      man.calm = false
      man.next = .8
      const from = a.copy(man.march.position).setY(man.march.position.y+1.75).clone()
      nade.toss(from)
      far('toss',from,man.away)
    } else if ((next -= dt) <= 0 && !nade.flying && dash <= 0) {
      if (man.away < 6.5 || man.away > 38 || !man.seen) { next = .8; return }
      next = any(THROW)
      warn = WARN
      man.way = null
      // Where the player is, or will be if he goes on.
      const {position:q,velocity:v} = at()
      target.copy(q).addScaledVector(d.copy(v).setY(0),.5)
      target.y = motor.feet.below(target.x,q.y+.5,target.z,8)?.y ?? q.y
      far('pin',man.march.position,8)
    }
  }
  // He has himself in hand again.
  function wakes() { still = 0; Object.assign(man,{calm:false,halt:false,turn:null,next:.9}); next = Math.max(next,2.5) }
  // As he makes off he drops a gun: the marksman's, then the great one.
  const left = phase => spoil(phase === 2 ? 'awm' : 'minigun')
  const flight = dt => nade.step(dt,warn > 0 ? 1-warn/WARN : null)

  const fights = story => story.chapter.beats.flatMap((b,k) => b.kind === 'boss' ? [k] : [])
  function step(dt, now, story) {
    const b = story.beat
    if (b?.kind !== 'boss') {
      beat = -1
      if (nade.flying) flight(dt)
      // It is over: there he kneels, whoever takes the story on from here.
      if (b && now.at > Math.max(...fights(story))) {
        if (!knelt) { if (!ground.ready || crew.idle) return; if (now.facts.colonel) { knelt = now.facts.colonel; boss.on = false } else kneel(man.on && !man.dead ? null : last) }
        return fate(now.facts.colonel ?? null,dt)
      }
      if (!nade.flying && (boss.on || man.on && !man.dead)) off()
      return
    }
    if (beat !== now.at) {
      // Not before the ground about is known, and there is room to speak.
      if (!ground.ready || crew.idle) return
      beat = now.at
      begin(b.phase,story)
    }
    flight(dt)
    if (over || crew.idle) return
    man.adrift = 0
    man.known = 1
    guards = guards.filter(m => m.on && !m.dead)
    boss.guards = guards.length
    boss.name = NAME+(part === 1 && guards.length ? ' · còn '+guards.length+' cận vệ' : '')
    if (guards.length) Object.assign(ring,{x:man.march.position.x,z:man.march.position.z})
    // What was done to him since the last tick.
    const lost = HP-man.hp
    man.hp = HP
    if (lost > .01) {
      const was = boss.left, third = n => Math.floor(3*n/whole-1e-6)
      boss.left = wear(was,lost,part === 1 && guards.length > 0)
      boss.share = 1-boss.left/whole
      // He is not thrown off his aim by every round.
      man.flinch = Math.min(man.flinch,(tick = Math.max(0,tick)) > 0 ? 0 : .3)
      if (tick <= 0) tick = 2.2
      // From one tower to the next, at each third; and alone, out of sight
      // in his own smoke, and there again from another side.
      if (part === 2 && boss.left > 0 && third(was) !== third(boss.left)) { leave(); climb() }
      if (part === 3 && !hurt && boss.left > 0 && third(was) !== third(boss.left)) vanish()
    }
    tick -= dt
    // He drags a leg: quick for a moment, then hardly at all.
    man.arms.slow = hurt ? .42+.3*Math.max(0,Math.sin((limp += dt)*5.2)) : 1
    if (boss.left <= 0) {
      over = true
      if (part < 3) { left(part); return leave() }
      warn = 0
      nade.off()
      smoke(man.march.position)
      kneel()
      return
    }
    if (!told && now.broken?.missed) { told = true; still = STILL; warn = dash = 0; tell('Khôi đứng sững lại','Nòng súng hạ xuống rồi') }
    if (still > 0) {
      // Upright, his red line out: an opening, till he has himself in hand again.
      if ((still -= dt) <= 0) return wakes()
      Object.assign(man,{calm:true,halt:true,aim:false,way:null,spot:null,burst:0,mark:0,turn:man.yaw,next:.6})
      return
    }
    if (part === 3) alone(dt)
    // No sitting him out: with nothing to shoot at he goes to another tower.
    else if (part === 2) { if ((blind = man.seen ? 0 : blind+dt) > BLIND) { leave(); climb() } }
    else man.range = Math.max(man.range,16)
  }
  function vanish() {
    const q = at(), back = Math.atan2(-Math.cos(motor.yaw ?? 0),-Math.sin(motor.yaw ?? 0))
    leave()
    warn = dash = 0
    let best = null
    for (let k = 0; k < 14; k++) {
      const turn = back+(Math.random()-.5)*2.6, r = 11+Math.random()*5, s = ground.settle(q.position.x+r*Math.cos(turn),q.position.z+r*Math.sin(turn))
      if (s && away([s[0],s[1]]) > 9) { best = [s[0]+.5,s[1]+.5,last[2]]; break }
    }
    stand(best ?? last,3.2)
    man.range = 9
    man.next = 1.3
    rush = any(RUSH)
    next = 4
    tell('Khôi biến vào khói','Ông ta vòng ra phía khác')
  }
  return {boss,man,step,
    // Whether a ring is on the ground now.
    get warned() { return nade.ring.visible },
    // How it stands with him once he is beaten.
    get knelt() { return knelt },
    // Fallen, or from the start: he stands up again with the beat (step).
    reset() { off(true); beat = -1; over = false; tick = 0; Object.assign(boss,{share:0,guards:0,name:NAME}) },
    // For the other machines: how he stands, the ring and what he has thrown.
    pack:() => [boss.on ? 1 : 0,boss.phase,Math.round(boss.share*1000)/1000,boss.parts,part,boss.guards,...nade.pack()],
    watch(dt, told) {
      if (!told) return
      const [on,phase,share,parts,which,n,red,ball] = told
      if (boss.on && share >= 1 && boss.share < 1 && which < 3) left(which)
      Object.assign(boss,{on:!!on,phase,share,parts,guards:n,name:NAME+(which === 1 && n ? ' · còn '+n+' cận vệ' : '')})
      if (nade.watch(dt,red,ball)) far('pin',man.march.position,8)
    }}
}
