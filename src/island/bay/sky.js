// The hot-air balloons over the old town and the temples. The roofs there are
// low: these are what a web takes hold of, set so that from anywhere above
// the roofs one is in reach, and from each the next (the tests check).
import {rng} from '../../world/batch.js'
import {balloons} from '../water/passage.js'
import {STREET,LAGOON,TEMPLES,SPAN,OLD} from './layout.js'
import {BIG} from './oldtown.js'
import {BLOCKS} from './data.js'
import {rings} from '../../game/routes/bay.js'

const [IN,HIGH] = [14,8]
// Over a tower's roof, or beside it.
const above = (x,y,z) => { for (let k = 0; k < BLOCKS.length; k += 6) if (Math.abs(x-BLOCKS[k]) < BLOCKS[k+2]/2+IN && Math.abs(z-BLOCKS[k+1]) < BLOCKS[k+3]/2+IN && y < STREET+BLOCKS[k+5]+HIGH) return false; return true }

export const GAP = 100
// What is covered: the lagoon and the old town round it, and the temples.
export const OVER = [[LAGOON.x0-OLD+30,LAGOON.z0-OLD+30,LAGOON.x1+OLD-10,LAGOON.z1+10],[LAGOON.x1+30,30,520,260],TEMPLES]
const MARKET = [LAGOON.x0+385,LAGOON.z0+415,46]

let told = null
// [x, y of the foot, z, number].
export function moored() {
  if (told) return told
  const rnd = rng(7331), out = []
  const free = (x,y,z) => above(x,y,z) && Math.abs(x-SPAN.x) > 60 && Math.hypot(x-MARKET[0],z-MARKET[1]) > MARKET[2] && BIG.every(b => Math.hypot(x-b.x,z-b.z) > b.r+22) &&
    rings.every(([a,b,c,r]) => Math.hypot(x-a,Math.max(y-6-b,0,b-y-23),z-c) > r+7) && out.every(o => Math.hypot(x-o[0],z-o[2]) > 58)
  for (const [x0,z0,x1,z1] of OVER) {
    const nz = Math.round((z1-z0)/(GAP*.87)), nx = Math.round((x1-x0)/GAP)
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) for (let tries = 0; tries < 16; tries++) {
      const wide = 10+tries*3, x = x0+(i+(j%2 ? .5 : 0))*(x1-x0)/nx+(rnd()-.5)*wide, z = z0+j*(z1-z0)/nz+(rnd()-.5)*wide, y = STREET+74+rnd()*24
      if (x > x1+20 || !free(x,y,z)) continue
      out.push([x,y,z,out.length*5+j].map(v => Math.round(v*10)/10))
      break
    }
  }
  return told = out
}

export function sky() {
  const parts = new Map()
  for (const b of moored()) {
    const k = b[0] < TEMPLES[2] && b[2] > TEMPLES[1] && b[0] < -230 ? 'temples' : (b[0] < 0 ? 's' : 'n')+(b[2] < 0 ? 'w' : 'e')
    parts.set(k,[...parts.get(k) ?? [],b])
  }
  return [...parts].map(([k,list]) => balloons('Balloons '+k,list))
}
