import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,ShaderMaterial} from 'three'
import {createSlots,gap} from '../src/soldier/slots.js'
import {breakSolids,createBreaks,LEAST} from '../src/soldier/breaks.js'
import {TEAM,aboutOf} from '../src/soldier/growth.js'
import {coverSolids,createCovers,HP,MOST,OWN,ROUND} from '../src/ordnance/cover.js'
import {PLATE,shielded} from '../src/soldier/riot.js'
import {createPatrols,LOSE,SEARCH} from '../src/soldier/patrol.js'
import {createDirector} from '../src/soldier/story/director.js'
import {BREAKS,PORT,WORKS} from '../src/soldier/story/marina.js'
import {three} from '../src/soldier/story/three.js'
import {out,solids,stations} from '../src/soldier/posts.js'
import {marina} from '../src/coast/shore/marina.js'
import {createGround} from '../src/soldier/ground.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {gradeOf} from '../src/soldier/growth.js'

const city = () => ({u:{night:{value:0},sun:{value:new Vector3(0,1,0)}},scene:{add() {}}})

test('solids that come and go keep their number, and stand in the city only while there', () => {
  const ctx = {movers:() => [{tag:'tram'}]}, s = createSlots(ctx,3,'x')
  assert.equal(ctx.movers(0).length,4)
  s.put(1,{x:5,y:-19.2,z:7,w:2,h:1,d:.2,yaw:Math.PI/2})
  const o = ctx.movers(0)[1]
  assert.deepEqual([o.x,o.y,o.z,o.tag],[5,-18.7,7,'x'])
  assert.ok(gap(o,5,7.9) === 0 && Math.abs(gap(o,6.1,7)-1) < 1e-6)
  s.put(1,null)
  assert.ok(ctx.movers(0)[1].y < -800 && ctx.movers(0).length === 4)
})

test('a wall gives to TNT close by, and to nothing less; what is gone stays gone', () => {
  const ctx = city(), list = [{id:'w',kind:'wall',x:0,z:0,yaw:0,w:3,d:.4,h:2.6},{id:'g',kind:'gate',x:30,z:0,yaw:0,w:3,d:.2,h:2.6}], slots = breakSolids(ctx,list), gone = []
  const b = createBreaks(ctx,list,{slots,on:o => gone.push(o.id)}), at = new Vector3(0,-19,1.2)
  b.blast(at,LEAST-.1)
  b.blast(new Vector3(0,-19,9),2)
  assert.deepEqual(gone,[])
  assert.equal(b.near(0,1.5).id,'w')
  b.blast(at,1.8)
  assert.deepEqual(gone,['w'])
  assert.ok(ctx.movers(0)[0].y < -800 && ctx.movers(0)[1].y > -30)
  // Told of the other by another machine; and all put back.
  b.step(.1,{w:1,g:1})
  assert.ok(b.all.every(o => o.gone))
  assert.deepEqual(gone,['w'])
  b.restore({w:1})
  assert.deepEqual(b.all.map(o => o.gone),[true,false])
})

test('a set-down shield stops rounds till it is worn out, and only so many stand at once', () => {
  const ctx = city(), slots = coverSolids(ctx), c = createCovers({ctx,material:new ShaderMaterial(),slots,below:() => -19.2,free:() => true}), broke = []
  c.broke = o => broke.push(o.id)
  const spot = c.spot(new Vector3(0,-19.2,0),0)
  assert.ok(spot.z < -.8 && Math.abs(spot.x) < 1e-9)
  const one = c.add(spot,'me'), hit = new Vector3(.2,-18.6,spot.z-.1)
  assert.ok(!c.struck(new Vector3(0,-17,spot.z)) && !c.struck(new Vector3(4,-18.6,spot.z)))
  for (let k = 0; k < HP/ROUND-1; k++) assert.ok(c.struck(hit))
  assert.equal(c.list.length,1)
  c.struck(hit)
  assert.deepEqual([c.list.length,broke],[0,[one.id]])
  for (let k = 0; k < OWN+2; k++) c.add({...spot,x:k*3},'me')
  assert.equal(c.list.length,OWN)
  for (let k = 0; k < 20; k++) c.add({...spot,x:k*3},'b'+k)
  assert.equal(c.list.length,MOST)
  // One that nothing can stand in.
  assert.equal(createCovers({ctx:city(),material:new ShaderMaterial(),slots,below:() => -19.2,free:() => false}).spot(new Vector3(),0),null)
})

