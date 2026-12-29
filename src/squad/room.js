// The rooms of those who play together: up to five in each, found by a short
// code. The server only passes on what they say to each other; the one who
// made the room runs the enemies and the story on his own machine
// (index.js). It knows nothing of sockets, only of `conn`: {send(bytes,
// full), close(code, reason)}, so that any server can hold it (scripts/squad.mjs).
//
// A message is one byte and then JSON. From a page the byte says who it is
// for: 0 all the others, 1 to 5 one of them, 255 the room itself. To a page it
// says who it is from, 0 being the room. A voice packet (voice-wire.js) has
// the same first byte, and is counted by itself.
//
// Over a slow line nothing may pile up: what is only true for a moment, where
// someone is and how the fight stands, is left out rather than sent late, for
// the next word says it anew. So either end tells the other how much of what
// it was sent has come: a page `got`, the room `took`.
import {BEHIND,LONGEST_VOICE,SEATS,VOICE_RATE,spoken} from './voice-wire.js'

export const SIZE = SEATS, ROOM = 255, LONGEST = 32768
// How long the place of one who has gone is kept, while his page loads the
// next chapter; and how much one page may say in a second.
export const GRACE = 25000, RATE = 240
// While they wait for the beginning (hall.js) whoever has gone is off the list
// sooner, unless the chapter was changed just now and all pages load anew.
export const WAITS = 8000
// Bytes: after so many more it is said how many have come; and with so many
// still on their way a word of the moment is left out, and a voice sooner.
export const SAYS = 4096, LATE = 28672, LATE_VOICE = 20480
// Whether a message is of the moment: `me`, `fight`, `rolling` (index.js).
const start = text => Uint8Array.from(text,c => c.charCodeAt(0)), MOMENT = ['{"me"','{"fight"','{"rolling"'].map(start)
export const passing = bytes => MOMENT.some(m => m.every((c,k) => bytes[k+1] === c))
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE = /^[A-Z2-9]{4}$/, KEY = /^[\w-]{8,64}$/, MODE = /^(?:10|[1-9]|e)t?$/
const words = new TextEncoder()

export const codeOf = (random = Math.random) => Array.from({length:4},() => LETTERS[Math.floor(random()*LETTERS.length)]).join('')
export const tidy = text => String(text ?? '').toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,4)
export function pack(who, data) {
  const body = words.encode(JSON.stringify(data)), out = new Uint8Array(body.length+1)
  out[0] = who
  out.set(body,1)
  return out
}
export function unpack(bytes) {
  try { return {who:bytes[0],data:JSON.parse(new TextDecoder().decode(bytes.subarray(1)))} } catch { return null }
}

