// Guards who do not know the player is there. Each walks his beat, and grows
// surer of what he sees or hears till he is certain; then he and his team
// fight as any others do (../foes.js), one team at a time. Half sure, he stops
// and looks, and then goes to see for himself, one of a team at a time. A
// team that has lost him searches about the last place it saw him, and then
// goes back to its beat. One who comes upon a comrade's body, or hears him
// fall, goes there too, and then his team searches about it.
//
// In a beat with `quiet` (director.js) there is a bell to be kept from
// ringing: once a team has the player one of them, marked over his head,
// stands and calls the rest by radio. Shot, he drops it, and another has to
// begin anew; and if they lose sight of the player they give it up.
//
// And the one man who sees the player and lets him go, and what becomes of
// him, by a fact of the story's (`fate`).
import {Vector3} from 'three'
import {FIELD} from '../foes.js'
import {berths} from '../few.js'
import {createCrew,strength} from '../../squad/crew.js'
import {met} from './director.js'
import {createDeed} from './deed.js'

// How far a guard sees well, and to the sides of where he looks (radians);
// from where he turns to look; how near men are there at all.
export const SIGHT = 36, CONE = .95, SIDE = 1.45, TURNS = .4
const REAL = 112, GONE = 136, SHOT = 75
// How long he looks before he goes to see, and how long that may take; how
// long out of their sight till a team searches, for how long and how far about.
const LOOK = 1.6, GOING = 16, LOSE = 4.5, SEARCH = 20, ABOUT = 11
// How long one of them has to call, and how long after him the next begins.
export const CALL = 10
const PASSES = 1.5
// How far off a body is seen by who looks that way, from how near it is
// known for what it is, how far its fall is heard, and how long it lies.
const BODY = 24, KNOWN = 3.2, FALLS = 6, LIES = 45
// In the dark he makes out no more than what is near, unless his torch falls
// on it: how far that reaches, and to each side; and how much farther off
// everything else seems.
export const BEAM = [30,.34], DIM = 2.3
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
const clamp = (v,a,b) => Math.max(a,Math.min(b,v))
// How far off a man moving so fast is heard: not at all at a walk. A car
// is heard whatever its speed.
export const heard = (speed, car = false) => car ? 32 : speed < 2.6 ? 0 : speed < 6.5 ? 7 : 17

// How many times farther off `him` seems to `man` for the dark about him,
// `him.dark` from 0 to 1.
export function veiled(man, him) {
  if (!him.dark) return 1
  const dx = him.x-man.x, dz = him.z-man.z
  return Math.hypot(dx,dz) < BEAM[0] && Math.abs(wrap(Math.atan2(-dx,-dz)-man.yaw)) < BEAM[1] ? 1 : 1+(DIM-1)*him.dark
}

/* How fast a guard's doubt grows, a second; 1 is certainty. `guard`: {x, z,
   yaw}, looking along (-sin yaw, -cos yaw); `him`: {x, z, speed, car, dark}; `clear`:
   nothing stands between them. */
export function notice(guard, him, clear) {
  const dx = him.x-guard.x, dz = him.z-guard.z, near = Math.hypot(dx,dz), d = near*veiled(guard,him)
  const off = Math.abs(wrap(Math.atan2(-dx,-dz)-guard.yaw))
  let rate = 0
  // At arm's length he feels him there; but from behind, and with no step to
  // be heard, there is time for a dagger.
  if (clear && near < 2) rate = off > SIDE && him.speed < 2.6 ? .5 : 3
  else if (clear && off < CONE && d < SIGHT) rate = .22+2.4*(1-d/SIGHT)**2
  else if (clear && off < SIDE && d < 13) rate = .5*(1-d/13)+.12
  // Someone who keeps still, or walks, is less easily made out; one who is
  // crouched less again, and one who lies flat hardly at all.
  if (near >= 2) rate *= (him.speed < .4 ? .5 : him.speed < 2.6 ? .7 : 1)*[1,.65,.4][him.stance ?? 0]
  const ear = heard(him.speed,him.car)
  if (near < ear) rate = Math.max(rate,.35+.9*(1-near/ear))
  return rate
}

