// The rules of the action modes (src/action/fight.js), in an open sky and
// against one wall.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createFight, wave, stage, HEALTH, CHASE_TIME, STAGE_TIME } from '../src/action/fight.js'

const dt = 1/60
const seeded = (s = 7) => () => (s = s*16807%2147483647)/2147483647
const free = (a,b) => a.distanceTo(b)
// A wall across the city at z = 20, thick as they come.
const wall = (a,b,r = 0) => {
  const d = a.distanceTo(b)
  if (a.z+r > 20) return 0
  return b.z+r <= 20 ? d : d*(20-r-a.z)/(b.z-a.z)
}
function scene(kind, {cast = free, level = 1, within} = {}) {
  const fight = createFight({cast,within,rand:seeded()})
  const player = {position:new Vector3(0,40,0),velocity:new Vector3(),aloft:true}
  const view = {eye:new Vector3(0,42,-6),dir:new Vector3(0,0,1)}
  const heard = []
  const run = (seconds, each) => {
    for (let i = 0; i < seconds*60; i++) {
      each?.()
      fight.step(dt,player,view)
      for (let n; (n = fight.poll());) heard.push(n)
    }
  }
  const face = foe => { view.eye.copy(player.position); view.dir.copy(foe.p).sub(view.eye).normalize() }
  fight.start(kind,level)
  return {fight,player,view,heard,run,face,types:() => heard.map(n => n.type)}
}
// Follows fight.pull as the motor would, with no gravity.
const fly = s => {
  if (s.fight.pull) s.player.velocity.copy(s.fight.pull)
  s.player.position.addScaledVector(s.player.velocity,dt)
}

test('waves grow, and a heavy drone comes from the third',()=>{
  assert.deepEqual(wave(1),{scout:3,heavy:0})
  assert.equal(wave(2).heavy,0)
  assert.equal(wave(3).heavy,1)
  for (let n = 1; n < 40; n++) {
    const {scout,heavy} = wave(n)
    assert.ok(scout > 0 && scout+heavy <= 9 && heavy <= 3)
    if (n > 1) assert.ok(scout+heavy >= wave(n-1).scout+wave(n-1).heavy)
  }
})

test('a hunt begins with a wave that closes in, takes aim, and can kill',()=>{
  const s = scene('hunt')
  s.run(3)
  assert.equal(s.fight.state,'play')
  assert.equal(s.fight.foes.length,3)
  s.run(5)
  for (const foe of s.fight.foes) assert.ok(foe.p.distanceTo(s.player.position) < 60)
  s.run(400)
  const at = type => s.types().indexOf(type)
  assert.ok(at('aim') >= 0 && at('aim') < at('shot') && at('shot') < at('hurt'))
  assert.equal(s.fight.state,'lost')
  assert.equal(s.fight.reason,'health')
  assert.equal(s.fight.health,0)
})

test('a zip pulls the player in, breaks the drone and throws the player up',()=>{
  const s = scene('hunt')
  s.run(4)
  const foe = s.fight.foes[0]
  s.run(.2,() => s.face(foe))
  assert.equal(s.fight.lock,foe)
  assert.ok(s.fight.strike())
  s.run(1.7,() => fly(s))
  assert.ok(s.types().includes('smash'))
  assert.equal(s.fight.kills,1)
  assert.ok(!s.fight.foes.includes(foe))
  assert.ok(s.player.velocity.y > 10)
  assert.equal(s.fight.score,100)
})

test('a zip on foot that never leaves the ground lets go again',()=>{
  const s = scene('hunt')
  s.run(4)
  const foe = s.fight.foes[0]
  s.run(.2,() => s.face(foe))
  s.player.aloft = false
  assert.ok(s.fight.strike())
  s.run(.5)
  assert.equal(s.fight.zip,null)
  assert.ok(s.types().includes('snap'))
  assert.equal(foe.state,'fly')
})

