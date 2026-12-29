// The short films before chapters 2 to 10, two pictures each: where he comes
// from, the eye all but still; then where he is bound, from high up, and down
// to him and into his own view without a cut. By chapter, [r, h, f] of the eye
// and of what it looks at, in metres from where he stands: to his right, up,
// and ahead. `from`: from the one to the other; `to`: through all of them.
// `turn`: he is turned about first, to where he is bound.
export const BRIDGE = {least:11,after:1.5}
export const ways = {
  2:{from:{eye:[[13,33,2],[13,31,-5]],look:[[15,16,-100],[15,15,-100]]},to:{eye:[[16,31,-16],[9,13,-13],[1,3.6,-6]],look:[[14,14,100],[10,6,60],[0,2,14]]}},
  3:{from:{eye:[[-4,42,-2],[-10,40,-8]],look:[[34,24,-93],[34,24,-93]]},to:{eye:[[-10,46,-18],[3,24,-3],[.6,5,-4.5]],look:[[-38,8,92],[-16,4,60],[0,2,14]]}},
  4:{from:{eye:[[0,33,6],[0,29,-5]],look:[[-3,15,-100],[-3,15,-100]]},to:{eye:[[6,37,-8],[6,14,-10.5],[1.2,3.6,-7]],look:[[35,16,95],[14,6,60],[0,2,14]]}},
  5:{from:{eye:[[0,9,12],[0,9,6]],look:[[-14,10,-100],[-10,10,-100]],fov:34},to:{eye:[[0,40,-12],[0,15,-12],[0,3.6,-6]],look:[[0,16,110],[0,6,70],[0,2,14]]}},
  6:{from:{eye:[[-8,38,0],[-14,36,-4]],look:[[-75,24,-65],[-80,24,-60]]},to:{eye:[[-6,44,-8],[-4,20,-11],[0,3.6,-6]],look:[[-90,58,60],[-50,26,75],[0,2,14]]}},
  7:{from:{eye:[[-2,44,-2],[9,40,5]],look:[[86,52,50],[86,50,52]]},to:{eye:[[1,38,-8],[-3,15,-11],[-1.4,3.8,-6]],look:[[-6,14,100],[-2,6,70],[0,2,14]]}},
  8:{from:{eye:[[-4,40,-4],[-12,37,5]],look:[[-72,33,72],[-76,33,70]]},to:{eye:[[2,26,-10],[2.2,13,-8.5],[1,3.6,-6.5]],look:[[-12,10,90],[-5,4,60],[0,2,14]]}},
  9:{turn:Math.PI,from:{eye:[[-3,41,-4],[-10,38,3]],look:[[-60,22,-85],[-64,22,-82]]},to:{eye:[[-6,44,-8],[-3,17,-11],[0,3.6,-6]],look:[[12,26,100],[6,10,70],[0,2,14]]}},
  10:{from:{eye:[[0,37,0],[-11,33,2]],look:[[-100,18,20],[-100,18,12]]},to:{eye:[[0,48,-14],[-3,24,-1],[-2,4.5,-4.5]],look:[[0,54,100],[0,24,80],[0,2,14]]}}
}
// When the one gives way to the other: as a line has been said, the one that
// ends nearest the middle.
export function cutAt({long, lines}) {
  const ends = lines.slice(0,-1).map(l => l.end+.15), half = .46*long
  const at = ends.sort((a,b) => Math.abs(a-half)-Math.abs(b-half))[0] ?? .42*long
  return Math.min(long-5.2,Math.max(4,at))
}
// Through all of `keys` in turn, `k` 0 to 1; `ease`: slow at both ends.
export function along(keys, k, into, ease = true) {
  const n = keys.length-1, f = Math.min(n-1e-6,Math.max(0,(ease ? k*k*(3-2*k) : k)*n)), i = Math.floor(f), t = f-i
  const p = j => keys[Math.max(0,Math.min(n,j))]
  for (let a = 0; a < 3; a++) {
    const w = p(i-1)[a], x = p(i)[a], y = p(i+1)[a], z = p(i+2)[a]
    into[a] = x+.5*t*(y-w+t*(2*w-5*x+4*y-z+t*(3*(x-y)+z-w)))
  }
  return into
}
