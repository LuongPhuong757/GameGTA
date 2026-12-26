// The Eiffel Tower, Venice, Kyoto and the Swiss corner, in Manhattan's own
// blocks (src/island/sights): whole, solid, light enough, on their ground.
import test from 'node:test'
import assert from 'node:assert/strict'
import {sights} from '../src/island/sights/index.js'
import {matterhorn} from '../src/island/sights/alps.js'
import {ZONES,ALPS,LAKE} from '../src/island/sights/zones.js'
import {bodies,rock} from '../src/island/halong/karst.js'
import {inside} from '../src/island/water/isles.js'

// Where each may stand: its zone, and a stride of kerb round it.
const box = ring => { const x = ring.filter((_,i) => !(i%2)), z = ring.filter((_,i) => i%2); return [Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)] }
const ground = {'Eiffel Tower':box(ZONES.eiffel),Venice:box(ZONES.venice),Kyoto:box(ZONES.kyoto),Switzerland:[3790,5068,-656,14]}

test('each place is whole, solid, and the same with its model left for later',() => {
  const now = sights(false), later = sights(true)
  assert.deepEqual(now.map(p => p.name),Object.keys(ground))
  now.forEach((p,i) => {
    assert.ok(p.near.indexCount/3 > 1.5e4 && p.near.indexCount/3 < 6e5,p.name)
    assert.ok(p.far.indexCount/3 < 40000,p.name)
    assert.equal(later[i].near.geometry().index.count,0)
    assert.deepEqual(later[i].solids,p.solids)
    const [x0,x1,z0,z1] = ground[p.name]
    for (const s of p.solids) {
      assert.ok([s.x,s.y,s.z,s.w,s.h,s.d,s.yaw,s.slope].every(Number.isFinite) && s.w > 0 && s.h > 0 && s.d > 0,p.name)
      assert.ok(s.x > x0-12 && s.x < x1+12 && s.z > z0-12 && s.z < z1+12,`${p.name}: ${s.x}, ${s.z}`)
    }
    assert.ok(p.solids.filter(s => s.camera).length > 100,`${p.name} takes a web`)
  })
})

test('the Matterhorn is solid, light enough, and stays on the great lawn',() => {
  const k = matterhorn(), blocks = bodies(k.stacks)
  for (const b of blocks) assert.ok(b.every(Number.isFinite) && b[4] > 0 && (b[7] > 0 || b[3] > 0 && b[5] > 0))
  assert.ok(rock(k.stacks,5).index.length/3 < 60000)
  for (const s of k.stacks) for (const [x,z] of s.ring) assert.ok(Math.abs(s.x+x-ALPS.x) < ALPS.w/2 && Math.abs(s.z+z-ALPS.z) < ALPS.d/2+4,`${s.x+x}, ${s.z+z}`)
})

test('the lake is the reservoir the park has',async () => {
  const {parks} = await import('../src/island/park/shapes.js'), ring = parks().central.water.find(w => w.name === 'RESERVOIR').rings[0]
  assert.equal(ring.length,LAKE.length)
  ring.forEach((v,i) => assert.ok(Math.abs(v-LAKE[i]) < .3))
})

test('the zones lie apart',() => {
  const rings = Object.values(ZONES)
  rings.forEach((a,i) => rings.forEach((b,j) => { if (i !== j) for (let k = 0; k < a.length; k += 2) assert.ok(!inside(b,a[k],a[k+1])) }))
})
