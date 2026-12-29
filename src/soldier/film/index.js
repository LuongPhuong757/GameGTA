// The films: one before the first chapter, a short one before each of the
// others, made in the city itself while the game runs. As long as one is on
// (`film.on`) the story has not begun, the player asks for nothing and is not
// to be hurt; the city and those who play together go on as ever. The camera
// is put where a picture wants it after the game has put it where it belongs,
// so that it is back there the moment the film lets go.
//
// Seen of itself once a chapter, by whoever begins it anew. After that, and to
// one who is in the middle of it, it is only offered, for a few seconds; after
// a fall never. In a room the lead's machine says when, and how far it is
// (`tell`, `hear`), and all see the same. It ends when it is over, when all
// who are there have held a key, or when the lead has held it twice as long.
//
// const film = createFilm(env)
// film.tick(dt) before all else in a tick; film.pose(pose) before he is drawn;
// film.show(dt) once all has moved; film.read(input); film.reset(done).
import {BRIDGES,OPENING} from './script.js'
import {BRIDGE,along,cutAt,ways} from './bridges.js'
import {createScreen} from './screen.js'
import {createStage,still} from './stage.js'
import {cues} from './sounds.js'
import {opening} from './opening.js'
import {due,partAt,plan} from './plan.js'

export const HELD = .8, FORCE = 1.6, OFFER = 9
const KEY = 'chim-cat-phim', smooth = (a, b, v) => { const t = Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t) }
const book = (keep = globalThis.localStorage) => ({
  get() { try { return JSON.parse(keep.getItem(KEY)) ?? {} } catch { return {} } },
  add(n) { try { keep.setItem(KEY,JSON.stringify({...this.get(),[n]:1})) } catch { /* private window */ } }})

/* `env`: {ctx, kit, plain, figure, wrecks, drive, motor, lens, squad, crew,
   story, chapter, say, play: (cue) into the page's sound, speech: () => who
   speaks (../speech.js) or null, facts: () => what was settled before, begun:
   he is in the middle of it already, asked: ?phim= of the address}. */
