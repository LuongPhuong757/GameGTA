// The end of a chapter, after its last word and before the card: out of the
// dark a place or two that show what his choice has cost (coda.js), and back.
// Two pictures of each lie one on the other, the same place in two lights; the
// page only moves them nearer and has one go over into the other, and a little
// steam or dust goes over them: transforms and opacity, nothing else. The city
// is not drawn as long as it is `covered`.
//
// For one alone it is over once he has held Enter or the button; in a room all
// see it together: the lead's machine says how far it is, whoever has seen
// enough asks, and it ends when all have, or the lead holds the key twice as
// long, as with the films (../film/index.js), whose screen it uses. Who comes
// late sees the rest; who comes later still, the card.
//
// const coda = createClosing(env); coda.ready(facts) now and then as the
// chapter draws to its end: what it needs is fetched behind everything else;
// coda.begin(facts, {late}) once it is done; tick(dt); read(input); reset();
// hear(who, m, lead). While `coda.on` there is no card; `coda.told`: it has
// told of somebody who is dead or lost, so the music stays as it is.
import {picture} from '../../again.js'
import './closing.css'
import {createScreen} from '../film/screen.js'
import {cues} from '../film/sounds.js'
import {FORCE,HELD} from '../film/keys.js'
import {codaOf,picturesOf,scenesOf} from './coda.js'

const STAMP = typeof __CODA__ === 'undefined' ? '' : '?v='+__CODA__
export const fileOf = name => new URL('coda/coda-'+name+'.webp'+STAMP,location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,'')).href
// How a picture comes and goes; how near it is at first and at last; how long
// one who has come late waits for the lead's word.
const COME = .7, GO = .6, NEAR = [1.02,1.065], LATE = 1.6
const WIDE = 1920, HIGH = 804
const smooth = (a, b, v) => { const t = Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t) }
const flicker = t => .5+.25*Math.sin(t*7.3)+.15*Math.sin(t*12.9+1)+.1*Math.sin(t*23.1+2)
/* How much of its second light a picture is in, `t` seconds after it came, of
   `long`: a light that goes away, goes out, dies down, fails as a car's does,
   swings, plays as water does, or the morning. */
export const LIGHTS = {
  away:t => 1-smooth(1.1,4.6,t),
  out:(t, long) => { const o = t-(long-2.6); return o < -.25 ? .9+.1*flicker(t) : o < 0 ? 1 : Math.max(0,1-o/.42)**1.5 },
  die:(t, long) => (1-.93*smooth(1.2,long-1,t))*(.86+.14*flicker(t*.6)),
  fail:(t, long) => { const o = t-(long-3.4); return o < 0 ? 1 : o > .75 ? 0 : [1,.25,.8,.1,.45,.05][Math.floor(o*8)] ?? 0 },
  sway:t => .5+.5*Math.sin(t*2.42),
  play:t => .5+.5*Math.sin(t*1.15),
  dawn:(t, long) => smooth(1.4,long-.8,t)
}

// Soft clouds that join up with themselves from top to bottom, once for all.
let cloud = null
function clouds(wide = 96, high = 192) {
  if (cloud) return cloud
  const c = Object.assign(document.createElement('canvas'),{width:wide,height:high}), g = c.getContext('2d'), o = g.createImageData(wide,high), sum = new Float32Array(wide*high)
  let v = 7
  const next = () => (v = v*48271%2147483647)/2147483647
  for (const [n,m,level] of [[6,3,1],[12,6,.55],[24,12,.3]]) {
    const at = Array.from({length:n*(m+1)},next), of = (i, j) => at[i%n*(m+1)+j]
    for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) {
      const a = y/high*n, b = x/wide*m, i = Math.floor(a), j = Math.floor(b), p = smooth(0,1,a-i), q = smooth(0,1,b-j)
      sum[y*wide+x] += level*((of(i,j)*(1-q)+of(i,j+1)*q)*(1-p)+(of(i+1,j)*(1-q)+of(i+1,j+1)*q)*p)
    }
  }
  for (let k = 0; k < sum.length; k++) { o.data.set([255,232,205],4*k); o.data[4*k+3] = 255*smooth(.42,.86,sum[k]/1.85) }
  g.putImageData(o,0,0)
  return cloud = c.toDataURL()
}

/* `env`: {chapter: its number, squad, crew, speech, play: (cue) into the
   page's sound, mouse: (on) the cursor is free}. */