test('nothing in view: a strike misses, and does nothing',()=>{
  const s = scene('hunt')
  s.run(3)
  s.fight.lock = null
  assert.equal(s.fight.strike(),false)
  assert.equal(s.fight.yank(s.view),false)
  s.run(dt)
  assert.ok(s.types().includes('miss'))
})

test('a drone slung at another breaks both, and at a wall, itself',()=>{
  const s = scene('hunt')
  s.run(4)
  const [one,two] = s.fight.foes
  s.run(.2,() => s.face(one))
  assert.equal(s.fight.lock,one)
  // The other one is held where the throw goes.
  two.p.copy(s.player.position).add(new Vector3(0,1,30))
  two.stun = 9
  two.v.set(0,0,0)
  s.view.dir.set(0,0,1)
  assert.ok(s.fight.yank(s.view))
  s.run(2)
  assert.ok(!s.fight.foes.includes(one) && !s.fight.foes.includes(two))
  const alone = scene('hunt',{cast:wall})
  alone.run(4)
  const foe = alone.fight.foes[0]
  alone.fight.foes = [foe]
  foe.p.set(8,41,5)
  foe.v.set(0,0,0)
  foe.stun = 9
  alone.run(.2,() => alone.face(foe))
  assert.equal(alone.fight.lock,foe)
  alone.view.dir.set(0,0,1)
  alone.fight.yank(alone.view)
  alone.run(1)
  assert.equal(alone.fight.kills,1)
  assert.ok(alone.heard.find(n => n.type === 'smash').at.z < 20.1)
})

test('flown through at speed a drone breaks; a slow brush leaves it whole',()=>{
  for (const [pace,kills] of [[45,1],[3,0]]) {
    const s = scene('hunt')
    s.run(3)
    const foe = s.fight.foes[0]
    s.fight.foes = [foe]
    foe.stun = 0
    foe.v.set(0,0,0)
    foe.p.copy(s.player.position).add(new Vector3(0,1,1))
    s.player.velocity.set(0,0,pace)
    s.fight.step(dt,s.player,s.view)
    assert.equal(s.fight.kills,kills)
  }
})

test('drones never enter a wall, and cannot see or lock through it',()=>{
  const s = scene('hunt',{cast:wall})
  s.run(3)
  s.player.position.z = 10
  s.run(20,() => { for (const foe of s.fight.foes) assert.ok(foe.p.z < 20.01,'in the wall') })
  const foe = s.fight.foes[0] ?? assert.fail('no drones')
  foe.p.set(0,41,60)
  s.face(foe)
  s.fight.foes = [foe]
  s.fight.lock = null
  s.fight.step(.1,s.player,s.view)
  assert.equal(s.fight.lock,null)
})

test('a wave cleared brings health and the next one',()=>{
  const s = scene('hunt')
  s.run(3)
  s.fight.health = 40
  s.fight.foes = []
  s.run(3.2)
  assert.ok(s.types().includes('clear'))
  assert.equal(s.fight.wave,2)
  assert.ok(s.fight.health >= 70)
  assert.equal(s.fight.foes.length,wave(2).scout)
})

test('the craft waits, runs when approached, and gets away if left',()=>{
  const s = scene('chase')
  s.player.position.set(0,460,0)
  s.run(4)
  assert.equal(s.fight.engaged,false)
  assert.equal(s.fight.left,CHASE_TIME)
  s.player.position.copy(s.fight.craft.p).add(new Vector3(0,0,-60))
  // Kept alive, so that only its flight can end this.
  s.run(60,() => { s.fight.health = HEALTH })
  assert.ok(s.fight.engaged)
  assert.ok(s.fight.gap > 200,'it runs')
  assert.equal(s.fight.state,'lost')
  assert.equal(s.fight.reason,'away')
})

test('the craft stays inside the city',()=>{
  const within = (x,z,inset = 0) => Math.abs(x) < 300-inset && Math.abs(z) < 300-inset
  const s = scene('chase',{within})
  s.run(60,() => {
    const craft = s.fight.craft
    if (!craft) return
    // Right behind it all the way.
    s.fight.health = HEALTH
    s.player.position.lerp(craft.p,.01)
    assert.ok(within(craft.p.x,craft.p.z),'over the edge')
  })
  assert.ok(s.fight.engaged)
})

