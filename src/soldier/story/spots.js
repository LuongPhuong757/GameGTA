// Where on the streets a beat takes place: a pavement square a way off that
// can be walked to, by a wall and not back the way the squad came.
export function createSpots(ground, floor = -19.2) {
  let best = null, tries = 0, key = null, seen = []
  // One call a tick; hands back {x, y, z} once it has looked about enough.
  function pick(name, [near, most], from, random = Math.random) {
    if (key !== name) { key = name; best = null; tries = 0 }
    if (!ground.ready) return null
    tries++
    // Nothing for a good while: nearer will do.
    const least = tries > 240 ? 14 : near
    for (let k = 0; k < 14; k++) {
      const turn = random()*6.2832, r = least+(most-least)*random()
      const i = Math.floor(from.x+Math.cos(turn)*r), j = Math.floor(from.z+Math.sin(turn)*r)
      if (![[0,0],[1,0],[-1,0],[0,1],[0,-1]].every(([a,b]) => ground.paved(i+a,j+b))) continue
      const x = i+.5, z = j+.5
      let score = random()
      for (const [a,b] of [[2,0],[-2,0],[0,2],[0,-2]]) if (!ground.open(i+a,j+b)) score += 1.2
      for (const p of seen) score += Math.min(60,Math.hypot(p.x-x,p.z-z))*.05
      if (!best || score > best.score) best = {x,z,score}
    }
    if (tries%45 || !best) return null
    const found = best
    best = null
    if (!ground.route(from.x,from.z,found.x,found.z,16000)) return null
    seen.push({x:from.x,z:from.z})
    key = null
    return {x:found.x,y:floor,z:found.z}
  }
  return {pick,reset() { best = key = null; tries = 0; seen = [] }}
}
