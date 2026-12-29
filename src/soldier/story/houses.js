// People held in a house one can walk into (../rooms/plans.js): which house
// and which of its rooms, where those who hold them stand and walk, the door
// to be sent to, and what a stray round of the squad's at the bound ones
// costs. Plain sums but for the last.
import {FLOOR,STREET,doors,inside} from '../rooms/plans.js'
import {grazes} from './quarters.js'

// So far off a house may be; nearer than CLOSE they would be put there before
// his eyes; beyond PACED metres there are so many more seconds, for the way.
export const REACH = 125, CLOSE = 24, PACED = 60, SPEED = 4
// How far the place where they sit is from who stands beside them.
const BESIDE = 2.4
const gap = ({box:[a,b,c,d]}, x, z) => Math.hypot(Math.max(a-x,0,x-c),Math.max(b-z,0,z-d))

/* `rooms`: the houses there are; `from` {x, z}: where the squad is; `lots`: two
   numbers of the run's dice, 0 up to 1, for the house and for its room. The
   place as the story has it: {x, y, z, yaw, house, cell, box, more}. */
export function pickHouse(rooms, from, lots) {
  const all = rooms.filter(r => r.cells?.some(c => c.hold)).map(r => ({r,d:gap(r,from.x,from.z)})).sort((a,b) => a.d-b.d)
  const near = all.filter(o => o.d >= CLOSE && o.d <= REACH), {r,d} = near[Math.floor(lots[0]*near.length)] ?? all.find(o => o.d >= CLOSE) ?? all[0]
  const held = r.cells.map((c,k) => k).filter(k => r.cells[k].hold), cell = held[Math.floor(lots[1]*held.length)], [u,v,yaw] = r.cells[cell].hold
  return {...r.at([u,v]),y:STREET+FLOOR,yaw,house:r.plan,cell,box:[...r.box],more:Math.round(Math.max(0,d-PACED)/SPEED)}
}

// The door he is sent to while he is out of doors: the nearest, but not one on
// a yard behind till he is there by himself; what he goes to is not lightly
// changed (`last`).
export function doorOf(r, p, last = null) {
  const at = doors(r).map((o,k) => ({k,x:r.box[0]+o.x,z:r.box[1]+o.z,y:STREET+FLOOR,door:true,back:o.side === r.back}))
  const off = o => Math.hypot(o.x-p.x,o.z-p.z)*(o.k === last?.k ? .75 : 1)+(o.back && Math.hypot(o.x-p.x,o.z-p.z) > 12 ? 60 : 0)
  return at.reduce((a,b) => off(b) < off(a) ? b : a)
}
export const indoors = (r, p) => inside(r,p.x,p.z,-.3) && p.y < r.top

/* Where `n` men stand who hold those in room `cell` of house `r`: the first by
   them and nowhere else, then one round the house, then one to each of the
   other rooms, who goes on into the next; with six and more a second goes
   round outside. Each {x, z, yaw, round, patch, stays}, `round` as patrol.js
   and foes.js have it: [[x, z, seconds?], ...]. Null while the ground there is
   not known yet. With `within` all of them are indoors: others keep the doors. */
