// Cars of the enemy's, with men on their steps. A beat of the story asks for
// those that come after the squad:
//
//   {kind:'go', ..., hounds:{n, men, at:[share, ...]}}
//
// `n` of them, `men` in each (the first is at the wheel), the k-th once `at[k]`
// of the way to the beat's place is behind the squad; or for one that gets
// away, in the manner of quarry.js:
//
//   {kind:'chase', goal, quarry:{who:'car', way, men}}      way: [[x, z], ...]
//
// A hound follows the very way the player's car has come, crumb by crumb, so
// that it goes where a car can go. Run off the road or its driver shot, it is
// done with; and once the one it is after gets out, so do its men, and fight
// on foot (foes.js). The car is one of those that stand about (drive.js,
// `pilot`: who steers it, a function of the time to a player's keys).
//
// One machine runs all of it (`following` on the others, which are told where
// the cars are as of any other's; of the one that gets away: pack, watch).
import * as T from 'three'
import {beside} from './drive.js'
import {along,road} from './quarry.js'

// Metres between two crumbs, and how many of them are kept.
export const CRUMB = 3.5, KEPT = 90
// How far behind a hound comes in; how near it keeps; from how far it gives up.
const BACK = [62,120], KEEP = [9,17], LOST = 240
// The one that gets away: too far off for so many seconds, and it is gone;
// hard by it for so many in all, and it gives up; bumper to bumper sooner.
export const FLIGHT = {far:230,grace:12,close:11,press:5,rub:2.6}
// How long a hard knock leaves the man at the wheel without it.
const KNOCK = 6.5, DAZED = 1.5
// Where they stand: [to the left, forward, up], the driver first.
const STEPS = [[.9,.3,.15],[-1.16,.35,.4],[1.16,-.8,.4],[-1.16,-.95,.4]]
const {min,max,hypot,atan2,abs,sin,cos} = Math
const clamp = (v, a, b) => min(max(v,a),b), wrap = a => atan2(sin(a),cos(a)), cut = v => Math.round(v*100)/100

// ---- how it is steered: plain sums, for the tests ------------------------
// The keys for a car at `car` {x, z, dx, dz} that goes `f` m/s and is to go
// `v`, toward `to`: slower the sharper the turn there is.
export function wheel(car, f, to, v) {
  const dx = to.x-car.x, dz = to.z-car.z, l = hypot(dx,dz) || 1, off = wrap(atan2(dx,dz)-atan2(car.dx,car.dz))
  // The bend that takes it there, and how fast the tyres let it through.
  const round = l/max(.02,2*abs(sin(min(abs(off),Math.PI/2)))), most = max(4.5,Math.sqrt(8.5*round)), want = min(v,most)
  return {x:clamp(-off*2.3,-1,1),y:want < .5 && abs(f) < 1 ? 0 : f > want+1.6 ? -1 : f > want+.3 ? 0 : clamp((want-f)*.6,.05,1),hand:false}
}
// The way someone has come: `trail.list` of {x, z}, the oldest dropped; one
// who has got out and gone elsewhere begins another.
export function drop(trail, x, z) {
  const last = trail.list.at(-1), d = last ? hypot(last.x-x,last.z-z) : Infinity
  if (d < CRUMB) return trail
  if (last && d > 16) return {list:[{x,z}],gone:0}
  trail.list.push({x,z})
  if (trail.list.length > KEPT) { trail.list.shift(); trail.gone++ }
  return trail
}
// Where on it one `behind` metres back would be: {x, z, yaw, n} or null.
export function backOf({list, gone}, behind) {
  let left = behind
  for (let k = list.length-1; k > 0; k--) {
    const a = list[k], b = list[k-1], l = hypot(a.x-b.x,a.z-b.z)
    if (left <= l) return {x:b.x,z:b.z,yaw:atan2(a.x-b.x,a.z-b.z),n:gone+k-1}
    left -= l
  }
  return null
}
// From crumb `n` on, the nearest to (x, z), and the one `far` metres ahead of it.
export function follow({list, gone}, n, x, z, far) {
  let k = clamp(n-gone,0,list.length-1), best = Infinity, at = k
  for (let i = k; i < min(list.length,k+9); i++) { const d = hypot(list[i].x-x,list[i].z-z); if (d < best) { best = d; at = i } }
  let to = at, l = 0
  while (to < list.length-1 && l < far) { l += hypot(list[to+1].x-list[to].x,list[to+1].z-list[to].z); to++ }
  return {n:gone+at,to:list[to],end:to === list.length-1,left:list.length-1-at,off:best}
}
// How fast the one that gets away goes with someone `d` metres off, `s` metres
// from where it started: never quite as fast as a good driver, and in no hurry
// with no one after it.
export const speed = (d, s) => min(d < 22 ? 25.5 : d < 60 ? 23 : d < 120 ? 19 : 14,7+s*.3)
// The seconds of it: `q` {away, hold, share, lost, caught}.
export function press(q, d, gap, dt) {
  if (q.caught || q.lost) return q
  q.hold = clamp(q.hold+(gap < FLIGHT.rub ? 2 : gap < FLIGHT.close ? 1 : -.1)*dt/FLIGHT.press,0,1)
  q.away = d > FLIGHT.far ? q.away+dt : max(0,q.away-2*dt)
  if (q.hold >= 1) { q.caught = true; q.share = 1 } else if (q.away >= FLIGHT.grace) q.lost = true
  return q
}