export function createFilm(env) {
  const {ctx, motor, lens, squad, crew, story, chapter, say} = env, n = chapter.number, seen = book(), touch = globalThis.matchMedia?.('(hover:none) and (pointer:coarse)').matches
  const first = n === 1, screen = createScreen({number:'Chương '+n,title:chapter.title,left:chapter.left},touch)
  let state = 'new', t = 0, waited = 0, score = null, stage = null, part = -1, line = null, held = 0, pressed = false, hint = 0, asks = new Set(), mine = false, told = 0, fresh = false, cat = null, ended = 0, letGo = false, tuned = 0, chord = 0, passed = 0, gone = false
  const home = {x:0,y:0,z:0}, eye = [0,0,0], look = [0,0,0], keep = {position:ctx.camera.position.clone(),turn:ctx.camera.quaternion.clone(),fov:50}
  const film = {on:true,tick,pose,show,read,reset,hear,play:begin,leave:() => finish(true),
    get state() { return state }, get t() { return t }, get score() { return score }, get part() { return part },
    // For the tools: to a moment of it, all before it gone through in steps.
    seek(to) { if (to < t) { part = -1; stage?.clear() } const from = Math.max(0,score.parts[partAt(score,to)].at); t = from; part = -1; fresh = true; for (; t < to; t += 1/30) picture(1/30); film.frozen = true }, frozen:false}
  const cue = (name, ...more) => env.play((bell, out) => cues[name](bell,out,...more))
  const sound = (name, ...more) => cues[name] ? cue(name,...more) : say(name,...more)
  const make = () => {
    if (stage || !first) return
    stage = createStage(env)
    Object.assign(stage,{home,yaw:0,mix:0,say:sound})
  }
  const parts = () => first ? OPENING : [{id:'cau',...BRIDGE,lines:BRIDGES[n] ?? []}]
  const wanted = () => due({seen:!!seen.get()[n],begun:env.begun,asked:env.asked})
  // Made ready with everything else where it is going to be seen at once.
  if (env.off) { state = 'off'; film.on = false } else if (wanted() === 'play' || squad.asked) make()

  // ---- who asks for what -----------------------------------------------------
  const down = new Set(), playing = () => ['gate','wait','play'].includes(state)
  const push = (e, code) => {
    if (state === 'offer') { if (code === 'Enter' || code === 'offer') down.add(code); return }
    if (!playing()) return
    if (code === 'Escape' || code === 'KeyP') return
    if (e.type === 'keydown') e.stopPropagation()
    hint = 3
    // Any key tells how; the space bar, Enter and the mouse do it.
    if (['Space','Enter','press'].includes(code)) { if (!e.repeat) down.add(code); if (code !== 'press') e.preventDefault() }
    pressed = true
  }
  const let_ = code => down.delete(code)
  const listeners = [['keydown',e => push(e,e.code)],['keyup',e => let_(e.code)],['pointerdown',e => push(e,e.target === screen.button || screen.button.contains(e.target) ? 'offer' : 'press')],
    ['pointerup',() => { let_('press'); let_('offer') }],['pointercancel',() => { let_('press'); let_('offer') }],['blur',() => down.clear()]]
  const listen = on => { for (const [type,f] of listeners) (on ? addEventListener : removeEventListener)(type,f,true) }
  if (!env.off) listen(true)

  // ---- from one to the next ----------------------------------------------------
  const running = () => { let on = false; env.play(bell => { on = bell.state === 'running' }); return on }
  function decide() {
    const what = wanted()
    if (what !== 'play') return what === 'offer' ? offer() : off()
    // Alone, and nothing touched yet: a page may not make a sound before that.
    if (first && !squad.on && !running()) { state = 'gate'; waited = 0; return }
    begin()
  }
  function begin(from = 0) {
    if (gone && first && !stage) gone = false
    make()
    score = plan(parts(),env.facts())
    if (!score.lines.length && !first) return off()
    seen.add(n)
    env.speech()?.ready(score.lines.map(l => [l.who,l.text]))
    Object.assign(film,{on:true,frozen:false})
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
    screen.show(true)
    screen.offer(false)
    screen.gate('')
  }
  function offer() { state = 'offer'; film.on = false; passed = held = 0; down.clear(); screen.show(false,true) }
  function off() { state = 'off'; film.on = false; screen.show(false); down.clear(); if (stage && !gone) { stage.strike(); stage = null; gone = true } }
  // `cut`: left out by someone; else it has run to its end, in his own view.
  function finish(cut) {
    if (state !== 'play' && state !== 'gate') return
    if (squad.on && !squad.following) squad.film({end:1,cut:cut ? 1 : 0})
    env.speech()?.stop()
    if (state === 'gate') { seen.add(n); cut = true }
    letGo = down.size > 0 || cut
    if (cut) { state = 'close'; ended = 0; return }
    story.titled = true
    release()
  }
  function release() {
    stage?.clear()
    ctx.camera.position.copy(keep.position); ctx.camera.quaternion.copy(keep.turn); ctx.camera.fov = keep.fov; ctx.camera.updateProjectionMatrix()
    ctx.cut?.()
    screen.dark(0)
    off()
  }

  // ---- each tick --------------------------------------------------------------------
  function tick(dt) {
    if (state === 'off' || film.frozen) return
    if (state === 'new') {
      // In a room, or on the way into one, the lead says whether there is one.
      if (squad.code && !squad.leading) { state = 'wait'; waited = 0; screen.show(true); screen.dark(1) }
      else decide()
    }
    hint = Math.max(0,hint-dt)
    if (state === 'wait') {
      waited += dt
      screen.dark(1)
      screen.gate(waited > .8 ? 'Đang vào phòng…' : '')
      if (squad.following) { if (story.now.time > 0 || story.now.at > 0 || waited > 12) off() }
      else if (squad.on ? waited > 2.5 : waited > 4) { screen.gate(''); decide() }
      return
    }
    if (state === 'gate') {
      waited += dt
      screen.show(true)
      screen.dark(1)
      screen.gate(waited > .5 ? touch ? 'Chạm để bắt đầu' : 'Bấm chuột hoặc một phím bất kỳ để bắt đầu' : '')
      if (running() || pressed) begin()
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
    if (squad.held && squad.following) return
    t += dt
    hold(dt)
    if (state !== 'play') return
    if (squad.on && !squad.following && (told -= dt) <= 0) { told = .3; squad.film({t:Math.round(t*100)/100,a:asks.size,of:others()}) }
    if (t >= score.long) finish(false)
  }
  const others = () => crew.list.filter(c => !c.away).length
  function hold(dt) {
    held = down.size ? held+dt : 0
    if (held) hint = 3
    const lead = !squad.following, many = squad.on && others() > 1
    if (held >= HELD && !mine) { mine = true; asks.add(squad.id); if (squad.following) squad.film({ask:1}) }
    if (lead && many && (held >= FORCE || crew.list.every(c => c.away || asks.has(c.id)))) return finish(true)
    if (!many && mine && lead) return finish(true)
    const words = !many ? touch ? 'Giữ ngón tay để bỏ qua' : 'Giữ phím cách hoặc chuột để bỏ qua'
      : mine ? `Đã xin bỏ qua ${Math.max(asks.size,film.asked ?? 0)}/${others()}${lead ? ' · giữ thêm để bỏ qua cho cả phòng' : ''}` : (touch ? 'Giữ ngón tay để xin bỏ qua' : 'Giữ phím cách hoặc chuột để xin bỏ qua')+(asks.size || film.asked ? ` · đã có ${Math.max(asks.size,film.asked ?? 0)}/${others()}` : '')
    screen.skip(hint > 0 || many && asks.size > 0,Math.min(1,many && lead && mine ? held/FORCE : held/HELD),words)
  }
  // What another machine says of it (../../squad/index.js); `lead`: it is the lead's.
  function hear(who, m, lead) {
    if (state === 'off' && !m.t) return
    if (!squad.following) { if (m.ask && state === 'play') asks.add(who); return }
    if (!lead) return
    if (m.end) { if (m.cut) finish(true); return }
    if (!Number.isFinite(m.t)) return
    if (state !== 'play' && state !== 'close') begin(m.t)
    film.asked = Math.max(m.a || 0,mine ? 1 : 0)
    if (film.asked) hint = Math.max(hint,1)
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
    if (film.frozen) return picture(0)
    picture(dt)
  }
  function picture(dt) {
    const {camera} = ctx
    keep.position.copy(camera.position); keep.turn.copy(camera.quaternion); keep.fov = camera.fov
    const k = partAt(score,t), p = score.parts[k], at = t-p.at, long = p.end-p.at
    if (!first) bridge(at,long)
    else scene(p,k,at,long,dt)
    if (state === 'play') words()
  }
  function words() {
    const now = score.lines.find(l => t >= l.at && t < l.end) ?? null
    if (now === line) return
    line = now
    screen.say(line)
    if (line && t-line.at < .4) env.speech()?.say(line.who,line.text,{radio:line.radio})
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
    if ((tuned -= dt) <= 0 && !['den','toi','ten'].includes(p.id)) { tuned = 6; cue('bed',chord++) }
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
  function bridge(at, long) {
    const {camera} = ctx, w = ways[n], cut = cutAt(score), over = at >= cut, shot = over ? w.to : w.from, k = Math.min(1,over ? (at-cut)/(long-.2-cut) : at/cut), c = Math.cos(lens.yaw), s = Math.sin(lens.yaw)
    if (part !== +over) { part = +over; ctx.cut?.() }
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
