// People held in a house (src/soldier/story/houses.js): where, by whom, and
// what a stray round of the squad's costs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {doors,lagoon,parts,rooms} from '../src/soldier/rooms/plans.js'
import {BOATHOUSE,BREAKS,PORT} from '../src/soldier/story/marina.js'
import {AGAIN,CLOSE,PRICE,REACH,WARN,createHeld,doorOf,keepers,pickHouse,posts} from '../src/soldier/story/houses.js'
import {createDirector} from '../src/soldier/story/director.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {createGarrisons} from '../src/soldier/rooms/garrison.js'
import {createGround} from '../src/soldier/ground.js'
import {solids} from '../src/soldier/rooms/index.js'
import {marina} from '../src/coast/shore/marina.js'
import {SITES} from '../src/soldier/posts.js'
import {seek} from '../src/soldier/guide.js'
import {one} from '../src/soldier/story/one.js'
import {three} from '../src/soldier/story/three.js'

const all = [...rooms,BOATHOUSE,...lagoon], START = {x:32,z:22}
// The ground about a house: flat, with nothing in it but the house itself.
// `more`: what else stands there.
function land(r, more = []) {
  const list = [...solids([r]),...more].filter(s => s.h > .8 || s.y-s.h/2 > -18.9), floor = (x,z) => x > r.box[0] && x < r.box[2] && z > r.box[1] && z < r.box[3]
  const geo = {query:(a,b,c,d,out) => list.filter(s => s.x+s.w/2 > a && s.x-s.w/2 < c && s.z+s.d/2 > b && s.z-s.d/2 < d),overlap:(s,x,z,pad) => Math.abs(x-s.x) < s.w/2+pad && Math.abs(z-s.z) < s.d/2+pad,top:s => s.y+s.h/2,bottom:s => s.y-s.h/2}
  const g = createGround(geo,{street:() => -19.2,below:(x,y,z) => ({y:floor(x,z) ? -19.07 : -19.1})})
  for (let k = 0; k < 400; k++) g.step({x:r.middle.x,y:-19.1,z:r.middle.z})
  return g
}

test('the house and the room come by the dice, the same again after a fall, among those within reach', () => {
  const seen = new Set()
  for (let a = 0; a < 40; a++) for (let b = 0; b < 5; b++) {
    const lots = [a/40,b/5], p = pickHouse(rooms,START,lots), r = rooms.find(r => r.plan === p.house)
    assert.deepEqual(p,pickHouse(rooms,START,lots))
    const off = Math.hypot(Math.max(r.box[0]-START.x,0,START.x-r.box[2]),Math.max(r.box[1]-START.z,0,START.z-r.box[3]))
    assert.ok(off <= REACH && off >= CLOSE)
    assert.ok(p.x > r.box[0] && p.x < r.box[2] && p.z > r.box[1] && p.z < r.box[3])
    seen.add(p.house)
  }
  assert.ok(seen.size >= 3,[...seen].join())
  // None near enough: the nearest, and time for the way there.
  const far = pickHouse(rooms,{x:-700,z:30},[.9,.1])
  assert.equal(far.house,'office')
  assert.ok(far.more > 50)
  for (const r of rooms) assert.ok(rooms.some(() => pickHouse([r],{x:r.box[2]+50,z:r.middle.z},[0,0]).house === r.plan))
  // Away from the post of the chapter, and the boathouse from the fights of its own.
  const post = SITES.find(s => s.id === one.post)
  for (const r of rooms) assert.ok(Math.hypot(Math.max(r.box[0]-post.x,0,post.x-r.box[2]),Math.max(r.box[1]-post.z,0,post.z-r.box[3])) > 39,r.plan)
  for (const o of [PORT,...BREAKS]) assert.ok(Math.hypot(o.x-BOATHOUSE.box[2],o.z-BOATHOUSE.middle.z) > 28,o.id)
})

