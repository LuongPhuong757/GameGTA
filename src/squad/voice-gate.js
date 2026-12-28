// Whether someone speaks. The sound comes in blocks of 20 ms; the quiet of
// the room is followed all the time, and speech is what stands out of it.
// The blocks just before are kept, so that no word loses its beginning, and
// it stays open for half a second after, so that none loses its end.
export const BLOCK = 960, RATE = 48000
// In blocks: how much from before is sent along, and how long it stays open.
const BEFORE = 6, AFTER = 26
// In decibels: over the room's quiet, to open and to stay open; the least
// that ever counts; and the most the quiet is taken for.
const OPEN = 9, STAY = 5, LEAST = -52, NOISY = -32
const SOFT = 480

// How loud, without the rumble below the voice.
export function loudness(block, state) {
  let sum = 0, {x,y} = state
  for (let i = 0; i < block.length; i++) { const v = block[i]; y = .985*(y+v-x); x = v; sum += y*y }
  state.x = x
  state.y = y
  return Math.max(-90,10*Math.log10(sum/block.length+1e-9))
}

export function createGate() {
  const gate = {open:false,floor:-60,level:-90,take,shut}
  const state = {x:0,y:0}
  let kept = [], loud = 0, left = 0
  /* One block: hands back those to be sent now, [{block, fresh, last}]. */
  function take(block) {
    const level = gate.level = loudness(block,state)
    if (level < gate.floor) gate.floor += (level-gate.floor)*.3
    else gate.floor = Math.min(NOISY,gate.floor+.04)
    if (gate.open) {
      left = level > Math.max(gate.floor+STAY,LEAST-4) ? AFTER : left-1
      if (left > 0) return [{block,fresh:false,last:false}]
      gate.open = false
      loud = 0
      return [{block:fade(block,false),fresh:false,last:true}]
    }
    kept.push(block)
    if (kept.length > BEFORE) kept.shift()
    // Three in a row: a key or a click alone is not speech.
    loud = level > Math.max(gate.floor+OPEN,LEAST) ? loud+1 : 0
    if (loud < 3) return []
    gate.open = true
    left = AFTER
    const all = kept.map((b,k) => ({block:k ? b : fade(b,true),fresh:!k,last:false}))
    kept = []
    return all
  }
  function shut() { gate.open = false; kept = []; loud = 0; gate.level = -90; state.x = state.y = 0 }
  return gate
}
function fade(block, up) {
  const out = block.slice()
  for (let i = 0; i < SOFT; i++) { const k = i/SOFT; if (up) out[i] *= k; else out[out.length-1-i] *= k }
  return out
}
