// The coral island as the maps draw it: its sand, and the green on it.
import {SHORE,inland,world} from './layout.js'

export function shapes() {
  const sand = SHORE.flatMap(([u,v]) => world(u,v))
  // The palms' own edge: each point of the shore of the wide part, brought in.
  const grove = SHORE.filter(([u]) => u > -118).map(([u,v]) => {
    let a = u, b = v
    for (let k = 0; k < 14; k++) {
      const d = inland(a,b)
      if (d > 15.5) break
      const e = .5, gu = inland(a+e,b)-inland(a-e,b), gv = inland(a,b+e)-inland(a,b-e), l = Math.hypot(gu,gv) || 1
      a += gu/l*2; b += gv/l*2
    }
    return world(a,b)
  }).flat()
  return [{kind:0,rings:[sand]},{kind:1,rings:[grove]}]
}
