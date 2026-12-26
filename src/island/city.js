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
