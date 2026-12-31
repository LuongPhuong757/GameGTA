// What a guard does, so that none is ever frozen on one spot.
//
// Before he knows of anyone he walks a short round about his post: from one
// of a few points to the next, a rest at each, a look about, and on; not all
// of them at once, never two at one place, and one of them always near what
// they guard. `man.round`: those points, [[x, z, seconds of rest?], ...]; one
// point only, and he keeps there and looks about. Whoever puts a man there
// may give him his round, and one who is `pinned` keeps to it in a fight
// too, for he does not know the player's floor. One whose post has `rounds` and who was given none
// finds his own, a man a tick and a few tries at a time: over floor that
// holds him, past nothing that stands in the way, so that no way has to be
// looked for.
//
// In a fight those of a post change their places in it (foes.js, keep), and
// one or two at a time go round to the player's side (`sally`), as far from
// what they guard as their leash, and no farther; then they are back, and
// others go. The rest hold what they hold and fire.
//
// A post is the `home` of its men (foes.js). Its `rounds`: {r: how far about
// his own place each goes, at: {x, z}, what they guard, if it is not the middle
// of his part of the post, stay: how near it one of them keeps (none if 0),
// within(x, z): where they may walk at all, eye: {x, z}, what they turn their
// backs to, or their faces with `inward`}. `home.leash`: as below.
import {ramp} from './ground.js'

// Seconds of rest at a point, and between two of them setting out; how far
// from another man he stops; how long a leg is at the least; how many points.
export const REST = [2,6], GAP = .8, APART = 2.3, LEG = 2.4, POINTS = 3
const TRIES = 5, ENOUGH = 14, SLACK = .9
// How far from what they guard those may go who come round him; how near it
// he has to be for that; for how long they are gone, and then stay at the least.
export const LEASH = 30, OUTING = 46, GONE = [13,20], STAYS = [4,8]
export const leashOf = m => m.patch?.leash ?? m.home?.leash ?? LEASH
const flat = (a, b) => Math.hypot(a.x-b.x,a.z-b.z), wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
// How near the way from `a` to `b` comes to `p`.
const past = (a, b, p) => { const x = b.x-a.x, z = b.z-a.z, t = Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z || 1))); return Math.hypot(a.x+x*t-p.x,a.z+z*t-p.z) }
// Those who hold the same part of a post.
const bandOf = m => m.patch ?? m.home

/* How high the floor is at (x, z) for one who stands `y` high, or null where
   he can not stand: there is none, or too little of it, or something is in
   the way. `geo`, `feet`: the city's solids, as a march has them. */
export function createFooting(geo, feet) {
  const near = [], floor = (x, z, y) => feet.below(x,y+.45,z,.9,.1)?.y ?? -Infinity
  return (x, z, y) => {
    const at = floor(x,z,y)
    if (at === -Infinity) return null
    for (const [a,b] of [[.42,0],[-.42,0],[0,.42],[0,-.42]]) if (Math.abs(floor(x+a,z+b,at)-at) > .3) return null
    // From the pavement he does not go down into the road.
    if (y > -19.15 && y < -18.5 && at < -19.15) return null
    for (const s of geo.query(x-.4,z-.4,x+.4,z+.4,near,at+.3,at+1.75)) {
      if (s.player === false || ramp(s) || geo.top(s,x,z) < at+.3 || geo.bottom(s,x,z,.4) > at+1.75) continue
      if (geo.overlap(s,x,z,.4)) return null
    }
    return at
  }
}
// Whether one can walk straight from `a` to (x, z): how high it is there, or null.
export function level(footing, a, x, z, within = null) {
  const l = Math.hypot(x-a.x,z-a.z), n = Math.max(1,Math.ceil(l/.45))
  let y = a.y
  for (let k = 1; k <= n; k++) {
    const u = a.x+(x-a.x)*k/n, v = a.z+(z-a.z)*k/n
    if (within && !within(u,v)) return null
    y = footing(u,v,y)
    if (y === null) return null
  }
  return y
}

/* `footing`: as above; `route(man, x, z)`: a way there round what stands
   between, or null: asked for once a tick at the most. */