export function createClosing(env, {screenOf = createScreen,imageOf = () => new Image()} = {}) {
  const {squad,crew,speech} = env, touch = globalThis.matchMedia?.('(hover:none) and (pointer:coarse)').matches
  const kept = new Map(), down = new Set()
  let screen = null, frame = null, views = [], score = null, t = 0, k = -1, line = null, held = 0, asks = new Set(), asked = 0, mine = false, told = 0, waits = 0, looked = 0, lent = false
  const state = {on:false,told:false,ready,begin,tick,read,reset,hear,get covered() { return state.on && !waits && t > .45 },get t() { return t },get score() { return score },get scene() { return score?.scenes[k]?.id ?? null },
    // For the tools: to a moment of it, and it stands still there.
    frozen:false,seek(to) { t = to; state.frozen = true; draw() }}
  const others = () => crew.list.filter(c => !c.away).length

  // ---- the pictures ------------------------------------------------------------
  // Fetched once, and kept as they come: unpacked it is only as it is shown.
  function fetched(name) {
    if (!kept.has(name)) { const img = imageOf(); img.decoding = 'async'; img.fetchPriority = 'low'; img.alt = ''; picture(img,fileOf(name)); kept.set(name,img) }
    return kept.get(name)
  }
  // Which there will be is known by then.
  function ready(now, dt = 1) { if ((looked -= dt) > 0) return; looked = 2; for (const name of picturesOf(scenesOf(env.chapter,now))) fetched(name) }
  const place = ([x,y,w,h], how) => { const o = Object.assign(document.createElement('i'),{className:how}); Object.assign(o.style,{left:(x-w/2)/WIDE*100+'%',top:(how === 'glow' ? y-h/2 : y-h*.92)/HIGH*100+'%',width:w/WIDE*100+'%',height:h/HIGH*100+'%'}); return o }
  function viewOf(s) {
    const root = Object.assign(document.createElement('div'),{className:'view'}), a = fetched(s.a), b = s.b ? fetched(s.b) : null, glow = s.glow ? place(s.glow,'glow') : null
    root.style.transformOrigin = `${s.about[0]/WIDE*100}% ${s.about[1]/HIGH*100}%`
    root.append(a)
    if (b) { b.classList.add('over'); root.append(b) }
    if (glow) root.append(glow)
    const airs = [...(s.steam ?? []).map(q => ['steam',q]),...s.smoke ? [['smoke',s.smoke]] : []].map(([how,q],n) => { const o = place(q,how), i = document.createElement('u'); i.style.backgroundImage = `url(${clouds()})`; i.style.animationDelay = -3.7*n+'s'; o.append(i); root.append(o); return {o,how} })
    if (s.dust) { const [x,y,w,h] = s.dust, o = place([x+w/2,y+h*.92,w,h],'dust'); for (let n = 0; n < 14; n++) { const d = document.createElement('b'); Object.assign(d.style,{left:(n*61%97)+'%',top:(n*37%89)+'%',animationDelay:-n*1.9+'s',animationDuration:11+n%5*2+'s'}); o.append(d) } root.append(o); airs.push({o,how:'dust'}) }
    // Unpacked now, in the dark, and not as it is wanted.
    for (const img of [a,b]) img?.decode?.().catch(() => {})
    return {s,root,a,b,glow,airs,seen:false}
  }

  // ---- who asks for what -----------------------------------------------------------
  const push = e => {
    if (!state.on || !['Enter','Space'].includes(e.code)) return
    if (e.type === 'keydown') { if (!e.repeat) down.add(e.code); e.stopPropagation() } else down.delete(e.code)
    e.preventDefault()
  }
  const press = e => { if (state.on) e.stopPropagation() }
  function build() {
    screen = screenOf({number:'',title:'',left:''},touch)
    screen.root.classList.add('coda')
    frame = Object.assign(document.createElement('div'),{className:'frame'})
    screen.root.querySelector('.dark').after(frame)
    screen.leave.addEventListener('click',() => { if (!state.on || waits) return; if (!many() || mine && !squad.following) finish(true); else ask() })
    for (const type of ['keydown','keyup']) addEventListener(type,push,true)
    for (const type of ['pointerdown','mousedown']) addEventListener(type,press,true)
    addEventListener('blur',() => down.clear())
  }
  const many = () => squad.on && others() > 1
  function ask() { if (mine) return; mine = true; asks.add(squad.id); if (squad.following) squad.film({coda:1,ask:1}) }

  // ---- from its beginning to its end --------------------------------------------------
  function begin(now, {late = false} = {}) {
    if (state.on) return false
    const next = codaOf(env.chapter,now)
    if (!next) return false
    // Whoever finds the chapter over comes too late for it, unless the lead
    // is still at it.
    if (late && !squad.following) return false
    if (!screen) build()
    score = next
    Object.assign(state,{on:true,frozen:false})
    t = held = told = asked = 0
    k = -1
    line = null
    mine = false
    asks = new Set()
    down.clear()
    waits = late ? LATE : 0
    if (!waits) open()
    return true
  }
  function open() {
    waits = 0
    speech?.stop()
    speech?.ready?.(score.lines.map(l => [l.who,l.text]))
    views = score.scenes.map(viewOf)
    frame.replaceChildren(...views.map(v => v.root))
    // The cursor, for the button.
    lent = !!env.mouse?.(true)
    screen.show(true)
    screen.dark(0)
  }
  // `cut`: somebody has had it left out.
  function finish(cut) {
    if (!state.on) return
    if (squad.on && !squad.following) squad.film({coda:1,end:1,cut:cut ? 1 : 0})
    if (cut) speech?.stop()
    state.told = score.scenes.some(s => !s.warm)
    close()
  }
  function close() {
    state.on = state.frozen = false
    waits = 0
    down.clear()
    views = []
    if (lent) { lent = false; env.mouse(false) }
    frame.replaceChildren()
    screen.say(null)
    screen.show(false)
    screen.dark(0)
  }
  function tick(dt) {
    if (!state.on || state.frozen) return
    if (waits) { if ((waits -= dt) <= 0) close(); return }
    if (squad.held && squad.following) return
    t += dt
    held = down.size ? held+dt : 0
    const lead = !squad.following, all = many()
    if (held >= HELD) { if (!all && lead) return finish(true); ask() }
    if (lead && all && (held >= FORCE || crew.list.every(c => c.away || asks.has(c.id)))) return finish(true)
    const by = Math.max(asks.size,asked), key = touch ? '' : 'giữ Enter'
    if (!all) screen.skip(held/HELD,'Bỏ qua ▸',key)
    else screen.skip(lead && mine ? held/FORCE : held/HELD,mine ? lead ? `Bỏ qua cho cả phòng (${by}/${others()})` : `Đã xin bỏ qua ${by}/${others()}` : `Xin bỏ qua${by ? ` ${by}/${others()}` : ''} ▸`,mine && !lead ? '' : key)
    if (squad.on && lead && (told -= dt) <= 0) { told = .3; squad.film({coda:1,t:Math.round(t*100)/100,a:asks.size}) }
    if (t >= score.long) return finish(false)
    draw()
  }
  // What another machine says of it; `lead`: it is the lead's.
  function hear(who, m, lead) {
    if (!squad.following) { if (m.ask && state.on) asks.add(who); return }
    if (!lead) return
    if (m.end) { if (state.on) { if (m.cut) speech?.stop(); state.told = true; close() } return }
    if (!Number.isFinite(m.t) || !state.on) return
    if (waits) open()
    asked = Math.max(m.a || 0,mine ? 1 : 0)
    if (Math.abs(m.t-t) > .4) t = m.t
  }

  // ---- the picture ----------------------------------------------------------------------
  function draw() {
    screen.dark(t/.4)
    k = score.scenes.findIndex(s => t >= s.at && t < s.end)
    for (const [n,v] of views.entries()) {
      const {s} = v, here = n === k, u = t-s.at, long = s.end-s.at
      if (here !== v.seen) { v.seen = here; v.root.classList.toggle('on',here); if (here && s.sound && u < 1) env.play?.((bell, out) => cues[s.sound](bell,out,long)) }
      if (!here) continue
      v.root.style.opacity = Math.min(1,u/COME,(long-u)/GO).toFixed(3)
      v.root.style.transform = `scale(${(NEAR[0]+(NEAR[1]-NEAR[0])*u/long).toFixed(5)})`
      const lit = s.light ? LIGHTS[s.light](u,long) : 1
      if (v.b) v.b.style.opacity = lit.toFixed(3)
      if (v.glow) v.glow.style.opacity = (.35+.65*flicker(t)).toFixed(3)
      for (const {o,how} of v.airs) o.style.opacity = how === 'dust' ? .25+.75*lit : how === 'smoke' && s.light === 'out' ? smooth(.15,.6,u-long+2.6)*(1-smooth(1.2,2.3,u-long+2.6)) : 1
    }
    const now = score.lines.find(l => t >= l.at && t < l.end) ?? null
    if (now === line) return
    line = now
    screen.say(line)
    if (line && t-line.at < .4) speech?.say(line.who,line.text,{radio:false})
  }

  function read(input) {
    if (!state.on) return
    // A pad has no keys to hear of.
    if (input.device === 'gamepad' && (input.trigger || input.jump)) down.add('pad'); else down.delete('pad')
    for (const key of Object.keys(input)) if (typeof input[key] === 'number' || typeof input[key] === 'boolean') input[key] = 0
  }
  function reset() { if (state.on) close(); state.told = false; k = -1; t = 0; score = null }
  return state
}
