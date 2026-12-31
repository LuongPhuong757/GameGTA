// That no task is over in a moment: further teams while a fight is young
// (../src/soldier/battle.js), those who come to win back what was done too soon
// and what goes on under one clock (../src/soldier/story/director.js), and the
// chapters as they are written (../tools/soldier/lengths.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {aboutOf} from '../src/soldier/growth.js'
import {Vector3} from 'three'
import {createBattle} from '../src/soldier/battle.js'
import {LEAST,REST,ROOM,SOON,createDirector,goalOf,lasts,leastOf,mopping,plain} from '../src/soldier/story/director.js'
import {chapters} from '../src/soldier/story/chapters.js'
import {WARN} from '../src/soldier/hunt.js'
import {lengths} from '../tools/soldier/lengths.mjs'

// A fight without a city, against one who fells every man the moment he comes.
function slaughter(force, players = 1, slow = 0) {
  const men = [], sides = [], most = {n:0}, position = new Vector3()
  let turn = 0, spot = null, t = 0
  const up = () => men.filter(m => !m.dead).length
  const foes = {men,clear() { men.length = 0 },strayed:() => 0,get hunters() { return up() },gate:() => { const a = turn++*.7; return spot = {x:60*Math.cos(a),z:60*Math.sin(a)} },
    enlist(at) { const m = {on:true,dead:false,since:t,bearing:0,range:10,floor:0,march:{position:new Vector3(at.x,0,at.z)}}; men.push(m); sides.push([t,at.x,at.z]); return m },step() {}}
  const ground = {ready:true,reset() {},step() {},settle:(x,z) => [Math.floor(x),Math.floor(z)],open:() => false,height:() => 0}
  const crew = {list:Array.from({length:players},(_,k) => ({position,out:k === 1})),up() { return this.list },off:(x,z) => Math.hypot(x,z),nearest() { return this.list[0] }}
  const battle = createBattle({ctx:{camera:{}},motor:{position},lens:{kick() {}},foes,ground,kits:{list:[],add() {},clear() {},step:() => false},player:{down:false},crew,say() {},story:true})
  battle.call(force)
  for (; t < 900 && battle.state !== 'calm'; t += .05) {
    battle.step(t,.05,{x:1})
    most.n = Math.max(most.n,up())
    for (const m of men) if (!m.dead && t-m.since >= slow) { m.dead = true; battle.hit({part:'body',man:m},true) }
  }
  return {time:t,men:men.length,most:most.n,sides,battle}
}

test('however good he is, a fight lasts its two minutes, and one that is older ends with its last man', () => {
  for (const players of [1,2,4]) for (const seed of [1,2,3]) {
    const f = slaughter({waves:1,team:players > 1 ? 8 : 4,shooters:2,skill:1,seed,least:LEAST},players)
    assert.ok(f.time >= LEAST-WARN-1 && f.time < LEAST*WARN,`${f.time.toFixed(0)} s`)
    assert.ok(f.most <= 8 && f.battle.extra >= 3)
  }
  // Slow about it he gets fewer of them, and nobody new once it is late.
  const quick = slaughter({waves:1,team:4,shooters:2,skill:1,seed:1,least:LEAST}), slow = slaughter({waves:1,team:4,shooters:2,skill:1,seed:1,least:LEAST},1,30)
  assert.ok(slow.battle.extra < quick.battle.extra)
  assert.ok(slow.sides.every(([t]) => t < LEAST+1))
  const old = slaughter({waves:3,team:4,shooters:2,skill:1,seed:1,least:LEAST},1,60)
  assert.deepEqual([old.men,old.battle.extra],[12,0])
  // Without it, as it was.
  assert.equal(slaughter({waves:1,team:4,shooters:2,skill:1}).men,4)
})

test('a plain fight is over after a minute, one of them past help or not: the teams the chapter calls for, and no more to fill the time', () => {
  for (const players of [1,3,5]) for (const seed of [1,2,3]) {
    const f = slaughter({waves:1,team:players > 1 ? 8 : 4,shooters:2,skill:1,seed,least:SOON},players)
    assert.ok(f.time >= SOON-WARN-1 && f.time < SOON+2*WARN,`${f.time.toFixed(0)} s`)
    // Never more at once than there are to be.
    assert.ok(f.most <= aboutOf(players),f.most+' at once')
  }
  // Three waves of the chapter's own all come, however well he does.
  const three = slaughter({waves:3,team:4,shooters:2,skill:1,seed:1,least:SOON},1,30)
  assert.deepEqual([three.men,three.battle.extra],[12,0])
})

