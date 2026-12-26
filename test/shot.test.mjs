// The free cursor: a click shoots a line at the very point under it. High up
// it is swung from, level or lower it is tugged toward, and the sky is nothing.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { createMotor } from '../src/game/motor.js'
import { aimer, NEAR, REACH } from '../src/game/input/aim.js'
import { pointers, CROSS } from '../src/game/input/pointers.js'

const beat = 1/60, W = 1280, H = 720
const block = (x,z,w,d,h) => ({tag:'building',grip:true,camera:true,player:true,roof:true,x,y:h/2,z,w,h,d})
// A wide roof at 0, a tower ahead to the right and a lower block to the left.
const city = [{tag:'building',camera:true,player:true,roof:true,x:0,y:-1,z:0,w:600,h:2,d:600},block(30,-60,30,30,120),block(-45,-60,30,30,20)]

function stage({start=[0,40,0],velocity=[0,0,0],shapes=city}={}) {
  const motor = createMotor({shapes})
  motor.easy = true
  motor.reset(start,Math.PI,0)
  motor.velocity.set(...velocity)
  const camera = new PerspectiveCamera(60,W/H,.1,2000)
  camera.position.set(start[0],start[1]+2.5,start[2]+6)
  camera.lookAt(start[0],start[1]+2.5,-100)
  const aim = aimer(camera,motor,()=>[W,H])
  const at = (x,y,z) => { camera.updateMatrixWorld(); const p = new Vector3(x,y,z).project(camera); return [(p.x+1)/2*W,(1-p.y)/2*H] }
  let n = 0
  const run = (seconds,input={},each) => { for (let i = 0; i < seconds*60; i++) { motor.step(++n*beat,beat,typeof input === 'function' ? input(i) : {...input},0,.1); each?.(motor,i) } }
  return {motor,camera,aim,at,run,a:motor.action}
}

test('a click on a wall above is a swing from that very point',()=>{
  const s = stage(), want = new Vector3(20,75,-45), hit = s.aim.target(...s.at(...want))
  assert.equal(hit.kind,'swing')
  assert(hit.point.distanceTo(want) < .5,hit.point.toArray().join())
  s.motor.shoot(hit)
  let on = 0, moved = 0
  s.run(1.2,{},m=>{ if (m.action.anchor) { on++; moved = Math.max(moved,m.action.anchor.distanceTo(hit.point)) } })
  assert(on > 55,'held '+on)
  assert(moved < 1e-6,'the line moved')
  // It goes the way that was clicked, though the view looks straight ahead.
  assert(s.motor.velocity.x > 3,'x '+s.motor.velocity.x)
  s.motor.loose()
  s.run(.1)
  assert.equal(s.a.anchor,null)
})

test('held, one press is one line, however long',()=>{
  const s = stage({velocity:[0,0,-20]}), hit = s.aim.target(...s.at(20,75,-45))
  s.motor.shoot(hit)
  const seen = new Set()
  s.run(9,{y:1},m=>{ if (m.action.anchor) seen.add(m.action.anchor.toArray().map(Math.round).join()) })
  assert.equal(seen.size,1,[...seen].join(' | '))
})

test('a quick click swings and lets go by itself, on the way up',()=>{
  const s = stage({velocity:[0,0,-15],start:[0,60,30]}), hit = s.aim.target(...s.at(16,110,-45))
  assert.equal(hit.kind,'swing')
  s.motor.shoot(hit)
  s.motor.loose()
  let off = null, on = 0
  s.run(7,{},(m,i)=>{ if (m.action.anchor) on = i; else if (on && off === null) off = {i,vy:m.velocity.y} })
  assert(on > 40,'on for '+on)
  assert(off && off.vy > 0,JSON.stringify(off))
})

test('clicked from the ground, it jumps and takes hold',()=>{
  const s = stage({start:[0,0,0]})
  s.run(.3)
  assert.equal(s.a.mode,'ground')
  const hit = s.aim.target(...s.at(20,60,-45))
  s.motor.shoot(hit)
  s.run(.5)
  assert(s.a.anchor?.distanceTo(hit.point) < 1e-6)
})

test('a second click trades the line for the new point',()=>{
  const s = stage({velocity:[0,0,-10]}), one = s.aim.target(...s.at(20,75,-45)), two = s.aim.target(...s.at(24,90,-45))
  s.motor.shoot(one)
  s.run(.5)
  s.motor.shoot(two)
  s.run(.2)
  assert(s.a.anchor?.distanceTo(two.point) < 1e-6)
})