test('a riot shield is in the way from before the man, not from behind or at his feet', () => {
  const p = new Vector3(0,0,0), from = (x,y,z,to = [0,1.1,0]) => { const o = new Vector3(x,y,z), d = new Vector3(...to).sub(o).normalize(); return shielded(o,d,50,p,0) }
  // He looks along -z.
  assert.ok(Math.abs(from(-.1,1.1,-10,[-.1,1.1,0])-(10-PLATE.ahead)) < .01)
  assert.ok(from(0,1.1,10) > 10,'his back is met first')
  assert.equal(from(0,.2,-10,[0,.15,0]),Infinity)
  assert.equal(from(-10,1.1,0),Infinity)
})

// An open, empty city, and foes who stand where they are put.
function streets() {
  const men = [], news = [], motor = {position:new Vector3(0,0,60),velocity:new Vector3()}, battle = {state:'calm',indoors:false}
  const ground = {ready:true,open:() => true,paved:() => true,height:() => 0,settle:(x,z) => [Math.floor(x),Math.floor(z)],route:(a,b,x,z) => [x,z]}
  const foes = {men,hunters:0,gate:() => ({x:40,z:20}),enlist({x,z},skill,more) { const m = {name:men.length,on:true,dead:false,seen:false,yaw:0,wait:0,way:null,march:{position:new Vector3(x,0,z)},...more,calm:true}; men.push(m); return m },dismiss(m) { m.on = false }}
  const crew = {list:[{shots:0,position:motor.position,velocity:motor.velocity}],up() { return this.list },off:(x,z) => Math.hypot(x-motor.position.x,z-motor.position.z),nearest() { return this.list[0] }}
  const p = createPatrols({foes,ground,motor,crew,battle,say() {}}), now = {at:3}
  return {men,motor,battle,crew,p,now,news,run(beat,place,s) { for (let t = 0; t < s; t += .1) { p.step(.1,now,beat,place); for (const m of men) m.wait = Math.max(0,m.wait-.1) } }}
}

test('a team walks its round; found out, it hunts, loses him, searches and goes back to it', () => {
  const s = streets(), beat = {kind:'go',patrol:1}, goal = {x:0,y:0,z:-60}
  s.run(beat,goal,4)
  assert.equal(s.men.length,TEAM)
  assert.equal(s.p.engaged,false)
  s.men[0].seen = true
  s.men[0].yaw = Math.atan2(-(0-s.men[0].march.position.x),-(60-s.men[0].march.position.z))
  s.motor.position.set(s.men[0].march.position.x+Math.sin(s.men[0].yaw)*-6,0,s.men[0].march.position.z-Math.cos(s.men[0].yaw)*6)
  s.run(beat,goal,3)
  assert.ok(s.p.engaged && s.men.every(m => !m.calm),'the whole team is after him')
  s.men[0].seen = false
  s.motor.position.set(200,0,200)
  s.motor.position.set(90,0,60)
  s.run(beat,goal,LOSE+.6)
  assert.equal(s.p.teams[0].mode,'search')
  s.run(beat,goal,SEARCH+.5)
  assert.equal(s.p.teams[0].mode,'walk')
  // One team, not one after another without end.
  for (const m of s.men) { m.dead = true; m.home.quiet(m) }
  s.run(beat,goal,20)
  assert.deepEqual([s.p.teams.length,s.men.length],[0,TEAM])
})

test('those who stand guard keep off while others fight, and their place is clear once they are down', () => {
  const s = streets(), beat = {kind:'clear',captors:3,place:'here'}, place = {x:0,y:0,z:20}
  s.battle.state = 'fight'
  s.run(beat,place,1)
  assert.equal(s.men.length,TEAM)
  assert.ok(s.men.every(m => Math.hypot(m.march.position.x,m.march.position.z-20) < 8))
  s.crew.list[0].shots++
  s.run(beat,place,.2)
  assert.equal(s.p.engaged,false)
  // Shot at himself he does not stand and look on.
  s.men[1].stung = true
  s.run(beat,place,.2)
  assert.equal(s.p.engaged,true)
  s.p.reset(true); s.men.length = 0
  s.run(beat,place,1)
  s.battle.state = 'calm'
  s.crew.list[0].shots++
  s.run(beat,place,.2)
  assert.equal(s.p.engaged,true)
  for (const m of s.men) { assert.ok(!s.p.cleared.has('here')); m.dead = true; m.home.quiet(m) }
  assert.ok(s.p.cleared.has('here') && !s.p.engaged)
  s.run(beat,place,2)
  assert.equal(s.men.length,TEAM)
  s.p.reset()
  assert.ok(s.p.cleared.has('here'))
  s.p.reset(true)
  assert.equal(s.p.cleared.size,0)
})

