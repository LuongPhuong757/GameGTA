import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {waveOf,drops,createBattle} from '../src/soldier/battle.js'
import {gradeOf,LULL,TEAM} from '../src/soldier/growth.js'
import {strikes} from '../src/soldier/foes.js'
import {WARN,createTraces,side,spies} from '../src/soldier/hunt.js'
import {createGround} from '../src/soldier/ground.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'

test('men come three at a time, never more, and only get better at it', () => {
  for (let n = 1; n < 40; n++) {
    const a = waveOf(n), b = waveOf(n+1)
    assert.equal(a.team,TEAM)
    assert.ok(b.shooters >= a.shooters && b.skill >= a.skill && a.shooters <= TEAM)
  }
})

test('every chapter gives more health, rounds and room than the last', () => {
  assert.equal(gradeOf(1).health,150)
  assert.equal(gradeOf(10).health,300)
  for (let n = 1; n < 10; n++) { const a = gradeOf(n), b = gradeOf(n+1); assert.ok(b.health > a.health && b.rounds > a.rounds && b.grenade >= a.grenade && b.rocket >= a.rocket) }
  assert.deepEqual(gradeOf(13),gradeOf(10))
})

// A fight without a city: men appear when called and fall when hit.
function fight({camps = null, story = true} = {}) {
  const men = [], position = new Vector3()
  const foes = {men,clear() { men.length = 0 },strayed:() => 0,get hunters() { return men.filter(m => !m.dead).length },gate:() => ({x:40,z:0}),
    enlist(at) { const m = {on:true,dead:false,bearing:0,range:10,floor:0,march:{position:new Vector3(at.x,0,at.z)}}; men.push(m); return m },step(t,dt,n) { foes.shooters = n }}
  const ground = {ready:true,reset() {},step() {},settle:(x,z) => [Math.floor(x),Math.floor(z)],open:() => false,height:() => 0}
  const kits = {list:[],add() {},clear() {},step:() => false}
  const battle = createBattle({ctx:{camera:{}},motor:{position},lens:{kick() {}},foes,ground,kits,player:{down:false},say() {},story,camps})
  const run = s => { for (let t = 0; t < s; t += .05) battle.step(t,.05,{x:1}) }
  const slay = () => { for (const m of men.filter(m => !m.dead)) { m.dead = true; battle.hit({part:'body',man:m},true) } }
  return {battle,men,foes,run,slay}
}

test('the next team comes only once the last are all down, eight seconds later', () => {
  const {battle,men,foes,run,slay} = fight()
  battle.call({waves:3,shooters:3,skill:1})
  run(WARN+3)
  assert.equal(men.length,TEAM)
  const first = men.slice(1)
  for (const m of first) m.dead = true
  for (const m of first) battle.hit({part:'body',man:m},true)
  run(60)
  assert.equal(men.length,TEAM)
  battle.health = 20
  slay()
  run(1)
  assert.equal(battle.state,'gap')
  assert.equal(battle.beaten,1)
  run(LULL-1.5)
  assert.equal(men.length,TEAM)
  run(4)
  assert.equal(foes.hunters,TEAM)
  assert.equal(battle.health,20,'nothing heals by itself')
  slay(); run(LULL+3); slay(); run(.1)
  assert.equal(men.length,3*TEAM)
  assert.equal(battle.state,'calm')
  assert.equal(battle.share,1)
  assert.equal(battle.health,20,'nor when it is over')
  // Taken up again at the last of three.
  battle.call({waves:3,shooters:3,skill:1},null,2)
  assert.ok(battle.beaten === 2 && battle.part === 3)
})

test('more health means a round does less', () => {
  const {battle,men,run} = fight()
  battle.call({waves:1,shooters:1,skill:1})
  run(WARN+1)
  battle.tough = 1.5
  battle.struck(30,men[0])
  assert.ok(Math.abs(battle.health-80) < 1e-9)
})

test('what heals is seldom found, and never fails one hurt who has none left', () => {
  assert.equal(drops(100,50,.5),false)
  assert.equal(drops(60,3,.99,0),true)
  assert.equal(drops(60,3,.99,1),false)
  assert.equal(drops(60,2,.99,0),false)
  assert.equal(drops(20,0,.2,2),true)
  assert.equal(drops(90,0,.2),false)
})

test('a round strikes a limb where it first meets it', () => {
  const o = new Vector3(), d = new Vector3(0,0,1), a = new Vector3(0,-1,5), b = new Vector3(0,1,5)
  assert.ok(Math.abs(strikes(o,d,100,a,b,.2)-4.8) < 1e-9)
  assert.equal(strikes(o,d,4,a,b,.2),Infinity)
  assert.equal(strikes(new Vector3(.3,0,0),d,100,a,b,.2),Infinity)
  assert.equal(strikes(new Vector3(0,1.5,0),d,100,a,b,.2),Infinity)
  assert.equal(strikes(o,new Vector3(0,0,-1),100,a,b,.2),Infinity)
})