test('those who come besides are the same for the same fight', () => {
  const run = seed => slaughter({waves:1,team:4,shooters:2,skill:1,roles:['rush','bomber','medic'],seed,least:LEAST}).men
  assert.equal(run(5),run(5))
  assert.ok(new Set([1,2,3,4,5,6].map(run)).size > 1)
})

// The director alone: `state` says what the world does.
function stage(beats) {
  const calls = [], state = {fighting:false}, squad = [{x:0,z:0,down:false}]
  const d = createDirector({beats},{pick:b => ({x:b.at0 ?? 0,y:0,z:0}),fight(f) { calls.push(f); state.fighting = true },won:() => !state.fighting,ease() { state.fighting = false; state.eased = true },enough() { state.enough = (state.enough ?? 0)+1 },progress:() => ({beaten:0,share:0}),spot:() => ({position:[squad[0].x,0,0],yaw:0}),cleared:() => !!state.clear,late() { state.late = true },run:of => of ?? {seed:3,rolls:{}}})
  return {d,calls,state,squad,run(s) { for (let t = 0; t < s-1e-6; t += .1) d.step(.1,squad) }}
}

test('done too soon the enemy comes to win it back, under the same clock; one who falls in that begins there', () => {
  const beats = () => [{kind:'clear',save:true,limit:200,place:'a',goal:'a',facts:{done:1},wake:{goal:'b',lines:[['Vy','c']],force:{waves:1,shooters:1,skill:1}}},{kind:'talk',lines:[['Vy','x']]}]
  const s = stage(beats()), {d,state} = s
  s.run(30)
  assert.equal(s.calls.length,0)
  state.clear = true
  s.run(1)
  assert.ok(d.beat.kind === 'fight' && d.beat.goal === 'b' && d.now.at === 0 && !d.now.facts.done)
  assert.ok(Math.abs(s.calls[0].least-(LEAST-30)) < 1)
  assert.ok(d.now.limit < 221 && d.now.limit > 200,'the time goes on')
  s.run(20)
  d.back(1,true)
  assert.ok(d.beat.goal === 'b' && s.calls.length === 2 && Math.abs(s.calls[1].least-s.calls[0].least) < 1 && s.calls[1].seed === s.calls[0].seed)
  state.fighting = false
  s.run(1)
  assert.ok(d.now.at === 1 && d.now.facts.done === 1)
  // Two minutes gone, no one comes.
  const late = stage(beats())
  late.run(LEAST)
  late.state.clear = true
  late.run(1)
  assert.ok(late.d.now.at === 1 && !late.calls.length)
})
test('nobody comes while those who ran away are still about, and it never waits for them for ever', () => {
  const beats = () => [{kind:'clear',place:'a',goal:'a',wake:{goal:'b',force:{waves:1,shooters:1,skill:1}}},{kind:'talk',lines:[['Vy','x']]}]
  const s = stage(beats()); s.state.clear = true; s.d.now.astir = true
  s.run(40)
  assert.ok(!s.calls.length && s.d.now.at === 0 && s.d.beat.goal === 'a')
  s.d.now.astir = false; s.run(1)
  assert.ok(s.calls.length === 1 && s.d.beat.goal === 'b')
  const long = stage(beats()); long.state.clear = true; long.d.now.astir = true
  long.run(LEAST)
  assert.ok(long.d.now.at > 0 && !long.calls.length)
})

test('once the thing is done and only men are left the goal says so, no more of them come and the clock stands', () => {
  const force = {waves:2,shooters:1,skill:1}, s = stage([{kind:'break',save:true,limit:150,what:['p','q'],goal:'a',force},{kind:'talk',lines:[['Vy','x']]}]), {d,state} = s
  s.run(10)
  d.now.broken.p = 1
  s.run(1)
  assert.deepEqual([goalOf(d.beat,d.now),state.enough],['a',undefined])
  d.now.broken.q = 1
  s.run(1)
  const left = d.now.limit
  s.run(300)
  assert.deepEqual([d.now.at,goalOf(d.beat,d.now),state.enough,d.now.limit,d.now.late],[0,REST,1,left,false])
  // Whoever falls among them has only them to put down, and hears it again.
  d.back(1,true)
  s.run(1)
  assert.deepEqual([mopping(d.beat,d.now),state.enough],[true,2])
  state.fighting = false
  s.run(.2)
  assert.equal(d.now.at,1)
  // Where he is to go on at once its men are nobody's.
  const free = stage([{kind:'break',free:true,what:'p',goal:'a',force},{kind:'talk',lines:[['Vy','x']]}])
  free.run(1)
  assert.equal(free.calls[0].least,undefined)
  free.d.now.broken.p = 1
  free.run(.1)
  assert.deepEqual([free.d.now.at,free.state.eased],[1,true])
})

