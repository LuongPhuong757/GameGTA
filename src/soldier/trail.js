// The way to a goal from anywhere in the city, by its streets and bridges:
// for the line on the maps (guide.js). It is looked for from the goal
// outwards, a little each tick, so that a player who strays is given a new
// way from what is known already. Squares of two metres, looked at only as
// the search comes to them, and once; what moves or is parked is left out.
// Only the city near the player is there to be walked into: of the rest the
// maps' own ground (../game/routes/ground.js) tells the streets and houses.
import {decks,ramp} from './ground.js'

const CELL = 2, SIDE = 64, STREET = -19.2, HALF = 4096
const SHUT = 1, OPEN = 2, TIGHT = 3, OFF = 4
// The middle of a road is liked better than its edge, and a road far better
// than the ground beside it; a step from one square to the next is no higher than a stair's.
const NARROW = 7, ASIDE = 30, STEEP = 1.7
const STEPS = [[1,0,10],[-1,0,10],[0,1,10],[0,-1,10],[1,1,14],[1,-1,14],[-1,1,14],[-1,-1,14]]
// Few turns are worth a longer way to someone at the wheel: what each step
// costs that leaves the line of the last BACK of them.
const TURN = 40, BACK = 8
// How much more the search leans to the player than it must: a little longer
// a way, found much sooner.
const LEAN = 1.2

