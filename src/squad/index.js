// Playing together, two to five. Every machine moves, draws and shoots for
// its own player. The one that made the room, the lead, also runs the enemies,
// the posts and the story, and tells the others of them a dozen times a
// second; they show what they are told (`following`), and tell it whom their
// rounds have hit. What is hurt of a player is his own machine's to say, and
// so is what he finds.
import {Vector3} from 'three'
import {createLink} from './link.js'
import {createMates,F,MODES} from './mates.js'
import {NADES} from '../ordnance/supply.js'
import {createClock} from './track.js'
import {createLooks} from './looks.js'
import {createDelta} from './delta.js'
import {may,tidy as plain} from '../soldier/riddle/roles.js'
import {ROOM,codeOf,tidy} from './room.js'
import {createVoice} from './voice.js'

// Seconds between two words of the player, of the fight, and of the story.
const OWN = 1/15, FIGHT = 1/12, STORY = .2, CARS = 2
// How near one must be to help another up, and for how long.
export const HELP = 2.3, HOLD = 4
// After so long without a word the lead is taken to have stopped.
const SILENT = 2.5
const cut = v => Math.round(v*100)/100, fine = v => typeof v === 'number' && Number.isFinite(v)
const cue = {wave:1,rest:1,goal:1}
// Whether he was asked, since the page's window opened, who he is.
const MET = 'squad-met', greeted = () => { try { return !!sessionStorage.getItem(MET) } catch { return false } }

// `modeOf`: what is played, as the room knows it: the chapter's number, or e
// for the war for the posts; t after it for the trial mode.
export const modeOf = ({endless, chapter, trial}) => (endless ? 'e' : String(chapter))+(trial ? 't' : '')
// The address for a mode and a room, from this page's own.
export function addressOf(href, mode, code) {
  const url = new URL(href)
  for (const key of ['chapter','endless','thu','phong']) url.searchParams.delete(key)
  if (mode[0] === 'e') url.searchParams.set('endless','')
  else url.searchParams.set('chapter',parseInt(mode))
  if (mode.endsWith('t')) url.searchParams.set('thu','')
  if (code) url.searchParams.set('phong',code)
  url.hash = ''
  return url.href.replace(/=(?=&|$)/g,'')
}
// A place beside `spot` for the k-th of them, on the same ground.
export function beside(motor, spot, k) {
  const [x,y,z] = spot.position
  if (!k) return spot
  for (const r of [1.3,1.9,.9]) for (let n = 0; n < 8; n++) {
    const turn = (k*2.4+n)*.785, u = x+Math.cos(turn)*r, v = z+Math.sin(turn)*r
    const floor = motor.feet.below(u,y+.7,v,1.6)?.y
    if (floor === undefined || !motor.feet.clear(u,floor+.04,v)) continue
    if (motor.geo.cast(new Vector3(x,y+1,z),new Vector3(u,floor+1,v),.1,false) < r-.1) continue
    return {...spot,position:[u,floor+.03,v]}
  }
  return spot
}

