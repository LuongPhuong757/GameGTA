// The riddles of the story, by kind. Each is
//   make(seed, level)         → the riddle: plain data, the same everywhere
//   fresh(riddle)             → how far they are with it: plain data, sent on
//   act(riddle, state, move)  → 'ok', 'miss', 'done' or null; changes `state`
//   share(state)              → how much of it is done, 0 to 1
//   solve(riddle, state)      → the next right move, for trying things out
import {bomb} from './bomb.js'
import {radio} from './radio.js'
import {cipher} from './cipher.js'
import {locks} from './locks.js'

export const RIDDLES = {bomb,radio,cipher,locks}
