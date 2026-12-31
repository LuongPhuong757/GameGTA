// Teams of the enemy who walk the streets, and those who stand over people
// they have taken, on short rounds about them (rounds.js). Neither knows of
// the player till one of them sees or hears enough (story/stealth.js, notice);
// then the whole team is after him.
// Walkers follow him where he goes; out of their sight for a while, they
// search about where they saw him last, rifles up, and then take up their
// round again. One team at a time: while others fight him they hold off.
//
// A beat of the story asks for them: `patrol`: how many teams are about on
// the way to its place, of `size` men each, all at once or, `inTurn`, the next
// only when the last is down; `captors`: how many stand round it;
// `sides`: where a team waits at the kerb, [x, z], for who drives by: they
// have been told of him, and fire as soon as he is near. `bar`: {name, n,
// shields, at: [x, z, y]}, those who stand in one of the ways there, and need
// not be put down. `groups`: several who hold one place together, each done
// with by itself, and what is done with stays so after a fall: [{told, round}],
// from the outermost to the one beside those who are held. One with a `round`,
// [[x, z], ...], goes about on that and comes after whom it finds; the last is
// in the house; any other keeps its doors. Those who keep a place stay by it
// till they know of him; then half of them go out after him (hunt.js, seekers).
//
// `visit`: {name, ends: [[x, z, share], ...], yaw, away: [x, z], told}: one
// team that goes from house to house: they stand at the first of `ends`, facing
// `yaw`, and go on to each of the others once so much of the beat's time is
// gone. The beats that name the same one share it. They are as good as
// `cleared` when down, and else walk off to `away` once the last of these is over.
// `glance`: they look to both sides as they go, by so much; `low`: how much of
// the usual they make of one who is crouched.
// Or, in place of the clock, `legs`: [{id, on: [x, z], way, near, from}, ...], a street
// they go up and down at a trot, by one door after another ('hide', director.js):
// for the first that is not done with yet they stand at z `from`, and come by,
// `way` 1 to the south and -1 to the north, once someone is as `near` to it as that. `passed` tells
// when all of them are by. Nobody is seen who stands in an open door (refuge.js).
//
// Those who hold a place that is locked up (story/locks.js) are there before
// any beat asks for them, `ahead`: [{place, at: {x, y, z, ...}, captors or
// groups, shields, wait: not just yet}], as soon as the squad comes that way, and not before its
// eyes. Whom it has shot stays down, also if it goes off and comes back. One
// of those outside is their leader (roles.js, captain).
import {TEAM,aboutOf,forSquad,nextOf,teamOf} from './growth.js'
import {berths,room} from './few.js'
import {createCrew,strength} from '../squad/crew.js'
import {notice} from './story/stealth.js'
import {keepers,posts,strollers} from './story/houses.js'
import {sheltered} from './story/refuge.js'
import {LAST,seekers} from './hunt.js'

// Seconds out of sight till they search, how long and how far about; how far
// off they are dropped; how near captors are put there; how far a shot is
// heard; and from which doubt one goes to look.
export const LOSE = 4.5, SEARCH = 20, ROUND = 13
// How long those of a place look for him who has got away before they go back
// to it: the many of them, and the last one or two; and those who only hold it.
export const SEEK = 45, AVENGE = 110, HOLD = 14
const CLOSE = 12, BESIDE = 24, GONE = 150, NEAR = 92, SHOT = 62, WONDER = .4, LOOK = 1.6, AFAR = 60
// How near they are at last put in place though it is in sight, and how long
// that is waited for while the squad is farther off than FAIR, or nearer; how far off one
// of those before a house may give way to another, and how near they are put.
const CALL = 140
const PLAIN = 30, FAIR = 52, PATIENT = 4, LONGER = 12, FIELD = 112, ASIDE = 44, HERE = 70, WITHIN = 46

// From door to door: how far beyond one of them they are by; from how far
// off they turn back at the sound of a door; how far from anyone they are put
// there; how long nobody at all may be about; and how long it takes them by an
// open door at the very most.
const BY = 10, CREAK = 18, OFF = 34, NOBODY = 12, PAST = 40