export function posts(r, cell, n, ground, within = false) {
  const [a,b] = r.box, city = p => r.at(p)
  if (!looked(r,ground)) return null
  const stand = (x, z) => { const s = ground.settle(x,z); return s && [s[0]+.5,s[1]+.5] }
  const out = [], put = (round, patch, more) => {
    const [x,z] = round[0], [u,v] = round[1] ?? round[0]
    if (out.some(o => Math.hypot(o.x-x,o.z-z) < 2)) return false
    out.push({x,z,yaw:Math.atan2(x-u,z-v),round,patch,...more})
    return true
  }
  // Beside them, in the same room, with a clear way to them.
  const {hold,box:[x0,z0,x1,z1]} = r.cells[cell], at = city(hold)
  let best = null, least = Infinity
  for (let k = 0; k < 48; k++) {
    const turn = k*Math.PI/12, far = k < 24 ? BESIDE : BESIDE+1, s = stand(at.x+Math.sin(turn)*far,at.z+Math.cos(turn)*far)
    if (!s) continue
    const u = s[0]-a, v = s[1]-b, off = Math.hypot(s[0]-at.x,s[1]-at.z), ahead = Math.abs(Math.atan2(Math.sin(turn-hold[2]),Math.cos(turn-hold[2])))
    if (u < x0 || u > x1 || v < z0 || v > z1 || off < 1.9 || off > 4) continue
    // To their side rather than before them.
    const score = Math.abs(off-BESIDE)+Math.abs(ahead-1)*.7
    if (score < least) { least = score; best = s }
  }
  best ??= stand(at.x,at.z)
  if (!best) return null
  put([best],{x:best[0],z:best[1],r:2.4},{stays:true,yaw:Math.atan2(at.x-best[0],at.z-best[1])})
  const around = outside(r,ground,stand), go = (k, more) => { if (around.length) put([...around.slice(k),...around.slice(0,k)].map(p => [...p,1.5]),{x:around[k][0],z:around[k][1],r:7},more) }
  // The first of those outside leads them, and has the key (locks.js).
  if (n > 2 && !within) go(0,{role:'captain'})
  if (n > 5 && !within) go(Math.floor(around.length/2))
  // The rooms by how far they are from that one, the next ones first; theirs
  // comes last.
  const mid = ({box:[a,b,c,d]}) => [(a+c)/2,(b+d)/2], [mx,mz] = mid(r.cells[cell])
  const order = r.cells.map((o,k) => ({o,k,d:k === cell ? Infinity : Math.hypot(mid(o)[0]-mx,mid(o)[1]-mz)})).sort((p,q) => p.d-q.d).map(o => o.o)
  for (let k = 0; out.length < n && k < order.length*4; k++) {
    const own = order[k%order.length], next = order[(k+1)%order.length], [p0,p1,p2,p3] = own.box, turn = Math.floor(k/order.length)
    const way = [...own.walk.slice(turn%own.walk.length),...own.walk.slice(0,turn%own.walk.length)].map(p => { const {x,z} = city(p); return stand(x,z) }).filter(Boolean)
    const over = city(next.walk[turn%next.walk.length]), to = stand(over.x,over.z)
    if (way.length) put([...way.map(p => [...p,2]),...to ? [[...to,1]] : []],{x:a+(p0+p2)/2,z:b+(p1+p3)/2,r:Math.max(3,Math.min(p2-p0,p3-p1)/2-.6)})
  }
  return out
}
const looked = ({box:[a,b,c,d]}, ground) => {
  for (let i = Math.floor(a)-3; i <= c+3; i += 3) for (let j = Math.floor(b)-3; j <= d+3; j += 3) if (!ground.known(i,j)) return false
  return true
}
// `n` of them who keep its doors, those of the street first: by turns one who
// stands beside a door, a few steps this way and that, and one who goes round.
export function keepers(r, n, ground) {
  if (!looked(r,ground)) return null
  const [a,b,c,d] = r.box, stand = (x, z) => { const s = ground.settle(x,z); return s && [s[0]+.5,s[1]+.5] }, around = outside(r,ground,stand), out = []
  const own = doors(r).sort((p,q) => (p.side === r.back)-(q.side === r.back)), beside = (o, s, far) => {
    const u = s*(o.wide/2+far), F = far > 1.5 ? 3 : 2
    return o.side === 'N' ? stand(a+o.x+u,b-F) : o.side === 'S' ? stand(a+o.x+u,d+F) : o.side === 'W' ? stand(a-F,b+o.z+u) : stand(c+F,b+o.z+u)
  }
  const put = round => { if (!round[0] || round.length > 1 && !round[1]) return; const [x,z] = round[0], [u,v] = round[1] ?? round[0]; if (!out.some(m => Math.hypot(m.x-x,m.z-z) < 2)) out.push({x,z,yaw:Math.atan2(x-u,z-v),round,patch:{x,z,r:6}}) }
  for (let k = 0; out.length < n && k < n*4; k++) {
    const m = k >> 1, o = own[m%own.length], s = (m+Math.floor(m/own.length))%2 ? 1 : -1
    if (k%2 && around.length > 1) { const from = Math.floor(m*around.length*2/n)%around.length; put([...around.slice(from),...around.slice(0,from)].map(p => [...p,1.5])) }
    else { const near = beside(o,s,.9), off = beside(o,s,3.4); put([near && [...near,5],off && [...off,3]].filter(Boolean)) }
  }
  // One of them leads the rest, and has the key (locks.js).
  if (out.length) out[0].role = 'captain'
  return out
}
// `n` who go about a square, spread along one way round it, [[x, z], ...].
export function strollers(way, n, ground) {
  if (way.some(([x,z]) => !ground.known(Math.floor(x),Math.floor(z)))) return null
  const own = way.map(([x,z]) => ground.settle(x,z)).filter(Boolean).map(([i,j]) => [i+.5,j+.5,1.2])
  return Array.from({length:n},(_,k) => { const from = Math.floor(k*own.length/n), round = [...own.slice(from),...own.slice(0,from)], [x,z] = round[0], [u,v] = round[1]; return {x,z,yaw:Math.atan2(x-u,z-v),round,patch:{x,z,r:9}} })
    .filter((m,k,all) => all.findIndex(o => Math.hypot(o.x-m.x,o.z-m.z) < 2) === k)
}
// Round the house by its open sides, as far as one can walk: before every
// door and at the corners, in the order they come. Not in a yard behind that
// is shut off from the street: with the doors locked nobody gets to him there.
function outside(r, ground, stand) {
  const [a,b,c,d] = r.box, F = 2.6, points = []
  const side = {N:u => [a+u,b-F],E:u => [c+F,b+u],S:u => [a+u,d+F],W:u => [a-F,b+u]}
  for (const [name,long,back] of [['N',r.w,0],['E',r.d,0],['S',r.w,1],['W',r.d,1]]) {
    if (!r[name]) continue
    const list = [1,...doors(r).filter(o => o.side === name).map(o => name === 'N' || name === 'S' ? o.x : o.z),long-1].sort((p,q) => back ? q-p : p-q)
    points.push(...list.map(side[name]))
  }
  const front = doors(r).filter(o => o.side !== r.back).map(o => stand(...side[o.side](o.side === 'N' || o.side === 'S' ? o.x : o.z))).find(s => s && !inside(r,...s,.6)), way = []
  for (const [x,z] of points) {
    const s = stand(x,z), last = way.at(-1)
    if (!s || inside(r,...s,.6) || front && (s[0] !== front[0] || s[1] !== front[1]) && !ground.route(...front,...s,6000) || last && Math.hypot(last[0]-s[0],last[1]-s[1]) < 4 || last && !ground.route(...last,...s,2600)) continue
    way.push(s)
  }
  return way.length || !front ? way : [front]
}

