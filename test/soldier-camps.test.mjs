import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {SITES,out,solids,stations,within} from '../src/soldier/posts.js'
import {CHIEF,SIZE,again,ask,begin,over,tend,things} from '../src/soldier/tasks.js'
import {CAMP} from '../src/soldier/story/eiffel.js'
import {createCamps} from '../src/soldier/camps.js'
import {HELD,LULL,TEAM} from '../src/soldier/growth.js'
import {createPlan} from '../src/soldier/plan.js'
import {createGround} from '../src/soldier/ground.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'

const shapes = solids(), geo = geometry({shapes},new Vector3()), feet = body(geo)
function setting() {
  const told = [], men = [], position = new Vector3(32,-19.18,22)
  const foes = {men,MOST:8,following:false,get hunters() { return men.filter(m => m.on && !m.dead && !m.home).length },
    enlist({x,z},skill,more) { const m = {name:men.length,on:true,dead:false,known:1,place:new Vector3(x,0,z),aware:0,away:99,march:{position:new Vector3(x,-19.2,z)},...more}; men.push(m); return m },
    dismiss(m) { m.on = false }}
  const ctx = {shapes,scene:{add() {}},u:{night:{value:0},sun:{value:new Vector3(0,1,0)}}}
  const camps = createCamps(ctx,{motor:{geo,feet,position},foes,ground:{},on:(name,c,more) => told.push(typeof more === 'string' ? name+c.id+':'+more : name+c.id)})
  const run = (s,down = false) => { for (let t = 0; t < s; t += .05) camps.step(.05,down) }
  const slay = m => { m.dead = true; camps.killed(m) }
  return {camps,men,position,told,run,slay}
}

test('a way leads out of every post to the player', () => {
  const plan = createPlan(geo,feet,{x:0,z:-20},220)
  while (!plan.ready) plan.step(4000)
  for (const s of SITES) {
    const gate = out(s,...s.gate), way = plan.route(gate.x,gate.z,32,22)
    assert.ok(way,s.name)
    assert.ok(Math.hypot(way.at(-2)-32,way.at(-1)-22) < 3)
    const start = out(s,0,1.7)
    assert.ok(feet.below(start.x,-19.1,start.z,.5,.3) <= -19.15 || plan.open(start.x,start.z),s.name)
  }
})

test('each post is larger than the last, and clear where it must be', () => {
  for (const [k,s] of SITES.entries()) {
    const men = stations(s)
    if (k) assert.ok(s.w*s.d > 1.4*SITES[k-1].w*SITES[k-1].d && s.men > SITES[k-1].men && men.length > stations(SITES[k-1]).length && s.teams.length > SITES[k-1].teams.length)
    assert.ok(s.teams.every(t => t.length <= 3))
    assert.ok(s.lamps.length <= 8)
    const clear = (x,z,r) => { const p = out(s,x,z); return !geo.query(p.x-r,p.z-r,p.x+r,p.z+r,[],-19.1,-17).some(o => geo.overlap(o,p.x,p.z,r)) }
    assert.ok(clear(4.2,-1.7,.4),s.name+' crates')
    assert.ok(clear(0,1.7,.4),s.name+' heart')
    for (const [x,z,high] of men) if (high) assert.ok(s.towers.some(t => t[0] === x && t[1] === z),s.name+' tower '+x); else assert.ok(clear(x,z,.4),s.name+' guard '+x+' '+z)
    for (const o of solids([s])) assert.ok(within(s,o.x,o.z,.6),s.name+' reaches out at '+o.x+' '+o.z)
  }
})

test('from the gate of a post every guard and its heart can be walked to', () => {
  const ground = createGround(geo,feet)
  for (const s of SITES) {
    // By each thing that is worked at, on some side of it, one can stand.
    const by = things(s).map(o => [[0,1.1],[0,-1.1],[1.5,0],[-1.5,0]].map(([a,b]) => [o.x+a,o.z+b]).find(([x,z]) => { const p = out(s,x,z); return !geo.query(p.x-.4,p.z-.4,p.x+.4,p.z+.4,[],-19.1,-17).some(w => geo.overlap(w,p.x,p.z,.4)) }))
    assert.ok(by.every(Boolean),s.name+' works')
    const spots = [[4.2,-1.7],s.core ?? [0,1.7],...by,...stations(s).filter(p => !p[2])]
    let at = s.gate
    // From one to the next, those furthest out first.
    for (const next of spots.sort((a,b) => b[1]-a[1])) {
      const p = out(s,...at), q = out(s,...next)
      ground.reset()
      for (let n = 0; n < 500; n++) ground.step(new Vector3((p.x+q.x)/2,0,(p.z+q.z)/2))
      assert.ok(ground.route(p.x,p.z,q.x,q.z,20000),s.name+' from '+at+' to '+next)
      at = next
    }
  }
})