test('told that there is nothing left to come for, no team sets out any more', () => {
  const till = (force, when) => {
    const men = [], position = new Vector3(), foes = {men,clear() { men.length = 0 },strayed:() => 0,get hunters() { return men.filter(m => !m.dead).length },gate:() => ({x:60,z:0}),
      enlist(at) { const m = {on:true,dead:false,bearing:0,range:10,floor:0,march:{position:new Vector3(at.x,0,at.z)}}; men.push(m); return m },step() {}}
    const crew = {list:[{position}],up() { return this.list },off:(x,z) => Math.hypot(x,z),nearest() { return this.list[0] }}
    const battle = createBattle({ctx:{camera:{}},motor:{position},lens:{kick() {}},foes,ground:{ready:true,reset() {},step() {},settle:(x,z) => [Math.floor(x),Math.floor(z)],open:() => false,height:() => 0},kits:{list:[],add() {},clear() {},step:() => false},player:{down:false},crew,say() {},story:true})
    battle.call(force)
    let t = 0, said = false
    for (; t < 400 && battle.state !== 'calm'; t += .05) {
      if (!said && when(battle,t,men)) { said = true; battle.enough() }
      battle.step(t,.05,{x:1})
      if (t%8 < .05) { const m = men.find(m => !m.dead); if (m) { m.dead = true; battle.hit({part:'body',man:m},true) } }
    }
    return {n:men.length,t}
  }
  const force = {waves:2,team:4,shooters:2,skill:1,seed:1,least:LEAST}
  assert.equal(till(force,() => true).n,0,'before anyone is on his way')
  assert.equal(till(force,(b,t,men) => men.length > 1).n,4,'those who are there and theirs')
  const two = till(force,(b,t) => b.state === 'gap' && b.raid)
  assert.equal(two.n,8,'and those already said to come')
  assert.ok(till(force,() => false).n > 8)
})

test('beats under one clock are one task: how long the first took counts for the next', () => {
  const s = stage([{kind:'go',save:true,limit:200,place:'a',at0:50,goal:'a'},{kind:'fight',save:true,timed:true,goal:'b',force:{waves:1,shooters:1,skill:1}},{kind:'fight',goal:'c',force:{waves:1,shooters:1,skill:1}}])
  s.run(20)
  s.squad[0].x = 50
  s.run(1)
  assert.ok(Math.abs(s.calls[0].least-(SOON-20)) < 1)
  assert.equal(s.d.now.save.at,0,'no start of its own')
  s.state.fighting = false
  s.run(1)
  assert.equal(s.calls[1].least,SOON)
})

test('nobody sets out so late that the time could not be kept; and a beat may ask for less, or none', () => {
  const s = stage([{kind:'fight',limit:72,goal:'a',force:{waves:1,shooters:1,skill:1}}])
  s.run(1)
  assert.equal(s.calls[0].least,90-ROOM)
  const force = {waves:1,shooters:1,skill:1}
  assert.deepEqual([{kind:'fight',force},{kind:'fight',force,least:0},{kind:'go',force},{kind:'go',force,least:60},{kind:'break',force},{kind:'solve',force}].map(b => leastOf(b)),[SOON,0,0,60,LEAST,40])
})

test('the sooner end is for a plain fight alone, and what went before under one clock counts', () => {
  const force = {waves:1,shooters:1,skill:1}, s = stage([{kind:'fight',goal:'a',force},{kind:'break',what:'p',goal:'b',force},{kind:'fight',goal:'c',force,least:90},{kind:'clear',place:'a',goal:'d',wake:{goal:'e',force}},
    {kind:'go',place:'far',at0:50,goal:'f'},{kind:'fight',timed:true,goal:'g',force}]), {d,state,calls} = s
  s.run(1)
  assert.equal(Math.round(calls[0].least),SOON)
  state.fighting = false; s.run(.2)
  assert.equal(calls[1].least,LEAST)
  d.now.broken.p = 1; state.fighting = false; s.run(.2)
  assert.equal(calls[2].least,90)
  state.fighting = false; state.clear = true; s.run(.3)
  assert.equal(d.beat.goal,'e')
  assert.ok(calls[3].least > LEAST-5,'those who come to win it back keep the old rule')
  state.fighting = false; s.run(20)
  s.squad[0].x = 50; s.run(.2)
  assert.equal(d.beat.goal,'g')
  assert.ok(Math.abs(calls[4].least-(SOON-20)) < 1.5,JSON.stringify(calls[4]))
  assert.deepEqual([{kind:'fight'},{kind:'fight',least:0},{kind:'hold'},{kind:'solve'}].map(plain),[true,false,false,false])
})

