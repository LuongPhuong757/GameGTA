// Someone who gets away and has to be kept up with: a man on foot who takes
// the player for one of the enemy, or a boat of the enemy's on the river.
// Plain sums on one flat record, so that tests can run them; what is seen of
// it is chase.js. A beat of the story asks for it:
//
//   {kind:'chase', goal, quarry:{who:'lam', way}}      way: [[x, z], ...]
//   {kind:'chase', goal, quarry:{who:'boat', way, men, skill, load}}
//   {kind:'chase', goal, quarry:{who:'khoi', way}}     one who may be shot at
//
// `waits` [least, most]: a boat that lies at her berth so many seconds more,
// till someone of the squad is in a boat, or near her, or fires at her; `board`:
// what a player who has no boat is to do, `name`: whose she is (chase.js).
//
// and it may say otherwise than FOOT and BOAT below. A boat is never talked
// into stopping: she is rammed, or shot to pieces by a squad, and goes up; she
// is had once she has gone down, or, with a `load` (what the player is to do:
// a text), once what floated up from her has been fished out. Ways that are
// proven:
// story/marina.js RUNS, story/isle.js RUNS, story/nine.js.
import {beside} from './afloat/hull.js'

// far: from how many metres off the time runs in which he is lost, `grace`
// seconds of it; least: how much of the way is behind him before he can be
// had at all.
export const FOOT = {far:60,grace:12,least:.75}
export const BOAT = {far:320,grace:12,least:.6,hp:180}
// How many rounds bring one down who may be shot at, and how much of his pace
// each of them takes for a moment.
// At the end of his way he is off for good after `LEAP` seconds.
export const DOWN = 3, FALTER = .35, LEAP = 6
// How near the man is to be come to, on the run and once he can go no
// further.
const GRAB = 1.9, REACH = 3.2
// How hard, in metres a second, one hull must strike the other for her to go
// up at once; lighter knocks from NUDGE on add up till they come to DENTS.
export const RAM = 3, NUDGE = .8, DENTS = 9
// Seconds from her last bit of hull shot away till she goes up; and with no
// one at the helm, if nothing stops her sooner.
export const FUSE = 2.4, STRAY = 6
// Seconds from then till she is seen to have gone; till what she carried comes
// up, and how near a boat, or a swimmer, must be to have it.
export const GONE = 2.8, RISE = 2, TAKE = 5
// The drums her men throw overboard: every so many metres of her way, from
// where to where of the part in which she can not be caught, for how many
// seconds they float, and how near a hull must come.
export const DRUM = {every:170,from:260,floats:14,near:1}
// At a corner he waits for one who is this far behind, till he is so near.
const BEHIND = 25, SEEN = 17, WAIT = 4.5
const {min,max,hypot,atan2,abs} = Math
const clamp = (v, a, b) => min(max(v,a),b)
const wrap = a => atan2(Math.sin(a),Math.cos(a))

// ---- the way -------------------------------------------------------------
// A line of points with how far along each is, and where it turns a corner.
export function road(way) {
  const at = [0]
  for (let k = 1; k < way.length; k++) at.push(at[k-1]+hypot(way[k][0]-way[k-1][0],way[k][1]-way[k-1][1]))
  const r = {way,at,long:at.at(-1),turns:[]}
  for (let k = 1; k < way.length-1; k++) {
    const s = at[k]
    if (s < 12 || s > r.long-8 || s-(r.turns.at(-1) ?? 0) < 12) continue
    if (abs(wrap(along(r,s+5).yaw-along(r,s-5).yaw)) > .6) r.turns.push(s)
  }
  return r
}
// Where one is `s` metres along it, and which way it goes there.
export function along({way,at,long}, s) {
  s = clamp(s,0,long)
  let k = 1
  while (k < at.length-1 && at[k] < s) k++
  const [ax,az] = way[k-1], [bx,bz] = way[k], t = (s-at[k-1])/(at[k]-at[k-1] || 1)
  return {x:ax+(bx-ax)*t,z:az+(bz-az)*t,yaw:atan2(bx-ax,bz-az)}
}

// How fast a man runs with someone `d` metres behind him: a little under the
// player's own sprint, less the more he believes himself safe. Hard by he has
// a burst left as long as he may not be caught yet.
export const pace = (d, held = false) => d < 4 ? held ? 9.4 : 8.3 : d < 8 ? 8.6 : d < 30 ? 8.6-(d-8)*.09 : max(5.4,6.6-(d-30)*.1)
// And a boat, `s` metres from her berth: at first she is faster than any that
// comes after her, and only as far ahead as makes a chase of it; once `spent`
// she is slower than all of them. The more of her is shot away (`whole`, 1 to
// 0), the slower.
export const knots = (d, s, whole = 1, spent = false) => min(spent ? d < 60 ? 14.5 : d < 180 ? 13.5 : 11.5 : d < 30 ? 30 : d < 70 ? 30-(d-30)*.19 : d < 200 ? 22.4-(d-70)*.075 : 12.5,8+s*.08)*(.7+.3*whole)
// What her engine has over that of others of her kind, for that.
export const SWIFT = 1.35

