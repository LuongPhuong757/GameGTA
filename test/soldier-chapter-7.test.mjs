// Chapter 7 (src/soldier/story/seven.js, avenue.js): the ways past its
// road-blocks, the room its tank has, and who waits at the kerb.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {seven} from '../src/soldier/story/seven.js'
import {BREAKS,FIRST,LANE,SECOND,SQUARE,TANK,WORKS} from '../src/soldier/story/avenue.js'
import {SITES,out,solids,stations} from '../src/soldier/posts.js'
import {createDirector} from '../src/soldier/story/director.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {HULL} from '../src/soldier/tank.js'
import {gap} from '../src/soldier/slots.js'

test('a road-block shuts the street to a car, and what TNT takes opens it', () => {
  for (const [at,id] of [[FIRST,'chan-1'],[SECOND,'chan-2']]) {
    const block = BREAKS.find(b => b.id === id), walls = solids(WORKS).filter(s => Math.abs(s.x-at.x) < 1)
    // Along the line across the street: no gap a car would fit, but for the block.
    const spans = walls.map(s => [s.z-(s.yaw ? s.w : s.d)/2,s.z+(s.yaw ? s.w : s.d)/2]).sort((a,b) => a[0]-b[0])
    const [low,high] = [block.z-block.w/2,block.z+block.w/2]
    assert.ok(spans.some(s => Math.abs(s[1]-low) < 1) && spans.some(s => Math.abs(s[0]-high) < 1),id)
    assert.ok(high-low > 4,'wide enough to drive through')
  }
})

test('the tank has its lane to itself, and cover is never far from it', () => {
  const works = solids(WORKS).filter(s => Math.abs(s.x+190) < 170 && s.z < -200)
  for (const s of works) assert.ok(Math.abs(s.z-LANE.z)-s.d/2 > HULL.w/2+.4,`in the lane: ${s.x} ${s.z}`)
  for (const [,z] of TANK.path) assert.equal(z,LANE.z)
  assert.ok(seven.beats.some(b => b.kind === 'break' && b.what === TANK.id && b.gift.kind === 'rocket') && TANK.beats.includes('xe-7'))
  // From anywhere in the street to the next thing to get behind. The cars
  // that stand there (x) fill the gaps at the crossings.
  const cars = [-247,-185,-120], all = [...works.map(s => s.x),...cars]
  for (let x = -320; x < -60; x += 2) assert.ok(all.some(v => Math.abs(v-x) <= 11),`nothing near ${x}`)
})

test('the post has two teams of five, and every guard stands clear of what is there', () => {
  assert.deepEqual(SQUARE.teams.map(t => t.length),[5,5])
  const own = solids([SQUARE])
  for (const [x,z] of stations(SQUARE)) { const p = out(SQUARE,x,z); assert.ok(own.every(s => gap(s,p.x,p.z) > .3),`${x} ${z}`) }
  assert.ok(!SITES.some(s => s.id === SQUARE.id || JSON.stringify(s.tasks.map(t => t.kind)) === JSON.stringify(SQUARE.tasks.map(t => t.kind))),'taken in a way of its own')
})

test('every drive is timed, the fights are teams of five, and nothing is said by Vy but on tape', () => {
  const drives = seven.beats.filter(b => b.kind === 'go')
  assert.ok(drives.length >= 6 && drives.every(b => b.limit >= 90 && b.limit <= 170))
  for (const b of seven.beats) {
    if (b.force) assert.ok(b.force.size === 5 && b.force.shields === 1)
    for (const [who] of [...b.lines ?? [],...(b.at ?? []).map(a => a[1])]) assert.notEqual(who,'Vy')
  }
})

test('those at the kerb are there as he drives up, and go for him at once', () => {
  const men = [], him = {id:0,position:new Vector3(0,-19.2,0),velocity:new Vector3(20,0,0),car:true,shots:0,away:false,down:false}
  const crew = {list:[him],up:() => [him],off:(x,z) => Math.hypot(him.position.x-x,him.position.z-z),nearest:() => him}
  const foes = {men,hunters:0,enlist(p, skill, o) { const m = {...o,on:true,dead:false,wait:0,yaw:0,march:{position:new Vector3(p.x,-19.2,p.z)}}; men.push(m); return m },dismiss(m) { m.on = false },gate:() => null}
  const battle = {state:'calm'}, patrols = createPatrols({foes,ground:{ready:true},motor:{position:him.position},crew,battle,say() {}})
  const beat = {sides:[[140,8],[400,8]],size:5}, now = {at:1}
  const go = x => { him.position.x = x; for (let k = 0; k < 6; k++) patrols.step(1/60,now,beat,null) }
  go(0)
  assert.equal(men.length,0)
  go(60)
  assert.ok(men.length === 5 && men.every(m => m.home === men[0].home) && !patrols.engaged)
  go(90)
  assert.ok(patrols.engaged && men.every(m => !m.calm))
  // Left behind, they are gone, and are not there again.
  go(300)
  assert.ok(men.slice(0,5).every(m => !m.on))
  go(100)
  assert.equal(men.filter(m => m.on).length,0)
})

test('a tank beat waits for the tank, and for the men that came with it', () => {
  let won = false
  const d = createDirector({beats:[{kind:'break',what:'x',force:{waves:1,shooters:1,skill:1}},{kind:'talk',lines:[['a','b']]}]},{fight() {},won:() => won,progress:() => ({beaten:0,share:0}),spot:() => null})
  const run = () => { for (let k = 0; k < 30; k++) d.step(1/60,[{x:0,z:0}]) }
  run()
  d.now.broken.x = 1
  run()
  assert.equal(d.now.at,0)
  won = true
  run()
  assert.equal(d.now.at,1)
})
