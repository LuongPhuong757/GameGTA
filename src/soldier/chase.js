// The one who gets away, in the city: Lâm on foot, or a boat of the enemy's
// with her crew. What he does is quarry.js; here he has his body, or she her
// place among the boats (afloat/, `foe`), and her men are of the enemy's own
// (foes.js), each where his seat is (`aboard`).
//
// While the beat before it is a quiet one he stands ready where he will start,
// so that he does not come from nowhere. Caught, he stays there till the squad
// has gone its way, or it falls.
//
// Khôi (`who` 'khoi') may be shot at, and once he is had he goes over the rail
// at his side into the water.
//
// One machine runs it (`following` on the others, which show what they are
// told: pack, watch).
import {createPerson} from './story/friend.js'
import {createRunner} from './story/khoi.js'
import {passes} from './story/traps.js'
import {SEATS} from './afloat/models.js'
import {WATER,launch} from './afloat/hull.js'
import {createTrack} from '../squad/track.js'
import {along,flee,fresh,harm,helm,pursue,road,wing,words} from './quarry.js'

// Beats before which he may stand and wait; how far off he is let go of once
// it is over; the looks of one on foot who was given none; the enemy's colours.
const QUIET = ['go','use','talk','choose','break'], GONE = 75, AFAR = 150, LAM = 21, COAT = [.05,.055,.065]
// What the player is told as each sets out, and once he is had.
const OFF = {boat:['Đuổi theo ca nô','Bắn vào nó, hoặc bám sát để ép nó dừng'],khoi:['Đuổi theo Khôi','Bắn vào ông ta, hoặc áp sát'],lam:['Bám theo anh ấy','Đừng để mất dấu']}
const HAD = {khoi:'Khôi trúng đạn!',lam:'Đuổi kịp rồi'}
const LEAP = {turn:.3,over:4.6,up:4.4,wet:-22}
const cut = v => Math.round(v*100)/100, wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
const hunts = chapter => (chapter.beats ?? []).map(b => b.quarry).filter(Boolean)

// A berth more for a chapter in which a boat gets away: before the boats are
// made, and the last of them all.
export const berths = chapter => {
  const o = hunts(chapter).find(q => q.who === 'boat'), p = o && along(road(o.way),0)
  return p ? [{kind:'boat',x:p.x,z:p.z,yaw:p.yaw}] : []
}

