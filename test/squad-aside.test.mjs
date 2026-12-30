// The game of the others goes on while the page that runs it is paused or out
// of sight (src/squad/aside.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {createDrift,createTicker,idle,unmoved} from '../src/squad/aside.js'
import {createCrew} from '../src/squad/crew.js'

test('the ticks of the time gone by are done, however seldom the page has its turn; of a long sleep only the end', () => {
  let n = 0
  const drift = createDrift({beat:1/60,tick:() => n++})
  assert.equal(drift.turn(1000),0,'the first turn only looks at the clock')
  for (let t = 1040; t <= 3000; t += 40) drift.turn(t)
  assert.ok(Math.abs(n-120) <= 1,n+' in two seconds')
  n = 0
  drift.turn(63000)
  assert.ok(n <= 31,n+' after a minute')
  drift.stop(); n = 0
  drift.turn(90000)
  assert.equal(n,0)
})

test('the worker’s clock runs only while it is wanted, and is made once', () => {
  let made = 0, turns = 0
  const w = {said:[],postMessage(v) { this.said.push(v) }}
  const ticker = createTicker(() => turns++,() => { made++; return w })
  ticker.run(true); ticker.run(true); w.onmessage(); w.onmessage()
  ticker.run(false); w.onmessage()
  assert.equal(turns,2)
  ticker.run(true)
  assert.equal(made,1)
  assert.deepEqual(w.said.map(Boolean),[true,false,true])
  // Where there are no workers it is as it was: the others wait for him.
  assert.doesNotThrow(() => createTicker(() => {},() => { throw Error('none') }).run(true))
})

test('he who stands aside asks for nothing, and none of the enemy goes for him', () => {
  assert.ok(Object.values(idle()).every(v => !v))
  assert.equal(unmoved().dx,0)
  const at = x => ({position:{x,y:0,z:0},velocity:{}}), crew = createCrew({motor:at(0),player:{}})
  crew.add({id:2,...at(50)})
  assert.equal(crew.nearest(1,0).id,0)
  crew.self.aside = true
  assert.equal(crew.self.away,true)
  assert.equal(crew.nearest(1,0).id,2)
  assert.equal(crew.up().length,1)
  crew.self.aside = false
  assert.equal(crew.self.away,false)
  crew.self.away = true
  assert.equal(crew.self.away,true,'a film of his own is another matter')
})
