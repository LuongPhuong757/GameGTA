// Playing together, two to five. Every machine moves, draws and shoots for
// its own player. The one that made the room, the lead, also runs the enemies,
// the posts and the story, and tells the others of them a dozen times a
// second; they show what they are told (`following`), and tell it whom their
// rounds have hit. What is hurt of a player is his own machine's to say, and
// so is what he finds.
import {Vector3} from 'three'
import {addressOf,createHall,modeOf} from './hall.js'
import {heldFor} from './lobby-words.js'
import {LEAD} from './room.js'
import {createMates,F,MODES} from './mates.js'
import {NADES} from '../ordnance/supply.js'
import {createClock} from './track.js'
import {createDelta} from './delta.js'
import {may,tidy as plain} from '../soldier/riddle/roles.js'
import {recapOf} from '../soldier/story/recap.js'

export {addressOf,modeOf}

// Seconds between two words of the player, of the fight, and of the story.
const OWN = 1/15, FIGHT = 1/12, STORY = .2, CARS = 2
// How near one must be to help another up, and for how long.
export const HELP = 2.3, HOLD = 4
// After so long without a word the lead is taken to have stopped.
const SILENT = 2.5
const cut = v => Math.round(v*100)/100, fine = v => typeof v === 'number' && Number.isFinite(v)
const cue = {wave:1,rest:1,goal:1}
// Whoever comes late is not to be hurt for so long (GUARD); he is put by one
// whom none of the enemy sees from nearer than SEEN metres; and so often it is
// noted where the squad was last left in peace.
export const GUARD = 5, SEEN = 110
// Who comes back by himself after a fall is let be for so long, to find cover.
const EASED = 3
// So near an enemy, no place is a safe one, seen or not.
const CLEAR = 12
const HAVEN = 1
// For so long the lead's second press, that all play the chapter anew, is waited for.
const SURE = 5
// They stand still for so long before they are told why.
const BREATH = .8

// A place beside `spot` for the k-th of them, on the same ground.
export function beside(motor, spot, k) {
  const [x,over,z] = spot.position
  if (!k) return spot
  // A chapter's start is given by its place on the map alone, not how high.
  const y = motor.feet.below(x,over+.7,z,80)?.y ?? over
  for (const r of [1.3,1.9,.9]) for (let n = 0; n < 8; n++) {
    const turn = (k*2.4+n)*.785, u = x+Math.cos(turn)*r, v = z+Math.sin(turn)*r
    const floor = motor.feet.below(u,y+.7,v,1.6)?.y
    if (floor === undefined || !motor.feet.clear(u,floor+.04,v)) continue
    if (motor.geo.cast(new Vector3(x,y+1,z),new Vector3(u,floor+1,v),.1,false) < r-.1) continue
    return {...spot,position:[u,floor+.03,v]}
  }
  return spot
}

// The same, a little farther off if need be: nobody sees him there (`hidden`),
// and nothing stands between the two; null if there is no such place.
export function lee(motor, [x,over,z], k, hidden) {
  const y = motor.feet.below(x,over+.7,z,3)?.y ?? over
  for (const r of [1.6,3,4.6]) for (let n = 0; n < 6; n++) {
    const turn = (k*1.7+n)*1.047+r, u = x+Math.cos(turn)*r, v = z+Math.sin(turn)*r, floor = motor.feet.below(u,y+.7,v,1.6)?.y
    if (floor === undefined || !motor.feet.clear(u,floor+.04,v) || motor.geo.cast(new Vector3(x,y+1,z),new Vector3(u,floor+1,v),.1,false) < r-.1) continue
    if (hidden({x:u,y:floor,z:v})) return [u,floor+.03,v]
  }
  return null
}

// Where one can walk to from `about` and nobody sees him (`hidden`), as near as
// may be, not farther than some thirty metres; null if there is no such place.
export function nook(ground, about, hidden) {
  for (let r = 5; r <= 29; r += 4) for (let n = 0; n < 10; n++) {
    const turn = n*.628+r*.31, s = ground.settle(about.x+Math.cos(turn)*r,about.z+Math.sin(turn)*r)
    if (!s) continue
    const x = s[0]+.5, z = s[1]+.5, y = ground.height(x,z)
    if (!(Math.abs(y-about.y) < 2.5) || !hidden({x,y,z})) continue
    if (ground.route(about.x,about.z,x,z,1500)) return [x,y+.03,z]
  }
  return null
}

