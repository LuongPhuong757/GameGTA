// The last passage: after the last word of chapter 10, and before the card. In
// the dark all come down to the foot of the tower; one to three pictures of
// places nobody came to, or none; then each walks along the wall (wall.js) for
// as long as he likes, and there may be somebody who asks him something. Once
// he goes on from there, the last word of all is said (passage.js, WORDS).
//
// Every machine plays it by itself: the story is over and kept, the facts are
// the same for all, and so is what passage.js makes of them. Nobody waits for
// anybody, nobody takes another along: to one after the other his card comes.
//
// const last = createLast(env); last.begin(facts, {late}) once the chapter is
// done, last.ready(facts) some time before; last.tick(dt); last.read(input); last.reset(). While `last.on` there is
// no card; `last.free`: he may walk; `last.hush`: no music, else `last.mood`.
import './last.css'
import {createScreen} from '../film/screen.js'
import {ASKS,HANDS,SHOWN,TIMES,costs,passage} from './passage.js'
import {lasts} from './director.js'
import {beyond,comes,createWall} from './wall.js'
import {READY,still} from './stills.js'

// How long the key is held that goes on; how long it takes till that is
// offered on the wall; when it is over for those who play together, at the
// latest, from the first moment on; how long who asks is waited for.
export const HELD = .6, OFFER = 7, LIMIT = 90
const FADE = .9, NEAR = 4.2, PAUSE = 4.2
// How long, and from how near, it is written who takes a picture down.
const NAMED = 4.5, BY = 5.4

/* What comes one after another, for what passage() gives: [{kind: 'dark',
   'picture', 'ask', 'walk' or 'word', id, long}], together as long as it says
   and the last word besides. One who joins them there comes to the wall and
   what is after it. */
// How long one of the last words stands.
const standing = ([who,text,,more]) => lasts(who,text,more)+.3
export function sequence(p, {late = false} = {}) {
  const dark = {kind:'dark',long:TIMES.edge-.5}, end = {kind:'out',long:.5}, word = p.words.length ? [{kind:'word',long:p.words.reduce((s,l) => s+standing(l),1.2)}] : [], asks = p.asker ? TIMES.asks : 0
  const film = p.pictures.length && !late ? [{kind:'dark',long:TIMES.black/2},...p.pictures.map(id => ({kind:'picture',id,long:TIMES.picture})),{kind:'dark',long:TIMES.black/2}] : []
  const walk = p.seconds-TIMES.edge-asks-(p.pictures.length ? TIMES.black+TIMES.picture*p.pictures.length : 0)
  // Asked first of all, the pictures are what he did not say.
  const first = p.first === 'asker' && !late, ask = {kind:'ask',id:p.asker?.who ?? null,long:asks}
  return first ? [dark,ask,...film,{kind:'walk',long:walk},...word,end] : [dark,...film,{kind:'walk',id:p.asker?.who ?? null,long:walk+asks},...word,end]
}

// Without those pictures no one has drawn yet (stills.js): what they would tell
// is on the wall as well.
export function drawnOnly(p, has = id => READY.has(id)) {
  const pictures = p.pictures.filter(has), gone = p.pictures.length-pictures.length
  if (!gone) return p
  return {...p,pictures,seconds:p.seconds-gone*TIMES.picture-(pictures.length ? 0 : TIMES.black),first:p.asker && !pictures.length ? 'asker' : pictures.length ? p.first : null}
}

/* `env`: {ctx, motor, lens, speech, crew, squad, clear: puts the enemy away,
   ready: gets him on his feet and out of whatever he sits in, over: he has
   seen it}; the rest is
   what it draws with. `left`: how long, at the latest, till all in the room have. */
