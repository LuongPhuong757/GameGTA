// What the soldier wears, and what the stunning grenade does to whoever sees
// it (src/ordnance/armour.js, daze.js), and the keys of the grenades.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {HEAD,LEVELS,WORN,createArmour,mostOf,piece} from '../src/ordnance/armour.js'
import {FLASH,glare,white} from '../src/ordnance/daze.js'

const box = (text = null) => ({text,read() { return this.text },write(t) { this.text = t }})
const near = (a, b, by = 1e-9) => assert.ok(Math.abs(a-b) < by,a+' is not '+b)

test('with nothing on he feels all of it, on the whole, and a fall or a fire goes through anything', () => {
  const a = createArmour(), n = 1000
  let sum = 0
  for (let k = 0; k < n; k++) sum += a.take(10,'round',(k+.5)/n)
  near(sum/n,10,1e-6)
  near(a.take(40,'blast'),40)
  a.wear(piece('vest',3)); a.wear(piece('helmet',3))
  assert.equal(a.take(12,'fire'),12)
  assert.equal(a.take(12),12)
})

test('the better the level the more it keeps off, a third to a half, and it wears out by it', () => {
  let last = Infinity
  for (const level of [1,2,3]) {
    const a = createArmour()
    a.wear(piece('vest',level)); a.wear(piece('helmet',level))
    const felt = a.take(10,'blast')
    near(felt,10*(1-LEVELS[level].share))
    assert.ok(felt < last && felt >= 5-1e-9)
    last = felt
    near(a.vest.left,mostOf('vest',level)-8); near(a.helmet.left,mostOf('helmet',level)-2)
  }
})

test('a round goes to the head or to the body, each has its own, and it is told when one is done for', () => {
  const a = createArmour(), broke = []
  a.broke = kind => broke.push(kind)
  a.wear(piece('vest',1))
  const bare = createArmour()
  assert.equal(a.take(10,'round',HEAD/2),bare.take(10,'round',HEAD/2))
  assert.ok(a.take(10,'round',.9) < bare.take(10,'round',.9))
  for (let k = 0; k < 40 && a.vest; k++) a.take(10,'round',.9)
  assert.ok(!a.vest && broke.join() === 'vest')
  // The last hit is only taken off by what was left of it.
  a.wear({kind:'vest',level:3,left:1})
  assert.ok(a.take(100,'blast') > 99)
})

test('only a better one is put on, and all of it is there in the next chapter', () => {
  const store = box(), a = createArmour(store)
  assert.ok(WORN.every(kind => a.better(piece(kind,1))))
  a.wear(piece('vest',2))
  assert.ok(!a.better(piece('vest',1)) && !a.better(piece('vest',2)) && a.better(piece('vest',3)))
  a.take(100,'round',.9)
  // A new one of the same level is better than one half worn.
  assert.ok(a.better(piece('vest',2)))
  a.save()
  assert.deepEqual(createArmour(store).vest,a.vest)
  a.lose()
  assert.equal(createArmour(store).vest,null)
  for (const text of ['nonsense','{"vest":{"level":9,"left":5}}','{"vest":{"level":1,"left":-5}}','{"helmet":7}']) { const b = createArmour(box(text)); assert.ok(!b.vest && !b.helmet,text) }
  assert.equal(createArmour(box('{"vest":{"level":1,"left":9999}}')).vest.left,mostOf('vest',1))
})

test('the stunning one blinds most who look at it from near, and no one far off or behind a wall', () => {
  assert.equal(glare(3,true,1),1)
  assert.ok(glare(3,true,-1) >= .5 && glare(3,true,-1) < .7)
  assert.ok(glare(10,true,1) > glare(10,true,-1) && glare(10,true,1) < 1)
  assert.equal(glare(FLASH.far,true,1),0)
  assert.equal(glare(9,false,1),0)
  assert.ok(glare(4,false,1) > 0 && glare(4,false,1) < .35)
})

test('the picture is white at once, then clears and never comes back', () => {
  const full = FLASH.own
  assert.equal(white(full,full),1)
  assert.equal(white(0,full),0)
  assert.equal(white(0,0),0)
  let last = 1
  for (let t = full; t >= 0; t -= .02) { const w = white(t,full); assert.ok(w <= last+1e-9); last = w }
  assert.ok(last < .01)
  // One hardly caught is not blinded all the way.
  assert.ok(white(.5,.5) < .5)
})

test('each grenade has a key of its own, and none of them does anything else', () => {
  const read = p => readFileSync(new URL('../'+p,import.meta.url),'utf8')
  const controls = read('src/game/controls.js'), hud = read('src/ordnance/hud.js')
  const codes = controls.match(/const NADES = \[(.+?)\]/)[1].match(/Key[A-Z]/g)
  assert.deepEqual(codes,['KeyG','KeyT','KeyB','KeyV'])
  const soldiering = controls.match(/for \(const code of \[(.+?)\]\) delete soldiering/)[1], own = controls.match(/Object\.assign\(soldiering,(.+?)\)/)[1], shortcuts = controls.match(/const shortcuts = \{(.+?)\n\}/s)[1]
  for (const code of codes) {
    assert.ok(!own.includes(code) && (soldiering.includes(code) || !shortcuts.includes(code)),code)
    assert.ok(controls.match(/const directions = new Set\(\[(.+?)\]\)/s)[1].includes(code),code)
  }
  assert.match(hud,/grenade:'G',fire:'T',smoke:'B',flash:'V'/)
})
