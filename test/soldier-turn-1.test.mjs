// Turn 1: the doors by the park in chapter 8, and what of it is in the other
// chapters (src/soldier/story/director.js, 'wipe'; chalk.js; patrol.js, visit).
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createDirector,spoken,unwiped} from '../src/soldier/story/director.js'
import {createChalk,drawn} from '../src/soldier/story/chalk.js'
import {CALLERS,CANDLES,DOORS,RINGS,TENTS} from '../src/soldier/story/dark.js'
import {eight} from '../src/soldier/story/eight.js'
import {DOOR,seven} from '../src/soldier/story/seven.js'
import {two} from '../src/soldier/story/two.js'
import {gap} from '../src/soldier/slots.js'
import {SITES,solids,within} from '../src/soldier/posts.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {createGuide,seek} from '../src/soldier/guide.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {sounds} from '../src/soldier/sounds.js'

const beat = eight.beats.find(b => b.kind === 'wipe')
// The task alone, and one after it that would go on under its clock.
function start(more = {}) {
  const log = {late:0,cleared:new Set()}
  const d = createDirector({beats:[{...beat,roll:null},{kind:'go',timed:true,place:'x',on:[0,0],within:1}]},{pick:b => ({x:b.on[0],y:b.on[2] ?? -19.2,z:b.on[1]}),spot:() => ({position:[0,0,0],yaw:0}),fight() {},won:() => true,progress:() => ({beaten:0,share:0}),late() { log.late++ },cleared:n => log.cleared.has(n),...more},() => .5)
  const run = (secs, ...men) => { for (let t = 0; t < secs-1e-9; t += .1) d.step(.1,men.length ? men : [{x:0,z:0,down:false}]) }
  return {d,log,run}
}
const at = (k, more) => ({x:RINGS[k].on[0]+.8,z:RINGS[k].on[1]-.6,down:false,...more})

test('the four of them in any order, each a little while, and what is said at the last', () => {
  for (const order of [[0,1,2,3],[3,1,0,2],[2,3,1,0]]) {
    const {d,run,log} = start()
    run(1)
    assert.equal(unwiped(d.beat,d.now).length,4)
    const heard = new Set()
    for (const [n,k] of order.entries()) {
      run(beat.time*.5,at(k))
      assert.ok(d.now.hands[RINGS[k].id] > .3 && !d.now.broken[RINGS[k].id])
      // Left half done it stays half done.
      run(1)
      assert.ok(d.now.hands[RINGS[k].id] < .8)
      run(beat.time*.6,at(k))
      assert.ok(d.now.broken[RINGS[k].id] && d.now.at === 0)
      assert.equal(d.now.share,(n+1)/4)
      assert.equal(d.now.told,+(n === 3))
    }
    for (let k = 0; k < 400 && d.now.at === 0; k++) { run(.1); if (d.now.line) heard.add(d.now.line.text) }
    assert.ok(heard.has(beat.last[0][1]) && d.now.at === 1 && !log.late)
    // The next has no clock of theirs.
    assert.equal(d.now.limit,0)
  }
})
test('several at once are done sooner, one who is down does nothing, and hands do not add up on one', () => {
  const {d,run} = start()
  run(beat.time+.1,...[0,1,2].map(k => at(k)),at(3,{down:true}))
  assert.deepEqual(RINGS.map(r => !!d.now.broken[r.id]),[true,true,true,false])
  run(beat.time-.4,at(3),at(3))
  assert.ok(!d.now.broken[RINGS[3].id])
  run(.6,at(3),at(3))
  assert.ok(d.now.broken[RINGS[3].id])
})
test('out of time, or down, it is done over: all are to be done again, in the same time, and no fact is left', () => {
  const {d,run,log} = start()
  run(.2)
  const whole = d.now.limit, [least,most] = beat.limit
  assert.ok(whole > least*1.2 && whole < most*1.3,'one alone has more')
  run(4,at(0)); run(4,at(1))
  run(whole)
  assert.deepEqual([log.late,d.now.at,d.now.late],[1,0,true])
  d.back(1)
  assert.deepEqual([unwiped(d.beat,d.now).length,Object.keys(d.now.hands).length,d.now.late,d.now.queue.length],[4,0,false,0])
  assert.ok(Math.abs(d.now.limit-whole) < 1)
  run(4,at(2))
  d.back(1)
  assert.equal(unwiped(d.beat,d.now).length,4)
  assert.deepEqual(d.now.facts,{})
  for (const b of eight.beats.filter(b => b.kind === 'wipe')) assert.ok(b.save && !b.facts && !b.fail && !b.stake)
})
test('their men down, there is no hurry any more', () => {
  const {d,run,log} = start()
  run(2)
  log.cleared.add(CALLERS.name)
  run(1000)
  assert.deepEqual([d.now.limit,log.late,d.now.late,d.now.at],[0,0,false,0])
  d.back(1)
  run(1000)
  assert.equal(log.late,0)
})
test('whoever follows, or comes late, has all of it from what is sent', () => {
  const {d,run} = start(), his = start().d
  run(4,at(0)); run(1,at(2))
  his.follow(JSON.parse(JSON.stringify(d.snapshot())))
  assert.deepEqual(unwiped(his.beat,his.now).map(s => s.id),RINGS.slice(1).map(r => r.id))
  assert.ok(his.now.hands[RINGS[2].id] > 0)
  const chalk = createChalk(ctx(),DOORS)
  chalk.step(his.now)
  assert.equal(chalk.wiped.value[0],1)
  assert.ok(chalk.wiped.value[2] > 0 && chalk.wiped.value[2] < 1 && !chalk.wiped.value[1] && !chalk.wiped.value[3])
  // Done over they are all back.
  d.back(1)
  chalk.step(d.now)
  assert.deepEqual(chalk.wiped.value.slice(0,4),[0,0,0,0])
})

