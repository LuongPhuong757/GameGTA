// When the machine is short of breath. The picture has its own ways of giving
// (../quality.js); this is about the fight: where the frames have been long for
// a few seconds, the next team has one or two fewer of them there at a time
// (few.js), as many in all as ever, and men far off move their limbs at half
// the rate (foes.js). Never in the middle of a team, and given back after a
// while without. The room's maker settles how many there are, for all.
//
// Seconds: a frame is long from here on, and one longer than GONE is a page
// that was out of sight or loading; how long it is watched, what part of that
// may go by in long frames, and how long all has to go well.
export const LONG = .028, GONE = .25, WATCH = 4, SHARE = .3, WELL = 30, LEAST = 2
export function createEase() {
  let time = 0, long = 0, well = 0
  const ease = {fewer:0,lean:false,frame(seconds) {
    if (!(seconds > 0) || seconds > GONE) return
    time += seconds
    if (seconds > LONG) long += seconds
    if (time < WATCH) return
    const part = long/time
    if (part > SHARE) { ease.fewer = Math.min(LEAST,ease.fewer+(ease.lean ? 1 : 0)); ease.lean = true; well = 0 }
    else if (part > SHARE/4) well = 0
    else if (ease.lean && (well += time) >= WELL) { well = 0; if (ease.fewer) ease.fewer--; else ease.lean = false }
    time = long = 0
  }}
  return ease
}
