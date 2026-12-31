// The enemy's posts at war: who is left in each, the squads on their way
// from them, and how one is taken. The state is plain data (`list`), so that
// a story or other players can be told of it.
import {HELD,LULL,TEAM,forSquad,nextOf,teamOf} from './growth.js'
import {strength} from '../squad/crew.js'
import {berths,room as places} from './few.js'
import {createPlan} from './plan.js'
import {createCrew} from '../squad/crew.js'
import {SITES,createPosts,out,stations,within} from './posts.js'
import {CHIEF,HP,aim,again,ask,begin,cardOf,chiefOf,doing,over,progress,struck,tend} from './tasks.js'

// How
// near the player men are drawn and move as men; and how fast a squad comes
// that no one can see.
const REAL = 118, GONE = 140, PACE = 4.9, FRESH = 12, FLOOR = -19.2
// How near a team of its guards the player must come to have them on him; and
// how near, to have them at once, with no breath taken since the last.
const WAKE = 52, CLOSE = 6, BESIDE = 12, PATCH = 6
// How long after one team of them has him the others near by take up their
// rifles too, from where they stand; and how near that is.
const STIR = 3, HEARD = 46
// How near those come who are held up on their way till there is room for them.
const CLOSER = 66

// Before the streets are looked at. `about` {x, z, half, within}: which of
// them the ways lead through, if not those of the first posts, and how near
// the squad must be before that: the city is only there about the player.
// It has so many seconds to arrive.
const LOADS = 5, NOWHERE = {ready:false,reach:0,step() {},route:() => null}

