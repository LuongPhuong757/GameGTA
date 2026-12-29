import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {GUNS,COMMON,RARE,common,reaches,found,createRack} from '../src/ordnance/guns.js'
import {FIRE,SMOKE,spread,hides,burns} from '../src/ordnance/clouds.js'
import {toss,fly} from '../src/ordnance/flight.js'

const V = (x,y,z) => new Vector3(x,y,z)
const box = (text = null) => ({text,read() { return this.text },write(t) { this.text = t }})

test('every gun is whole, and none has rounds without end', () => {
  for (const [id,g] of Object.entries(GUNS)) {
    assert.equal(g.id,id)
    assert.ok(g.name && ['main','side'].includes(g.kind) && g.rate > 0 && g.power > 0 && g.size > 0 && g.reload > 0 && g.muzzle.length === 3)
    assert.ok(g.left <= g.most)
    assert.ok(Number.isFinite(g.most) && g.left > 0)
    assert.ok(COMMON.includes(id) || RARE.includes(id) || id === 'pistol')
  }
  for (const id of RARE) assert.ok(GUNS[id].rare)
})

test('a round weakens with the way it goes, but a sniper\'s never does', () => {
  assert.equal(reaches(GUNS.awm,400),1)
  assert.equal(reaches(GUNS.shotgun,5),1)
  assert.ok(reaches(GUNS.shotgun,20) < .8 && Math.abs(reaches(GUNS.shotgun,90)-.12) < 1e-9)
})

test('two long guns and one at the side: a free place is filled, then the one in hand is swapped', () => {
  const r = createRack()
  // He sets out with a pistol and nothing else.
  assert.deepEqual(r.slots.map(s => s?.id),[undefined,undefined,'pistol'])
  assert.ok(!r.armed && r.now === 2)
  assert.deepEqual(r.take(found('rifle')),{slot:0,gave:null})
  assert.ok(r.armed && r.first === 0)
  assert.equal(r.fits(found('ak')),'free')
  assert.deepEqual(r.take(found('ak')),{slot:1,gave:null})
  assert.equal(r.fits(found('kar')),null)
  r.draw(1)
  const {slot,gave} = r.take(found('kar'))
  assert.ok(slot === 1 && gave.id === 'ak' && gave.left === 90)
  // With the pistol out, the long gun last held is the one given up.
  r.draw(2)
  assert.equal(r.take(found('awm')).gave.id,'kar')
  assert.equal(r.take(found('deagle')).gave.id,'pistol')
  assert.deepEqual(r.slots.map(s => s.id),['rifle','awm','deagle'])
})

test('the same gun again gives only its rounds, and never more than can be carried', () => {
  const r = createRack()
  r.take(found('awm'))
  assert.equal(r.fits(found('awm')),'rounds')
  assert.equal(r.take({id:'awm',rounds:5,left:10}).rounds,15)
  assert.equal(r.take(found('awm')).rounds,GUNS.awm.most-35)
  assert.equal(r.refill(9),GUNS.pistol.most-GUNS.pistol.left)
  assert.equal(r.refill(3),0)
  assert.ok(!r.short)
  r.slots[0].left = 0
  assert.ok(r.short)
  assert.equal(r.refill(1),20)
})

test('the fallen keep their guns with a full magazine and lose a third of the spare rounds', () => {
  const r = createRack()
  r.take({id:'ak',rounds:0,left:100})
  r.fell()
  assert.deepEqual(r.slots[0],{id:'ak',rounds:30,left:65})
  assert.equal(r.slots[2].left,Math.floor(GUNS.pistol.left*.65))
})

test('back at the start of a task he has the rounds he had then, and the gun he has come by since', () => {
  const r = createRack()
  r.take({id:'ak',rounds:12,left:100})
  const had = r.slots.map(s => s && {...s})
  r.slots[0].left = 3
  r.take({id:'awm',rounds:1,left:6})
  r.back(had)
  assert.deepEqual(r.slots[0],{id:'ak',rounds:30,left:100})
  assert.equal(r.slots[1].id,'awm')
  assert.equal(r.slots[1].left,6)
})

