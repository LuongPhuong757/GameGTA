// The riddles of the story, by kind. Each is
//   make(seed, level)         → the riddle: plain data, the same everywhere
//   fresh(riddle)             → how far they are with it: plain data, sent on
//   act(riddle, state, move)  → 'ok', 'miss', 'done' or null; changes `state`
//   share(state)              → how much of it is done, 0 to 1
//   solve(riddle, state)      → the next right move, for trying things out
//   rows(riddle, state)       → what the sheet says now, in lines to be sent
//   tell(riddle, state, at)   → what the device shows now, in a line as well
// The rules are drawn from the seed like the rest: nothing holds for another.
// One with two places for the hands (safe.js, `two` in its face) gives rows()
// and tell() by the place of the one who asks: 0, 1, or nothing for both.
// Who sees which is in roles.js, how it looks in faces.js and panel.js.
import {bomb} from './bomb.js'
import {radio} from './radio.js'
import {cipher} from './cipher.js'
import {locks} from './locks.js'
import {safe} from './safe.js'
import {grid} from './grid.js'

export const RIDDLES = {bomb,radio,cipher,locks,safe,grid}