const ctx = () => ({u:{night:{value:0},sun:{value:new T.Vector3(0,1,0)}},scene:new T.Scene(),camera:new T.PerspectiveCamera()})
test('the doors are one mesh and one draw; each has its mark on the side one comes from', () => {
  const c = ctx(), {mesh} = createChalk(c,DOORS), p = mesh.geometry.attributes.position, own = mesh.geometry.attributes.own, part = mesh.geometry.attributes.part
  assert.equal(c.scene.children.length,1)
  assert.ok(p.count < 9000,p.count+'')
  assert.ok([...p.array].every(Number.isFinite))
  for (const [k,r] of RINGS.entries()) {
    const door = DOORS.find(d => d.id === r.id)
    let n = 0
    for (let i = 0; i < p.count; i++) if (own.getX(i) === k) {
      n++
      assert.ok(part.getX(i) === 5 && p.getX(i) < door.x-.04 && Math.abs(p.getZ(i)-door.z) < .4 && p.getY(i) > door.y+1.1 && p.getY(i) < door.y+1.9)
    }
    assert.ok(n > 100)
  }
  // A ring is round about, and does not quite close.
  const ring = drawn('ring'), a = new T.Vector3().fromArray(ring), b = new T.Vector3().fromArray(ring.slice(-6))
  assert.ok(a.distanceTo(b) > .02 && a.distanceTo(b) < .2)
  // 27: out in the open air before her wall, and no wider than there is room.
  const d7 = createChalk(ctx(),seven.chalk).mesh.geometry
  d7.computeBoundingBox()
  assert.ok(d7.boundingBox.min.z > -17.75 && d7.boundingBox.max.z < -16.58 && d7.boundingBox.max.x > DOOR.x+.05)
})
test('both marks are to be seen beside the start of chapter 2, where the rule is told, and nothing is done at them', () => {
  assert.deepEqual(two.chalk.map(d => d.mark).sort(),['ring','stroke'])
  assert.ok(two.chalk.every(d => !d.id && Math.hypot(d.x-32,d.z-22.3) < 5) && Math.abs(two.chalk[0].z-two.chalk[1].z) > 1.5)
  const drive = two.beats.find(b => b.kind === 'go' && b.at).at
  assert.ok(drive[1][0] < .03 && /Vạch là nhà trống, vòng tròn là còn người/.test(drive[1][1][1]))
})
test('the nearest door is the way, the others have a pin, and which of them is not changed back and forth', () => {
  const {d,run} = start(), battle = {state:'calm',camps:{list:[]}}
  run(.2)
  const p = {x:-186,y:-19,z:-140}, story = {beat:d.beat,now:d.now,place:d.place,chapter:eight}
  let g = seek({story,battle,p})
  assert.ok(g.id === RINGS[0].id && g.way && g.arrow && g.name === beat.goal)
  // Half way between two he keeps to the one he had.
  const between = {x:-186,y:-19,z:(RINGS[0].on[1]+RINGS[1].on[1])/2-2}
  assert.equal(seek({story,battle,p:between},{id:RINGS[1].id}).id,RINGS[1].id)
  assert.equal(seek({story,battle,p:between},{id:RINGS[0].id}).id,RINGS[0].id)
  d.now.broken[RINGS[0].id] = 1
  assert.equal(seek({story,battle,p}).id,RINGS[1].id)
  for (const r of RINGS) d.now.broken[r.id] = 1
  assert.equal(seek({story,battle,p}),null)
  // On the maps.
  for (const r of RINGS.slice(1)) delete d.now.broken[r.id]
  const geo = geometry({shapes:[]},new T.Vector3()), guide = createGuide({geo,feet:body(geo,() => false),hills:[],motor:{position:new T.Vector3(p.x,p.y,p.z)},story,battle,arms:{}})
  for (let t = 0; t < 1; t += .1) guide.step(.1)
  assert.deepEqual(guide.marks().map(m => [m.x,m.z]),RINGS.slice(1).map(r => r.on.slice(0,2)))
})

