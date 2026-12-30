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
// it was sent has come: a page `got`, the room `took` (way.js).
//
// A line may stand still without a word that it is cut: the wifi gone, a lid
// shut. So where a page has not been heard for a while it is asked for a sign,
// which its browser gives by itself, and one that gives none is taken as gone;
// and the room says something to each now and then (`beat`), for the page to
// see the same from its end (link.js).
import {BEHIND,LONGEST_VOICE,SEATS,VOICE_RATE,spoken} from './voice-wire.js'
import {LATE,LATE_VOICE,createTeller,createWay} from './way.js'

export const SIZE = SEATS, ROOM = 255, LONGEST = 32768
// How long the place of one who has gone is kept, while his page loads the
// next chapter; and how much one page may say in a second.
export const GRACE = 25000, RATE = 240
// While they wait for the beginning (hall.js) whoever has gone is off the list
// sooner, unless the chapter was changed just now and all pages load anew.
export const WAITS = 8000
// But five who load the city at once, over the one line of him at whose house
// the game is, fill that line, and for a while no word of theirs comes through:
// so before the beginning one whose city is still loading is not taken as cut,
// nor his place or the lead from him, for HEAVY.
export const HEAVY = 45000
// A line not heard for ASKS is asked for a sign, and after QUIET is taken as
// cut; each page hears something of the room at least every BEAT.
export const ASKS = 3000, QUIET = 9000, BEAT = 2000
// The others wait so long for him who runs the game, from his last word on:
// then one of them does. But while all go on to another chapter each page loads
// anew, the lead's maybe the last: for LOADS nobody takes it from him for that.
export const LEAD = 8000, LOADS = 120000
// Whether a message is of the moment: `me`, `fight`, `rolling` (index.js).
const start = text => Uint8Array.from(text,c => c.charCodeAt(0)), MOMENT = ['{"me"','{"fight"','{"rolling"'].map(start)
export const passing = bytes => MOMENT.some(m => m.every((c,k) => bytes[k+1] === c))
// Whether it only says what has come.
const TELLS = start('{"got"'), telling = bytes => TELLS.every((c,k) => bytes[k+1] === c)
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

