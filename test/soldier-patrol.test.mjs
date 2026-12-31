import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {AVENGE,SEEK,createPatrols} from '../src/soldier/patrol.js'
import {seekers} from '../src/soldier/hunt.js'

function town() {
  const men = [], me = {position:new Vector3(),velocity:new Vector3(),shots:0}, battle = {state:'calm'}
  const foes = {men,hunters:0,gate:() => ({x:60,z:0}),dismiss(m) { m.on = false },
    enlist({x,z}, skill, more) { const m = {name:men.length,on:true,dead:false,yaw:0,march:{position:new Vector3(x,0,z)},...more}; men.push(m); return m }}
  const ground = {ready:true,open:() => true,height:() => 0,settle:(x, z) => [Math.floor(x),Math.floor(z)],route:(a,b,x,z) => [x,z]}
  const crew = {list:[me],up:() => [me],off:(x, z) => Math.hypot(x-me.position.x,z-me.position.z),nearest:() => me}
  const patrols = createPatrols({foes,ground,motor:me,crew,battle,say() {}}), live = () => men.filter(m => m.on && !m.dead)
  const run = (seconds, at, beat) => { for (let t = 0; t < seconds; t += .1) patrols.step(.1,{at},beat,{x:-60,y:0,z:0}) }
  const kill = m => { m.dead = true; m.home.killed(m) }
  return {patrols,live,run,kill,me,foes,battle}
}
const walk = {kind:'go',patrol:1}, stay = {kind:'solve'}
test('a team half shot when he fell is met again, whole, though the story has gone on', () => {
  const {patrols,live,run,kill} = town()
  run(8,1,walk)
  const n = live().length
  assert.ok(n >= 3)
  live().slice(2).forEach(kill)
  live()[0].stung = true
  run(.3,1,walk)
  run(.3,2,stay)
  // The field is cleared before they are asked (battle.reset).
  live().forEach(m => { m.on = false })
  patrols.reset(false,true)
  assert.equal(live().length,0)
  run(8,2,stay)
  assert.equal(live().length,n,'all of them again')
  // Down once more before he has met them: they are still to come.
  patrols.reset(false,true)
  run(8,2,stay)
  assert.equal(live().length,n)
  live().forEach(kill)
  patrols.reset(false,true)
  run(12,2,stay)
  assert.equal(live().length,0,'and once down they stay down')
})
test('the same beat sends its team once, not twice; one never met, or a fresh start, owes nothing', () => {
  const {patrols,live,run} = town()
  run(8,1,walk)
  const n = live().length
  live()[0].stung = true
  run(.3,1,walk)
  patrols.reset(false,true)
  run(20,1,walk)
  assert.equal(live().length,n)
  live()[0].stung = true
  run(.3,1,walk)
  patrols.reset(true,true)
  run(12,2,stay)
  assert.equal(live().length,0)
})

// Those who keep a place: nobody leaves it for one they know nothing of; once
// shot at, half of them come for him, and of the last two both.
test('half of those who keep a place go out after him, and only once they know of him', () => {
  const {patrols,live,run,kill,me} = town(), hold = {kind:'clear',captors:5,place:'mast'}, out = () => live().filter(m => m.out).length
  me.position.set(-20,0,0)
  run(4,1,hold)
  const n = live().length
  assert.ok(n >= 4)
  me.position.set(-10,0,90)
  run(20,1,hold)
  assert.equal(out(),0,'none before that')
  me.position.set(-20,0,0)
  live()[0].stung = true
  run(.3,1,hold)
  assert.equal(out(),n >> 1)
  const first = live().filter(m => m.out)
  run(5,1,hold)
  assert.deepEqual(live().filter(m => m.out),first,'the same ones all the while')
  // One falls out there: of the others another goes only for a whole half.
  kill(first[0])
  run(.3,1,hold)
  assert.equal(out(),n-1 >> 1)
  while (live().length > 2) kill(live()[0])
  run(.3,1,hold)
  assert.equal(out(),2,'the last two both')
  // They look for him longer than a whole team does, but not for ever.
  assert.ok(SEEK < AVENGE)
  run(SEEK+5,1,hold)
  assert.equal(out(),2)
  run(AVENGE,1,hold)
  assert.equal(out(),0)
  assert.ok(live().every(m => m.calm))
})
test('who stands over people they hold never leaves them; the nearest to where he was go first', () => {
  const man = (x, more) => ({march:{position:new Vector3(x,0,0)},...more}), at = {x:0,z:0}
  const all = [man(1,{bound:true}),man(9),man(3),man(6),man(2,{plate:80})], out = men => men.map(m => m.out ? 1 : 0).join('')
  seekers(all,at)
  assert.equal(out(all),'00110')
  const two = [man(1,{bound:true}),man(9)]
  seekers(two,at)
  assert.equal(out(two),'01')
  assert.deepEqual([...seekers([man(1,{within:true}),man(2,{within:true})],at)],[],'nor who keeps to a house')
  // More of them are still on their way: they are no last ones yet.
  const late = [man(1),man(9)]
  seekers(late,at,3)
  assert.equal(late.filter(m => m.out).length,2)
  const few = [man(1),man(9),man(4)]
  seekers(few,at,1)
  assert.equal(few.filter(m => m.out).length,2)
})
// One team at a time; but none looks on while he walks by before its eyes.
test('while others are after him a team holds off from afar, and not when he is right before it', () => {
  for (const [far,mode] of [[14,'chase'],[40,'walk']]) {
    const {patrols,live,run,me,battle} = town()
    run(8,1,walk)
    const m = live()[0], p = m.march.position
    battle.state = 'fight'
    for (const o of live()) Object.assign(o,{seen:true,yaw:0,aware:0})
    me.position.set(p.x,0,p.z-far)
    me.velocity.set(0,0,-4)
    run(6,1,walk)
    assert.equal(patrols.teams[0].mode,mode,far+' m')
  }
})
test('those who come by at the start look to both sides: who stands there is seen, who keeps low is not', () => {
  const by = (glance, stance) => {
    const {patrols,live,run,me} = town(), beat = {kind:'go',size:3,visit:{name:'by',ends:[[0,0]],yaw:0,away:[0,-90],glance,low:.35}}
    me.low = {stance}
    me.position.set(26,0,-90)
    run(1,1,beat)
    assert.equal(live().length,3)
    for (const m of live()) m.seen = true
    // Beside their way, farther to the side than they look straight on.
    me.position.set(26,0,-10)
    run(8,1,beat)
    return patrols.teams[0].mode
  }
  assert.equal(by(.45,0),'chase')
  assert.equal(by(.45,1),'walk')
  assert.equal(by(undefined,0),'walk')
})
