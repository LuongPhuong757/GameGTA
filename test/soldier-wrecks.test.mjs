import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {harm,lot,createWrecks,CAR} from '../src/soldier/wrecks.js'
import {PACE} from '../src/soldier/march.js'

const parked = [{x:0,z:0,dx:0,dz:1,type:'sedan'},{x:0,z:5.6,dx:0,dz:1,type:'sedan'},{x:0,z:60,dx:1,dz:0,type:'van'}]
const size = () => [1.88,1.46,4.6]

test('harm is full close by, falls away, and ends', () => {
  assert.equal(harm(1),harm(3))
  assert.ok(harm(5) < harm(3) && harm(5) > harm(7))
  assert.equal(harm(8),0)
  assert.equal(harm(6,.68),0)
  assert.ok(harm(1) < 100, 'one blast alone does not kill a man in full health')
})

test('a round finds the car it struck, turned or not', () => {
  const cars = lot(parked,size)
  assert.equal(cars.at(new Vector3(.94,-18.5,2)),parked[0])
  assert.equal(cars.at(new Vector3(1.4,-18.5,2)),null)
  assert.equal(cars.at(new Vector3(0,-16,0)),null)
  assert.equal(cars.at(new Vector3(2.2,-18.5,60)),parked[2])
})

function stage(men = [], at = new Vector3(40,-19.2,0)) {
  const cars = parked.map(c => ({...c})), solids = cars.map(c => ({x:c.x,z:c.z,minY:-19.2,maxY:-17.7,tag:'parked'})), harmed = [], hits = []
  const wrecks = createWrecks({ctx:{mapTraffic:{parked:cars},camera:{position:at.clone(),quaternion:{x:0,y:0,z:0,w:1}}},
    motor:{position:at,geo:{cast:(p,q) => p.distanceTo(q),query:(x0,z0,x1,z1) => solids.filter(s => s.minY < 0 && s.x >= x0 && s.x <= x1 && s.z >= z0 && s.z <= z1)}},
    lens:{yaw:0,kick() {}},foes:{men,hardy:1,wound:({damage,man}) => (man.hp -= damage) <= 0},player:{struck:d => harmed.push(d)},
    drums:{list:[],step() {},struck:() => null,lose() {},reset() {}},blaze:{boom() {},burn() {},draw() {},clear() {}},hit:(p,dead) => hits.push(dead),say() {}})
  const run = s => { for (let t = 0; t < s; t += 1/60) wrecks.step(1/60) }
  return {wrecks,cars,solids,harmed,hits,run}
}

test('about ten rounds set a car alight, and it goes up a little later', () => {
  const {wrecks,cars,run} = stage()
  let n = 0
  while (wrecks.book.get(cars[2])?.state !== 'fire') { wrecks.struck(new Vector3(0,-18.4,60)); n++; assert.ok(n < 14) }
  assert.ok(n >= 9)
  run(1.8)
  assert.ok(!cars[2].burnt)
  run(1.4)
  assert.ok(cars[2].burnt)
})

test('a blast hurts everyone near, the player too, and the next car catches', () => {
  const near = {on:true,dead:false,hp:100,march:{position:new Vector3(2,-19.2,0)}}, far = {on:true,dead:false,hp:100,march:{position:new Vector3(30,-19.2,0)}}
  const {wrecks,cars,harmed,hits,run} = stage([near,far],new Vector3(4.5,-19.2,0))
  wrecks.hurt(cars[0],CAR)
  run(3.1)
  assert.equal(hits[0],true)
  assert.equal(far.hp,100)
  assert.ok(harmed[0] > 0 && harmed[0] < 95)
  // The next one is badly hurt at the least: a few more rounds do for it.
  const next = wrecks.book.get(cars[1])
  assert.ok(next.state !== 'hit' || next.hp < 60)
  wrecks.hurt(cars[1],60)
  run(3.2)
  assert.ok(cars[1].burnt)
  assert.ok(!cars[2].burnt)
})

test('a shell is towed off, its solid with it, and all is put back at a new start', () => {
  const {wrecks,cars,solids,run} = stage([],new Vector3(0,-19.2,-40))
  wrecks.hurt(cars[0],CAR)
  run(60)
  const gone = cars[0].gone
  wrecks.reset()
  assert.ok(gone)
  assert.ok(!cars[0].gone && !cars[0].burnt && !cars[0].toss)
  assert.equal(solids[0].minY,-19.2)
})

test('the soldier runs faster than he jogs, and no faster than the city can stop', () => {
  assert.equal(PACE.jog,5.2)
  assert.equal(PACE.sprint,9)
})

test('back at the start of a task a wreck is still a wreck, and one that burned has burnt out', () => {
  const {wrecks,cars,harmed,run} = stage()
  wrecks.hurt(cars[2],CAR)
  assert.equal(wrecks.book.get(cars[2]).state,'fire')
  wrecks.reset(true)
  run(6)
  assert.ok(cars[2].burnt && !harmed.length)
  wrecks.reset()
  assert.ok(!cars[2].burnt)
})

test('a trap costs whoever walked into it the same at his own machine, wherever he is by then', () => {
  const told = [], a = stage([],new Vector3(0,-19.2,0)), b = stage([],new Vector3(0,-19.2,3.2))
  a.wrecks.told = o => told.push(o)
  a.wrecks.burst(new Vector3(0,-19,0),.5,3,0,.7,2)
  b.wrecks.hear(told[0],false,3)
  const by = b.harmed.splice(0)[0] ?? 0
  b.wrecks.hear(told[0],false,2)
  assert.ok(Math.abs(b.harmed[0]-a.harmed[0]) < .5,`${b.harmed[0]} for ${a.harmed[0]}`)
  assert.ok(by < a.harmed[0]*.6,'who is only near is hurt by how near he is')
})
