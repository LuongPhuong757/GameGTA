// Few of them at a time (../src/soldier/few.js): the next comes as one falls,
// till as many have come as ever; guards too many hold back; and what gives
// when the machine is short of breath (ease.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createBattle} from '../src/soldier/battle.js'
import {ABOUT,SQUAD,aboutOf,teamOf} from '../src/soldier/growth.js'
import {engaged,perches,reserve,room} from '../src/soldier/few.js'
import {createEase,GONE,LEAST,WATCH,WELL} from '../src/soldier/ease.js'
import {WARN} from '../src/soldier/hunt.js'

// The fight alone, the street all open. Every gate is on another side.
function fight(players = 1, force = {}) {
  const men = [], position = new Vector3(), motor = {position,velocity:new Vector3()}, player = {down:false}, heard = []
  let clock = 0, side = 0, tries = 0
  const ground = {ready:true,step() {},reset() {},open:() => true,height:() => 0,settle:(x,z) => [Math.floor(x),Math.floor(z)]}
  const foes = {men,fewer:0,clear() { men.length = 0 },strayed:() => 0,fits:() => true,
    get hunters() { return men.filter(m => !m.dead && !m.home).length },
    gate(view, hidden) { tries++; assert.ok(hidden,'never in sight'); const a = side; side += .9; return {x:Math.cos(a)*50,z:Math.sin(a)*50,ground} },
    enlist({x,z}, skill, more = {}) { const m = {...more,on:true,dead:false,home:null,born:clock,march:{position:new Vector3(x,0,z)}}; men.push(m); return m },step() {}}
  const list = Array.from({length:players},(_,id) => ({id,me:!id,down:false,away:false,position}))
  const crew = {list,self:{id:0},up:() => list}
  const battle = createBattle({ctx:{camera:{}},motor,lens:{kick() {}},foes,ground,kits:{list:[],add() {},step() {},clear() {}},player,say() {},story:true,crew})
  battle.told = o => { if (o.news) heard.push({...o.news,t:clock}) }
  const run = (s, each = () => {}) => { for (let n = 0; n < s*20; n++) { clock += .05; battle.step(clock,.05,{}); each(clock) } }
  battle.call({waves:1,team:teamOf(players),shooters:3,skill:1,...force})
  return {battle,foes,men,run,heard,up:() => men.filter(m => !m.dead),kill(m) { m.dead = true; m.fell = clock; battle.hit({man:m,part:'body'},true,false) },get clock() { return clock }}
}

test('one table says how many are there at a time, never more than six', () => {
  assert.deepEqual([1,2,3,4,5,6].map(n => aboutOf(n)),[4,5,5,6,6,6])
  assert.ok(ABOUT.every(n => n <= 6))
  assert.deepEqual([aboutOf(1,2),aboutOf(5,1),aboutOf(5,2)],[3,5,4])
})

test('the first of a team are told of; as each falls the next comes by himself, a few seconds later, from another side; all of them come', () => {
  for (const players of [1,2,3,4,5]) {
    const f = fight(players,{waves:2}), all = teamOf(players), few = Math.min(all,aboutOf(players)), NEXT = SQUAD.next[players-1]
    f.run(WARN+10)
    assert.equal(f.up().length,few,players+' players')
    assert.equal(f.battle.left,all)
    f.run(6)
    assert.equal(f.men.length,few,'no one more while all of them stand')
    const told = f.heard.filter(n => n.head === 'Địch sắp tới').length
    assert.equal(told,1)
    let most = 0
    for (let left = all; left; left--) {
      const had = f.men.length
      f.kill(f.up()[0]); most = Math.max(most,f.up().length)
      if (had === all) continue
      f.run(NEXT[0]-.2); assert.equal(f.men.length,had,'not at once')
      f.run(NEXT[1]-NEXT[0]+.8); assert.equal(f.men.length,had+1,'but soon')
      const [a,b] = f.men.slice(-2).map(m => Math.atan2(m.march.position.z,m.march.position.x)), off = Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
      assert.ok(off > .9 || had === few,'from another side')
      assert.ok(f.men.at(-1).fresh > 0,'and the map shows him')
      most = Math.max(most,f.up().length)
    }
    assert.ok(most <= few)
    assert.equal(f.men.length,all)
    f.run(.1)
    assert.equal(f.battle.state,'gap')
    assert.equal(f.heard.filter(n => n.head === 'Địch sắp tới').length,told+1,'the eight seconds are said once a team, the next one\'s while they draw breath')
    f.run(19)
    assert.equal(f.up().length,few,'and the next team the same way')
  }
})

test('with every body in use the next waits for one, and never comes in sight for it', () => {
  const f = fight(2)
  f.run(WARN+10)
  const had = f.men.length
  f.foes.free = () => false
  f.kill(f.up()[0])
  // `gate` above fails the test if it is asked for a place in sight.
  f.run(60)
  assert.equal(f.men.length,had)
  f.foes.free = () => true
  f.run(1)
  assert.ok(had < teamOf(2))
  assert.equal(f.men.length,had+1)
})

