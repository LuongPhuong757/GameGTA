// The one who gets away, in the city: Lâm on foot, or a boat of the enemy's
// with her crew. What he does is quarry.js; here he has his body, or she her
// place among the boats (afloat/, `foe`), and her men are of the enemy's own
// (foes.js), each where his seat is (`aboard`).
//
// While the beat before it is a quiet one he stands ready where he will start,
// so that he does not come from nowhere. Caught, he stays there till the squad
// has gone its way, or it falls.
//
// Her end is always seen: rammed she goes up at once; shot to pieces, by those
// of a squad who do not steer, or with no one at her helm, she burns first and
// runs on. Then what she carried floats up (`load`, quarry.js) and is fished
// out. On her way her men throw drums of fuel overboard (flotsam.js).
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
import {WATER,beside,launch} from './afloat/hull.js'
import {createTrack} from '../squad/track.js'
import {createFlotsam} from './flotsam.js'
import {DRUM,GONE as DOWN_FOR,RISE,SWIFT,along,drops,flee,fresh,harm,helm,pursue,ram,road,spent,strand,stray,wing,words} from './quarry.js'

// Beats before which he may stand and wait; how far off he is let go of once
// it is over; the looks of one on foot who was given none; the enemy's colours.
const QUIET = ['go','use','talk','choose','break'], GONE = 75, AFAR = 150, LAM = 21, COAT = [.05,.055,.065]
// What the player is told as each sets out, and once he is had.
const OFF = {khoi:['Đuổi theo Khôi','Bắn vào ông ta, hoặc áp sát'],lam:['Bám theo anh ấy','Đừng để mất dấu']}
const HAD = {khoi:'Khôi trúng đạn!',lam:'Đuổi kịp rồi'}
// Of a boat: one who is alone can only run into her.
const HOW = alone => alone ? 'Đuổi kịp rồi đâm thẳng vào nó' : 'Người ngồi sau bắn, hoặc đâm thẳng vào nó'
// What a drum does to the boat that runs into it.
const HARM = 18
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
  const flotsam = b ? createFlotsam(ctx,{load:all.some(o => o.load)}) : null, bow = {x:0,y:0,z:0}
  const roads = new Map(), up = [], track = createTrack([3])
  // `q`: the record of the one who runs now, or null; `at`: of which beat.
  let q = null, at = -1, r = null, way = null, on = false, men = [], clock = 0, shown = 0, run = 0, y = 0, told = null, behind = false, leap = 0, struck = 0
  // Her drums afloat, {id, x, z, t, hit}; which are still to be thrown; those
  // this player has run into; whether he was told of them, and that she tires.
  // How long she has waited for them (`waits`), and whether she does.
  let held = 0, idle = false, startled = false
  let drums = [], due = [], met = new Set(), warned = false, tired = false, looked = 0
  const roadOf = o => { if (!roads.has(o.way)) roads.set(o.way,road(o.way)); return roads.get(o.way) }
  const floor = (x, z, from) => motor.feet.below(x,from+1,z,3.4)?.y ?? from

  function put(o, index) {
    clear()
    way = o
    r = roadOf(o)
    q = fresh(o,r)
    at = index
    on = behind = idle = startled = false
    held = 0
    shown = run = leap = struck = 0
    if (q.who === 'boat') {
      // More rifles, more of her to shoot away.
      q.hp = q.full = Math.round(q.full*(.65+.35*crew.list.length))
      due = drops(o,r.long)
      return float(o)
    }
    y = floor(q.x,q.z,o.way[0][2] ?? -19.2)
    person.actor.phase = 0
  }
  function float(o) {
    if (!b) return
    Object.assign(b,launch({kind:'boat',x:q.x,z:q.z,yaw:q.yaw},b.id),{helm:null,swift:SWIFT})
    b.taken = true
    // One at the helm; behind him those who fire, one more against a squad.
    const n = foes.following ? 0 : o.men ?? (crew.list.length > 1 ? 4 : 3)
    for (let k = 0; k < Math.min(4,n); k++) {
      const home = {x:b.x,z:b.z,r:6,yaw:b.yaw,down:[],chase:false,killed() {}}
      const man = foes.enlist(b,o.skill ?? .8,{home})
      if (man) men.push(crewman(man,[0,2,3,1][k]))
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
    drums = []
    due = []
    met.clear()
    warned = tired = false
    looked = 0
    flotsam?.draw(0,drums,1,null)
    at = -1
    on = false
    track.clear()
  }

  // The word that he is off, falls behind, is had.
  const tell = (head, line, cue, time = 3) => { const news = {head,line,time}; battle.news = news; if (cue) say(cue); battle.told?.({news,...cue && {cue}}) }
  function step(dt, now, story) {
    clock += dt
    const beat = story.beat, is = beat?.kind === 'chase' && beat.quarry ? beat.quarry : null
    if (quarry.following) { idle = !!is?.waits && !!q && at === now.at && !on && !q.caught; return shadow(dt) }
    if (is) {
      if (at !== now.at) put(is,now.at)
      idle = !on && !q.caught && waits(is,dt)
      if (!on && !q.caught && !idle) {
        on = true
        for (const m of men) if (lives(m)) m.man.safe = m.seat === 0
        if (q.who === 'boat') tell('Đuổi theo ca nô',HOW(crew.list.length < 2),'wave',4)
        else tell(...OFF[q.who],'goal',q.who === 'lam' ? 3 : 4)
      }
    } else if (!q?.caught) {
      // The one who is next stands ready.
      const k = QUIET.includes(beat?.kind) && !now.done ? story.next : -1, next = chapter.beats[k]
      if (next?.kind === 'chase' && next.quarry && crew.off(...next.quarry.way[0]) < 300) { if (at !== k) put(next.quarry,k) }
      else if (q) clear()
      // Long before that she lies at her berth, with no one aboard yet.
      if (!q && b && b.sunk >= 0 && !now.done) {
        const o = chapter.beats[story.soon?.('chase') ?? -1]?.quarry
        if (o?.waits && crew.off(...o.way[0]) < 400) { const p = along(roadOf(o),0); Object.assign(b,launch({kind:'boat',x:p.x,z:p.z,yaw:p.yaw},b.id),{helm:null,swift:SWIFT}); b.taken = true }
      }
    } else if (now.at < at || now.at > at && crew.off(q.x,q.z) > (q.who === 'boat' ? AFAR : GONE)) clear()
    if (!q) return
    up.length = 0
    for (const c of crew.up()) up.push(c.position)
    if (q.who === 'boat') sail(dt); else foot(dt)
    if (on && !q.caught && !q.lost && !behind && q.away > 0) { behind = true; tell('Sắp mất dấu','Chạy nhanh lên','wave',2) }
    if (q.away === 0) behind = false
  }

  // Whether she still lies there for them: a while in any case, and then till
  // one of them comes after her, or she is shot at.
  function waits({waits:list}, dt) {
    if (!list) return false
    if (battle.state !== 'lost') held += dt
    return held < list[0] || held < list[1] && !startled && crew.off(q.x,q.z) > 20 && !boats.fleet.some(o => o !== b && !o.foe && o.seats?.some(s => s !== null))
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
    if (q.sunk < 0) carry()
    if (!on) return float_(dt)
    const was = q.caught, alone = crew.list.length < 2, steersman = men[0], run = battle.state === 'lost' ? [] : up
    if (steersman && q.sunk < 0) {
      // One who is alone does not bring her down with his rifle.
      steersman.man.safe = alone || !spent(q)
      if (!lives(steersman) && !q.loose) { stray(q); tell('Ca nô địch mất lái','Tránh ra, nó sắp nổ','wave') }
    }
    pursue(q,r,b,dt,run)
    if (q.sunk >= 0 && b.sunk < 0) goUp(false)
    if (q.sunk < 0) {
      if (!tired && spent(q)) { tired = true; tell('Máy ca nô địch đuối rồi',HOW(alone),'goal') }
      throwOver()
      b.helm = helm(q,r,b,dt,boats.banks.free)
      smoke(dt)
    }
    if (q.caught && !was && q.load) tell('Đã vớt được','','rest',2)
    float_(dt)
  }
  // She goes up: all aboard with her, and what she carried is thrown clear, so
  // that it is seen and steered for, where a boat can come to it.
  function goUp(mine) {
    for (const m of men) {
      if (!lives(m)) continue
      const {man} = m, p = man.march.position, prey = {man,part:'blast',damage:1e5,at:p.clone().setY(p.y+.5)}
      man.safe = false
      battle.hit?.(prey,foes.wound(prey,p.clone().set(p.x-b.x,1.1,p.z-b.z).multiplyScalar(1.6)),mine)
    }
    boats.burst(b)
    if (q.load) {
      let best = [b.x,b.z]
      search:for (const l of [30,22,38,14,7]) for (let k = 0; k < 10; k++) { const a = b.yaw+1.1+k*.628, x = b.x+Math.sin(a)*l, z = b.z+Math.cos(a)*l; if (boats.banks.free(x,z,3.5)) { best = [x,z]; break search } }
      ;[q.x,q.z] = best
    }
    tell('Ca nô địch nổ tung',q.load ? 'Có thứ nổi lên kìa, lại gần mà vớt' : '','rest',2.6)
  }
  // Over the stern with a drum, where her way has it.
  function throwOver() {
    if (!due.length || q.s < due[0].s || q.fire >= 0) return
    const {s,side} = due.shift(), dx = Math.sin(b.yaw), dz = Math.cos(b.yaw)
    // For one who is far behind it would be gone before he comes.
    if (!men.some(m => m.seat > 0 && lives(m)) || q.d > 230) return
    drums.push({id:Math.round(s),x:b.x-dx*6+dz*side,z:b.z-dz*6-dx*side,t:0,hit:false})
    if (!warned) { warned = true; tell('Chúng thả thùng xăng xuống nước','Lái vòng qua, đừng chạm vào','wave',3.4) }
  }
  // What floats, on every machine: whoever runs into a drum has it go up.
  function float_(dt) {
    for (const d of drums) {
      d.t += dt
      if (d.hit) { if (!met.has(d.id)) { met.add(d.id); boats.thump(at_.clone().set(d.x,WATER+.5,d.z)) } continue }
      if (met.has(d.id) || !boats.boat || beside(boats.boat,d.x,d.z) > DRUM.near) continue
      met.add(d.id)
      boats.thump(at_.clone().set(d.x,WATER+.5,d.z),HARM)
      if (quarry.following) quarry.told?.(d.id,'drum')
      else burstDrum(d.id)
    }
    if (!quarry.following) drums = drums.filter(d => d.t < DRUM.floats)
    const lies = q.load && q.sunk > RISE-.6 && !q.caught ? Object.assign(bow,{x:q.x,z:q.z,up:Math.min(1,(q.sunk-RISE+.6)/.9)}) : null
    flotsam.draw(dt,drums.filter(d => !d.hit && !met.has(d.id)),DRUM.floats,lies)
    // No one is left out on the river without a boat.
    if (q.sunk > DOWN_FOR && (looked += dt) > 1.5) {
      looked = 0
      if (motor.action?.mode === 'swim' && battle.state !== 'lost' && boats.fetch?.()) battle.news = {head:'Có chiếc ca nô trôi gần đây',line:'Bơi lại rồi lên thuyền',time:3.4}
    }
  }
  // It stays in the list a moment, for the others to be told of.
  const burstDrum = id => { const d = drums.find(d => d.id === id && !d.hit); if (d) { d.hit = true; d.t = Math.max(d.t,DRUM.floats-1) } }
  // What her hull has taken, on the machine that runs her; `mine`: from this
  // player. He who steers a boat has no hand free for his rifle.
  function strike(damage, how, mine) {
    if (how === 'drum') return burstDrum(damage)
    if (idle && damage > 0) startled = true
    if (!q || q.who !== 'boat' || !on || q.caught || q.sunk >= 0 || !(damage > 0) || !(damage < 400)) return
    if (how === 'ram') { if (ram(q,damage)) goUp(mine) }
    else if (how === 'bank') { if (strand(q,damage)) goUp(false) }
    else harm(q,damage,crew.list.length)
  }
  function smoke(dt) {
    const bad = q.fire >= 0 ? 1 : 1-q.hp/q.full
    if (!blaze || bad < .35) return
    boats.aboard(b,[0,.7,-3.2],at_)
    blaze.wet = true
    blaze.burn(at_,dt,q.fire >= 0 ? .5+.5*Math.min(1,q.fire/1.5) : bad > .8 ? .2 : 0,q.fire >= 0 ? 4 : .8,Math.sin(b.yaw),Math.cos(b.yaw))
    blaze.wet = false
  }
  const at_ = motor.position.clone()

  // ---- for the others -----------------------------------------------------------
  // [beat, bits, x, y, z, faces, pace, turn or stop, share, time away, seconds
  // since she went up or began to burn, harm, then name and seat of each of her
  // men, and -1 and her last drums (six keep it within what `watch` takes),
  // each with its number (less than none once it has gone up), x and z]. Once
  // she is down, x and z are where her load floats.
  function pack() {
    if (!q) return undefined
    const boat = q.who === 'boat'
    return [at,(on ? 1 : 0)|(q.end ? 2 : 0)|(q.caught ? 4 : 0)|(q.sunk >= 0 ? 8 : 0)|(q.fire >= 0 ? 16 : 0)|(warned ? 32 : 0),q.x,boat ? 0 : y,q.z,boat ? b.yaw : q.yaw,boat ? b.f : q.v,boat ? b.spin : q.stop,q.share,q.away,q.sunk >= 0 ? q.sunk : Math.max(0,q.fire),q.hp,...boat ? men.filter(lives).flatMap(m => [m.man.name,m.seat]) : [],...drums.length ? [-1,...drums.slice(-6).flatMap(d => [d.hit ? -d.id : d.id,d.x,d.z])] : []].map(cut)
  }
  function watch(o, t) {
    if (!o) { if (q) clear(); return }
    if (!Array.isArray(o) || o.length < 12 || o.length > 40 || !o.every(v => typeof v === 'number' && Number.isFinite(v))) return
    const spec = chapter.beats[o[0]]?.quarry
    if (!spec) return
    if (at !== o[0]) { put(spec,o[0]); y = o[3] }
    // Where she went up is where she was last seen; what lies there now is not her.
    const down = !!(o[1]&8), mark = o.indexOf(-1,12), crew_ = mark < 0 ? o.slice(12) : o.slice(12,mark), list = mark < 0 ? [] : o.slice(mark+1)
    if (!down) track.push(t,o.slice(2,8))
    told = o
    on = !!(o[1]&1)
    Object.assign(q,{end:!!(o[1]&2),caught:!!(o[1]&4),share:o[8],away:o[9],hp:o[11],fire:o[1]&16 && !down ? o[10] : -1,stop:q.who === 'boat' ? 0 : o[7]})
    if (q.who === 'boat') {
      warned = !!(o[1]&32)
      if (down) {
        Object.assign(q,{x:o[2],z:o[4],v:0})
        // One who joins late has not seen it.
        if (b.sunk < 0) { if (o[10] < DOWN_FOR) boats.burst(b); else b.sunk = 99 }
        q.sunk = o[10]
      }
      const was = new Map(drums.map(d => [d.id,d]))
      drums = []
      for (let k = 0; k+2 < list.length && drums.length < 8; k += 3) { const id = Math.abs(list[k]); drums.push(Object.assign(was.get(id) ?? {id,t:0},{x:list[k+1],z:list[k+2],hit:list[k] < 0})) }
    }
    const crewed = []
    for (let k = 0; k+1 < crew_.length; k += 2) { const man = foes.men[crew_[k]]; if (man?.on && !man.dead && SEATS.boat[crew_[k+1]]) crewed.push(crewman(man,crew_[k+1])) }
    for (const m of men) if (!crewed.some(c => c.man === m.man) && lives(m)) m.man.pose.seat = null
    men = crewed
  }
  function shadow(dt) {
    if (!q) return
    // Her men first, by where she was drawn; then where she is next.
    if (q.who === 'boat') { if (q.sunk < 0) carry(); else q.sunk += dt; float_(dt); if (q.sunk >= 0) return }
    const v = quarry.moment === null ? null : track.at(quarry.moment)
    if (!v) return
    Object.assign(q,{x:v[0],z:v[2],yaw:v[3],v:v[4]})
    if (q.who !== 'boat') { y = v[1]; show(dt,q); return }
    Object.assign(b,{x:v[0],z:v[2],yaw:v[3],f:v[4],spin:v[5],vx:Math.sin(v[3])*v[4],vz:Math.cos(v[3])*v[4],helm:null})
    smoke(dt)
  }

  const quarry = {following:false,moment:null,told:null,step,pack,watch,
    // What the story asks: how far it has come with the one of this beat.
    // Of a boat that went down on her way, only so much of it: what is said
    // further on is then not said.
    state:beat => q && on && beat.quarry === way ? {share:q.sunk >= 0 ? q.s/r.long : q.share,lost:q.lost,caught:q.caught} : {share:0,lost:false,caught:false},
    // Where he is, for the arrow and the maps, and the line on top.
    // None while she goes down with nothing to be had of her.
    get at() { return q && (on || idle) && !(q.sunk >= 0 && (!q.load || q.sunk < RISE-.6)) ? {x:q.x,y:q.who === 'boat' ? WATER+.4 : y,z:q.z} : null },
    get late() { return !!q && q.away > 0 },
    // What is to be done, where that is no longer what the beat says.
    get goal() { return q && on && q.sunk >= 0 && q.load || quarry.board && way.board || null },
    // The nearest boat with a place in it, for one who has none, while she is
    // to be gone after: {x, y, z}, or null.
    get board() {
      if (!q || !(on || idle) || !way?.board || q.sunk >= 0 || q.caught || boats.boat) return null
      const p = motor.position, off = o => Math.hypot(o.x-p.x,o.z-p.z), free = boats.fleet.filter(o => o !== b && !o.foe && o.sunk < 0 && !(o.fire >= 0) && o.seats?.includes(null) && off(o) < 260)
      const o = free.reduce((a,c) => !a || off(c) < off(a) ? c : a,null)
      return o && {x:o.x,y:WATER+.4,z:o.z}
    },
    words:() => idle ? 'Cách '+Math.round(Math.hypot(q.x-motor.position.x,q.z-motor.position.z))+' m · Hắn đang nổ máy' : q && on ? words(q,Math.hypot(q.x-motor.position.x,q.z-motor.position.z),crew.list.length) : ' ',
    // From another machine: a round of one of the squad's in her, their boat's
    // bow (`how` 'ram', if one of them is near enough), or a drum run into.
    harm(damage, how = 'shot') {
      if (!['shot','ram','drum'].includes(how) || how === 'ram' && !(q?.who === 'boat' && crew.list.some(c => beside(b,c.position.x,c.position.z) < 14))) return
      strike(damage,how,false)
    },
    get now() { return q },
    reset:clear}
  if (b) {
    b.coat = COAT
    b.foe = (damage, how = 'shot') => {
      if (!quarry.following) return strike(damage,how,true)
      // A blast is had by every machine, and by the lead's own; so is a bank.
      if (how === 'shot' ? crew.list.length > 1 : how === 'ram' && damage > .8 && q?.sunk < 0) quarry.told?.(damage,how)
    }
  }
  clear()
  return quarry
}