// `on`: told of what happens, (name, camp): 'spotted' by its guards, 'bare'
// once they are all down, 'team' once one team of them is, 'chief' its
// commander, 'taken', and what tasks.js tells of. `sites`:
// which of the posts there are; the first `ours` of them the player's already. `skill`: how good its guards
// are in the first round.
export function createCamps(ctx, {motor, foes, ground, sites = SITES, ours = 0, skill = .8, on = () => {}, crew = createCrew({motor,player:{down:false},ground}), about = null}) {
  const posts = createPosts(ctx,sites)
  let plan = about ? NOWHERE : createPlan(motor.geo,motor.feet,{x:0,z:-20},220)
  // `x`, `z`: its heart, which must be stood in to take it. `down`: which of
  // its guards are; `team`: which team of them has the player, or -1;
  // `few`: how many that team, or the next, has left.
  const list = sites.map(s => ({id:s.id,letter:s.letter,name:s.name,...out(s,...s.core ?? [0,0]),r:s.r,yaw:s.yaw,owner:'foe',men:0,guards:0,down:[],team:-1,few:0,lull:0,teams:0,all:s.teams.length,share:0,alert:false,bare:false,held:false,
    // What is to be done there (tasks.js); `chief`: which man is its commander.
    step:0,work:[],timer:0,doing:-1,card:null,chief:-1,rushed:false,
    // Each walks a little way about his place, one of a team by its middle.
    rounds:{r:6.5,stay:3.4,eye:out(s,...s.core ?? [0,0])}}))
  // After those of its own plan, more for each team (`more`, the how manieth):
  // `more` counts among the fallen until the squad is large enough for him.
  const watches = new Map(sites.map(s => {
    const own = stations(s).map(([x,z,high,team]) => ({...out(s,x,z),high,team,more:0}))
    const extra = Array.from({length:2*TEAM},(_,n) => s.teams.map((t,team) => { const all = own.filter(w => w.team === team && !w.high); return all.length && {...all[n%all.length],team,more:n+1+t.length} })).flat().filter(Boolean)
    return [s.id,[...own,...extra]]
  }))
  // Those there is no need of, for so many players.
  function absent(c) {
    const all = watches.get(c.id), size = teamOf(crew.list.length)
    let room = (site(c).held ?? HELD)-all.filter(w => !w.more).length
    return new Set(all.flatMap((w,n) => w.more && (w.more > size || room-- <= 0) ? [n] : []))
  }
  const patches = new Map(sites.map(s => [s.id,s.teams.map((_,k) => { const all = watches.get(s.id).filter(w => w.team === k && !w.more); return {x:all.reduce((n,w) => n+w.x,0)/all.length,z:all.reduce((n,w) => n+w.z,0)/all.length,r:s.patch ?? PATCH} })]))
  // Which teams have him, by post and number, beside the first (stir).
  const woken = new Set()
  // When each post next looks whether one may come, since when none could, and
  // how near the team is that waits for one: the nearest of all goes first.
  // `set`: they stood there once, as many as may, since the squad came.
  const turns = new Map(sites.map(s => [s.id,{hush:0,vain:0,claim:Infinity,at:-1,set:false}]))
  let loading = 0, squads = [], round = 1, clock = 0, retry = 0
  const p = motor.position
  // How far the nearest of the squad is; `mine`, the player here.
  const away = c => crew.off(c.x,c.z), mine = c => Math.hypot(c.x-p.x,c.z-p.z)
  const active = () => list.filter(c => c.owner === 'foe')
  const nearest = (from = active()) => from.reduce((a,b) => !a || mine(b) < mine(a) ? b : a,null)

  const site = c => sites.find(s => s.id === c.id)
  function fill(c) {
    Object.assign(c,{men:site(c).men+TEAM*(round-1),down:[...absent(c)],squad:crew.list.length,team:-1,few:0,lull:0,teams:site(c).teams.length,share:0,alert:false,bare:false,held:false,card:null,chief:-1,rushed:false})
    c.guards = watches.get(c.id).length-c.down.length
    begin(site(c),c)
  }
  // Everything from the start, for a harder round; or, the player having
  // fallen, only the teams of which some were left.
  function reset(next = 1) {
    woken.clear()
    for (const t of turns.values()) t.set = false
    round = next
    squads = []
    for (const [k,c] of list.entries()) {
      c.owner = k < ours ? 'mine' : 'foe'
      if (k < ours) { Object.assign(c,{men:0,guards:0,teams:0,team:-1,few:0,share:1,alert:false,bare:true,held:false,card:null,chief:-1,rushed:false}); begin(site(c),c,site(c).tasks?.length ?? 0) }
      else fill(c)
    }
  }
  function regroup() {
    woken.clear()
    for (const t of turns.values()) t.set = false
    squads = squads.filter(s => s.camp)
    for (const c of active()) {
      c.men += squads.reduce((n,s) => n+(s.camp === c.id ? s.n : 0),0)
      const all = watches.get(c.id), left = k => all.some((w,n) => w.team === k && !c.down.includes(n))
      // A commander whose card they have does not get up again.
      const chief = chiefOf(site(c)), done = c.step > cardOf(site(c))
      c.down = c.down.filter(n => !left(all[n].team) || n === chief && done)
      for (const n of absent(c)) if (!c.down.includes(n)) c.down.push(n)
      Object.assign(c,{squad:crew.list.length,guards:all.length-c.down.length,team:-1,lull:0,alert:false,held:false,chief:-1})
      if (!c.down.includes(chief)) c.card = null
      again(site(c),c)
    }
    squads = []
  }
  reset()

  // `n` men set out from a post for where the player is. Whether they can.
  // `near`: they are on their way already, with no more than so many metres
  // of it left. `kinds`: which of them are no riflemen (roles.js), in order.
  function send(c, n, skill, near = Infinity, shields = 0, kinds = []) {
    const [u,v] = site(c).gate, gate = out(site(c),u,v), p = crew.nearest(gate.x,gate.z).position, way = plan.ready || plan.reach > Math.hypot(gate.x-p.x,gate.z-p.z)+90 ? plan.route(gate.x,gate.z,p.x,p.z) : null
    if (!way) return false
    const from = out(site(c),u,v-5)
    let rest = Math.hypot(way[0]-gate.x,way[1]-gate.z)
    for (let k = 2; k < way.length; k += 2) rest += Math.hypot(way[k]-way[k-2],way[k+1]-way[k-1])
    const past = rest > near
    // Cut to the metre: a street may run straight for longer than that.
    if (past) Object.assign(from,gate)
    while (rest > near) {
      const l = Math.hypot(way[0]-from.x,way[1]-from.z), over = rest-near
      if (l > over) { from.x += (way[0]-from.x)*over/l; from.z += (way[1]-from.z)*over/l; break }
      ;[from.x,from.z] = way.splice(0,2)
      rest -= l
    }
    squads.push({camp:c.id,n,skill,shields,kinds:[...kinds],x:from.x,z:from.z,seen:from,way:past ? way : [gate.x,gate.z,...way],fresh:FRESH,known:1,wait:0,lead:0})
    return true
  }
  function march(s, dt) {
    s.fresh -= dt
    s.known = s.fresh > 0 ? 1 : Math.max(0,s.known-dt/6)
    if (s.known >= 1) s.seen = {x:s.x,z:s.z}
    const full = places(foes,crew.list.length) < 1, off = crew.off(s.x,s.z)
    // One falls: the next is on his way (few.js). Till then they come nearer,
    // as long as no one sees them.
    if (s.full && !full) s.wait = Math.max(s.wait,nextOf(strength(crew)))
    s.full = full
    if (off < REAL && !(full && off > CLOSER && hidden(s,dt))) {
      // From here on they are men, one after another.
      s.wait -= dt
      if (s.wait > 0 || full) return
      const role = s.kinds[0] ?? null, man = foes.enlist({x:s.x,z:s.z},s.skill,{trail:s.way.slice(),camp:s.camp,fresh:s.fresh,plate:s.shields > 0 && !role,...role && {role}})
      if (!man) return
      s.kinds.shift()
      s.shields--
      s.n--
      s.wait = 1.1
      return
    }
    let left = PACE*dt
    while (s.way.length && left > 0) {
      const dx = s.way[0]-s.x, dz = s.way[1]-s.z, l = Math.hypot(dx,dz)
      if (l <= left) { s.x = s.way[0]; s.z = s.way[1]; s.way.splice(0,2); left -= l }
      else { s.x += dx/l*left; s.z += dz/l*left; left = 0 }
    }
    // The player has gone on: after him.
    if (!s.way.length && clock > retry) { retry = clock+1; const {position:q} = crew.nearest(s.x,s.z); s.way = plan.route(s.x,s.z,q.x,q.z) ?? [] }
  }
  // Whether they are out of sight where they are, looked for now and then.
  function hidden(s, dt) {
    if ((s.look = (s.look ?? 0)-dt) <= 0) { s.look = .4; s.dark = !!foes.watched && !!ctx.camera && !foes.watched(s.x,FLOOR,s.z,ctx.camera) }
    return s.dark
  }
  const left = (all, down, team) => all.some((w,n) => w.team === team && !w.more && !down.includes(n))
  // Those who watch the place are there while the player is near enough.
  function watch(c, dt) {
    const all = watches.get(c.id), spots = patches.get(c.id), mine = foes.men.filter(m => m.on && !m.dead && m.home === c)
    const far = spots.map(s => crew.off(s.x,s.z))
    for (const m of mine) if (c.owner !== 'foe' || far[all[m.post].team] > GONE) foes.dismiss(m)
    // Taken with some of them still awake, it would count as a fight for good.
    if (c.owner !== 'foe') { for (const k of spots.keys()) woken.delete(c.id+k); return }
    // Someone has joined or left before any of them was met with.
    if (c.squad !== crew.list.length && !c.alert && c.team < 0) {
      const was = absent({...c}), own = c.down.filter(n => !all[n].more), gone = all.map((w,n) => n).filter(n => all[n].more && !left(all,own,all[n].team))
      c.squad = crew.list.length
      c.down = [...new Set([...own,...was,...gone])]
      c.guards = all.length-c.down.length
      for (const m of mine) if (c.down.includes(m.post)) foes.dismiss(m)
    }
    if (far.every(d => d > GONE)) turns.get(c.id).set = false
    const here = mine.filter(m => m.on), due = (w, k) => far[w.team] < (site(c).drawn ?? REAL) && !c.down.includes(k) && here.every(m => m.post !== k)
    const [k,at] = berths(foes,strength(crew)) === Infinity ? [all.findIndex(due)] : relief(c,dt,all,far,due)
    if (k >= 0) {
      const chief = k === chiefOf(site(c)), man = foes.enlist(at ?? beside(all[k]),skill+.12*(round-1),{home:c,post:k,camp:c.id,high:all[k].high,patch:spots[all[k].team],chief:chief ? CHIEF : 0,role:!chief && thickset(c,all,k) ? 'heavy' : null})
      if (chief && man) c.chief = man.name ?? -1
    }
    rouse(c,dt,here,far)
  }
  // Against a squad only so many stand about (growth.js, `stands`): the nearest
  // team first, and the others as those fall, from where nobody sees them come.
  // A guard far off whom no one looks at, of this post or another, gives his
  // place to one nearer, or to those of a fight. [who, where] is next, or [-1].
  const NEARER = 14, OPEN = 88
  const seen = ({x, z}, c) => !!foes.watched && !!ctx.camera && foes.watched(x,FLOOR+(site(c).y ?? 0),z,ctx.camera)
  function relief(c, dt, all, far, due) {
    const s = turns.get(c.id)
    if ((s.hush -= dt) > 0) return [-1]
    s.hush = .2
    const next = all.flatMap((w,k) => due(w,k) ? [k] : []).sort((a,b) => far[all[a].team]-far[all[b].team] || a-b), free = berths(foes,strength(crew)), off = m => m.patch ? crew.off(m.patch.x,m.patch.z) : crew.off(m.march.position.x,m.march.position.z)
    Object.assign(s,{claim:next.length ? far[all[next[0]].team] : Infinity,at:clock})
    // Whoever is farther off than that, looked at by no one.
    const gives = than => foes.men.filter(m => m.camp && m.on && !m.dead && m.calm && !m.seen && !m.high && !m.chief && off(m) > than).sort((a,b) => off(b)-off(a)).slice(0,3).find(m => off(m) > OPEN || !seen(m.march.position,c))
    if (free < 0) { const m = gives(-Infinity); if (m) foes.dismiss(m); return [-1] }
    if (!next.length) { Object.assign(s,{vain:0,set:true}); return [-1] }
    if ([...turns.values()].some(o => o.at > clock-.3 && o.claim < s.claim)) return [-1]
    const than = free < 1 ? gives(s.claim+NEARER) : null
    if (free < 1 && !than) { Object.assign(s,{vain:0,set:true}); return [-1] }
    // Before any of them knows of the squad they are simply there, as ever;
    // and when it is set down in the midst of them, having fallen perhaps.
    const calm = !c.alert && c.team < 0 || !s.set, found = calm ? [next[0]] : opening(s,c,all,far,next)
    if (calm) s.hush = 0
    // He goes only once the other has a place to come to, or the two would be
    // put up and taken off in turn.
    if (than && found[0] >= 0) foes.dismiss(than)
    return found
  }
  // Which of those due may come while the squad looks on, and where.
  function opening(s, c, all, far, next) {
    // Those of a team much farther off only when the nearer cannot for a while.
    const near = next.filter(k => far[all[k].team] <= s.claim+(s.vain > 1 ? Infinity : NEARER))
    // Two places at a time are looked at, each time the next two.
    for (let n = 0; n < Math.min(2,near.length); n++) {
      const k = near[(s.look = (s.look ?? -1)+1)%near.length], w = all[k]
      if (crew.off(w.x,w.z) > OPEN) { s.vain = 0; return [k] }
      const at = beside(w)
      if (!seen(at,c)) { s.vain = 0; return [k,at] }
    }
    // His place lies open: from somewhere about it that does not, or in from
    // the streets round it; at long last from as far off as there is. Up on a
    // tower he can only be put there: those on the ground go before him.
    const k = near.find(k => !all[k].high) ?? near[0], w = all[k], turn = Math.random()*6.283, r = 5+Math.random()*(9+s.vain), x = w.x+Math.cos(turn)*r, z = w.z+Math.sin(turn)*r
    if (!w.high && room(x,z) && within(site(c),x,z,0) && !seen({x,z},c)) { s.vain = 0; return [k,{...w,x,z}] }
    s.vain += .2
    const from = s.vain > 1.5 && !w.high && foes.gate?.(ctx.camera,true)
    if (from) { s.vain = 0; return [k,{...w,x:from.x,z:from.z}] }
    if (s.vain < 14) return [-1]
    s.vain = 0
    return [near.reduce((a,b) => crew.off(all[b].x,all[b].z) > crew.off(all[a].x,all[a].z) ? b : a)]
  }
  // Those in thick armour, against a squad: one for every eight of a post, each
  // the first on the ground of another team, of three at the least and without
  // the commander.
  function thickset(c, all, k) {
    if (!(forSquad('heavy',strength(crew)) > 0)) return false
    const chief = all[chiefOf(site(c))]?.team, none = absent(c), first = new Map(), size = new Map()
    for (const [n,w] of all.entries()) if (!none.has(n) && !w.high && w.team !== chief) { if (!first.has(w.team)) first.set(w.team,n); size.set(w.team,(size.get(w.team) ?? 0)+1) }
    return [...first].filter(([team]) => size.get(team) > 2).slice(0,Math.max(1,all.length-none.size >> 3)).some(([,n]) => n === k)
  }
  // Room for a man there. They are put up from farther off than the ground
  // about the player is known (ground.js): there, what is built has to do.
  const around = []
  function room(x, z) {
    const i = Math.floor(x), j = Math.floor(z)
    if (ground.known?.(i,j) ?? true) return ground.open(i,j)
    return !motor.geo?.query(x-.5,z-.5,x+.5,z+.5,around,FLOOR+.1,FLOOR+1.75).some(s => s.player !== false && motor.geo.overlap(s,x,z,.45))
  }
  // The more of them stand about those whose places are planned.
  function beside(w) {
    for (let k = 0; w.more && ground.settle && k < 12; k++) {
      const a = w.more*2.4+k*1.3, r = 3+.2*k, x = w.x+Math.cos(a)*r, z = w.z+Math.sin(a)*r
      if (room(x,z) && foes.men.every(m => !m.on || m.dead || Math.hypot(m.march.position.x-x,m.march.position.z-z) > 2.6)) return {...w,x,z}
    }
    // Where there is little room, closer.
    for (let k = 0; w.more && ground.settle && k < 12; k++) {
      const a = w.more*2.4+k*1.3, r = 1.7+.15*k, x = w.x+Math.cos(a)*r, z = w.z+Math.sin(a)*r
      if (room(x,z) && foes.men.every(m => !m.on || m.dead || Math.hypot(m.march.position.x-x,m.march.position.z-z) > 1.2)) return {...w,x,z}
    }
    return w
  }
  // One team of them at a time has the player: the nearest, once no one else
  // is after him, or the one he fires on. The rest stand their watch.
  function rouse(c, dt, here, far) {
    const all = watches.get(c.id), team = m => all[m.post].team, left = k => all.some((w,n) => w.team === k && !c.down.includes(n))
    c.lull = Math.max(0,c.lull-dt)
    if (c.team >= 0 && (!left(c.team) || far[c.team] > GONE)) c.team = -1
    const hit = here.find(m => m.stung && team(m) !== c.team)
    // Not while that would make more than one team of them at him.
    const more = hit ? foes.hunters+squads.reduce((n,s) => n+s.n,0)+here.filter(m => team(m) === team(hit)).length : 0
    if (hit && more <= Math.max(teamOf(crew.list.length),all.filter(w => w.team === team(hit) && !w.more).length) && (c.team < 0 || !here.some(m => team(m) === c.team && m.seen))) c.team = team(hit)
    stir(c,dt,here,far,team,left)
    if (c.team < 0) {
      const next = far.reduce((a,d,k) => left(k) && (a < 0 || d < far[a]) ? k : a,-1)
      if (next >= 0 && !camps.busy && !foes.hunters && far[next] < WAKE*dimly(c) && (c.lull <= 0 || far[next] < CLOSE)) c.team = next
    }
    const next = c.team < 0 ? far.reduce((a,d,k) => left(k) && (a < 0 || d < far[a]) ? k : a,-1) : c.team
    c.few = all.filter((w,n) => w.team === next && !c.down.includes(n)).length
    // Another team, with him right before it, does not look on.
    if (c.team >= 0 || camps.busy || foes.hunters) for (const m of here) if (m.calm && m.seen && !m.high && m.away < BESIDE) woken.add(c.id+team(m))
    for (const m of here) { m.calm = team(m) !== c.team && !woken.has(c.id+team(m)); m.stung = false }
    if (!c.alert && c.team >= 0 && here.some(m => !m.calm && m.aware > .5)) { c.alert = true; on('spotted',c) }
  }
  // In the dark (blackout.js) they are half as soon aware of him.
  const dimly = c => 1-.5*(foes.gloom?.(c.x,c.z) ?? 0)
  // No one stands and looks on while he is shot at, or for long while his
  // own are: how many fire at a time is settled elsewhere (battle.js).
  function stir(c, dt, here, far, team, left) {
    c.heat = c.team >= 0 ? (c.heat ?? 0)+dt : 0
    for (const m of here) if (m.stung) woken.add(c.id+team(m))
    for (const [k,d] of far.entries()) {
      if (c.heat > STIR && d < HEARD*dimly(c) && left(k)) woken.add(c.id+k)
      if (d > GONE || !left(k)) woken.delete(c.id+k)
    }
  }
  function step(dt, down) {
    clock += dt
    if (camps.following) return shown(dt,down)
    if (plan === NOWHERE && crew.off(about.x,about.z) < about.within && (loading += dt) > LOADS) plan = createPlan(motor.geo,motor.feet,about,about.half)
    plan.step()
    for (const s of squads) march(s,dt)
    squads = squads.filter(s => s.n > 0)
    posts[0].time.value += dt
    let inside = camps.at = null
    for (const [k,c] of list.entries()) {
      posts[k].hold(c.owner === 'mine',dt)
      watch(c,dt)
      inside = here(c,down) ?? inside
      if (c.owner !== 'foe') continue
      if (c.chief >= 0 && !foes.men.some(m => m.name === c.chief && m.on && !m.dead)) c.chief = -1
      const s = site(c), up = crew.up(), about = up.some(o => within(s,o.position.x,o.position.z,2) && Math.abs(o.position.y-FLOOR) < 6)
      c.held = about && foes.men.some(m => m.on && !m.dead && Math.hypot(m.march.position.x-c.x,m.march.position.z-c.z) < c.r+7)
      tend(s,c,dt,up,camps.busy,(name,more) => on(name,c,more))
      c.share = progress(s,c)
      if (over(s,c) && c.rushed && camps.busy) c.held = true
      // It is theirs once all is done, no guard is left, and one of them is in it.
      if (c.guards || !about || c.held || !over(s,c)) continue
      c.owner = 'mine'
      c.share = 1
      c.men = c.guards = 0
      on('taken',c)
    }
    return inside
  }
  // At a machine that is only told how the posts stand.
  function shown(dt, down) {
    posts[0].time.value += dt
    let inside = camps.at = null
    for (const [k,c] of list.entries()) {
      posts[k].hold(c.owner === 'mine',dt)
      inside = here(c,down) ?? inside
      if (c.timer > 0) c.timer = Math.max(.01,c.timer-dt)
    }
    return inside
  }
  // Whether the player here is at the heart of one; `at` is the enemy's that
  // he is anywhere in.
  function here(c, down) {
    if (down || Math.abs(p.y-FLOOR) > 6) return null
    if (c.owner === 'foe' && within(site(c),p.x,p.z,2)) camps.at = c
    return mine(c) < c.r && Math.abs(p.y-FLOOR) < 3 ? c : null
  }
  // A round of the player's in one of its things, `power` against the first
  // rifle's; or a blast near by. Elsewhere than at the lead it is only told.
  function hit(at, power = 1) {
    for (const c of active()) {
      const k = Math.hypot(at.x-c.x,at.z-c.z) < 90 ? struck(site(c),c,at) : -1
      if (k < 0) continue
      if (camps.following) camps.told?.({p:[at.x,at.y,at.z],power})
      else wear(c,k,10*power/HP)
      return true
    }
    return false
  }
  function wear(c, k, share) {
    if (c.work[k] >= 1) return
    if ((c.work[k] += share) < 1) return
    c.work[k] = 1
    if (c.work.some(w => w < 1)) on('part',c,'radio')
  }
  function blast(at, size = 1) {
    if (camps.following) return
    for (const c of active()) {
      const t = site(c).tasks?.[c.step]
      if (t?.kind === 'radio') t.at.forEach(([x,z],k) => { const q = out(site(c),x,z), d = Math.hypot(at.x-q.x,at.y-FLOOR-(site(c).y ?? 0)-.8,at.z-q.z)/size; if (d < 8) wear(c,k,d < 5 ? 1 : .4) })
    }
  }
  const TOLD = ['owner','men','guards','team','few','teams','share','alert','bare','held','step','work','timer','doing','card','chief']
  const cut = v => Math.round(v*1000)/1000
  const pack = () => ({round,list:list.map(c => TOLD.map(k => k === 'share' || k === 'timer' ? cut(c[k]) : k === 'work' ? c.work.map(cut) : c[k] ?? 0)),
    squads:squads.filter(s => s.known > 0).map(s => [s.n,Math.round(s.seen.x),Math.round(s.seen.z),Math.round(s.known*10)/10])})
  function follow(told) {
    round = told.round
    told.list.forEach((l,k) => list[k] && TOLD.forEach((name,n) => { list[k][name] = l[n] }))
    squads = told.squads.map(([n,x,z,known]) => ({n,seen:{x,z},known}))
  }
  function killed(man) {
    const c = man.home
    // One who watches no post, but a place of the story's (story/stealth.js).
    if (c?.quiet) return c.quiet(man)
    if (!c || c.down.includes(man.post)) return
    const all = watches.get(c.id), {team} = all[man.post]
    c.down.push(man.post)
    if (man.post === chiefOf(site(c)) && c.step <= cardOf(site(c))) {
      const {x,z} = man.march.position
      c.card = [cut(x),cut(z)]
      on('chief',c)
    }
    c.guards = all.length-c.down.length
    if (all.some((w,k) => w.team === team && !c.down.includes(k))) return
    c.teams--
    c.team = -1
    c.lull = LULL
    if (c.guards) return on('team',c)
    c.bare = true
    on('bare',c)
  }
  // What the small map shows: the posts, and those of the enemy who have
  // been seen, where they were last.
  function marks() {
    const all = list.map(c => ({kind:'post',x:c.x,z:c.z,letter:c.letter,mine:c.owner === 'mine',share:c.share}))
    for (const s of squads) if (s.known > 0) for (let k = 0; k < s.n; k++)
      all.push({kind:'foe',x:s.seen.x+(k%2)*5-2.5,z:s.seen.z+(k >> 1)*5-2.5,alpha:s.known})
    for (const m of foes.men) if (m.on && !m.dead && m.known > 0) all.push({kind:'foe',x:m.place.x,z:m.place.z,alpha:m.known})
    return all
  }
  // What is asked at one of them, how far it is, and where that is.
  const target = c => {
    const all = watches.get(c.id), next = c.team >= 0 ? c.team : patches.get(c.id).reduce((a,s,k) => all.some((w,n) => w.team === k && !c.down.includes(n)) && (a < 0 || crew.off(s.x,s.z) < crew.off(patches.get(c.id)[a].x,patches.get(c.id)[a].z)) ? k : a,-1)
    return aim(site(c),c,p,all,patches.get(c.id)[next] ?? c)
  }
  const camps = {following:false,
    // How bright one's lamps are, 0 to 1.
    light(id, v) { const k = list.findIndex(c => c.id === id); if (k >= 0) posts[k].light(v) },
    told:null,at:null,hit,blast,target,site,ask:c => ask(site(c),c),doing:c => doing(site(c),c),commander:man => list.some(c => c.chief >= 0 && c.chief === man.name),pack,follow,list,step,send,killed,marks,reset,regroup,nearest,active,
    // Set while others are on their way to the player (battle.js): the guards
    // leave him to them.
    busy:false,
    // Where the last squad to set out is, or was seen.
    latest:() => squads.length ? {x:squads.at(-1).x,z:squads.at(-1).z} : null,
    get round() { return round },
    // Whether some post's guards have the player now.
    get engaged() { return list.some(c => c.team >= 0) || woken.size > 0 },
    get marching() { return squads.reduce((n,s) => n+s.n,0) },
    // Where one who falls comes back: the post's front, facing the street.
    start(c) { const at = out(site(c),0,1.7); return {position:[at.x,FLOOR+(site(c).y ?? 0)+.02,at.z],yaw:c.yaw+Math.PI,pitch:.04} }}
  return camps
}