// ---- a stray round ------------------------------------------------------------
// What it costs, how often at the most, and how close by a blast must be.
export const PRICE = 10, AGAIN = 1.5
const LEAST = 5, BLAST = 3.4, TALK = 7
export const WARN = ['Cẩn thận! Anh vừa bắn trúng người bị trói!','Đừng bắn về phía họ! Lại gần rồi hãy bắn!','Họ ngồi ngay sau tên lính. Đổi góc đi, Cắt!','Bình tĩnh! Ngắm cho chắc rồi mới bắn!']
/* Told of what the squad fires, and nobody else: `round(from, to)` for each of
   its rounds, `blast(at, near)` for what goes off, `near(p)` telling whether it
   is close to someone at `p` with no wall between. Whoever fires, one machine counts it,
   the one that runs the story: the rounds of the others are drawn there too. */
export function listen({crew, foes, marks, wrecks, fired, geo}, {counts, round, blast}) {
  fired.push((at,muzzle) => { if (counts()) round(muzzle,at) })
  const {trace} = marks, {felt} = wrecks
  marks.trace = (from, to, ...more) => {
    trace(from,to,...more)
    if (counts() && !foes.men.some(m => m.gun === from) && crew.list.some(c => !c.me && !c.down && Math.hypot(c.position.x-from.x,c.position.z-from.z) < 1.8)) round(from,to)
  }
  const open = (at, p) => { if (!geo) return true; const a = at.clone().setY(Math.max(at.y,p.y+.5)), b = at.clone().set(p.x,p.y+.8,p.z); return geo.cast(a,b,.03,false) > a.distanceTo(b)-.4 }
  wrecks.felt = (at, size, foe, ...more) => {
    felt?.(at,size,foe,...more)
    if (!foe && counts()) blast(at,p => Math.hypot(p.x-at.x,p.z-at.z) < BLAST && Math.abs(p.y-at.y) < 3 && open(at,p))
  }
}
/* `held(now)`: where those are who sit bound, [{x, y, z}]; `speaks`: whether Vy
   is there to say so. */
export function createHeld({crew, foes, battle, say, marks, wrecks, fired, geo}, {held, speaks = true}) {
  let now = null, clock = 0, struck = -9, spoke = -99, n = 0
  function blame() {
    if (clock-struck < AGAIN) return
    struck = clock
    const timed = now.limit > 0
    if (timed) now.limit = Math.min(now.limit,Math.max(LEAST,now.limit-PRICE))
    const news = {head:timed ? '−'+PRICE+' giây' : 'Trúng con tin!',line:timed ? 'Trúng con tin! Đừng bắn về phía họ' : 'Đừng bắn về phía họ',time:2.2,bad:true}
    battle.news = news
    say('fizz')
    battle.told?.({news:{...news}})
    if (speaks && clock-spoke > TALK) { spoke = clock; now.queue.unshift(['Vy',WARN[n++%WARN.length]]) }
  }
  const counts = () => now && !foes.following && !now.done && !now.late
  listen({crew,foes,marks,wrecks,fired,geo},{counts,round:(from,to) => { if (held(now).some(p => grazes(from,to,p))) blame() },blast:(at,near) => { if (held(now).some(near)) blame() }})
  return {step(dt, state) { clock += dt; now = state },reset() { now = null; struck = -9; spoke = -99 }}
}
