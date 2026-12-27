// The director: takes a chapter (one.js) beat by beat. It knows nothing of
// the picture or of who is playing on which machine: it is told where the
// squad is, and asks `world` for what it needs. One machine runs it; the
// others are to follow by snapshot() and follow(), which are plain data.
//
// world: {pick(beat) → {x, y, z} or null, fight(force, post, done), won() → the
// men called are all down, boss() → how much of a boss's part is done, 0 to 1, progress() → {beaten, share}: waves down and all of it, held(post) → it is the squad's, cleared(place) → those who stood guard there are down, late() → the time is up, taken(post) → how far that is, 0 to 1, spot() → where to come back to,
// quiet() → no one is after them just now}
//
// A beat with `open` has more places open at once than the one it is about:
// [{id, lines}, ...], each done with, in any order or never, once `id` is in
// `now.broken`, whoever put it there; the beat itself ends as others of its
// kind do. What is told of each, and then by how many there are (`count`),
// follows the order in which they fell, `now.fallen` (`after`: [id, lines],
// what is told instead if that was broken before it); and the next start is
// from there. `near`: {on, within, lines, each}: what is told once they come
// near a place, `each` {id: [while it stands, once it has fallen]}.
// `unless`: a beat passed over once that is broken.

import {TEAM,besides,teamOf} from '../growth.js'

export const NEAR = 2.6
// How long a line stays: long enough to read.
export const span = text => Math.min(7,1.5+text.length*.056)
// A chapter's force is written for one: so many `waves` of a team, one after
// another. More of them come at a time for a squad, and work together better,
// but each takes no more to bring down. `tries`: how often the squad has
// fallen to it already, which makes it a little milder.
// `beside`: how many fight along with them who are no part of it (boss.js).
// `size`: how many come at once, where it is not the usual team.
// `shields`: how many of a wave come behind a shield (../riot.js).
export function forceFor({waves, shooters, skill, beside = 0, shields = 0, size = TEAM}, squad = 1, tries = 0, most = 8) {
  const more = Math.max(0,squad-1), team = Math.min(most,Math.round(size*teamOf(squad)/TEAM))-beside
  return {waves,team,...shields && {shields:Math.min(team-1,shields+Math.floor(more/2))},shooters:Math.max(1,Math.min(team,shooters+1+besides(squad))-(tries > 1 ? 1 : 0)),
    skill:Math.max(.5,Math.min(2.2,skill+.05*more)-.08*tries)}
}

// What a vote comes to: the option most are for; of those level, the one that
// he is for who has got the most of the others back on their feet, and then
// the first by the players' own order. `votes`: {player: option}, `revives`:
// {player: how many}, both plain data. Null while no one has voted.
export function verdict(votes, revives = {}) {
  const ids = Object.keys(votes).sort(), count = {}
  if (!ids.length) return null
  for (const id of ids) count[votes[id]] = (count[votes[id]] ?? 0)+1
  const most = Math.max(...Object.values(count)), level = ids.filter(id => count[votes[id]] === most)
  return votes[level.reduce((a,b) => (revives[b] ?? 0) > (revives[a] ?? 0) ? b : a)]
}
// How long the others wait for one who does not vote.
export const PATIENCE = 30