// Whether any of `mates` may still be at the last passage, `left` seconds before
// it is over for all; `through`: the ids of those who have said they are done.
export const awaited = (left, mates, through) => left > 0 && mates.some(m => m.known && !m.away && !through.has(m.id))
// What comes of one who asks for it all anew: 'yes', at once; 'sure', the lead at
// a chapter's end, where it is all of theirs, once more; 'please', the lead is
// asked, a task being lost; 'only', that end is his alone to undo; or nothing.
export const asked = ({done, over, lead, mates, sure}) => lead ? done && mates && !sure ? 'sure' : 'yes' : done ? 'only' : over ? 'please' : ''

/* `env`: what the soldier is made of (soldier/index.js); `hall`: the room, if
   the page is in one already (hall.js). */
export function createSquad(env) {
  const {ctx, kit, mode, crew, motor, lens, arms, foes, battle, camps, story, scene, gear, wrecks, drive, guests, player, marks, far, say, figure} = env
  const {self} = crew, hall = env.hall ?? createHall({mode})
  const squad = {mode,hall,on:false,lead:true,note:'',held:false,guard:0,share:0,helping:null,mates:[],sure:0,step,send:after,open:hall.open,join:hall.join,leave:hall.leave,again,redo:false,reset:onReset,vote,solve,ask:null,restart:null,go,read,mirror:make => make(ctx,kit),
    get code() { return hall.code }, get waiting() { return hall.waiting }, get count() { return hall.company().n }, cast:hall.company,
    // Whether he is in the middle of the chapter, who makes a room now.
    get under() { return !!story && story.now.time > 5 && !story.now.done },
    // Whether others play in the game that this page runs.
    get serves() { return squad.on && squad.lead && !hall.waiting && squad.mates.some(m => m.known && (!m.away || m.watching)) },
    get following() { return squad.on && !squad.lead }, get id() { return self.id }, get aiming() { return arms.ready }, get name() { return looks.nameOf(self.id) }}
  const mates = createMates(ctx,kit,{marks,say:far,floor:p => motor.feet.below(p.x,p.y+.4,p.z,30)?.y ?? p.y,stowed:() => !!squad.stowed})
  const clocks = new Map(), rounds = [], shots = [], now = () => performance.now()/1000
  // Which beginning of the fight this is: never the same number by chance.
  let host = 1, epoch = Math.floor(Math.random()*1e6), due = {own:0,fight:0,story:0,cars:0}, last = 0, spoke = 0, shot = 0, ordered = false, press = false, told = null, heard = 0, credit = 0, word_ = 0, haven = null, rest = 0
  // What of the story and the posts is news to the others.
  const news = createDelta()
  const {send} = hall, all = data => send(0,data)
  squad.voice = hall.voice
  const mateOf = id => squad.mates.find(m => m.id === id)
  // Names, colours and what each wears (looks.js); `fresh`: those who came in
  // and have not said yet who they are.
  const fresh = new Set(), looks = squad.looks = hall.looks
  const adorn = id => { if (id === self.id) figure.adorn(looks.look(id)); else mateOf(id)?.adorn(looks.look(id)) }
  adorn(self.id)

  // ---- coming and going ------------------------------------------------
  // The room is the hall's (hall.js); here only those are teammates whose city
  // is there. `ready`: from then on he plays; `e`: the beginning he knows.
  const ears = {adorn,welcome,led,
    // What has happened he may read while his city loads.
    joined(id) { fresh.add(id); if (squad.lead && hall.begun) recap(id) },
    named(id) { if (fresh.delete(id) && hall.begun) tell(looks.nameOf(id)+' đã vào phòng') },
    ready(id, e) {
      come(id)
      news.renew()
      // The lead's page was loaded anew: it knows no more of the story, but
      // those who stayed do.
      if (id === host && squad.following) known()
      // Who has played already and knows another beginning says so (`kept`).
      else if (squad.lead && hall.begun && e === null) receive(id)
    },
    gone(id, back) {
      fresh.delete(id)
      const mate = mateOf(id), name = looks.nameOf(id)
      if (mate) gone(mate)
      if (!back && hall.begun) tell(name+' đã rời phòng')
      // The lead's page may only be loading the next chapter.
      if (id === host && back) heard = now()
    },
    left() {
      for (const m of [...squad.mates]) gone(m)
      if (squad.following) alone()
      Object.assign(squad,{on:false,lead:true,note:'',held:false})
      host = 1
      self.id = 0
      rename(0)
      env.film()?.apart?.()
    },
    lost(why) {
      if (why) onward = false
      for (const m of [...squad.mates]) gone(m)
      squad.note = hall.note
      if (why) { if (squad.following) alone(); squad.on = false; self.id = 0; tell(why) }
    },
    begin,word:heed}
  function rename(id) { drive.rename?.(id); drive.boats?.rename(id) }
  function welcome() {
    const was = squad.on && squad.lead && !!self.id, before = self.id
    self.id = hall.id
    rename(self.id)
    host = hall.host
    Object.assign(squad,{on:true,note:'',lead:host === self.id})
    if (!squad.lead) { follow(true); told = null } else if (!was) follow(false)
    // One who came late reads on his card who is there (lobby.js).
    if (was && before === self.id && !squad.lead) tell(looks.nameOf(host)+' đã thay bạn làm chủ phòng')
    else if (hall.begun && !hall.recap?.length) tell(squad.lead ? 'Phòng '+squad.code+' đã mở' : 'Đã vào phòng '+squad.code,'Bạn là '+squad.name)
    if (squad.lead && hall.begun) hall.tell(epoch)
    if (onward) { onward = false; setTimeout(() => squad.ask?.()) }
  }
  function led() {
    const mine = hall.host === self.id
    host = hall.host
    if (!mine && hall.begun && !squad.lead) { heard = now(); tell(looks.nameOf(host)+' là chủ phòng mới','Trở lại chỗ đã lưu') }
    if (!mine || squad.lead) return
    // Before the beginning there is nothing yet to take over but the word.
    if (hall.waiting) { squad.lead = true; squad.held = false; follow(false); return }
    alone()
    tell('Bạn là chủ phòng mới','Trở lại chỗ đã lưu')
  }
  // The lead has said so (hall.js): all from the same place, and first the film.
  function begin(anew) {
    if (squad.following) { env.film()?.await?.(); return }
    if (anew && story) { story.restart(); if (env.start()) ctx.summit = env.start(); if (story.chapter.number === 1 && battle.clock > 0) gear.strip() }
    order(null,() => env.film()?.play?.())
  }
  // One who came when they were playing: beside one of the squad whom no one
  // sees, else where they were last left in peace; and what he should know.
  function receive(id) {
    const film = !!env.film()?.on && !env.film().alone, late = !film && !!story && story.now.at > 0 || !film && battle.state !== 'calm', mate = mateOf(id)
    if (mate) mate.fresh = late
    hall.seats.get(id).e = epoch
    send(id,{place:{e:epoch,spot:film ? ctx.summit : shelter(),...film && {film:1},...late && {kit:1}}})
    recap(id)
  }
  const recap = id => { if (!story) send(id,{recap:[]}); else send(id,{recap:recapOf(story.now,story.beat,{number:story.chapter.number,names:hall.company().names,mine:looks.nameOf(id)})}) }
  const eye = new Vector3(), him = new Vector3()
  const unseen = (at, near = 0) => !foes.men.some(m => {
    if (!m.on || m.dead) return false
    const from = m.march.position, d = Math.hypot(from.x-at.x,from.y-at.y,from.z-at.z)
    if (d > SEEN) return false
    if (d < near) return true
    // Past both his shoulders: a lamp post hides nobody.
    const u = (from.z-at.z)/(d || 1)*.4, v = (at.x-from.x)/(d || 1)*.4
    eye.set(from.x,from.y+1.6,from.z)
    return [-1,1].some(k => motor.geo.cast(eye,him.set(at.x+u*k,at.y+1.2,at.z+v*k),.05,false) >= d-1)
  })
  function shelter() {
    const at = c => ({position:c.position.toArray(),yaw:c.me ? lens.yaw : c.low.yaw,pitch:.04})
    const fit = crew.list.filter(c => !c.down && !c.out && !c.away && !c.fresh && !(c.me ? drive.on : c.seat) && (c.me || c.known) && c.velocity.y > -4)
    // Nor by one they fire at just now.
    const by = fit.find(c => !foes.men.some(m => m.on && !m.dead && m.seen && m.prey === c) && unseen(c.position,CLEAR))
    if (by) return at(by)
    // All stand in the open: where they last had peace, if no enemy has come
    // there since, or else a place near them behind something.
    if (haven && unseen({x:haven.position[0],y:haven.position[1],z:haven.position[2]},CLEAR)) return haven
    const own = fit.find(c => c.me), to = own && env.ground?.ready ? nook(env.ground,own.position,q => unseen(q,CLEAR)) : null
    return to ? {position:to,yaw:lens.yaw,pitch:.04,hid:1} : haven ?? (fit.length && battle.state === 'calm' ? at(fit[0]) : story?.now.save?.spot ?? ctx.summit)
  }
  // To the lead: what this page knows of the story, and by its city's report
  // (hall.js) which beginning; if that is an old one he is told the new.
  function known() { told = null; if (hall.begun) send(host,{kept:story?.now.save ? story.snapshot() : {},mode}) }
  function come(id) {
    if (mateOf(id)) return
    const mate = mates.recruit(id)
    mate.struck = (damage, man, how) => { if (fine(damage)) send(id,{hurt:cut(damage),how,n:man.name ?? -1,p:man.march.position.toArray().map(cut)}) }
    mate.adorn(looks.look(id))
    crew.add(mate)
    squad.mates.push(mate)
    clocks.set(id,createClock())
  }
  function gone(mate) {
    mate.leave()
    crew.drop(mate)
    squad.mates.splice(squad.mates.indexOf(mate),1)
    clocks.delete(mate.id)
    for (const m of foes.men) if (m.prey === mate) m.prey = self
  }
  const tell = (head, line = '') => { battle.news = {head,line,time:3} }
  function follow(on) { foes.following = battle.following = guests.following = env.patrols.following = on; for (const o of [env.tanks,env.quarry,env.ward]) if (o) o.following = on; if (camps) camps.following = on; foes.clear() }
  // The enemies are this machine's from now on: from the last beat kept.
  function alone() {
    squad.lead = true
    squad.held = false
    // The one before may have begun anew by himself since, and counts on from the same.
    epoch = Math.floor(Math.random()*1e6)
    follow(false)
    order(story?.now.save?.spot)
  }

  // ---- what is told to the others ----------------------------------------
  foes.told = {
    shot(man, at, struck) { if (squad.on && squad.lead && crew.list.length > 1 && shots.length < 40) shots.push([man.name,cut(at.x),cut(at.y),cut(at.z),struck]) },
    hit(man, damage, at, part, way) { send(host,{hit:[man.name,man.told],d:cut(damage),p:at.toArray().map(cut),w:way.toArray().map(cut),b:part}) },
    fell(man, at, way, part) { if (squad.lead) all({fell:[man.name,man.gen],by:credit,p:at.toArray().map(cut),w:way.toArray().map(cut),b:part ?? 'body',l:man.march.position.toArray().map(cut)}) }}
  if (env.tanks) env.tanks.told = (k, damage) => send(host,{tank:[k,damage]})
  if (env.quarry) env.quarry.told = (damage, how) => send(host,{ram:cut(damage),how})
  battle.told = o => { if (squad.lead) all({gain:o}) }
  wrecks.told = o => all({wreck:o})
  if (camps) camps.told = o => send(host,{work:{p:o.p.map(cut),power:cut(o.power)}})
  gear.told = o => all({thrown:{...o,p:o.p.map(cut),v:o.v.map(cut)}})
  gear.settled = o => all({settled:{...o,p:o.p.map(cut),yaw:cut(o.yaw)}})
  gear.id = () => self.id
  if (gear.covers) gear.covers.broke = c => { if (c.by === self.id) all({uncover:c.id}) }
  gear.poured = o => all({poured:{kind:o.kind,p:o.p.map(cut)}})
  // Men burnt by what someone threw are his.
  gear.blame = (by, act) => { credit = by; act(); credit = 0 }
  // To a teammate who is up, when he comes back by himself: to one nobody fires
  // at, if there is one, and where he is not seen, if there is such a place; or
  // into the car or boat the other is in.
  battle.back = () => {
    const far = c => c.position.distanceTo(self.position)+(foes.men.some(m => m.on && !m.dead && m.seen && m.prey === c) ? 1e4 : 0)+(c.velocity.y < -4 ? 1e5 : 0)
    const by = crew.list.filter(c => !c.me && !c.down && !c.away).sort((a,b) => far(a)-far(b))[0]
    if (!by) return
    const at = by.position.toArray(), k = self.id || 1
    squad.guard = Math.max(squad.guard,EASED)
    if (by.seat) {
      motor.reset(at,motor.yaw,env.clock())
      drive.ride?.(by.seat[0])
      if (drive.on) return
    }
    motor.reset(lee(motor,at,k,unseen) ?? beside(motor,{position:at},k).position,motor.yaw,env.clock())
  }
  const muzzle = new Vector3()
  env.fired.push(at => { if (squad.on && rounds.length < 12) rounds.push(at.toArray().map(cut)) })

  function word() {
    const {position:p,velocity:v,action} = motor, {boats} = drive
    const car = drive.on && !drive.afloat ? drive.car : null
    const f = (arms.ready ? F.ready : 0)|(arms.sights ? F.sights : 0)|(action.back ? F.back : 0)|(player.down ? F.down : 0)|(battle.out ? F.out : 0)|(self.away ? F.away : 0)|(env.within() ? F.within : 0)|(gear.weapon === 'rocket' ? F.rocket : 0)|(car ? F.car : 0)|(self.torch ? F.torch : 0)
    const o = {t:cut(now()),p:[p.x,p.y,p.z,motor.yaw,lens.yaw,lens.pitch,v.x,v.y,v.z,motor.runSpeed,action.twist,action.push].map(cut),f,m:Math.max(0,MODES.indexOf(action.mode)),h:Math.round(battle.health)/100,n:arms.shots}
    const {vest,helmet} = gear.armour
    if (vest || helmet) o.v = (vest?.level ?? 0)*4+(helmet?.level ?? 0)
    if (arms.gun.id !== 'rifle') o.q = arms.gun.id
    if (arms.ready) o.o = arms.point.toArray().map(cut)
    if (rounds.length) o.r = rounds.splice(0)
    if (player.down) o.b = Math.ceil(battle.out ? battle.due : battle.bleed)
    if (squad.helping) o.a = [squad.helping.id,cut(squad.share)]
    if (arms.reload >= 0) o.l = cut(arms.reload)
    if (gear.weapon === 'rocket' && gear.load >= 0) o.l = cut(gear.load)
    if (gear.held) o.w = cut(gear.wind)
    if (gear.fling >= 0) o.g = cut(gear.fling)
    // What he has in his right hand alone, a grenade (1 to 4) or the dagger
    // (5), and how far a cut with it has gone.
    const {knife} = gear
    if (gear.weapon === 'nade') o.i = NADES.indexOf(gear.nade)+1
    if (gear.weapon === 'knife') o.i = 5
    if (knife.slash >= 0) o.x = cut(knife.slash)
    if (knife.held) o.w = cut(knife.wind)
    if (knife.fling >= 0) o.g = cut(knife.fling)
    if (arms.low.stance || arms.low.lean) o.k = [arms.low.stance,cut(arms.low.lean),cut(arms.low.slope)]
    if (car) o.s = ['car',wrecks.keyOf(car),drive.seat]
    else if (boats?.place) o.s = ['boat',...boats.place]
    return o
  }
  function fight() {
    const o = {t:cut(now()),e:epoch,b:battle.pack(),f:foes.pack(),g:guests.pack()}
    if (shots.length) o.s = shots.splice(0)
    const n = foes.special?.pack()
    if (n) o.n = n
    if (scene?.pack) o.c = scene.pack()
    if (env.patrols.shown.length) o.p = env.patrols.pack()
    const k = env.tanks?.pack()
    if (k) o.k = k
    const q = env.quarry?.pack()
    if (q) o.q = q
    const w = env.ward?.pack()
    if (w) o.w = w
    return o
  }
  // The end of the tick.
  function after(dt) {
    last = now()
    if (!squad.on || !hall.link?.open || crew.list.length < 2) return
    for (const key in due) due[key] -= dt
    word_ += dt
    // Where the line is slow the word of this moment is left out for the next.
    if (hall.link.behind) return
    if (due.own <= 0) { due.own = Math.max(0,due.own+OWN); all({me:word()}) }
    // At once when someone else speaks, or no one any more.
    if (due.story <= 0 || story && story.now.said !== spoke) {
      due.story = STORY
      spoke = story?.now.said
      const o = squad.lead ? news.tell({...story?.now,c_:camps?.pack()},word_) : null
      word_ = 0
      if (o) { const {c_:c = null,...s} = o; all({tale:{e:epoch,s,c}}) }
    }
    if (squad.lead && due.fight <= 0) { due.fight = Math.max(0,due.fight+FIGHT); all({fight:fight()}) }
    const often = due.cars <= 0
    if (often) due.cars = CARS
    if (often || Math.floor(due.own*15) === 0) {
      const cars = drive.states?.(often) ?? [], boats = drive.boats?.states().filter(b => b.seats[0] === self.id) ?? []
      if (cars.length || boats.length) all({rolling:{t:cut(now()),c:cars,b:boats}})
    }
  }

  // ---- what is heard ------------------------------------------------------
  // At once, paused or not, but only once the room has begun. Whether it was.
  function heed(who, m) {
    // One who has said nothing of his city plays all the same: a bot (tools/soldier/five.mjs),
    // or, to one whose line is new, all of them, whose next step may be heard before their report.
    if (m.me && !mateOf(who)) { hall.seats.get(who).p = 100; come(who); news.renew(); if (who === host && squad.following) known(); return false }
    if (!m.place || who !== host || squad.lead) return false
    const {e,spot,kit} = m.place
    if (!Array.isArray(spot?.position) || !spot.position.every(fine)) return true
    epoch = e
    hall.tell(epoch)
    if (!m.place.film) env.film()?.past?.()
    order(beside(motor,spot,spot?.hid ? 0 : self.id),() => { squad.guard = GUARD; if (kit) gear.equip() })
    return true
  }
  function hear({who, data:m}) {
    const mate = mateOf(who), lead = who === host
    if (!mate) return
    if (m.film) (m.film.coda ? env.coda?.() : env.film())?.hear(who,m.film,lead)
    if (m.me && Array.isArray(m.me.p) && m.me.p.length === 12 && m.me.p.every(fine)) {
      mate.tell(m.me,now())
      if (lead) heard = now()
    }
    if (m.me) mate.rests = false
    if (m.away) { mate.away = mate.rests = true; mate.watching = false; if (lead) { heard = now(); squad.held = squad.following } }
    if (m.wreck) { credit = who; wrecks.hear(m.wreck,false,self.id); credit = 0 }
    if (m.thrown && ['grenade','fire','smoke','flash','rocket','knife'].includes(m.thrown.kind)) gear.thrownBy(m.thrown)
    if (m.poured && ['fire','smoke','flash'].includes(m.poured.kind) && m.poured.p?.length === 3 && m.poured.p.every(fine)) gear.pouredBy(m.poured,who)
    if (m.settled && ['tnt','cover'].includes(m.settled.kind) && m.settled.p?.length === 3 && m.settled.p.every(fine) && fine(m.settled.yaw)) gear.settledBy(m.settled,who)
    if (m.uncover) { const c = gear.covers?.list.find(c => c.id === m.uncover && c.by === who); if (c) gear.covers.drop(c) }
    if (m.up && player.down) battle.rise()
    if (m.rolling) roll(who,m.rolling)
    if (squad.lead) {
      if (m.hit) struck(who,m)
      if (m.work?.p?.length === 3 && m.work.p.every(fine) && fine(m.work.power) && m.work.power < 30) camps?.hit(new Vector3().fromArray(m.work.p),m.work.power)
      if (Array.isArray(m.tank) && m.tank.every(fine)) env.tanks?.harm(...m.tank)
      if (fine(m.ram)) env.quarry?.harm(m.ram,m.how)
      if (m.helped && story) story.now.revives[who] = (story.now.revives[who] ?? 0)+1
      if (m.vote) story?.vote(who,m.vote)
      if (m.solve && story) { const move = plain(m.solve); if (!mate.down && may(story,move,mate.position)) story.act(who,move) }
      if (m.kept?.save && m.mode === mode && story && !story.now.save) { story.follow(m.kept); order(m.kept.save.spot) }
      else if (m.kept && (hall.seats.get(who)?.e ?? epoch) !== epoch) receive(who)
      if (m.past) through.add(who)
      // A lost task any of them may begin again; a chapter that is over, only the lead.
      if (m.again && over() && !story?.now.done && !wait()) squad.restart?.()
      if (m.next && story?.now.done) squad.ask?.()
      return
    }
    if (!lead) return
    if (m.fight) take(m.fight)
    if (m.tale && m.tale.e === epoch) { if (m.tale.s) story?.follow(m.tale.s); if (m.tale.c) camps?.follow(m.tale.c) }
    if (m.fell) {
      const man = foes.men[m.fell[0]]
      if (man?.on && !man.dead) {
        const by = m.by === self.id
        foes.fell(man,new Vector3().fromArray(m.p),new Vector3().fromArray(m.w))
        battle.felled({man,part:m.b},by)
      }
    }
    if (m.gain) battle.gain({...m.gain,cue:cue[m.gain.cue] ? m.gain.cue : null})
    if (m.hurt && fine(m.hurt)) player.struck(m.hurt,foes.men[m.n] ?? {march:{position:new Vector3().fromArray(m.p)}},m.how)
    if (m.reset) { epoch = m.reset.e; hall.tell(epoch); squad.redo = !!m.reset.redo; order(beside(motor,m.reset.spot,self.id)) }
  }
  function take(o) {
    if (o.e !== epoch) return
    told = o
    clocks.get(host).hear(o.t,now())
    battle.follow(o.b)
    foes.follow(o.f,o.t)
    foes.special?.watch(o.n)
    guests.follow(o.g)
    env.patrols.watch(o.p)
    env.tanks?.watch(o.k)
    env.quarry?.watch(o.q,o.t)
    env.ward?.watch(o.w,o.t)
    for (const [n,x,y,z,s] of o.s ?? []) if (foes.men[n]) foes.shoot(foes.men[n],muzzle.set(x,y,z),s)
  }
  function struck(who, m) {
    const man = foes.men[m.hit[0]]
    if (!man?.on || man.dead || man.gen !== m.hit[1] || !fine(m.d) || m.d > 1000) return
    credit = who
    const prey = {man,part:m.b,damage:m.d,at:new Vector3().fromArray(m.p)}
    battle.hit(prey,foes.wound(prey,new Vector3().fromArray(m.w)),false)
    credit = 0
  }
  function roll(who, o) {
    const c = clocks.get(who)
    if (who !== host || squad.lead) c.hear(o.t,now())
    drive.heed?.(o.c ?? [],o.t,() => c.at(now()))
    for (const b of o.b ?? []) if (b.seats?.[0] === who) drive.boats?.set(b)
  }
  // At the lead's word all start again: not from within a tick.
  // `spot`: where; a tick in between would have the story set its own; `then`:
  // what is done once they stand there.
  function order(spot, then) { ordered = true; setTimeout(() => { if (spot) ctx.summit = spot; squad.restart?.(); then?.() }) }
  const over = () => battle.state === 'lost' || battle.state === 'won' || !!story?.now.done
  // The last passage (story/last.js) each sees by himself: the lead takes nobody
  // away from it, neither back nor on, as long as it can last.
  const through = new Set()
  let hint = 0, hinted = '', stood = 0
  function wait() {
    if (!squad.on || squad.following || !awaited(env.rest?.() ?? 0,squad.mates,through)) return false
    note('Đợi cả đội xem hết đã')
    return true
  }
  const note = text => { hint = 4; hinted = text }
  squad.wait = wait
  squad.past = () => { if (squad.on && squad.following) send(host,{past:1}) }
  // Asked for by the player here: whether it may be done at once.
  function again() {
    if (ordered) return true
    const what = asked({done:!!story?.now.done,over:over(),lead:!squad.following,mates:squad.mates.length,sure:squad.sure > 0})
    if (what === 'only') note('Chỉ chủ phòng cho cả tổ chơi lại chương được')
    if (what === 'please') send(host,{again:1})
    if (squad.following || wait()) return false
    squad.sure = what === 'sure' ? SURE : 0
    return what === 'yes'
  }
  // `redo`: they asked for the task over again, and did not fall.
  function onReset() {
    const redo = squad.redo && {redo:1}
    squad.redo = ordered = false
    through.clear()
    rounds.length = shots.length = 0
    squad.helping = null
    squad.share = 0
    if (!squad.on || !squad.lead) return
    epoch++
    haven = null
    hall.tell(epoch)
    news.renew()
    all({reset:{e:epoch,spot:{position:[...ctx.summit.position],yaw:ctx.summit.yaw ?? 0,pitch:ctx.summit.pitch ?? .04},...redo}})
  }
  function vote(option) { if (squad.following) send(host,{vote:option}); else story.vote(self.id,option) }
  // A move in a riddle (soldier/riddle/): what came of it, or null where only
  // the lead can tell.
  function solve(move) { if (!squad.following) return story.act(self.id,move); send(host,{solve:move}); return null }
  // On to another chapter, all together. Whether this page is to go itself.
  // With the line down it would get none, only the browser's own word for that,
  // and be gone from the room: it waits, and goes as soon as the line is back.
  let onward = false
  function go(next) {
    if (!squad.on) return null
    if (!hall.link?.open) { onward = true; return false }
    if (squad.following) { send(host,{next:1}); return false }
    return hall.go(next)
  }

  // ---- each tick --------------------------------------------------------
  function step(dt) {
    if (squad.guard > 0) squad.guard -= dt
    if (squad.sure > 0) squad.sure -= dt
    const {link} = hall
    if (!link) return
    const t = now()
    if (squad.following) { const moment = clocks.get(host)?.at(t) ?? null; foes.now(moment); for (const o of [env.quarry,env.ward]) if (o) o.moment = moment }
    for (const m of link.inbox.splice(0)) hear(m)
    for (const m of squad.mates) { m.step(dt,t); if (squad.lead) m.look(); if (t-m.heard > SILENT) m.away = true }
    const inside = kind => squad.mates.filter(m => m.seat?.[0] === kind).map(m => [m.id,m.seat[1],m.seat[2]])
    drive.seated?.(inside('car'))
    drive.boats?.seated(inside('boat'))
    // Not so while he only sees a film: his page plays on behind it.
    squad.held = squad.following && (t-heard > SILENT || !!mateOf(host)?.away && !mateOf(host).watching)
    // A short breath of the lead's page is over before it could be read.
    stood = squad.held ? stood+dt : 0
    if (link.open) squad.note = squad.held ? stood > BREATH ? why() : '' : (hint -= dt) > 0 ? hinted : ''
    assist(dt)
    // Where they were last left in peace, for one who comes late.
    if (squad.lead && (rest += dt) > HAVEN) {
      rest = 0
      if (battle.state === 'calm' && !foes.hunters && !drive.on && !player.down && !env.film()?.on && motor.action.mode === 'ground') haven = {position:motor.position.toArray(),yaw:lens.yaw,pitch:.04}
    }
  }
  // Why all stands still.
  function why() {
    const seat = hall.seats.get(host)
    return heldFor({leader:looks.nameOf(host),gone:seat?.gone ? (now()*1000-seat.gone)/1000 : null,loads:seat && seat.p < 100 ? seat.p : null,paused:!!mateOf(host)?.rests,long:LEAD/1000})
  }
  // Helping one who is down: held for HOLD seconds, standing still.
  function assist(dt) {
    const near = player.down || drive.on ? null : squad.mates.filter(m => m.down && !m.out && m.position.distanceTo(self.position) < HELP).sort((a,b) => a.position.distanceTo(self.position)-b.position.distanceTo(self.position))[0] ?? null
    squad.near = near
    if (!near || !press) { squad.helping = null; squad.share = 0; return }
    if (squad.helping !== near) { squad.helping = near; squad.share = 0 }
    if ((squad.share += dt/HOLD) < 1) return
    send(near.id,{up:1})
    near.down = false
    if (squad.following) send(host,{helped:1})
    else if (story) story.now.revives[self.id] = (story.now.revives[self.id] ?? 0)+1
    squad.helping = null
    squad.share = 0
    say('heal')
  }
  // What he asks this tick: E beside one who is down.
  function read(input) {
    press = !!input.seat && !drive.on
    if (squad.near) input.lean = 0
    if (squad.helping || squad.near && press) { input.x = input.y = input.jump = input.trigger = 0 }
    if (squad.held) for (const key of ['x','y','jump','trigger','sights','throw','nade','knife','use','seat']) input[key] = 0
  }
  // He stands aside while his page is not looked at, and has a moment to look
  // about him as he comes back (aside.js).
  squad.aside = on => {
    if (on) squad.guard = Math.max(squad.guard,EASED)
    else if (self.aside && !battle.down) battle.news = {head:'Cả tổ vẫn đang chơi',line:'Lúc bạn vắng, địch không nhắm vào bạn',time:3}
    self.aside = !!on
  }
  // For the maps.
  squad.marks = () => squad.mates.filter(m => m.known && !m.out).map(m => ({kind:'mate',id:m.id,name:m.name,hue:m.hue,x:m.position.x,z:m.position.z,yaw:m.low.yaw+Math.PI,down:m.down}))
  squad.scene = () => told?.c
  Object.defineProperty(squad,'over',{get:() => !!story?.now.done})
  // A page that stands still, paused or out of view, says so.
  const pulse = setInterval(() => {
    const {link} = hall
    if (!squad.on || hall.waiting || now()-last < .6) return
    // Of what has come in meanwhile only the news is kept, and the last word.
    // Where the others are meanwhile, for the big map.
    for (const {who,data:{me}} of link?.inbox ?? []) if (me && Array.isArray(me.p) && me.p.length === 12 && me.p.every(fine)) mateOf(who)?.seen(me)
    if (link?.inbox.length > 200) link.inbox = link.inbox.filter((m,k,list) => k > list.length-60 || !(m.data.me || m.data.fight || m.data.tale || m.data.rolling))
    all({away:1})
  },500)
  pulse.unref?.()
  // By a link: in at once. The hall has it so from the page's first moment on;
  // the city is there now.
  squad.begin = () => { if (!hall.code && hall.asked.length === 4) hall.join(hall.asked); hall.attach(ears); for (const id of [self.id,...squad.mates.map(m => m.id)]) adorn(id); hall.done() }
  // Of the film before a chapter (soldier/film/): from the lead to all, from the others to him.
  squad.film = data => { if (squad.following) send(host,{film:data}); else if (squad.on) all({film:data}) }
  squad.asked = hall.asked.length === 4 || !!hall.code
  Object.defineProperty(squad,'leading',{get:() => squad.on && squad.lead})
  return squad
}