test('with the house locked, the one who has the key stands where the street leads to him, never in a shut yard', () => {
  const wall = (x, z, w, d) => ({x,y:-17,z,w,h:5,d}), F = 7
  let yards = 0
  for (const r of all) {
    const [a,b,c,d] = r.box, x = (a+c)/2, z = (b+d)/2, shut = doors(r).map(o => o.side === 'N' || o.side === 'S' ? wall(a+o.x,b+o.z,o.wide+.4,.5) : wall(a+o.x,b+o.z,.5,o.wide+.4)), front = doors(r).find(o => o.side !== r.back)
    // A wall all about the side behind, from the house's own two corners on.
    const s = r.back, out = s === 'E' ? c+F : s === 'W' ? a-F : s === 'N' ? b-F : d+F, side = s === 'E' ? c+F/2 : s === 'W' ? a-F/2 : s === 'N' ? b-F/2 : d+F/2
    const yard = !s ? [] : s === 'E' || s === 'W' ? [wall(out,z,.6,d-b+1),wall(side,b,F+1,.6),wall(side,d,F+1,.6)] : [wall(x,out,c-a+1,.6),wall(a,side,.6,F+1),wall(c,side,.6,F+1)]
    if (s) yards++
    const g = land(r,[...shut,...yard]), n = {N:[0,-6],S:[0,6],E:[6,0],W:[-6,0]}[front.side], street = [a+front.x+n[0],b+front.z+n[1]]
    for (const [cell,o] of r.cells.entries()) if (o.hold) {
      const men = posts(r,cell,4,g), chief = men?.filter(m => m.role === 'captain') ?? []
      assert.equal(chief.length,1,r.plan+' '+cell)
      for (const p of chief[0].round) assert.ok(g.route(...street,p[0],p[1],20000),r.plan+' '+cell+' '+p)
    }
    const all = keepers(r,4,g), lead = all.filter(m => m.role === 'captain')
    assert.ok(lead.length === 1 && g.route(...street,lead[0].x,lead[0].z,20000),r.plan+' keepers')
  }
  assert.ok(yards > 3)
})

test('one stands by those who are held, one or two go round outside, the rest have a room each', () => {
  for (const r of all) {
    const g = land(r), within = ([x,z]) => x > r.box[0] && x < r.box[2] && z > r.box[1] && z < r.box[3]
    for (const [cell,c] of r.cells.entries()) if (c.hold) for (const n of [4,5,8,9]) {
      const list = posts(r,cell,n,g), name = r.plan+' '+cell+' '+n, h = r.at(c.hold)
      assert.equal(list?.length,n,name)
      const [by,...rest] = list
      assert.ok(by.round.length === 1 && by.stays,name)
      assert.ok(Math.hypot(by.x-h.x,by.z-h.z) > 1.7 && Math.hypot(by.x-h.x,by.z-h.z) < 4.2,name)
      const out = rest.filter(m => !within([m.x,m.z]))
      assert.equal(out.length,n > 5 ? 2 : 1,name)
      for (const m of out) assert.ok(m.round.length > 1 && m.round.every(p => !within(p)),name)
      const inner = rest.filter(m => within([m.x,m.z])), cells = m => r.cells.findIndex(({box:[a,b,c,d]}) => { const x = m.x-r.box[0], z = m.z-r.box[1]; return x >= a && x <= c && z >= b && z <= d })
      if (n < 6) assert.equal(new Set(inner.map(cells)).size,inner.length,name)
      for (const m of rest) {
        assert.ok(m.round.length > 1 && m.round.every(([x,z,t]) => g.open(Math.floor(x),Math.floor(z)) && t > 0),name)
        for (const [k,p] of m.round.entries()) { const q = m.round[(k+1)%m.round.length]; assert.ok(g.route(p[0],p[1],q[0],q[1],9000),name+' round') }
      }
      // Far enough apart that one burst is for one of them.
      for (const [k,m] of list.entries()) for (const o of list.slice(k+1)) assert.ok(Math.hypot(m.x-o.x,m.z-o.z) >= 2,name)
      // From every door of the street's one can walk to them.
      for (const o of doors(r)) assert.ok(g.route(r.box[0]+o.x,r.box[1]+o.z,by.x,by.z,9000),name+' door')
    }
  }
})