test('a captain is among the first, and every kind the list gives comes', () => {
  for (let seed = 1; seed < 40; seed++) {
    const f = fight(2,{roles:['rush','bomber','medic','captain'],seed})
    f.run(WARN+2)
    const first = f.men.slice()
    for (let n = 0; n < 40 && f.battle.left; n++) { if (f.up().length) f.kill(f.up()[0]); f.run(4.5) }
    assert.equal(f.men.length,8)
    if (f.men.some(m => m.role === 'captain')) assert.ok(first.some(m => m.role === 'captain'))
  }
})

test('two who fall at once are both followed; one who gave up on the way comes again', () => {
  const f = fight(2)
  f.run(WARN+2)
  f.kill(f.up()[0]); f.kill(f.up()[0]); f.run(SQUAD.next[1][1]+3)
  assert.equal(f.men.length,7)
  f.up()[0].on = false; f.men.splice(f.men.findIndex(m => !m.on),1)
  f.foes.strayed = () => { f.foes.strayed = () => 0; return 1 }
  f.run(SQUAD.next[1][1]+3)
  assert.equal(f.up().length,5)
  assert.equal(f.battle.left,6)
})

test('while guards have the squad a team holds back for its places, but not for ever', () => {
  const f = fight(1)
  for (let k = 0; k < 4; k++) f.men.push({on:true,dead:false,home:{},calm:false,seen:true,march:{position:new Vector3(9,0,k*5)}})
  f.run(WARN+4)
  assert.equal(f.up().filter(m => !m.home).length,0)
  f.men[0].dead = true
  f.run(5)
  assert.equal(f.up().filter(m => !m.home).length,1)
  const g = fight(1)
  for (let k = 0; k < 4; k++) g.men.push({on:true,dead:false,home:{},calm:false,seen:true,march:{position:new Vector3(9,0,k*5)}})
  g.run(WARN+16)
  assert.ok(g.up().some(m => !m.home),'the fight does not wait for ever')
})

test('who counts, and what is left for a marksman', () => {
  const man = o => ({on:true,dead:false,...o}), foes = {men:[man({}),man({home:{},seen:true}),man({home:{},calm:true}),man({home:{},spare:true}),man({home:{},lost:20}),man({dead:true}),man({high:9,home:{}})]}
  assert.equal(engaged(foes),3)
  assert.equal(room(foes,1),1)
  assert.equal(perches(foes,1),2)
  foes.men.pop()
  assert.equal(room(foes,1),2)
  foes.perched = () => true
  assert.equal(room(foes,1),1,'one place is his')
  assert.equal(perches({men:[]},1),4)
  assert.equal(perches({men:Array.from({length:9},() => man({}))},1),1,'one is always let up')
  foes.fewer = 1
  assert.equal(room(foes,1),0)
})

test('of the guards who know of him the ones too many hold back; who is hit answers, who falls is followed', () => {
  const men = Array.from({length:9},(_,k) => ({name:k,on:true,home:{},calm:false,seen:true,lost:0,flinch:0,away:10+k,sally:0}))
  const at = () => men.filter(m => !m.dead && !m.spare).map(m => m.name)
  reserve(men,5)
  assert.deepEqual(at(),[0,1,2,3,4])
  men[7].away = 5; reserve(men,5)
  assert.deepEqual(at(),[0,1,2,3,4],'they do not change about')
  men[8].flinch = .3; reserve(men,5)
  assert.deepEqual(at(),[0,1,2,3,8])
  // Then the one right before him has it (FACING).
  men[8].flinch = 0; reserve(men,5)
  assert.deepEqual(at(),[0,1,2,3,7])
  men[0].dead = true; reserve(men.filter(m => !m.dead),5)
  assert.deepEqual(at(),[1,2,3,4,7],'14 m is nearer than 18')
  men.push({name:9,on:true,home:null,calm:false,away:40})
  reserve(men.filter(m => !m.dead),5)
  assert.equal(at().length,5)
  assert.ok(at().includes(9),'one sent after him has his place')
})

test('one right before him takes the place of one farther off: nobody looks on', () => {
  const men = Array.from({length:4},(_,k) => ({name:k,on:true,home:{},calm:false,seen:true,lost:0,flinch:0,away:30+k,sally:0}))
  reserve(men,3)
  assert.ok(men[3].spare)
  men[3].away = 8; reserve(men,3)
  assert.deepEqual(men.map(m => !!m.spare),[false,false,true,false])
})

test('short of breath for some seconds: first the far ones, then fewer at a time, two at the most; and all is given back', () => {
  const e = createEase(), run = (s, f) => { for (let t = 0; t < s; t += f) e.frame(f) }
  run(60,1/60)
  assert.deepEqual([e.fewer,e.lean],[0,false])
  e.frame(GONE+1); e.frame(.1); run(WATCH,1/60)
  assert.deepEqual([e.fewer,e.lean],[0,false],'one long frame is nothing')
  run(WATCH*1.8,.035)
  assert.deepEqual([e.fewer,e.lean],[0,true])
  run(WATCH*6,.035)
  assert.deepEqual([e.fewer,e.lean],[LEAST,true])
  run(WELL+WATCH*2,1/60)
  assert.deepEqual([e.fewer,e.lean],[LEAST-1,true])
  run(3*WELL,1/60)
  assert.deepEqual([e.fewer,e.lean],[0,false])
  // A screen that never does more than thirty a second is not short of breath
  // for good: it stays at two fewer, and no less.
  run(200,.034)
  assert.equal(e.fewer,LEAST)
})
