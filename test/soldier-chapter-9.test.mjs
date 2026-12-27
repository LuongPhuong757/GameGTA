import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createDirector} from '../src/soldier/story/director.js'
import {chapters,chapterOf} from '../src/soldier/story/chapters.js'
import {BREAKS,HQ,OUTPOSTS,TRACK,hq} from '../src/soldier/story/headquarters.js'
import {RELIEF} from '../src/soldier/story/nine-scene.js'
import {SITES,out,solids,stations,within} from '../src/soldier/posts.js'
import {things} from '../src/soldier/tasks.js'
import {createCamps} from '../src/soldier/camps.js'
import {createGround} from '../src/soldier/ground.js'
import {standing,ahead,seek} from '../src/soldier/guide.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'

const nine = chapterOf(9), IDS = OUTPOSTS.map(s => s.id), ALL = [HQ,...OUTPOSTS]
const shapes = solids(ALL), geo = geometry({shapes},new Vector3()), feet = body(geo)

// The chapter as the game runs it, without a picture: the posts, what ties
// them together and the story, and a player who can do anything.
function stage({told = null, tanks = {}} = {}) {
  const men = [], position = new Vector3(-588,-19.18,430), squad = [{x:-588,z:430,down:false}], calls = [], bursts = [], lamps = {}
  const foes = {men,MOST:8,following:false,get hunters() { return men.filter(m => m.on && !m.dead && !m.home).length },
    enlist({x,z},skill,more) { const m = {name:men.length,on:true,dead:false,known:1,place:new Vector3(x,0,z),aware:0,march:{position:new Vector3(x,-19.2,z)},...more}; men.push(m); return m },dismiss(m) { m.on = false }}
  const ctx = {shapes,scene:{add() {}},u:{night:{value:0},sun:{value:new Vector3(0,1,0)}},beacon:{value:{w:1}}}
  const news = [], camps = createCamps(ctx,{motor:{geo,feet,position},foes,ground:{},sites:ALL,about:nine.about,on:(name,c,more) => news.push([name,c.id,more])})
  const {light} = camps
  camps.light = (id, v) => { lamps[id] = v; light(id,v) }
  const battle = {state:'calm',call:(force,from) => { calls.push({...force,from}); battle.state = 'fight' },heard() {}}
  const crew = {list:[{}],off:(x, z) => Math.hypot(position.x-x,position.z-z)}
  const scene = nine.scene({ctx,camps,battle,foes,crew,wrecks:{burst:p => bursts.push(p.clone())},tanks})
  const director = createDirector(nine,{pick:b => b.on ? {x:b.on[0],y:-19.2,z:b.on[1]} : null,fight:battle.call,progress:() => ({beaten:0,share:0}),won:() => battle.state === 'calm',
    held:id => camps.list.find(c => c.id === id).owner === 'mine',taken:id => camps.list.find(c => c.id === id).share,quiet:() => battle.state === 'calm' && !camps.engaged,
    spot:() => ({position:position.toArray(),yaw:0})})
  if (told) director.follow(told)
  const go = (x, z) => { position.set(x,-19.18,z); Object.assign(squad[0],{x,z}) }
  const run = s => { for (let t = 0; t < s; t += .1) { camps.busy = battle.state === 'fight'; camps.step(.1,false); scene.step(.1,director.now,director); director.step(.1,squad) } }
  const camp = id => camps.list.find(c => c.id === id), site = id => ALL.find(s => s.id === id)
  const slay = c => { for (const m of men) if (m.on && !m.dead && m.home === c) { m.dead = true; camps.killed(m) } }
  // Takes a post by its own rules.
  function take(id) {
    const c = camp(id), s = site(id)
    if (id === 'fuel') { const b = BREAKS.find(b => b.id === 'depot'); go(b.x,b.z+6); director.now.broken.depot = 1; return run(3) }
    go(c.x,c.z)
    for (let k = 0; k < 400 && c.owner === 'foe'; k++) {
      const t = s.tasks[c.step], mean = !t || t.kind === 'flag'
      if (id !== 'radar' || k < 1) for (const w of stations(s)) { const p = out(s,w[0],w[1]); go(p.x,p.z); run(.1); slay(c) }
      if (mean) { go(c.x,c.z); run(1); battle.state = 'calm' }
      else if (t.kind === 'card') { if (c.card) go(...c.card); run(.2) }
      else if (t.kind === 'radio') { for (const [x,z] of t.at) { const p = out(s,x,z); camps.blast(new Vector3(p.x,-18.4,p.z),1.7) } run(.2) }
      else for (const [n,[x,z]] of t.at.entries()) if (c.step === s.tasks.indexOf(t) && !(c.work[n] >= 1)) { const p = out(s,x,z); go(p.x,p.z); run(t.time+.2) }
      if (IDS.includes(id) && director.now.broken[id] && id !== 'barracks') break
    }
    assert.ok(id === 'h' ? c.owner === 'mine' : director.now.broken[id] || c.owner === 'mine',id+' could not be taken')
    run(.3)
  }
  // Till the beat after the headquarters, once all is said.
  const onward = () => { for (let k = 0; k < 60 && director.now.at === 2; k++) run(1) }
  function start() { run(60); go(-588,551); run(20); assert.equal(director.now.at,2) }
  return {director,camps,camp,battle,scene,squad,position,men,calls,bursts,lamps,news,go,run,take,slay,start,onward}
}
const orders = l => l.length ? l.flatMap((x,k) => orders([...l.slice(0,k),...l.slice(k+1)]).map(r => [x,...r])) : [[]]
const linesOf = b => [...b.lines ?? [],...(b.open ?? []).flatMap(o => [...o.lines,...o.after?.[1] ?? []]),...(b.count ?? []).flat(),...b.near?.lines ?? [],...Object.values(b.near?.each ?? {}).flat(2),...(b.at ?? []).map(a => a[1])]

