// Every height on the island passes through here: the data's buildings,
// their far outlines, landmarks and props. Heights are metres above the
// street from the city's data; what comes back is the height the game
// builds. The street plan itself stays at real scale.
//
// The island is walked, not swung through, so it is built low: open sky
// and light in the streets, and less to draw. What a building loses is
// storeys, off its middle: a storey keeps its real height (style.js).
// - the low ones stand up to 6 m over the data (LIFT), easing to nothing
//   by 60 m, so a walk-up street still closes the view; the lift itself
//   grows in from 3 m to 8 m real, so a kiosk or a shed keeps its size;
// - to 40 m (KNEE) nothing is taken away. Above it every further metre
//   counts for less, the taller the less (REACH): 60 m stands 55 high,
//   100 m 74, 200 m 97 and 400 m 120, and no two heights fall together;
// - a landmark is squeezed later and more gently (FAMED), so the famous
//   towers stand well clear of the roofs round them;
// - downtown, south of about Chambers Street, stands a tenth taller
//   (smoothly, over 2.5 km).
// For any one place the result rises with the real height, so no building
// is drawn below a lower neighbour standing beside it.
// With these, measured on the data: half the buildings stand under about
// 25 m in the walk-up districts and in Midtown and 36 m downtown, a tenth
// over 70 m in Midtown and 92 m downtown; the tallest that is no landmark
// is 126 m in Midtown, 134 m downtown, the summit tower 292 m.
//
// The swinging game (?classic, city.js) keeps the canyons it was made
// with, two to three times as tall (canyon, below): its race is laid out
// between them.
import {newYork,classic} from './city.js'
import {IDS,LIFTS,CAPPED,CAPS} from './corners-data.js'

const LIFT = 6, GROWS = 3, GROWN = 8, LOW = 20, HIGH = 60
const KNEE = 40, REACH = 32, FAMED = {knee:60,reach:250}
const BASE = classic ? 1.45 : 1, DOWN = classic ? 2 : 1.1, DOWN_FROM = -4900, DOWN_TO = -2400
// Where a height is asked for without a place: Midtown.
export const MIDTOWN = [400,90]
// How tall the smallest shed is built that is drawn as a house (style.js),
// and the built heights over which a far building is more than its
// outline's box, is stepped back, and may wear a crown (farCity.js).
export const [SHED,BOXED,STEPPED,CROWNED] = newYork && !classic ? [8,24,14,38] : [12,60,30,60]

const ease = (a,b,v) => { const t = Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t) }
const squeeze = (h,knee,reach) => h <= knee ? h : knee+reach*Math.log(1+(h-knee)/reach)

// The factor of a place (x along the island, z across it).
export function scaleAt(x = MIDTOWN[0],z = MIDTOWN[1]) {
  if (!newYork) return 1
  return DOWN+(BASE-DOWN)*ease(DOWN_FROM,DOWN_TO,x)
}

// The walk-up districts' avenue corners, a floor or three taller
// (corners-data.js, from tools/island/corners.mjs): metres added to a
// building's built height, by its id. Each corner's buildings are raised
// together, and never past a taller neighbour on the same block corner.
let corners = null
export function cornerLift(id) {
  if (id == null) return 0
  if (!corners) { corners = new Map(); IDS.forEach((k,i) => corners.set(k,LIFTS[i])) }
  return corners.get(id) ?? 0
}
// The small family's buildings (kiosks, sheds, booths) held to about
// twice their lot's width (from the same tool), never below a lower
// neighbour on their block: the most a building's built height may be.
let caps = null
export function heightCap(id) {
  if (id == null) return Infinity
  if (!caps) { caps = new Map(); CAPPED.forEach((k,i) => caps.set(k,CAPS[i]/10)) }
  return caps.get(id) ?? Infinity
}

// The canyons of the swinging game: walk-ups lifted 24 m first, then all
// by the place's factor, the tallest keeping half of its gain.
const canyon = (real,s) => {
  const h = real+24*ease(4,9,real)*(1-ease(12,90,real))
  return h*(1+(s-1)*(1-.5*ease(150,450,h)))
}
const lifted = real => real+LIFT*ease(GROWS,GROWN,real)*(1-ease(LOW,HIGH,real))

// real: metres above the street in the data; x, z: where the building
// stands (any point of its footprint); id: the building's, where there is
// one (its corner lift or its cap).
export function heightAt(real,x = MIDTOWN[0],z = MIDTOWN[1],id) {
  // The other cities' heights are built into their data (tools/saigon, tools/bay).
  if (!newYork) return real
  const s = scaleAt(x,z)
  return Math.min(classic ? canyon(real,s) : squeeze(lifted(real),KNEE,REACH)*s,heightCap(id))+cornerLift(id)
}
// The same for a landmark (landmarks/kit.js).
export function landmarkAt(real,x = MIDTOWN[0],z = MIDTOWN[1]) {
  if (!newYork || classic) return heightAt(real,x,z)
  return squeeze(lifted(real),FAMED.knee,FAMED.reach)*scaleAt(x,z)
}

// Heights inside one building whose real top is `top`, standing at x, z:
// a landmark, unless `at` says otherwise. What the building's top gains or
// loses is spread evenly over its parts (a door, a cornice, a setback), so
// the street stays at 0, the top meets at(top,x,z), and its setbacks and
// crown stay in proportion. Heights are above the street, as heightAt's.
export function storeys(top,x = MIDTOWN[0],z = MIDTOWN[1],at = landmarkAt) {
  const k = top > 0 ? at(top,x,z)/top : 1
  return h => h*k
}