// `later`: for the tests.
export function createRooms({most = 40, later} = {}) {
  const rooms = new Map()
  let clock = 0
  const present = room => room.seats.filter(s => s?.conn)
  // Only what went off is on its way.
  const put = (s, bytes, full, own) => { if (s.conn.send(bytes,full) !== false) { s.way.put(bytes.length,clock,own); s.told = clock } }
  function pass(s, bytes, voice, moment) {
    if ((voice || moment) && s.way.late(clock,voice ? LATE_VOICE : LATE) || moment && s.idle) return
    // A voice is not queued behind what a page has yet to be sent.
    put(s,bytes,voice ? BEHIND : undefined)
  }
  const say = (room, data, but = null) => { const bytes = pack(0,data); for (const s of present(room)) if (s !== but) put(s,bytes) }
  const ids = room => present(room).map(s => s.id)
  // All who have a place, in the order they came: also one whose page is loading.
  const order = room => room.seats.filter(Boolean).sort((a,b) => a.came-b.came).map(s => s.id)

  // Who runs the game: whoever made the room; once he has left, or has not
  // played for LEAD, the first of the others, one whose city is there if any.
  function lead(room) {
    const his = room.seats[room.host-1]
    if (his) {
      const loads = !!his.conn, patient = clock-room.moved < (loads ? LOADS : GRACE)
      if (!room.begun && his.idle && (his.conn || clock-his.gone <= HEAVY)) return
      if (his.off === null || loads && !room.begun || clock-his.off <= (patient ? loads ? Infinity : GRACE : LEAD)) return
    }
    const next = present(room).find(s => !s.idle) ?? (his?.conn ? null : present(room)[0])
    if (!next || next === his) return
    room.host = next.id
    say(room,{host:next.id})
  }
  /* One comes: `ask` {code, key, mode}; `key` is his page's own, by which he
     gets his place back. Hands back {receive(bytes, now), leave(now)}, or null,
     told why. */
  function join(conn, {code, key, mode}, now) {
    clock = now
    if (!CODE.test(code) || !KEY.test(key) || !MODE.test(mode)) { conn.close(1008,'bad'); return null }
    let room = rooms.get(code)
    if (!room) {
      if (rooms.size >= most) { conn.close(1013,'busy'); return null }
      rooms.set(code,room = {code,host:1,mode,begun:false,moved:-Infinity,came:0,seats:Array(SIZE).fill(null)})
    }
    let seat = room.seats.find(s => s?.key === key)
    // The same page twice: the newer one has it.
    if (seat?.conn) { const old = seat.conn; seat.conn = null; old.close(1000,'elsewhere') }
    if (!seat) {
      const k = room.seats.indexOf(null)
      if (k < 0) { conn.close(1013,'full'); return null }
      seat = room.seats[k] = {id:k+1,key,conn:null,gone:0,said:0,talk:0,since:now,came:++room.came,off:null}
    }
    // `off`: since when he has not played, his page gone or loading; `was`: the
    // same till now, should his page say that it has to load first.
    Object.assign(seat,{conn,way:createWay(),told:now,idle:false,was:seat.off,off:null})
    const teller = createTeller(took => { if (own()) put(seat,pack(0,{took}),undefined,true) },{now:() => clock,later})
    lead(room)
    if (seat.id === room.host) room.mode = mode
    put(seat,pack(0,{welcome:seat.id,host:room.host,mode:room.mode,begun:room.begun,here:ids(room),order:order(room)}))
    say(room,{joined:seat.id,order:order(room)},seat)
    const own = () => seat.conn === conn
    return {id:seat.id,
      receive(bytes, now) {
        if (!own() || bytes.length < 3 || bytes.length > LONGEST) return
        clock = now
        if (now-seat.since > 1000) { seat.since = now; seat.said = seat.talk = 0 }
        const to = bytes[0], voice = spoken(bytes)
        teller.hear(bytes.length,to === ROOM && !voice && telling(bytes))
        if (voice ? bytes.length > LONGEST_VOICE || ++seat.talk > VOICE_RATE || to > SIZE : ++seat.said > RATE) return
        if (to === ROOM) {
          const data = unpack(bytes)?.data
          if (data?.mode && MODE.test(data.mode) && seat.id === room.host) { room.mode = data.mode; room.moved = now }
          if (data?.begun && seat.id === room.host) room.begun = true
          // Its city is still loading: nothing of the moment is for it yet.
          if (data && 'idle' in data) { seat.idle = !!data.idle; seat.off = seat.idle ? seat.off ?? seat.was ?? now : null }
          if (Number.isInteger(data?.got) && data.got >= 0) seat.way.told(data.got,now)
          if (data?.bye) { seat.bye = true; conn.close(1000,'bye') }
          return
        }
        const out = bytes.slice()
        out[0] = seat.id
        const moment = !voice && passing(bytes), one = room.seats[to-1]
        if (to === 0) { for (const s of present(room)) if (s !== seat) pass(s,out,voice,moment) }
        else if (one?.conn) pass(one,out,voice,moment)
      },
      leave(now) { if (own()) { clock = now; part(room,seat,now) } }}
  }
  // His line is cut; `heard`: when he was last there.
  function part(room, seat, heard) {
    seat.conn = null
    seat.gone = clock
    seat.off ??= heard
    if (seat.bye) room.seats[seat.id-1] = null
    say(room,{left:seat.id,back:!seat.bye})
    lead(room)
    if (!room.seats.some(Boolean)) rooms.delete(room.code)
  }
  // Every second or so: lines that stand still, and places kept long enough,
  // are given up. `heard`: when a line last brought anything at all, if it can
  // say so (tools/crowd/socket.mjs).
  function tend(now) {
    clock = now
    for (const room of rooms.values()) {
      for (const s of present(room)) {
        const {conn} = s, quiet = now-(conn.heard ?? now)
        if (quiet > (!room.begun && s.idle ? HEAVY : QUIET)) { part(room,s,conn.heard); conn.close(1001,'quiet') }
        else {
          if (quiet > ASKS) conn.ping?.()
          if (now-s.told >= BEAT) put(s,pack(0,{beat:1}))
        }
      }
      const kept = room.begun || now-room.moved < GRACE ? GRACE : WAITS
      for (const [k,s] of room.seats.entries()) if (s && !s.conn && now-s.gone > (!room.begun && s.idle ? HEAVY : kept)) { room.seats[k] = null; say(room,{left:s.id,back:false}) }
      lead(room)
      if (!room.seats.some(Boolean)) rooms.delete(room.code)
    }
  }
  return {rooms,join,tend}
}