function avenue() {
  const men = [], me = {position:new T.Vector3(-186,0,-140),velocity:new T.Vector3(),shots:0}, battle = {state:'calm'}
  const foes = {men,hunters:0,gate:() => null,dismiss(m) { m.on = false },
    enlist({x,z}, skill, more) { const m = {name:men.length,on:true,dead:false,yaw:0,wait:0,way:null,march:{position:new T.Vector3(x,0,z)},...more}; men.push(m); return m }}
  // No street is known farther than so far from him.
  const ground = {ready:true,open:() => true,height:() => 0,settle:(x, z) => [Math.floor(x),Math.floor(z)],route:(a,b,x,z) => Math.hypot(a-me.position.x,b-me.position.z) < 75 ? [x,z] : null}
  const crew = {list:[me],up:() => [me],off:(x, z) => Math.hypot(x-me.position.x,z-me.position.z),nearest:() => me}
  const patrols = createPatrols({foes,ground,motor:me,crew,battle,say() {}}), live = () => men.filter(m => m.on && !m.dead)
  const walk = () => { for (const m of live()) if (m.wait > 0) m.wait -= .1; else if (m.way) { const p = m.march.position, [x,z] = m.way, l = Math.hypot(x-p.x,z-p.z); if (l < .3) m.way = null; else { p.x += (x-p.x)/l*Math.min(l,.15); p.z += (z-p.z)/l*Math.min(l,.15) } } }
  const step = (now, beat) => { patrols.step(.1,now,beat,{x:-187,y:0,z:-81}); walk() }
  return {patrols,men,me,live,step,battle,kill:m => { m.dead = true; m.home.killed(m) }}
}
const corner = eight.beats.find(b => b.visit && b.kind === 'go')
test('their men stand there before he comes, go on by the clock, and leave in the end', () => {
  const {patrols,live,step,me,battle} = avenue(), mean = () => live().reduce((n,m) => n+m.march.position.z,0)/live().length
  for (let t = 0; t < 5; t += .1) step({at:1,limit:0},corner)
  const n = live().length
  assert.ok(n >= 3 && n <= 5,n+'')
  const first = mean()
  assert.ok(first > RINGS[3].on[1]+15 && live().every(m => m.turn === CALLERS.yaw),'by the last house, and facing it')
  // The same men in the next task.
  for (let left = 150; left > 90; left -= .1) step({at:2,limit:left},beat)
  assert.equal(live().length,n)
  assert.ok(Math.abs(mean()-first) < 1)
  for (let left = 90; left > 30; left -= .1) step({at:2,limit:left},beat)
  assert.ok(mean() < first-5 && mean() > RINGS[3].on[1]+8)
  for (let left = 30; left > .1; left -= .1) step({at:2,limit:left},beat)
  assert.ok(Math.abs(mean()-RINGS[3].on[1]) < 6,mean()+'')
  // He is gone from there, and so are they.
  for (let t = 0; t < 60; t += .1) step({at:3,limit:0},{kind:'break'})
  assert.equal(live().length,0)
  assert.ok(!patrols.cleared.has(CALLERS.name) && !battle.news)
})
test('down, they are done with, also after a fall; not down, they are all back, and once only', () => {
  const {patrols,live,step,kill,battle} = avenue()
  for (let t = 0; t < 3; t += .1) step({at:2,limit:100-t},beat)
  const n = live().length
  kill(live()[0])
  patrols.reset(false,true)
  for (let t = 0; t < 12; t += .1) step({at:2,limit:100-t},beat)
  assert.equal(live().length,n)
  live().forEach(kill)
  assert.ok(patrols.cleared.has(CALLERS.name))
  assert.equal(battle.news.head,CALLERS.told)
  patrols.reset(false,true)
  for (let t = 0; t < 12; t += .1) step({at:2,limit:100-t},beat)
  assert.equal(live().length,0)
  patrols.reset(true)
  for (let t = 0; t < 3; t += .1) step({at:2,limit:100-t},beat)
  assert.equal(live().length,n,'a new run has them again')
})
test('who has seen him comes for him, and goes back to his doors after', () => {
  const {patrols,live,step,me} = avenue()
  for (let t = 0; t < 3; t += .1) step({at:2,limit:100-t},beat)
  live()[0].stung = true
  step({at:2,limit:96},beat)
  live()[0].stung = false
  assert.ok(patrols.engaged)
  for (let t = 0; t < 60; t += .1) step({at:2,limit:90-t},beat)
  assert.ok(!patrols.engaged && patrols.teams[0].mode === 'walk')
})