export function createRounds({footing, route = () => null, random = Math.random}) {
  const any = (a, b) => a+(b-a)*random(), left = new Map()
  let clock = 0
  const fresh = () => ({round:null,own:false,leg:0,rest:any(.2,4),gaze:null,shift:0,strolls:false,draft:null,keeps:false,lame:0,pinned:false,stand:null,strays:false})
  const takes = m => m.on && !m.dead && (m.calm || m.pinned) && !m.led && !m.halt && m.turn === null && !m.aboard && !m.safe && !m.trail && !(m.daze > 0) && !!(m.round?.length || m.home?.rounds)
  // Which way he looks while he rests.
  function look(m) {
    const {rounds = {}} = m.home ?? {}, p = m.march.position, at = rounds.eye ?? rounds.at ?? bandOf(m), far = at ? flat(at,p) : 0
    const base = m.faces ?? (far > .8 ? Math.atan2(-(p.x-at.x),-(p.z-at.z))+(rounds.inward ? Math.PI : 0) : any(-Math.PI,Math.PI))
    m.gaze = wrap(base+any(-1,1)*(m.faces === undefined || m.faces === null ? 1.1 : .7))
    m.shift = any(1.3,2.6)
  }
  const heads = m => m.strolls && m.way ? {x:m.way[m.way.length-2],z:m.way[m.way.length-1]} : m.march.position
  const taken = (m, x, z, near, by = APART) => near.some(o => o !== m && Math.min(Math.hypot(heads(o).x-x,heads(o).z-z),Math.hypot(o.march.position.x-x,o.march.position.z-z)) < by)

  // A few tries at the next point of a round of his own; there and back again.
  function plan(m, near) {
    const {rounds} = m.home, guarded = rounds.at ?? bandOf(m), p = m.march.position
    m.stand ??= {x:p.x,z:p.z}
    // Far from his place, after a fight, he goes back there first.
    const to = m.keeps ? guarded : m.stand
    if (!m.draft && !m.strays && flat(p,to) > (m.keeps ? rounds.stay+3 : 6)) return Object.assign(m,{round:[[to.x+any(-1.8,1.8),to.z+any(-1.8,1.8)]],own:true,leg:0,strays:true})
    const d = m.draft ??= {points:[{x:p.x,y:p.y,z:p.z}],n:0}
    const middle = m.keeps ? guarded : d.points[0], r = m.keeps ? rounds.stay : m.high ? Math.min(1.6,rounds.r) : rounds.r, leg = () => m.high ? d.points.length < 2 ? .5 : 1 : Math.min(LEG,r*.6)*(1-.4*d.n/(TRIES*ENOUGH))
    for (let k = 0; k < TRIES && d.points.length < POINTS; k++) {
      d.n++
      const a = any(-Math.PI,Math.PI), far = r*Math.sqrt(random()), x = middle.x+Math.cos(a)*far, z = middle.z+Math.sin(a)*far, last = d.points.at(-1)
      if (d.points.some(q => Math.hypot(q.x-x,q.z-z) < leg()) || rounds.at && past(last,{x,z},guarded) < 1.3) continue
      // Not where another has his place.
      if (!m.high && near.some(o => o !== m && (o.round ?? []).some(([u,v]) => Math.hypot(u-x,v-z) < 1.6))) continue
      const y = level(footing,last,x,z,rounds.within)
      if (y !== null) d.points.push({x,y,z})
    }
    if (d.points.length < POINTS && d.n < TRIES*ENOUGH) return
    const [a,b,c] = d.points.map(q => [q.x,q.z])
    // On a tower there is only room from one side of it to the other.
    m.round = c ? m.high ? [b,c] : [a,b,c,b] : b ? [a,b] : [a]
    Object.assign(m,{own:true,draft:null,leg:0,strays:false})
  }
  // One of them keeps by what they guard; if he is gone, the next nearest.
  function appoint(near) {
    const {rounds} = near[0].home
    if (!rounds?.stay || near.length < 2 || near.some(m => m.keeps && !m.high)) return
    const at = rounds.at ?? bandOf(near[0]), all = near.filter(m => !m.high)
    // Whoever put them there has seen to it.
    if (!all.length || all.some(m => m.round && !m.own)) return
    const m = all.reduce((a,b) => flat(a.march.position,at) <= flat(b.march.position,at) ? a : b)
    Object.assign(m,{keeps:true,round:null,draft:null})
  }
  // On to the next point no one else is at. What it cost: whether a way was looked for.
  function go(m, near, ask) {
    const p = m.march.position, at = m.home?.rounds?.at
    for (let k = 1; k <= m.round.length; k++) {
      const n = (m.leg+k)%m.round.length, [x,z] = m.round[n], far = Math.hypot(x-p.x,z-p.z)
      if (m.strays && far < 2.4) { Object.assign(m,{round:null,strays:false}); return false }
      if (far < (m.high ? .4 : SLACK) || taken(m,x,z,near,m.high ? .8 : m.own ? APART : 1.4)) continue
      // Nor over the heads of those he guards.
      if (m.own && !m.strays && at && flat(at,p) > 1.2 && past(p,{x,z},at) < 1) continue
      const straight = level(footing,p,x,z,m.own ? m.home.rounds?.within : null) !== null
      if (!straight && !ask) { m.rest = .1; return false }
      const way = straight ? [x,z] : route(m,x,z)
      if (way) { Object.assign(m,{way:[...way],leg:n,strolls:true,stuck:0,lame:0}); return !straight }
      // Cut off from his round he makes another where he is.
      if (++m.lame > 3 && m.own) Object.assign(m,{round:null,draft:null,lame:0,keeps:false,stand:null})
      else m.leg = n
      m.rest = any(1,2)
      return true
    }
    m.rest = any(.6,1.6)
    if (m.own && ++m.lame > 8) Object.assign(m,{round:null,draft:null,lame:0})
    return false
  }
  function step(dt, alive) {
    clock += dt
    const bands = new Map()
    for (const m of alive) if (takes(m)) { const b = bandOf(m) ?? m; if (bands.has(b)) bands.get(b).push(m); else bands.set(b,[m]) } else if (m.strolls) m.strolls = false
    for (const b of left.keys()) if (!bands.has(b)) left.delete(b)
    let free = true
    for (const [band,near] of bands) {
      if (near[0].home?.rounds) appoint(near)
      let out = near.filter(m => m.strolls && m.way).length
      const most = Math.ceil(near.length/2)
      for (const m of near) {
        // On his way, by himself or sent to see to something.
        if (m.way) continue
        if (m.strolls) { m.strolls = false; m.rest = m.round?.[m.leg]?.[2] ?? any(...REST); look(m) }
        if (m.gaze === null || (m.shift -= dt) <= 0) look(m)
        if ((m.rest -= dt) > 0) continue
        if (!m.round?.length) { if (free) { free = false; plan(m,near) } continue }
        if (out >= most || clock-(left.get(band) ?? -9) < GAP) continue
        if (go(m,near,free)) free = false
        if (m.strolls) { out++; left.set(band,clock) }
      }
    }
  }
  return {step,fresh}
}

