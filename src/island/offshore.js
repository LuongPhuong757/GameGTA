// The land off the island, and the places built on it, as the maps
// draw them (game/routes/ground.js), told as the land file tells its own:
// kind 0 land, 1 what is green on it, 2 water inside the city.
import {ISLES,PARKS} from './water/isles.js'
import {outlines,lands} from './halong/index.js'
import {outlines as sights} from './sights/index.js'
import {bay} from './city.js'
import {shoreline} from './bay/index.js'
import {parks} from './park/shapes.js'
import {clearings} from './clearings.js'
import {shapes as isle} from '../coast/isle/shapes.js'
import {outlines as beaches} from '../coast/shore/index.js'

export function offshore() {
  if (bay) return shoreline()
  const out = []
  for (const [name,ring] of Object.entries(ISLES)) out.push({kind:0,rings:[ring]},...PARKS.has(name) ? [{kind:1,rings:[ring]}] : [])
  for (const ring of outlines()) out.push({kind:0,rings:[ring]},{kind:1,rings:[ring]})
  for (const ring of lands()) out.push({kind:0,rings:[ring]})
  for (const c of clearings) out.push({kind:1,rings:[c.ring]})
  for (const p of parks().list) for (const w of p.water) if (w.name !== 'RESERVOIR') out.push({kind:2,rings:w.rings})
  return [...out,...sights(),...isle(),...beaches()]
}
