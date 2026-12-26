// What the stunning grenade does: a glare and a bang that leave whoever sees
// it blind and deaf for some seconds, enemy, teammate and the thrower alike.
// It draws no blood. Every machine of a squad reckons its own player; the men
// are reckoned by the one that runs them (index.js).
export const FLASH = {near:4.5,far:16,man:5.5,own:4.2}
// How badly it takes one `d` metres off, 0 to 1. `seen`: nothing stands
// between; `facing`: 1 looking straight at it, -1 with his back to it.
export function glare(d, seen, facing) {
  const k = d <= FLASH.near ? 1 : Math.max(0,(FLASH.far-d)/(FLASH.far-FLASH.near))
  // Behind a wall there is only the bang, and only close by.
  if (!seen) return d < 7 ? .3*k : 0
  return k*(.5+.5*Math.max(0,Math.min(1,.25+facing)))
}
// How white the picture is with `left` of `full` seconds to go: all of it at
// first, then clearing slowly. It never flickers.
export function white(left, full) {
  if (!(left > 0) || !(full > 0)) return 0
  const k = Math.min(1,left/full/.68)
  return Math.min(1,full/1.6)*k*k*(3-2*k)
}