test('enough hits bring the craft down, and it calls for help half way',()=>{
  const s = scene('chase')
  s.run(3)
  const {craft} = s.fight
  assert.equal(craft.hp,4)
  for (let i = 0; i < 4; i++) {
    s.fight.health = HEALTH
    s.player.position.copy(craft.p).add(new Vector3(0,-1,-20))
    s.player.velocity.set(0,0,0)
    s.fight.lock = craft
    assert.ok(s.fight.strike(),'strike '+i)
    s.run(1.6,() => fly(s))
    assert.equal(craft.hp,3-i)
    if (i === 3) break
    // Shielded, it cannot be taken again at once, however near.
    s.player.velocity.set(0,0,0)
    s.player.position.copy(craft.p).add(new Vector3(0,-1,-20))
    s.face(craft)
    s.fight.step(.1,s.player,s.view)
    assert.notEqual(s.fight.lock,craft)
    s.run(3)
  }
  assert.equal(s.types().filter(t => t === 'guards').length,1)
  assert.equal(s.fight.state,'won')
  assert.ok(s.fight.score > 500)
  assert.equal(scene('chase',{level:3}).fight.level,3)
})

test('a shot that misses blows up on the wall it meets, and hurts no one',()=>{
  const s = scene('hunt',{cast:wall})
  s.run(3)
  s.fight.foes.forEach(foe => { foe.stun = 99 })
  s.player.position.set(0,40,18)
  s.fight.bolts.push({p:new Vector3(4,41,0),v:new Vector3(3,0,42),age:0,hurt:9,near:1e9})
  s.run(1)
  const boom = s.heard.find(n => n.type === 'boom')
  assert.ok(Math.abs(boom.at.z-20) < .3)
  // Off the wall, though the shot came at a slant.
  assert.ok(boom.normal.distanceTo(new Vector3(0,0,-1)) < .01)
  assert.equal(s.fight.health,HEALTH)
  assert.equal(s.fight.bolts.length,0)
})

test('one who keeps moving is hit far less than one who stands',()=>{
  const lost = pace => {
    const s = scene('hunt')
    let hurt = 0
    s.run(60,() => {
      s.fight.health = HEALTH
      s.player.velocity.set(Math.sin(s.fight.t*.8)*pace,0,Math.cos(s.fight.t*.8)*pace)
      s.player.position.addScaledVector(s.player.velocity,dt)
      s.fight.foes.forEach(foe => { foe.slow = 1 })
    })
    for (const n of s.heard) if (n.type === 'hurt') hurt += n.amount
    return hurt
  }
  const still = lost(0), moving = lost(35)
  assert.ok(still > 0)
  assert.ok(moving < still*.5,moving+' of '+still)
})

test('dodge: a stage is outlasted, not fought, and the next one is harder',()=>{
  const s = scene('dodge')
  s.run(3)
  assert.equal(s.fight.foes.length,stage(1).scout)
  s.fight.lock = s.fight.foes[0]
  assert.equal(s.fight.strike(),false)
  assert.equal(s.fight.yank(s.view),false)
  // Out of the drones' reach, the clock stands still.
  s.player.position.y = 460
  s.fight.step(dt,s.player,s.view)
  const {left} = s.fight
  s.run(5)
  assert.equal(s.fight.left,left)
  s.player.position.y = 40
  s.run(STAGE_TIME+12,() => { s.fight.health = Math.max(50,s.fight.health) })
  assert.ok(s.types().includes('clear') && s.types().includes('spent'))
  assert.equal(s.fight.wave,2)
  assert.equal(s.fight.foes.length,4)
  assert.equal(s.fight.kills,0)
  for (let n = 1; n < 30; n++) {
    const {scout,heavy} = stage(n), after = stage(n+1)
    assert.ok(scout > 0 && scout+heavy <= 8 && after.scout+after.heavy >= scout+heavy)
  }
})
