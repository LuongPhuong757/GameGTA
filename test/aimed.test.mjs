// The aimed swing (motor.js, `easy`): the grip is shown before it is cast,
// lies where the view asks, and a held button goes from line to line.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMotor} from '../src/game/motor.js'

const beat = 1/60
const block = (x,z,w,d,h) => ({tag:'building',grip:true,x,y:h/2,z,w,h,d})
const avenue = [{tag:'building',x:0,y:-1,z:-200,w:600,h:2,d:1200},block(0,300,16,16,40)]
for (let i = 0; i < 24; i++) for (const side of [-1,1]) avenue.push(block(side*26,250-i*40,24,30,120+(i*7%3)*20))

function fly({start=[0,60,220],velocity=[0,0,-25],seconds,input=()=>({y:1,grip:true}),yaw=()=>0,easy=true,shapes=avenue,each}) {
  const motor = createMotor({shapes})
  motor.easy = easy
  motor.reset(start,Math.PI,0)
  motor.velocity.set(...velocity)
  const a = motor.action
  let lines = 0, had = false, shown = null
  for (let i = 0; i < seconds*60; i++) {
    const t = (i+1)*beat
    shown = a.mark?.clone() ?? shown
    motor.step(t,beat,input(t),yaw(t),.25)
    if (a.anchor && !had) { lines++; each?.catch?.(a.anchor,shown) }
    had = !!a.anchor
    each?.tick?.(motor,t)
  }
  return {motor,lines}
}

test('the line takes the very grip that was shown',()=>{
  let caught = 0
  fly({seconds:2,input:t=>({y:1,grip:t > .5}),each:{catch(anchor,shown){
    caught++
    if (caught === 1) assert.ok(shown && anchor.distanceTo(shown) < .01)
  }}})
  assert.ok(caught)
})

test('held down, one swing leads to the next, down the street',()=>{
  // The city ends at z = -134.
  const {motor,lines} = fly({seconds:9})
  assert.ok(lines >= 3,lines+' lines')
  assert.ok(motor.position.z < 0,'z '+motor.position.z)
  // Without it, one press is one line, as ever.
  assert.equal(fly({seconds:9,easy:false}).lines,1)
})

test('let go, the line lets go, and none is cast',()=>{
  let after = 0
  fly({seconds:5,input:t=>({y:1,grip:t < 1.5}),each:{tick(m,t){ if (t > 1.6 && m.action.anchor) after++ }}})
  assert.equal(after,0)
})

test('looking round to a side brings the grip to that side',()=>{
  for (const side of [-1,1]) {
    const {motor} = fly({seconds:.4,input:()=>({}),yaw:()=>-side*.6})
    assert.ok(motor.action.mark,'a grip')
    assert.equal(Math.sign(motor.action.mark.x),side)
  }
})

test('with nothing to hold, nothing is shown and nothing is cast',()=>{
  const {motor,lines} = fly({seconds:1,start:[0,900,0]})
  assert.equal(motor.action.mark,null)
  assert.equal(lines,0)
})