test('a squad sets out from its post, is tracked, then comes as men', () => {
  const {camps,men,position,run} = setting()
  position.set(302,-19.18,38)
  run(40)
  const c = camps.list[3]
  assert.ok(camps.send(c,3,1))
  assert.equal(camps.marching,3)
  run(.1)
  const seen = camps.marks().filter(m => m.kind === 'foe')
  assert.equal(seen.length,3)
  const gate = out(SITES[3],...SITES[3].gate)
  assert.ok(Math.hypot(seen[0].x-gate.x,seen[0].z-gate.z) < 9)
  run(90)
  assert.equal(camps.marching,0)
  const squad = men.filter(m => !m.home)
  assert.equal(squad.length,3)
  assert.ok(squad.every(m => m.trail.length && m.camp === 'c'))
})

// All the guards of a post, team by team, with the player near enough.
function sweep({men,position,run,slay}, c) {
  const site = SITES.find(s => s.id === c.id), all = stations(site)
  for (let k = 0; k < 40 && c.guards; k++) { const p = out(site,...all.find((_,n) => !c.down.includes(n))); position.set(p.x,-19.18,p.z+3); run(LULL+1); for (const m of men.filter(m => m.on && !m.dead && m.home === c && !m.calm)) slay(m) }
  assert.equal(c.guards,0)
}
const stand = ({position}, site, [x,z]) => { const p = out(site,x,z); position.set(p.x+1,-19.18,p.z) }

test('no two posts are taken the same way, and each asks for something', () => {
  const ways = [...SITES,CAMP].map(s => s.tasks.map(t => t.kind).join())
  assert.equal(new Set(ways).size,ways.length)
  for (const s of [...SITES,CAMP]) {
    for (const o of things(s)) assert.ok(SIZE[o.kind] && within(s,out(s,o.x,o.z).x,out(s,o.x,o.z).z))
    for (const t of s.tasks) {
      if (t.kind === 'card') assert.ok(stations(s)[t.guard])
      const c = {guards:0,card:null,work:[0,0,0,0],timer:0,step:s.tasks.indexOf(t)}
      assert.ok(ask(s,c).length < 48)
    }
  }
})

test('the first post: its commander, his card, and the console', () => {
  const s = setting(), {camps,men,position,told,run,slay} = s, c = camps.list[0], site = SITES[0]
  position.set(c.x,-19.18,c.z)
  run(LULL+1)
  const chief = men.find(m => m.chief)
  assert.ok(chief.chief === CHIEF && c.chief === chief.name)
  const awake = men.filter(m => m.home === c && !m.calm)
  assert.ok(awake.length > 0 && awake.length <= TEAM)
  // Standing at the console does nothing without the card.
  stand(s,site,site.tasks[1].at[0])
  run(6)
  assert.equal(c.step,0)
  chief.march.position.set(c.x+6,-19.2,c.z+4)
  slay(chief)
  assert.deepEqual(c.card,[c.x+6,c.z+4])
  assert.ok(told.includes('chieft'))
  run(1)
  assert.equal(c.chief,-1)
  position.set(c.x+6,-19.18,c.z+3)
  run(.2)
  assert.ok(c.step === 1 && !c.card)
  stand(s,site,site.tasks[1].at[0])
  run(1.5)
  assert.ok(c.work[0] > .4 && c.work[0] < .6)
  run(2)
  assert.equal(c.step,2)
  // Not while a guard is left.
  assert.equal(c.owner,'foe')
  sweep(s,c)
  run(.2)
  assert.equal(c.owner,'mine')
  assert.ok(told.includes('takent') && told.includes('stept:card') && told.includes('stept:console'))
})

test('radios go by rounds or by a blast; what was shot at a follower is told', () => {
  const s = setting(), {camps,told} = s, c = camps.list[1], site = SITES[1], [one,two] = site.tasks[0].at.map(([x,z]) => out(site,x,z))
  assert.equal(camps.hit(new Vector3(one.x+4,-18.4,one.z)),false)
  const at = new Vector3(one.x,-18.4,one.z)
  for (let k = 0; k < 40 && c.work[0] < 1; k++) assert.ok(camps.hit(at))
  assert.equal(c.work[0],1)
  assert.ok(told.includes('parta:radio'))
  camps.following = true
  const sent = []
  camps.told = o => sent.push(o)
  assert.ok(camps.hit(new Vector3(two.x,-18.4,two.z),2))
  camps.blast(new Vector3(two.x,-19,two.z))
  assert.ok(sent.length === 1 && sent[0].power === 2 && c.work[1] === 0)
  camps.following = false
  camps.blast(new Vector3(two.x+2,-19,two.z))
  sweep(s,c)
  s.run(.2)
  assert.equal(c.owner,'mine')
})

test('the charge gives time to get away, and is set again by those who fell', () => {
  const s = setting(), {camps,told,run} = s, c = camps.list[2], site = SITES[2], [t] = site.tasks
  sweep(s,c)
  stand(s,site,t.at[0])
  run(t.time+.2)
  assert.ok(told.includes('armedb') && c.timer > t.fuse-1)
  assert.equal(camps.target(c),null)
  camps.regroup()
  assert.ok(c.timer === 0 && c.work[0] === 0)
  run(t.time+.2)
  run(t.fuse-1)
  assert.ok(!told.includes('blownb'))
  run(1.5)
  assert.ok(told.includes('blownb') && c.owner === 'mine')
})