test('the way on foot goes round a building and keeps out of it', () => {
  const box = {x:0,y:-15,z:10,w:20,h:8.4,d:6,tag:'building'}
  const geo = geometry({shapes:[box]},new Vector3()), ground = createGround(geo,body(geo))
  const at = new Vector3(0,-19.2,0)
  for (let n = 0; n < 400; n++) ground.step(at)
  assert.ok(ground.ready)
  assert.equal(ground.open(0,10),false)
  assert.equal(ground.open(0,0),true)
  assert.equal(ground.straight(.5,.5,.5,20.5),false)
  const way = ground.route(.5,.5,.5,20.5)
  assert.ok(way && way.length >= 4)
  assert.deepEqual(way.slice(-2),[.5,20.5])
  let x = .5, z = .5
  for (let k = 0; k < way.length; k += 2) { assert.ok(ground.straight(x,z,way[k],way[k+1])); x = way[k]; z = way[k+1] }
  assert.equal(ground.route(.5,.5,.5,10.5,200),null)
})

test('a team is told of, with its place, before any of it is there', () => {
  const {battle,men,run,slay} = fight()
  battle.call({waves:2,shooters:3,skill:1})
  run(1)
  assert.equal(men.length,0)
  const [m] = battle.marks()
  assert.deepEqual([m.kind,m.x,m.z,m.n],['raid',40,0,TEAM])
  assert.ok(m.left > WARN-2 && m.left <= WARN)
  run(WARN-2)
  assert.equal(men.length,0)
  run(3)
  assert.equal(men.length,TEAM)
  assert.ok(men.every(m => Math.hypot(m.march.position.x-40,m.march.position.z) < 8.5))
  // Not one on the heels of the other: a grenade is not to have them all.
  assert.ok(men.every(m => men.every(o => o === m || Math.hypot(m.march.position.x-o.march.position.x,m.march.position.z-o.march.position.z) > 3.4)))
  assert.deepEqual(battle.marks(),[])
  // The next one's side is known while they are still on their way.
  slay(); run(1)
  assert.equal(battle.state,'gap')
  assert.equal(battle.marks().length,1)
  battle.reset({fell:true})
  assert.deepEqual(battle.marks(),[])
})

test('they come another way once the player can see the place', () => {
  const {battle,men,foes,run} = fight()
  let looks = 0
  foes.fits = () => ++looks > 2
  battle.call({waves:1,shooters:3,skill:1})
  foes.gate = () => ({x:40,z:0,ground:{settle:(x,z) => [Math.floor(x),Math.floor(z)]}})
  run(WARN+1)
  assert.equal(men.length,0)
  run(WARN*2)
  assert.equal(men.length,TEAM)
})

test('one sent after him sees ahead, not behind, and less of who lies low', () => {
  const man = {x:0,z:0,yaw:0}
  assert.ok(spies(man,{x:0,z:-60,speed:5}))
  assert.ok(!spies(man,{x:0,z:-60,speed:0}))
  assert.ok(spies(man,{x:0,z:-40,speed:0}))
  assert.ok(!spies(man,{x:0,z:20}))
  assert.ok(spies(man,{x:0,z:3}))
  assert.ok(spies(man,{x:0,z:20},true))
  assert.ok(!spies(man,{x:0,z:-50,stance:2}))
  assert.ok(!spies(man,{x:0,z:-90}) && spies(man,{x:0,z:-90},true))
  assert.ok(!spies(man,{x:0,z:-150},true) && !spies(man,{x:0,z:-90,dark:1},true))
})

test('they know where he was, not where he is', () => {
  const c = {position:new Vector3(10,0,0),velocity:new Vector3(),shots:0}, traces = createTraces(() => .5), men = [{x:50,z:0}]
  traces.mark(c)
  const n = traces.of(c).n
  c.position.x = 30
  for (let k = 0; k < 100; k++) traces.step(.1,[c],men)
  assert.equal(traces.of(c).x,10)
  assert.equal(traces.of(c).n,n)
  // A shot gives him away, but not to the metre.
  c.shots = 1
  traces.step(.1,[c],men)
  assert.ok(Math.abs(traces.of(c).x-30) < 6 && traces.of(c).n > n)
  // And in the end they are told about where he is.
  c.position.x = 45
  for (let k = 0; k < 420; k++) traces.step(.1,[c],men)
  assert.ok(Math.hypot(traces.of(c).x-45,traces.of(c).z) <= 12.01)
})

test('which side men come from is told as the player looks', () => {
  const p = {x:0,z:0}
  assert.equal(side(p,{x:0,z:-9},0),'phía trước')
  assert.equal(side(p,{x:9,z:0},0),'bên phải')
  assert.equal(side(p,{x:-9,z:0},0),'bên trái')
  assert.equal(side(p,{x:0,z:9},0),'sau lưng')
  assert.equal(side(p,{x:-9,z:0},Math.PI/2),'phía trước')
})