export const hasHounds = chapter => (chapter.beats ?? []).some(b => b.hounds || b.quarry?.who === 'car')

export function createHounds(ctx, {chapter, motor, crew, foes, drive, wrecks, battle, say = () => {}, skill = .8}) {
  const {feet} = motor, spent = new Set(), trails = new Map(), roads = new Map(), a = new T.Vector3(), b = new T.Vector3()
  // `pack`: the cars out now; `afoot`: teams that have left theirs.
  let list = [], afoot = [], q = null, at = -2, first = 0, clock = 0, wait = 0, told = null
  const roadOf = way => { if (!roads.has(way)) roads.set(way,road(way)); return roads.get(way) }
  const state = car => wrecks.book.get(car)?.state ?? 'whole', sound = car => !car.gone && !car.burnt && ['whole','hit'].includes(state(car))
  const lives = m => m.man.on && !m.man.dead && m.man.gen === m.gen
  const tell = (head, line, cue, time = 3) => { const news = {head,line,time}; battle.news = news; if (cue) say(cue); battle.told?.({news,...cue && {cue}}) }
  const seen = (x, z) => { const e = ctx.camera.position; a.set(x-e.x,0,z-e.z); const l = a.length(); b.set(0,0,-1).applyQuaternion(ctx.camera.quaternion).setY(0).normalize(); return l < 30 || l < 260 && a.dot(b) > l*.3 }

  // One of those that stand about there, out of sight: the heavy ones first.
  function pick(x, z, far = 260) {
    const all = wrecks.cars.near(x,z,far).filter(c => !c.loose && sound(c) && (!seen(c.x,c.z) || crew.off(c.x,c.z) > 200))
    for (const types of [['g'],['police'],['sedan','wagon','taxi']]) {
      const best = all.filter(c => types.includes(c.type)).sort((c,d) => hypot(c.x-x,c.z-z)-hypot(d.x-x,d.z-z))[0]
      if (best) return best
    }
    return null
  }
  // Put on the road with its men. `h.steer(dt)` → the keys, or null: it brakes.
  function send({x, z, yaw}, men, own) {
    const car = pick(x,z), l = car && drive.free(car,true)
    if (!l) return null
    Object.assign(car,{x,z,dx:sin(yaw),dz:cos(yaw)})
    wrecks.cars.file(car)
    const y = feet.below(x,-17.6,z,3)?.y ?? -19.2
    const h = {car,men:[],lead:null,trail:null,n:0,side:Math.sign(Math.random()-.5) || 1,dazed:0,turn:1,still:0,stuck:0,back:0,tries:0,out:0,far:0,...own}
    Object.assign(l,{y,vx:0,vz:0,spin:0,f:0,seats:[null,null,null,null],kept:true,driven:true,far:null,elsewhere:false,knock:0,pilot:dt => rule(h,dt)})
    for (let k = 0; k < min(STEPS.length,men); k++) {
      const home = {x,z,r:6,yaw,down:[],chase:false,killed() {},quiet() {}}, man = foes.enlist({x,z},skill,{home})
      if (!man) break
      const m = {man,gen:man.gen,k,home}
      man.aboard = () => sit(h,m)
      h.men.push(m)
      sit(h,m)
    }
    list.push(h)
    return h
  }
  function sit(h, m) {
    const {man,k} = m, {car} = h, l = car.loose, {march} = man
    if (!l) return
    const [u,v,y] = STEPS[k], wide = l.size[0]/2-.98, side = u+Math.sign(u)*wide, up = k > 0 && !h.calm, yaw = atan2(car.dx,car.dz)
    march.position.set(car.x+car.dz*side+car.dx*v,l.y+y,car.z-car.dx*side+car.dz*v)
    march.velocity.set(l.vx,0,l.vz)
    march.runSpeed = 0
    Object.assign(march.action,{mode:'ground',back:false,twist:0,push:0})
    man.calm = !up
    man.halt = true
    Object.assign(m.home,{x:car.x,z:car.z,yaw:yaw+Math.PI})
    man.turn = up ? null : yaw+Math.PI
    if (!up) man.yaw = man.turn
    march.yaw = up ? man.yaw+Math.PI-.32 : yaw
  }
  // Where the car has gone meanwhile, before it is drawn.
  function carry(h) {
    for (const m of h.men) {
      if (!lives(m)) continue
      sit(h,m)
      const {root} = m.man.figure
      root.position.copy(m.man.march.position)
      root.rotation.y = m.man.march.yaw
      root.updateMatrixWorld(true)
    }
  }
  // Off its steps and into the street, after whoever is nearest.
  function leave(h) {
    const {car} = h, l = car.loose, men = h.men.filter(lives), team = {men,t:0}
    if (l) l.pilot = null
    for (const m of men) {
      const {man,home} = m, u0 = Math.sign(STEPS[m.k][0]), p = man.march.position, prey = crew.nearest(p.x,p.z).position
      let to = null
      for (const v of [STEPS[m.k][1],0,1.4,-1.6]) for (const s of [u0,-u0]) {
        if (to || !l) continue
        const u = s*(l.size[0]/2+.75), x = car.x+car.dz*u+car.dx*v, z = car.z-car.dx*u+car.dz*v, y = feet.below(x,l.y+1,z,3)?.y
        if (y !== undefined && abs(y-l.y) < .7 && feet.clear(x,y+.04,z) && !wrecks.cars.near(x,z,8).some(c => c !== car && !c.gone && beside(c,wrecks.sizeOf(c.type),x,z) < .4)) to = [x,y+.04,z]
      }
      man.aboard = null
      man.pose.seat = null
      man.march.reset(new T.Vector3(...(to ?? [p.x,p.y+.1,p.z])),atan2(prey.x-p.x,prey.z-p.z))
      Object.assign(man,{calm:false,halt:false,turn:null,safe:false,way:null,wait:0,aware:max(man.aware ?? 0,.4)})
      Object.assign(home,{x:prey.x,z:prey.z,r:13,chase:true})
    }
    if (men.length) afoot.push(team)
    list = list.filter(o => o !== h)
  }
  function gone(h) {
    for (const m of h.men) if (lives(m)) foes.dismiss(m.man)
    if (h.car.loose) h.car.loose.pilot = null
    list = list.filter(o => o !== h)
  }

  // ---- at the wheel ----------------------------------------------------------
  const inCar = c => !!c.car && !(c.me && drive.afloat)
  function rule(h, dt) {
    const {car} = h, l = car.loose, f = l.f
    // Struck hard, or with no one left at the wheel, it goes where it will.
    if (l.knock > KNOCK) { h.dazed = DAZED; h.turn = Math.sign(l.spin) || h.side }
    l.knock = 0
    if (!h.men[0] || !lives(h.men[0])) return h.out > 1.1 ? null : {x:h.turn*.55,y:0,hand:h.out > .5}
    if ((h.dazed -= dt) > 0) return {x:h.turn*.5,y:0,hand:true}
    if (h.halt || !sound(car)) return null
    if (h.back > 0) { h.back -= dt; return {x:-h.wheel,y:-1,hand:false} }
    const to = h.flees ? flight(h) : hunt(h)
    if (!to) return null
    const ask = wheel(car,f,to,to.v)
    h.wheel = ask.x
    h.stuck = abs(f) < 1.2 && to.v > 5 ? h.stuck+dt : 0
    if (h.stuck > 1.1) { h.stuck = 0; h.back = 1.1; h.tries++ }
    return ask
  }
  // Whether a car has room from here to there.
  function room(h, x, z) {
    const {car} = h, l = hypot(x-car.x,z-car.z)
    if (motor.geo.cast(a.set(car.x,car.loose.y+.9,car.z),b.set(x,car.loose.y+.9,z),.5,false) < l-.5 && l > 7) return false
    return !wrecks.cars.near(x,z,9).some(c => c !== car && !c.gone && beside(c,wrecks.sizeOf(c.type),x,z) < 1.35)
  }
  function hunt(h) {
    const {car} = h, l = car.loose, who = h.lead, p = who.position, v = hypot(who.velocity.x,who.velocity.z), d = hypot(p.x-car.x,p.z-car.z), now = trails.get(who.id)
    const w = follow(h.trail,h.n,car.x,car.z,6+l.f*.55)
    h.n = w.n
    // At the end of the way he had come by, on by the new one.
    if (w.end && h.trail !== now && now) { h.trail = now; h.n = now.gone }
    const k = max(0,list.indexOf(h)), gap = d-KEEP[k%2], want = inCar(who) ? clamp(v+clamp(gap*.5,-9,13),0,34) : d > 24 ? 13 : 0
    // Close up it draws level on the side that is free, for its men to fire.
    if (w.end || d < 26 && k === 0) {
      if (v < 7) return {...w.to,v:want}
      const nx = who.velocity.x/v, nz = who.velocity.z/v
      for (const s of [h.side,-h.side]) {
        const x = p.x+nx*5+nz*s*3.5, z = p.z+nz*5-nx*s*3.5
        if (room(h,x,z)) { h.side = s; return {x,z,v:clamp(v+(d-3)*.5,0,34)} }
      }
    }
    return {...w.to,v:want}
  }
  function flight(h) {
    const {car} = h, r = q.road, f = max(0,car.loose.f)
    let best = Infinity
    for (let s = q.s; s < q.s+45; s += 1.5) { const p = along(r,s), d = hypot(p.x-car.x,p.z-car.z); if (d < best) { best = d; q.s = min(r.long,s) } }
    const p = along(r,q.s+7+f*.55), side = [0,2.6,-2.6,5,-5].find(s => room(h,p.x+cos(p.yaw)*s,p.z-sin(p.yaw)*s)) ?? 0
    return {x:p.x+cos(p.yaw)*side,z:p.z-sin(p.yaw)*side,v:speed(q.d,q.s)}
  }

  // ---- each tick ---------------------------------------------------------------
  function step(dt, now, story) {
    if (hounds.following) return
    clock += dt
    const beat = story.beat, place = story.place
    if (now.at !== at) { at = now.at; first = 0; wait = 2 }
    for (const c of crew.list) if (!c.away) {
      if (inCar(c)) trails.set(c.id,drop(trails.get(c.id) ?? {list:[],gone:0},c.position.x,c.position.z))
    }
    if (battle.state !== 'lost' && !now.done) call(dt,now,beat,place)
    run(now,story,beat,dt)
    for (const h of [...list]) tend(h,dt)
    walk(dt)
  }
  function call(dt, now, beat, place) {
    const o = beat?.hounds
    if (!o || !place) return
    const off = crew.off(place.x,place.z)
    first ||= max(1,off)
    if ((wait -= dt) > 0) return
    wait = .3
    for (let k = 0; k < o.n; k++) {
      const key = now.at+':'+k
      if (spent.has(key) || 1-off/first < (o.at?.[k] ?? .15+.3*k)) continue
      // Behind the one of them who drives, where no one looks.
      const who = crew.up().find(c => inCar(c) && c.velocity.length() > 5 && trails.has(c.id)), trail = who && trails.get(who.id)
      for (let back = BACK[0]; trail && back <= BACK[1]; back += 9) {
        const s = backOf(trail,back)
        if (!s || seen(s.x,s.z) && back < 100 || wrecks.cars.near(s.x,s.z,6).some(c => !c.gone)) continue
        const h = send(s,o.men ?? 2,{lead:who,trail,n:s.n})
        if (!h) break
        const v = min(26,who.velocity.length()), l = h.car.loose
        Object.assign(l,{vx:sin(s.yaw)*v,vz:cos(s.yaw)*v,f:v})
        spent.add(key)
        tell('Xe địch đuổi phía sau','Bắn tài xế, húc văng nó, hoặc cứ chạy','wave',3.4)
        break
      }
      return
    }
  }
  function tend(h, dt) {
    const {car} = h, l = car.loose
    if (!l) return gone(h)
    l.driven = true
    carry(h)
    const v = hypot(l.vx,l.vz), driver = h.men[0] && lives(h.men[0]), d = crew.off(car.x,car.z)
    if (!driver) h.out += dt
    if (h.flees) { if (q?.caught || h.out) { h.halt = true; if (v < 3) leave(h) } return }
    const who = h.lead
    // Whoever it is after stands, or is on his feet: they get off as well.
    h.still = d < 38 && (!inCar(who) || hypot(who.velocity.x,who.velocity.z) < 3) ? h.still+dt : 0
    if (h.still > .7) h.halt = true
    else if (inCar(who)) h.halt = false
    h.far = d > LOST ? h.far+dt : 0
    if (h.far > 5 || h.tries > 3 && d > 60 || who.away) return gone(h)
    if (v < 2.6 && (h.still > .7 || h.out > 1 || !sound(car) || h.tries > 3) || v < 9 && state(car) === 'fire') leave(h)
    else if (!sound(car) && state(car) !== 'fire') leave(h)
  }
  // Those who have left their car: after him where they saw him last.
  function walk(dt) {
    for (const t of [...afoot]) {
      t.men = t.men.filter(lives)
      const eyes = t.men.find(m => m.man.seen)
      if (eyes) { const p = (eyes.man.prey ?? crew.nearest(eyes.man.march.position.x,eyes.man.march.position.z)).position; for (const m of t.men) Object.assign(m.home,{x:p.x,z:p.z}) }
      for (const m of t.men) if (crew.off(m.man.march.position.x,m.man.march.position.z) > 130 && !m.man.seen) foes.dismiss(m.man)
      if (!t.men.length) afoot = afoot.filter(o => o !== t)
    }
  }

  // ---- the one that gets away ----------------------------------------------------
  const fresh = (spec, beat) => ({spec,beat,road:roadOf(spec.way),on:false,s:0,d:Infinity,share:0,away:0,hold:0,caught:false,lost:false,behind:false,h:null})
  function run(now, story, beat, dt) {
    const spec = beat?.quarry?.who === 'car' ? beat.quarry : null, next = !spec && !now.done && ['go','talk','use'].includes(beat?.kind) ? chapter.beats[story.next] : null
    const want = spec ? now.at : next?.quarry?.who === 'car' && crew.off(...next.quarry.way[0]) < 300 ? story.next : -1
    if (want >= 0 && q?.beat !== want) {
      const o = chapter.beats[want].quarry, p = along(roadOf(o.way),0)
      clearFlight()
      q = fresh(o,want)
      q.h = send(p,o.men ?? 2,{flees:true,calm:true,halt:true})
      if (!q.h) { q = null; return }
    }
    if (!q) return
    if (want < 0) { if (!q.caught) clearFlight(); else if (!q.h || !list.includes(q.h)) q.h = null; return }
    const {h} = q
    if (spec && !q.on) { q.on = true; h.calm = h.halt = false; tell('Đuổi theo chiếc xe','Bắn tài xế, bắn cháy xe, hoặc ép sát','wave',4) }
    if (!q.on || q.caught) return
    const {car} = h, up = battle.state === 'lost' ? [] : crew.up()
    q.d = up.reduce((d,c) => min(d,hypot(c.position.x-car.x,c.position.z-car.z)),Infinity)
    q.share = min(.999,q.s/q.road.long)
    const gap = up.reduce((d,c) => min(d,max(0,beside(car,car.loose?.size ?? [2,2,5],c.position.x,c.position.z)-(inCar(c) ? 1 : 0))),Infinity)
    if (up.length) press(q,q.d,gap,dt)
    if (!car.loose || !sound(car) || !lives(h.men[0])) { q.caught = true; q.share = 1 }
    if (!q.caught && q.s > q.road.long-12) q.lost = true
    if (q.caught) tell('Chặn được xe rồi','Coi chừng, chúng xuống xe đấy','rest')
    else if (!q.behind && q.away > 0) { q.behind = true; tell('Sắp mất dấu','Chạy nhanh lên','wave',2) }
    if (q.away === 0) q.behind = false
  }
  function clearFlight() { if (q?.h && list.includes(q.h)) gone(q.h); q = null }

  function reset() {
    for (const h of [...list]) gone(h)
    for (const t of afoot) for (const m of t.men) if (lives(m)) foes.dismiss(m.man)
    list = []; afoot = []; q = told = null; at = -2
    spent.clear(); trails.clear()
  }

  // ---- as quarry.js's own are asked and told of -------------------------------------
  const where = () => q?.on ? hounds.following ? q.car ?? q.at : q.h?.car ?? q.car : null
  const hounds = {step,reset,moment:null,told:null,_following:false,
    get following() { return hounds._following }, set following(on) { if (on && !hounds._following) reset(); hounds._following = on },
    get cars() { return list }, get afoot() { return afoot }, get now() { return q },
    harm() {},
    state:beat => q && q.on && beat.quarry === q.spec ? {share:q.share,lost:q.lost,caught:q.caught} : {share:0,lost:false,caught:false},
    get at() { const c = where(); return c ? {x:c.x,y:-19.2,z:c.z} : null },
    get late() { return !!q && q.away > 0 },
    words() {
      const c = where()
      if (!c) return ' '
      const d = hypot(c.x-motor.position.x,c.z-motor.position.z), m = 'Cách '+Math.round(d)+' m'
      if (q.away > 0) return m+' · Mất dấu sau '+max(1,Math.ceil(FLIGHT.grace-q.away))+' giây'
      if (d > FLIGHT.far*.7) return m+' · Bị bỏ xa rồi, nhanh lên'
      return m+(q.hold > .02 ? ' · Ép dừng '+Math.floor(q.hold*100)+'%' : '')
    },
    // [beat, on and caught, the car's name (its first place), x, z, share, away, hold].
    pack() { if (!q?.on || !q.h && !q.caught) return undefined; const c = q.h?.car ?? q.car; if (!c) return undefined; q.car = c; return [q.beat,(q.caught ? 2 : 0)|1,...wrecks.keyOf(c),cut(c.x),cut(c.z),cut(q.share),cut(q.away),cut(q.hold)] },
    watch(o) {
      if (!o) { q = null; return }
      if (!Array.isArray(o) || o.length !== 9 || !o.every(Number.isFinite)) return
      const spec = chapter.beats[o[0]]?.quarry
      if (spec?.who !== 'car') return
      if (q?.beat !== o[0]) q = fresh(spec,o[0])
      Object.assign(q,{on:true,caught:!!(o[1]&2),car:wrecks.find([o[2],o[3]]),at:{x:o[4],z:o[5]},share:o[6],away:o[7],hold:o[8]})
    }}
  return hounds
}