test('the captors of a house are put there with their rounds; out of doors it is as it was', () => {
  const r = BOATHOUSE, g = land(r), men = []
  const foes = {men,enlist(p,skill,o) { const m = {...o,on:true,dead:false,calm:true,name:men.length,march:{position:new Vector3(p.x,-19.1,p.z)}}; men.push(m); return m },dismiss(m) { m.on = false }}
  const me = {me:true,shots:0,position:new Vector3(r.box[2]+30,-19.1,r.middle.z),velocity:new Vector3()}
  const crew = {list:[me],up:() => [me],off:(x,z) => Math.hypot(x-me.position.x,z-me.position.z),nearest:() => me}
  const p = createPatrols({foes,ground:Object.create(g,{ready:{value:true}}),motor:me,crew,battle:{state:'calm'},say() {},rooms:[r]})
  const place = pickHouse([r],me.position,[0,.5])
  p.step(.1,{at:3},{kind:'clear',captors:4,place:'boatmen'},place)
  assert.equal(men.length,5)
  assert.ok(men.every(m => m.round?.length) && men[0].bound && !men[1].bound)
  assert.ok(new Set(men.map(m => m.patch)).size === 5)
})

test('for two there are twice as many, and those who watch a post far off make room for them', () => {
  const r = BOATHOUSE, g = land(r), post = {}, men = Array.from({length:20},(_,k) => ({on:k < 16,dead:false,calm:k !== 3,seen:false,camp:'K',home:post,march:{position:new Vector3(k < 8 ? 116 : r.box[2]+20+k,-19.1,-1922)}}))
  const foes = {men,enlist(p,skill,o) { const m = men.find(m => !m.on); return m ? Object.assign(m,{...o,camp:null,on:true,calm:true,march:{position:new Vector3(p.x,-19.1,p.z)}}) : null },dismiss(m) { m.on = false }}
  const pair = [0,1].map(k => ({me:!k,shots:0,position:new Vector3(r.box[2]+30,-19.1,r.middle.z+k),velocity:new Vector3()}))
  const crew = {list:pair,up:() => pair,off:(x,z) => Math.hypot(x-pair[0].position.x,z-pair[0].position.z),nearest:() => pair[0]}
  const p = createPatrols({foes,ground:Object.create(g,{ready:{value:true}}),motor:pair[0],crew,battle:{state:'calm'},say() {},rooms:[r]})
  p.step(.1,{at:3},{kind:'clear',captors:4,place:'boatmen'},pickHouse([r],pair[0].position,[0,.5]))
  // No more stand there at once than are to; the rest come as they fall.
  assert.equal(p.teams[0].n,9)
  assert.ok(p.teams[0].men.length >= 3 && p.teams[0].men[0].bound)
  assert.ok(men.slice(0,8).filter(m => m.home === post && m.on).length < 5,'those far off gave way')
  // Neither the one who has them, nor those near by.
  assert.ok(men[3].home === post && men[3].on && men.slice(8,16).every(m => m.on && m.home === post))
})

