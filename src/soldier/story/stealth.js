// Guards who do not know the player is there. Each walks his beat, and grows
// surer of what he sees or hears till he is certain; then he and his team
// fight as any others do (../foes.js), one team at a time. And the one man
// who sees the player and lets him go.
import {createCrew} from '../../squad/crew.js'

// How far a guard sees well, and to the sides of where he looks (radians);
// from where he turns to look; how near men are there at all.
export const SIGHT = 36, CONE = .95, SIDE = 1.45, TURNS = .4
const REAL = 112, GONE = 136, SHOT = 75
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
  if (clear && near < 2) rate = 3
  else if (clear && off < CONE && d < SIGHT) rate = .22+2.4*(1-d/SIGHT)**2
  else if (clear && off < SIDE && d < 13) rate = .5*(1-d/13)+.12
  // Someone who keeps still, or walks, is less easily made out; one who is
  // crouched less again, and one who lies flat hardly at all.
  if (near >= 2) rate *= (him.speed < .4 ? .5 : him.speed < 2.6 ? .7 : 1)*[1,.65,.4][him.stance ?? 0]
  const ear = heard(him.speed,him.car)
  if (near < ear) rate = Math.max(rate,.35+.9*(1-near/ear))
  return rate
}

// `teams`: [{men: [{beat: [[x, z], ...], yaw}]}]; `spares`: {from, stand,
// away}, the man of the beat with `spares`. See ../index.js for `env`.
// No more than so many of them at a time have him: here he is to go unseen.
const TOGETHER = 3
export function createStealth({motor, drive, wrecks, arms, player, ground, foes, battle, say, crew = createCrew({motor,player,ground,arms})}, {teams, spares}) {
  if (drive) crew.drive ??= drive
  const list = teams.flatMap((t,team) => t.men.map(m => ({...m,team,x:m.beat[0][0],z:m.beat[0][1],down:false,man:null,doubt:0,calmer:0,sure:0,next:0,last:null})))
  const awake = new Set()
  for (const g of list) {
    const all = list.filter(o => o.team === g.team)
    // What he fights from once alarmed: about where his team was.
    g.home = {x:g.x,z:g.z,r:13,yaw:g.yaw,quiet:() => fell(g),down:[]}
    g.all = all
  }
  const fired = () => crew.list.reduce((n,c) => n+(c.shots || 0),0)
  let shots = fired(), bangs = wrecks?.bangs, him = null, spoke = 0, had = -1
  const here = g => g.man?.on && !g.man.dead && g.man.home === g.home

  function fell(g) {
    g.down = true
    if (g.all.some(o => !o.down)) return
    awake.delete(g.team)
    const left = new Set(list.filter(o => !o.down).map(o => o.team)).size
    if (left) battle.heard('team',{teams:left})
    else { battle.news = {head:'Hết lính canh',line:'',time:2.4}; battle.told?.({news:{...battle.news}}) }
  }
  // A whole team at once, unless another still has him.
  function rouse(g) {
    if (awake.has(g.team)) return true
    const busy = list.filter(o => awake.has(o.team) && here(o) && o.man.away < 80).length+foes.hunters
    // But who is shot at fights.
    if (busy && busy+g.all.filter(here).length > TOGETHER && !g.all.some(o => here(o) && o.man.stung)) return false
    awake.add(g.team)
    for (const o of g.all) if (here(o)) {
      o.sure = 1.6
      Object.assign(o.man,{calm:false,halt:false,turn:null,way:null,wait:0,aware:.2,range:18})
      Object.assign(o.home,{x:o.man.march.position.x,z:o.man.march.position.z})
    }
    const news = {head:'Bị phát hiện',line:'Hạ cụm lính này, hoặc chạy khỏi tầm mắt chúng',time:2.6}
    battle.news = news
    say('wave')
    battle.told?.({news,cue:'wave'})
    return true
  }
  function guard(g, dt, loud) {
    const d = crew.off(g.x,g.z)
    // Whom of the squad he makes out best.
    let p = crew.nearest(g.x,g.z).position
    if (!here(g)) {
      g.man = null
      if (g.down || d > REAL || d < 8) return
      g.man = foes.enlist({x:g.x,z:g.z},.9,{home:g.home})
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
      const {position:q,velocity:v} = c, n = notice({x:at.x,z:at.z,yaw:man.yaw},{x:q.x,z:q.z,speed:Math.hypot(v.x,v.z),car:!!c.car,stance:c.low?.stance ?? 0},man.seen && (man.prey ?? c) === c)
      if (n > rate) { rate = n; p = q }
    }
    if (rate > 0) { g.doubt = Math.min(1,g.doubt+rate*dt); g.calmer = 1.6; g.last = {x:p.x,z:p.z} }
    else if ((g.calmer -= dt) < 0) g.doubt = Math.max(0,g.doubt-.3*dt)
    if (man.stung || loud && d < SHOT) { g.doubt = 1; g.calmer = 3; g.last = {x:p.x,z:p.z} }
    if (g.doubt >= 1 && rouse(g)) return
    // In doubt he stops, and looks where it came from.
    man.halt = g.doubt >= TURNS
    man.turn = man.halt && g.last ? Math.atan2(-(g.last.x-at.x),-(g.last.z-at.z)) : null
    if (man.halt || man.way || man.wait > 0) return
    const [x,z] = g.beat[g.next]
    if (Math.hypot(x-at.x,z-at.z) > 1.2) man.way = [x,z]
    else g.next = (g.next+1)%g.beat.length
  }
  // The guards of a beat that is over: gone once no one can see them; those
  // who already have him fight on.
  function relieve() {
    for (const g of list) if (here(g) && !awake.has(g.team) && (!g.man.seen || g.man.away > 45)) foes.dismiss(g.man)
  }

  function meet(dt, now, spare) {
    if (spare && !him) {
      const man = foes.enlist({x:spares.from[0],z:spares.from[1]},1,{home:{x:spares.stand[0],z:spares.stand[1],r:1,yaw:0,quiet() {},down:[]}})
      if (!man) return
      Object.assign(man,{safe:true,range:0,aim:true,way:[spares.stand[0],spares.stand[1]]})
      him = {man,left:false,age:0}
      spoke = now.said
      // Whoever still has the player holds his fire at his word.
      let held = false
      for (const g of list) if (here(g) && awake.has(g.team)) { Object.assign(g.man,{calm:true,way:null}); held = true }
      if (held) now.queue.unshift(['Giọng lính','Ngừng bắn! Chỗ này để tôi.'])
    }
    if (!him) return
    const {man} = him, at = man.march.position, p = crew.nearest(at.x,at.z).position
    if (!man.on) { him = spare ? him : null; return }
    him.age += dt
    man.calm = true
    // The rifle comes down as the player answers him; then he goes.
    if (spare) man.aim = now.said-spoke < 2 || !!now.line && now.line.who !== 'Cắt' && now.said-spoke < 3
    if (!him.left && (!spare || now.line?.who === 'Vy' && now.said-spoke > 3)) { him.left = true; him.age = 0; man.way = spares.away.flat() }
    if (him.left) man.aim = false
    man.turn = him.left ? null : Math.atan2(-(p.x-at.x),-(p.z-at.z))
    if (him.left && (him.age > 5 && !man.seen || him.age > 22 || !man.way)) { foes.dismiss(man); him = spare ? him : null }
  }

  // What is over their heads (../status.js): {at, share, sure}.
  const shown = battle.signs = []
  return {list,awake,get him() { return him },
    step(dt, now, story) {
      const beat = story.beat, watch = !!beat?.watch
      const all_ = fired(), loud = all_ !== shots || wrecks?.bangs !== bangs
      shots = all_; bangs = wrecks?.bangs
      if (watch) for (const g of list) guard(g,dt,loud)
      else {
        // The word is out: those who held their fire are after him again.
        if (!beat?.spares && had !== now.at) for (const g of list) if (here(g) && awake.has(g.team)) g.man.calm = false
        relieve()
      }
      had = now.at
      meet(dt,now,!!beat?.spares)
      shown.length = 0
      if (watch) for (const g of list) if (here(g) && (g.sure > 0 || g.doubt > .06 && !awake.has(g.team)) )
        shown.push({name:g.man.name,at:g.man.march.position,share:awake.has(g.team) ? 1 : g.doubt,sure:g.sure > 0})
    },
    // Everyone back at his place; a team wholly down stays down when the
    // player comes back (`now.at` >= 0), and none does at a new start.
    reset(now) {
      const over = new Set(now.at < 0 ? [] : teams.map((_,k) => k).filter(k => list.every(g => g.team !== k || g.down)))
      for (const g of list) Object.assign(g,{down:over.has(g.team),man:null,doubt:0,calmer:0,sure:0,next:0,last:null,x:g.beat[0][0],z:g.beat[0][1]})
      awake.clear()
      him = null
      had = -1
      shots = fired(); bangs = wrecks?.bangs
      shown.length = 0
    },
    // For the other machines: the marks over their heads.
    pack:() => shown.map(s => [s.name,Math.round(s.share*100)/100,s.sure ? 1 : 0]),
    watch(dt, told) {
      shown.length = 0
      for (const [name,share,sure] of told ?? []) if (foes.men[name]?.on) shown.push({at:foes.men[name].march.position,share,sure:!!sure})
    }}
}
