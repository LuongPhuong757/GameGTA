// The opening film while the city is still on its way: whoever opens the page
// for the first time may see it at once, in place of the percentage, and with
// its sound, for he has pressed for it. The city comes behind it. Is that there
// first, the story waits for the film (index.js, `early`); is the film over
// first, the percentage is there again.
//
// const early = createEarly(host)
// early.on: it runs; early.seen: it has been, `whole` if to its end;
// early.stage(words, share): how far the city is; early.reel: the film itself,
// for index.js, which shows it if nobody asked for it here.
import {createScreen} from './screen.js'
import {HELD} from './keys.js'
import {createReel} from './reel.js'
import {LONG,WORDS} from './reel-lines.js'

export function createEarly(host, {screenOf = createScreen, reelOf = createReel, frame = f => requestAnimationFrame(f), clock = () => performance.now(), page = globalThis} = {}) {
  const touch = page.matchMedia?.('(hover:none) and (pointer:coarse)').matches
  const button = Object.assign(page.document.createElement('button'),{type:'button',className:'watch',textContent:'▶ Xem phim mở đầu trong lúc tải'})
  let screen = null, down = 0, line = null, words = ''
  const early = {on:false,seen:false,whole:false,reel:null,button,begin,stage,loaded:() => { button.remove(); words = 'Đã tải xong' }}
  // Its beginning is fetched before anyone asks, that it runs as soon as he
  // presses: the browser takes no more than some seconds of it ahead.
  const reel = early.reel = reelOf({prepend() {}})
  button.addEventListener('click',begin)
  host.append(button)

  function begin() {
    if (early.on || early.seen || reel.failed) return
    early.on = true
    button.remove()
    screen = screenOf({number:'',title:'',left:''},touch)
    screen.root.classList.add('early','reeled')
    screen.root.prepend(reel.film)
    // A page that builds a city now and then has no time to say that it still wants it.
    reel.steady = true
    screen.show(true)
    screen.leave.addEventListener('click',() => end(false))
    for (const [type,f] of keys) page.addEventListener(type,f,true)
    reel.play(0,true)
    frame(tick)
  }
  const press = e => {
    e.stopImmediatePropagation()
    if (e.code !== 'Space' && e.code !== 'Enter') return
    e.preventDefault()
    if (!e.repeat) down ||= clock()
  }
  const lift = () => { down = 0 }, hush = e => { if (!screen.leave.contains(e.target)) e.stopImmediatePropagation() }
  const keys = [['keydown',press],['keyup',lift],['blur',lift],['mousedown',hush]]
  function tick() {
    if (!early.on) return
    const now = clock(), t = reel.at, held = down ? (now-down)/1000 : 0
    if (reel.failed || reel.film.ended || t >= LONG) return end(!reel.failed)
    if (held >= HELD) return end(false)
    // Out of sight it stands still.
    if (page.document.hidden) reel.film.pause()
    else reel.play(null,true)
    const said = WORDS.find(l => t >= l[0] && t < l[1]) ?? null
    if (said !== line) { line = said; screen.say(said && {name:said[2],text:said[3]}) }
    screen.skip(Math.min(1,held/HELD),'Bỏ qua ▸',touch ? '' : 'giữ phím cách')
    screen.gate(reel.stalled ? 'Đang mở phim…' : words)
    frame(tick)
  }
  function end(whole) {
    if (!early.on) return
    Object.assign(early,{on:false,seen:true,whole})
    reel.steady = false
    reel.stop()
    for (const [type,f] of keys) page.removeEventListener(type,f,true)
    screen.show(false)
    screen.root.remove()
  }
  function stage(what, share) { if (what) words = what.replace(/…$/,'')+(share < 1 ? ' · '+Math.round(share*100)+'%' : '') }
  return early
}