test('the small bases may fall in any order, and each is told of once', () => {
  const post = nine.beats[2]
  for (const order of orders(IDS)) {
    const said = [], d = createDirector(nine,{pick:b => ({x:b.on[0],y:0,z:b.on[1]}),fight() {},progress:() => ({beaten:0,share:0}),won:() => true,held:() => false,quiet:() => true,spot:() => ({position:order.slice(),yaw:0})})
    const squad = [{x:-588,z:551}], run = s => { for (let t = 0; t < s; t += .1) { const {id} = d.now.line ?? {}; d.step(.1,squad); if (d.now.line && d.now.line.id !== id) said.push(d.now.line.text) } }
    run(90)
    assert.equal(d.now.at,2)
    for (const [k,id] of order.entries()) {
      said.length = 0
      d.now.broken[id] = 1
      run(30)
      const o = post.open.find(o => o.id === id)
      assert.deepEqual(said,[...o.lines,...post.count[k]].map(l => l[1]),order+' '+id)
      assert.deepEqual(d.now.fallen,order.slice(0,k+1))
      assert.equal(d.now.at,2,'the great one is still to be taken')
    }
    said.length = 0
    run(10)
    assert.equal(said.length,0)
  }
})

test('what has fallen outlives the fall of the squad, and the start is from there', () => {
  let quiet = false, where = 0
  const d = createDirector(nine,{pick:b => ({x:b.on[0],y:0,z:b.on[1]}),fight() {},progress:() => ({beaten:0,share:0}),won:() => true,held:() => false,quiet:() => quiet,spot:() => ({position:[where,0,0],yaw:0})})
  const squad = [{x:-588,z:551}], run = s => { for (let t = 0; t < s; t += .1) d.step(.1,squad) }
  run(90)
  where = 5
  d.now.broken.radar = 1
  run(2)
  assert.equal(d.now.save.spot.position[0],0,'not while they are after him')
  quiet = true
  run(1)
  assert.equal(d.now.save.spot.position[0],5)
  d.now.broken.fuel = 1
  quiet = false
  run(1)
  d.back(1,true)
  assert.equal(d.now.at,2)
  assert.deepEqual([d.now.fallen,Object.keys(d.now.broken).sort()],[['radar','fuel'],['fuel','radar']])
  // One who comes in later, or takes over, knows all of it.
  const other = createDirector(nine,{pick:() => ({x:0,y:0,z:0}),fight() {},progress:() => ({beaten:0,share:0}),won:() => true,held:() => true,spot:() => ({position:[0,0,0],yaw:0})})
  other.follow(JSON.parse(JSON.stringify(d.snapshot())))
  assert.deepEqual(other.now.fallen,['radar','fuel'])
  for (let t = 0; t < 40 && other.now.at === 2; t += .1) other.step(.1,squad)
  assert.equal(other.now.at,4,'no fuel, no tank to be hunted')
  d.restart()
  assert.deepEqual([d.now.fallen,d.now.kept,d.now.broken,d.now.near],[[],0,{},-1])
})