test('the doors are where one can stand before them, no two at once, and the same whatever the dice say', () => {
  assert.equal(RINGS.length,4)
  for (const [k,r] of RINGS.entries()) for (const o of RINGS.slice(k+1)) assert.ok(Math.hypot(r.on[0]-o.on[0],r.on[1]-o.on[1]) > 25)
  const all = eight.beats.filter(b => b.kind === 'wipe' && b.spots === RINGS), before = eight.beats.filter(b => b.visit && !b.visit.legs && b.kind === 'go')
  assert.equal(all.length,2)
  assert.deepEqual(all.map(b => b.roll[1]),[0,1])
  // No more men about than there were: one team, or two.
  assert.deepEqual(before.map(b => 1+(b.patrol ?? 0)),[1,2,1,2])
  assert.ok(all.every(b => !b.patrol && b.visit === CALLERS) && before.every(b => b.visit === CALLERS))
  assert.equal(CANDLES.length,12)
})
test('the two tents, for him who gave the ledger: no clock, no men, nothing of the doors', () => {
  const [b,...more] = eight.beats.filter(b => b.kind === 'wipe' && b.spots !== RINGS), d = SITES.find(s => s.id === 'd'), own = solids([d])
  assert.ok(!more.length && b.when.deal === 'real' && b.spots === TENTS && !b.roll)
  assert.deepEqual(b.on,TENTS[0].on)
  for (const k of ['limit','visit','force','patrol','sides','timed']) assert.ok(!b[k],k)
  assert.ok(Math.hypot(TENTS[0].on[0]-TENTS[1].on[0],TENTS[0].on[1]-TENTS[1].on[1]) > 25)
  for (const {id,on:[x,z,y]} of TENTS) assert.ok(y === -19.2 && within(d,x,z) && own.every(s => gap(s,x,z) > .5) && !RINGS.some(r => r.id === id),id)
})
test('no word tells more than there is to be seen, and each chapter has its own', () => {
  const said = (c, facts) => c.beats.filter(b => b.kind !== 'choose').flatMap(b => spoken([...b.lines ?? [],...(b.at ?? []).map(a => a[1])],facts)).map(l => l[1]).join('\n')
  assert.match(said(seven,{}),/Có một vạch phấn/)
  for (const khoi of [null,'free','hurt']) { const b = seven.beats.filter(b => b.kind === 'talk' && b.lines.some(l => /ghi cửa này trống/.test(l[1])) && [b.when.khoi].flat().includes(khoi)); assert.equal(b.length,1) }
  // The doors are gone into by the same words as they are marked.
  assert.match(beat.lines[0][1],/vạch thì đi qua.*vòng phấn thì vào/)
  assert.ok(sounds.knock)
})
