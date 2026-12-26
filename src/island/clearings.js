// What of the world is put away, and how to have it back.
//
// FAR_PLACES: Ha Long Bay, Hallstatt and Santorini, north past the city's
// quay. The story never goes there. While this is false they are neither
// built, loaded nor named on the map, and the world ends a little past the
// quay; their code and data stay as they were. true brings them back.
//
// CLEARED: whole blocks along the story's way whose houses are left out,
// for air between the streets. Each is [kind, ring], the ring a block's own
// outline from the street plan (data/island/plan.json): a 'park' under
// trees, a paved 'square' round a fountain, or a 'field' of open grass with
// a ball diamond. The parks draw them (park/shapes.js, park/features.js) and
// the builders pass over the houses in them (seams.js); the city's data still
// holds every one. Take a row out and its houses stand again; OPEN = false
// brings back them all. Plain data: any thread.
import {inside} from './polygon.js'
import {newYork} from './city.js'

export const FAR_PLACES = globalThis.FAR_PLACES ?? false
export const OPEN = globalThis.OPEN_BLOCKS ?? true

const CLEARED = [
  ['park',[-48.49,226.3,-48.41,100.8,-107.86,100.8,-107.94,226.3]],
  ['square',[-204.25,227.9,-204.25,99.27,-264.19,99.43,-264.52,227.9]],
  ['field',[-421.31,227.37,-362.2,227.52,-362.2,99.84,-421.39,99.76]],
  ['field',[-126.45,380.51,-126.45,252.31,-186.01,252.39,-186.09,381.88]],
  ['park',[-283.08,380.97,-282.82,250.89,-343.21,250.81,-343.29,380.73]],
  ['square',[-263.75,540.04,-205.84,540.26,-205.76,410.72,-263.75,410.28]],
  ['park',[-576.02,539.8,-573.59,539.8,-518.85,539.89,-518.85,410.65,-576.28,410.36]],
  ['field',[-675.99,536.45,-675.91,410.41,-735.41,410.49,-735.58,536.75]],
  ['square',[-440.8,691.08,-440.39,563,-499.36,562.7,-499.95,654.81,-500.52,690.92]],
  ['park',[-597.67,690.65,-597.85,654.97,-597.8,592.54,-597.59,563.06,-657.27,563.14,-657.43,690.65]],
  ['field',[-754.2,690.6,-754.2,664.8,-754.11,562.75,-813.7,562.39,-813.95,622.77,-814.28,690.96]],
  ['park',[-577.45,904.55,-522.01,903.54,-520.66,721.4,-577.45,721.4]],
  ['square',[-676.14,907.28,-675.96,721.08,-735.96,720.62,-736.04,906.82]],
  ['park',[-845.29,907.16,-845.11,720.78,-905.36,720.71,-905.44,907.02]],
  ['field',[-923.61,1136.17,-923.69,937.76,-984.06,937.84,-984.15,1104.51,-984.21,1135.01]],
  ['park',[-754.9,1124.22,-761.9,1067.6,-768.9,1012.09,-768.83,951.81,-808.34,951.9,-808.56,1124.03]],
  ['park',[162.09,-210.55,140,-210.27,140.4,57.09,140.4,68.68,200.15,68.83,200.15,-57.1,200.15,-211.03]],
  ['square',[-264.39,69.43,-204.95,69.27,-204.26,-127.3,-264.3,-104.91]],
  ['square',[121.23,374.58,121.07,251.51,61.68,251.58,61.43,374.44]],
  ['park',[-342.9,-485.3,-342.9,-241.74,-282.77,-241.66,-283.03,-485.3]],
  ['field',[-499.75,-485.55,-499.75,-241.48,-439.56,-241.32,-439.74,-485.25]]
]

export const clearings = OPEN && newYork ? CLEARED.map(([kind,ring]) => {
  const xs = ring.filter((_,i) => i%2 === 0), zs = ring.filter((_,i) => i%2)
  return {kind,ring,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]}
}) : []

// Whether a point is on cleared ground.
export const cleared = (x,z) => clearings.some(({ring,box:[a,b,c,d]}) => x >= a && x <= c && z >= b && z <= d && inside([ring],x,z))
