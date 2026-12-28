// Someone who gets away and has to be kept up with: a man on foot who takes
// the player for one of the enemy, or a boat of the enemy's on the river.
// Plain sums on one flat record, so that tests can run them; what is seen of
// it is chase.js. A beat of the story asks for it:
//
//   {kind:'chase', goal, quarry:{who:'lam', way}}      way: [[x, z], ...]
//   {kind:'chase', goal, quarry:{who:'boat', way, men, skill}}
//   {kind:'chase', goal, quarry:{who:'khoi', way}}     one who may be shot at
//
// and it may say otherwise than FOOT and BOAT below. Ways that are proven:
// story/venice.js FLIGHTS, story/marina.js RUNS.
import {beside} from './afloat/hull.js'

// far: from how many metres off the time runs in which he is lost, `grace`
// seconds of it; least: how much of the way is behind him before he can be
// had at all.
export const FOOT = {far:60,grace:12,least:.75}
export const BOAT = {far:320,grace:12,least:.3,hp:180}
// How many rounds bring one down who may be shot at, and how much of his pace
// each of them takes for a moment.
// At the end of his way he is off for good after `LEAP` seconds.
export const DOWN = 3, FALTER = .35, LEAP = 6
// How near the man is to be come to, on the run and once he can go no
// further. How near a boat is to be kept to, and for how many seconds in all,
// till it gives up; hull to hull that goes twice as fast.
const GRAB = 1.9, REACH = 3.2
export const CLOSE = 12, PRESS = 5
const RUB = 2.4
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
// And a boat: slowly out of the harbour, `s` metres from its berth, and slower
// the more of her is shot away (`whole`, 1 to 0).
export const knots = (d, s, whole = 1) => min(d < 60 ? 15.5 : d < 180 ? 14 : 11.5,6+s*.06)*(.7+.3*whole)

// ---- the record ------------------------------------------------------------
export const fresh = (o, r) => {
  const kind = o.who === 'boat' ? BOAT : FOOT, p = along(r,0)
  return {who:o.who ?? 'lam',far:o.far ?? kind.far,grace:o.grace ?? kind.grace,least:o.least ?? kind.least,
    s:0,x:p.x,z:p.z,yaw:p.yaw,v:0,turn:0,stop:0,away:0,d:Infinity,share:0,lost:false,caught:false,end:false,hp:o.hp ?? BOAT.hp,full:o.hp ?? BOAT.hp,hits:0,leap:0,hold:0,stuck:0,back:0,veer:0,side:1,look:0}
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

// The boat `b` (afloat/hull.js), one tick on: how far she has come and how
// she is pressed. Moved she is by the water, as `helm` below has it.
export function pursue(q, r, b, dt, squad) {
  // Along her way she only ever goes on.
  let best = Infinity
  for (let s = q.s; s < q.s+40; s += 1.5) { const p = along(r,s), d = hypot(p.x-b.x,p.z-b.z); if (d < best) { best = d; q.s = min(r.long,s) } }
  Object.assign(q,{x:b.x,z:b.z,yaw:b.yaw,v:b.f})
  q.d = squad.reduce((d,p) => min(d,beside(b,p.x,p.z)),Infinity)
  if (q.caught || q.lost) return q
  q.share = min(.999,q.s/r.long)
  if (q.share >= q.least) q.hold = clamp(q.hold+(q.d < RUB ? 2 : q.d < CLOSE ? 1 : -.12)*dt/PRESS,0,1)
  if (q.hp <= 0 || q.hold >= 1) { q.caught = true; q.share = 1; return q }
  count(q,dt,squad)
  // She is gone once she is at the end of it.
  if (q.s > r.long-8) q.lost = true
  return q
}
// What her sides take; till she is well on her way a little of her holds.
export function harm(q, damage) { q.hp = max(q.share < q.least ? min(q.hp,q.full*.15) : 0,q.hp-damage) }
// The keys her steersman holds, {x, y}: for a point of her way ahead of her,
// round whatever is in it (`free(x, z, r)`, afloat/banks.js).
// The side she once took she keeps to.
const VEERS = [0,.3,-.3,.6,-.6,.95,-.95,1.4,-1.4]
export function helm(q, r, b, dt, free) {
  if (q.caught) return {x:0,y:0}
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
  const off = wrap(want+q.veer-b.yaw)
  if ((q.back = max(0,q.back-dt)) > 0) return {x:off > 0 ? 1 : -1,y:-1}
  const gas = clamp((knots(q.d,q.s,q.hp/q.full)-b.f)*.5,0,1)
  return {x:clamp(-off*2.4+b.spin*.5,-1,1),y:abs(off) > .7 ? min(gas,.4) : gas}
}

// What the line on top says of it, for one who is `d` metres off.
export function words(q, d = q.d) {
  if (!Number.isFinite(d)) return ' '
  const m = 'Cách '+Math.round(d)+' m'
  if (q.away > 0) return m+' · Mất dấu sau '+Math.max(1,Math.ceil(q.grace-q.away))+' giây'
  if (d > q.far*.75) return m+' · Bị bỏ xa rồi, nhanh lên'
  if (q.leap > 0) return m+' · Ông ta sắp nhảy xuống hồ!'
  if (q.who === 'khoi' && q.hits) return m+' · Trúng '+Math.min(DOWN,q.hits)+'/'+DOWN+' viên'
  if (q.who !== 'boat') return m
  return m+(q.hold > .02 ? ' · Ép dừng '+Math.floor(q.hold*100)+'%' : '')+(q.hp < q.full ? ' · Ca nô hỏng '+Math.round(100-100*q.hp/q.full)+'%' : '')
}