test('straight for the headquarters: everything is in the way', () => {
  const g = stage()
  g.start()
  const c = g.camp('h')
  assert.equal(c.step,0)
  // The first team down: those of the barracks come, once.
  const first = stations(HQ).map((w,k) => [w,k]).filter(([w]) => w[3] === 0)
  for (const [w] of first) { const p = out(HQ,w[0],w[1]); g.go(p.x,p.z); g.run(.1) }
  assert.equal(g.calls.length,0)
  for (const m of g.men) if (m.home === c && first.some(([,k]) => k === m.post)) { m.dead = true; g.camps.killed(m) }
  g.run(.3)
  assert.deepEqual(g.calls.map(f => [f.from,f.waves,f.team]),[['barracks',RELIEF.waves,6]])
  g.battle.state = 'calm'
  g.run(1)
  assert.equal(g.calls.length,1)
  assert.equal(g.director.now.broken.relief,1)
  assert.ok(!g.director.now.broken.inner && g.lamps.h === 1)
  g.take('h')
  g.onward()
  assert.equal(g.director.beat.what,'tank9')
  g.director.now.broken.tank9 = 1
  g.run(8)
  assert.equal(g.director.beat.place,'desk')
})

test('all four first: no tank, no marksmen, no help, no lights, and the gates open', () => {
  for (const order of [IDS,IDS.toReversed()]) {
    const g = stage()
    g.start()
    for (const id of order) { g.take(id); g.battle.state = 'calm'; g.run(1) }
    const {broken,fallen} = g.director.now, c = g.camp('h')
    assert.deepEqual(fallen,order)
    assert.ok(broken.side && broken.inner)
    assert.equal(g.lamps.h,0)
    assert.equal(c.dark,true)
    assert.equal(c.step,1,'nothing left to open')
    const high = stations(HQ).flatMap(([,,h],k) => h ? [k] : [])
    assert.equal(high.length,3)
    assert.ok(high.every(k => c.down.includes(k)))
    const before = g.calls.length
    g.take('h')
    assert.equal(g.calls.length,before,'no one is left to come')
    g.onward()
    assert.equal(g.director.beat.place,'desk')
  }
})

test('fallen half way, the same is still gone at the headquarters', () => {
  const g = stage()
  g.start()
  g.take('radar')
  g.take('power')
  g.go(-706,700)
  g.run(25)
  // As the game does it: the men are gone, the posts are filled again.
  for (const m of g.men) m.on = false
  g.camps.regroup()
  g.director.back(1,true)
  g.scene.reset(g.director.now)
  g.run(1)
  const c = g.camp('h'), high = stations(HQ).flatMap(([,,h],k) => h ? [k] : [])
  assert.ok(high.every(k => c.down.includes(k)),'no marksman gets up again')
  assert.equal(c.guards,stations(HQ).length-3)
  assert.equal(c.step,1)
  assert.equal(g.lamps.h,0)
  assert.equal(g.camp('fuel').owner,'foe')
  assert.deepEqual(standing(g.director,g.battle = {camps:g.camps}).map(c => c.id),['fuel','barracks'])
})

test('the general who falls before his gate is open does not end it', () => {
  const g = stage(), c = g.camp('h')
  g.start()
  for (const w of stations(HQ)) { const p = out(HQ,w[0],w[1]); g.go(p.x,p.z); g.run(.1); g.slay(c) }
  assert.ok(c.card)
  g.battle.state = 'calm'
  g.take('h')
  assert.equal(c.owner,'mine')
})