export function createRooms({most = 40} = {}) {
  const rooms = new Map()
  const present = room => room.seats.filter(s => s?.conn)
  // Whether it went off; `sent` and `got` are of what did.
  const put = (s, bytes, full) => { if (s.conn.send(bytes,full) !== false) s.sent += bytes.length }
  function pass(s, bytes, voice, moment) {
    const way = s.got === null ? 0 : s.sent-s.got
    if (way > (voice ? LATE_VOICE : moment ? LATE : Infinity) || moment && s.idle) return
    // A voice is not queued behind what a page has yet to be sent.
    put(s,bytes,voice ? BEHIND : undefined)
  }
  const say = (room, data, but = null) => { const bytes = pack(0,data); for (const s of present(room)) if (s !== but) put(s,bytes) }
  const ids = room => present(room).map(s => s.id)
  // All who have a place, in the order they came: also one whose page is loading.
  const order = room => room.seats.filter(Boolean).sort((a,b) => a.came-b.came).map(s => s.id)

  // Who runs the game: whoever made the room, or once he is gone for good the
  // first of those who are left.
  function lead(room) {
    if (room.seats[room.host-1]) return
    const next = present(room)[0]
    if (!next) return
    room.host = next.id
    say(room,{host:next.id})
  }
  /* One comes: `ask` {code, key, mode}; `key` is his page's own, by which he
     gets his place back. Hands back {receive(bytes, now), leave(now)}, or null,
     told why. */
  function join(conn, {code, key, mode}, now) {
    if (!CODE.test(code) || !KEY.test(key) || !MODE.test(mode)) { conn.close(1008,'bad'); return null }
    let room = rooms.get(code)
    if (!room) {
      if (rooms.size >= most) { conn.close(1013,'busy'); return null }
      rooms.set(code,room = {code,host:1,mode,begun:false,moved:-GRACE,came:0,seats:Array(SIZE).fill(null)})
    }
    let seat = room.seats.find(s => s?.key === key)
    // The same page twice: the newer one has it.
    if (seat?.conn) { const old = seat.conn; seat.conn = null; old.close(1000,'elsewhere') }
    if (!seat) {
      const k = room.seats.indexOf(null)
      if (k < 0) { conn.close(1013,'full'); return null }
      seat = room.seats[k] = {id:k+1,key,conn:null,gone:0,said:0,talk:0,since:now,came:++room.came}
    }
    Object.assign(seat,{conn,sent:0,got:null,took:0,owned:0,idle:false})
    lead(room)
    if (seat.id === room.host) room.mode = mode
    put(seat,pack(0,{welcome:seat.id,host:room.host,mode:room.mode,begun:room.begun,here:ids(room),order:order(room)}))
    say(room,{joined:seat.id,order:order(room)},seat)
    const own = () => seat.conn === conn
    return {id:seat.id,
      receive(bytes, now) {
        if (!own() || bytes.length < 3 || bytes.length > LONGEST) return
        if (now-seat.since > 1000) { seat.since = now; seat.said = seat.talk = 0 }
        if ((seat.took += bytes.length)-seat.owned >= SAYS) { seat.owned = seat.took; put(seat,pack(0,{took:seat.took})) }
        const to = bytes[0], voice = spoken(bytes)
        if (voice ? bytes.length > LONGEST_VOICE || ++seat.talk > VOICE_RATE || to > SIZE : ++seat.said > RATE) return
        if (to === ROOM) {
          const data = unpack(bytes)?.data
          if (data?.mode && MODE.test(data.mode) && seat.id === room.host) { room.mode = data.mode; room.moved = now }
          if (data?.begun && seat.id === room.host) room.begun = true
          // Its city is still loading: nothing of the moment is for it yet.
          if (data && 'idle' in data) seat.idle = !!data.idle
          if (Number.isInteger(data?.got) && data.got >= (seat.got ?? 0) && data.got <= seat.sent) seat.got = data.got
          if (data?.bye) { seat.bye = true; conn.close(1000,'bye') }
          return
        }
        const out = bytes.slice()
        out[0] = seat.id
        const moment = !voice && passing(bytes), one = room.seats[to-1]
        if (to === 0) { for (const s of present(room)) if (s !== seat) pass(s,out,voice,moment) }
        else if (one?.conn) pass(one,out,voice,moment)
      },
      leave(now) {
        if (!own()) return
        seat.conn = null
        seat.gone = now
        if (seat.bye) room.seats[seat.id-1] = null
        say(room,{left:seat.id,back:!seat.bye})
        lead(room)
        if (!room.seats.some(Boolean)) rooms.delete(room.code)
      }}
  }
  // Now and then: places kept long enough are given up.
  function tend(now) {
    for (const room of rooms.values()) {
      const kept = room.begun || now-room.moved < GRACE ? GRACE : WAITS
      for (const [k,s] of room.seats.entries()) if (s && !s.conn && now-s.gone > kept) { room.seats[k] = null; say(room,{left:s.id,back:false}) }
      lead(room)
      if (!room.seats.some(Boolean)) rooms.delete(room.code)
    }
  }
  return {rooms,join,tend}
}
