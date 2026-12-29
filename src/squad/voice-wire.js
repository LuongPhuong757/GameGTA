// The squad's talk as it goes through the room (room.js): among the game's
// messages, which are one byte and then JSON, a voice packet is known by its
// second byte, that no JSON begins with. Then what it is with its flags, its
// number, and the sound itself. The server passes it on as it is.
export const VOICE = 1
// How many can be in a room (room.js, SIZE).
export const SEATS = 5
// What one says of himself (a byte: MIC | EAR | CAN), or sound in either way.
export const STATE = 0, OPUS = 1, ADPCM = 2
export const MIC = 1, EAR = 2, CAN = 4
// The first and the last packet of what someone says.
const FRESH = 128, LAST = 64, HEAD = 5
// The longest packet, and how many a second one page may send: 25 at most
// are sent, 50 by a browser that cuts them shorter.
export const LONGEST_VOICE = 1024, VOICE_RATE = 70
// Bytes of a line still on their way at which a voice packet is left out
// rather than set behind them: at a page's own end, and at the server's.
export const FULL = 16384, BEHIND = 32768

export function frame({to = 0, kind, seq = 0, fresh = false, last = false, body}) {
  const out = new Uint8Array(HEAD+body.length)
  out[0] = to
  out[1] = VOICE
  out[2] = kind|(fresh ? FRESH : 0)|(last ? LAST : 0)
  out[3] = seq>>8&255
  out[4] = seq&255
  out.set(body,HEAD)
  return out
}
export const spoken = bytes => bytes.length > 1 && bytes[1] === VOICE
// null for what is none, or not whole.
export function unframe(bytes) {
  if (!spoken(bytes) || bytes.length <= HEAD || bytes.length > LONGEST_VOICE) return null
  const kind = bytes[2]&63
  if (kind > ADPCM || bytes[0] < 1 || bytes[0] > SEATS) return null
  return {who:bytes[0],kind,seq:bytes[3]<<8|bytes[4],fresh:!!(bytes[2]&FRESH),last:!!(bytes[2]&LAST),body:bytes.subarray(HEAD)}
}