test('those from the barracks come once, whoever runs it, and anew after a fall', () => {
  const g = stage(), front = () => { for (const w of stations(HQ).filter(w => w[3] === 0)) { const p = out(HQ,w[0],w[1]); g.go(p.x,p.z); g.run(.1); g.slay(g.camp('h')) } }
  g.start()
  front()
  g.run(.3)
  assert.equal(g.calls.length,1)
  // Another takes over while they are about.
  const next = stage({told:JSON.parse(JSON.stringify(g.director.snapshot()))})
  next.battle.state = 'fight'
  next.go(...hq(0,-110))
  next.run(1)
  next.battle.state = 'calm'
  next.run(1)
  assert.deepEqual([next.calls.length,next.director.now.broken.relief],[0,1])
  // The squad falls to them.
  g.battle.state = 'calm'
  g.scene.reset(g.director.now)
  g.run(1)
  assert.equal(g.calls.length,2)
})

test('without a tank in the game none is waited for', () => {
  const g = stage({tanks:null})
  g.start()
  g.take('h')
  g.onward()
  assert.equal(g.director.beat.place,'desk')
})

test('the fuel goes up tank after tank, once, and not again for who comes later', () => {
  const g = stage()
  g.start()
  g.take('fuel')
  g.run(4)
  assert.equal(g.bursts.length,3)
  const late = stage({told:JSON.parse(JSON.stringify(g.director.snapshot()))})
  late.run(4)
  assert.equal(late.bursts.length,0)
  // Nor for one who was told of it as it happened, and runs it from now on.
  const next = stage(), {now} = g.director
  next.scene.watch(.1,null,createDirector(nine,{}).now)
  next.director.follow(g.director.snapshot())
  next.scene.watch(.1,null,now)
  next.run(4)
  assert.equal(next.bursts.length,0)
  assert.equal(late.lamps.h,1)
})

test('he is sent to the nearest base, and to the headquarters once he goes there', () => {
  const g = stage(), at = (x, z, last) => ahead(g.director,{camps:g.camps},{x,z},last).id
  g.start()
  assert.equal(at(-600,500),'radar')
  assert.equal(at(-588,760),'barracks')
  assert.equal(at(-900,980),'power')
  assert.equal(at(-706,760),'h')
  Object.assign(g.director.now.broken,{fuel:1,radar:1,barracks:1,power:1})
  assert.equal(at(-600,500),'h')
  const goal = seek({story:g.director,battle:{camps:g.camps},p:{x:-600,z:500}})
  assert.equal(goal.name,'Đánh Tổng hành dinh')
})

test('the ground: every guard, thing and gate can be walked to from the street', () => {
  const ground = createGround(geo,feet), doors = BREAKS.filter(b => b.kind === 'gate')
  assert.ok(doors.every(b => geo.query(b.x-.4,b.z-.4,b.x+.4,b.z+.4,[],-19.1,-17).length === 0),'nothing stands in a gate')
  for (const s of ALL) {
    const clear = (p, r = .4) => !geo.query(p.x-r,p.z-r,p.x+r,p.z+r,[],-19.1,-17).some(o => geo.overlap(o,p.x,p.z,r))
    const by = things(s).map(o => [[0,1.1],[0,-1.1],[1.5,0],[-1.5,0]].map(([a,b]) => out(s,o.x+a,o.z+b)).find(p => clear(p)))
    assert.ok(by.every(Boolean),s.name+' works')
    const spots = [out(s,4.2,-1.7),out(s,0,1.7),...by,...stations(s).filter(p => !p[2]).map(p => out(s,p[0],p[1]))]
    for (const p of spots) assert.ok(clear(p) && within(s,p.x,p.z,.6),s.name+' '+p.x+' '+p.z)
    for (const [x,z] of stations(s).filter(p => p[2])) assert.ok(s.towers.some(t => t[0] === x && t[1] === z))
    const seen = reach(geo,out(s,...s.gate),{...s,w:s.w+16,d:s.d+16})
    for (const p of spots) assert.ok(seen(p),s.name+' cannot be walked to: '+(p.x-s.x).toFixed(1)+' '+(p.z-s.z).toFixed(1))
  }
  assert.ok(ground)
})
// Which places of a post can be walked to from `from`, by half metres.
function reach(geo, from, s) {
  const seen = new Set(), key = (i, j) => i+','+j, m = out(s,...s.mid), todo = [[Math.round(from.x*2),Math.round(from.z*2)]]
  const open = (i, j) => { const x = i/2, z = j/2; return Math.abs(x-m.x) < s.w/2+3 && Math.abs(z-m.z) < s.d/2+3 && !geo.query(x-.34,z-.34,x+.34,z+.34,[],-19.1,-17).some(o => geo.overlap(o,x,z,.34)) }
  while (todo.length) { const [i,j] = todo.pop(); if (seen.has(key(i,j)) || !open(i,j)) continue; seen.add(key(i,j)); todo.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]) }
  return p => [-1,0,1].some(a => [-1,0,1].some(b => seen.has(key(Math.round(p.x*2)+a,Math.round(p.z*2)+b))))
}