test('a house that is lent has its own men away for good, and keeps its box', () => {
  const men = Array.from({length:8},() => ({on:false})), motor = {position:new Vector3()}, r = rooms.find(r => r.plan === 'chemist')
  const loot = {list:[],add(kind,p,id) { const l = {kind,p,id}; loot.list.push(l); return l }}
  const foes = {men,enlist(at,skill,o) { const m = men.find(m => !m.on); Object.assign(m,{on:true,dead:false,calm:true,...o}); return m },dismiss(m) { m.on = false }}
  const g = createGarrisons({foes,motor,ground:{ready:true},gear:{loot},battle:{state:'calm'},say() {}}), its = () => men.filter(m => m.on && m.home.room === r).length
  motor.position.set(r.box[2]+17,-19.2,r.box[1]+7)
  const go = () => { for (let k = 0; k < 6; k++) g.step() }
  go(); assert.equal(its(),3)
  g.lent('chemist'); go(); assert.equal(its(),0)
  assert.ok(loot.list.some(l => l.id === 'house-chemist'))
  g.reset(); go(); assert.equal(its(),0)
  g.lent('chemist',true); assert.ok(g.list.find(h => h.room === r).done)
  men.forEach(m => { m.on = false }); g.reset(true); go(); assert.equal(its(),3)
})

test('the boathouse stands on the quay clear of what is there', () => {
  const [a,b,c,d] = BOATHOUSE.box
  for (const s of marina({plain:true}).solids) {
    if (s.y+s.h/2 < -18.9 || s.y-s.h/2 > BOATHOUSE.top) continue
    const w = s.r || Math.hypot(s.w,s.d)/2
    assert.ok(s.x+Math.min(w,s.w/2 || w) < a-.5 || s.x-Math.min(w,s.w/2 || w) > c+.5 || s.z+Math.min(w,s.d/2 || w) < b-.5 || s.z-Math.min(w,s.d/2 || w) > d+.5,JSON.stringify(s))
  }
})

// ---- the story ------------------------------------------------------------------
const play = (chapter, facts, picks) => {
  let run = null, clear = false
  const d = createDirector(chapter,{pick:(b,lots) => { if (b.indoors) picks.push(lots); return b.indoors ? pickHouse(chapter.houses ?? rooms,START,lots) : {x:0,y:-19.2,z:0} },run:r => { if (r) run = r; return run },fight() {},won:() => true,ease() {},cleared:() => clear,spot:() => ({position:[START.x,-19,START.z]}),saga:() => facts},() => .37)
  return {d,clear() { clear = true }}
}
test('whoever falls has them in the same room of the same house, with the same time', () => {
  for (const [chapter,facts,place] of [[one,{first:'family',radio:'heard'},'family'],[three,{port:'boatmen'},'boatmen']]) {
    const picks = [], {d} = play(chapter,facts,picks), k = chapter.beats.findIndex(b => b.indoors)
    d.now.save = {at:k,spot:null,facts}
    d.back(1,false); d.step(.1,[{x:START.x,y:-19,z:START.z,down:false}])
    const at = structuredClone(d.now.places[place]), limit = d.now.limit
    assert.ok(at.house && at.box && limit > 100,place)
    d.back(1); d.step(.1,[{x:START.x,y:-19,z:START.z,down:false}])
    assert.deepEqual(d.now.places[place],at)
    assert.ok(Math.abs(d.now.limit-limit) < .01,limit+' '+d.now.limit)
    // And if the page was loaded anew.
    delete d.now.places[place]
    d.back(1); d.step(.1,[{x:START.x,y:-19,z:START.z,down:false}])
    assert.deepEqual(d.now.places[place],at)
    // Nobody is cut loose through a wall.
    assert.ok(chapter.friend.bound === k+(chapter === one ? 2 : 1) || chapter.beats[chapter.friend.bound].kind === 'use')
  }
})
test('one must be in the house to cut them loose', () => {
  const chapter = {beats:[{kind:'clear',place:'a',indoors:true},{kind:'use',place:'a',time:1,within:9,goal:'x'}]}
  const r = BOATHOUSE, at = {x:r.box[0]+1,y:-19.07,z:r.middle.z,house:r.plan,yaw:0,cell:0,box:r.box,more:0}
  const d = createDirector(chapter,{pick:() => at,cleared:() => true,spot:() => null}), run = x => { for (let k = 0; k < 20; k++) d.step(.1,[{x,y:-19,z:at.z,down:false}]) }
  run(r.box[0]-1); assert.ok(!d.now.done && d.now.share === 0)
  run(r.box[0]+2); assert.ok(d.now.done)
})
test('he is sent to a door of the street, then to them; and still to the door while they fire from within', () => {
  for (const r of all) for (const p of [{x:r.box[0]-30,z:r.middle.z},{x:r.box[2]+30,z:r.middle.z},{x:r.middle.x,z:r.box[1]-30},{x:r.middle.x,z:r.box[3]+30}]) assert.notEqual(doorOf(r,p).back,true,r.plan)
  const place = {x:1,y:-19,z:1}, story = {beat:{kind:'clear',goal:'g'},now:{},place,toward:{x:9,y:-19,z:9,door:true}}, battle = {prowl:{engaged:true}}
  assert.deepEqual([seek({story,battle,p:{x:0,z:0}}).x,seek({story,battle,p:{x:0,z:0}}).arrow],[9,true])
  story.toward = null
  assert.deepEqual([seek({story,battle,p:{x:0,z:0}}).x,seek({story,battle,p:{x:0,z:0}}).arrow],[1,false])
})