test('for two players a team is twice as large', () => {
  const s = streets(), beat = {kind:'clear',captors:3,place:'here'}
  s.crew.list.push({...s.crew.list[0],id:2})
  s.run(beat,{x:0,y:0,z:20},1)
  assert.equal(s.p.teams[0].n,2*TEAM)
  assert.equal(s.men.length,aboutOf(2),'not all of them at once')
})

test('time runs over all that is timed; once it is up the squad goes back, with as much as before', () => {
  const chapter = {beats:[{kind:'go',save:true,limit:8,place:'a',goal:'a'},{kind:'clear',timed:true,place:'b',goal:'b'},{kind:'use',place:'b',time:1,goal:'c'}]}
  let late = 0, clear = false
  const d = createDirector(chapter,{pick:b => ({x:b.place === 'a' ? 0 : 50,y:0,z:0}),spot:() => null,cleared:() => clear,late:() => late++}), squad = [{x:0,z:0,down:false}], run = s => { for (let t = 0; t < s; t += .1) d.step(.1,squad) }
  run(6)
  assert.ok(d.beat.kind === 'clear' && d.now.limit < 5 && d.now.limit > 3)
  run(5)
  assert.ok(late === 1 && d.now.late)
  d.back(1)
  assert.ok(!d.now.late && d.now.limit === 10 && d.beat.kind === 'go')
  clear = true
  run(1)
  assert.ok(d.beat.kind === 'use' && d.now.limit === 0)
})

test('he is given TNT and shields, and grows over all ten chapters', () => {
  for (let n = 2; n <= 10; n++) assert.ok(gradeOf(n).health >= gradeOf(n-1).health && gradeOf(n).cover >= gradeOf(n-1).cover && gradeOf(n).tnt === 3)
  assert.ok(gradeOf(10).health > gradeOf(6).health)
})

test('chapter 3 can be walked through the marina, and TNT set down by all it is to blow up', () => {
  const built = marina({plain:true}).solids, works = solids([PORT,...WORKS]), walls = geometry({shapes:built},new Vector3())
  for (const s of works) assert.equal(walls.query(s.x-.3,s.z-.3,s.x+.3,s.z+.3,[],-19,-17).filter(w => walls.overlap(w,s.x,s.z,.2)).length,0,'in the way: '+s.x+' '+s.z)
  for (const b of BREAKS) if (b.kind !== 'ship') assert.equal(walls.query(b.x-b.w/2+.3,b.z-b.d/2,b.x+b.w/2-.3,b.z+b.d/2,[],-19,-17).filter(w => walls.overlap(w,b.x,b.z,.1)).length,0,b.id)
  const shut = BREAKS.map(b => ({...b,y:b.y+b.h/2})), geo = geometry({shapes:[...built,...works,...shut]},new Vector3()), ground = createGround(geo,body(geo,null),[])
  const look = (x,z) => { ground.reset(); for (let n = 0; n < 400; n++) ground.step(new Vector3(x,0,z)) }
  const places = [...new Map(three.beats.filter(b => b.on && !['river','beach'].includes(b.place)).map(b => [b.place,b.on])).values()]
  const post = stations(PORT).filter(s => !s[2]).map(([x,z]) => { const p = out(PORT,x,z); return [p.x,p.z,-19.2] })
  let from = [48,-1905]
  for (const [x,z,y] of [...places.slice(0,1),...post,[90,-1930,-19.2],[30,-1935,-19.2],places[1],[30,-1955,-19.2],[90,-1980,-19.2],...places.slice(2)]) {
    look((from[0]+x)/2,(from[1]+z)/2)
    assert.ok(ground.open(Math.floor(x),Math.floor(z)),'shut: '+[x,z])
    assert.ok(Math.abs(ground.height(x,z)-y) < .15,'height: '+[x,z])
    assert.ok(ground.route(...from,x,z,16000),'no way to: '+[x,z])
    from = [x,z]
  }
  // From where the story sends him, TNT set down reaches the thing.
  for (const b of three.beats.filter(b => b.kind === 'break')) assert.ok(gap(BREAKS.find(o => o.id === b.what),b.on[0],b.on[1]) < 3.4,b.what)
})
