// Crouched, lying down and leaning out (src/soldier/stance.js): what the keys
// do, how low it leaves him, and that a low wall then hides him.
import assert from 'node:assert/strict'
import test from 'node:test'
import {Vector3} from 'three'
import {AFT,FORE,OUT,chestAt,createStance,feetAt,headAt,headOf,newLow,next} from '../src/soldier/stance.js'
import {createMarch,PACE} from '../src/soldier/march.js'
import {newArms} from '../src/soldier/rifle.js'
import {strikes} from '../src/soldier/foes.js'
import {notice} from '../src/soldier/story/stealth.js'

const DT = 1/60
const box = (x,z,w,d,y1,h) => ({x,y:y1-h/2,z,w,h,d,yaw:0,tag:'building'})
// A floor with its top at 0, and what is asked for on it.
function yard(...more) {
  const arms = newArms(), motor = createMarch({shapes:[box(0,0,80,80,0,1),...more],edges:[]},arms), stance = createStance({low:arms.low,motor,arms})
  motor.reset(new Vector3(0,.02,0),Math.PI)
  let t = 0
  const run = (s, input = {}, yaw = 0) => { for (let k = 0; k < s*60; k++) { const asked = {...input}; stance.step(DT,asked,yaw); motor.step(t += DT,DT,asked,yaw) } }
  run(.5)
  return {arms,low:arms.low,motor,stance,run}
}

test('each key gets him down and up again, and one leads to the other', () => {
  assert.equal(next(0,'crouch'),1)
  assert.equal(next(1,'crouch'),0)
  assert.equal(next(1,'prone'),2)
  assert.equal(next(2,'prone'),0)
  assert.equal(next(2,'crouch'),1)
})

test('low he is slower, and the jump only gets him up', () => {
  const {low,motor,stance,run} = yard(), pace = (input) => { run(1,input); return motor.runSpeed }
  assert.ok(Math.abs(pace({y:1})-PACE.jog) < .1)
  stance.ask('crouch')
  const crouched = pace({y:-1}), hurried = pace({y:1,run:1})
  assert.equal(motor.action.mode,'ground')
  assert.ok(crouched < 2.6 && hurried > crouched && hurried < PACE.jog)
  assert.ok(stance.ask('prone'))
  assert.ok(pace({y:-1}) < 1 && headOf(low) < .45)
  run(DT,{jump:1,jumpDown:1})
  const y = motor.position.y
  run(.5,{jump:1})
  assert.equal(low.stance,0)
  assert.ok(Math.abs(motor.position.y-y) < .02,'he did not leave the ground')
  run(.1); run(.1,{jump:1,jumpDown:1})
  assert.ok(motor.position.y > .2,'the next one does')
})

test('he lies down only where there is room, and slides off a wall he turns to', () => {
  // A cupboard of a place, a metre and a half across either way.
  const wall = (x,z,w,d) => box(x,z,w,d,3,3)
  const cell = yard(wall(0,1,3,.4),wall(0,-1,3,.4),wall(1,0,.4,3),wall(-1,0,.4,3))
  assert.equal(cell.stance.ask('prone',0),false)
  assert.equal(cell.low.stance,0)
  assert.ok(cell.stance.ask('crouch'))
  const {motor,stance,run} = yard(wall(0,-1.6,8,.4))
  assert.ok(stance.ask('prone',0))
  run(3,{y:1})
  assert.ok(motor.position.z > -1.4+FORE-.12,'his head is in the wall: '+motor.position.z)
  run(3,{y:-1})
  run(2,{y:1},Math.PI)
  assert.ok(motor.position.z < 40)
})

test('leaning out puts the head to the side, and not into a wall', () => {
  const {low,run,motor} = yard(box(-.75,0,.3,6,3,3)), head = new Vector3()
  run(.8,{lean:1})
  assert.ok(low.lean > .97)
  headAt(head,motor.position,low)
  assert.ok(Math.abs(head.x-motor.position.x-OUT) < .02,'to the right, looking along -Z')
  run(.8,{lean:-1})
  assert.ok(low.lean < 0 && low.lean > -.8,'only as far as there is room: '+low.lean)
  run(.8)
  assert.equal(low.lean,0)
})

test('behind a wall a metre high one who is crouched cannot be hit, one who stands can', () => {
  const p = new Vector3(0,0,0), from = new Vector3(0,1.42,-30), a = new Vector3(), b = new Vector3(), aim = new Vector3()
  // Where a round at height y over his place has passed the wall, 0.8 m before him.
  const met = low => {
    let hits = 0
    for (let y = 0; y < 2; y += .02) {
      const d = aim.set(0,y,0).sub(from).normalize().clone(), k = (-.8-from.z)/d.z
      if (from.y+d.y*k > 1.25 && strikes(from,d,60,feetAt(a,p,low),headAt(b,p,low),.27) !== Infinity) hits++
    }
    return hits
  }
  const down = {...newLow(),stance:1,crouch:1}
  assert.ok(met(null) > 20 && met(down) < met(null)/2.5)
  const flat = {...newLow(),stance:2,crouch:1,prone:1}
  assert.equal(met(flat),0)
  assert.ok(chestAt(a,p,flat).y < .3 && Math.abs(headAt(a,p,flat).z+FORE) < 1e-9 && Math.abs(feetAt(a,p,flat).z-AFT) < 1e-9)
})

test('a guard makes out one who is low less easily, and does not hear him', () => {
  const g = {x:0,z:0,yaw:0}, at = (stance, speed) => ({x:0,z:-18,speed,stance})
  assert.ok(notice(g,at(0,2.4),true) > notice(g,at(1,2.4),true) && notice(g,at(1,.3),true) > notice(g,at(2,.3),true))
  assert.equal(notice(g,{x:0,z:5,speed:2.4,stance:1},false),0)
})
