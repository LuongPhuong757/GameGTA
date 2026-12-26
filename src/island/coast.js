// Where Manhattan ends in this game: a quay just past 112th Street, the
// first street north of the great park. The bay lies beyond it
// (src/island/halong). One line, west to east, [z, x] in the island's frame;
// the headland in it carries the cathedral. Plain data: any thread.
export const COAST = [
  [-2100,6392],[-1400,6392],[-1345,6400],[-1312,6428],[-1280,6440],[-1120,6440],[-1088,6428],[-1055,6400],[-1000,6392],
  [-120,6392],[-90,6398],[90,6398],[120,6392],[1600,6392]
]
// The street the city stops at, and how far a building may reach past it.
export const LAST = 6354, FRONT = 6372

export const END = Math.max(...COAST.map(c => c[1]))

export function coastAt(z) {
  for (let k = 0; k+1 < COAST.length; k++) {
    const [a,x] = COAST[k], [b,y] = COAST[k+1]
    if (z <= b) return x+(y-x)*Math.max(0,(z-a)/(b-a))
  }
  return COAST.at(-1)[1]
}
