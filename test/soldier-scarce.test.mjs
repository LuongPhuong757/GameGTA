import test from 'node:test'
import assert from 'node:assert/strict'
import {APART,RARES,scarce,turnOf} from '../src/island/traffic/scarce.js'
import {RARE} from '../src/soldier/garage.js'
import {chapters} from '../src/soldier/story/chapters.js'
import {city,count,places,stops} from '../tools/soldier/cars.mjs'

const off = (a, b) => Math.hypot(a.x-b.x,a.z-b.z)
// A street with cars at both kerbs, as they stood: one every six metres.
const row = (n, over = {}) => Array.from({length:n},(_,k) => ({x:k%2*12+.31,z:Math.floor(k/2)*6.17,dx:0,dz:1,type:'sedan',...over}))

test('no two that stay are near each other, and there is one wherever cars stood', () => {
  const all = row(400), stay = scarce(all)
  for (const a of stay) for (const b of stay) if (a !== b) assert.ok(off(a,b) >= APART)
  for (const c of all) assert.ok(stay.some(o => off(o,c) < APART))
  assert.ok(stay.length > 15 && stay.length < 28,stay.length+'')
})
test('which ones stay is a matter of their places alone, not of their order', () => {
  const all = row(400), spots = list => list.map(c => c.x+','+c.z).sort(), stay = spots(scarce(all))
  assert.deepEqual(spots(scarce(all.toReversed())),stay)
  assert.deepEqual(spots(scarce(all.map(c => ({...c})))),stay)
  assert.equal(turnOf({x:12.31,z:-40.12}),turnOf({x:12.31,z:-40.12}))
  assert.notEqual(turnOf({x:12.31,z:-40.12}),turnOf({x:12.41,z:-40.12}))
  // Those kept are whole, in the order they had.
  const kept = scarce(all)
  assert.ok(kept.every((c,k) => all.includes(c) && (!k || all.indexOf(c) > all.indexOf(kept[k-1]))))
})
test('one that always stands in its place stays, and has room about it', () => {
  const all = row(200), own = {x:6,z:300,dx:0,dz:1,type:'bull',show:true}, stay = scarce([...all,own])
  assert.ok(stay.includes(own))
  assert.ok(stay.every(c => c === own || off(c,own) >= APART))
  // Of a row of those, the first.
  const bays = [0,4.4,8.8].map(x => ({x,z:0,dx:0,dz:1,type:'g',show:true}))
  assert.deepEqual(scarce(bays),[bays[0]])
})
test('two of the rare ones are farther apart still, and an ordinary one stands where the second would', () => {
  const stay = scarce([...row(200,{type:'nine'}),...row(200).map(c => ({...c,x:c.x+3}))]), rare = stay.filter(c => c.type === 'nine')
  assert.ok(rare.length > 1 && stay.length > 2*rare.length)
  for (const a of rare) for (const b of rare) if (a !== b) assert.ok(off(a,b) >= RARES)
})

const {parked} = city()
test('in the city there are some five to ten within a hundred metres of a street, never two together', () => {
  const got = places(400).map(([x,z]) => count(parked,x,z)), share = f => got.filter(f).length/got.length
  assert.ok(share(o => o.n >= 5 && o.n <= 10) > .85)
  assert.ok(got.every(o => o.n >= 1 && o.n <= 12 && o.gap >= APART && o.rare <= 3))
  assert.ok(share(o => o.first <= 60) > .99)
  assert.ok(share(o => o.rare > 0) < .45)
  for (const t of RARE) assert.ok(parked.filter(c => c.type === t).length > 10,t)
})
test('they are the same every time', () => {
  assert.deepEqual(city().parked.map(c => [c.type,c.x,c.z,c.paint]),parked.map(c => [c.type,c.x,c.z,c.paint]))
})
test('where the story sends him off by car there is one within sixty metres', () => {
  for (const n of [1,2,3,4,6,7,8,9]) {
    const [,x,z] = stops(chapters.find(c => c.number === n))[0], {first} = count(parked,x,z)
    assert.ok(first <= 60,`chapter ${n}: ${first}`)
  }
  // After the bus in chapter 7, and where chapter 4 is left.
  for (const [x,z] of [[1050,35.4],[-485,-1078]]) assert.ok(count(parked,x,z).first <= 60)
})
