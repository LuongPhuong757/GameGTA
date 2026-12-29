import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {KINDS,WATER,names,launch,sail,lie,advance,bump,beside,packed,place,elsewhere} from '../src/soldier/afloat/hull.js'
import {createBanks,farShores} from '../src/soldier/afloat/banks.js'
import {withBoats} from '../src/soldier/afloat/index.js'
import {SEATS,readBoats} from '../src/soldier/afloat/models.js'

const step = 1/120
const go = (b, s, ask, banks) => {
  let hard = 0
  for (let t = 0; t < s; t += step) {
    const {x,z,yaw} = b
    sail(b,step,ask); advance(b,step)
    if (banks) { hard = Math.max(hard,banks.meet(b,x,z,yaw)); banks.touch(b,step) }
  }
  return hard
}
// A river east of x 0, with blocks and one beach standing in it.
function river(solids = [], extra = {}) {
  const geo = {
    query:(x0,z0,x1,z1) => solids.filter(s => s.x-s.w/2 <= x1 && s.x+s.w/2 >= x0 && s.z-s.d/2 <= z1 && s.z+s.d/2 >= z0),
    top:(s,x,z) => s.slope ? s.y+(z-s.z)*s.slope : s.y,bottom:() => -100,
    overlap(s,x,z,r) {
      const px = Math.max(s.x-s.w/2,Math.min(x,s.x+s.w/2)), pz = Math.max(s.z-s.d/2,Math.min(z,s.z+s.d/2)), l = Math.hypot(x-px,z-pz)
      if (l >= r) return null
      if (l > 1e-6) return {nx:(x-px)/l,nz:(z-pz)/l,depth:r-l}
      return {nx:0,nz:-1,depth:r+z-(s.z-s.d/2)}
    }
  }
  return createBanks({waterAt:x => x > 0,...extra},geo,() => false)
}

