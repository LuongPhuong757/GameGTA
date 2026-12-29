// Where a man on foot can go round the player: the streets and pavements
// in squares of a metre, looked at a few each tick and looked at again as
// cars park and leave, and the way from one square to another. All of it is
// at the street's height but for `hills`: boxes [x0, z0, x1, z1] in which
// there is no traffic and bridges go up and over the water.
const SIDE = 160, MASK = 255, HALF = SIDE/2
// A roadway is open too, but cars come down it: crossed, not stood on.
const STREET = -19.2, WATER = -22.2, BRIDGE = 9.4, FREE = 1, SHUT = 2, ROAD = 3
// From one square to the next, the slanting ones last, and what each costs.
const ALONG = [1,-1,0,0,1,1,-1,-1], ACROSS = [0,0,1,-1,1,-1,1,-1], COSTS = [10,10,10,10,14,14,14,14]

// The way over a bridge: a sloping solid, and how high it is at a point.
// A quay's stones may stand out over the water, at the street's height.
export const ramp = s => s.slope && s.tag === 'building' && s.minY < STREET+BRIDGE
// `hills`: a box with a fifth number is ground lower than the street, out in
// the water: there it is the highest of the sands and boards not over that.
// With a list for the fifth it has floors over one another, that high: what is
// known is then the floor the player is on, and only that (`storey`). With a
// function of (x, z) it is a hill higher than any bridge: how high its ground is
// there at the most, or null where it has none and what lies about it counts.
export function decks(geo, feet, hills = []) {
  const spans = [], low = hills.filter(b => typeof b[4] === 'number'), high = hills.filter(b => typeof b[4] === 'function')
  function shoal(x, z, most) {
    let y = -Infinity
    for (const s of geo.query(x-.05,z-.05,x+.05,z+.05,spans,WATER,most+.5)) {
      if (s.tag !== 'pier' || s.player === false || !geo.overlap(s,x,z,.02)) continue
      const t = geo.top(s,x,z)
      if (t > y && t <= most) y = t
    }
    return y < WATER+.12 ? -Infinity : y
  }
  return (x, z) => {
    for (const [a,b,c,d,most] of low) if (x > a && x < c && z > b && z < d) return shoal(x,z,most)
    for (const [a,b,c,d,top] of high) if (x > a && x < c && z > b && z < d) { const most = top(x,z); if (most !== null) return feet.below(x,most+.6,z,2.2)?.y ?? -Infinity }
    let y = feet.street(x,z)
    if (y === -Infinity) { const s = feet.below(x,STREET+.3,z,.6); if (s) y = s.y }
    // A floor may lie a step over the land, and a bridge's boards higher.
    else y = Math.max(y,feet.below(x,STREET+.6,z,.6)?.y ?? y)
    const boards = feet.below(x,STREET+1.5,z,1)?.s
    if (boards && !boards.r && !boards.slope && Math.min(boards.w,boards.d) > 5 && boards.h < .6) y = Math.max(y,geo.top(boards,x,z))
    const under = y
    for (const s of geo.query(x-.05,z-.05,x+.05,z+.05,spans,STREET-1,STREET+BRIDGE+1))
      // What slopes steeply, high over a floor, is a roof.
      if (ramp(s) && geo.overlap(s,x,z,.02) && !(Math.abs(s.slope) > .5 && geo.bottom(s,x,z,0) > under+1.9)) { const t = geo.top(s,x,z); if (t > STREET-.1 && t < STREET+BRIDGE) y = Math.max(y,t) }
    return y
  }
}

