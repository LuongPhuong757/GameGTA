// The streets for some way round, in squares of two metres, for men who set
// out from far off: what is built and stands still only. Looked at a few
// squares a tick, from the middle out, and once. The last stretch is
// ground.js's, which sees the parked cars too.
const CELL = 2, STREET = -19.2, OPEN = 1, SHUT = 2, ROAD = 3
const STEPS = [[1,0,10],[-1,0,10],[0,1,10],[0,-1,10],[1,1,14],[1,-1,14],[-1,1,14],[-1,-1,14]]

// `half`: squares from the middle, `at` {x, z}, to an edge.
export function createPlan(geo, feet, at, half = 200) {
  const side = 2*half+1, x0 = Math.floor(at.x/CELL)-half, z0 = Math.floor(at.z/CELL)-half
  const state = new Uint8Array(side*side), near = []
  let ring = 0, along = 0
  const inside = (i,j) => i >= 0 && j >= 0 && i < side && j < side
  const get = (i,j) => inside(i,j) ? state[j*side+i] : 0
  const open = (i,j) => (get(i,j)&1) === 1
  function look(i, j) {
    const x = (x0+i+.5)*CELL, z = (z0+j+.5)*CELL
    if (feet.street(x,z) === -Infinity) return SHUT
    let paved = false
    for (const s of geo.query(x-.8,z-.8,x+.8,z+.8,near,STREET+.05,STREET+1.75)) {
      if (s.player === false || s.dynamic || !geo.overlap(s,x,z,.8)) continue
      const top = geo.top(s,x,z)
      if (top < STREET+.25) { paved = paved || top > STREET+.05; continue }
      if (geo.bottom(s,x,z,.8) < STREET+1.75) return SHUT
    }
    return paved ? OPEN : ROAD
  }
  function step(budget = 260) {
    while (budget-- > 0 && ring <= half) {
      const span = ring*2, edge = Math.floor(along/Math.max(1,span)), n = along%Math.max(1,span)
      const [a,b] = edge === 0 ? [-ring+n,-ring] : edge === 1 ? [ring,-ring+n] : edge === 2 ? [ring-n,ring] : [-ring,ring-n]
      state[(half+b)*side+half+a] = look(half+a,half+b)
      if (++along >= Math.max(1,span*4)) { along = 0; ring++ }
    }
  }
  function settle(x, z) {
    const i = Math.floor(x/CELL)-x0, j = Math.floor(z/CELL)-z0
    for (let r = 0; r < 4; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++)
      if (Math.max(Math.abs(a),Math.abs(b)) === r && open(i+a,j+b)) return [i+a,j+b]
    return null
  }
  const cost = new Int32Array(side*side), from = new Int32Array(side*side), seen = new Uint32Array(side*side)
  let search = 0
  // The way on foot, [x, z, ...], or null: pavements before roads.
  function route(ax, az, bx, bz) {
    const s = settle(ax,az), e = settle(bx,bz)
    if (!s || !e) return null
    ++search
    // Squares wait in buckets by what they cost so far with what is left.
    const goal = e[1]*side+e[0], first = s[1]*side+s[0], buckets = []
    const guess = (i,j) => { const a = Math.abs(i-e[0]), b = Math.abs(j-e[1]); return 10*Math.max(a,b)+4*Math.min(a,b) }
    const put = (k,f) => (buckets[f >> 2] ??= []).push(k)
    seen[first] = search; cost[first] = 0; from[first] = -1
    put(first,guess(...s))
    let low = guess(...s) >> 2, found = false
    for (; low < buckets.length && !found; low++) {
      const bucket = buckets[low]
      if (!bucket) continue
      while (bucket.length) {
        const k = bucket.pop(), i = k%side, j = (k-i)/side
        if (k === goal) { found = true; break }
        // Reached more cheaply since.
        if ((cost[k]+guess(i,j)) >> 2 < low) continue
        for (const [a,b,c] of STEPS) {
          const u = i+a, v = j+b
          if (!open(u,v) || a && b && (!open(u,j) || !open(i,v))) continue
          const m = v*side+u, total = cost[k]+c+(state[m] === ROAD ? 8 : 0)
          if (seen[m] === search && cost[m] <= total) continue
          seen[m] = search; cost[m] = total; from[m] = k
          put(m,Math.max(low << 2,total+guess(u,v)))
        }
      }
    }
    if (!found) return null
    const squares = []
    for (let k = goal; k !== -1; k = from[k]) squares.push(k)
    squares.reverse()
    // Only the corners.
    const way = []
    for (let n = 1; n < squares.length; n++)
      if (n === squares.length-1 || squares[n+1]-squares[n] !== squares[n]-squares[n-1]) {
        const i = squares[n]%side, j = (squares[n]-i)/side
        way.push((x0+i+.5)*CELL,(z0+j+.5)*CELL)
      }
    return way
  }
  return {step,route,open:(x,z) => open(Math.floor(x/CELL)-x0,Math.floor(z/CELL)-z0),get ready() { return ring > half },
    // How far out, in metres, it has looked.
    get reach() { return Math.min(ring,half)*CELL }}
}
export const length = (way, x, z) => {
  let l = 0
  for (let k = 0; k < way.length; k += 2) { l += Math.hypot(way[k]-x,way[k+1]-z); x = way[k]; z = way[k+1] }
  return l
}