export function createQuarry(ctx, {chapter, kit, marks, motor, crew, foes, boats, battle, blaze, say = () => {}}) {
  const all = hunts(chapter)
  if (!all.length) return null
  const khoi = all.some(o => o.who === 'khoi'), person = khoi ? createRunner(ctx,kit) : all.some(o => o.who !== 'boat') ? createPerson(ctx,all.find(o => o.seed)?.seed ?? LAM) : null
  const b = all.some(o => o.who === 'boat') ? boats.fleet.at(-1) : null
  const roads = new Map(), up = [], track = createTrack([3])
  // `q`: the record of the one who runs now, or null; `at`: of which beat.
  let q = null, at = -1, r = null, way = null, on = false, men = [], clock = 0, shown = 0, run = 0, y = 0, told = null, behind = false, leap = 0, struck = 0
  const roadOf = o => { if (!roads.has(o.way)) roads.set(o.way,road(o.way)); return roads.get(o.way) }
  const floor = (x, z, from) => motor.feet.below(x,from+1,z,3.4)?.y ?? from

  function put(o, index) {
    clear()
    way = o
    r = roadOf(o)
    q = fresh(o,r)
    at = index
    on = behind = false
    shown = run = leap = struck = 0
    if (q.who === 'boat') {
      // More rifles, more of her to shoot away.
      q.hp = q.full = Math.round(q.full*(.65+.35*crew.list.length))
      return float(o)
    }
    y = floor(q.x,q.z,o.way[0][2] ?? -19.2)
    person.actor.phase = 0
  }
  function float(o) {
    if (!b) return
    Object.assign(b,launch({kind:'boat',x:q.x,z:q.z,yaw:q.yaw},b.id),{helm:null})
    b.taken = true
    // One at the helm; behind him those who fire, one more against three.
    const n = foes.following ? 0 : o.men ?? (crew.list.length > 2 ? 3 : 2)
    for (let k = 0; k < Math.min(3,n); k++) {
      const home = {x:b.x,z:b.z,r:6,yaw:b.yaw,down:[],chase:false,killed() {}}
      const man = foes.enlist(b,o.skill ?? .8,{home})
      if (man) men.push(crewman(man,k ? k+1 : 0))
    }
    for (const m of men) m.man.safe = true
  }
  function crewman(man, seat) {
    const m = {man,gen:man.gen,seat}
    man.aboard = () => sit(m)
    sit(m)
    return m
  }
  const lives = m => m.man.on && !m.man.dead && m.man.gen === m.gen
  // In his seat, or on his feet behind it with his rifle, as she lies now.
  function sit(m) {
    const {man,seat} = m, s = SEATS.boat[seat], up = seat > 0 && on && !q?.caught, {march} = man
    boats.aboard(b,s.at,march.position)
    march.velocity.set(b.vx,0,b.vz)
    march.runSpeed = 0
    Object.assign(march.action,{mode:'ground',back:false,twist:0,push:0})
    if (!foes.following) {
      man.calm = !up
      man.halt = true
      man.home && Object.assign(man.home,{x:b.x,z:b.z,yaw:b.yaw+Math.PI})
      man.turn = up ? null : b.yaw+Math.PI
      if (!up) man.yaw = man.turn
    }
    march.yaw = up ? man.yaw+Math.PI-.32 : b.yaw
    man.pose.seat = up ? null : s
  }
  // Where she has gone meanwhile, before it is drawn.
  function carry() {
    for (const m of men) {
      if (!lives(m)) continue
      sit(m)
      const {root} = m.man.figure
      root.position.copy(m.man.march.position)
      root.rotation.y = m.man.march.yaw
      root.updateMatrixWorld(true)
    }
  }

  // Nothing of it is left: neither he, nor her, nor her men.
  function clear() {
    person?.hide()
    for (const m of men) { if (m.man.gen !== m.gen) continue; m.man.aboard = m.man.pose.seat = null; if (!foes.following && lives(m)) foes.dismiss(m.man) }
    men = []
    if (b) Object.assign(b,{sunk:99,helm:null,vx:0,vz:0,spin:0,f:0})
    q = told = null
    at = -1
    on = false
    track.clear()
  }

  // The word that he is off, falls behind, is had.
  const tell = (head, line, cue, time = 3) => { const news = {head,line,time}; battle.news = news; if (cue) say(cue); battle.told?.({news,...cue && {cue}}) }
  function step(dt, now, story) {
    clock += dt
    if (quarry.following) return shadow(dt)
    const beat = story.beat, is = beat?.kind === 'chase' && beat.quarry ? beat.quarry : null
    if (is) {
      if (at !== now.at) put(is,now.at)
      if (!on && !q.caught) {
        on = true
        for (const m of men) if (lives(m)) m.man.safe = m.seat === 0
        tell(...OFF[q.who],q.who === 'boat' ? 'wave' : 'goal',q.who === 'lam' ? 3 : 4)
      }
    } else if (!q?.caught) {
      // The one who is next stands ready.
      const k = QUIET.includes(beat?.kind) && !now.done ? story.next : -1, next = chapter.beats[k]
      if (next?.kind === 'chase' && next.quarry && crew.off(...next.quarry.way[0]) < 300) { if (at !== k) put(next.quarry,k) }
      else if (q) clear()
    } else if (now.at < at || now.at > at && crew.off(q.x,q.z) > (q.who === 'boat' ? AFAR : GONE)) clear()
    if (!q) return
    up.length = 0
    for (const c of crew.up()) up.push(c.position)
    if (q.who === 'boat') sail(dt); else foot(dt)
    if (on && !q.caught && !q.lost && !behind && q.away > 0) { behind = true; tell('Sắp mất dấu','Chạy nhanh lên','wave',2) }
    if (q.away === 0) behind = false
  }

  // ---- on foot ---------------------------------------------------------------
  function foot(dt) {
    const was = q.caught
    if (on) flee(q,r,dt,battle.state === 'lost' ? [] : up)
    struck -= dt
    if (q.caught && !was) tell(HAD[q.who],'','rest',2)
    y += (floor(q.x,q.z,y)-y)*(1-Math.exp(-16*dt))
    show(dt,q)
  }
  // A round of anyone's that passes through him, on the machine that runs it.
  function round(a, b) {
    if (quarry.following || !q || q.who !== 'khoi' || !on || q.caught || struck > 0 || passes(a,b,{x:q.x,y:y+1,z:q.z})[0] > .5) return
    struck = .3
    wing(q)
    say('tick')
  }
  if (khoi && marks) for (const name of ['shot','trace']) { const own = marks[name]; marks[name] = (a, b) => { own(a,b); round(a,b) } }
  // Over the rail: to his right, up and down into the water.
  function vault(dt, {x, z, yaw}) {
    const was = leap, t = Math.max(0,(leap += dt)-LEAP.turn), {actor} = person, side = yaw-Math.PI/2, far = LEAP.over*Math.min(1,t/.8), high = y+LEAP.up*t-4.9*t*t
    if (high < LEAP.wet) { if (was < 9) { leap = 9; boats.splash?.(x+Math.sin(side)*far,z+Math.cos(side)*far,1.1,LEAP.wet) } return person.hide() }
    actor.yaw += wrap(side-actor.yaw)*(1-Math.exp(-12*dt))
    Object.assign(actor,{x:x+Math.sin(side)*far,y:high,z:z+Math.cos(side)*far,speed:t ? 3 : 0,air:t > 0,vy:LEAP.up-9.8*t,dt,glance:0})
    person.draw()
  }
  function show(dt, {x, z, yaw, v, stop, end, caught, d}) {
    if (q.who === 'khoi' && caught) return vault(dt,{x,z,yaw})
    const {actor} = person, eye = ctx.camera.position, p = motor.position, dx = p.x-x, dz = p.z-z, l = Math.hypot(dx,dz)
    if (!person.ready || Math.hypot(x-eye.x,z-eye.z) > 220) return person.hide()
    // Standing he looks to whoever is after him; at the start, away.
    const still = v < .6, turned = still && (end || caught || stop > 0)
    if (!shown) actor.yaw = yaw
    actor.yaw += wrap((turned ? Math.atan2(dx,dz) : yaw)-actor.yaw)*(1-Math.exp(-(still ? 7 : 14)*dt))
    run += ((still ? 0 : 1)-run)*(1-Math.exp(-9*dt))
    if (Math.abs(run-(still ? 0 : 1)) < .02) run = still ? 0 : 1
    shown = Math.min(1,shown+dt/.5)
    const stride = Math.min(3.1,1.2+v*.22)
    actor.stride = stride
    actor.phase = (actor.phase+v*dt/stride)%1
    // Now and then over his shoulder; out of breath at the end of it.
    const back = still ? 0 : Math.max(0,Math.sin(clock*1.3)-.55)*2.2
    const spent = (end || caught) && still ? 1 : 0
    Object.assign(actor,{x,y,z,distance:(x-eye.x)**2+(z-eye.z)**2,coverage:shown,glance:back*1.15,notice:Math.max(spent*.6,back*.8),lookSide:back ? 1 : 0,lookHeight:spent ? -.5+.12*Math.sin(clock*5) : 0,speed:v,air:false,vy:0,dt})
    person.draw(clock,'jog',run)
    if (l < .5 && Math.abs(p.y-y) < 1.5) { p.x = x+(l > .01 ? dx/l : 1)*.5; p.z = z+(l > .01 ? dz/l : 0)*.5 }
  }

  // ---- on the river ------------------------------------------------------------
  function sail(dt) {
    carry()
    if (!on) return
    const was = q.caught
    pursue(q,r,b,dt,battle.state === 'lost' ? [] : up)
    const steersman = men[0]
    if (steersman && q.share >= q.least) steersman.man.safe = false
    // With no one at the helm she is had too.
    if (!q.caught && steersman && !lives(steersman)) { q.caught = true; q.share = 1 }
    if (q.caught && !was) tell('Ca nô đã dừng',q.hp <= 0 ? 'Máy hỏng rồi' : 'Chúng bỏ súng','rest')
    b.helm = helm(q,r,b,dt,boats.banks.free)
    smoke(dt)
  }
  function smoke(dt) {
    const bad = 1-q.hp/q.full
    if (!blaze || bad < .35) return
    boats.aboard(b,[0,.7,-3.2],at_)
    blaze.wet = true
    blaze.burn(at_,dt,bad > .8 ? .2 : 0,.8,Math.sin(b.yaw),Math.cos(b.yaw))
    blaze.wet = false
  }
  const at_ = motor.position.clone()

  // ---- for the others -----------------------------------------------------------
  // [beat, bits, x, y, z, faces, pace, turn or stop, share, time away, hold,
  // harm, then name and seat of each of her men].
  function pack() {
    if (!q) return undefined
    const boat = q.who === 'boat'
    return [at,(on ? 1 : 0)|(q.end ? 2 : 0)|(q.caught ? 4 : 0),q.x,boat ? 0 : y,q.z,boat ? b.yaw : q.yaw,boat ? b.f : q.v,boat ? b.spin : q.stop,q.share,q.away,q.hold,q.hp,...boat ? men.filter(lives).flatMap(m => [m.man.name,m.seat]) : []].map(cut)
  }
  function watch(o, t) {
    if (!o) { if (q) clear(); return }
    if (!Array.isArray(o) || o.length < 12 || o.length > 18 || o.length%2 || !o.every(v => typeof v === 'number' && Number.isFinite(v))) return
    const spec = chapter.beats[o[0]]?.quarry
    if (!spec) return
    if (at !== o[0]) { put(spec,o[0]); y = o[3] }
    track.push(t,o.slice(2,8))
    told = o
    on = !!(o[1]&1)
    Object.assign(q,{end:!!(o[1]&2),caught:!!(o[1]&4),share:o[8],away:o[9],hold:o[10],hp:o[11],stop:q.who === 'boat' ? 0 : o[7]})
    const crewed = []
    for (let k = 12; k < o.length; k += 2) { const man = foes.men[o[k]]; if (man?.on && !man.dead && SEATS.boat[o[k+1]]) crewed.push(crewman(man,o[k+1])) }
    for (const m of men) if (!crewed.some(c => c.man === m.man) && lives(m)) m.man.pose.seat = null
    men = crewed
  }
  function shadow(dt) {
    if (!q) return
    // Her men first, by where she was drawn; then where she is next.
    if (q.who === 'boat') carry()
    const v = quarry.moment === null ? null : track.at(quarry.moment)
    if (!v) return
    Object.assign(q,{x:v[0],z:v[2],yaw:v[3],v:v[4]})
    if (q.who !== 'boat') { y = v[1]; show(dt,q); return }
    Object.assign(b,{x:v[0],z:v[2],yaw:v[3],f:v[4],spin:v[5],vx:Math.sin(v[3])*v[4],vz:Math.cos(v[3])*v[4],helm:null})
    smoke(dt)
  }

  const quarry = {following:false,moment:null,told:null,step,pack,watch,
    // What the story asks: how far it has come with the one of this beat.
    state:beat => q && on && beat.quarry === way ? {share:q.share,lost:q.lost,caught:q.caught} : {share:0,lost:false,caught:false},
    // Where he is, for the arrow and the maps, and the line on top.
    get at() { return q && on ? {x:q.x,y:q.who === 'boat' ? WATER+.4 : y,z:q.z} : null },
    get late() { return !!q && q.away > 0 },
    words:() => q && on ? words(q,Math.hypot(q.x-motor.position.x,q.z-motor.position.z)) : ' ',
    // From another machine: a round of one of the squad's in her.
    harm:damage => { if (q?.who === 'boat' && on && !q.caught && damage > 0 && damage < 400) harm(q,damage) },
    get now() { return q },
    reset:clear}
  if (b) {
    b.coat = COAT
    b.foe = damage => { if (quarry.following) quarry.told?.(damage); else quarry.harm(damage) }
  }
  clear()
  return quarry
}