// ---- the record ------------------------------------------------------------
export const fresh = (o, r) => {
  const kind = o.who === 'boat' ? BOAT : FOOT, p = along(r,0)
  return {who:o.who ?? 'lam',far:o.far ?? kind.far,grace:o.grace ?? kind.grace,least:o.least ?? kind.least,
    s:0,x:p.x,z:p.z,yaw:p.yaw,v:0,turn:0,stop:0,away:0,d:Infinity,share:0,lost:false,caught:false,end:false,hp:o.hp ?? BOAT.hp,full:o.hp ?? BOAT.hp,hits:0,leap:0,stuck:0,back:0,veer:0,side:1,look:0,
    load:o.load ?? null,dents:0,fire:-1,fuse:0,loose:false,doom:'',sunk:-1,sway:0}
}
// Whether he is out of reach, and for how long: `squad`, those on their feet.
function count(q, dt, squad) {
  if (!squad.length || q.caught || q.lost) return
  q.away = q.d > q.far ? q.away+dt : max(0,q.away-2*dt)
  if (q.away >= q.grace) q.lost = true
}
const nearest = (q, squad) => squad.reduce((d,p) => min(d,hypot(p.x-q.x,p.z-q.z)),Infinity)

// A man on foot, one tick on. `squad`: [{x, z}, ...].
export function flee(q, r, dt, squad) {
  q.d = nearest(q,squad)
  const may = q.s >= q.least*r.long
  if (!q.caught && may && (q.d < (q.end ? REACH : GRAB) || q.hits >= DOWN)) { q.caught = true; q.share = 1 }
  count(q,dt,squad)
  if (q.caught) { q.v *= Math.exp(-6*dt); return q }
  if (q.end) { q.v = 0; if (q.who === 'khoi' && (q.leap += dt) > LEAP) q.lost = true; return q }
  // Far ahead he stops at a corner and looks back, so that it is seen which
  // way he goes; but he does not wait for ever.
  const corner = r.turns[q.turn]
  if (corner !== undefined && q.s >= corner-.6) {
    if (q.d > (q.stop ? SEEN : BEHIND) && q.stop < WAIT) { q.stop += dt; q.v = 0; return q }
    q.turn++
    q.stop = 0
  }
  q.v += clamp(pace(q.d,!may)-q.v,-14*dt,9*dt)
  q.s = min(r.long,q.s+q.v*dt)
  const p = along(r,q.s)
  q.x = p.x; q.z = p.z
  q.yaw = wrap(q.yaw+wrap(p.yaw-q.yaw)*(1-Math.exp(-11*dt)))
  q.share = min(.999,q.s/r.long)
  if (q.s >= r.long) q.end = true
  return q
}

// A round in him: he falters.
export function wing(q) { if (q.caught) return; q.hits++; q.v *= FALTER }