// ---- a stray round ----------------------------------------------------------------
function range(limit = 90, following = false) {
  const now = {limit,queue:[]}, told = [], fired = [], marks = {trace() {}}, wrecks = {}, gun = new Vector3(5,1.4,5)
  const mate = {me:false,down:false,position:new Vector3(-10,0,0)}, foes = {following,men:[{gun}]}, battle = {told:o => told.push(o)}
  const walls = {on:false}, geo = {cast:(a,b) => walls.on ? .5 : a.distanceTo(b)}
  const h = createHeld({crew:{list:[{me:true,position:new Vector3()},mate]},foes,battle,say() {},marks,wrecks,fired,geo},{held:() => [{x:10,y:0,z:0}]})
  const wait = s => h.step(s,now), v = (...a) => new Vector3(...a)
  wait(2)
  return {now,told,battle,wait,walls,gun,mine:(z = 0) => fired[0](v(20,1,z),v(0,1.4,z)),his:() => marks.trace(v(-10,1.4,0),v(20,.6,0)),foe:() => { gun.set(-10,1.4,.2); marks.trace(gun,v(20,.6,0)) },blast:(x, foe) => wrecks.felt(v(x,.3,0),1,foe)}
}
test('a round at the bound costs ten seconds, once for a burst, whoever of the squad fires', () => {
  const s = range()
  s.mine(2); assert.equal(s.now.limit,90,'past them')
  s.mine(); s.mine(); s.mine()
  assert.equal(s.now.limit,90-PRICE)
  assert.ok(s.battle.news.bad && s.battle.news.head === '−10 giây' && s.told.length === 1)
  assert.deepEqual(s.now.queue,[['Vy',WARN[0]]])
  s.wait(AGAIN+.1); s.his()
  assert.equal(s.now.limit,90-2*PRICE)
  assert.equal(s.now.queue.length,1,'she does not say it each time')
  s.wait(AGAIN+.1); s.foe(); s.blast(11,1)
  assert.equal(s.now.limit,90-2*PRICE,'the enemy\'s own do not count')
  s.walls.on = true; s.blast(11); assert.equal(s.now.limit,90-2*PRICE,'a wall between')
  s.walls.on = false; s.blast(11); assert.equal(s.now.limit,90-3*PRICE)
  s.wait(9); s.mine()
  assert.notEqual(s.now.queue[0][1],WARN[0])
})
test('it never fails the mission by itself, and without a clock it is a warning', () => {
  const s = range(9)
  s.mine(); s.wait(2); s.mine()
  assert.ok(s.now.limit > 0)
  const free = range(0)
  free.mine()
  assert.ok(free.now.limit === 0 && free.battle.news.bad && !free.battle.news.head.includes('giây') && free.now.queue.length === 1)
  const other = range(90,true)
  other.mine()
  assert.ok(other.now.limit === 90 && !other.battle.news,'one machine counts')
})
