// The two changes of pace: behind the doors by the park at the end of chapter 8
// (director.js, 'hide'; patrol.js, `legs`; refuge.js), and what Khôi has kept of
// the forty, in chapter 9.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createDirector,met,spoken,unwiped} from '../src/soldier/story/director.js'
import {IN,gap as eyeAt,sheltered} from '../src/soldier/story/refuge.js'
import {DOORS,FOOT,HEAD,RINGS,lane} from '../src/soldier/story/dark.js'
import {createChalk} from '../src/soldier/story/chalk.js'
import {seek} from '../src/soldier/guide.js'
import {eight} from '../src/soldier/story/eight.js'
import {nine} from '../src/soldier/story/nine.js'
import {HQ,KEPSAKES} from '../src/soldier/story/headquarters.js'
import {flareAt} from '../src/soldier/blackout.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {SITES,solids} from '../src/soldier/posts.js'
import {gap} from '../src/soldier/slots.js'
import {lastOf} from '../src/soldier/story/traps.js'
import {ZONES} from '../src/soldier/story/trap-zones.js'

const hides = eight.beats.filter(b => b.kind === 'hide'), of = (k, cham = false) => hides.find(b => b.roll[1] === k && !!b.loud === cham && [b.when.book].flat().includes(null))
const DT = .1, STEP = .4
/* A street in the dark with those who go up and down it, and a squad: `way` tells
   where each of them wants to be, and how fast. Everyone sees everyone: only the dark, the
   distance and which way they look are between them. */
function street(beat, {many = 1, dark = 1, bodies = 8, at = {x:HEAD[0],z:HEAD[1]}, stubs = {}} = {}) {
  const men = [], list = Array.from({length:many},(_,id) => ({id,down:false,position:new T.Vector3(at.x+id*.4,0,at.z),velocity:new T.Vector3(),shots:0})), battle = {state:'calm'}, log = {heard:[],most:0}
  const foes = {men,hunters:0,gate:() => null,gloom:() => beat.flares && flareAt(beat.flares,d.now.clock) ? 0 : dark,dismiss(m) { m.on = false },
    enlist({x,z,yaw = 0}, skill, more) { if (men.filter(m => m.on && !m.dead).length >= bodies) return null; const m = {name:men.length,on:true,dead:false,seen:true,yaw,wait:0,way:null,turn:null,march:{position:new T.Vector3(x,0,z)},...more}; men.push(m); return m }}
  const off = (x, z) => Math.min(...list.map(c => Math.hypot(x-c.position.x,z-c.position.z)))
  const crew = {list,up:() => list.filter(c => !c.down),off,nearest:(x, z) => list.reduce((a,b) => Math.hypot(b.position.x-x,b.position.z-z) < Math.hypot(a.position.x-x,a.position.z-z) ? b : a)}
  const ground = {ready:true,open:() => true,height:() => 0,settle:(x, z) => [Math.floor(x),Math.floor(z)],route:(a,b,x,z) => [x,z]}
  const patrols = createPatrols({foes,ground,motor:list[0],crew,battle,say() {}}), live = () => men.filter(m => m.on && !m.dead)
  const d = createDirector({beats:[{...beat,loud:null},{kind:'go',place:'x',on:FOOT,within:1}]},{pick:b => ({x:b.on[0],y:-19.2,z:b.on[1]}),fight() {},won:() => true,progress:() => ({beaten:0,share:0}),
    spot:() => ({position:list[0].position.toArray(),yaw:0}),quiet:() => !patrols.engaged,hunted:() => patrols.engaged,passed:n => patrols.passed(n),cleared:n => patrols.cleared.has(n),...stubs},() => .5)
  function step() {
    d.step(DT,list.map(c => ({id:c.id,x:c.position.x,z:c.position.z,down:c.down})))
    if (d.now.line?.text && log.heard.at(-1) !== d.now.line.text) log.heard.push(d.now.line.text)
    patrols.step(DT,d.now,d.beat,d.place)
    log.most = Math.max(log.most,live().length)
    for (const m of live()) {
      const p = m.march.position
      if (m.wait > 0) { m.wait -= DT; continue }
      if (m.halt) { if (m.turn !== null) m.yaw = m.turn; continue }
      if (m.way) { const [x,z] = m.way, l = Math.hypot(x-p.x,z-p.z), v = (m.calm === false || m.trot ? 3.5 : 1.8)*DT; if (l < .3) m.way = null; else { m.yaw = Math.atan2(p.x-x,p.z-z); p.x += (x-p.x)/l*Math.min(l,v); p.z += (z-p.z)/l*Math.min(l,v) } }
      else if (m.turn !== null) m.yaw = m.turn
    }
  }
  // As a careful player goes: well behind them, or from door to door at a crouch.
  function sneak(c) {
    const s = unwiped(d.beat,d.now)[0], p = c.position
    c.velocity.set(0,0,0)
    if (!s || d.beat.kind !== 'hide') return
    const dx = s.on[0]-p.x, dz = s.on[1]-p.z, l = Math.hypot(dx,dz)
    if (l < STEP) return
    // Under a flare he lies still till it is out.
    if (beat.flares && flareAt(beat.flares,d.now.clock) && !d.now.hands[s.id] && !sheltered(d.now,d.beat,p.x,p.z)) { c.low = {stance:2}; return }
    const v = Math.min(3.9,l/DT), to = {x:p.x+dx/l*v*DT,z:p.z+dz/l*v*DT}
    if (!sheltered(d.now,d.beat,p.x,p.z) && live().some(m => Math.hypot(m.march.position.x-to.x,m.march.position.z-to.z) < 10 && Math.hypot(m.march.position.x-p.x,m.march.position.z-p.z) > Math.hypot(m.march.position.x-to.x,m.march.position.z-to.z))) return
    c.velocity.set(dx/l*v,0,dz/l*v); p.x = to.x; p.z = to.z
    c.low = {stance:1}
  }
  step()
  return {d,log,list,patrols,live,step,sneak,kill:m => { m.dead = true; m.home.killed(m) },run(secs, on = () => {}) { for (let t = 0; t < secs && d.beat?.kind === 'hide'; t += DT) { on(t); step() } }}
}