/* `env`: what the soldier is made of (soldier/index.js). */
export function createSquad(env) {
  const {ctx, kit, mode, crew, motor, lens, arms, foes, battle, camps, story, scene, gear, wrecks, drive, guests, player, marks, far, say, figure} = env
  const {self} = crew
  const squad = {mode,code:null,on:false,lead:true,note:'',held:false,share:0,helping:null,mates:[],step,send:after,open,join,leave,again,reset:onReset,vote,solve,ask:null,restart:null,go,read,asks:false,mirror:make => make(ctx,kit),
    get following() { return squad.on && !squad.lead }, get id() { return self.id }, get aiming() { return arms.ready }, get name() { return looks.nameOf(self.id) }}
  const mates = createMates(ctx,kit,{marks,say:far,floor:p => motor.feet.below(p.x,p.y+.4,p.z,30)?.y ?? p.y})
  const clocks = new Map(), rounds = [], shots = [], now = () => performance.now()/1000
  let link = null, host = 1, epoch = 0, due = {own:0,fight:0,story:0,cars:0}, last = 0, spoke = 0, shot = 0, arriving = false, world = null, ordered = false, press = false, told = null, heard = 0, credit = 0, word_ = 0
  // What of the story and the posts is news to the others.
  const news = createDelta()
  const send = (who, data) => link?.send(who,data), all = data => send(0,data)
  const voice = squad.voice = createVoice({raw:(bytes, full) => !!link?.raw(bytes,full)})
  const mateOf = id => squad.mates.find(m => m.id === id)
  // Names, colours and what each wears (looks.js); `fresh`: those who came in
  // and have not said yet who they are.
  const fresh = new Set(), looks = squad.looks = createLooks({send,changed:id => { if (id === self.id) figure.adorn(looks.look(id)); else mateOf(id)?.adorn(looks.look(id)) }})
  looks.sort()
  // What is heeded at once, paused or not. Whether it was such.
  function heed(id, data) {
    if (!data?.look) return false
    looks.heard(id,data.look)
    if (fresh.delete(id)) tell(looks.nameOf(id)+' đã vào phòng')
    return true
  }

  // ---- coming and going ------------------------------------------------
  function open() { join(codeOf()) }
  function join(code) {
    code = tidy(code)
    if (code.length !== 4) return false
    leave()
    squad.code = code
    squad.note = 'Đang vào phòng '+code+'…'
    link = createLink({code,mode,on:{room,lost,voice:voice.hear,word:m => heed(m.who,m.data)}})
    const url = addressOf(location.href,mode,code)
    if (url !== location.href) history.replaceState(null,'',url)
    return true
  }
  function leave() {
    if (!link) return
    link.close()
    link = null
    voice.leave()
    for (const m of [...squad.mates]) gone(m)
    if (squad.following) alone()
    Object.assign(squad,{on:false,lead:true,code:null,note:'',held:false})
    self.id = 0
    looks.leave()
    rename(0)
    history.replaceState(null,'',addressOf(location.href,mode,null))
  }
  function rename(id) { drive.rename?.(id); drive.boats?.rename(id) }
  function room(m) {
    if (m.welcome) {
      if (m.host !== m.welcome && m.mode !== mode) { location.replace(addressOf(location.href,m.mode,squad.code)); return }
      const was = squad.on && squad.lead
      self.id = m.welcome
      rename(self.id)
      squad.on = true
      squad.note = ''
      voice.room(m)
      host = m.host
      squad.lead = host === self.id
      looks.enter(squad.code,self.id,m.order ?? m.here)
      for (const id of m.here) if (id !== self.id) come(id)
      if (!squad.lead) { follow(true); arriving = true; told = world = null } else if (!was) follow(false)
      tell(squad.lead ? 'Phòng '+squad.code+' đã mở' : 'Đã vào phòng '+squad.code,'Bạn là '+squad.name)
    }
    if (m.joined) {
      voice.room(m)
      come(m.joined)
      news.renew()
      fresh.add(m.joined)
      looks.came(m.joined,m.order)
      // The lead's page was loaded anew: it knows no more of the story, but
      // those who stayed do.
      if (m.joined === host && squad.following) {
        arriving = true
        told = world = null
        if (story?.now.save) send(host,{kept:story.snapshot(),mode})
      }
    }
    if (m.left) {
      voice.room(m)
      const mate = mateOf(m.left)
      fresh.delete(m.left)
      if (mate) { gone(mate); if (!m.back) tell(mate.name+' đã rời phòng') }
      looks.left(m.left,m.back)
      // The lead's page may only be loading the next chapter.
      if (m.left === host && m.back) heard = now()
    }
    if (m.host) {
      const mine = m.host === self.id
      host = m.host
      if (mine && !squad.lead) { alone(); tell('Bạn là chủ phòng mới','Trở lại chỗ đã lưu') }
    }
  }
  function lost(why) {
    squad.note = why ? why : 'Mất kết nối, đang nối lại…'
    for (const m of [...squad.mates]) gone(m)
    if (why) voice.leave(); else voice.lost()
    if (why) { if (squad.following) alone(); squad.on = false; squad.code = null; link = null; looks.leave(); tell(why) }
  }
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
  // To a teammate who is up, when he comes back by himself.
  battle.back = () => {
    const by = crew.list.filter(c => !c.me && !c.down && !c.away).sort((a,b) => a.position.distanceTo(self.position)-b.position.distanceTo(self.position))[0]
    if (by) { const at = beside(motor,{position:by.position.toArray()},self.id || 1); motor.reset(at.position,motor.yaw,env.clock()) }
  }
  const muzzle = new Vector3()
  env.fired.push(at => { if (squad.on && rounds.length < 12) rounds.push(at.toArray().map(cut)) })

  function word() {
    const {position:p,velocity:v,action} = motor, {boats} = drive
    const car = drive.on && !drive.afloat ? drive.car : null
    const f = (arms.ready ? F.ready : 0)|(arms.sights ? F.sights : 0)|(action.back ? F.back : 0)|(player.down ? F.down : 0)|(battle.out ? F.out : 0)|(env.within() ? F.within : 0)|(gear.weapon === 'rocket' ? F.rocket : 0)|(car ? F.car : 0)|(self.torch ? F.torch : 0)
    const o = {t:cut(now()),p:[p.x,p.y,p.z,motor.yaw,lens.yaw,lens.pitch,v.x,v.y,v.z,motor.runSpeed,action.twist,action.push].map(cut),f,m:Math.max(0,MODES.indexOf(action.mode)),h:Math.round(battle.health)/100,n:arms.shots}
    const {vest,helmet} = gear.armour
    if (vest || helmet) o.v = (vest?.level ?? 0)*4+(helmet?.level ?? 0)
    if (arms.gun.id !== 'rifle') o.q = arms.gun.id
    if (arms.ready) o.o = arms.point.toArray().map(cut)
    if (rounds.length) o.r = rounds.splice(0)
    if (player.down) o.b = Math.ceil(battle.bleed)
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
    if (!squad.on || !link?.open || crew.list.length < 2) return
    for (const key in due) due[key] -= dt
    word_ += dt
    // Where the line is slow the word of this moment is left out for the next.
    if (link.behind) return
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
  function hear({who, data:m}) {
    const mate = mateOf(who), lead = who === host
    if (!mate) return
    if (m.film) env.film()?.hear(who,m.film,lead)
    if (m.me && Array.isArray(m.me.p) && m.me.p.length === 12 && m.me.p.every(fine)) {
      const first = lead && arriving
      mate.tell(m.me,now())
      if (lead) heard = now()
      if (first && world !== null) arrive(mate)
    }
    if (m.away) { mate.away = true; if (lead) { heard = now(); squad.held = squad.following } }
    if (m.wreck) { credit = who; wrecks.hear(m.wreck,false); credit = 0 }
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
      if (m.again && over()) squad.restart?.()
      if (m.next && story?.now.done) squad.ask?.()
      return
    }
    if (!lead) return
    if (m.fight) { world = m.fight.e; take(m.fight) }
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
    if (m.reset) { epoch = m.reset.e; arriving = false; order(beside(motor,m.reset.spot,self.id)) }
    if (m.go) location.href = addressOf(location.href,m.go,squad.code)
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
  // Come in while they play: at the lead's side.
  function arrive(mate) {
    epoch = world
    arriving = false
    order(beside(motor,{position:mate.position.toArray(),yaw:mate.last.p[4],pitch:.04},self.id))
  }
  // At the lead's word all start again: not from within a tick.
  // `spot`: where; a tick in between would have the story set its own.
  function order(spot) { ordered = true; setTimeout(() => { if (spot) ctx.summit = spot; squad.restart?.() }) }
  const over = () => battle.state === 'lost' || battle.state === 'won' || !!story?.now.done
  // Asked for by the player here: whether it may be done at once.
  function again() {
    if (!squad.following || ordered) return true
    if (over()) send(host,{again:1})
    return false
  }
  function onReset() {
    ordered = false
    rounds.length = shots.length = 0
    squad.helping = null
    squad.share = 0
    if (!squad.on || !squad.lead) return
    epoch++
    news.renew()
    all({reset:{e:epoch,spot:{position:[...ctx.summit.position],yaw:ctx.summit.yaw ?? 0,pitch:ctx.summit.pitch ?? .04}}})
  }
  function vote(option) { if (squad.following) send(host,{vote:option}); else story.vote(self.id,option) }
  // A move in a riddle (soldier/riddle/): what came of it, or null where only
  // the lead can tell.
  function solve(move) { if (!squad.following) return story.act(self.id,move); send(host,{solve:move}); return null }
  // On to another chapter, all together. Whether this page is to go itself.
  function go(next) {
    if (!squad.on) return null
    if (squad.following) { send(host,{next:1}); return false }
    all({go:next})
    send(ROOM,{mode:next})
    return addressOf(location.href,next,squad.code)
  }

  // ---- each tick --------------------------------------------------------
  function step(dt) {
    if (!link) return
    const t = now()
    if (squad.following) { const moment = clocks.get(host)?.at(t) ?? null; foes.now(moment); for (const o of [env.quarry,env.ward]) if (o) o.moment = moment }
    for (const m of link.inbox.splice(0)) hear(m)
    for (const m of squad.mates) { m.step(dt,t); if (squad.lead) m.look(); if (t-m.heard > SILENT) m.away = true }
    const inside = kind => squad.mates.filter(m => m.seat?.[0] === kind).map(m => [m.id,m.seat[1],m.seat[2]])
    drive.seated?.(inside('car'))
    drive.boats?.seated(inside('boat'))
    squad.held = squad.following && (t-heard > SILENT || !!mateOf(host)?.away)
    if (link.open) squad.note = squad.held ? 'Chủ phòng đang tạm dừng' : ''
    assist(dt)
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
  // For the maps.
  squad.marks = () => squad.mates.filter(m => m.known && !m.out).map(m => ({kind:'mate',id:m.id,name:m.name,hue:m.hue,x:m.position.x,z:m.position.z,yaw:m.low.yaw+Math.PI,down:m.down}))
  squad.scene = () => told?.c
  Object.defineProperty(squad,'over',{get:() => !!story?.now.done})
  // A page that stands still, paused or out of view, says so.
  const pulse = setInterval(() => {
    if (!squad.on || now()-last < .6) return
    // Of what has come in meanwhile only the news is kept, and the last word.
    // Where the others are meanwhile, for the big map.
    for (const {who,data:{me}} of link?.inbox ?? []) if (me && Array.isArray(me.p) && me.p.length === 12 && me.p.every(fine)) mateOf(who)?.seen(me)
    if (link?.inbox.length > 200) link.inbox = link.inbox.filter((m,k,list) => k > list.length-60 || !(m.data.me || m.data.fight || m.data.tale || m.data.rolling))
    all({away:1})
  },500)
  pulse.unref?.()
  const asked = tidy(new URLSearchParams(globalThis.location?.search ?? '').get('phong'))
  // By a link: in at once, and asked on the way who he is, once a visit; not
  // where chapters are tried out.
  squad.begin = () => { if (asked.length === 4 && join(asked)) squad.asks = !mode.endsWith('t') && !greeted() }
  // Of the film before a chapter (soldier/film/): from the lead to all, from the others to him.
  squad.film = data => { if (squad.following) send(host,{film:data}); else if (squad.on) all({film:data}) }
  squad.asked = asked.length === 4
  Object.defineProperty(squad,'leading',{get:() => squad.on && squad.lead})
  squad.met = () => { squad.asks = false; try { sessionStorage.setItem(MET,'1') } catch { /* private window */ } }
  return squad
}