/* Who of a post's men goes round to the player's side, and who holds: `side`,
   from where about him, and `sally`, for how many seconds more. Never more
   than half of those who hold one part of it, two at the most, and not the
   one who `stays` by what they guard; the leash is choose's (foes.js) for where they
   may stand, and here for when they have to go back. */
export function sally(men, dt, random = Math.random) {
  const any = (a, b) => a+(b-a)*random(), bands = new Map()
  const back = m => { if (m.sally > 0) Object.assign(m,{sally:0,tied:any(...STAYS),way:null,spot:null,wait:0,side:null}) }
  for (const m of men) {
    if (!m.home?.rounds || !m.patch) continue
    if (m.calm || m.pinned || m.high || m.chief || m.halt || m.dead || !m.on || m.home.chase || m.out) { m.sally = 0; m.stays = !!m.bound; continue }
    // Those who have a room each still hold one house together.
    const held = m.home.band ?? m.patch
    if (bands.has(held)) bands.get(held).push(m); else bands.set(held,[m])
  }
  for (const [patch,all] of bands) {
    if (!all.some(m => m.stays)) all.reduce((a,b) => flat(a.march.position,patch) <= flat(b.march.position,patch) ? a : b).stays = true
    // Where half of them are out after him already the others hold it.
    const most = all.length < 2 || all[0].home.sends ? 0 : all.length < 4 ? 1 : 2, leash = leashOf(all[0]), eyes = all.some(m => m.seen)
    for (const m of all) {
      m.tied = Math.max(0,(m.tied ?? 0)-dt)
      if (m.sally > 0 && ((m.sally -= dt) <= 0 || m.stays || !eyes && (m.blind = (m.blind ?? 0)+dt) > 2.5 || flat(m.prey.position,patch) > OUTING+4 || flat(m.march.position,patch) > leash+5)) { m.sally = .01; back(m) }
      if (eyes) m.blind = 0
    }
    while (all.filter(m => m.sally > 0).length > most) back(all.findLast(m => m.sally > 0))
    // From where they hold it to him, and from there to a side.
    const mid = q => flat(q,patch) > 4 ? Math.atan2(patch.z-q.z,patch.x-q.x) : Math.atan2(all.reduce((n,m) => n+m.march.position.z-q.z,0),all.reduce((n,m) => n+m.march.position.x-q.x,0))
    const off = m => { const q = m.prey.position; return wrap(Math.atan2(m.march.position.z-q.z,m.march.position.x-q.x)-mid(q)) }
    const out = all.filter(m => m.sally > 0)
    if (eyes && out.length < most) {
      const ready = all.filter(m => !(m.sally > 0) && !m.stays && !(m.tied > 0) && !(m.plate > 0 && all.length > 2) && flat(m.prey.position,patch) < OUTING)
      if (ready.length) {
        const m = ready.reduce((a,b) => Math.abs(off(a)) >= Math.abs(off(b)) ? a : b)
        m.hand = out.length ? -(out[0].hand ?? 1) : Math.sign(off(m)) || 1
        Object.assign(m,{sally:any(...GONE),turnBy:any(1.4,2.5),way:null,spot:null,wait:0,duck:0})
        out.push(m)
      }
    }
    for (const m of out) m.side = mid(m.prey.position)+m.hand*m.turnBy
  }
}
