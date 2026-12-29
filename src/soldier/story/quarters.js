// Fighting from room to room: men behind walls, a few to each room, who know
// of no one till he stands in their door or fires on them. A shot anywhere in
// the house and the others there have their rifles up; let one room take too
// long, and the next comes to help. A room is done with once all of it are
// down, and is on record as `broken` like anything else that a beat of kind
// 'break' may ask for (director.js). And those who are held there, whom a
// stray round costs the squad time.
import {FIELD} from '../foes.js'
import {out} from '../posts.js'

// How near they are put in place, how many at the most are about at once, how
// near a door one must come to be seen from within, how long till that is so,
// while all is quiet and once there has been a shot; how long a room holds out
// alone; how far away all is forgotten.
const NEAR = 66, MOST = 14, SEES = 11, SLOW = .7, FAST = .3, ALONE = 13, FORGET = 62
// What one round, or a blast close by, at those they came for costs.
export const COSTS = 10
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
   hit, [{x, y, z}]; `rush(id)`: whether one there comes at him with a shotgun. */
export function createQuarters({foes, crew, battle, say, marks, wrecks, motor}, {houses, held = () => [], rush = () => false, skill = .92}) {
  const rooms = houses.flatMap(h => h.rooms.map(box => {
    const [id,a,b,c,d] = box, mid = out(h,(a+c)/2,(b+d)/2)
    const room = {id,box,house:h,at:mid,n:0,down:new Set(),awake:false,seen:0,clock:0,on:false}
    room.home = {id:'room-'+id,x:mid.x,z:mid.z,r:3.4,yaw:h.yaw,down:[],quiet() {},killed:man => { room.down.add(man.post) },
      // They go about it, their eyes on its middle and its doors (../rounds.js).
      rounds:{r:3.6,stay:0,inward:true,eye:{x:mid.x,z:mid.z},within:(x, z) => inRoom(box,into(h,x,z),-.5)},leash:16}
    return room
  }))
  const by = new Map(rooms.map(r => [r.id,r])), up = new Map(houses.map(h => [h,false]))
  const fired = () => crew.list.reduce((n,c) => n+(c.shots || 0),0), here = r => foes.men.filter(m => m.on && !m.dead && m.home === r.home)
  let shots = fired(), bangs = wrecks?.bangs, now = null, asked = [], struck = 0, clock = 0
  const off = (h, c) => { const [x,z] = into(h,c.position.x,c.position.z), X = h.X ?? 0, Z = h.Z ?? 0; return Math.hypot(Math.max(0,Math.abs(x)-X),Math.max(0,Math.abs(z)-Z)) }
  const far = h => crew.list.reduce((d,c) => Math.min(d,off(h,c)),Infinity)
  const tell = (news, cue) => { battle.news = news; if (cue) say(cue); battle.told?.({news:{...news},...cue && {cue}}) }

  function wake(r, chase = false) {
    if (!r.awake) { r.awake = true; r.clock = 0 }
    if (chase) r.home.chase = true
    if (!up.get(r.house)) { up.set(r.house,true); tell({head:'Chúng nghe thấy bạn',line:'Từng phòng một · ném lựu đạn choáng trước khi vào',time:2.8},'wave') }
    for (const m of here(r)) if (m.calm) Object.assign(m,{calm:false,aim:false,turn:null,way:null,wait:0,aware:.25,range:7})
  }
  function put(r) {
    const h = r.house, spots = h.men[r.id]
    r.n ||= Math.min(spots.length,crew.list.length > 1 ? 3 : 2)
    if (foes.men.filter(m => m.on && !m.dead).length >= MOST) return
    const mine = here(r), k = spots.findIndex((_,k) => k < r.n && !r.down.has(k) && mine.every(m => m.post !== k))
    if (k < 0) return
    const p = out(h,...spots[k]), role = k === r.n-1 && rush(r.id) ? 'rush' : null
    const m = foes.enlist(p,skill,{home:r.home,post:k,role})
    if (!m) return true
    Object.assign(m,{range:7,known:0,yaw:Math.atan2(p.x-r.at.x,p.z-r.at.z)})
    if (r.awake) m.calm = false
    return true
  }
  function room(r, dt, loud) {
    const men = here(r), h = r.house, away = far(h)
    if (men.length < r.n-r.down.size || !r.n) { if (away < NEAR && put(r)) return }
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
  function done(r) {
    now.broken[r.id] = 1
    const left = asked.filter(id => by.has(id) && !now.broken[id]).length
    tell({head:'Phòng đã sạch',line:left ? 'Còn '+left+' phòng' : '',time:2},'rest')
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
    step(dt, state, story) {
      clock += dt
      now = state
      const all = fired(), loud = all !== shots || wrecks?.bangs !== bangs, ids = b => b?.kind === 'break' ? [b.what].flat() : []
      shots = all; bangs = wrecks?.bangs
      const {beat} = story, coming = story.chapter?.beats[story.next], want = new Set([...ids(beat),...ids(coming)])
      asked = ids(beat)
      let busy = 0
      for (const r of rooms) {
        if (!want.has(r.id) || state.broken[r.id]) { if (r.on) { for (const m of here(r)) foes.dismiss(m); r.on = r.awake = false } continue }
        r.on = true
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
        Object.assign(r,{awake:false,seen:0,clock:0,on:false})
        r.home.chase = false
        if (!state.broken?.[r.id]) { r.down.clear(); r.n = 0 }
      }
      for (const h of houses) up.set(h,false)
      now = null
      struck = -9
      shots = fired(); bangs = wrecks?.bangs
    }}
}