test('the guns are there again in the next chapter, whatever was written down', () => {
  const store = box(), r = createRack(store)
  r.take({id:'awm',rounds:3,left:12}); r.save()
  assert.deepEqual(createRack(store).slots,[{id:'awm',rounds:3,left:12},null,{id:'pistol',rounds:15,left:45}])
  for (const text of ['nonsense','{}','{"slots":[{"id":"constructor"},{"id":"pistol"},{"id":"ak"}]}'])
    assert.deepEqual(createRack(box(text)).slots.map(s => s?.id),[undefined,undefined,'pistol'],text)
  assert.deepEqual(createRack(box('{"slots":[{"id":"rifle"},{"id":"rifle"}]}')).slots.map(s => s?.id),['rifle',undefined,'pistol'])
  // Chapter 1 played again begins with nothing.
  const again = createRack(store)
  again.strip()
  assert.deepEqual(createRack(store).slots.map(s => s?.id),[undefined,undefined,'pistol'])
  const much = createRack(box('{"slots":[{"id":"ak","rounds":999,"left":-4},{"id":"awm","rounds":2,"left":9999}]}')).slots
  assert.ok(much[0].rounds === 30 && much[0].left === 0 && much[1].left === GUNS.awm.most*3)
  // More of them than he can carry are no use to him, and no more are added.
  const r3 = createRack(box('{"slots":[{"id":"awm","rounds":2,"left":9999}]}'))
  assert.equal(r3.take({id:'awm',rounds:5,left:5}).rounds,0)
})

test('the AK is slower than the M4 and does more harm, and both turn up most', () => {
  const {rifle,ak} = GUNS
  assert.ok(ak.rate > rifle.rate*1.2 && ak.power > rifle.power*1.25 && ak.power < rifle.power*1.5)
  const all = Array.from({length:1000},(_,i) => common((i+.5)/1000)), of = id => all.filter(x => x === id).length
  for (const id of COMMON) assert.ok(of(id) > 50 && of(id) <= Math.max(of('ak'),of('rifle')),id)
})

test('smoke hides one from another while it stands, but not two who all but touch', () => {
  const c = {p:V(0,0,0),t:4}, a = V(-15,1.5,0), b = V(15,1.5,0)
  assert.ok(hides(c,a,b))
  assert.ok(!hides(c,a,V(-9,1.5,0)) && !hides(c,V(-15,1.5,9),V(15,1.5,9)))
  assert.ok(!hides(c,V(-.8,1.5,0),V(.8,1.5,0)))
  assert.ok(hides(c,V(0,1.5,0),b))
  assert.ok(!hides({...c,t:0},a,b) && !hides({...c,t:SMOKE.life},a,b))
  assert.ok(spread(0) < spread(1) && spread(5) === SMOKE.r && spread(SMOKE.life) === 0)
})

test('fire burns who stands in it, not one beside it or on the floor above', () => {
  const c = {p:V(0,0,0),t:1}
  assert.ok(burns(c,V(2,0,2)) && !burns(c,V(FIRE.r+.2,0,0)) && !burns(c,V(0,3,0)))
})

test('a bottle breaks where it first strikes the floor, a smoke can rolls a little and then pours', () => {
  const meet = (o, d, most) => { const t = -o.y/d.y; return d.y < 0 && t <= most ? {d:Math.max(0,t),n:V(0,1,0)} : null }
  const end = kind => { const o = toss(V(0,1.5,0),V(0,4,-9),kind); while (!o.over) fly(o,meet); return o }
  const fire = end('fire'), smoke = end('smoke'), bomb = end('grenade')
  assert.ok(fire.t < smoke.t && smoke.t < bomb.t)
  assert.ok(Math.abs(fire.p.y) < .2)
})

test('a man who burns to death is told as the doing of whoever threw the fire', async () => {
  const {createClouds} = await import('../src/ordnance/clouds.js')
  const nothing = () => {}, man = {on:true,march:{position:V(1,0,0)}}, told = []
  const clouds = createClouds({ctx:{u:{night:{value:0},sun:{value:V(0,1,0)}},scene:{add:nothing},camera:{position:V(0,2,9),quaternion:{x:0,y:0,z:0,w:1}}},
    blaze:{splash:nothing,floor:nothing,lick:nothing},foes:{men:[man],following:false},motor:{position:V(30,0,0),action:{mode:'run'}},player:{down:false},
    below:() => 0,loud:nothing,scorch:(m,d,by) => told.push(by),singe:() => assert.fail('the player is far off'),heat:nothing})
  clouds.add('fire',V(0,0,0),{mine:false,by:2})
  for (let k = 0; k < 40; k++) clouds.step(.05)
  assert.ok(told.length >= 6 && told.every(by => by === 2))
  clouds.clear(); told.length = 0
  clouds.add('fire',V(0,0,0))
  clouds.step(.3)
  assert.deepEqual(told,[0])
})