test('each gathers its speed, the ski the sooner, and slows by itself', () => {
  for (const kind of ['boat','ski']) {
    const b = launch({kind,x:0,z:0}), {top} = KINDS[kind]
    go(b,30,{y:1})
    assert.ok(b.f > top*.94 && b.f <= top+.01,kind+' '+b.f)
    assert.ok(b.plane > .95 && b.trim > .02)
    go(b,6,{y:0})
    assert.ok(b.f < top*.35)
    go(b,40,null)
    assert.ok(Math.abs(b.f) < .05 && b.plane < .05)
    go(b,8,{y:-1})
    assert.ok(b.f < -2 && b.f >= -KINDS[kind].back-.01)
  }
  const boat = launch({kind:'boat',x:0,z:0}), ski = launch({kind:'ski',x:0,z:0})
  go(boat,2,{y:1}); go(ski,2,{y:1})
  assert.ok(ski.f > boat.f*1.3)
})
test('D turns it to its right, leaning in and sliding out', () => {
  for (const kind of ['boat','ski']) {
    const b = launch({kind,x:0,z:0})
    go(b,5,{y:1}); go(b,1.2,{y:1,x:1})
    // Right of a bow that points to +z is -x.
    assert.ok(Math.sin(b.yaw) < -.25,kind)
    assert.ok(Math.abs(b.slip) > .5)
    const left = launch({kind,x:0,z:0})
    go(left,5,{y:1}); go(left,1.2,{y:1,x:-1})
    assert.ok(Math.sign(left.roll) === -Math.sign(b.roll) && Math.abs(b.roll) > .1)
  }
  const turned = kind => { const b = launch({kind,x:0,z:0}); go(b,4,{y:1}); go(b,1,{y:1,x:1}); return -b.yaw }
  assert.ok(turned('ski') > turned('boat')*1.3)
})
test('space turns it harder and slows it', () => {
  const run = hand => { const b = launch({kind:'boat',x:0,z:0}); go(b,8,{y:1}); go(b,1.5,{y:0,x:1,hand}); return b }
  const plain = run(false), hard = run(true)
  assert.ok(-hard.yaw > -plain.yaw && hard.f < plain.f)
})
test('a quay stops it, and one met at a slant lets it slide along', () => {
  const quay = {x:60,z:50,w:200,d:20,y:WATER+3}
  const b = launch({kind:'boat',x:60,z:0})
  const hard = go(b,8,{y:1},river([quay]))
  assert.ok(hard > 8 && b.z < 40-3 && Math.abs(b.f) < 6,b.z+' '+hard)
  const s = launch({kind:'boat',x:0+20,z:30,yaw:Math.PI/2-.25})
  const from = s.x
  go(s,4,{y:1},river([quay]))
  assert.ok(s.x > from+18 && s.z < 40)
})
test('the land stops it where there is no wall, and it can be backed off', () => {
  const banks = river(), b = launch({kind:'ski',x:40,z:0,yaw:-Math.PI/2})
  go(b,6,{y:1},banks)
  assert.ok(b.x > 1 && b.x < 6,b.x+'')
  go(b,4,{y:-1},banks)
  assert.ok(b.x > 8,b.x+'')
})
test('a beach takes it gently, holds it, and lets it back off', () => {
  // Rises one in fourteen from two metres under the water.
  const beach = {x:60,z:60,w:200,d:80,y:WATER+.86,slope:1/14}
  for (const kind of ['boat','ski']) {
    const banks = river([beach]), b = launch({kind,x:60,z:-30})
    const hard = go(b,14,{y:1},banks)
    assert.ok(hard < 1,'no blow: '+hard)
    assert.ok(b.aground > .5 && Math.abs(b.f) < 2.5,kind+' '+b.f)
    const z = b.z
    assert.ok(z > 25 && z < 62,kind+' '+z)
    go(b,12,{y:-1},banks)
    assert.ok(b.z < z-6 && b.aground < .2,kind+' '+b.z)
  }
})
test('a ferry in its way is met, and the map has an end', () => {
  const ferry = {on:true,x:60,z:60,yaw:0,long:20,wide:5}
  const banks = river([],{shipping:[ferry],edges:[['z',200,-1]]})
  const b = launch({kind:'boat',x:60,z:10})
  assert.ok(go(b,6,{y:1},banks) > 5 && b.z < 55)
  ferry.on = false
  const c = launch({kind:'boat',x:60,z:10})
  go(c,20,{y:1},banks)
  assert.ok(Math.abs(c.z-188) < .5)
})
test('one boat shoves another', () => {
  const a = launch({kind:'boat',x:0,z:0}), b = launch({kind:'ski',x:0,z:6})
  a.vz = 12
  assert.ok(bump(a,0,4,0,-1,b,0,-1.7) > 11.9)
  assert.ok(b.vz > a.vz && a.vz < 12 && a.vz > 0)
  assert.equal(bump(a,0,4,0,-1,b,0,-1.7),0)
  assert.ok(Math.abs(beside(launch({kind:'boat',x:0,z:0}),KINDS.boat.size[0]/2+1,0)-1) < 1e-9)
})
test('the far shores are land, the river between is not', () => {
  const far = farShores()
  assert.ok(far(0,-3300)); assert.ok(!far(0,-2400))
})
test('boats have the same names everywhere, whatever the order', () => {
  const a = {x:1,z:2,kind:'boat'}, b = {x:9,z:2,kind:'ski'}
  const one = names([a,b]), two = names([b,a])
  assert.deepEqual([...one].sort(),[...two].sort())
  assert.equal(new Set(names([a,a,b])).size,3)
})
test('a boat is put where another machine says, its own seat left alone', () => {
  const b = launch({kind:'boat',x:0,z:0}), there = launch({kind:'boat',x:0,z:0})
  there.seats[0] = 'far'; go(there,4,{y:1,x:.3})
  const state = JSON.parse(JSON.stringify(packed(there)))
  b.seats[2] = 'me'
  place(b,state,'me')
  assert.deepEqual([b.x,b.z,b.yaw],[there.x,there.z,there.yaw])
  assert.ok(Math.abs(b.vx*Math.sin(b.yaw)+b.vz*Math.cos(b.yaw)-state.speed) < 1e-9)
  assert.deepEqual(b.seats,['far',null,'me',null,null])
  assert.ok(elsewhere(b,'me') && !elsewhere(b,'far'))
  // It lies as fast a boat would, and carries on between two states.
  for (let i = 0; i < 240; i++) { lie(b,step); advance(b,step) }
  assert.ok(b.plane > .5)
})
test('a boat seats five and a ski two, the helm first', () => {
  assert.equal(SEATS.boat.length,5)
  assert.equal(SEATS.boat.length,launch({kind:'boat',x:0,z:0}).seats.length)
  assert.equal(SEATS.ski.length,launch({kind:'ski',x:0,z:0}).seats.length)
  for (const seats of Object.values(SEATS)) { assert.ok(seats[0].hands); for (const s of seats.slice(1)) assert.equal(s.hands,null) }
})
test('cars and boats answer as one: the boat he is in, else the cars', () => {
  const did = [], cars = {on:false,near:null,speed:3,toggle:() => did.push('car'),swap:() => did.push('car swap'),step() {},reset() {}}
  const boats = {on:false,near:null,speed:9,words:{take:'x'},toggle:() => did.push('boat'),swap:() => did.push('boat swap'),step() {},reset() {}}
  const both = withBoats(cars,boats)
  boats.near = {}; both.toggle()
  cars.near = {}; both.toggle()
  assert.equal(both.speed,3); assert.equal(both.words,null)
  boats.on = true; both.toggle(); both.swap()
  assert.ok(both.on && both.afloat && both.speed === 9 && both.words.take === 'x')
  assert.deepEqual(did,['boat','car','boat','boat swap'])
})
test('the models are light, the right size, and point to +z', () => {
  const b = readFileSync('data/street/boats.bin'), kit = readBoats(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
  for (const [kind,near,far] of [['boat',15000,1600],['ski',9000,1200]]) {
    const {near:a,far:c} = kit[kind], [w,,d] = KINDS[kind].size
    assert.ok(a.index.count/3 < near && c.index.count/3 < far)
    a.computeBoundingBox()
    const {min,max} = a.boundingBox
    assert.ok(Math.abs(max.x-min.x-w) < .1 && Math.abs(max.z-min.z-d) < .1)
    assert.ok(min.y < -.25 && max.y < 1.8)
  }
})