export function createTrail(geo, feet, hills = []) {
  const chunks = new Map(), near = [], deck = decks(geo,feet,hills)
  const hilly = (x,z) => hills.some(([a,b,c,d]) => x > a && x < c && z > b && z < d)
  let search = 0, last = null, looked = 0, city = null
  function chunk(i, j) {
    const a = i >> 6, b = j >> 6
    if (last && last.a === a && last.b === b) return last
    const id = (b+512)*1024+a+512
    let c = chunks.get(id)
    if (!c) chunks.set(id,c = {a,b,search:0,plan:city && survey(a,b),state:new Uint8Array(SIDE*SIDE),high:new Float32Array(SIDE*SIDE),cost:new Int32Array(SIDE*SIDE),from:new Int8Array(SIDE*SIDE),done:new Uint8Array(SIDE*SIDE)})
    if (c.search !== search) { c.search = search; c.cost.fill(0x7fffffff); c.from.fill(-1); c.done.fill(0) }
    return last = c
  }
  // A chunk of the city's plan: 1 a street, 2 a house.
  function survey(a, b) {
    const plan = new Uint8Array(SIDE*SIDE), x0 = a*SIDE*CELL, z0 = b*SIDE*CELL, far = SIDE*CELL, list = city.within(x0,z0,x0+far,z0+far)
    const each = (ax,az,bx,bz,mark) => {
      for (let j = Math.max(0,Math.floor((az-z0)/CELL)); j < SIDE && z0+j*CELL < bz; j++)
        for (let i = Math.max(0,Math.floor((ax-x0)/CELL)); i < SIDE && x0+i*CELL < bx; i++) mark(x0+(i+.5)*CELL,z0+(j+.5)*CELL,j*SIDE+i)
    }
    for (const c of list) for (const k of c.built) {
      const [x,z,w,d,yaw] = city.blocks.subarray(k,k+5), r = Math.hypot(w,d), cos = Math.cos(yaw), sin = Math.sin(yaw)
      each(x-r,z-r,x+r,z+r,(u,v,n) => { if (Math.abs((u-x)*cos-(v-z)*sin) < w+.6 && Math.abs((u-x)*sin+(v-z)*cos) < d+.6) plan[n] = 2 })
    }
    for (const c of list) for (const [ax,az,bx,bz,width] of c.segs) {
      const r = Math.max(3,width/2), dx = bx-ax, dz = bz-az, l = dx*dx+dz*dz || 1
      each(Math.min(ax,bx)-r,Math.min(az,bz)-r,Math.max(ax,bx)+r,Math.max(az,bz)+r,(u,v,n) => {
        const t = Math.min(1,Math.max(0,((u-ax)*dx+(v-az)*dz)/l))
        if (Math.hypot(u-ax-dx*t,v-az-dz*t) < r) plan[n] = 1
      })
    }
    return plan
  }
  const slot = (i,j) => (j&63)*SIDE+(i&63)
  function look(i, j) {
    const c = chunk(i,j), k = slot(i,j)
    if (c.state[k]) return c.state[k]
    looked++
    const x = (i+.5)*CELL, z = (j+.5)*CELL, up = hilly(x,z), y = up ? deck(x,z) : feet.street(x,z) === -Infinity ? -Infinity : STREET
    // Water is asked each time: its outline comes with the city.
    if (y === -Infinity) return SHUT
    const told = up || !c.plan ? 1 : c.plan[k]
    if (told === 2) return c.state[k] = SHUT
    // A lane is as wide as three squares: only its middle need be clear.
    const r = up ? .45 : .8, wide = up ? 1.5 : 2.6
    let state = OPEN
    for (const s of geo.query(x-wide,z-wide,x+wide,z+wide,near,y+.3,y+1.75)) {
      if (s.player === false || s.dynamic || up && ramp(s) || !geo.overlap(s,x,z,wide)) continue
      if (geo.top(s,x,z) < y+.3 || geo.bottom(s,x,z,wide) > y+1.75) continue
      if (geo.overlap(s,x,z,r)) { state = SHUT; break }
      state = TIGHT
    }
    c.high[k] = y
    return c.state[k] = state === SHUT || told ? state : OFF
  }
  const open = (i,j) => look(i,j) !== SHUT
  const high = (i,j) => chunk(i,j).high[slot(i,j)]
  function settle(x, z, most) {
    const i = Math.floor(x/CELL), j = Math.floor(z/CELL)
    for (let r = 0; r <= most; r++) {
      let best = null, d = Infinity
      for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a),Math.abs(b)) === r && a*a+b*b < d && open(i+a,j+b)) { best = [i+a,j+b]; d = a*a+b*b }
      if (best) return best
    }
    return null
  }

  // Squares to go on from, the most hopeful first.
  let heap = [], rank = [], goal = null, end = null, spent = 0
  const pack = (i,j) => (j+HALF)*2*HALF+i+HALF, col = n => n%(2*HALF)-HALF, row = n => Math.floor(n/(2*HALF))-HALF
  // As the streets go: along, then across.
  const guess = (i,j) => LEAN*10*(Math.abs(i-end[0])+Math.abs(j-end[1]))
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
  const cost = (i,j) => chunk(i,j).cost[slot(i,j)]

  // A new goal: true if it can be stood at or near.
  function aim(x, z) {
    search++
    last = null
    heap = []; rank = []
    spent = 0
    end = goal = settle(x,z,5)
    if (!goal) return false
    chunk(...goal).cost[slot(...goal)] = 0
    push(pack(...goal),0)
    return true
  }
  // The way from (x, z), [x, z, ...] with the goal's last: undefined while
  // it is looked for, null if there is none. `budget`: squares gone on from
  // in this tick; `most`: in all, for one goal.
  function find(x, z, budget = 700, most = 400000) {
    if (!goal) return null
    const at = settle(x,z,10)
    if (!at) return null
    if (cost(...at) !== 0x7fffffff) return line(at,x,z)
    if (!end || Math.abs(at[0]-end[0])+Math.abs(at[1]-end[1]) > 12) {
      // He has gone elsewhere meanwhile: what waits is put in order again.
      end = at
      const old = heap
      heap = []; rank = []
      for (const n of old) push(n,cost(col(n),row(n))+guess(col(n),row(n)))
    }
    while (budget-- > 0) {
      if (!heap.length || spent > most) return null
      const node = pop(), i = col(node), j = row(node), base = cost(i,j), y = high(i,j)
      // Each is gone on from once: a way a little longer, for far less looking.
      const own = chunk(i,j), here = slot(i,j)
      if (own.done[here]) continue
      spent++
      own.done[here] = 1
      let hi = 0, hj = 0
      for (let n = 0, u = i, v = j; n < BACK; n++) {
        const s = STEPS[chunk(u,v).from[slot(u,v)]]
        if (!s) break
        hi += s[0]; hj += s[1]; u -= s[0]; v -= s[1]
      }
      const long = Math.hypot(hi,hj)
      for (let s = 0; s < 8; s++) {
        const [a,b,c] = STEPS[s], u = i+a, v = j+b, kind = look(u,v)
        if (kind === SHUT || a && b && (!open(u,j) || !open(i,v)) || Math.abs(high(u,v)-y) > STEEP) continue
        const total = base+c+(kind === TIGHT ? NARROW : kind === OFF ? ASIDE : 0)+(long && (a*hi+b*hj)*10 < .8*c*long ? TURN : 0), into = chunk(u,v), k = slot(u,v)
        if (into.done[k] || into.cost[k] <= total) continue
        into.cost[k] = total; into.from[k] = s
        push(pack(u,v),total+guess(u,v))
      }
      if (cost(...at) !== 0x7fffffff) return line(at,x,z)
    }
  }
  // Whether the straight way between two squares is clear and wide.
  function straight(a, b) {
    const n = Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))
    let y = high(...a)
    for (let k = 1; k <= n; k++) {
      const x = a[0]+(b[0]-a[0])*k/n, z = a[1]+(b[1]-a[1])*k/n, i = Math.round(x), j = Math.round(z)
      // Squares brushed on the way as well as those gone through.
      if (!open(i,j) || !open(Math.floor(x),Math.floor(z)) || !open(Math.ceil(x),Math.ceil(z))) return false
      // No corner is cut over a pavement but for a step or two.
      if (n > 6 && look(i,j) === OFF) return false
      const h = high(i,j)
      if (Math.abs(h-y) > STEEP) return false
      y = h
    }
    return true
  }
  function line(at, x, z) {
    const squares = [at]
    for (let [i,j] = at; i !== goal[0] || j !== goal[1];) {
      const s = STEPS[chunk(i,j).from[slot(i,j)]]
      if (!s || squares.length > 20000) return null
      i -= s[0]; j -= s[1]
      squares.push([i,j])
    }
    const way = [x,z]
    for (let k = 0; k < squares.length-1;) {
      let next = k+1
      while (next+1 < squares.length && next-k < 90 && straight(squares[k],squares[next+1])) next++
      way.push((squares[next][0]+.5)*CELL,(squares[next][1]+.5)*CELL)
      k = next
    }
    return way
  }
  return {aim,find,kind:(x,z) => look(Math.floor(x/CELL),Math.floor(z/CELL)),
    // The maps' ground, once it is there.
    use(ground) { city = ground; chunks.clear(); last = null; goal = null },
    get city() { return city },
    open:(x,z) => open(Math.floor(x/CELL),Math.floor(z/CELL)),get looked() { return looked },get spent() { return spent }}
}
