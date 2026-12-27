// Chapter 8 (src/soldier/story/eight.js, dark.js) and its night without
// power (blackout.js, story/stealth.js): what is lit when, what a torch and
// the dark do for him who looks, and the ground it is fought on.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {eight} from '../src/soldier/story/eight.js'
import {JAMMER,LEVERS,MANNED,STATION,WORKS} from '../src/soldier/story/dark.js'
import {SITES,out,solids,stations} from '../src/soldier/posts.js'
import {createDirector} from '../src/soldier/story/director.js'
import {createBlackout,powered} from '../src/soldier/blackout.js'
import {BEAM,DIM,SIGHT,notice,veiled} from '../src/soldier/story/stealth.js'
import {spies} from '../src/soldier/hunt.js'
import {chiefOf} from '../src/soldier/tasks.js'
import {gap} from '../src/soldier/slots.js'

const D = {...SITES[4],...MANNED.d}

test('in the dark a man sees what is near, and what his torch falls on', () => {
  const man = {x:0,z:0,yaw:0}, him = (x, z, more) => ({x,z,speed:3,stance:0,...more})
  assert.equal(veiled(man,him(0,-20)),1)
  assert.equal(veiled(man,him(0,-20,{dark:1})),1,'in the beam')
  assert.equal(veiled(man,him(12,-16,{dark:1})),DIM,'beside it')
  assert.ok(spies(man,him(20,-22)) && !spies(man,him(20,-26,{dark:1})) && spies(man,him(0,-26,{dark:1})))
  // Out of the light he is lost again sooner.
  assert.ok(spies(man,him(20,-40),true) && !spies(man,him(20,-40,{dark:1}),true))
  assert.ok(notice(man,him(9,-12),true) > 4*notice(man,him(9,-12,{dark:1}),true))
  assert.equal(notice(man,him(9,-SIGHT/DIM,{dark:1}),true),0)
  assert.ok(notice(man,him(1,-BEAM[0]/2,{dark:1}),true) > .3)
  // The dark does nothing for one who runs close by.
  assert.equal(notice(man,him(6,8,{dark:1,speed:9}),true),notice(man,him(6,8,{speed:9}),true))
})

function night() {
  const men = [], ctx = {u:{},scene:new T.Scene(),camera:new T.PerspectiveCamera()}, told = [], lit = {}
  const foes = {men}, b = createBlackout(ctx,eight.power,{sites:SITES,foes,light:(id,v) => { lit[id] = v },tell:head => told.push(head)})
  return {ctx,men,foes,told,lit,b,run(now, n = 120) { for (let k = 0; k < n; k++) b.step(1/60,now) }}
}

test('the city goes dark, then the headquarters, and comes back with its generator', () => {
  const {ctx,foes,told,lit,run} = night(), now = {at:0,said:1,broken:{}}, [x,z] = [SITES[4].x,SITES[4].z]
  run(now)
  assert.deepEqual([ctx.u.mains.value,lit.d,foes.gloom(0,0),told.length],[1,1,0,0])
  now.said = 3
  run(now)
  assert.deepEqual([ctx.u.mains.value,lit.d,foes.gloom(0,0),foes.gloom(x,z)],[0,1,1,0])
  now.broken['dien-d'] = 1
  run(now)
  assert.deepEqual([lit.d,foes.gloom(x,z)],[0,1])
  now.broken['may-phat'] = 1
  run(now)
  assert.deepEqual([lit.d,foes.gloom(x,z),told.length],[1,0,3])
  // One who comes in late finds it as it is, with nothing told.
  const late = night()
  late.run({at:6,said:20,broken:{'dien-d':1}},1)
  assert.deepEqual([late.ctx.u.mains.value,late.lit.d,late.told.length],[0,0,0])
  assert.deepEqual(powered(eight.power,{at:7,said:2,broken:{}}),{city:false,post:true})
})

test('those in the dark carry torches, those in the light and the fallen none', () => {
  const s = night(), man = (x, z, more) => ({on:true,dead:false,name:s.men.length,yaw:0,march:{position:new T.Vector3(x,-19.2,z)},...more})
  s.men.push(man(0,0),man(4,0),man(8,0,{dead:true}),man(12,0,{high:1}),man(SITES[4].x,SITES[4].z))
  s.run({at:2,said:9,broken:{}})
  const beams = s.ctx.scene.children.find(o => o.name === 'Torch beam')
  assert.equal(beams.count,2)
  s.run({at:6,said:9,broken:{'dien-d':1}})
  assert.equal(beams.count,3)
  assert.ok(s.ctx.lamps.filter(l => l.intensity > 0).length <= 6)
})

test('four yards of four, all standing clear, the commander in the last', () => {
  assert.deepEqual(D.teams.map(t => t.length),[4,4,4,4])
  const own = solids([D]), all = stations(D)
  for (const [x,z,up] of all) { const p = out(D,x,z); if (!up) assert.ok(own.every(s => gap(s,p.x,p.z) > .3),`${x} ${z}`) }
  const c = chiefOf(D)
  assert.deepEqual([all[c][3],all[c][2]],[3,0])
  assert.equal(all.filter(s => s[2] > 0).length,2)
  // Others play it as it was.
  assert.ok(SITES[4].teams.length === 5 && !SITES[4].drawn)
})

test('the lorry and the levers can be got at, with cover near', () => {
  const near = (x, z) => solids(WORKS).map(s => gap(s,x,z)).sort((a,b) => a-b)
  assert.ok(near(JAMMER.x,JAMMER.z)[0] > 2 && near(JAMMER.x,JAMMER.z)[4] < 14)
  const [x,z] = LEVERS, v = -Math.sin(STATION.yaw)*-1
  assert.ok(near(x,z)[0] < 1 && near(x+Math.sin(STATION.yaw)*2,z+Math.cos(STATION.yaw)*2)[0] > .6,'free on the street side '+v)
})

test('the beats: sneaking, the lorry, the power off and on, teams of five', () => {
  const {beats} = eight, k = f => beats.findIndex(f)
  assert.ok(k(b => b.patrol) < k(b => b.kind === 'break') && k(b => b.sets === 'dien-d') < k(b => b.kind === 'post') && k(b => b.kind === 'post') < k(b => b.sets === 'may-phat'))
  for (const b of beats) { if (b.force) assert.deepEqual([b.force.size,b.force.shields],[5,1]); if (b.patrol) assert.equal(b.size,5); if (b.captors) assert.equal(b.captors,4,'one more is added') }
  const world = {pick:b => ({x:b.on[0],y:-19.2,z:b.on[1]}),fight() {},won:() => true,progress:() => ({beaten:0,share:0}),spot:() => null}
  const d = createDirector({...eight,beats:[{...beats[k(b => b.sets === 'dien-d')],on:LEVERS}]},world)
  for (let t = 0; t < 14 && !d.now.done; t += .1) d.step(.1,[{x:LEVERS[0],z:LEVERS[1],down:false}])
  assert.ok(d.now.done && d.now.broken['dien-d'] === 1)
})
