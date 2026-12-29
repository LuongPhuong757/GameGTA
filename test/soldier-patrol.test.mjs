import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createPatrols} from '../src/soldier/patrol.js'

function town() {
  const men = [], me = {position:new Vector3(),velocity:new Vector3(),shots:0}, battle = {state:'calm'}
  const foes = {men,hunters:0,gate:() => ({x:60,z:0}),dismiss(m) { m.on = false },
    enlist({x,z}, skill, more) { const m = {name:men.length,on:true,dead:false,yaw:0,march:{position:new Vector3(x,0,z)},...more}; men.push(m); return m }}
  const ground = {ready:true,open:() => true,height:() => 0,settle:(x, z) => [Math.floor(x),Math.floor(z)],route:(a,b,x,z) => [x,z]}
  const crew = {list:[me],up:() => [me],off:(x, z) => Math.hypot(x-me.position.x,z-me.position.z),nearest:() => me}
  const patrols = createPatrols({foes,ground,motor:me,crew,battle,say() {}}), live = () => men.filter(m => m.on && !m.dead)
  const run = (seconds, at, beat) => { for (let t = 0; t < seconds; t += .1) patrols.step(.1,{at},beat,{x:-60,y:0,z:0}) }
  const kill = m => { m.dead = true; m.home.killed(m) }
  return {patrols,live,run,kill}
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
