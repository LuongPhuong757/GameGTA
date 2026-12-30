// This page's line to its room (room.js): kept up, and taken up again when
// it drops. What comes in waits in `inbox` till the game's next tick, but for
// what `on.word` takes at once, for a paused page has no ticks.
//
// Nor does it wait for a line that is dead: where the room, which says
// something every two seconds (room.js, BEAT), has not been heard for DEAF, or
// a call has not been answered as long, it calls anew.
import {ROOM,pack,unpack} from './room.js'
import {LATE_VOICE,createTeller,createWay} from './way.js'
import {spoken} from './voice-wire.js'

const AGAIN = 1500, FULL = 8192, DEAF = 8000
const said = {full:'Phòng đã đủ 5 người',busy:'Máy chủ đang có quá nhiều phòng',bad:'Mã phòng không đúng',elsewhere:'Bạn đã mở phòng này ở cửa sổ khác'}

// The page's own key, by which it has its place back after loading anew.
export function keyOf(store = globalThis.sessionStorage) {
  let key = null
  try { key = store.getItem('squad-key') } catch { /* private window */ }
  if (!key) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(12)),n => n.toString(16).padStart(2,'0')).join('')
    try { store.setItem('squad-key',key) } catch { /* private window */ }
  }
  return key
}

export function createLink({code, mode, key = keyOf(), place = globalThis.location, on, now = () => performance.now(), every = (fn, ms) => { const t = setInterval(fn,ms); t.unref?.(); return () => clearInterval(t) }}) {
  const link = {inbox:[],open:false,over:null,tried:0,send,raw,close,
    // Whether so much is still on its way that a word of the moment is better
    // not sent now, but anew a little later (room.js).
    get behind() { return !!socket && (socket.bufferedAmount > FULL || way.late(now())) }}
  let socket = null, timer = 0, way = createWay(), teller = null, heard = 0, beats = false, deaf = 0
  function dial() {
    clearTimeout(timer)
    const url = new URL('/squad',place.href)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    url.search = new URLSearchParams({code,key,mode})
    const s = socket = new WebSocket(url)
    s.binaryType = 'arraybuffer'
    heard = now()
    beats = false
    deaf = 0
    s.onopen = () => { link.open = true; link.tried = 0; heard = now(); way = createWay(); teller = createTeller(got => { if (s === socket && link.open && s.readyState === 1) put(pack(ROOM,{got}),true) },{now}) }
    s.onmessage = e => {
      const bytes = new Uint8Array(e.data)
      const m = spoken(bytes) ? null : unpack(bytes)
      if (s === socket) { heard = now(); teller?.hear(bytes.length,m?.who === 0 && 'took' in (m.data ?? {})) }
      if (spoken(bytes)) return on.voice?.(bytes)
      if (m?.who === 0 && Number.isInteger(m.data?.took)) { if (s === socket) way.told(m.data.took,now()) }
      else if (m?.who === 0 && m.data?.beat) beats ||= s === socket
      else if (m) { if (m.who === 0) on.room(m.data); else if (!on.word?.(m)) link.inbox.push(m) }
    }
    s.onclose = e => {
      if (s !== socket) return
      link.open = false
      link.over = said[e.reason] ?? (link.over && '')
      link.tried++
      on.lost?.(link.over)
      if (link.over) watch()
      else if (socket) timer = setTimeout(dial,AGAIN)
    }
  }
  // Twice in a row, for a page that has stood still itself hears of nothing
  // till it has had a turn.
  const watch = every(() => {
    deaf = socket && (beats || !link.open && socket.readyState === 0) && now()-heard > DEAF ? deaf+1 : 0
    if (deaf < 2) return
    const s = socket
    deaf = 0
    heard = now()
    s.onclose({reason:''})
    s.onopen = s.onmessage = s.onclose = null
    s.close()
  },1000)
  function put(bytes, own = false) { way.put(bytes.length,now(),own); socket.send(bytes) }
  function send(who, data) { if (link.open && socket.readyState === 1) put(pack(who,data)) }
  // Bytes as they are, unless more than `full` of them wait already.
  function raw(bytes, full) { const able = link.open && socket.readyState === 1 && !(socket.bufferedAmount > full) && !(full && way.late(now(),LATE_VOICE)); if (able) put(bytes); return able }
  function close() { clearTimeout(timer); watch(); const s = socket; if (link.open) send(255,{bye:1}); socket = null; link.open = false; s?.close() }
  dial()
  return link
}