// `geo` and `feet` are the march's (march.js).
export function createGround(geo, feet, hills = []) {
  const size = MASK+1, slot = (i,j) => (j & MASK)*size+(i & MASK)
  const label = new Int32Array(size*size).fill(0x7fffffff), state = new Uint8Array(size*size), high = new Float32Array(size*size)
  const tag = (i,j) => (j+8192)*16384+(i+8192)
  const near = []
  let cx = 0, cz = 0, ring = 0, along = 0, known = 0, ready = false

  const hilly = (x,z) => hills.some(([a,b,c,d]) => x > a && x < c && z > b && z < d)
  const street = decks(geo,feet,hills), tall = hills.filter(b => Array.isArray(b[4])), in_ = ([a,b,c,d],x,z) => x > a && x < c && z > b && z < d
  // The floor he is on in such a house of floors, or null for the street's.
  let storey = null
  const floorOf = p => { const box = tall.find(b => in_(b,p.x,p.z)), all = box?.[4].filter(y => y < p.y+1.2) ?? []; return all.length ? Math.max(...all) : null }
  const deck = (x,z) => storey === null ? street(x,z) : tall.some(b => in_(b,x,z)) ? feet.below(x,storey+.3,z,.6)?.y ?? -Infinity : -Infinity
  function lookUp(i, j, k) {
    const x = i+.5, z = j+.5, y = deck(x,z)
    if (y === -Infinity) return SHUT
    for (const [a,b] of [[.34,0],[-.34,0],[0,.34],[0,-.34]]) if (Math.abs(deck(x+a,z+b)-y) > .5) return SHUT
    for (const s of geo.query(x-.42,z-.42,x+.42,z+.42,near,y+.25,y+1.75)) {
      if (s.player === false || ramp(s)) continue
      if (geo.top(s,x,z) < y+.25 || geo.bottom(s,x,z,.4) > y+1.75) continue
      if (geo.overlap(s,x,z,.42)) return SHUT
    }
    high[k] = y
    return FREE
  }
  function look(i, j, k) {
    const x = i+.5, z = j+.5
    high[k] = STREET
    if (hilly(x,z)) return lookUp(i,j,k)
    if (feet.street(x,z) === -Infinity) return SHUT
    // A kerb or a low step is ground; anything higher is in the way. A car
    // that moves is not: it will be gone.
    for (const s of geo.query(x-.42,z-.42,x+.42,z+.42,near,STREET+.25,STREET+1.75)) {
      if (s.player === false || s.dynamic && Math.abs(s.vx)+Math.abs(s.vz) > .3) continue
      if (geo.top(s,x,z) < STREET+.25 || geo.bottom(s,x,z,.4) > STREET+1.75) continue
      if (geo.overlap(s,x,z,.42)) return SHUT
    }
    return (feet.below(x,STREET+.3,z,.6)?.y ?? STREET) > STREET+.05 ? FREE : ROAD
  }
  function scan(i, j) {
    const k = slot(i,j)
    label[k] = tag(i,j)
    state[k] = look(i,j,k)
  }
  const at = (i,j) => { const k = slot(i,j); return label[k] === tag(i,j) ? state[k] : 0 }
  const known_ = (i,j) => at(i,j) !== 0
  const open = (i,j) => (at(i,j)&1) === 1, paved = (i,j) => at(i,j) === FREE
  // How high it is there; and whether one square can be stepped to from
  // another beside it: not up the side of a bridge.
  const height = (x,z) => { const i = Math.floor(x), j = Math.floor(z); return open(i,j) ? high[slot(i,j)] : STREET }
  const steep = (i,j,u,v) => Math.abs(high[slot(i,j)]-high[slot(u,v)]) > .85

  // Some squares each tick, in rings out from the player.
  function step(p, budget = 90) {
    const i = Math.floor(p.x), j = Math.floor(p.z), floor = tall.length ? floorOf(p) : null
    if (floor !== storey) { reset(); storey = floor }
    if (Math.abs(i-cx) > 6 || Math.abs(j-cz) > 6) { cx = i; cz = j; ring = along = known = 0 }
    while (budget-- > 0) {
      const span = ring*2, side = Math.floor(along/Math.max(1,span)), n = along%Math.max(1,span)
      const [a,b] = side === 0 ? [-ring+n,-ring] : side === 1 ? [ring,-ring+n] : side === 2 ? [ring-n,ring] : [-ring,ring-n]
      // What is known already is passed over quickly on the way out.
      if (at(cx+a,cz+b) && ring > 3 && known < 1) budget += .8
      else scan(cx+a,cz+b)
      if (++along >= Math.max(1,span*4)) {
        along = 0
        if (ring > 45) ready = true
        if (++ring >= HALF-2) { ring = 0; known = known ? 0 : 1 }
      }
    }
  }
  // Something there has just come or gone, a door for one: what is known of it
  // is looked at again at once.
  function relook(x0, z0, x1, z1) { for (let i = Math.floor(x0); i <= x1; i++) for (let j = Math.floor(z0); j <= z1; j++) if (at(i,j)) scan(i,j) }
  const reset = () => { storey = null; label.fill(0x7fffffff); ready = false; ring = along = known = 0; cx = cz = 1e6 }

  // Whether the straight way between two points stays on open squares.
  function straight(x0, z0, x1, z1) {
    const d = Math.hypot(x1-x0,z1-z0), n = Math.ceil(d/.4)
    const nx = d ? -(z1-z0)/d*.3 : 0, nz = d ? (x1-x0)/d*.3 : 0
    let i = Math.floor(x0), j = Math.floor(z0), flat = open(i,j)
    for (let k = 1; k <= n; k++) {
      const x = x0+(x1-x0)*k/n, z = z0+(z1-z0)*k/n
      if (!open(Math.floor(x+nx),Math.floor(z+nz)) || !open(Math.floor(x-nx),Math.floor(z-nz))) return false
      const u = Math.floor(x), v = Math.floor(z)
      if (flat && open(u,v) && steep(i,j,u,v)) return false
      flat = open(u,v)
      i = u; j = v
    }
    return true
  }

  // A* over the open squares, the straightest corners kept: [x, z, ...] or
  // null. `most`: how many squares may be looked at.
  const cost = new Int32Array(size*size), from = new Int32Array(size*size), seen = new Int32Array(size*size)
  let search = 0
  const heap = [], rank = []
  function push(node, value) {
    let k = heap.length
    heap.push(node); rank.push(value)
    while (k) {
      const up = (k-1) >> 1
      if (rank[up] <= value) break
      heap[k] = heap[up]; rank[k] = rank[up]; k = up
    }
    heap[k] = node; rank[k] = value
  }
  function pop() {
    const top = heap[0], node = heap.pop(), value = rank.pop(), n = heap.length
    if (n) {
      let k = 0
      for (;;) {
        let c = 2*k+1
        if (c >= n) break
        if (c+1 < n && rank[c+1] < rank[c]) c++
        if (rank[c] >= value) break
        heap[k] = heap[c]; rank[k] = rank[c]; k = c
      }
      heap[k] = node; rank[k] = value
    }
    return top
  }
  function settle(x, z) {
    const i = Math.floor(x), j = Math.floor(z)
    if (open(i,j)) return [i,j]
    for (let r = 1; r < 4; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++)
      if (Math.max(Math.abs(a),Math.abs(b)) === r && open(i+a,j+b)) return [i+a,j+b]
    return null
  }
  function route(x0, z0, x1, z1, most = 5000) {
    const s = settle(x0,z0), e = settle(x1,z1)
    if (!s || !e) return null
    ++search
    heap.length = rank.length = 0
    // Squares are kept by their offset from the start's.
    const [si,sj] = s, pack = (i,j) => (j-sj+512)*1024+(i-si+512)
    const guess = (i,j) => { const a = Math.abs(i-e[0]), b = Math.abs(j-e[1]); return 10*Math.max(a,b)+4*Math.min(a,b) }
    const k0 = slot(si,sj)
    seen[k0] = search; cost[k0] = 0; from[k0] = -1
    push(pack(si,sj),guess(si,sj))
    let found = false
    for (let n = 0; heap.length && n < most; n++) {
      const node = pop(), i = (node&1023)-512+si, j = (node >> 10)-512+sj, k = slot(i,j)
      if (i === e[0] && j === e[1]) { found = true; break }
      if (Math.abs(i-si) > 110 || Math.abs(j-sj) > 110) continue
      // Over and over, thousands of times for one way: nothing is made here.
      const base = cost[k], y = high[k]
      for (let s = 0; s < 8; s++) {
        const u = i+ALONG[s], v = j+ACROSS[s], m = slot(u,v)
        if (label[m] !== tag(u,v) || !(state[m]&1)) continue
        const step = base+COSTS[s], met = seen[m] === search
        if (met && cost[m] <= step) continue
        if (s > 3 && (!open(u,j) || !open(i,v))) continue
        if (Math.abs(y-high[m]) > .85) continue
        // A little wide of the walls.
        const tight = open(u+1,v) && open(u-1,v) && open(u,v+1) && open(u,v-1) ? 0 : 7, total = step+tight+(state[m] === FREE ? 0 : 9)
        if (met && cost[m] <= total) continue
        seen[m] = search; cost[m] = total; from[m] = node
        push(pack(u,v),total+guess(u,v))
      }
    }
    if (!found) return null
    const squares = []
    for (let node = pack(e[0],e[1]); node !== -1;) {
      const i = (node&1023)-512+si, j = (node >> 10)-512+sj
      squares.push(i+.5,j+.5)
      node = from[slot(i,j)]
    }
    // From the start on, with every point that can be cut across left out.
    const way = []
    let x = x0, z = z0, k = squares.length-2
    while (k >= 0) {
      let next = k
      for (let far = Math.max(0,k-2*24); far < k; far += 2) if (straight(x,z,squares[far],squares[far+1])) { next = far; break }
      x = squares[next]; z = squares[next+1]
      way.push(x,z)
      k = next-2
    }
    return way
  }
  return {step,reset,relook,open,height,known:known_,paved,straight,route,settle,get storey() { return storey },get ready() { return ready }}
}
