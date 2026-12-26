import test from 'node:test'
import assert from 'node:assert/strict'
import {roll,advance,inside,strike,rounds} from '../src/soldier/body.js'
import {beside,seats,ram,knock,WORN} from '../src/soldier/drive.js'
import {lot} from '../src/soldier/wrecks.js'
import {desert,LIT} from '../src/island/traffic/deserted.js'
import {SITES} from '../src/soldier/posts.js'

const size = [1.88,1.46,4.6]
const car = (over = {}) => ({x:0,z:0,dx:0,dz:1,type:'sedan',loose:{vx:0,vz:0,spin:0,steer:0,f:0,travel:0,size:[...size],...over.loose},...over,...(over.loose ? {loose:{vx:0,vz:0,spin:0,steer:0,f:0,travel:0,size:[...size],...over.loose}} : {})})
const go = (c, s, ask) => { for (let t = 0; t < s; t += 1/120) { roll(c,1/120,ask); advance(c,1/120) } }

test('a car gathers speed, stops at the brake, and backs up slowly', () => {
  const c = car()
  go(c,3,{y:1})
  assert.ok(c.loose.f > 17 && c.loose.f < 28, c.loose.f+'')
  go(c,20,{y:1})
  assert.ok(c.loose.f < 31.5)
  go(c,1.8,{y:-1})
  assert.ok(Math.abs(c.loose.f) < 5)
  go(c,5,{y:-1})
  assert.ok(c.loose.f < -7 && c.loose.f >= -9)
})
test('D turns it to its right, and to the other side in reverse', () => {
  const c = car()
  go(c,1,{y:1}); go(c,1,{y:1,x:1})
  // Right of one that faces +z is -x.
  assert.ok(c.dx < -.2, c.dx+'')
  const b = car()
  go(b,1.5,{y:-1}); go(b,1,{y:-1,x:1})
  assert.ok(b.dx > .1)
})
test('one no one drives comes to rest', () => {
  const c = car({loose:{vx:6,vz:9,spin:2}})
  go(c,4,null)
  assert.ok(Math.hypot(c.loose.vx,c.loose.vz) < .01 && Math.abs(c.loose.spin) < .01)
})
test('a car that runs into another shoves it, and loses way itself', () => {
  const a = car({loose:{vz:15}}), b = car({z:4.6})
  const hard = strike(a,0,2.3,0,-1,b,0,-2.3)
  assert.ok(hard > 14.9)
  assert.ok(b.loose.vz > 7 && a.loose.vz < 8 && a.loose.vz > 0)
  assert.equal(strike(a,0,2.3,0,-1,b,0,-2.3),0)
})
test('the way out of a car is through its nearest side', () => {
  const c = car(), out = inside(c,size,.8,0,.3)
  assert.ok(out.nx > .99 && Math.abs(out.depth-.44) < 1e-9)
  assert.equal(inside(c,size,2,0,.3),null)
  assert.ok(rounds(c,size).every(([x,z,r]) => Math.abs(z)+r <= 2.3+1e-9))
  assert.ok(Math.abs(beside(c,size,1.94,0)-1) < 1e-9)
})
test('every car seats four, the driver on the left', () => {
  for (const type of ['sedan','van','truck','bus','taxi']) { const s = seats(type,size); assert.equal(s.length,4); assert.ok(s[0][0] > 0 && s[1][0] < 0) }
})
test('a man is pushed at a crawl, hurt at a town pace, brought down by a fast one', () => {
  assert.equal(ram(4),0)
  assert.ok(ram(8) > 40 && ram(8) < 100)
  assert.ok(ram(13) > 500)
})
test('a car driven off is found where it stands now', () => {
  const c = {x:0,z:0,dx:0,dz:1,type:'sedan'}, l = lot([c],() => size)
  c.x = 100
  l.file(c)
  assert.deepEqual(l.near(100,0,3),[c])
  assert.deepEqual(l.near(0,0,3),[])
})
test('in the empty city nothing moves; some cars are left in the road, clear of the rest and of the posts', () => {
  const spots = []
  for (let k = 0; k < 900; k++) spots.push([k%3*3.4+600,Math.floor(k/3)*9,0,1])
  spots.push([SITES[0].x,SITES[0].z,0,1])
  const parked = [{x:597.5,z:20,dx:0,dz:1,type:'sedan'}], ctx = {}
  const made = desert(ctx,{cars:spots.map(() => ({type:'sedan',paint:1})),parked,positions:out => out.set(spots.flat())})
  assert.equal(made.cars.length,LIT)
  const left = parked.filter(c => c.left)
  assert.ok(left.length > 40 && left.length < 300, left.length+'')
  for (const a of left) {
    assert.ok(Math.hypot(a.x-SITES[0].x,a.z-SITES[0].z) > 30)
    for (const b of parked) if (a !== b) assert.ok(rounds(a,size).every(([x,z,r]) => !inside(b,size,x,z,r)))
  }
  const active = [], out = new Float32Array(4*LIT), meters = new Float32Array(LIT)
  made.positions(out,0,meters,null,null,null,99,active)
  assert.deepEqual(active,[])
  const mine = {...left[0],loose:{driven:true,travel:5,f:3,brake:0}}
  ctx.loose = [mine]
  made.positions(out,0,meters,null,null,null,99,active)
  assert.deepEqual(active,[0])
  assert.equal(made.cars[0],mine)
  assert.ok(mine.loose.lit)
  ctx.loose = []
  made.positions(out,0,meters,null,null,null,99,active)
  assert.ok(active.length === 0 && made.cars[0] !== mine)
})
test('knocks wear a car down till it smokes, and never set it alight', () => {
  for (const armour of [.85,1,1.6]) {
    let hp = 100
    for (let k = 0; k < 40; k++) hp -= knock(hp,42,armour)/armour
    assert.ok(Math.abs(hp-WORN) < 1e-9)
    // Worse off already, from rounds: no worse for a knock.
    assert.equal(knock(20,42,armour),0)
  }
  assert.ok(WORN > 10 && WORN < 50)
})