test('a click on a lower roof is one short tug, and then a fall',()=>{
  const s = stage({start:[0,50,10]}), hit = s.aim.target(...s.at(-45,20,-55))
  assert.equal(hit.kind,'pull')
  assert(hit.floor)
  s.motor.shoot(hit)
  s.motor.loose()
  s.run(.5)
  assert.equal(s.a.anchor,null,'the line is let go')
  const {x,y,z} = s.motor.velocity
  assert(x < -10 && z < -10,'tugged that way '+[x,y,z])
  // From there on only its weight: a steady fall, no push on.
  s.run(.3)
  assert(Math.abs(s.motor.velocity.y-(y-23.5*.3)) < 1,`${y} to ${s.motor.velocity.y}`)
  assert(Math.hypot(s.motor.velocity.x,s.motor.velocity.z) <= Math.hypot(x,z)+.01)
  s.run(4)
  assert(['ground','land'].includes(s.a.mode))
})

test('tugged again and again it neither climbs nor outruns the line',()=>{
  const s = stage({start:[0,60,200],velocity:[0,0,-20]})
  let fast = 0
  for (let i = 0; i < 6; i++) {
    const {x,y,z} = s.motor.position
    if (y < 8) break
    s.motor.shoot({point:new Vector3(x,Math.max(0,y-15),z-55),id:-1,pull:true,floor:true})
    s.run(.35,{},m=>{ fast = Math.max(fast,Math.hypot(m.velocity.x,m.velocity.z)) })
    assert(s.motor.position.y < y)
  }
  assert(fast < 35,'at '+fast)
})

test('hauled past the edge of a wall, it is let go there and gains nothing by it',()=>{
  const s = stage({start:[0,80,40],velocity:[0,0,-30],shapes:[city[0]]})
  s.motor.shoot({point:new Vector3(6,81,-20),id:-1,pull:true,floor:false})
  let over = -99, last = 0
  // Its own pace, and what the fall has given, and no more.
  s.run(4,{},m=>{ if (m.action.anchor) { over = Math.max(over,m.velocity.length()-Math.sqrt(38**2+2*23.5*Math.max(0,80-m.position.y))); last = m.position.z } })
  assert(over < 1,'faster by '+over)
  assert(last > -24,'held on to '+last)
})

test('from standing it hops and is tugged off, a short way',()=>{
  const s = stage({start:[0,0,40]})
  s.run(.3)
  s.motor.shoot({point:new Vector3(0,.05,-60),id:-1,pull:true,floor:true})
  s.run(3)
  const went = 40-s.motor.position.z
  assert(went > 8 && went < 50,'went '+went)
})

test('hauled to a wall about level, it sags on the way and holds on lower down',()=>{
  const s = stage({start:[25,80,20]}), hit = s.aim.target(...s.at(28,80,-45))
  assert.equal(hit.kind,'pull')
  assert(!hit.floor)
  s.motor.shoot(hit)
  s.run(4)
  assert.equal(s.a.mode,'wall')
  const low = 80-s.motor.position.y
  assert(low > 3 && low < 30,'lower by '+low)
})

test('a dive or a jump lets go of either',()=>{
  for (const input of [{dive:true},{jump:true,jumpDown:true}]) for (const place of [[20,75,-45],[-45,20,-55]]) {
    const s = stage({start:[0,50,10]})
    s.motor.shoot(s.aim.target(...s.at(...place)))
    s.run(.2)
    assert(s.a.anchor)
    s.run(.05,i=>i ? {dive:input.dive,jump:input.jump} : {...input})
    assert.equal(s.a.anchor,null,JSON.stringify([input,place]))
  }
})

test('the sky is nothing, and an edge within a few pixels is taken',()=>{
  const s = stage(), [x,y] = s.at(15,119.9,-45)
  assert.equal(s.aim.target(W/2,20).kind,'none')
  assert.equal(s.aim.target(x-NEAR+5,y+30).kind,'swing')
  assert.equal(s.aim.target(x-NEAR-12,y+30).kind,'none')
})

test('too far off, high or low, is nothing: the line does not reach',()=>{
  const near = stage({shapes:[city[0],block(0,-REACH-5,60,30,200)]}), far = stage({shapes:[city[0],block(0,-REACH-25,60,30,200)]})
  assert.equal(near.aim.target(...near.at(0,60,-REACH+10)).kind,'swing')
  assert.equal(far.aim.target(...far.at(0,60,-REACH-10)).kind,'none')
  const high = stage({start:[0,480,0]})
  high.camera.lookAt(0,0,-200)
  assert.equal(high.aim.target(...high.at(-45,20,-60)).kind,'none')
})

