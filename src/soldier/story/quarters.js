// Fighting from room to room: men behind walls, a few to each room, who know
// of no one till he stands in their door or fires on them. A shot anywhere in
// the house and the others there have their rifles up; let one room take too
// long, and the next comes to help. A room is done with once all of it are
// down, and is on record as `broken` like anything else that a beat of kind
// 'break' may ask for (director.js). And those who are held there, whom a
// stray round costs the squad time.
import {FIELD} from '../foes.js'
import {forSquad} from '../growth.js'
import {strength} from '../../squad/crew.js'
import {out} from '../posts.js'

// How near they are put in place, how many at the most are about at once, how
// near a door one must come to be seen from within, how long till that is so,
// while all is quiet and once there has been a shot; how long a room holds out
// alone; how far away all is forgotten, and they are not there any more; from
// where on it does not matter that they come where one could see it; and how
// much nearer a room has to be for the men of another to give way to its own;
// how long till it is tried again where one could not be put; and from how
// near a room its men are put there however few are to be about; one farther
// off than OWN is in another house, and waits.
const NEAR = 66, MOST = 14, SEES = 11, SLOW = .7, FAST = .3, ALONE = 13, FORGET = 62, OFF = 84, FAR = 54, NEARER = 24, TRY = .4, DOOR = 8, OWN = 34
// What one round, or a blast close by, at those they came for costs.
export const COSTS = 10
// How long one who has run away stands about where he can be seen, from so far off.
const STAND = 12, AFAR = 45
const CLOSE = 3.4, GIRTH = .34, AGAIN = 1.3

// From the city's ground to a house's own.
export const into = (h, x, z) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw), a = x-h.x, b = z-h.z; return [a*c-b*s,a*s+b*c] }
export const inRoom = ([,a,b,c,d], [x, z], pad = 0) => x > a-pad && x < c+pad && z > b-pad && z < d+pad
// How near a round's way comes to someone who sits or stands at `p`.
export function grazes(from, to, p) {
  const dx = to.x-from.x, dz = to.z-from.z, l = dx*dx+dz*dz, t = l ? Math.min(1,Math.max(0,((p.x-from.x)*dx+(p.z-from.z)*dz)/l)) : 0
  const y = from.y+(to.y-from.y)*t-p.y
  return y > 0 && y < 1.5 && Math.hypot(from.x+dx*t-p.x,from.z+dz*t-p.z) < GIRTH
}

/* `houses`: {name, x, z, yaw, rooms: [[id, x0, z0, x1, z1]], men: {id: [[x, z]]}},
   on their own ground (isle.js); `held(now)`: where those are who must not be
   hit, [{x, y, z}]; `rush(id)`: whether one there comes at him with a shotgun;
   `left(now, house)`: whether they have gone from there. Otherwise they are in
   it whatever the story is at. `flees(now, house)`: the places [x, z] they all
   run to by turns, their rifles down, if they have been given a fright, else null. */