test('the chapters: no task but a thing blown up much under two minutes, or a plain fight under one, no time limit under 150 s, and all of it can be done in time', () => {
  for (const n of [1,3,4,5,6,7,8,9,10]) {
    // But for the first stage of all, which is to be short (below).
    const rows = lengths(n), from = n === 1 ? chapters.find(c => c.number === 1).beats.findIndex(b => b.kind === 'choose') : 0
    for (const {k,b,task,tight,least} of rows) {
      // What is blown up is done with, however soon; its men are only those who are there.
      if (k >= from) assert.ok(task >= (b.kind === 'break' && b.force ? 30 : least*.9),`chapter ${n}, ${k} ${b.goal}: ${task.toFixed(0)} s`)
      assert.ok(tight >= 25,`chapter ${n}, ${k} ${b.goal}: ${tight.toFixed(0)} s to spare`)
    }
    for (const b of chapters.find(c => c.number === n).beats) {
      if (b.limit) assert.ok([b.limit].flat()[0] >= 150,`chapter ${n} ${b.goal}`)
      for (const [,line] of b.wake?.lines ?? []) assert.ok(line.length < 110,line)
      if (b.wake) assert.ok(b.wake.goal && b.wake.force.waves === 1)
    }
  }
})

test('chapter 1: the first great choice comes in some five minutes, and nobody stands and listens for much more than twenty seconds', () => {
  const {beats} = chapters.find(c => c.number === 1), choice = beats.findIndex(b => b.kind === 'choose'), rows = lengths(1).filter(r => r.k < choice), met_ = b => k => !b.roll || b.roll[1] === k
  const talk = b => (b.lines ?? []).filter(l => l[2]?.many !== 'yes').reduce((n,l) => n+lasts(l[0],l[1],l[3]),0)
  for (const found of [0,1]) {
    const tasks = rows.filter(r => met_(r.b)(found)).reduce((n,r) => n+r.task,0), words = beats.slice(0,choice).filter(b => b.kind === 'talk' && met_(b)(found)).reduce((n,b) => n+talk(b),0)
    assert.ok(tasks+words > 200 && tasks+words < 330,found+': '+(tasks+words).toFixed(0)+' s')
  }
  // Someone comes by before half a minute is over.
  const task = beats.findIndex(b => b.goal)
  assert.ok(beats.slice(0,task).reduce((n,b) => n+talk(b),0) < 25 && beats[0].visit.name === beats[task].visit.name && beats[1].visit === beats[task].visit)
})

test('what is lost is lost: the story goes on without it, and one who falls after it does not get it back', () => {
  const stake = {name:'x',won:'y',lost:'z',later:'2'}, over = {kind:'talk',mark:'end',lines:[['Vy','e']]}
  const s = stage([{kind:'go',save:true,limit:100,place:'far',at0:900,stake,facts:{a:'saved'},fail:{facts:{a:'lost'},sets:'gate',to:'on',lines:[['Vy','m']]}},
    {kind:'use',timed:true,place:'far',time:3},{kind:'break',what:'gate',unless:'gate'},{kind:'go',mark:'on',place:'far',at0:900,lines:[]},over]), {d} = s
  s.run(.2)
  assert.equal(d.now.stake,0)
  s.run(130)
  assert.deepEqual([d.now.at,d.now.facts.a,d.now.log,d.now.stake,d.now.late,d.now.broken.gate],[3,'lost',[{at:0,well:false}],null,false,1])
  s.run(5)
  d.back(1,true)
  assert.deepEqual([d.now.at,d.now.facts.a,d.now.log.length],[3,'lost',1])
})
test('a task goes on under its clock, is won with the last of it, and is open again for one who falls in it', () => {
  const stake = {name:'x',won:'y',lost:'z'}, s = stage([{kind:'go',save:true,limit:100,place:'a',stake,fail:{}},{kind:'use',timed:true,place:'a',time:3,fail:{facts:{b:'lost'}}},{kind:'use',save:true,place:'a',time:30}]), {d} = s
  s.run(1)
  assert.deepEqual([d.now.at,d.now.stake,d.now.log.length],[1,0,0])
  d.back(1,true)
  s.run(1)
  assert.deepEqual([d.now.at,d.now.stake],[1,0])
  s.run(5)
  assert.deepEqual([d.now.at,d.now.stake,d.now.log],[2,null,[{at:0,well:true}]])
  s.run(1)
  d.back(1,true)
  assert.deepEqual(d.now.log,[{at:0,well:true}])
})

// Only a riddle can be lost with the story going on; all else is done over.
test('nothing but a riddle has a way on for who fails, or a stake', async () => {
  for (const name of ['one','two','three','four','five','six','seven','eight','nine','ten']) {
    const {beats} = (await import(`../src/soldier/story/${name}.js`))[name]
    for (const b of beats) if (b.fail || b.stake) assert.equal(b.kind,'solve',name+': '+b.goal)
  }
})
