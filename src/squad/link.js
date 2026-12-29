// This page's line to its room (room.js): kept up, and taken up again when
// it drops. What comes in waits in `inbox` till the game's next tick, but for
// what `on.word` takes at once, for a paused page has no ticks.
import {LATE,LATE_VOICE,ROOM,SAYS,pack,unpack} from './room.js'
import {spoken} from './voice-wire.js'

const AGAIN = 1500, FULL = 8192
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

export function createLink({code, mode, key = keyOf(), place = globalThis.location, on}) {
  const link = {inbox:[],open:false,over:null,tried:0,send,raw,close,
    // Whether so much is still on its way that a word of the moment is better
    // not sent now, but anew a little later (room.js).
    get behind() { return !!socket && (socket.bufferedAmount > FULL || way() > LATE) }}
  let socket = null, timer = 0, sent = 0, took = null, got = 0, told = 0
  const way = () => took === null ? 0 : sent-took
  function dial() {
    clearTimeout(timer)
    const url = new URL('/squad',place.href)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    url.search = new URLSearchParams({code,key,mode})
    const s = socket = new WebSocket(url)
    s.binaryType = 'arraybuffer'
    s.onopen = () => { link.open = true; link.tried = sent = got = told = 0; took = null }
    s.onmessage = e => {
      const bytes = new Uint8Array(e.data)
      if (s === socket && (got += bytes.length)-told >= SAYS) { told = got; send(ROOM,{got}) }
      if (spoken(bytes)) return on.voice?.(bytes)
      const m = unpack(bytes)
      if (m?.who === 0 && Number.isInteger(m.data?.took)) { if (s === socket) took = m.data.took }
      else if (m) { if (m.who === 0) on.room(m.data); else if (!on.word?.(m)) link.inbox.push(m) }
    }
    s.onclose = e => {
      if (s !== socket) return
      link.open = false
      link.over = said[e.reason] ?? (link.over && '')
      link.tried++
      on.lost?.(link.over)
      if (!link.over && socket) timer = setTimeout(dial,AGAIN)
    }
  }
  function put(bytes) { sent += bytes.length; socket.send(bytes) }
  function send(who, data) { if (link.open && socket.readyState === 1) put(pack(who,data)) }
  // Bytes as they are, unless more than `full` of them wait already.
  function raw(bytes, full) { const able = link.open && socket.readyState === 1 && !(socket.bufferedAmount > full) && !(full && way() > LATE_VOICE); if (able) put(bytes); return able }
  function close() { clearTimeout(timer); const s = socket; if (link.open) send(255,{bye:1}); socket = null; link.open = false; s?.close() }
  dial()
  return link
}