test('what the hand cannot see is held where the line meets something first',()=>{
  const s = stage({shapes:[...city,block(4,-12,2,2,60)],start:[4,40,0]})
  s.camera.position.set(12,46,10)
  s.camera.lookAt(6,60,-45)
  const hit = s.aim.target(...s.at(16,58,-45))
  assert(hit.point && hit.point.z > -45.2)
})

test('a click takes the mouse; then it turns the view and shoots at the crosshair, and an edge turns nothing',async()=>{
  const listeners = [], asked = []
  const canvas = {dataset:{},closest:()=>null,setPointerCapture(){},hasPointerCapture:()=>false,
    requestPointerLock(){asked.push(1);return refuse ? Promise.reject(new Error('no')) : Promise.resolve()},
    classList:{add(){},remove(){},toggle(){}}}
  let refuse = false
  const view = {}, page = {querySelector:()=>null,pointerLockElement:null,exitPointerLock(){page.pointerLockElement=null}}
  const saved = {document:globalThis.document,window:globalThis.window,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight}
  Object.assign(globalThis,{document:page,window:view,innerWidth:1000,innerHeight:600})
  try {
    const set = () => ({set(){}}), invoked = [], state = {paused:false}
    const pointer = pointers((target,type,fn)=>listeners.push({target,type,fn}),canvas,state,{grip:set(),jump:set(),dive:set()},
      {pad:{querySelectorAll:()=>[]},activity(){},stick(){},press(){},aim(){}},a=>invoked.push(a))
    const fire = (target,type,e) => { for (const l of listeners) if (l.target === target && l.type === type) l.fn({type,target:canvas,buttons:0,movementX:0,movementY:0,preventDefault(){},...e}) }
    // No place of the free cursor turns the view.
    for (const [x,y] of [[500,300],[999,300],[1,300],[500,1],[500,599]]) {
      fire(view,'mousemove',{clientX:x,clientY:y})
      const {dx,dy} = pointer.look(beat)
      assert.deepEqual([dx,dy],[0,0])
    }
    // The first click takes the mouse, and shoots nothing.
    fire(canvas,'mousedown',{button:0,clientX:900,clientY:500})
    page.pointerLockElement = canvas
    fire(page,'pointerlockchange',{})
    await null
    assert.equal(asked.length,1)
    assert(pointer.cursor.locked && !pointer.cursor.pressed && !pointer.cursor.down)
    assert.deepEqual([pointer.cursor.x,pointer.cursor.y],[500,600*CROSS])
    fire(view,'mousemove',{clientX:900,clientY:500,movementX:3,movementY:0,timeStamp:100})
    const turned = pointer.look(beat)
    assert(turned.dx < 0 && turned.locked)
    assert.deepEqual([pointer.cursor.x,pointer.cursor.y],[500,600*CROSS],'The crosshair moved')
    fire(canvas,'mousedown',{button:0,clientX:900,clientY:500})
    assert(pointer.cursor.down && pointer.cursor.pressed)
    fire(view,'mouseup',{button:0})
    assert(!pointer.cursor.down && pointer.cursor.pressed)
    // Escape lets the mouse go and pauses.
    page.pointerLockElement = null
    fire(page,'pointerlockchange',{})
    assert.deepEqual(invoked,['togglePause'])
    // Refused the mouse, a click shoots where the cursor is.
    refuse = true
    pointer.reset()
    pointer.cursor.pressed = false
    fire(canvas,'mousedown',{button:0,clientX:320,clientY:210})
    await new Promise(r=>setTimeout(r))
    assert(pointer.cursor.pressed)
    assert.deepEqual([pointer.cursor.x,pointer.cursor.y],[320,210])
  } finally { Object.assign(globalThis,saved) }
})

test('no way to be pushed along with no line: in the air only a perch answers a jump',()=>{
  for (const easy of [true,false]) {
    const s = stage({start:[0,300,0],velocity:[0,0,-10]})
    s.motor.easy = easy
    s.run(.5)
    const before = s.motor.velocity.length()
    s.run(.1,i=>i ? {jump:true} : {jump:true,jumpDown:true})
    assert.equal(s.motor.velocity.length() > before+8,!easy)
  }
})

test('slowed, a swing keeps to its pace, whatever the fall before it',()=>{
  let fast = 0
  const s = stage({start:[0,110,60],velocity:[0,-30,-20],shapes:[city[0],block(30,-60,30,30,190)]})
  s.motor.brisk = .7
  const hit = s.aim.target(...s.at(16,140,-45))
  assert.equal(hit.kind,'swing')
  s.motor.shoot(hit)
  s.run(4,{},m=>{ if (m.action.anchor) fast = Math.max(fast,Math.hypot(m.velocity.x,m.velocity.z)) })
  assert(fast > 18 && fast < 42,'at '+fast)
})