// No more than so many of them at a time have him: here he is to go unseen.
const TOGETHER = 3

/* `teams`: [{name, when, roll, men: [{beat: [[x, z], ...], yaw, plate, pair}]}],
   `plate`: he has a shield; `pair`: he is only there for a squad; `when`,
   `roll`: the team is only there if so (director.js); `name`: a beat of kind
   'clear' at a place of that name lasts till they are down. `spares`: {from,
   by, stand, away, fate}, or what gives that for the story as it stands: the
   man of the beats with `spares`, `by` his way there, and `fate` the fact that
   says, after them, whether he goes `away` ('friend', or none), stays where he
   is ('bound') or is shot ('dead'): while a beat with `spares` still lasts, on
   the moment that `shot` is in `now.broken` (director.js, a line that `sets`),
   the rifle of the one of the squad nearest to him being up till then without
   his asking (deed.js). `calls(facts)`: how long a call takes.
   See ../index.js for `env`. */
export function createStealth(env, {teams, spares, calls = () => CALL}) {
  const {last} = env
  const {motor, drive, wrecks, arms, player, ground, foes, battle, say, crew = createCrew({motor,player,ground,arms})} = env
  if (drive) crew.drive ??= drive
  const list = teams.flatMap((t,team) => t.men.map(m => ({...m,team,name:t.name,x:m.beat[0][0],z:m.beat[0][1],down:false,man:null,doubt:0,calmer:0,sure:0,next:0,last:null,looked:0,going:0,peek:0,off:false,paces:null})))
  // The teams that have him; and those that have lost him, by how long they
  // have searched about where.
  const awake = new Set(), lost = new Map(), hunt = new Map()
  const deed = createDeed(env)
  for (const g of list) {
    const all = list.filter(o => o.team === g.team)
    // What he fights from once alarmed: about where his team was.
    g.home = {x:g.x,z:g.z,r:13,yaw:g.yaw,quiet:() => fell(g),down:[]}
    g.all = all
  }
  const fired = () => crew.list.reduce((n,c) => n+(c.shots || 0),0)
  let shots = fired(), bangs = wrecks?.bangs, him = null, spoke = 0, had = -1
  const here = g => g.man?.on && !g.man.dead && g.man.home === g.home
  // The story as it last was; who is there at all, as it stands.
  let tale = {}
  const fits = g => { const t = teams[g.team]; return met(t.when,tale.facts ?? {}) && (!t.roll || tale.run?.rolls[t.roll[0]] === t.roll[1]) && (!g.pair || crew.list.length > 1) }
  const tell = (head, line, time = 2.6, cue = null) => { const news = {head,line,time}; battle.news = news; if (cue) say(cue); battle.told?.({news,...cue && {cue}}) }

  // Those who lie where they fell, for others to come upon.
  const bodies = []
  const lay = (man, x, z, found = false) => bodies.push({man,gen:man.gen,x,z,t:0,found})
  function lie(dt) {
    for (const b of [...bodies]) {
      if ((b.t += dt) > LIES || b.man.gen !== b.gen || !b.man.on) bodies.splice(bodies.indexOf(b),1)
      else if (b.man.gone > 8) b.man.gone = 8
    }
  }
  const from = new Vector3(), to = new Vector3()
  function sees({man}, b) {
    const p = man.march.position, dx = b.x-p.x, dz = b.z-p.z, d = Math.hypot(dx,dz)
    if (d < KNOWN) return true
    if (d > BODY || Math.abs(wrap(Math.atan2(-dx,-dz)-man.yaw)) > CONE || !motor.geo) return false
    from.set(p.x,p.y+1.55,p.z); to.set(b.x,p.y+.35,b.z)
    return motor.geo.cast(from,to,.03,false) > from.distanceTo(to)-.5
  }
  // What he makes of it: over there, by and by, and then all of them about it.
  function startle(g, b) {
    Object.assign(g,{doubt:Math.max(g.doubt,.85),calmer:2.5,last:{x:b.x,z:b.z}})
    if (Math.hypot(b.x-g.x,b.z-g.z) > KNOWN) return
    b.found = true
    hunt.set(g.team,{t:0,x:b.x,z:b.z})
    for (const o of g.all) if (here(o)) { o.going = o.looked = 0; o.doubt = Math.min(o.doubt,.3); Object.assign(o.man,{way:null,halt:false,turn:null,wait:0}); o.off = true }
    tell('Chúng thấy xác đồng bọn','Cả cụm đang lục soát quanh đó, tránh xa ra')
  }

  function fell(g) {
    g.down = true
    if (g.man) {
      lay(g.man,g.x,g.z)
      for (const o of list) if (o !== g && here(o) && !awake.has(o.team) && Math.hypot(o.x-g.x,o.z-g.z) < FALLS) Object.assign(o,{doubt:Math.max(o.doubt,.6),calmer:2,last:{x:g.x,z:g.z}})
    }
    if (g.all.some(o => !o.down && fits(o))) return
    awake.delete(g.team); lost.delete(g.team); hunt.delete(g.team)
    const left = new Set(list.filter(o => !o.down && fits(o)).map(o => o.team)).size
    if (left) battle.heard('team',{teams:left})
    else { battle.news = {head:'Hết lính canh',line:'',time:2.4}; battle.told?.({news:{...battle.news}}) }
  }
  // A whole team at once, unless another still has him.
  function rouse(g) {
    if (awake.has(g.team)) return true
    const busy = list.filter(o => awake.has(o.team) && here(o) && o.man.away < FIELD).length+foes.hunters
    // No more at him than that; but who is shot at fights.
    if ((busy && busy+g.all.filter(here).length > TOGETHER || battle.camps?.engaged || battle.prowl?.engaged) && !g.all.some(o => here(o) && o.man.stung)) return false
    const again = hunt.delete(g.team)
    awake.add(g.team)
    lost.set(g.team,{t:0,x:g.last?.x ?? g.x,z:g.last?.z ?? g.z})
    for (const o of g.all) if (here(o)) {
      o.sure = 1.6
      o.going = o.looked = 0
      o.off = true
      Object.assign(o.man,{calm:false,halt:false,aim:false,turn:null,way:null,wait:0,aware:.2,range:18})
      Object.assign(o.home,{x:o.man.march.position.x,z:o.man.march.position.z})
    }
    if (again) return true
    tell('Bị phát hiện',bell ? 'Một tên đang gọi bộ đàm: hạ hắn, hoặc chạy khỏi tầm mắt chúng' : 'Hạ cụm lính này, hoặc chạy khỏi tầm mắt chúng',2.6,'wave')
    return true
  }
  // Out of the sight of all of a team that has him: they search for him, or,
  // when the beat with the watch is over (`on`), let him be.
  function lose(dt, on) {
    for (const [team,s] of lost) {
      const men = list.filter(o => o.team === team && here(o)), eyes = men.find(o => o.man.seen)
      if (eyes) { const p = (eyes.man.prey ?? crew.nearest(eyes.x,eyes.z)).position; Object.assign(s,{t:0,x:p.x,z:p.z}); continue }
      if ((s.t += dt) < LOSE) continue
      awake.delete(team); lost.delete(team)
      for (const o of men) { o.doubt = o.calmer = o.sure = 0; Object.assign(o.man,{calm:true,way:null,wait:Math.random(),stung:false}) }
      if (!on || !men.length || !ground) continue
      hunt.set(team,{t:0,x:s.x,z:s.z})
      tell('Chúng mất dấu bạn','Chúng đang lục soát quanh đây, đừng để bị thấy lại')
    }
    for (const [team,s] of hunt) if ((s.t += dt) > SEARCH || !on) {
      hunt.delete(team)
      for (const o of list) if (o.team === team && here(o)) Object.assign(o.man,{aim:false,halt:false,turn:null,way:null})
    }
  }
  // The bell of the beat it is at, while it can still ring; and who calls.
  let bell = null, call = null
  function hang() { if (call?.g.man && here(call.g)) call.g.man.halt = false; call = null }
  function ring(dt, now) {
    const men = bell ? list.filter(g => awake.has(g.team) && here(g)) : []
    if (!men.length) return hang()
    if (!call || !men.includes(call.g)) {
      hang()
      call = {g:men.reduce((a,b) => crew.off(b.x,b.z) > crew.off(a.x,a.z) ? b : a),t:-PASSES}
    }
    // Hit or stunned he falters.
    const {man} = call.g
    man.halt = true
    if (!(man.flinch > 0 || man.daze > 0)) call.t += dt
    if (call.t < calls(now.facts ?? {})) return
    now.broken[bell] = 1
    hang()
    tell('Chuông báo động!','Cả khu đã thức, chúng đang kéo tới',3,'wave')
  }
  // To a place about there, by a way that leads round what stands between.
  function off(man, x, z, most = 4000) {
    const p = man.march.position, at = ground.settle(x,z)
    return at && Math.hypot(at[0]+.5-p.x,at[1]+.5-p.z) > 1.2 && ground.route(p.x,p.z,at[0]+.5,at[1]+.5,most) || null
  }
  // One with a single place to watch from takes a step to the side and back,
  // where there is room for it.
  function aside(g) {
    const [x,z] = g.beat[0], c = Math.cos(g.home.yaw), s = Math.sin(g.home.yaw)
    for (const way of [1,-1]) if ([.9,1.7,2.4].every(r => ground.open(Math.floor(x+c*way*r),Math.floor(z-s*way*r)))) return [[x,z],[x+c*way*1.7,z-s*way*1.7]]
    return g.beat
  }
  function guard(g, dt, loud, place) {
    const d = crew.off(g.x,g.z)
    // Whom of the squad he makes out best.
    let p = crew.nearest(g.x,g.z).position
    if (!here(g)) {
      g.man = null
      // One who is sought is there even if the player comes upon his place.
      // Of those far off no more than may be about (growth.js).
      if (d > 50 && berths(foes,strength(crew),'house') < 1) return
      if (g.down || !fits(g) || d > REAL || d < (g.name && g.name === place ? 2 : 8)) return
      g.man = foes.enlist({x:g.x,z:g.z},.9,{home:g.home,plate:!!g.plate})
      if (!g.man) return
      Object.assign(g.man,{range:0,wait:Math.random()*2,known:0})
      if (awake.has(g.team)) g.man.calm = false
      return
    }
    const {man} = g, at = man.march.position
    g.x = at.x; g.z = at.z
    if (d > GONE) return foes.dismiss(man)
    g.sure = Math.max(0,g.sure-dt)
    if (awake.has(g.team)) return
    let rate = 0
    for (const c of crew.up()) {
      const {position:q,velocity:v} = c, n = notice({x:at.x,z:at.z,yaw:man.yaw},{x:q.x,z:q.z,speed:Math.hypot(v.x,v.z),car:!!c.car,stance:c.low?.stance ?? 0},man.seen && (man.prey ?? c) === c)*(hunt.has(g.team) ? 1.8 : 1)
      if (n > rate) { rate = n; p = q }
    }
    if (rate > 0) { g.doubt = Math.min(1,g.doubt+rate*dt); g.calmer = 1.6; g.last = {x:p.x,z:p.z} }
    else if ((g.calmer -= dt) < 0) g.doubt = Math.max(0,g.doubt-.3*dt)
    if ((g.peek -= dt) <= 0) {
      g.peek = .25+Math.random()*.15
      const b = bodies.find(b => !b.found && sees(g,b))
      if (b) startle(g,b)
    }
    if (man.stung || loud && d < SHOT) { g.doubt = 1; g.calmer = 3; g.last = {x:p.x,z:p.z} }
    if (g.doubt >= 1 && rouse(g)) return
    // In doubt he stops, and looks where it came from; and still in doubt
    // he goes there, while the others of his team keep looking.
    const wonder = g.doubt >= TURNS, seek = hunt.get(g.team)
    g.looked = wonder ? g.looked+dt : 0
    if (g.going > 0) {
      if ((g.going -= dt) <= 0 || !man.way) { if (g.going > 0) man.wait = 2.4; g.going = 0; man.way = null }
    } else if (wonder && g.looked > LOOK && g.last && ground?.ready && !g.all.some(o => o !== g && o.going > 0)) {
      const way = off(man,g.last.x,g.last.z)
      if (way) { man.way = way; g.going = GOING; g.off = true }
      g.looked = 0
    }
    man.halt = wonder && !(g.going > 0)
    // To the side and back he goes with his eyes where they were.
    man.turn = man.halt && g.last ? Math.atan2(-(g.last.x-at.x),-(g.last.z-at.z)) : g.paces && man.way && !g.off && !seek && !(g.going > 0) ? g.home.yaw+Math.PI : null
    man.aim = !!seek
    if (g.going > 0 || man.halt || man.way || man.wait > 0) return
    if (seek) {
      const a = Math.random()*6.283, r = 2+Math.random()*ABOUT
      man.way = off(man,seek.x+Math.cos(a)*r,seek.z+Math.sin(a)*r)
      man.wait = .8+Math.random()*1.4
      return
    }
    if (g.beat.length < 2 && !g.paces && ground?.ready && ground.open) g.paces = aside(g)
    const beat = g.paces ?? g.beat, [x,z] = beat[g.next%beat.length], far = Math.hypot(x-at.x,z-at.z)
    // Along his beat straight on; back to it from elsewhere by the ground.
    if (far > 1.2) { man.way = g.off && ground?.ready && off(man,x,z) || [x,z]; g.off = false }
    else g.next = (g.next+1)%beat.length
  }
  // The guards of a beat that is over: gone once no one can see them; those
  // who already have him fight on.
  function relieve() {
    for (const g of list) if (here(g) && !awake.has(g.team) && (!g.man.seen || g.man.away > 45)) foes.dismiss(g.man)
  }

  // `hush`: he comes whistling, and has not seen the player yet.
  function meet(dt, now, spare, hush = false) {
    const who = typeof spares === 'function' ? spares(now) : spares
    const fate = now.facts?.[who?.fate] ?? null
    // Settled already, by one who has fallen since: he is not there again.
    if (spare && !him && !fate) {
      const [x,z] = who.from, [a,b] = who.stand, man = foes.enlist({x,z},1,{home:{x:a,z:b,r:1,yaw:0,quiet() {},down:[]}})
      if (!man) return
      Object.assign(man,{safe:true,range:0,aim:true,way:[...(who.by ?? []).flat(),a,b]})
      him = {man,left:false,age:0,fate:null}
      spoke = now.said
      // Whoever still has the player holds his fire at his word.
      let held = false
      for (const g of list) if (here(g) && awake.has(g.team)) { Object.assign(g.man,{calm:true,way:null}); held = true }
      if (held) now.queue.unshift(['Giọng lính','Ngừng bắn! Chỗ này để tôi.'])
    }
    if (!him) return
    const {man} = him, at = man.march.position, p = crew.nearest(at.x,at.z).position
    if (!man.on) { him = spare ? him : null; return }
    if (man.dead) return
    him.age += dt
    man.calm = true
    if (spare && fate === 'dead') {
      deed.by ??= whose(at,now) ?? 0
      if (who.shot && now.broken[who.shot]) return shoot(man,p)
    }
    // The rifle comes down as the player answers him; then it is settled.
    if (hush) spoke = now.said
    if (spare) man.aim = !hush && (now.said-spoke < 2 || !!now.line && now.line.who !== 'Cắt' && now.said-spoke < 3)
    if (!him.left && !spare) {
      Object.assign(him,{left:true,age:0,fate})
      if (him.fate === 'dead') return shoot(man,p)
      if (him.fate !== 'bound') { man.way = who.away.flat(); if (him.fate) dismissed() }
    }
    if (him.left) man.aim = false
    if (him.fate === 'bound') { man.low = 1; man.halt = true }
    man.turn = him.left ? null : Math.atan2(-(p.x-at.x),-(p.z-at.z))
    if (him.left && (him.age > 5 && !man.seen && (him.fate !== 'bound' || crew.off(at.x,at.z) > 45) || him.age > 22 && him.fate !== 'bound' || him.fate !== 'bound' && !man.way)) { foes.dismiss(man); him = spare ? him : null }
  }
  // Whose rifle it is: the nearest of those who were for it; if none of them
  // is on his feet, the nearest there is.
  function whose(at, now) {
    const far = p => Math.hypot(p.position.x-at.x,p.position.z-at.z), those = crew.up().filter(p => now.votes?.[p.id ?? 0] === 'dead').sort((a,b) => far(a)-far(b))
    return (those[0] ?? crew.nearest(at.x,at.z)).id
  }
  // One round, and he falls; no one's to count.
  function shoot(man, p) {
    const at = man.march.position, way = new Vector3().subVectors(at,p).setY(0).normalize()
    Object.assign(man,{safe:false,aim:false,plate:0})
    if (deed.by === null && !last) say('shot')
    foes.wound({man,damage:9999,part:'head',at:at.clone().setY(at.y+1.5)},way)
    lay(man,at.x,at.z,true)
  }
  // The shot itself, heard on every machine at the word that is on record as
  // its moment; not by one who comes, or comes back, when it is long past.
  let past
  function hear(now, beat) {
    if (!last || !now) return
    const who = typeof spares === 'function' ? spares(now) : spares, is = !!now.broken?.[who?.shot]
    if (beat?.spares && !is) last.ready()
    if (is && past === false) last.fire(deed.mine)
    past = is
  }
  // At his word those who have the player let him be.
  function dismissed() {
    for (const g of list) if (here(g) && awake.has(g.team)) Object.assign(g.man,{calm:true,aim:false,halt:false,way:null})
    awake.clear(); lost.clear(); hunt.clear()
  }

  // What is over their heads (../status.js): {at, share, sure}.
  const shown = battle.signs = []
  // How it stands, told under what is to be done: no one has him, they
  // search, they have him, they call.
  const WORDS = ['Chưa ai thấy bạn','Chúng đang lục soát','Bị phát hiện! Hạ hết hoặc lẩn đi','Chúng đang gọi bộ đàm! Hạ tên có dấu đỏ']
  let mood = 0
  const lying = new Map()
  const scene = battle.guards = {list,awake,hunt,bodies,
    get calling() { return call },words:() => WORDS[mood],
    // Whether those of that name are all down.
    down:name => { const all = list.filter(g => g.name === name && fits(g)); return !!name && all.length > 0 && all.every(g => g.down) },
    // How many of all who are there, as the story stands, are still up.
    get left() { return list.filter(g => !g.down && fits(g)).length },
    // Whether a team has him: others hold off meanwhile (../battle.js).
    get engaged() { return list.some(g => awake.has(g.team) && here(g) && !g.man.safe && g.man.away < FIELD) },
    get him() { return him },
    step(dt, now, story) {
      const beat = story.beat, watch = !!beat?.watch
      tale = now
      bell = beat?.quiet && !now.broken?.[beat.quiet] ? beat.quiet : null
      const all_ = fired(), loud = all_ !== shots || wrecks?.bangs !== bangs
      shots = all_; bangs = wrecks?.bangs
      if (!beat?.spares) lose(dt,watch)
      lie(dt)
      if (watch) for (const g of list) guard(g,dt,loud,beat.kind === 'clear' ? beat.place : null)
      else {
        // The word is out: those who held their fire are after him again.
        if (!beat?.spares && had !== now.at) for (const g of list) if (here(g) && awake.has(g.team)) g.man.calm = false
        relieve()
      }
      had = now.at
      ring(dt,now)
      mood = call ? 3 : list.some(g => awake.has(g.team) && here(g)) ? 2 : hunt.size ? 1 : 0
      meet(dt,now,!!beat?.spares,!!beat?.tune && !!now.line && !now.line.text)
      deed.step(dt,him?.man ?? null)
      hear(now,beat)
      shown.length = 0
      if (call) shown.push({name:call.g.man.name,at:call.g.man.march.position,share:Math.max(0,call.t/calls(now.facts ?? {})),sure:true,calls:true})
      if (watch) for (const g of list) if (here(g) && g !== call?.g && (g.sure > 0 || g.doubt > .06 && !awake.has(g.team)) )
        shown.push({name:g.man.name,at:g.man.march.position,share:awake.has(g.team) ? 1 : g.doubt,sure:g.sure > 0})
    },
    // Something of theirs rang at (x, z) (traps.js): the teams within `r` of it
    // look about there, as where they have lost someone.
    stir(x, z, r) {
      for (const g of list) {
        if (!here(g) || awake.has(g.team) || Math.hypot(g.x-x,g.z-z) > r) continue
        hunt.set(g.team,{t:0,x,z})
        for (const o of g.all) if (here(o)) { o.going = o.looked = 0; o.doubt = Math.min(o.doubt,.3); Object.assign(o.man,{way:null,halt:false,turn:null,wait:0}); o.off = true }
      }
    },
    // What his hands do without him (../index.js).
    hands:input => deed.hands(input),
    // Everyone back at his place; a team wholly down stays down when the
    // player comes back (`now.at` >= 0), and none does at a new start.
    reset(now) {
      tale = now
      const over = new Set(now.at < 0 ? [] : teams.map((_,k) => k).filter(k => list.some(g => g.team === k && g.down) && list.every(g => g.team !== k || g.down || !fits(g))))
      for (const g of list) Object.assign(g,{down:over.has(g.team),man:null,doubt:0,calmer:0,sure:0,next:0,last:null,looked:0,going:0,peek:0,off:false,paces:null,x:g.beat[0][0],z:g.beat[0][1]})
      awake.clear(); lost.clear(); hunt.clear()
      bodies.length = 0
      him = call = null
      deed.reset()
      past = undefined
      mood = 0
      had = -1
      shots = fired(); bangs = wrecks?.bangs
      shown.length = 0
    },
    // For the other machines: how it stands, and the marks over their heads.
    pack:() => [[-1,mood],...deed.by === null || !him ? [] : [[-2,deed.by,him.man.name]],...shown.map(s => [s.name,Math.round(s.share*100)/100,s.sure ? 1 : 0])],
    watch(dt, told, now, story) {
      shown.length = mood = 0
      const one = (told ?? []).find(([name]) => name === -2), at = one && foes.men[one[2]]
      if (one) deed.by = one[1]
      deed.step(dt,at ?? null)
      hear(now,story?.beat)
      for (const [name,share,sure] of told ?? []) if (name === -1) mood = share; else if (name < 0) continue; else if (foes.men[name]?.on) shown.push({at:foes.men[name].march.position,share,sure:!!sure})
      // The bodies lie as long there.
      for (const m of foes.men) {
        if (!m.on || !m.dead || !m.home) { lying.delete(m); continue }
        const t = (lying.get(m) ?? 0)+dt
        lying.set(m,t)
        if (t < LIES && m.gone > 8) m.gone = 8
      }
    }}
  return scene
}