test('from door to door while they go by: unseen, alone or five together, in about a minute and a half, and no more men than there were', () => {
  for (const beat of [of(0),of(0,true),of(1),of(1,true)]) for (const many of [1,5]) {
    const s = street(beat,{many,at:many > 1 ? {x:HEAD[0]-10,z:HEAD[1]+9} : undefined}), kept = new Set()
    let t = 0
    for (; t < 200 && s.d.beat.kind === 'hide'; t += DT) { s.list.forEach(s.sneak); s.step(); kept.add(s.d.now.save?.spot.position[2]); assert.ok(!s.patrols.engaged,'seen at '+t.toFixed(0)) }
    assert.equal(s.d.now.at,1,'done')
    assert.ok(t > beat.spots.length*12 && t < beat.spots.length*36,t.toFixed(0)+' s')
    assert.ok(!s.d.now.broken['on-ao'] && s.log.most <= 8 && (many > 1 || s.log.most === 5),s.log.most+'')
    // Every line of every door has been heard, and each door is a new start.
    for (const {lines} of beat.spots) for (const [,text] of lines) assert.ok(s.log.heard.includes(text),text)
    assert.ok(beat.spots.every(o => kept.has(o.on[1])))
  }
})
test('he need never wait long for them: each time they are by within half a minute of his knock', () => {
  const s = street(of(0))
  let open = 0, most = 0
  for (let t = 0; t < 200 && s.d.beat.kind === 'hide'; t += DT) { s.list.forEach(s.sneak); s.step(); open = s.d.now.door ? open+DT : 0; most = Math.max(most,open) }
  assert.ok(most > 4 && most < 24,most.toFixed(1))
})
test('one of them who is caught on something keeps nobody in there for ever', () => {
  const s = street(of(0))
  let shut = 0, most = 0
  for (let t = 0; t < 150 && s.d.beat.kind === 'hide' && !s.d.now.broken['tron-vong-2']; t += DT) {
    s.list.forEach(s.sneak)
    // Whatever he does, the last of them gets no further than the second door.
    const m = s.live().at(-1)
    if (m && s.d.now.broken['tron-vong-1'] && m.march.position.z < -80) m.march.position.z = -80
    s.step(); shut = s.d.now.door ? shut+DT : 0; most = Math.max(most,shut)
  }
  assert.ok(s.d.now.broken['tron-vong-2'] && most > 20 && most < 45,most.toFixed(0))
})
test('who stands in the open street as they come is seen; the doors shut; shaken off he may knock again', () => {
  const s = street(of(0),{at:{x:-185.1,z:-131}})
  s.run(60,() => {})
  // He has stood there and done nothing: so near they find him, or he has knocked by it.
  assert.ok(s.patrols.engaged)
  assert.ok(s.d.now.hunted && !s.d.now.door)
  assert.equal(seek({story:{beat:s.d.beat,now:s.d.now,place:s.d.place,chapter:eight},battle:{state:'calm',camps:{list:[]}},p:s.list[0].position}),null)
  // Off round the corner, where none of them sees him.
  const p = s.list[0].position
  p.set(-260,0,-131)
  for (const m of s.live()) m.seen = false
  s.run(45)
  assert.ok(!s.d.now.hunted && !s.patrols.engaged)
  for (const m of s.live()) m.seen = true
  p.set(-196,0,-128)
  s.run(200,() => s.list.forEach(s.sneak))
  assert.equal(s.d.now.at,1)
})
test('while one of them knocks the next may be seen; and behind the door neither is, nor heard', () => {
  const b = of(0), now = {broken:{},door:'vong-1',hunted:false}, [x,z] = b.spots[0].on
  assert.ok(sheltered(now,b,x,z) && sheltered(now,b,x-1,z+1) && !sheltered(now,b,x-IN-.1,z))
  assert.ok(!sheltered({...now,hunted:true},b,x,z) && !sheltered({...now,door:null},b,x,z) && !sheltered(now,{kind:'go'},x,z))
  // Room for all five about it.
  assert.ok(IN >= 1.8)
  // He looks out over the street, from before the wall.
  for (const d of DOORS.filter(d => d.id)) { const e = eyeAt(d); assert.ok(e.x < d.x-.2 && e.x > d.x-.5 && e.z === d.z || Math.abs(e.z-d.z) < 1e-9); assert.ok(-Math.sin(e.yaw) < -.99) }
})
test('those down, it is over at once, and the last team comes; else that is passed over', () => {
  const s = street(of(0))
  s.run(4)
  s.live().forEach(s.kill)
  s.step(); s.step()
  assert.deepEqual([s.d.now.at,s.d.now.broken['on-ao']],[1,1])
  const after = eight.beats.slice(eight.beats.indexOf(hides.at(-1))+1)
  assert.ok(after.filter(b => b.kind === 'fight').every(b => b.loud === 'on-ao' && b.save && b.force))
  assert.deepEqual(after.filter(b => b.kind === 'go').map(b => [b.unless,b.loud]),[['on-ao',undefined],[undefined,'on-ao']])
})
test('fallen, he is at the last door he hid behind, with those before it done, and they come again', () => {
  const s = street(of(0))
  for (let t = 0; t < 200 && s.d.now.broken['tron-vong-2'] !== 1; t += DT) { s.list.forEach(s.sneak); s.step() }
  const z = s.d.now.save.spot.position[2]
  assert.ok(Math.abs(z-RINGS[1].on[1]) < 2)
  s.patrols.reset(false,true)
  s.d.back(1,true)
  assert.deepEqual([s.d.beat.kind,unwiped(s.d.beat,s.d.now).map(o => o.door),s.d.now.door],['hide',['vong-3','vong-4'],null])
  s.list[0].position.set(RINGS[1].on[0],0,z)
  s.run(200,() => s.list.forEach(s.sneak))
  assert.equal(s.d.now.at,1)
})
test('with nobody to wait for, an open door will do: it can always be gone on from', () => {
  const s = street(of(0),{bodies:0})
  s.run(120,() => s.list.forEach(s.sneak))
  assert.equal(s.d.now.at,1)
})
test('he took too long over the rings: fewer of them open, and he is told so; it is not forgotten after a fall', () => {
  const rings = eight.beats.filter(b => b.kind === 'wipe' && b.lapse)
  assert.ok(rings.length === 2 && rings.every(b => b.lapse === 'cham' && !b.fail))
  const d = createDirector({beats:[rings[0],...hides]},{pick:b => ({x:b.on[0],y:0,z:b.on[1]}),spot:() => null,fight() {},won:() => true,progress:() => ({}),run:of => of ?? {seed:1,rolls:{night:rings[0].roll[1],out:0}}},() => .5)
  for (let t = 0; t < 400 && !d.now.late; t += .5) d.step(.5,[{x:0,z:0}])
  assert.ok(d.now.late && d.now.broken.cham)
  d.back(1,true)
  assert.ok(d.now.broken.cham)
  for (let t = 0; t < 60; t += .1) { const s = unwiped(d.beat,d.now)[0]; if (d.beat.kind === 'hide') break; d.step(.1,[{x:s?.on[0] ?? 0,z:s?.on[1] ?? 0}]) }
  assert.deepEqual([d.beat.kind,d.beat.spots.map(o => o.door)],['hide',['vong-1','vong-3']])
  assert.match(d.beat.lines[0][1],/xóa chậm/)
})
test('for every way the dice and the ledger have it there is one such task, and fewer men in it for him who paid', () => {
  for (const book of ['read','lost',null]) for (const roll of [0,1]) for (const deal of ['real','fake','refused',null]) for (const cham of [false,true]) {
    const all = hides.filter(b => b.roll[1] === roll && met(b.when,{book,deal}) && (b.loud ? cham : !cham))
    assert.equal(all.length,1)
    assert.deepEqual([all[0].size,!!all[0].flares,all[0].spots.length],[deal === 'real' ? 4 : book === 'lost' ? 6 : 5,roll === 1,cham ? 2 : 4])
  }
  assert.ok(hides.every(b => b.save && !b.limit && !b.fail && !b.facts && !b.force && b.goal && /trốn/.test(b.goal)))
})
test('where they turn is far from both doors, on open ground', () => {
  const near = SITES.flatMap(s => solids([s]))
  for (const ids of [['vong-1','vong-2','vong-3','vong-4'],['vong-1','vong-3']]) {
    const {legs} = lane(ids)
    for (const [k,l] of legs.entries()) {
      assert.ok(Math.abs(l.from-l.on[1]) >= 30 && Math.sign(l.on[1]-l.from) === l.way)
      if (k) assert.ok(Math.abs(l.from-legs[k-1].on[1]) >= 4)
      assert.ok(near.every(s => gap(s,-193,l.from) > .5))
    }
  }
})
test('a light under the door whose turn it is, and behind the open one; still one mesh', () => {
  const c = {u:{night:{value:1},sun:{value:new T.Vector3(0,1,0)}},scene:new T.Scene(),camera:new T.PerspectiveCamera()}, chalk = createChalk(c,DOORS), b = of(0), now = {broken:{},hands:{},door:null,hunted:false}
  assert.equal(c.scene.children.length,1)
  const lit = () => chalk.ajar.value.slice(0,4)
  chalk.step(now,{kind:'go'}); assert.deepEqual(lit(),[0,0,0,0])
  chalk.step(now,b); assert.deepEqual(lit(),[.5,0,0,0])
  chalk.step({...now,door:'vong-1'},b); assert.deepEqual(lit(),[1,0,0,0])
  chalk.step({...now,hunted:true},b); assert.deepEqual(lit(),[0,0,0,0])
  chalk.step({...now,broken:{'tron-vong-1':1}},b); assert.deepEqual(lit(),[0,.5,0,0])
})

