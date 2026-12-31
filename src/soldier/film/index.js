// The films: one before the first chapter, a short one before each of the
// others, made in the city itself while the game runs. As long as one is on
// (`film.on`) the story has not begun, the player asks for nothing and is not
// to be hurt; the city and those who play together go on as ever. The camera
// is put where a picture wants it after the game has put it where it belongs,
// so that it is back there the moment the film lets go.
//
// It begins of itself for whoever begins the chapter; to one who is in the
// middle of it, it is only offered, for a few seconds; after a fall never. A
// page may make no sound before the first tap: till then it runs without, says
// so, and if little of it has gone by then, it begins again, to be heard. In a room the lead's machine says when, and how far it is
// (`tell`, `hear`), and all see the same. It ends when it is over, when all
// who are there have held a key, or when the lead has held it twice as long.
//
// const film = createFilm(env)
// film.tick(dt) before all else in a tick; film.pose(pose) before he is drawn;
// film.show(dt) once all has moved; film.read(input); film.reset(done).
//
// The first film is a file made beforehand (reel.js), `film.reel` while it is
// on, with a sound of its own; the city's own (opening.js) is there in case.
//
// In a room (../../squad/): `film.squad` {n, names}, how many play and what
// they are called, the lead first, settled as it begins; film.await(): the
// lead's is about to begin; film.watch(): once more for the player alone, from
// the pause menu, `film.alone` meanwhile: the others play on; film.past(): the
// room is past it, for one who comes late.
import {met} from '../story/director.js'
import {BETWEEN,BRIDGES,OPENING} from './script.js'
import {BRIDGE,along,cutAt,ways} from './bridges.js'
import {createScreen} from './screen.js'
import {createStage,still} from './stage.js'
import {cues} from './sounds.js'
import {opening} from './opening.js'
import {between,due,partAt,plan} from './plan.js'
import {createTaken} from './taken.js'
import {FORCE,HELD} from './keys.js'
import {PATIENCE,createReel,reelScore} from './reel.js'

export {FORCE,HELD}
export const OFFER = 9
// How long the lead's next chapter waits for the pages that still load.
export const PATIENT = 25
const smooth = (a, b, v) => { const t = Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t) }

/* `env`: {ctx, kit, plain, figure, wrecks, drive, motor, lens, squad, crew,
   story, chapter, say, play: (cue) into the page's sound, music: () => some is heard, speech: () => who
   speaks (../speech.js) or null, facts: () => what was settled before, begun:
   he is in the middle of it already, asked: ?phim= of the address}. */
