// Hallstatt and Santorini, past Ha Long Bay (src/island/abroad): whole,
// inside the world, and reached by web from the bay and from each other.
import '../tools/island/as-built.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {abroad} from '../src/island/abroad/index.js'
import {crags,lands,LAKE,FALLS,STREET} from '../src/island/abroad/layout.js'
import {height,slopes,geometry,grove,squares} from '../src/island/abroad/alps.js'
import {bodies,rock} from '../src/island/halong/karst.js'
import {islets,EDGE} from '../src/island/halong/layout.js'
import {further,lift} from '../src/island/water/passage.js'
import {inside} from '../src/island/water/isles.js'

const WEB = 110

test('both places are whole, solid, and the same with their model left for later',() => {
  const now = abroad(false), later = abroad(true)
  now.forEach((p,i) => {
    assert.ok(p.near.indexCount/3 > 1e5 && p.near.indexCount/3 < 6e5,p.name)
    assert.ok(p.far.indexCount/3 < 40000,p.name)
    assert.equal(later[i].near.geometry().index.count,0)
    assert.deepEqual(later[i].solids,p.solids)
    for (const s of p.solids) {
      assert.ok([s.x,s.y,s.z,s.w,s.h,s.d,s.yaw,s.slope].every(Number.isFinite) && s.w > 0 && s.h > 0 && s.d > 0,p.name)
      assert.ok(s.x > 10200 && s.x < EDGE && Math.abs(s.z) < 3300,p.name)
    }
  })
})

test('the cliff is solid and light enough',() => {
  for (const k of crags()) {
    for (const b of bodies(k.stacks)) assert.ok(b.every(Number.isFinite) && b[4] > 0 && (b[7] > 0 || b[3] > 0 && b[5] > 0))
    assert.ok(rock(k.stacks,10).index.length/3 < 90000)
    assert.ok(k.x+k.r < EDGE+80)
  }
})

test('the Alps rise behind the village, never in it, and are stood on where they are drawn',() => {
  // Clear of the houses' strip, over the fall and at the lookout's foot.
  for (let z = LAKE.z0+10; z < LAKE.z1; z += 20) for (let x = 10990; x < 11095; x += 15) if (Math.abs(z-FALLS[1]) > 60) assert.ok(height(x,z) < 2,x+','+z)
  assert.ok(height(11140,FALLS[1]) > 88 && height(11200,-930) > 78)
  let top = 0
  for (let x = 11200; x < EDGE; x += 40) for (let z = -1500; z < -500; z += 40) top = Math.max(top,height(x,z))
  assert.ok(top > 350,'a real mountain: '+top)
  const solid = slopes()
  assert.ok(solid.length < 3500)
  for (const s of solid) {
    assert.ok([s.x,s.y,s.z,s.w,s.h,s.d,s.yaw,s.slope].every(Number.isFinite) && s.w > 0 && s.h > 0)
    // Its top is the ground's own height at its middle.
    assert.ok(Math.abs(s.y+s.h/2-(STREET+height(s.x,s.z))) < .01)
  }
  const mesh = geometry()
  assert.ok(mesh.index.count/3 < 120000)
  assert.ok(mesh.attributes.position.array.every(Number.isFinite))
  const trees = squares().flatMap(([i,j]) => grove(i,j))
  assert.ok(trees.length > 5000 && trees.length < 25000,trees.length+' spruces')
  for (const [x,y,z] of trees) assert.ok(Math.abs(y+.7-STREET-height(x,z)) < .01)
})

test('balloons carry a web from the bay to each, and from one to the other',() => {
  const [lake,rim] = lands(), near = (ring,x,z) => { let d = Infinity; for (let i = 0; i < ring.length; i += 2) d = Math.min(d,Math.hypot(ring[i]-x,ring[i+1]-z)); return d }
  const [west,east,across] = further(), bay = (x,z) => Math.min(...islets().map(k => Math.hypot(k.x-x,k.z-z)-k.r))
  for (const line of [west,east,across]) line.forEach(([x,z,,k],i) => {
    assert.ok(lift(k) > 25)
    if (i) assert.ok(Math.hypot(x-line[i-1][0],z-line[i-1][1]) < WEB-10)
    for (const ring of lands()) assert.ok(!inside(ring,x,z))
  })
  assert.ok(bay(...west[0]) < WEB && bay(...east[0]) < WEB)
  assert.ok(near(lake,...west.at(-1)) < WEB && near(lake,...across[0]) < WEB)
  assert.ok(near(rim,...east.at(-1)) < WEB && near(rim,...across.at(-1)) < WEB,'the rim')
})
