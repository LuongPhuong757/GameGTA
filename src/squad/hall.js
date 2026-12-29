// The room as the page knows it, from its first moment on, long before there
// is a city: who is in it, how far each has loaded, and whether it has begun.
// Whoever makes a room, or comes into one that has not begun, waits (lobby.js)
// till the lead says so; meanwhile nothing of the chapter runs. Into one that
// plays he goes as soon as his city is there (index.js), and is told what has
// happened. The names, the looks and the voices are the hall's, for they are
// needed while all is still loading; the game joins it later (`attach`).
//
// What pages say to each other here is heeded at once, for a page that waits
// has no ticks: {look}, {hall: {p, e}} how much of the city is there, 100
// being all, and then `e` which beginning of the fight he knows (index.js);
// {begin: {n, names, anew}} from the lead; {go: mode} from him, on to another
// chapter; {recap: [lines]} from him to one who came late.
import {createLink} from './link.js'
import {createLooks} from './looks.js'
import {createVoice} from './voice.js'
import {ROOM,codeOf,tidy} from './room.js'

const MODE = /^(?:10|[1-9]|e)t?$/
// By how much more of the city it is told again.
const STEP = 8
// The room this window is in for good: whoever loads the next chapter, or the
// same one anew, is no newcomer.
const IN = 'squad-in'
const tab = {read() { try { return sessionStorage.getItem(IN) } catch { return null } },write(code) { try { if (code) sessionStorage.setItem(IN,code); else sessionStorage.removeItem(IN) } catch { /* private window */ } }}
const clean = lines => (Array.isArray(lines) ? lines : []).filter(l => typeof l === 'string' && l).slice(0,4).map(l => l.slice(0,160))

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

// The one to send to others: without what is this page's own affair.
export function inviteOf(href, mode, code) {
  const url = new URL(href)
  for (const key of ['quality','phim']) url.searchParams.delete(key)
  return addressOf(url.href,mode,code)
}

/* `mode`: what this page plays. `env`, for the tests: {link, looks, voice,
   place: what `location` is, stay: {read(), write(code)}, now}. */