export function createFilm(env) {
  const {ctx, motor, lens, squad, crew, story, chapter, say} = env, n = chapter.number, touch = globalThis.matchMedia?.('(hover:none) and (pointer:coarse)').matches
  const first = n === 1, screen = createScreen({number:'Chương '+n,title:chapter.title,left:chapter.left},touch)
  let state = 'new', t = 0, waited = 0, score = null, stage = null, part = -1, line = null, held = 0, asks = new Set(), mine = false, dumb = false, lent = false, told = 0, fresh = false, cat = null, ended = 0, letGo = false, taken = null, tuned = 0, chord = 0, passed = 0, gone = false, sure = false, view = null
  const reel = first && !env.off && !env.plainly && globalThis.document?.createElement ? env.early?.reel ?? createReel(screen.root) : null
  let rolls = false, jump = false, over = Infinity, awaits = 0
  const home = {x:0,y:0,z:0}, eye = [0,0,0], look = [0,0,0], keep = {position:ctx.camera.position.clone(),turn:ctx.camera.quaternion.clone(),fov:50}
  const film = {on:true,tick,pose,show,read,reset,hear,play:() => { if (!env.off) begin() },leave:() => finish(true),await:expect,watch,apart,past,alone:false,intro:first,squad:squad.cast?.() ?? {n:1,names:['Cắt']},
    get reel() { return (rolls || state === 'early') && film.on },get state() { return state }, get t() { return t }, get score() { return score }, get part() { return part },
    // For the tools: to a moment of it, all before it gone through in steps.
    seek(to) { if (to < t) { part = -1; stage?.clear(); taken?.clear() } const from = Math.max(0,score.parts[partAt(score,to)].at); t = from; part = -1; fresh = true; for (; t < to; t += 1/30) picture(1/30); film.frozen = true }, frozen:false}
  const cue = (name, ...more) => env.play((bell, out) => cues[name](bell,out,...more))
  const sound = (name, ...more) => cues[name] ? cue(name,...more) : say(name,...more)
  // What is seen between the two pictures of a short one, if anything is.
  const middle = () => first ? null : BETWEEN[n]?.find(o => met(o.when,env.facts())) ?? null
  // Whether the file is what is going to be shown.
  const filed = () => !!reel && !reel.failed
  const make = () => {
    if (first && filed()) return
    if (!first) { if (!taken && middle()) taken = createTaken(env); return }
    if (stage) return
    stage = createStage(env)
    Object.assign(stage,{home,yaw:0,mix:0,say:sound})
  }
  function written() {
    const facts = env.facts()
    if (rolls) return reelScore()
    if (first) return plan(OPENING,facts)
    const whole = plan([{id:'cau',...BRIDGE,lines:BRIDGES[n] ?? []}],facts)
    return between(whole,cutAt(whole),middle(),facts)
  }
  const wanted = () => due({begun:env.begun,asked:env.asked})
  // Made ready with everything else where it is going to be seen at once.
  if (env.off) { state = 'off'; film.on = false } else if (wanted() === 'play' || squad.asked) make()

  // ---- who asks for what -----------------------------------------------------
  const down = new Set(), playing = () => ['wait','play'].includes(state)
  const push = (e, code) => {
    if (state === 'offer') { if (code === 'Enter' || code === 'offer') down.add(code); return }
    if (!playing()) return
    if (code === 'Escape' || code === 'KeyP') return
    if (e.type === 'keydown') e.stopPropagation()
    if (code === 'Space' || code === 'Enter') { if (!e.repeat) down.add(code); e.preventDefault() }
    // The cursor stays free for the button; the game has it again at the end.
    if (code === 'press') { e.stopPropagation(); lent ||= !touch }
  }
  const let_ = code => down.delete(code)
  // The button: gone at once for one alone; in a room it is asked for, and the
  // lead, who asks a second time, takes all along.
  screen.leave.addEventListener('click',() => {
    if (state !== 'play') return
    if (!squad.on || film.alone || others() < 2 || mine && !squad.following) return finish(true)
    ask()
  })
  function ask() { if (mine) return; mine = true; asks.add(squad.id); if (squad.following) squad.film({ask:1}) }
  const listeners = [['keydown',e => push(e,e.code)],['keyup',e => let_(e.code)],['pointerdown',e => push(e,screen.leave.contains(e.target) ? 'leave' : screen.button.contains(e.target) ? 'offer' : 'press')],
    // Nor does the press take the mouse for the game.
    ['mousedown',e => { if (playing()) e.stopPropagation() }],['pointerup',() => let_('offer')],['pointercancel',() => let_('offer')],['blur',() => down.clear()]]
  const listen = on => { heard = on; for (const [type,f] of listeners) (on ? addEventListener : removeEventListener)(type,f,true) }
  let heard = false
  if (!env.off) listen(true)

  // Who of the squad has not loaded yet, by name.
  const slow = () => squad.hall ? squad.hall.slow.map(squad.hall.nameOf) : []

  // ---- from one to the next ----------------------------------------------------
  function decide() {
    // He looks at it already, or has (early.js).
    if (first && env.early?.on) { state = 'early'; screen.show(true); screen.dark(1); return }
    if (first && env.early?.seen) { story.titled ||= env.early.whole; return off() }
    const what = wanted()
    if (what !== 'play') return what === 'offer' ? offer() : off()
    begin()
  }
  function begin(from = 0) {
    if (gone && first && !stage) gone = false
    rolls = filed() && (reel.ready || awaits < PATIENCE)
    if (!rolls && reel) reel.failed = true
    awaits = 0
    jump = true
    if (rolls && reel.film.parentNode !== screen.root) screen.root.prepend(reel.film)
    make()
    score = written()
    screen.root.classList.toggle('reeled',rolls)
    if (!score.lines.length && !first) return off()
    if (!rolls) env.speech()?.ready(score.lines.map(l => [l.who,l.text]))
    if (squad.cast) film.squad = squad.cast()
    Object.assign(film,{on:true,frozen:false})
    sure = false
    state = 'play'
    t = from
    part = -1
    line = null
    fresh = true
    held = tuned = chord = 0
    mine = false
    asks = new Set()
    film.asked = 0
    down.clear()
    home.x = motor.position.x; home.y = motor.position.y; home.z = motor.position.z
    // As the chapter has him stand, whoever looked about meanwhile.
    const {yaw = 0,pitch = .04} = ctx.summit ?? {}
    const turn = first ? 0 : ways[n].turn ?? 0
    lens.yaw = yaw+turn
    if (turn) motor.yaw = lens.yaw+Math.PI
    lens.pitch = pitch
    if (stage) stage.yaw = yaw
    dumb = !['off','running'].includes(env.sound())
    screen.show(true)
    screen.offer(false)
    screen.gate('')
    // The cursor, for the button.
    lent = env.mouse?.(true) || lent
  }
  function offer() { state = 'offer'; film.on = false; passed = held = 0; down.clear(); screen.show(false,true) }
  function off() { state = 'off'; film.on = false; if (rolls) reel.stop(); screen.show(false); down.clear(); if (stage && !gone) { stage.strike(); stage = null; gone = true } taken?.strike(); taken = null }
  // `cut`: left out by someone; else it has run to its end, in his own view.
  function finish(cut) {
    if (state !== 'play') return
    over = cut ? Infinity : t
    if (squad.on && !squad.following && !film.alone) squad.film({end:1,cut:cut ? 1 : 0})
    env.speech()?.stop()
    letGo = down.size > 0 || cut
    if (cut) { state = 'close'; ended = 0; return }
    story.titled = true
    release()
  }
  function release() {
    stage?.clear()
    taken?.clear()
    ctx.camera.position.copy(keep.position); ctx.camera.quaternion.copy(keep.turn); ctx.camera.fov = keep.fov; ctx.camera.updateProjectionMatrix()
    ctx.cut?.()
    screen.dark(0)
    off()
    if (lent) { lent = false; env.mouse(false) }
    if (view) { lens.yaw = view.yaw; lens.pitch = view.pitch; view = null }
    if (film.alone) { film.alone = crew.self.away = false; squad.guard = Math.max(squad.guard ?? 0,3) }
  }
  // The lead has said that all begin: dark till his first word of it.
  function expect() { if (env.off || state === 'play') return; state = 'wait'; waited = 0; sure = true; film.on = true; screen.show(true); screen.offer(false); screen.dark(1) }
  // Out of the room while waiting for its lead's.
  function apart() { sure = false; if (state === 'wait') off() }
  // Come late, into a chapter that plays: there is none to wait for.
  function past() { sure = false; if (state === 'new' || state === 'wait') { story.titled = true; off() } }
  // For him alone, not from within anything else: whether it is on. To the
  // others he is away as long as it lasts, and nobody goes for him.
  function watch() {
    if (film.on || crew.self.down || crew.drive?.on || squad.held) return false
    if (!heard) listen(true)
    view = {yaw:lens.yaw,pitch:lens.pitch}
    film.alone = crew.self.away = true
    begin()
    if (state === 'play') return true
    film.alone = crew.self.away = false
    view = null
    return false
  }

  // ---- each tick --------------------------------------------------------------------
  function tick(dt) {
    if (state === 'off' || film.frozen) return
    if (state === 'new') {
      // In a room, or on the way into one, the lead says whether there is one.
      // The lead, on to the next chapter, waits for those who still load it.
      if (squad.code && (!squad.leading || slow().length)) { state = 'wait'; waited = 0; screen.show(true); screen.dark(1) }
      else decide()
    }
    if (state === 'wait') {
      waited += dt
      screen.dark(1)
      const late = squad.leading ? slow() : []
      screen.gate(waited > .8 ? late.length ? 'Đang đợi '+late.join(', ')+'…' : squad.on ? 'Chờ một chút…' : 'Đang vào phòng…' : '')
      if (squad.following) { if (!sure && (story.now.time > 0 || story.now.at > 0) || waited > (sure ? 12 : PATIENT+8)) off() }
      else if (late.length && waited < PATIENT) return
      else if (squad.leading || waited > 4) { screen.gate(''); decide() }
      return
    }
    if (state === 'early') {
      if (env.early.on) return
      story.titled ||= env.early.whole
      screen.show(true)
      letGo = true
      ended = 0
      state = 'close'
      return
    }
    if (state === 'offer') {
      // Only while the chapter has hardly begun.
      passed += dt
      const v = passed < OFFER && (story.now.at <= 0) && !squad.following
      held = down.size ? held+dt : 0
      if (!v) return off()
      screen.offer(true,Math.min(1,held/.5),touch ? 'Giữ để xem đoạn phim đầu chương' : 'Giữ Enter để xem đoạn phim đầu chương')
      if (held >= .5) { story.restart(); begin() }
      return
    }
    if (state === 'close') {
      ended += dt
      screen.say(null)
      screen.dark(ended/.3)
      if (ended >= .34) release()
      return
    }
    if (squad.held && squad.following && !film.alone) return
    if (!roll(dt)) return
    if (dumb) hear1()
    hold(dt)
    if (state !== 'play') return
    if (squad.on && !squad.following && !film.alone && (told -= dt) <= 0) { told = .3; squad.film({t:Math.round(t*100)/100,a:asks.size,of:others()}) }
    if (t >= score.long) finish(false)
  }
  // On by as much as goes by, or with the file as it runs; false: not yet. The
  // others go by the lead's word (hear).
  function roll(dt) {
    if (!rolls) { t += dt; return true }
    if (reel.failed || !reel.ready && t < .1 && awaits > PATIENCE) { rolls = false; reel.failed = true; const from = t; begin(Math.min(from,1)); return false }
    const loud = ['running'].includes(env.sound()), led = squad.following && !film.alone
    if (t < .1 && !reel.ready) { awaits += dt; screen.dark(1); screen.gate(awaits > 1 ? 'Đang mở phim…' : ''); reel.play(null,false); reel.film.pause(); hold(dt); return false }
    if (awaits) { awaits = 0; screen.gate('') }
    if (led) { t += dt; reel.play(t,loud) }
    else { reel.play(jump ? t : null,loud); jump = false; if (!reel.film.seeking) t = reel.at }
    if (reel.film.ended) t = score.long
    screen.dark(0)
    return true
  }
  const others = () => crew.list.filter(c => !c.away).length
  // The first tap has let the sound on.
  function hear1() {
    const now = env.sound()
    if (now === 'off' || now === 'running') {
      dumb = false
      screen.gate('')
      if (!squad.on && t < Math.min(20,score.long/2)) { stage?.clear(); taken?.clear(); t = 0; part = -1; line = null; fresh = jump = true }
    } else screen.gate(t > .8 ? touch ? 'Chạm để bật tiếng' : 'Bấm chuột hoặc một phím bất kỳ để bật tiếng' : '')
  }
  function hold(dt) {
    held = down.size ? held+dt : 0
    const lead = !squad.following, many = squad.on && !film.alone && others() > 1
    if (held >= HELD) { if (!many && lead) return finish(true); ask() }
    if (lead && many && (held >= FORCE || crew.list.every(c => c.away || asks.has(c.id)))) return finish(true)
    const by = Math.max(asks.size,film.asked ?? 0), key = touch ? '' : 'giữ phím cách'
    if (!many) screen.skip(held/HELD,'Bỏ qua ▸',key)
    else screen.skip(lead && mine ? held/FORCE : held/HELD,mine ? lead ? `Bỏ qua cho cả phòng (${by}/${others()})` : `Đã xin bỏ qua ${by}/${others()}` : `Xin bỏ qua${by ? ` ${by}/${others()}` : ''} ▸`,mine && !lead ? '' : key)
  }
  // What another machine says of it (../../squad/index.js); `lead`: it is the lead's.
  function hear(who, m, lead) {
    if (film.alone || state === 'off' && !m.t) return
    if (!squad.following) { if (m.ask && state === 'play') asks.add(who); return }
    if (!lead) return
    if (m.end) { if (m.cut) finish(true); return }
    // The lead's is a little longer than his own was.
    if (!Number.isFinite(m.t) || state === 'off' && m.t >= over-2) return
    if (state !== 'play' && state !== 'close') begin(m.t)
    film.asked = Math.max(m.a || 0,mine ? 1 : 0)
    if (Math.abs(m.t-t) > .4) { t = m.t; if (score && t < (score.parts[part]?.at ?? 0)) part = -1 }
  }

  // ---- the picture ---------------------------------------------------------------------
  function pose(p) {
    if (!cat) return
    const {root} = env.figure, {x,y,z,yaw,gun,badge,...more} = cat
    Object.assign(p,still(),{hold:p.hold},more)
    root.position.set(x,y,z)
    root.rotation.set(0,yaw,0)
  }
  function show(dt) {
    if (!film.on || !score || state !== 'play' && state !== 'close') return
    if (rolls) { if (state === 'play') words(); return }
    if (film.frozen) return picture(0)
    picture(dt)
  }
  function picture(dt) {
    const {camera} = ctx
    keep.position.copy(camera.position); keep.turn.copy(camera.quaternion); keep.fov = camera.fov
    const k = partAt(score,t), p = score.parts[k], at = t-p.at, long = p.end-p.at
    if (first) scene(p,k,at,long,dt)
    else if (taken && p.id !== 'cau' && p.id !== 'cau-2') caught(p,at,long,dt)
    else { if (score.by) taken?.clear(); bridge(t < score.cut ? t : Math.max(score.cut,t-score.by),score.long-score.by,score.cut) }
    if (state === 'play') words()
  }
  function words() {
    const now = score.lines.find(l => t >= l.at && t < l.end) ?? null
    if (now === line) return
    line = now
    screen.say(line)
    if (line && !rolls && t-line.at < .4) env.speech()?.say(line.who,line.text,{radio:line.radio})
  }
  // How dark it is `at` seconds into a picture `long` seconds long.
  const FADES = {san:[1.6,.5],tang:[.6,.7],pho:[.5,0],tram:[0,.4],thu:[.5,.35],tin:[.35,.3],vang:[.3,.5],cong:[.4,.3],cua:[.4,0],don:[0,.25],den:[.25,0],day:[1.1,0]}
  function scene(p, k, at, long, dt) {
    const it = opening[p.id], s = stage, {camera} = ctx
    if (k !== part) {
      part = k
      s.clear()
      s.mix = 0
      s.spoken = Math.max(0,...score.lines.filter(l => l.at >= p.at && l.at < p.end).map(l => l.end-p.at))
      s.first = Math.min(long,...score.lines.filter(l => l.at >= p.at && l.at < p.end).map(l => l.at-p.at))
      it.on?.(s)
      ctx.cut?.()
      fresh = true
    }
    // Where there is music (../score.js) there are no chords of its own.
    if ((tuned -= dt) <= 0 && !env.music?.() && !['den','toi','ten'].includes(p.id)) { tuned = 6; cue('bed',chord++) }
    it.draw(s,at,long,dt)
    cat = it.cat?.(s,at,long) ?? null
    const {figure} = env, shown = !!cat
    figure.body.visible = shown
    if (!shown || !cat.gun) figure.gun.visible = figure.mag.visible = figure.shade.visible = false
    else figure.gun.visible = figure.shade.visible = true
    if (shown && cat.badge) s.mine.place(); else s.mine.mesh.visible = false
    if (s.mix) {
      camera.position.lerp(keep.position,s.mix)
      camera.quaternion.slerp(keep.turn,s.mix)
      camera.fov += (keep.fov-camera.fov)*s.mix
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
    const [come,go] = FADES[p.id] ?? [0,0]
    screen.dark(it.black ? 1 : Math.max(come ? 1-at/come : 0,go ? 1-(long-at)/go : 0))
    screen.title(!!it.title && at < long-.5)
  }
  // What came between, whole, from dark to dark.
  function caught(p, at, long, dt) {
    if (part !== p.id) { part = p.id; ctx.cut?.() }
    taken.draw(p.id,at,long,dt,score.lines.filter(l => l.at >= p.at && l.at < p.end).map(l => ({at:l.at-p.at,end:l.end-p.at})),sound)
    screen.dark(Math.max(1-at/.7,1-(long-at)/.8))
    screen.title(false)
  }
  function bridge(at, long, cut) {
    const {camera} = ctx, w = ways[n], over = at >= cut, shot = over ? w.to : w.from, k = Math.min(1,over ? (at-cut)/(long-.2-cut) : at/cut), c = Math.cos(lens.yaw), s = Math.sin(lens.yaw)
    if (part !== (over ? 'to' : 'from')) { part = over ? 'to' : 'from'; ctx.cut?.() }
    along(shot.eye,k,eye,over)
    along(shot.look,k,look,over)
    const put = ([r,h,f]) => [home.x+r*c-f*s,home.y+h,home.z-r*s-f*c]
    camera.position.set(...put(eye))
    camera.up.set(0,1,0)
    camera.lookAt(...put(look))
    const m = over ? smooth(.55,1,k) : 0, fov = shot.fov ?? 44
    camera.position.lerp(keep.position,m)
    camera.quaternion.slerp(keep.turn,m)
    camera.fov = fov+(keep.fov-fov)*m
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    screen.dark(Math.max(1-at/1.2,1-Math.abs(at-cut)/.2))
    screen.title(at > .9 && at < Math.min(5.2,cut-.4),true)
  }

  // ---- what the player asks ---------------------------------------------------------------
  function read(next) {
    if (state === 'off' || state === 'offer') {
      // What he held to leave it out is no shot and no jump.
      if (letGo) { if (next.trigger || next.jump) next.trigger = next.jump = next.jumpDown = 0; else letGo = false }
      return
    }
    // A pad has no keys to hear of.
    const pad = next.device === 'gamepad' || !down.size && (next.trigger || next.jump)
    if (pad && playing()) down.add('pad'); else down.delete('pad')
    for (const key of Object.keys(next)) if (typeof next[key] === 'number' || typeof next[key] === 'boolean') next[key] = 0
  }
  // The game has put him back. `done`: the chapter was over, and begins anew.
  function reset(done) {
    fresh = true
    if (env.off || film.on) return
    if (state === 'offer') off()
    if (done) offer()
  }
  Object.defineProperty(film,'fresh',{get() { const f = fresh; fresh = false; return f && !!cat }})
  return film
}