// A beat's `back`: where the fallen come back to, {position, yaw, pitch}, when
// that is not where the squad stood as it began (out in a boat); `post` may be a list.
export function createDirector(chapter, world) {
  const {beats} = chapter
  // Everything there is to know, and all that is sent.
  const now = {at:-1,clock:0,share:0,places:{},line:null,queue:[],said:0,told:0,save:null,done:false,time:0,falls:0,tries:0,beaten:0,way:0,votes:{},revives:{},choice:null,broken:{},fallen:[],kept:0,near:-1,limit:0,late:false}
  const beat = () => beats[now.at] ?? null
  const place = () => now.places[beat()?.place] ?? null

  function begin(at, squad, again = false) {
    // Past what is for those who chose otherwise.
    while (beats[at]?.if && beats[at].if !== now.choice || now.broken[beats[at]?.unless]) at++
    now.at = at
    now.clock = now.share = now.told = now.way = 0
    if (!again) now.beaten = 0
    const b = beat()
    if (!b) { now.done = true; now.queue = []; now.line = null; return }
    if (b.cut) { now.queue = []; now.line = null }
    // So many seconds for it, and for those after it that are `timed`.
    if (b.limit) now.limit = b.limit*(1+.2*Math.min(3,now.tries))
    else if (!b.timed) now.limit = 0
    now.late = false
    // Lines once heard are not told again to someone who comes back.
    if (!again) now.queue.push(...(b.lines ?? []))
    if (b.save && !again) { now.save = {at,spot:b.back ?? world.spot()}; now.tries = 0 }
    if (b.force) world.fight(forceFor(b.force,squad,now.tries),b.post ?? null,now.beaten)
  }
  function talk(dt) {
    if (now.line && (now.line.left -= dt) > 0) return
    now.line = null
    const next = now.queue.shift()
    if (next) now.line = {who:next[0],text:next[1],left:span(next[1]),id:++now.said}
  }
  // Of the places that are open besides: which has just fallen, whether the
  // squad has come to where something is told, and the start moved up.
  function abroad(b, squad) {
    for (const o of b.open ?? []) {
      if (!now.broken[o.id] || now.fallen.includes(o.id)) continue
      now.fallen.push(o.id)
      now.queue.push(...(o.after && now.broken[o.after[0]] ? o.after[1] : o.lines) ?? [],...b.count?.[now.fallen.length-1] ?? [])
    }
    if (now.kept < now.fallen.length && (world.quiet?.() ?? true)) { now.kept = now.fallen.length; now.save = {at:now.at,spot:world.spot()}; now.tries = 0 }
    const n = b.near
    if (!n || now.near === now.at || !squad.some(p => !p.down && Math.hypot(p.x-n.on[0],p.z-n.on[1]) < n.within)) return
    now.near = now.at
    now.queue.push(...n.lines ?? [],...Object.entries(n.each ?? {}).flatMap(([id,[stands,gone]]) => (now.broken[id] ? gone : stands) ?? []))
  }
  // `squad`: [{x, z, down}].
  function step(dt, squad) {
    if (now.done) return
    now.time += dt
    if (now.at < 0) begin(0,squad.length)
    talk(dt)
    const b = beat()
    if (!b) return
    now.clock += dt
    if (now.late) return
    if (now.limit > 0 && (now.limit -= dt) <= 0) { now.limit = 0; now.late = true; world.late?.(); return }
    if (b.place && !now.places[b.place]) {
      const found = world.pick(b)
      if (!found) return
      now.places[b.place] = {x:found.x,y:found.y,z:found.z}
    }
    const at = place(), near = r => squad.some(p => !p.down && Math.hypot(p.x-at.x,p.z-at.z) < r)
    if (b.open || b.near) abroad(b,squad)
    const quiet = !now.line && !now.queue.length
    let over = false
    if (b.kind === 'talk') over = quiet
    else if (b.kind === 'go') {
      over = near(b.within ?? NEAR)
      // What is said on the way there, by how much of it is behind him.
      if (b.at) {
        const d = Math.min(...squad.filter(p => !p.down).map(p => Math.hypot(p.x-at.x,p.z-at.z)))
        if (d < Infinity) { now.way ||= Math.max(1,d); now.share = Math.max(now.share,1-d/now.way) }
        for (const [share,line] of b.at.slice(now.told)) if (now.share >= share) { now.queue.push(line); now.told++ }
      }
    }
    // Those who stand about a place are to be put down; a thing to be blown up.
    else if (b.kind === 'clear') over = !!world.cleared?.(b.place)
    // Of men who come with it (`force`), the last is to be down too.
    else if (b.kind === 'break') { if (b.force) now.beaten = world.progress().beaten; over = [b.what].flat().every(id => now.broken[id]) && (!b.force || world.won()) }
    else if (b.kind === 'choose') {
      // All of the squad, the fallen too; `id` where there are several.
      const all = squad.every((p,k) => now.votes[p.id ?? k])
      if (all || now.clock > PATIENCE) now.choice = verdict(now.votes,now.revives)
      over = !!now.choice
    } else if (b.kind === 'use' || b.kind === 'hold' || b.kind === 'boss') {
      // What is held is held till the last wave is down, and someone is there.
      if (b.kind === 'hold') Object.assign(now,world.progress())
      else if (b.kind === 'boss') { now.share = world.boss?.() ?? 1; if (b.force) now.beaten = world.progress().beaten }
      else if (near(b.within ?? NEAR+.8)) now.share = Math.min(1,now.share+dt/b.time)
      for (const [share,line] of (b.at ?? []).slice(now.told)) if (now.share >= share) { now.queue.push(line); now.told++ }
      over = now.share >= 1 && quiet && (b.kind === 'use' || world.won() && (b.kind === 'boss' || near(b.within ?? NEAR+.8)))
    } else if (b.kind === 'post') {
      // Of several, each may be taken first: the share is of those taken.
      const all = [b.post].flat(), n = all.filter(id => world.held(id)).length, held = n === all.length
      now.share = held ? 1 : all.length > 1 ? n/all.length : world.taken?.(b.post) ?? 0
      for (const [share,line] of (b.at ?? []).slice(now.told)) if (now.share >= share) { now.queue.push(line); now.told++ }
      over = held && !now.queue.length
    }
    else { now.beaten = world.progress().beaten; over = world.won() }
    // `sets`: what is on record as done with once this is.
    if (over && b.sets) now.broken[b.sets] = 1
    if (over) begin(now.at+1,squad.length)
  }
  return {now,chapter,step,get beat() { return beat() },get place() { return place() },
    // Back to the last beat kept: `fell`, the squad being down, or as asked.
    back(squad = 1, fell = true) {
      if (!now.save) return restart()
      if (fell) { now.falls++; now.tries++ }
      now.queue = []
      now.line = null
      // Waves already down stay so, and what was said of them.
      const same = now.at === now.save.at, told = same ? now.told : 0
      if (!same) now.beaten = 0
      begin(now.save.at,squad,true)
      now.told = told
    },
    restart,
    // One of the squad is for one of the beat's options; he may change his mind
    // till all have voted.
    vote(player, option) { if (beat()?.kind === 'choose' && beat().options.some(o => o.id === option)) now.votes[player] = option },
    snapshot:() => structuredClone(now),
    follow(state) { Object.assign(now,structuredClone(state)) }}
  function restart() {
    Object.assign(now,{at:-1,clock:0,share:0,places:{},line:null,queue:[],told:0,save:null,done:false,time:0,falls:0,tries:0,beaten:0,votes:{},revives:{},choice:null,broken:{},fallen:[],kept:0,near:-1,limit:0,late:false})
  }
}
