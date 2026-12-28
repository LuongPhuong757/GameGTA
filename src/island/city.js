// Which city the island's engine builds: Manhattan, or from tiles of the
// same making Saigon (tools/saigon) or the city on the bay, which is nobody's
// but this game's (tools/bay). On the page it is the page's city (map.js); a
// tile worker is told by its name (pool.js); the data tools say so in their
// environment. Worker-safe.
import {mapName} from '../map.js'

const told = typeof document === 'undefined' && (globalThis.process?.env?.SWING_CITY || (typeof self === 'undefined' ? '' : self.name))
export const city = ['saigon','bay'].find(c => c === (told || mapName)) ?? 'manhattan'
export const saigon = city === 'saigon', bay = city === 'bay'
// Manhattan alone has New York's own places and heights.
export const newYork = city === 'manhattan'
// Its swinging game (?classic, and the capture build that does not ask for
// the soldier: main.js), which keeps the tall streets it was made in
// (scale.js). A worker and the tools are told 'classic' for the city.
export const classic = newYork && (typeof document === 'undefined' ? told === 'classic' : swings(new URLSearchParams(globalThis.location?.search ?? '')))
function swings(asked) {
  return asked.has('classic') || typeof __CAPTURE__ !== 'undefined' && !!__CAPTURE__ && asked.has('proof') && !asked.has('soldier')
}
