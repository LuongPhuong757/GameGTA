// Venice in full detail (src/island/real/venice.js, marco.js): each quarter
// and great building sound and light enough, the same every time, and what
// is drawn standing where it is solid.
import test from 'node:test'
import assert from 'node:assert/strict'
import {LAYERS,UV,KIND} from '../src/island/real/layers.js'
import {quarter} from '../src/island/real/venice.js'
import {plan,GREAT,X0,Z0} from '../src/island/sights/lagoon.js'
import {venice,grand} from '../src/island/sights/venice.js'

const sound = (g,name) => {
  const n = g.attributes.position.count, tint = g.attributes.color.array
  assert.ok(g.index.count && g.index.array.every(i => i < n) && g.attributes.position.array.every(Number.isFinite),name)
  for (let i = 0; i < n; i++) { const k = tint[4*i+3]; assert.ok(k >= UV && k < UV+LAYERS.length || k >= KIND && k < KIND+16,`${name} ${k}`) }
  return g.index.count/3
}
test('each quarter is sound and light enough, lighter for a phone, far lighter from afar',() => {
  const {quarters} = plan()
  assert.equal(quarters.reduce((n,q) => n+q.houses.length,0),plan().houses.length)
  assert.equal(quarters.reduce((n,q) => n+q.palaces.length,0),plan().palaces.length)
  for (const k of [0,5,12]) {
    const full = sound(quarter({k}),'quarter '+k), low = sound(quarter({k,low:true}),'low '+k), flat = sound(quarter({k,plain:true}),'plain '+k)
    assert.ok(full < 380000 && low < full*.5 && flat < full*.08,`${k}: ${full} ${low} ${flat}`)
  }
  assert.deepEqual(quarter({k:5}).attributes.position.array,quarter({k:5}).attributes.position.array)
})
test('each great building is sound, and has its plain self for afar',() => {
  for (const {name} of GREAT) {
    const full = sound(quarter({k:name}),name), low = sound(quarter({k:name,low:true}),name)
    assert.ok(full < 70000 && low < full,`${name} ${full} ${low}`)
    const g = grand(name)
    assert.ok(g.index.count/3 > 100 && g.index.count/3 < full,name)
    // Both in the same place.
    const mid = g => { g.computeBoundingBox(); const b = g.boundingBox; return [(b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2] }, a = mid(g), b = mid(quarter({k:name}))
    assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1]) < 6,`${name} ${a} ${b}`)
  }
})
test('every house can be landed on, walls and both slopes of its roof',() => {
  const {solids} = venice({plain:true})
  for (const h of plan().houses.slice(0,200)) {
    const x = X0+h.u, z = Z0+h.v, own = solids.filter(s => Math.hypot(s.x-x,s.z-z) < h.d/2+.6 && s.camera)
    assert.ok(own.length >= 3,`${h.k}`)
  }
})
