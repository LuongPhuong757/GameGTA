// A squad goes on together: a beat of kind 'go' (story/director.js) and who has
// to be there before it is done.
import assert from 'node:assert/strict'
import test from 'node:test'
import {WAITS,createDirector,needed} from '../src/soldier/story/director.js'

function walk(more = {}, count = 3) {
  const beats = [{kind:'go',place:'a',on:[0,0,0],within:3,...more},{kind:'go',place:'b',on:[500,0,0],within:3}], late = []
  const d = createDirector({beats},{pick:b => ({x:b.on[0],y:b.on[2],z:b.on[1]}),spot:() => null,late:() => late.push(1),ease() {},fight() {},won:() => true})
  const squad = Array.from({length:count},(_,k) => ({id:k+1,x:200+k,y:0,z:0,down:false})), run = s => { for (let t = 0; t < s-1e-6; t += .1) d.step(.1,squad) }
  return {d,squad,run,late}
}

test('half of those on their feet, rounded up, have to have come', () => {
  assert.deepEqual([1,2,3,4,5].map(needed),[1,1,2,2,3])
  const {d,squad,run} = walk({},5)
  run(1)
  assert.equal(d.now.meet,null,'nothing is said while no one is there')
  squad[0].x = 0
  run(1)
  assert.deepEqual([d.now.at,d.now.meet],[0,{n:1,of:3,left:WAITS-1}])
  squad[3].x = 1
  run(1)
  assert.equal(d.now.meet.n,2)
  squad[4].x = 1
  run(.2)
  assert.deepEqual([d.now.at,d.now.meet],[1,null])
})

test('one alone, and two, go on as soon as one is there', () => {
  for (const n of [1,2]) { const {d,squad,run} = walk({},n); run(1); squad[0].x = 0; run(.1); assert.equal(d.now.at,1) }
})

test('nobody waits for long, nor for those who are down or gone', () => {
  const far = walk()
  far.squad[1].x = 0
  far.run(WAITS-.5)
  assert.equal(far.d.now.at,0)
  far.run(1)
  assert.equal(far.d.now.at,1)
  // Down, or away, which is told the same way: the others are half of who is left.
  const fell = walk({},4)
  fell.squad[0].x = 0
  fell.run(1)
  assert.equal(fell.d.now.at,0)
  fell.squad[2].down = fell.squad[3].down = true
  fell.run(.2)
  assert.equal(fell.d.now.at,1)
  // The one who was there falls: it is not over by that.
  const lone = walk()
  lone.squad[0].x = 0
  lone.run(3)
  lone.squad[0].down = true
  lone.run(WAITS*2)
  assert.deepEqual([lone.d.now.at,lone.d.now.meet],[0,null])
})

test('who drove through has been there, and the clock stands while they wait', () => {
  const {d,squad,run,late} = walk({limit:10})
  run(4)
  const left = d.now.limit
  squad[0].x = 0
  run(.2)
  squad[0].x = -300
  run(8)
  assert.ok(d.now.limit > left-.3 && !late.length,'waiting costs no time')
  squad[2].x = 0
  run(.2)
  assert.equal(d.now.at,1)
  // Two in one car come at once.
  const car = walk()
  car.run(1)
  car.squad[0].x = car.squad[1].x = 1
  car.run(.1)
  assert.equal(car.d.now.at,1)
})