test('with its gates shut the inner yard is shut, and each of the three opens it', () => {
  const gates = BREAKS.filter(b => b.kind === 'gate'), yard = {x:hq(0,-30)[0],z:hq(0,-30)[1]}, street = out(HQ,...HQ.gate)
  const wide = {...HQ,w:HQ.w+24,d:HQ.d+16}
  for (const open of [null,...gates.map(g => g.id)]) {
    const g = geometry({shapes:[...shapes,...gates.filter(b => b.id !== open).map(b => ({...b,y:b.y+b.h/2}))]},new Vector3())
    assert.equal(reach(g,street,wide)(yard),open !== null,open ?? 'shut')
  }
})

test('the bases keep clear of one another, of the other posts and of the tank\'s way', () => {
  for (const a of ALL) for (const b of [...ALL,...SITES,...chapters.filter(c => c !== nine && c.base).map(c => c.base)]) if (a !== b) {
    const p = out(a,...a.mid), q = b.mid ? out(b,...b.mid) : b
    assert.ok(Math.hypot(p.x-q.x,p.z-q.z) > 100,a.name+' and '+b.name)
  }
  // The tank is 3.44 wide.
  const [[x,z0],[,z1]] = TRACK
  for (let z = z0-3.5; z <= z1+3.5; z += .5) assert.ok(!geo.query(x-2.2,z-.3,x+2.2,z+.3,[],-19.1,-17).length,'on the way of the tank at '+(z-HQ.z))
  assert.equal(nine.tanks[0].unless,'fuel')
})

test('each base is taken in its own way, and none asks for more men at once than six', () => {
  const ways = OUTPOSTS.map(s => s.tasks[0]?.kind ?? 'blown')
  assert.equal(new Set(ways).size,4)
  assert.ok(HQ.teams.every(t => t.length === 6) && OUTPOSTS.every(s => s.teams.every(t => t.length === 4)))
  assert.equal(RELIEF.size,6)
  assert.ok(nine.beats.every(b => !b.force || b.force.size === 6))
})

test('what is said is short enough to be read, and by those who are there', () => {
  for (const [who,text] of nine.beats.flatMap(linesOf)) {
    assert.ok(text.length < 110,text)
    assert.ok(['Cắt','Khôi','Giọng lính','Em trai Vy'].includes(who),who)
  }
  assert.match(nine.beats[4].lines[1][1],/Eiffel/)
})

test('a way leads from the barracks to the headquarters, once the squad is near', () => {
  const g = stage(), {about} = nine
  assert.ok(Math.hypot(about.x+588,about.z-551) > about.within,'the city is not there yet at the edge')
  assert.equal(g.camps.send(g.camp('barracks'),6,1,110),false)
  g.go(...hq(-20,-122))
  for (let k = 0; k < 900; k++) g.camps.step(.01,false)
  assert.ok(g.camps.send(g.camp('barracks'),6,1,110,1))
  // Never nearer than that when they are first seen, however straight the way.
  const at = g.camps.latest(), [x,z] = hq(-20,-122), far = Math.hypot(at.x-x,at.z-z)
  assert.ok(far > 80 && far < 111,'first seen at '+far)
  assert.ok(at.x > x+60,'from the east')
})
