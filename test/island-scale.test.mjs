import test from 'node:test'
import assert from 'node:assert/strict'
import {heightAt,landmarkAt,scaleAt,storeys} from '../src/island/scale.js'

const PLACES = [[-5800,0],[-3600,500],[-2400,0],[400,90],[10650,-1630]]

test('the island is built low, downtown a little taller, and order is kept in every place',() => {
  // Walk-up streets close the view and no more; Midtown's fronts keep their
  // height; the towers come down to a skyline of 100 to 130 m.
  assert.ok(heightAt(17) > 20 && heightAt(17) < 25)
  assert.ok(heightAt(46) > 44 && heightAt(46) < 50)
  assert.ok(heightAt(100) > 65 && heightAt(100) < 80)
  assert.ok(heightAt(400) > 105 && heightAt(400) < 130)
  assert.ok(heightAt(100,-5200,0) > heightAt(100)*1.05 && heightAt(100,-5200,0) < heightAt(100)*1.15)
  for (const at of [heightAt,landmarkAt]) for (const [x,z] of PLACES) {
    let last = -Infinity
    for (let h = 0; h <= 600; h += .25) { const v = at(h,x,z); assert.ok(v > last,`${h} at ${x}`); last = v }
    // The tall ones do not all end at one height: 50 m more shows.
    for (let h = 100; h <= 400; h += 50) assert.ok(at(h+50,x,z)-at(h,x,z) > 3,`${h} at ${x}`)
  }
  // Smooth along the island: a few per cent a hundred metres at most.
  for (let x = -6000; x < 15000; x += 10) assert.ok(Math.abs(scaleAt(x+100)-scaleAt(x)) < .07)
})

test('a landmark stands clear of the roofs round it, and no lower than another building of its height',() => {
  for (const [x,z] of PLACES) {
    for (let h = 0; h <= 600; h += 1) assert.ok(landmarkAt(h,x,z) >= heightAt(h,x,z)-1e-9,`${h} at ${x}`)
    // The summit tower over anything the data has.
    assert.ok(landmarkAt(443,x,z) > heightAt(472,x,z)*2)
  }
})

test('a part of a building keeps its share of the building\'s height, in its own place',() => {
  for (const [x,z] of [[-5200,0],[400,90],[10650,-1630]]) {
    const y = storeys(381,x,z), own = storeys(381,x,z,heightAt)
    assert.ok(Math.abs(y(381)-landmarkAt(381,x,z)) < 1e-9)
    assert.ok(Math.abs(own(381)-heightAt(381,x,z)) < 1e-9)
    assert.ok(Math.abs(y(190.5)/y(381)-.5) < 1e-9)
  }
  // Downtown, the same tower's parts stand taller than in Midtown.
  assert.ok(storeys(200,-5200,0)(100) > storeys(200)(100)*1.05)
})

test('a building\'s parts start at the street, rise, and meet its top as built',() => {
  for (const top of [5,16,28,45.8,68,90,120,381]) {
    const at = storeys(top)
    assert.equal(at(0),0)
    assert.ok(Math.abs(at(top)-landmarkAt(top)) < 1e-9,`${top}`)
    for (let h = .5; h <= top; h += .5) assert.ok(at(h) > at(h-.5),`${top}: rises at ${h}`)
  }
})

test('the lift grows in from 3 m real, so kiosks and sheds keep their own size',() => {
  for (const h of [1,2.5,3]) assert.ok(Math.abs(heightAt(h)-h) < 1e-9,String(h))
  assert.ok(heightAt(5) < 5+6*.5)
  // From 8 m the walk-ups get the whole lift.
  assert.ok(Math.abs(heightAt(10)-16) < 1e-9)
})