export function createHall({mode, link:dial = createLink, looks:l = null, voice:v = null, place = globalThis.location, stay = tab, now = () => performance.now(), address = url => globalThis.history?.replaceState(null,'',url)}) {
  const trial = mode.endsWith('t'), seats = new Map(), watch = new Set()
  const hall = {mode,code:null,on:false,id:0,host:1,note:'',begun:false,anew:true,recap:null,newcomer:false,going:false,made:false,seats,watch,percent:0,ready:false,
    // Whether the city stands still behind the page for those who wait.
    get waiting() { return !!hall.code && !hall.begun },
    get leading() { return !hall.code || hall.id === hall.host },
    get here() { return [...seats].filter(([,s]) => !s.gone).map(([id]) => id) },
    // Who of them has not loaded yet, but for this page.
    get slow() { return hall.here.filter(id => id !== hall.id && seats.get(id).p < 100) },
    open,join,leave,load,done,attach,begin,go,company,tell,settle:() => { settled(); paint() },send:(who, data) => link?.send(who,data),raw:(bytes, full) => !!link?.raw(bytes,full),nameOf:id => looks.nameOf(id),
    get link() { return link }}
  // The game's own ears (index.js), once there is one.
  let link = null, game = null, epoch = null, said = -1
  const looks = hall.looks = l ?? createLooks({send:hall.send,changed:id => { game?.adorn(id); paint() }})
  const voice = hall.voice = v ?? createVoice({raw:hall.raw})
  looks.sort()
  function paint() { for (const f of watch) f() }

  // ---- in and out -------------------------------------------------------
  function open() { join(codeOf(),true) }
  function join(code, made = false) {
    code = tidy(code)
    if (code.length !== 4) return false
    leave()
    Object.assign(hall,{code,made,note:'Đang vào phòng '+code+'…',newcomer:stay.read() !== code})
    link = dial({code,mode,place,on:{room,lost,voice:voice.hear,word}})
    const url = addressOf(place.href,mode,code)
    if (url !== place.href) address(url)
    paint()
    return true
  }
  function leave() {
    if (!link) return
    link.close()
    out()
    game?.left?.()
    address(addressOf(place.href,mode,null))
    paint()
  }
  function out() {
    link = null
    voice.leave()
    seats.clear()
    stay.write(null)
    looks.leave()
    said = -1
    epoch = null
    Object.assign(hall,{on:false,code:null,id:0,host:1,note:'',begun:false,recap:null,newcomer:false,made:false})
  }
  function lost(why) {
    hall.note = why ? why : 'Mất kết nối, đang nối lại…'
    said = -1
    if (why) { out(); hall.note = why } else { voice.lost(); for (const s of seats.values()) s.gone ||= now() }
    game?.lost(why)
    paint()
  }
  function room(m) {
    if (m.welcome) {
      // They play another chapter, or have gone on to it.
      if (m.host !== m.welcome && m.mode !== mode) { hall.going = true; place.replace(addressOf(place.href,m.mode,hall.code)); return }
      Object.assign(hall,{on:true,id:m.welcome,host:m.host,note:''})
      // Begun once, it stays so for this page, even if the server has been
      // started anew and knows nothing of it.
      if (m.begun || trial) hall.begun = true
      if (hall.begun) { if (m.host === m.welcome) link.send(ROOM,{begun:true}); if (!hall.newcomer || m.host === m.welcome) settled() }
      for (const id of [...seats.keys()]) if (!m.here.includes(id) && id !== m.welcome) seats.delete(id)
      // How far each has loaded he says himself, now that we are here.
      for (const id of m.here) seat(id).p = 0
      voice.room(m)
      looks.enter(hall.code,hall.id,m.order ?? m.here)
      if (!hall.ready) link.send(ROOM,{idle:1})
      report(true)
      game?.welcome()
    }
    if (m.joined) {
      Object.assign(seat(m.joined),{p:0,e:null})
      voice.room(m)
      looks.came(m.joined,m.order)
      report(true,m.joined)
      game?.joined(m.joined)
    }
    if (m.left) {
      voice.room(m)
      if (m.back && seats.has(m.left)) seats.get(m.left).gone ||= now(); else seats.delete(m.left)
      game?.gone(m.left,m.back)
      looks.left(m.left,m.back)
    }
    if (m.host) { const was = hall.host; hall.host = m.host; if (m.host !== was) game?.led(was) }
    paint()
  }
  const seat = id => { let s = seats.get(id); if (!s) seats.set(id,s = {p:0,e:null,gone:0}); s.gone = 0; return s }
  // In it for good: from now on he comes back as one of them.
  function settled() { hall.newcomer = false; stay.write(hall.code) }

  // ---- how far the city is ------------------------------------------------
  // `v` from 0 to 1; whole only once the game can be played (`done`).
  function load(v) { hall.percent = Math.max(hall.percent,Math.min(99,Math.floor(v*100))); report() }
  function done() { hall.ready = true; hall.percent = 100; link?.send(ROOM,{idle:0}); report() }
  function report(whole = false, to = 0) {
    if (!hall.on) return
    const s = seats.get(hall.id)
    if (s) s.p = hall.percent
    if (!whole && hall.percent < 100 && hall.percent < said+STEP) return
    if (!to) said = hall.percent
    link.send(to,{hall:{p:hall.percent,...hall.ready && epoch !== null && {e:epoch}}})
    paint()
  }
  // Which beginning of the fight this page is in (index.js).
  function tell(e) { epoch = e }

  // ---- what is heeded at once. Whether it was -----------------------------
  function word({who, data}) {
    if (!data || typeof data !== 'object') return true
    const lead = who === hall.host
    if (data.look) { looks.heard(who,data.look); game?.named(who); paint(); return true }
    if (data.hall) {
      const s = seat(who), was = s.p
      s.p = Math.max(0,Math.min(100,Math.floor(+data.hall.p) || 0))
      s.e = data.hall.e ?? null
      if (s.p === 100 && was < 100) game?.ready(who,s.e)
      paint()
      return true
    }
    if (data.begin) { if (lead && !hall.begun) start(data.begin); return true }
    if (data.go) { if (lead && MODE.test(data.go)) { hall.going = true; if (hall.begun) settled(); place.href = addressOf(place.href,data.go,hall.code) } return true }
    if (data.recap) { if (lead) { hall.recap = clean(data.recap); paint() } return true }
    // Whoever waits, or has no city yet, has no use for the rest.
    if (!game || hall.waiting) return true
    return !!game.word(who,data)
  }

  // ---- the beginning ------------------------------------------------------
  // How many play and what they are called, the lead first (the film's).
  function company() {
    const ids = hall.on ? hall.here : [hall.id], order = looks.order
    const list = ids.sort((a,b) => (b === hall.host)-(a === hall.host) || order.indexOf(a)-order.indexOf(b))
    return {n:Math.max(1,list.length),names:list.map(id => looks.nameOf(id))}
  }
  /* The lead's word: all begin, from the chapter's start (`anew`) or where he
     was in it. */
  function begin(anew = true) {
    if (!hall.on || !hall.leading || hall.begun || !hall.ready) return false
    const all = {...company(),anew:!!anew}
    link.send(0,{begin:all})
    link.send(ROOM,{begun:true})
    start(all)
    return true
  }
  function start({anew = true}) {
    hall.begun = true
    hall.anew = !!anew
    settled()
    game?.begin(hall.anew)
    paint()
  }
  // On to another chapter, all together: the address for this page. Before
  // the beginning it is the lead's choice of one, and they go on waiting.
  function go(next) {
    link.send(0,{go:next})
    link.send(ROOM,{mode:next})
    hall.going = true
    if (hall.begun) settled()
    return addressOf(place.href,next,hall.code)
  }
  /* The game: {adorn(id), welcome(), joined(id), ready(id, e), gone(id, back),
     led(was), lost(why), left(), named(id), begin(anew), word(who, data) →
     whether it was heeded at once}. */
  function attach(g) { game = g; if (hall.on) { game.welcome(); for (const [id,s] of seats) if (id !== hall.id && s.p === 100) game.ready(id,s.e) } }

  hall.asked = tidy(new URLSearchParams(place?.search ?? '').get('phong'))
  return hall
}