test('a breaker once thrown stays so; a flag is held to the end, and not while they come', () => {
  const s = setting(), {camps,told,run} = s, c = camps.list[3], site = SITES[3], [t] = site.tasks
  sweep(s,c)
  for (const [k,at] of t.at.entries()) { stand(s,site,at); run(t.time+.2); if (!k) { camps.regroup(); assert.equal(c.work[0],1) } }
  run(.3)
  assert.equal(c.owner,'mine')
  const d = camps.list[4], flag = SITES[4].tasks[1]
  sweep(s,d)
  s.position.set(...[d.card[0],-19.18,d.card[1]])
  run(.2)
  assert.equal(d.step,1)
  // A commander whose card they have stays down.
  camps.regroup()
  assert.equal(d.guards,0)
  camps.busy = true
  s.position.set(d.x,-19.18,d.z)
  run(flag.time+2)
  assert.ok(told.includes('rushd') && d.owner === 'foe' && d.work[0] === 1)
  camps.busy = false
  run(.2)
  assert.equal(d.owner,'mine')
  assert.equal(camps.active().length,3)
  // And the state can be sent as it is.
  assert.deepEqual(JSON.parse(JSON.stringify(camps.list)),camps.list)
  const far = setting().camps
  far.follow(JSON.parse(JSON.stringify(camps.pack())))
  assert.deepEqual(far.list.map(o => [o.owner,o.step,o.work]),camps.list.map(o => [o.owner,o.step,o.work]))
  const before = camps.list[1].men
  camps.reset(2)
  assert.equal(camps.active().length,5)
  assert.ok(camps.list[1].men > before && d.step === 0)
})

test('teams that were down stay so when he falls; one with men left is made up again', () => {
  const {camps} = setting(), b = camps.list[2]
  const spare = [...b.down], all = b.guards+spare.length, mine = b.guards
  assert.ok(mine > 9 && mine <= HELD,'more than its plan has')
  // The whole first team, those added to it too, and one of the second.
  const first = Array.from({length:all},(_,n) => n).filter(n => n < 3 || n > 8 && (n-9)%3 === 0)
  b.down = [...new Set([...first,3,...spare])]
  camps.regroup()
  assert.deepEqual([...new Set([...first,...spare])].sort((p,q) => p-q),[...b.down].sort((p,q) => p-q))
  assert.equal(b.guards,all-b.down.length)
  // A commander who fell while others of his team stood is up again, and his
  // card gone, unless they have it.
  const t = camps.list[0]
  const none = [...t.down]
  Object.assign(t,{down:[2,...none],card:[1,1]})
  camps.regroup()
  assert.ok(!t.down.includes(2) && !t.card)
  Object.assign(t,{down:[2,...none],step:1})
  camps.regroup()
  assert.ok(t.down.includes(2) && t.down.length === none.length+1)
})

test('the jammers are cut in one round, or start again', () => {
  const step = CAMP.tasks.findIndex(t => t.kind === 'jammer'), t = {...CAMP.tasks[step],at:[[40.6,40.6],[40.6,-40.6]]}, PAIR = {...CAMP,tasks:CAMP.tasks.map((o,k) => k === step ? t : o)}
  const c = {x:CAMP.x,z:CAMP.z,r:CAMP.r,guards:0}, log = [], me = {position:new Vector3()}
  begin(PAIR,c,step)
  const run = n => { for (let k = 0; k < n; k += .05) tend(PAIR,c,.05,[me],false,name => log.push(name)) }, go = k => { const p = out(CAMP,...t.at[k]); me.position.set(p.x-1,-19.2,p.z) }
  go(0); run(t.time+.1)
  assert.ok(c.timer > t.limit-1 && log.includes('rush') && log.includes('part'))
  run(t.limit)
  assert.ok(log.includes('lapse'))
  c.work.fill(0); c.timer = 0
  for (const k of t.at.keys()) if (k) { go(k-1); run(t.time+.1) }
  assert.equal(over(PAIR,c),false)
  again(PAIR,c)
  assert.ok(c.work.every(w => !w))
  for (const k of t.at.keys()) { go(k); run(t.time+.1) }
  assert.ok(over(PAIR,c))
})
test('a jammer by itself: whom it brings come as it is begun, and it needs no second', () => {
  const c = {x:CAMP.x,z:CAMP.z,r:CAMP.r,guards:0}, step = CAMP.tasks.findIndex(t => t.kind === 'jammer'), t = CAMP.tasks[step], log = [], p = out(CAMP,...t.at[0]), me = {position:new Vector3(p.x-1,-19.2,p.z)}
  assert.equal(t.at.length,1)
  begin(CAMP,c,step)
  const run = n => { for (let k = 0; k < n; k += .05) tend(CAMP,c,.05,[me],false,name => log.push(name)) }
  run(.1)
  assert.deepEqual([log,over(CAMP,c),c.rushed],[['rush'],false,true])
  assert.doesNotMatch(ask(CAMP,c),/\d/)
  run(t.time+.1)
  assert.ok(over(CAMP,c) && c.rushed && !log.includes('lapse') && !log.includes('part'))
})
