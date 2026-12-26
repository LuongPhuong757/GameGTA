// Ha Long Bay north of the city, and the way over the harbour to the statue:
// all of it crossed by web, from the quay and from the Battery.
import '../tools/island/as-built.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {bay,halong,outlines} from '../src/island/halong/index.js'
import {bodies,rock,wood} from '../src/island/halong/karst.js'
import {BAY,EDGE,islets} from '../src/island/halong/layout.js'
import {coastAt} from '../src/island/coast.js'
import {LANES} from '../src/island/water/boats.js'
import {ISLES,inside} from '../src/island/water/isles.js'
import {SHORE} from '../src/island/water/shore-data.js'
import {passage,moorings,lift} from '../src/island/water/passage.js'
import {grounds} from '../src/island/water/grounds.js'

// A web's reach (120 m), less some to spare.
const WEB = 110
// Which of the bodies can be reached from the start, leaping gap by gap.
function reached(list,start) {
  const seen = new Set(list.map((b,i) => i).filter(i => start(list[i]))), todo = [...seen]
  while (todo.length) {
    const a = list[todo.pop()]
    list.forEach((b,i) => { if (!seen.has(i) && Math.hypot(a.x-b.x,a.z-b.z)-a.r-b.r < WEB) { seen.add(i); todo.push(i) } })
  }
  return seen
}

test('every islet of the bay is within a web of the next, from the city\'s quay on',() => {
  const list = islets()
  assert.ok(list.length > 150)
  assert.deepEqual(list,islets(),'the same every time')
  assert.equal(reached(list,k => k.x-k.r-coastAt(k.z) < WEB).size,list.length)
  for (const k of list) assert.ok(k.x-k.r > coastAt(k.z) && k.x+k.r < EDGE && k.z > BAY[1]-k.r && k.z < BAY[3]+k.r)
})

test('the rocks are solid where they are drawn, and trees stand on them',() => {
  for (const k of bay().rocks) {
    const list = bodies(k.stacks)
    assert.ok(list.length > 0)
    for (const b of list) assert.ok(b.every(Number.isFinite) && b[4] > 0 && (b[7] > 0 || b[3] > 0 && b[5] > 0),'rock '+k.seed)
    const m = rock(k.stacks,10)
    assert.ok(m.index.length/3 < 60000)
  }
  const [k] = bay().rocks
  assert.ok(wood(k.stacks,k.seed).length > 5)
})

test('the junks sail clear of every rock',() => {
  const rings = outlines()
  for (const name of ['bayWest','bayCave','baySouth']) for (let i = 1; i < LANES[name].length; i++) {
    const [a,b] = [LANES[name][i-1],LANES[name][i]], n = Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4)
    for (let t = 0; t <= n; t++) {
      const x = a[0]+(b[0]-a[0])*t/n, z = a[1]+(b[1]-a[1])*t/n
      assert.ok(!rings.some(r => inside(r,x,z)),`${name} ${x|0},${z|0}`)
    }
  }
})

test('the bay\'s pieces are whole: nothing without a size, nothing without a place',() => {
  for (const p of [...halong(),...passage(),grounds()]) for (const s of p.solids) {
    assert.ok([s.x,s.y,s.z,s.w,s.h,s.d,s.yaw].every(Number.isFinite),p.name)
    assert.ok(s.w > 0 && s.h > 0 && s.d > 0,p.name)
    // A web holds only what the view's own cast meets (game/motion/geometry.js); low decks stay out of the view's way.
    assert.ok(s.camera !== false || s.tag === 'pier' && s.h <= 3,p.name+' takes no web')
  }
})

test('balloons and ships carry a web from the Battery to the statue\'s island',() => {
  const list = moorings().map(([x,z,kind]) => ({x,z,r:kind === 'ship' ? 6 : 9}))
  // Balloon to balloon, near enough for a web and high enough to swing from.
  const line = moorings().filter(m => m[2] === 'balloon')
  for (const [i,[x,z,,k]] of line.entries()) {
    assert.ok(lift(k) > 25)
    if (i) assert.ok(Math.hypot(x-line[i-1][0],z-line[i-1][1]) < WEB-20)
  }
  const shore = (ring,b) => { let d = Infinity; for (let i = 0; i < ring.length; i += 2) d = Math.min(d,Math.hypot(ring[i]-b.x,ring[i+1]-b.z)); return d-b.r }
  assert.ok(shore(SHORE,list[0]) < WEB && shore(ISLES.liberty,list.at(-1)) < WEB)
  assert.equal(reached(list,b => b === list[0]).size,list.length)
  // In open water, and no boat's lane through them.
  const off = (p,a,b) => { const dx = b[0]-a[0], dz = b[1]-a[1], t = Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[1])*dz)/(dx*dx+dz*dz))); return Math.hypot(p.x-a[0]-dx*t,p.z-a[1]-dz*t) }
  for (const b of list) {
    for (const ring of [SHORE,...Object.values(ISLES)]) assert.ok(!inside(ring,b.x,b.z))
    for (const [name,lane] of Object.entries(LANES)) for (let i = 1; i < lane.length; i++) assert.ok(off(b,lane[i-1],lane[i]) > 60,`${name} by ${b.x|0},${b.z|0}`)
  }
})