// The boat `b` (afloat/hull.js), one tick on: how far she has come, and what
// has become of her. Moved she is by the water, as `helm` below has it.
export function pursue(q, r, b, dt, squad) {
  if (q.sunk >= 0) return sink(q,dt,squad)
  // Along her way she only ever goes on.
  let best = Infinity
  for (let s = q.s; s < q.s+40; s += 1.5) { const p = along(r,s), d = hypot(p.x-b.x,p.z-b.z); if (d < best) { best = d; q.s = min(r.long,s) } }
  Object.assign(q,{x:b.x,z:b.z,yaw:b.yaw,v:b.f})
  q.d = squad.reduce((d,p) => min(d,beside(b,p.x,p.z)),Infinity)
  if (q.caught || q.lost) return q
  q.share = min(.999,q.s/r.long)
  if (q.fire >= 0) { if ((q.fire += dt) >= q.fuse) blow(q,q.loose ? 'stray' : 'shot'); return q }
  count(q,dt,squad)
  // She is gone once she is at the end of it.
  if (q.s > r.long-8) q.lost = true
  return q
}
// Whether she can be caught now.
export const spent = q => q.share >= q.least
// She goes up: at once, and once only.
function blow(q, how) {
  if (q.sunk >= 0 || q.caught || q.lost) return false
  q.sunk = q.away = 0
  q.doom = how
  return true
}
// Gone down. What she carried is where `q` is from then on.
function sink(q, dt, squad) {
  q.sunk += dt
  q.d = nearest(q,squad)
  if (!q.caught && (q.load ? q.sunk > RISE && q.d < TAKE : q.sunk > GONE)) { q.caught = true; q.share = 1 }
  return q
}
// One of the squad's boats has struck her, `hard` metres a second. Whether she
// goes up of it.
export function ram(q, hard) {
  if (!(hard > NUDGE)) return false
  q.dents += hard
  return (hard >= RAM || q.dents >= DENTS) && blow(q,'ram')
}
// What her sides take of rounds and blasts; till she is well on her way a
// little of her holds. Those of one who is alone (`squad` 1) do nothing: he
// has the helm to see to, and his bow.
export function harm(q, damage, squad = 2) {
  if (squad < 2 || q.sunk >= 0 || q.fire >= 0) return
  q.hp = max(spent(q) ? 0 : min(q.hp,q.full*.15),q.hp-damage)
  if (q.hp <= 0) { q.fire = 0; q.fuse = FUSE }
}
// No one is left at her helm: she runs on alight as she lies, till she goes up,
// or till she strikes something, `hard`.
export function stray(q) { if (!q.loose && q.sunk < 0) { q.loose = true; if (q.fire < 0) { q.fire = 0; q.fuse = STRAY } } }
export const strand = (q, hard) => q.loose && hard > 1.5 && blow(q,'aground')
// Where along her way she throws her drums, to which side: the same each time.
export function drops(o, long) {
  const at = []
  for (let s = DRUM.from, k = 0; s < (o.least ?? BOAT.least)*long-60; s += DRUM.every, k++) at.push({s,side:[0,1.6,-1.6,.8,-2.2,2.2][k*5%6]})
  return at
}
// The keys her steersman holds, {x, y}: for a point of her way ahead of her,
// round whatever is in it (`free(x, z, r)`, afloat/banks.js).
// The side she once took she keeps to.
const VEERS = [0,.3,-.3,.6,-.6,.95,-.95,1.4,-1.4]
export function helm(q, r, b, dt, free) {
  if (q.caught || q.sunk >= 0) return {x:0,y:0}
  // The wheel turns as it will.
  if (q.loose) return {x:.22*q.side,y:.8}
  const v = Math.max(0,b.f)
  let at = q.s+15+v*.9, to = along(r,at)
  // Past what lies on the very line of it.
  for (let n = 0; n < 5 && !free(to.x,to.z,6); n++) to = along(r,at += 14)
  const want = atan2(to.x-b.x,to.z-b.z)
  if ((q.look -= dt) <= 0) {
    q.look = .12
    const open = a => { for (const d of [7,14,22,31,42,55,70]) if (!free(b.x+Math.sin(want+a)*d,b.z+Math.cos(want+a)*d,d > 14 ? 5 : 3)) return d; return 99 }
    let best = 0
    q.veer = 0
    for (const v of VEERS) { const a = v*q.side, d = open(a); if (d > best) { best = d; q.veer = a } if (d === 99) break }
    if (q.veer) q.side = Math.sign(q.veer)
  }
  // Held up against something she backs off it.
  q.stuck = abs(b.f) < 1.5 && q.s > 4 ? q.stuck+dt : 0
  if (q.stuck > 2) { q.stuck = 0; q.back = 1.6 }
  // With someone at her heels, and nowhere left to run to, she swerves.
  q.sway = spent(q) && q.d < 45 && !q.veer ? q.sway+dt : 0
  const off = wrap(want+q.veer+.2*Math.sin(q.sway*1.3)-b.yaw)
  if ((q.back = max(0,q.back-dt)) > 0) return {x:off > 0 ? 1 : -1,y:-1}
  const gas = clamp((knots(q.d,q.s,q.hp/q.full,spent(q))-b.f)*.5,0,1)
  return {x:clamp(-off*2.4+b.spin*.5,-1,1),y:abs(off) > .7 ? min(gas,.4) : gas}
}

// What the line on top says of it, for one who is `d` metres off, one of
// `squad`.
export function words(q, d = q.d, squad = 1) {
  if (!Number.isFinite(d)) return ' '
  const m = 'Cách '+Math.round(d)+' m'
  if (q.sunk >= 0) return !q.load || q.sunk < RISE ? 'Nó chìm rồi' : m+' · Lại sát để vớt'
  if (q.away > 0) return m+' · Mất dấu sau '+Math.max(1,Math.ceil(q.grace-q.away))+' giây'
  if (d > q.far*.75) return m+' · Bị bỏ xa rồi, nhanh lên'
  if (q.leap > 0) return m+' · Ông ta sắp nhảy xuống hồ!'
  if (q.who === 'khoi' && q.hits) return m+' · Trúng '+Math.min(DOWN,q.hits)+'/'+DOWN+' viên'
  if (q.who !== 'boat') return m
  if (q.fire >= 0) return m+' · Nó cháy rồi, tránh ra!'
  const worn = squad > 1 && q.hp < q.full ? ' · Ca nô hỏng '+Math.round(100-100*q.hp/q.full)+'%' : ''
  return m+(worn || (spent(q) ? ' · Máy nó đuối rồi, đâm vào!' : ' · Nó đang chạy hết tốc lực'))
}