test('what Khôi has kept: a task of its own with nobody about, three things in any order, and what he says is said at each', () => {
  const k = nine.beats.findIndex(b => b.spots === undefined ? false : b.spots.some(s => s.id === 'mu-ten')), b = nine.beats[k]
  assert.ok(b.kind === 'wipe' && b.save && b.goal && b.spots.length === 3)
  for (const no of ['force','limit','patrol','visit','sides','captors','fail','facts','roll','when','stake']) assert.ok(!b[no],no)
  // After the box, before her voice.
  assert.ok(nine.beats.findIndex(b => b.kind === 'solve') < k && nine.beats.findIndex(b => b.place === 'mic') > k)
  for (const order of [[0,1,2],[2,0,1]]) {
    const heard = [], d = createDirector({beats:[b,{kind:'talk',lines:[['Cắt','x']]}]},{pick:b => ({x:b.on[0],y:0,z:b.on[1]}),spot:() => null,fight() {},won:() => true,progress:() => ({})})
    let at = 0, t = 0
    for (; t < 200 && d.now.at < 1; t += .1) {
      while (at < 3 && d.now.broken[b.spots[order[at]].id]) at++
      const s = b.spots[order[Math.min(at,2)]]
      d.step(.1,[{x:s.on[0],z:s.on[1]}])
      if (d.now.line?.text && heard.at(-1) !== d.now.line.text) heard.push(d.now.line.text)
    }
    assert.equal(d.now.at,1)
    assert.ok(t > 24,t+'')
    for (const want of [/Bốn mươi cái mũ/,/bốn mươi lính của tôi không về/,/Điện chỉ đủ một nơi/,/Có ai hỏi đâu/]) assert.equal(heard.filter(l => want.test(l)).length,1,want+'')
    // What the rest hangs on comes last, whichever he looks at last.
    assert.match(heard.at(-2)+heard.at(-1),/Có ai hỏi đâu/)
  }
  // Each of them said nowhere else in the chapter, and who pays not at all.
  const all = nine.beats.flatMap(b => [...b.lines ?? [],...b.kind === 'wipe' ? b.last ?? [] : [],...(b.spots ?? []).flatMap(s => s.lines ?? [])]).map(l => l[1] ?? '')
  for (const want of [/bốn mươi lính của tôi không về/,/Điện chỉ đủ một nơi/,/Có ai hỏi đâu/]) assert.equal(all.filter(l => want.test(l)).length,1)
  assert.ok(!all.some(l => /chỉ Hoàn Cầu nuôi/.test(l)))
})
test('nothing is laid any more in the street where he hides', () => {
  const spots = eight.beats.filter(b => b.kind === 'hide').flatMap(b => b.spots), first = eight.beats.findIndex(b => b.kind === 'hide')
  for (const zone of ZONES[8]) if (lastOf(eight.beats,zone.till) >= first) for (const t of [...zone.spots,...zone.more]) for (const s of spots) assert.ok(Math.hypot(t.x-s.on[0],t.z-s.on[1]) > 20,zone.name)
  assert.ok(lastOf(eight.beats,ZONES[8].find(z => z.name === 'doors').till) < first)
})
test('the three things stand free in the inner yard, some way from each other', () => {
  const own = solids([HQ])
  for (const [n,{at,on}] of KEPSAKES.entries()) {
    assert.ok(own.every(s => gap(s,on[0],on[1]) > .4) && own.every(s => gap(s,at[0],at[1]) > .25),n+'')
    assert.ok(Math.hypot(at[0]-on[0],at[1]-on[1]) < 1.5)
    // The lawns to both sides have kerbs too high to walk up.
    assert.ok(on[0] > -716.5 && on[0] < -695.5 && at[0] > -716.5 && at[0] < -695.5,n+' on the paving')
    for (const o of KEPSAKES.slice(n+1)) assert.ok(Math.hypot(o.on[0]-on[0],o.on[1]-on[1]) > 20)
  }
})
test('no line of either is long, and nobody says more than three on end', () => {
  for (const c of [eight,nine]) for (const b of c.beats) for (const s of b.spots ?? []) for (const [,text] of spoken(s.lines ?? [],{})) assert.ok(text.length < 90,text)
})