export function createQuarters({ctx, foes, crew, battle, say, marks, wrecks, motor}, {houses, held = () => [], rush = () => false, left = () => false, flees = () => null, skill = .92}) {
  const rooms = houses.flatMap(h => h.rooms.map(box => {
    const [id,a,b,c,d] = box, mid = out(h,(a+c)/2,(b+d)/2)
    const room = {id,box,house:h,at:mid,n:0,down:new Set(),awake:false,seen:0,clock:0,next:0,on:false}
    room.home = {id:'room-'+id,x:mid.x,z:mid.z,r:3.4,yaw:h.yaw,down:[],quiet() {},killed:man => { room.down.add(man.post) },lends:true,
      // They go about it, their eyes on its middle and its doors (../rounds.js).
      rounds:{r:3.6,stay:0,inward:true,eye:{x:mid.x,z:mid.z},within:(x, z) => inRoom(box,into(h,x,z),-.5)},leash:16}
    return room
  }))
  const by = new Map(rooms.map(r => [r.id,r])), up = new Map(houses.map(h => [h,false]))
  const live = () => foes.men.filter(m => m.on && !m.dead), stop = r => { for (const m of here(r)) foes.dismiss(m); r.awake = r.home.chase = false }
  const fired = () => crew.list.reduce((n,c) => n+(c.shots || 0),0), here = r => foes.men.filter(m => m.on && !m.dead && m.home === r.home)
  let shots = fired(), bangs = wrecks?.bangs, now = null, struck = 0, clock = 0
  const off = (h, c) => { const [x,z] = into(h,c.position.x,c.position.z), X = h.X ?? 0, Z = h.Z ?? 0; return Math.hypot(Math.max(0,Math.abs(x)-X),Math.max(0,Math.abs(z)-Z)) }
  const far = h => crew.list.reduce((d,c) => Math.min(d,off(h,c)),Infinity)
  const tell = (news, cue) => { battle.news = news; if (cue) say(cue); battle.told?.({news:{...news},...cue && {cue}}) }

  function wake(r, chase = false) {
    if (!r.awake) { r.awake = true; r.clock = 0 }
    if (chase) r.home.chase = true
    if (!up.get(r.house)) { up.set(r.house,true); tell({head:'Chúng nghe thấy bạn',line:'Từng phòng một · ném lựu đạn choáng trước khi vào',time:2.8},'wave') }
    for (const m of here(r)) if (m.calm) Object.assign(m,{calm:false,aim:false,turn:null,way:null,wait:0,aware:.25,range:7})
  }
  // Whether someone of the squad would see him come out of nothing.
  const plain = (h, p) => !!ctx?.camera && !!foes.watched?.(p.x,h.floor ?? -20.7,p.z,ctx.camera)
  // The men of a room far off, whom nobody sees, give way to those of one he
  // is at.
  function lend(r) {
    // For a squad fewer (growth.js), and those of the next room but one give way;
    // but no room is empty for want of a man when they come to its door.
    const off = crew.off(r.at.x,r.at.z), most = off < DOOR ? MOST : Math.min(MOST,forSquad(off < OWN ? 'house' : 'stands',strength(crew))), nearer = most < MOST ? 11 : NEARER
    if (live().length < most) return true
    const d = o => crew.off(o.at.x,o.at.z), o = rooms.filter(o => o !== r && o.on && !o.awake && here(o).length && !here(o).some(m => m.seen) && d(o) > d(r)+nearer).sort((a,b) => d(b)-d(a))[0]
    if (o) stop(o)
    return !!o
  }
  function put(r) {
    const h = r.house, spots = h.men[r.id]
    r.n ||= Math.min(spots.length,crew.list.length > 1 ? 3 : 2)
    const mine = here(r), k = spots.findIndex((_,k) => k < r.n && !r.down.has(k) && mine.every(m => m.post !== k))
    if (k < 0) return
    const p = out(h,...spots[k])
    // Nobody turns up before his eyes.
    if (far(h) < FAR && plain(h,p) || !lend(r)) { r.next = clock+TRY; return }
    const role = k === r.n-1 && rush(r.id) ? 'rush' : null
    const m = foes.enlist(p,skill,{home:r.home,post:k,role})
    if (!m) return true
    Object.assign(m,{range:7,known:0,yaw:Math.atan2(p.x-r.at.x,p.z-r.at.z)})
    if (r.awake) m.calm = false
    return true
  }
  const inIt = r => crew.up().some(c => inRoom(r.box,into(r.house,c.position.x,c.position.z)))
  function room(r, dt, loud) {
    const men = here(r), h = r.house, away = far(h)
    // Those who were not there as he came in do not come any more.
    if (inIt(r)) { if (!men.length) return done(r) }
    else if ((men.length < r.n-r.down.size || !r.n) && away < NEAR && clock >= r.next && put(r)) return
    if (r.n && r.down.size >= r.n) return done(r)
    if (loud && away < 45) up.set(h,up.get(h) || 'heard')
    if (!men.length) return
    const alert = !!up.get(h)
    if (r.awake) {
      r.clock += dt
      if (away > FORGET && !men.some(m => m.seen)) { r.awake = r.home.chase = false; for (const m of men) Object.assign(m,{calm:true,way:null}) }
      return
    }
    for (const m of men) m.aim = alert
    if (men.some(m => m.stung) || crew.up().some(c => inRoom(r.box,into(h,c.position.x,c.position.z),.2))) return wake(r)
    r.seen = men.some(m => m.seen && m.away < SEES) ? r.seen+dt : 0
    if (r.seen > (alert ? FAST : SLOW)) wake(r)
  }
  // Out of there and away, one after the other, by each of `ends` to the last,
  // and there they stay; they fight no one, and are gone once nobody looks. No
  // more than one asks for his way at a time.
  let asked = false
  function run(r, ends) {
    r.awake = r.home.chase = false
    for (const m of here(r)) {
      const p = m.march.position
      if (!m.led) Object.assign(m,{led:true,calm:true,hurry:true,trot:true,aim:false,role:null,turn:null,gaze:null,way:null,wait:.6,halt:true,leg:-1,balks:0})
      if (m.leg >= 0 && Math.hypot(ends[m.leg][0]-p.x,ends[m.leg][1]-p.z) < 3.5) { if (m.leg === ends.length-1) { if (!m.halt) { m.halt = true; m.wait = 0 } } else m.leg = -2-m.leg }
      if (m.leg >= 0 && m.way || m.halt && m.leg === ends.length-1) { if (m.halt && (!plain(r.house,p) || m.wait < -STAND && crew.off(p.x,p.z) > AFAR)) foes.dismiss(m); continue }
      // The doors have only just flown open.
      if (asked || m.wait > 0) continue
      asked = true
      // Down the jetty it is straight on, known to him or not.
      const k = m.leg === -1 ? 0 : m.leg < 0 ? -1-m.leg : m.leg, [x,z] = ends[k], way = m.prey?.ground?.route(p.x,p.z,x,z,9000) ?? (k ? [x,z] : null)
      if (way) Object.assign(m,{leg:k,way,halt:false,wait:0,balks:0})
      else { m.wait = 1; if (++m.balks > 2 && !plain(r.house,p)) foes.dismiss(m) }
    }
  }
  function done(r) {
    now.broken[r.id] = 1
    const more = rooms.filter(o => o.house === r.house && !now.broken[o.id]).length
    if (!more) now.broken[r.house.id+'-clear'] = 1
    tell({head:'Phòng đã sạch',line:more ? 'Còn '+more+' phòng' : '',time:2},'rest')
    r.awake = false
  }
  // One of those they came for has been hit, or as good as.
  function blame() {
    if (!now || clock-struck < AGAIN) return
    struck = clock
    const timed = now.limit > 0
    if (timed) now.limit = Math.max(4,now.limit-COSTS)
    tell({head:'Trúng người bị giam!',line:timed ? '−'+COSTS+' giây · đừng bắn về phía họ' : 'Đừng bắn về phía họ',time:2.4},'fizz')
  }
  const hurt = (from, to) => { if (now && !foes.following && held(now).some(p => grazes(from,to,p))) blame() }
  // His own rounds; those of the others are drawn here as they are told of.
  if (marks) {
    const {shot,trace} = marks
    marks.shot = (from, to, ...more) => { shot(from,to,...more); hurt(from,to) }
    marks.trace = (from, to, ...more) => { trace(from,to,...more); if (now && !foes.following && crew.list.some(c => !c.me && !c.down && Math.hypot(c.position.x-from.x,c.position.z-from.z) < 1.8)) hurt(from,to) }
  }
  if (wrecks) {
    const {felt} = wrecks
    wrecks.felt = (at, size, foe, ...more) => { felt?.(at,size,foe,...more); if (now && !foe && !foes.following && held(now).some(p => Math.hypot(p.x-at.x,p.z-at.z) < CLOSE && Math.abs(p.y-at.y) < 3)) blame() }
  }
  // Where to next: the nearest room still held, or the last of its men.
  function toward(state, beat) {
    const p = motor.position, left = [beat?.what].flat().map(id => by.get(id)).filter(r => r && !state.broken[r.id])
    const r = left.reduce((a,b) => !a || Math.hypot(b.at.x-p.x,b.at.z-p.z) < Math.hypot(a.at.x-p.x,a.at.z-p.z) ? b : a,null)
    if (!r) return null
    const [m] = foes.following || !r.awake || here(r).length > 1 ? [] : here(r)
    return m && !m.seen && r.clock > 8 ? {x:m.march.position.x,y:m.march.position.y,z:m.march.position.z} : {x:r.at.x,y:r.house.floor ?? -20.7,z:r.at.z}
  }
  return {rooms,
    get engaged() { return rooms.some(r => r.awake && here(r).some(m => m.away < FIELD)) },
    toward,
    // The door has been blown in: all of the house are up.
    alarm(id) { for (const r of rooms) if (r.house.id === id && now && !now.broken[r.id]) { up.set(r.house,true); wake(r) } },
    step(dt, state) {
      clock += dt
      now = state
      const all = fired(), loud = all !== shots || wrecks?.bangs !== bangs
      shots = all; bangs = wrecks?.bangs
      let busy = 0
      asked = false
      for (const r of [...rooms].sort((a,b) => crew.off(a.at.x,a.at.z)-crew.off(b.at.x,b.at.z))) {
        const ends = flees(state,r.house)
        if (ends) { r.on = false; run(r,ends); continue }
        // Too far off to matter, or gone from there: but no one sees them go.
        const is = !state.broken[r.id] && !left(state,r.house), men = here(r)
        if (men.length && !men.some(m => m.seen) && (far(r.house) > OFF || !is && !men.some(m => plain(r.house,m.march.position)))) stop(r)
        r.on = is
        if (!is) { r.awake = false; continue }
        room(r,dt,loud)
        if (r.awake && here(r).length) busy++
      }
      // A room that holds out calls in the one nearest to it.
      const slow = rooms.find(r => r.awake && r.clock > ALONE)
      if (slow && busy < 2) {
        slow.clock = 0
        slow.home.chase = true
        const next = rooms.filter(r => r.on && !r.awake && r.house === slow.house && here(r).length).sort((a,b) => Math.hypot(a.at.x-slow.at.x,a.at.z-slow.at.z)-Math.hypot(b.at.x-slow.at.x,b.at.z-slow.at.z))[0]
        if (next) wake(next,true)
      }
    },
    reset(state) {
      for (const r of rooms) {
        Object.assign(r,{awake:false,seen:0,clock:0,next:0,on:false})
        r.home.chase = false
        if (!state.broken?.[r.id]) { r.down.clear(); r.n = 0 }
      }
      for (const h of houses) up.set(h,false)
      now = null
      struck = -9
      shots = fired(); bangs = wrecks?.bangs
    }}
}