export function createLast(env, {screenOf = createScreen,wallOf = createWall,picture = still} = {}) {
  const {ctx,motor,lens,crew,squad} = env, touch = globalThis.matchMedia?.('(hover:none) and (pointer:coarse)').matches
  const state = {on:false,free:false,hush:false,mood:'sorrow',ready,begin,tick,read,reset,get step() { return list[k] ?? null },get wall() { return wall },get left() { return age < 0 ? 0 : Math.max(0,LIMIT-age) },facts:null}
  let list = [], k = -1, t = 0, all = 0, held = 0, wall = null, p = null, screen = null, frame = null, shown = null, asked = 0, age = -1, down = false, press = false, sweep = 0, named = 0, spoken = -1
  // Held on from one thing into the next it leaves out only the first.
  const push = e => { if (!state.on || e.code !== 'Enter') return; down = e.type === 'keydown' && (down || !e.repeat); e.preventDefault(); e.stopPropagation() }
  const touched = e => { e.stopPropagation(); press = e.type === 'pointerdown' }

  function build() {
    screen = screenOf({number:'',title:'',left:''},touch)
    screen.root.classList.add('last')
    frame = Object.assign(document.createElement('div'),{className:'still'})
    screen.root.querySelector('.dark').after(frame)
    for (const type of ['keydown','keyup']) addEventListener(type,push,true)
    for (const b of [screen.leave,screen.button]) for (const type of ['pointerdown','pointerup','pointerleave']) b.addEventListener(type,touched)
  }
  // The pictures there may be, fetched while the chapter is on.
  const kept = new Map(), pictureOf = id => kept.get(id) ?? kept.set(id,picture(id)).get(id)
  let got = false
  function ready(facts) { if (got) return; got = true; for (const c of costs(facts)) if (SHOWN.includes(c.id)) pictureOf(c.id).decode?.().catch(() => {}) }
  function begin(facts, {late = false} = {}) {
    if (state.on) return
    if (!screen) build()
    p = picture === still ? drawnOnly(passage(facts)) : passage(facts)
    list = sequence(p,{late})
    Object.assign(state,{on:true,free:false,hush:true,mood:'sorrow',facts})
    k = 0; age = 0; t = all = held = asked = sweep = named = 0; spoken = -1; down = press = false
    screen.show(true)
    screen.dark(0)
  }
  // Under the dark: he, and the wall, are put where they are to be.
  function arrive() {
    if (wall) return
    env.ready?.()
    env.clear?.()
    wall = wallOf(ctx,p)
    const mine = Math.max(0,(squad.id ?? 1)-1), {position,yaw,pitch} = comes(mine%6)
    motor.reset(position,yaw+Math.PI)
    lens.yaw = yaw
    lens.pitch = pitch
  }
  function next() {
    if (shown) { shown = null; frame.replaceChildren(); frame.style.opacity = 0 }
    k++
    t = held = named = 0
    down = press = false
    screen.say(null)
    const s = list[k]
    if (!s) return finish()
    const walks = s.kind === 'walk' || s.kind === 'ask' || s.kind === 'word' || s.kind === 'out'
    if (walks || s.kind === 'dark') arrive()
    state.free = walks && s.kind !== 'out'
    state.hush = !walks || s.kind === 'ask'
    // Where he who rang, or she who has his numbers, still answers.
    if (s.kind === 'word' && p.words[0][0] !== 'Vy') state.mood = 'tender'
    screen.show(!walks,walks)
    screen.root.hidden = false
    document.body.classList.toggle('last-walk',walks)
    screen.dark(s.kind === 'out' || s.kind === 'word' ? 0 : 1)
    // It lies over the dark, and goes back into it.
    if (s.kind === 'picture') frame.replaceChildren(shown = pictureOf(s.id))
  }
  function finish() {
    env.over?.()
    close()
    // Nothing but the card till it is begun anew.
    document.body.classList.toggle('last-walk',true)
  }
  function close() {
    state.on = state.free = state.hush = false
    screen.show(false)
    screen.say(null)
    screen.dark(0)
    document.body.classList.remove('last-walk')
  }
  // Past what is film to the wall; from the wall to the card.
  function past() {
    const s = list[k]
    if (s.kind === 'walk' || s.kind === 'word') { screen.offer(false); env.speech?.stop?.(); return next() }
    const to = list.findIndex((o,i) => i > k && (o.kind === 'walk' || o.kind === 'ask'))
    k = to-1
    next()
  }
  function ask(dt, who) {
    if (!who || asked < 0) return
    const o = wall.people.find(o => o.asks), l = Math.hypot(o.x-motor.position.x,o.z-motor.position.z)
    if (!asked && (l < NEAR || t > 24)) { asked = 1e-6; env.speech?.say?.(...ASKS[who],{radio:false}) }
    if (!asked) return
    asked += dt
    const long = TIMES.asks-PAUSE
    if (asked < long) screen.say({name:ASKS[who][0],text:ASKS[who][1]}); else if (asked-dt < long) screen.say(null)
    if (asked > TIMES.asks) { asked = -1; o.over = true }
  }
  // The last word: a line and then the next, wherever he goes meanwhile.
  function word() {
    let from = .6, at = -1
    for (const [k,l] of p.words.entries()) { if (t < from) break; at = k; from += standing(l) }
    if (at === spoken || t >= from && at === p.words.length-1) { if (t >= from) screen.say(null); return }
    spoken = at
    const [who,text] = p.words[at]
    screen.say(who ? {name:who,text} : null)
    if (who) env.speech?.say?.(who,text)
  }
  // Seen from where he looks, and not behind his back.
  const seen = o => { const x = o.x-motor.position.x, z = o.z-motor.position.z, yaw = lens.yaw ?? 0; return -x*Math.sin(yaw)-z*Math.cos(yaw) > .45*Math.hypot(x,z) }
  // One after another, and never over him who asks.
  function name(dt) {
    if (asked > 0 && asked < TIMES.asks-PAUSE+1.6) { named = 0; return }
    if (named > 0) { if ((named -= dt) <= 0) { named = 0; screen.say(null) } return }
    const o = wall.people.find(o => o.item !== undefined && HANDS[o.id] && !o.told && Math.hypot(o.x-motor.position.x,o.z-motor.position.z) < BY && seen(o))
    if (!o) return
    o.told = true
    named = NAMED
    screen.say({name:HANDS[o.id][0],text:HANDS[o.id][1]})
  }
  function tick(dt) {
    if (age >= 0) age += dt
    if (wall) wall.step(dt,motor.position)
    if (!state.on) return
    t += dt; all += dt
    if ((sweep -= dt) <= 0) { sweep = 1; if (wall) env.clear?.() }
    const s = list[k], together = crew.list.length > 1
    held = (down || press) && s.kind !== 'ask' && s.kind !== 'out' ? held+dt : 0
    if (held >= HELD) { held = 0; return past() }
    if (s.kind === 'dark') screen.dark(k ? 1 : t/s.long*1.4)
    if (s.kind === 'picture') {
      frame.style.opacity = Math.min(1,t/FADE,(s.long-t)/FADE).toFixed(3)
      shown.style.transform = `scale(${(1.03+.035*t/s.long).toFixed(4)})`
    }
    if (s.kind === 'walk' || s.kind === 'ask') {
      screen.dark(1-t/1.4)
      ask(dt,s.id)
      if (t > 1.4) name(dt)
      const talks = asked > 0, close = together && all > LIMIT-3-(list.find(o => o.kind === 'word')?.long ?? 0)
      screen.offer(!talks && all > OFFER && (s.kind === 'walk' && t > OFFER),held/HELD,touch ? 'Giữ để đi tiếp' : 'Giữ Enter để đi tiếp')
      if (s.kind === 'ask' ? asked < 0 : !talks && (beyond(motor.position.x,motor.position.z,wall.items) || close)) return next()
      return
    }
    if (s.kind === 'word') { wall.met = true; word(); screen.offer(t > 2.5,held/HELD,touch ? 'Giữ để đi tiếp' : 'Giữ Enter để đi tiếp') } else if (s.kind === 'out') { screen.dark(t/s.long); screen.offer(false) } else screen.skip(held/HELD,'Bỏ qua',touch ? '' : 'giữ Enter')
    if (t >= s.long) next()
  }
  // No arms here, and nobody hurries: at the pace he does else he is by it in
  // four seconds. And while it is dark or a picture is on, nothing.
  function read(input) {
    if (!state.on) return
    for (const key of ['jump','jumpDown','run','trigger','sights','nade','throw','knife','use','seat','heal','lean']) if (key in input) input[key] = 0
    if (!state.free || list[k]?.kind === 'ask' && t < 1) for (const key of ['x','y','walk']) input[key] = 0
    else input.walk = 1
  }
  function reset() {
    if (state.on) close()
    document.body.classList.remove('last-walk')
    age = -1
    wall?.dispose()
    wall = null
    k = -1
    list = []
  }
  return state
}