export function createPatrols({foes, ground, motor, camera = null, crew = createCrew({motor,player:{down:false},ground}), battle, camps = null, say, wrecks = null, skill = .8, rooms = []}) {
  const teams = [], spent = new Set(), cleared = new Set()
  // Of a place's men, who are down by now; and when it is looked at again.
  const lost = new Map(), tries = new Map()
  let ahead_ = []
  let at = -2, wait = 0, clock = 0, last = null, turn = 0, none = 0
  // Teams that had met him and were not all down when he fell: he meets them
  // again, whole, though the story has gone on to another beat since.
  let owed = []
  const fired = () => crew.list.reduce((n,c) => n+(c.shots || 0),0)
  let shots = fired(), bangs = wrecks?.bangs ?? 0
  const alive = t => t.men.filter(m => m.on && !m.dead && m.home === t.home)
  const tell = (head, line = '', cue = null, time = 2.6) => { const news = {head,line,time}; battle.news = news; if (cue) say(cue); battle.told?.({news,...cue && {cue}}) }

  function post(t, k, p, role, at = p) {
    const man = foes.enlist(at,skill,{home:t.home,plate:k < (t.shields ?? 0) && !role,...role && {role},...p.patch && {patch:p.patch}})
    if (!man) return null
    Object.assign(man,{range:14,known:0,slot:k,wait:k*.2,yaw:p.yaw ?? man.yaw,...p.round && {round:p.round},bound:!!p.stays,within:!!t.box && p.x > t.box[0] && p.x < t.box[2] && p.z > t.box[1] && p.z < t.box[3]})
    t.men.push(man)
    return man
  }
  /* Against a squad not all of a team stand there at once (growth.js, `stands`):
     as one falls another comes, to his own place if no one sees it, or else from
     out of sight. It is done with once all of them are down, as ever. */
  const many = () => battle.duel ? 1 : strength(crew)
  function relieve(t, dt) {
    if (!t.yet.length || t.over) return
    const chased = t.mode === 'chase', full = chased ? room(foes,many()) < 1 || berths(foes,many(),'house') < 1 : berths(foes,many()) < 1 || alive(t).length >= t.most
    if (full) { t.due = nextOf(many()); return }
    if ((t.due -= dt) > 0 || !ground.ready) return
    t.due = .25
    const [k,p,role] = t.yet[0], own = !!t.place && camera && foes.watched && !foes.watched(p.x,ground.height(p.x,p.z),p.z,camera) && crew.off(p.x,p.z) > 6
    const at = own ? p : ++t.vain > 6 ? foes.gate(camera ?? {position:motor.position,quaternion:{x:0,y:0,z:0,w:1}},t.vain < 70) : null, man = at && post(t,k,p,role,{...p,x:at.x,z:at.z})
    if (!man) return
    t.yet.shift()
    Object.assign(t,{vain:0,due:nextOf(many())})
    if (chased) Object.assign(man,{calm:false,halt:false,wait:0,aware:.2,fresh:4})
    // To his post on foot, if he has no round to walk.
    else if (!own && t.place && !p.round) man.way = ground.route(at.x,at.z,p.x,p.z,7000)
  }
  function raise(places, more) {
    const gone = lost.get(more.place)
    const t = {men:[],n:gone ? places.filter((p,k) => !gone.has(k)).length : places.length,all:places.length,mode:'walk',way:null,next:0,ends:[],seen:0,t:0,doubt:new Map(),beat:at,yet:[],due:0,vain:0,...more}
    t.home = {x:places[0].x,z:places[0].z,r:t.place ? 7 : ROUND,yaw:places[0].yaw ?? 0,down:[],chase:false,quiet:man => fell(t,man)}
    t.home.killed = t.home.quiet
    // Against a squad the last of a whole team is in thick armour (roles.js).
    const thick = forSquad('heavy',strength(crew)) && !battle.duel && places.length > 4 && !places.some(p => p.role) ? places.length-1 : -1
    const n = many(), most = t.most = n < 2 ? Infinity : Math.max(3,Math.min(aboutOf(n,foes.fewer ?? 0),t.share ?? Infinity,berths(foes,n)))
    for (const [k,p] of places.entries()) {
      if (gone?.has(k)) continue
      const role = p.role ?? (k === thick ? 'heavy' : null)
      if (t.men.length >= most) { t.yet.push([k,p,role]); continue }
      if (!post(t,k,p,role)) t.n--
    }
    if (!t.men.length) {
      // There was room for fewer than the last time, and each of those is down
      // already: then so is the place.
      if (gone && t.place && places.every((_,k) => gone.has(k))) over(t)
      return null
    }
    teams.push(t)
    return t
  }
  // Those round a place go about it, one of them always close by; in a fight
  // too it is the place they hold, and not where one of them stands.
  function guard(t, {x, z}) { if (t) Object.assign(t.home,{x,z,r:8,rounds:{r:8,stay:3.6,at:{x,z}},band:t.men.some(m => m.bound) ? {x,z,r:8} : null}); return t }
  function fell(t, man) {
    t.n--
    if (t.place && man?.slot !== undefined) { if (!lost.has(t.place)) lost.set(t.place,new Set()); lost.get(t.place).add(man.slot) }
    if (t.n > 0) return
    teams.splice(teams.indexOf(t),1)
    over(t)
  }
  function over(t) {
    if (t.of) {
      cleared.add(t.place)
      const left = t.all.filter(name => !cleared.has(name)).length
      if (!left) cleared.add(t.of)
      tell(t.told ?? 'Đã hạ một tốp canh',left ? 'Còn '+left+' tốp nữa' : 'Hết lính canh','rest')
    }
    else if (t.visit) { cleared.add(t.visit.name); tell(t.visit.told ?? 'Đã hạ tốp tuần tra','','rest') }
    else if (t.place) { cleared.add(t.place); tell('Đã hạ bọn canh giữ','','rest') }
    else tell('Đã hạ tốp tuần tra','','rest')
  }
  // Whom he has yet to meet again, he being shot down now. The men themselves
  // may have been taken off the field already.
  const left = () => teams.filter(t => !t.place && !t.visit && !t.over && t.n > 0 && (t.owed || t.mode !== 'walk' || t.met || t.n < t.all)).map(t => t.owed ?? {n:t.all,shields:t.shields,beat:t.beat})
  const drop = t => { for (const m of alive(t)) foes.dismiss(m); teams.splice(teams.indexOf(t),1) }

  // ---- where they walk --------------------------------------------------
  // Some way on towards `goal`, by the streets he would take: straight at it
  // there are houses in between.
  let road = null
  function ahead(goal) {
    const p = motor.position
    // Looked for again only once he has gone on, or it is for elsewhere.
    if (!road || road.goal !== goal || Math.hypot(road.x-p.x,road.z-p.z) > 8) road = {x:p.x,z:p.z,goal,to:further(goal)}
    return road.to
  }
  function further(goal) {
    const p = motor.position, dx = goal.x-p.x, dz = goal.z-p.z, l = Math.hypot(dx,dz) || 1
    // The goal itself may be too far to look for, and what lies in line with
    // it on the way there in a canal or a house.
    let way = null
    for (const far of [95,60,45]) if (!way) { const near = Math.min(1,far/l); way = (far < 95 || l <= 95) && ground.route(p.x,p.z,p.x+dx*near,p.z+dz*near,9000) }
    if (!way) { const far = Math.min(34,l*.5); return [p.x+dx/l*far,p.z+dz/l*far] }
    let all = 0, x = p.x, z = p.z
    for (let k = 0; k < way.length; k += 2) all += Math.hypot(way[k]-(way[k-2] ?? p.x),way[k+1]-(way[k-1] ?? p.z))
    let left = Math.min(34,all*.5)
    for (let k = 0; k < way.length; k += 2) {
      const step = Math.hypot(way[k]-x,way[k+1]-z)
      if (step >= left) return [x+(way[k]-x)*left/(step || 1),z+(way[k+1]-z)*left/(step || 1)]
      left -= step; x = way[k]; z = way[k+1]
    }
    return [x,z]
  }
  // As many as are after a squad of this size; `own`: of a beat whose teams
  // are not the usual ones.
  const size = (own = TEAM) => Math.min(8,Math.round(own*teamOf(crew.list.length)/TEAM))
  // Between a place out of sight and one across the player's way.
  function walkers(goal, shields, n = size()) {
    const from = foes.gate(camera ?? {position:motor.position,quaternion:{x:0,y:0,z:0,w:1}},true)
    if (!from || crew.off(from.x,from.z) < 30) return
    const [x,z] = ahead(goal ?? from)
    let to = null
    for (let k = 0; k < 4 && !to; k++) to = ground.settle(x+(Math.random()-.5)*8,z+(Math.random()-.5)*8)
    if (!to || Math.hypot(to[0]-from.x,to[1]-from.z) < 18) return
    const way = ground.route(from.x,from.z,to[0]+.5,to[1]+.5,7000)
    if (!way) return
    const places = [{x:from.x,z:from.z}]
    for (let k = 0; k < 32 && places.length < n; k++) {
      const a = k*2.1, r = 3+k*.16, s = ground.settle(from.x+Math.cos(a)*r,from.z+Math.sin(a)*r)
      if (s && places.every(q => Math.hypot(q.x-s[0]-.5,q.z-s[1]-.5) > 2.6)) places.push({x:s[0]+.5,z:s[1]+.5})
    }
    return raise(places,{ends:[[to[0]+.5,to[1]+.5],[from.x,from.z]],shields})
  }
  // Those who go from house to house by the clock.
  let whole = 0
  const due = (v, now) => v.legs?.find(l => !now.broken[l.id])
  function visitors(v, shields, n, now) {
    const leg = due(v,now), first = v.legs ? [v.ends[0][0],leg?.from ?? v.away[1]] : v.ends[0], [x,z] = v.legs && crew.off(...first) < OFF ? v.away : first, places = Array.from({length:n},(_,k) => ({x:x-(k%2)*2.2,z:z+Math.floor(k/2)*2.4,yaw:v.yaw}))
    if (plain(v.name,places)) return null
    yieldTo(n)
    return raise(places,{visit:v,ends:v.ends.map(([x,z]) => [x,z]),shields})
  }
  // Up and down before the doors, and by each of them once someone is at it.
  function pass(t, now, beat) {
    const {visit:v} = t, men = alive(t), leg = t.off ? null : due(v,now), at = m => m.march.position.z, far = m => (at(m)-leg.on[1])*leg.way
    if (!men.length) return
    if (t.leg !== leg?.id) Object.assign(t,{leg:leg?.id,going:false,past:null})
    if (leg && !t.going && beat?.kind === 'hide') t.going = now.door ? men.every(m => far(m) < -CREAK) : Math.abs(at(men[0])-leg.from) < 3 && crew.off(...leg.on) < leg.near
    if (!t.going || !now.door) t.went = clock
    // One of them caught on something must not keep anybody in there for ever.
    if (leg && t.going && (men.every(m => far(m) > BY) || clock-t.went > PAST)) t.past = leg.id
    const x = leg ? v.ends[0][0] : v.away[0], z = leg ? t.going ? leg.on[1]+leg.way*(BY+8) : leg.from : v.away[1]
    if (t.aim !== z) { t.aim = z; for (const m of men) m.way = null }
    for (const [k,m] of men.entries()) {
      const q = m.march.position, u = x-(k%2)*2.2, w = z+Math.floor(k/2)*2.4
      m.trot = true
      if (Math.hypot(u-q.x,w-q.z) > 1.5) { if (!m.way && !m.halt && m.wait <= 0) m.way = ground.route(q.x,q.z,u,w,7000) ?? [u,w] }
      else if (!m.halt && !m.way) m.turn = v.yaw
    }
  }
  function rounds(t, now, beat) {
    if (t.visit.legs) return pass(t,now,beat)
    const {visit:v} = t, men = alive(t), lead = men[0]
    if (!lead) return
    whole = Math.max(whole,now.limit ?? 0)
    const gone = whole ? 1-now.limit/whole : 0
    if (!t.off) t.next = v.ends.reduce((last,e,k) => gone >= (e[2] ?? 0) ? k : last,0)
    const [x,z] = t.off ? v.away : v.ends[t.next]
    for (const [k,m] of men.entries()) {
      const q = m.march.position, u = x-(k%2)*2.2, w = z+Math.floor(k/2)*2.4, d = Math.hypot(u-q.x,w-q.z)
      // So far off no streets are known; theirs is open and straight.
      if (d > 1.5) { if (!m.way && !m.halt && m.wait <= 0) m.way = ground.route(q.x,q.z,u,w,7000) ?? [u,w] }
      else if (!m.halt && !m.way) m.turn = v.yaw
    }
  }
  // In a row at the kerb, between the parked cars, once he is on his way there.
  const AHEAD = 105, HAIL = 58
  function kerb([x, z], shields, n) {
    const places = Array.from({length:n},(_,k) => ({x:x+(k-(n-1)/2)*2.4,z}))
    return raise(places,{ends:[[x,z]],side:true,shields})
  }
  // There are only so many men: those who watch a post far from the squad, and
  // know nothing of it, make room (camps.js puts them back when there is some).
  // So do those in the rooms of a house he is not at (quarters.js), and then
  // those before one, the farthest first.
  // Against a squad they do so too where more would stand about than are to.
  function yieldTo(n) {
    const over = many() < 2 ? 0 : Math.min(n,aboutOf(many(),foes.fewer ?? 0))-berths(foes,many())
    const spare = foes.men.filter(m => (!m.on || m.dead) && !m.kept).length, off = m => crew.off(m.march.position.x,m.march.position.z)
    for (const m of foes.men.filter(m => m.on && !m.dead && (m.camp && off(m) > AFAR || m.home?.lends && off(m) > ASIDE) && m.calm && !m.seen).sort((a,b) => off(b)-off(a)).slice(0,Math.max(0,n-spare,over))) foes.dismiss(m)
    const away = t => { const m = alive(t)[0]?.march.position; return m ? crew.off(m.x,m.z) : 0 }
    const others = teams.filter(t => t.led && t.mode === 'walk' && away(t) > ASIDE && !alive(t).some(m => m.seen)).sort((a,b) => away(b)-away(a))
    while (others.length && foes.men.filter(m => (!m.on || m.dead) && !m.kept).length < n) drop(others.shift())
  }
  // Round a place, their backs to it; or in the house where it is, one by those
  // who are held, one or two round it outside, the rest from room to room.
  function captors(place, name, n, shields, led = false) {
    const house = place.house && rooms.find(r => r.plan === place.house)
    if (house) {
      const all = posts(house,place.cell,n,ground)
      if (!all || all.length < Math.min(n,3) || plain(name,all)) return null
      yieldTo(all.length)
      return raise(all,{place:name,shields,box:house.box})
    }
    const places = []
    for (let k = 0; k < 60 && places.length < n; k++) {
      const a = k*2.4+.6, r = 2.8+k*.09, x = Math.floor(place.x+Math.cos(a)*r), z = Math.floor(place.z+Math.sin(a)*r)
      if (!ground.open(x,z) || Math.abs(ground.height(x+.5,z+.5)-place.y) > .8 || places.some(q => Math.hypot(q.x-x-.5,q.z-z-.5) < 2)) continue
      places.push({x:x+.5,z:z+.5,yaw:Math.atan2(-(x+.5-place.x),-(z+.5-place.z))})
    }
    if (places.length < Math.min(n,3) || led && plain(name,places)) return null
    // The one who leads them has no shield.
    if (led) places[Math.min(shields ?? 0,places.length-1)].role = 'captain'
    if (led) yieldTo(places.length)
    return raise(places,{place:name,shields,led})
  }
  // Whether the squad would see them come out of nothing: then a little later,
  // but not for ever.
  function plain(name, places) {
    if (!foes.watched || !camera) return false
    const p = places[0], d = crew.off(p.x,p.z), s = tries.get(name) ?? {since:clock,next:0}, seen = ({x, z}) => foes.watched(x,ground.height(x,z),z,camera)
    tries.set(name,s)
    // One on his round may as well begin it where nobody looks.
    for (const p of places) if (p.round?.length > 1 && seen(p)) {
      const k = p.round.findIndex(([x,z]) => !seen({x,z}) && places.every(o => o === p || Math.hypot(o.x-x,o.z-z) > 2)), [x,z] = p.round[k] ?? []
      if (k < 1) continue
      if (p.patch && p.patch.x === p.x && p.patch.z === p.z) p.patch = {...p.patch,x,z}
      p.round = [...p.round.slice(k),...p.round.slice(0,k)]
      const [u,v] = p.round[1]
      Object.assign(p,{x,z,yaw:Math.atan2(x-u,z-v)})
    }
    if (d < PLAIN || clock-s.since > (d > FAIR ? PATIENT : LONGER) || !places.some(seen)) { tries.delete(name); return false }
    s.next = clock+.4
    return true
  }
  const later = name => (tries.get(name)?.next ?? 0) > clock
  // Several who hold one place: each of the usual size, but no more in all
  // than there are bodies for; then the outer ones are fewer.
  function hold(place, {place:of, groups, shields}, spare = 0) {
    const house = rooms.find(r => r.plan === place.house), all = groups.map((g,k) => of+' '+k), n = size(), most = (foes.men.length || Infinity)-spare
    const outer = groups.length > 1 ? Math.min(n,Math.floor((most-n)/(groups.length-1))) : n
    for (const [k,g] of groups.entries()) {
      const name = all[k], last = k === groups.length-1
      if (cleared.has(name) || teams.some(t => t.place === name) || later(name)) continue
      // Those within are behind walls: they need not be there from so far off.
      if (spare && last && groups.length > 1 && crew.off(place.x,place.z) > WITHIN) continue
      const at = g.round ? strollers(g.round,outer,ground) : !house ? null : last ? posts(house,place.cell,n,ground,true) : keepers(house,outer,ground)
      if (!at?.length || plain(name,at)) continue
      yieldTo(at.length)
      const t = raise(at,{place:name,box:house?.box,of,all,told:g.told,roams:!!g.round,...last && {shields},...groups.length > 1 && {share:Math.max(3,Math.floor(forSquad('stands',many())/groups.length))}})
      // Those of one house hold it together; who goes about a square follows.
      if (t && !g.round) { guard(t,place); t.home.band = {x:place.x,z:place.z,r:8} }
    }
  }

  // ---- what they do -----------------------------------------------------
  const busy = () => battle.state === 'fight' || battle.state === 'gap' || !!camps?.engaged || !!battle.indoors || !!battle.guards?.engaged
  function rouse(t, where, hit = false) {
    // No more at him than one team; but who is shot at fights, and who has him
    // right before him (watch): nobody looks on while he walks by.
    if (!hit && (busy() || teams.some(o => o !== t && o.mode === 'chase'))) return false
    const again = t.mode === 'search'
    t.mode = 'chase'
    t.t = 0
    t.home.chase = !t.place || !!t.roams
    t.home.sends = !!t.place && !t.roams
    const him = crew.nearest(where.x,where.z)
    if (t.home.sends && him) foes.traces?.mark(him,hit ? 3 : 0)
    // Lost again, they begin with that door anew.
    t.going = false
    t.aim = null
    if (t.home.chase) Object.assign(t.home,{x:where.x,z:where.z})
    for (const m of alive(t)) Object.assign(m,{calm:false,halt:false,turn:null,aim:false,way:null,wait:0,trot:false,aware:Math.max(m.aware ?? 0,.2)})
    if (!again) tell('Bị phát hiện',t.place ? 'Hạ bọn canh giữ' : 'Hạ cả tốp, hoặc chạy khỏi tầm mắt chúng','wave')
    return true
  }
  function chase(t, dt, loud) {
    const men = alive(t), eyes = men.filter(m => m.seen)
    if (!men.length && t.yet.length) return
    if (t.home.sends) seekers(men,t.last ?? t.home,t.yet.length)
    if (eyes.length) {
      const p = (eyes[0].prey ?? crew.nearest(eyes[0].march.position.x,eyes[0].march.position.z)).position
      t.last = {x:p.x,z:p.z}
      t.t = 0
      if (!t.place || t.roams) Object.assign(t.home,t.last)
      return
    }
    t.t += dt
    // He goes on firing: they know where to go.
    if (loud && t.home.sends && men.some(m => crew.off(m.march.position.x,m.march.position.z) < SHOT)) t.t = 0
    if (t.place) { if (t.t > (!men.some(m => m.out) ? HOLD : men.length+t.yet.length > LAST ? SEEK : AVENGE)) settle(t) } else if (t.t > LOSE) { t.mode = 'search'; t.t = 0; t.doubt.clear(); for (const m of men) Object.assign(m,{way:null,wait:Math.random()}); tell('Chúng mất dấu bạn','Chúng đang lục soát quanh đây, đừng để bị thấy lại',null) }
  }
  function settle(t) {
    t.mode = 'walk'
    t.t = 0
    t.home.chase = t.home.sends = false
    t.way = null
    t.doubt.clear()
    for (const m of alive(t)) Object.assign(m,{calm:true,aim:false,halt:false,turn:null,way:null,stung:false,out:false})
  }
  function search(t, dt) {
    if ((t.t += dt) > SEARCH) return settle(t)
    for (const m of alive(t)) {
      m.calm = true
      m.aim = true
      if (m.way || (m.wait > 0)) continue
      const p = m.march.position, a = Math.random()*6.283, r = 2+Math.random()*10, to = ground.settle(t.home.x+Math.cos(a)*r,t.home.z+Math.sin(a)*r)
      m.way = to && ground.route(p.x,p.z,to[0]+.5,to[1]+.5,1200)
      m.wait = 1.2+Math.random()*1.4
    }
  }
  // On their round: the first of them leads, the rest come after him.
  function walk(t) {
    const men = alive(t), lead = men[0]
    if (!lead || t.place || t.side || t.visit) return
    const [x,z] = t.ends[t.next], p = lead.march.position
    if (Math.hypot(x-p.x,z-p.z) < 1.6) { t.next = (t.next+1)%t.ends.length; lead.wait = 2.5; lead.way = null; return }
    if (!lead.way && lead.wait <= 0 && turn%3 === 0) { lead.way = ground.route(p.x,p.z,x,z,7000); if (!lead.way) { lead.wait = 2; t.next = (t.next+1)%t.ends.length } }
    for (const [k,m] of men.entries()) {
      if (!k) continue
      const q = m.march.position, d = Math.hypot(p.x-q.x,p.z-q.z)
      if (d < .8+k*2.4) m.way = null
      else if (d > 1.6+k*2.5 && (!m.way || turn%20 === k)) m.way = ground.route(q.x,q.z,p.x,p.z,900)
    }
  }
  // How sure each is; whether the team goes for him.
  // Where a man looks who turns his head to both sides as he goes, by so much.
  function glance(m, q, by) {
    const p = m.march.position, off = Math.atan2(-(q.x-p.x),-(q.z-p.z))-m.yaw
    return m.yaw+Math.max(-by,Math.min(by,Math.atan2(Math.sin(off),Math.cos(off))))
  }
  function watch(t, dt, loud, now, beat) {
    for (const m of alive(t)) {
      const p = m.march.position, d = crew.off(p.x,p.z)
      let rate = 0, where = null
      for (const c of crew.up()) {
        const {position:q,velocity:v} = c
        if (sheltered(now,beat,q.x,q.z)) continue
        const n = notice({x:p.x,z:p.z,yaw:t.visit?.glance ? glance(m,q,t.visit.glance) : m.yaw},{x:q.x,z:q.z,speed:Math.hypot(v.x,v.z),car:!!c.car,stance:c.low?.stance ?? 0,dark:foes.gloom?.(q.x,q.z) ?? 0},m.seen && (m.prey ?? c) === c)*(t.mode === 'search' ? 1.8 : 1)*(c.low?.stance && t.visit?.low || 1)
        if (n > rate) { rate = n; where = {x:q.x,z:q.z} }
      }
      const s = t.doubt.get(m) ?? {v:0,calm:0,t:0,last:null}
      t.doubt.set(m,s)
      if (rate) { s.v = Math.min(1,s.v+rate*dt); s.calm = 1.6; s.last = where } else if ((s.calm -= dt) < 0) s.v = Math.max(0,s.v-.28*dt)
      if (m.stung || loud && d < SHOT) { const q = crew.nearest(p.x,p.z).position; s.v = 1; s.calm = 3; s.last = {x:q.x,z:q.z} }
      if (s.v >= 1) { if (rouse(t,s.last,m.stung || !!rate && Math.hypot(where.x-p.x,where.z-p.z) < (t.of && !t.roams ? CLOSE : BESIDE))) { t.last = s.last; return } s.v = .95 }
      const wonder = s.v >= WONDER
      s.t = wonder ? s.t+dt : 0
      m.halt = wonder && s.t < LOOK
      m.turn = m.halt && s.last ? Math.atan2(-(s.last.x-p.x),-(s.last.z-p.z)) : null
      // Still in doubt after a look, he goes to see for himself.
      if (wonder && s.t >= LOOK && !t.place && !m.way && s.last) m.way = ground.route(p.x,p.z,s.last.x,s.last.z,2400)
      if (m.stung) m.stung = false
    }
  }

  const shown = []
  function signs() {
    shown.length = 0
    for (const t of teams) for (const m of alive(t)) {
      const v = t.mode === 'chase' ? 0 : t.doubt.get(m)?.v ?? 0, sure = t.mode === 'chase' && t.t < .1 && clock-(t.since ?? clock) < 1.6
      if (v > .06 || sure) shown.push({name:m.name,at:m.march.position,share:sure ? 1 : v,sure})
    }
  }
  // Those of a place that is held, if it is time for them.
  function garrison(place, o, spare = 0) {
    if (!place || o.wait || cleared.has(o.place) || !ground.ready || crew.off(place.x,place.z) >= NEAR) return
    if (o.groups) return hold(place,o,spare)
    if (!o.captors || teams.some(t => t.place === o.place) || later(o.place) || spare && crew.off(place.x,place.z) > HERE) return
    const t = captors(place,o.place,o.captors+size()-TEAM+1,o.shields,!!o.led)
    // Not possible just now: soon again, but not at every step.
    if (!t && spare) tries.set(o.place,{since:tries.get(o.place)?.since ?? clock,next:clock+.4})
    guard(t,place)
  }
  const patrols = {teams,cleared,shown,
    // Which door those of that name are by; null for none yet, and undefined
    // while there is nobody at all to wait for.
    passed(name) { const t = teams.find(t => t.visit?.name === name); return t ? t.past ?? null : none > NOBODY ? undefined : null },
    get ahead() { return ahead_ },set ahead(list) { ahead_ = list },
    // The house they keep has been broken into: all of them are up, and those
    // who are outside come in after him.
    alarm(name) {
      for (const t of teams.filter(t => t.place === name || t.of === name)) {
        const m = alive(t)[0]?.march.position, q = m && crew.nearest(m.x,m.z).position
        if (!q) continue
        if (!t.men.some(m => m.bound)) t.roams = true
        rouse(t,{x:q.x,z:q.z},true)
        t.last = {x:q.x,z:q.z}
      }
    },
    // Something of theirs rang at (x, z) (story/traps.js): those on their round
    // within `r` of it come and look about there; who keeps a place only looks.
    // Nobody new: these are about already.
    stir(x, z, r) {
      for (const t of teams) {
        const men = alive(t), p = men[0]?.march.position
        if (!p || t.mode === 'chase' || t.over || t.side || Math.hypot(p.x-x,p.z-z) > r) continue
        if (t.place && !t.roams || t.visit) { for (const m of men) t.doubt.set(m,{v:Math.max(.7,t.doubt.get(m)?.v ?? 0),calm:2.5,t:0,last:{x,z}}); continue }
        t.mode = 'search'
        t.t = 0
        t.doubt.clear()
        Object.assign(t.home,{x,z})
        for (const m of men) Object.assign(m,{way:null,halt:false,turn:null,wait:Math.random()*.6})
      }
    },
    // One of the walking teams has him, or the captors.
    get engaged() { return teams.some(t => t.mode === 'chase') },
    // `now`: the story's; `beat`: what it is at; `place`: where that is.
    step(dt, now, beat, place) {
      if (patrols.following) return
      clock += dt; turn++
      const all = fired(), loud = all !== shots || (wrecks?.bangs ?? 0) !== bangs
      shots = all; bangs = wrecks?.bangs ?? 0
      if (now.at !== at) { at = now.at; wait = beat?.lines ? 5 : 1.5; whole = 0 }
      // Those the beat sends by itself are not sent twice.
      if (owed.length) owed = owed.filter(o => o.beat !== at || !beat?.patrol && !beat?.sides)
      // Those of a beat that is over go once no one can see them; captors
      // of a place still ahead stay.
      for (const t of [...teams]) {
        if (t.place && (t.place === beat?.bar?.name || ahead_.some(o => o.place === t.place || o.place === t.of))) t.beat = at
        const along = t.visit && beat?.visit?.name === t.visit.name
        if (along) { t.beat = at; t.visit = beat.visit }
        else if (t.visit && t.mode === 'walk') t.off = true
        const p = alive(t)[0]?.march.position ?? (t.yet.length ? t.last ?? t.home : null), d = p ? crew.off(p.x,p.z) : Infinity
        if (d > GONE && !along || t.place && d > FIELD && t.mode !== 'chase' || t.over && !alive(t).some(m => m.seen) || t.beat !== at && t.mode !== 'chase' && d > 42 && !alive(t).some(m => m.seen)) { if (t.owed && !t.over) owed.push(t.owed); if (!t.place && !t.side && !t.visit) spent.delete(t.key); drop(t) }
      }
      wait -= dt
      // Those of the beat itself, then those who are there whatever it is; of
      // these no more than leaves room for the men of the beat.
      const mine = beat?.captors || beat?.groups ? ahead_.find(o => o.place === beat.place) : null
      if (beat?.captors || beat?.groups) garrison(place,{...mine,...beat})
      for (const o of ahead_) if (o !== mine) garrison(o.at,o,8)
      const bar = beat?.bar
      if (bar && !cleared.has(bar.name) && !teams.some(t => t.place === bar.name) && ground.ready && crew.off(bar.at[0],bar.at[1]) < NEAR) guard(captors({x:bar.at[0],z:bar.at[1],y:bar.at[2]},bar.name,bar.n+size()-TEAM,bar.shields),{x:bar.at[0],z:bar.at[1]})
      if (owed.length && ground.ready && wait <= 0 && !busy() && !foes.hunters) {
        wait = .2
        const o = owed[0], t = walkers(place,o.shields,o.n)
        if (t) { t.owed = owed.shift(); wait = 6 }
      }
      const v = beat?.visit
      if (v && !cleared.has(v.name) && !teams.some(t => t.visit?.name === v.name) && ground.ready && !later(v.name) && crew.off(v.ends[0][0],v.ends[0][1]) < CALL) visitors(v,beat.shields,size(beat.size),now)
      none = v?.legs && !cleared.has(v.name) && !teams.some(t => t.visit?.name === v.name) ? none+dt : 0
      if (beat?.patrol && ground.ready && wait <= 0 && !busy() && !foes.hunters) {
        const mine = teams.filter(t => t.beat === at && !t.place && !t.side && !t.visit && !t.owed).length, key = at+':'+mine
        const n = [...spent].filter(k => k.startsWith(at+':') && !k.includes('side')).length
        if (n < beat.patrol && mine < (beat.inTurn ? 1 : beat.patrol)) {
          // Most places tried are in sight, or no good: soon again.
          wait = .2
          const t = walkers(place,beat.shields,size(beat.size))
          if (t) { t.key = key+':'+clock; spent.add(t.key); wait = 6 }
        }
      }
      for (const [k,s] of (beat?.sides ?? []).entries()) {
        const key = at+':side'+k, d = crew.off(...s)
        if (spent.has(key) || d > AHEAD || d < 34) continue
        const t = kerb(s,beat.shields,size(beat.size))
        if (t) { t.key = key; spent.add(key) }
      }
      for (const t of [...teams]) {
        const was = t.mode
        if (t.over) continue
        relieve(t,dt)
        if (t.side && t.mode === 'walk' && !t.met && t.beat === at && crew.up().length && crew.off(t.home.x,t.home.z) < HAIL) { const q = crew.nearest(t.home.x,t.home.z).position; t.met = rouse(t,{x:q.x,z:q.z}) }
        if (t.mode === 'chase') chase(t,dt,loud)
        else { watch(t,dt,loud,now,beat); if (t.mode === 'search') search(t,dt); else if (t.mode === 'walk') t.visit ? rounds(t,now,beat) : walk(t) }
        if (was !== 'chase' && t.mode === 'chase') t.since = clock
      }
      signs()
    },
    // They let him be, walk off to `to`, [x, z], and are gone once out of his sight.
    release(to = null) {
      for (const t of teams) {
        settle(t)
        t.over = true
        if (to) for (const m of alive(t)) m.way = ground.route(m.march.position.x,m.march.position.z,to[0],to[1],7000)
      }
    },
    // Those he was to meet again are someone else's now (story/summit.js).
    forget() { owed = [] },
    // All gone; `fresh`: and those who were cleared are back too; `fell`: he
    // was shot down, and those he left standing are still about.
    reset(fresh = false, fell = false) {
      owed = fresh ? [] : fell ? [...left(),...owed].slice(0,2) : owed
      for (const t of [...teams]) drop(t)
      spent.clear()
      // Where some are left, all are back.
      lost.clear()
      tries.clear()
      if (fresh) { cleared.clear(); ahead_ = [] }
      at = -2
      wait = 2
      shown.length = 0
      shots = fired(); bangs = wrecks?.bangs ?? 0
    },
    following:false,
    pack:() => shown.map(s => [s.name,Math.round(s.share*100)/100,s.sure ? 1 : 0]),
    watch(told) { shown.length = 0; for (const [name,share,sure] of told ?? []) if (foes.men[name]?.on) shown.push({at:foes.men[name].march.position,share,sure:!!sure}) }}
  return patrols
}
