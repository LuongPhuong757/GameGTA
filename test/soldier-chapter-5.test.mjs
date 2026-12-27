import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {isle as island} from '../src/coast/isle/index.js'
import {WATER,world,local,inland} from '../src/coast/isle/layout.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {createGround} from '../src/soldier/ground.js'
import {solids,out,stations} from '../src/soldier/posts.js'
import {createCamps} from '../src/soldier/camps.js'
import {createDirector} from '../src/soldier/story/director.js'
import {createStealth} from '../src/soldier/story/stealth.js'
import {five} from '../src/soldier/story/five.js'
import {isle,CAMPS,WORKS,BREAKS,HILLS,HEAD,WATCH} from '../src/soldier/story/isle.js'

const town = island(true).solids, works = solids([...CAMPS,...WORKS])
const shut = b => ({x:b.x,z:b.z,y:b.y+b.h/2,w:b.w,d:b.d,h:b.h,yaw:b.yaw,tag:'break'})
const lay = more => { const geo = geometry({shapes:[...town,...works,...more]},new Vector3()); return createGround(geo,body(geo,(x,z) => inland(...local(x,z)) < 0),HILLS) }
const know = (g,x,z) => { g.reset(); for (let n = 0; n < 700; n++) g.step(new Vector3(x,0,z)) }
const open = (g,x,z) => g.open(Math.floor(x),Math.floor(z))
const places = Object.fromEntries(five.beats.filter(b => b.on).map(b => [b.place,b.on]))

test('what the enemy has put up on the island stands in nothing, and on its sand', () => {
  const walls = geometry({shapes:town},new Vector3())
  for (const s of works) {
    const [u,v] = local(s.x,s.z)
    assert.ok(walls.query(s.x-.3,s.z-.3,s.x+.3,s.z+.3,[],s.y-s.h/2+.3,s.y+s.h/2).every(w => w.tag === 'pier' || !walls.overlap(w,s.x,s.z,.3)),`in something: ${u} ${v}`)
    assert.ok(Math.abs(s.y-s.h/2-isle(0,0)[2]) < 3.2)
  }
})

test('the island can be walked from the jetty to both camps, the prison, the station and back', () => {
  const g = lay(BREAKS.map(shut)), camp = c => [c.x,c.z]
  const way = [world(20,60),places.sand,camp(CAMPS[0]),places.lock,camp(CAMPS[1]),places.lock,places.station,places.pier]
  for (let k = 1; k < way.length; k++) {
    const [x0,z0] = way[k-1], [x1,z1] = way[k]
    know(g,(x0+x1)/2,(z0+z1)/2)
    const a = g.settle(x0,z0), b = g.settle(x1,z1)
    assert.ok(a && b,'shut: '+k)
    assert.ok(g.route(a[0]+.5,a[1]+.5,b[0]+.5,b[1]+.5,16000),'no way: '+k)
  }
  for (const name of ['sand','lock','station','pier']) {
    const [x,z,y] = places[name]
    know(g,x,z)
    assert.ok(open(g,x,z) || g.settle(x,z),name)
    assert.ok(Math.abs(g.height(x,z)-y) < .3,name+' '+g.height(x,z)+' '+y)
  }
  // The men in the camps stand where a man can; and the watch on the beach.
  for (const c of CAMPS) { know(g,c.x,c.z); for (const [u,v] of stations(c)) { const p = out(c,u,v); assert.ok(g.settle(p.x,p.z),c.id+' '+u+' '+v) } }
  for (const m of WATCH.flatMap(t => t.men)) for (let k = 0; k < m.beat.length; k++) {
    const [x,z] = m.beat[k], [u,v] = m.beat[Math.max(0,k-1)]
    know(g,x,z)
    assert.ok(open(g,x,z) && g.straight(u,v,x,z),'beat: '+local(x,z))
  }
})

test('the prison is shut till the card opens it', () => {
  const [x,z] = places.cells, [a,b] = places.lock, way = more => { const g = lay(more); know(g,x,z); const to = g.settle(x,z); return to && g.route(a,b,to[0]+.5,to[1]+.5,16000) }
  assert.ok(!way(BREAKS.map(shut)))
  assert.ok(way([]))
  assert.equal(five.beats.find(b => b.opens)?.opens,'cage')
})

test('no one is left on the island, or on the water, without a boat', () => {
  // The moorings are at the jetty's head, to which the fallen come back.
  const [u,v] = local(HEAD.position[0],HEAD.position[2])
  assert.ok(Math.abs(u-20) < 1 && v > 100 && v < 118)
  assert.ok(HEAD.position[1] > WATER+1.2)
  // Two at the cove, afloat and not aground on each other.
  const [a,b] = five.boats
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z) > 5)
  assert.ok(Math.hypot(a.x-five.start.position[0],a.z-five.start.position[2]) < 60)
})

test('what the director does for this chapter: words on the way, a place to come back to, a door, two posts', () => {
  const him = {x:0,z:0,down:false}
  const beats = [{kind:'go',place:'a',on:[100,0,0],within:5,at:[[.5,['Vy','half']]]},{kind:'post',save:true,back:HEAD,post:['n','s']},{kind:'use',place:'a',time:.1,within:4,opens:'cage'},{kind:'talk',lines:[['Vy','end']]}]
  const taken = new Set(), d = createDirector({title:'t',number:5,beats},{pick:() => ({x:100,y:0,z:0}),fight() {},progress:() => ({}),won:() => true,held:id => taken.has(id),spot:() => ({position:[1,2,3],yaw:0})})
  const run = n => { while (n--) d.step(1/60,[him]) }
  run(30); him.x = 30; run(30)
  assert.equal(d.now.said,0)
  him.x = 60; run(30)
  assert.equal(d.now.said,1)
  him.x = 99; run(60*8)
  assert.equal(d.beat.kind,'post')
  assert.deepEqual(d.now.save.spot.position,HEAD.position)
  taken.add('s'); run(30)
  assert.equal(d.beat.kind,'post')
  assert.equal(d.now.share,.5)
  taken.add('n'); run(5)
  assert.equal(d.beat.kind,'use')
  assert.ok(!d.now.broken.cage)
  run(120)
  assert.ok(d.now.broken.cage)
})

test('a guard in doubt goes to see; a team that loses him searches, and goes back to its beat', () => {
  const men = [], motor = {position:new Vector3(0,0,30),velocity:new Vector3()}, battle = {heard() {}}
  const ground = {ready:true,settle:(x,z) => [Math.floor(x),Math.floor(z)],route:(a,b,x,z) => [x,z]}
  const foes = {men,hunters:0,enlist({x,z},skill,{home,plate}) { const m = {on:true,home,plate,calm:true,yaw:Math.PI,wait:0,seen:false,march:{position:new Vector3(x,0,z)}}; men.push(m); return m },dismiss(m) { m.on = false }}
  const s = createStealth({motor,arms:{shots:0},player:{down:false},ground,foes,battle,say() {}},{teams:[{men:[{beat:[[0,0],[6,0]],plate:true},{beat:[[3,-3]]}]}],spares:null})
  const now = {at:1,said:0,queue:[]}, story = {beat:{watch:true}}
  const run = secs => { for (let k = 0; k < secs*30; k++) { for (const m of men) { const p = m.march.position; m.away = p.distanceTo(motor.position); m.wait = Math.max(0,m.wait-1/30); if (m.way && !m.halt) { const [x,z] = m.way, l = Math.hypot(x-p.x,z-p.z); if (l < .3) { m.way.splice(0,2); if (!m.way.length) m.way = null } else { p.x += (x-p.x)/l*Math.min(l,1.8/30); p.z += (z-p.z)/l*Math.min(l,1.8/30) } } } s.step(1/30,now,story) } }
  run(.2)
  assert.ok(men.length === 2 && men[0].plate === true && men[1].plate === false)
  // Half sure of something at one side.
  for (const g of s.list) { g.doubt = .6; g.calmer = 5; g.last = {x:14,z:0} }
  run(1)
  assert.ok(men.every(m => m.halt))
  run(1.5)
  assert.equal(s.list.filter(g => g.going > 0).length,1)
  // Found, and then out of their sight.
  for (const g of s.list) g.doubt = 1
  men[0].stung = true
  run(.1)
  assert.ok(s.engaged && s.awake.size === 1 && men.every(m => !m.calm))
  run(5)
  assert.ok(!s.engaged && s.hunt.size === 1 && men.every(m => m.calm && m.aim))
  men.forEach(m => { m.stung = false })
  assert.match(battle.news.head,/mất dấu/)
  run(21)
  assert.ok(s.hunt.size === 0 && men.every(m => !m.aim))
  const beat = [men[1].march.position.x,men[1].march.position.z]
  run(20)
  assert.ok(Math.hypot(men[1].march.position.x-3,men[1].march.position.z+3) < 1.6,'back: '+beat+' '+men[1].march.position.toArray())
})

test('both camps and the watch are never more men than there are bodies, for one or for four; a taken camp has him no more', () => {
  const geo = geometry({shapes:[...town,...works]},new Vector3()), feet = body(geo,() => false)
  for (const [n,most] of [[1,8],[4,10]]) {
    const men = [], position = new Vector3(...[world(3,0)].map(([x,z]) => [x,-20.6,z])[0]), crew = {list:Array.from({length:n},(_,id) => ({id,position})),off:(x,z) => Math.hypot(position.x-x,position.z-z),up:() => crew.list,nearest:() => crew.list[0]}
    const foes = {men,MOST:8,following:false,hunters:0,enlist({x,z},skill,more) { const m = {name:men.length,on:true,dead:false,known:1,place:new Vector3(x,0,z),aware:0,away:99,march:{position:new Vector3(x,-20.6,z)},...more}; men.push(m); return m },dismiss(m) { m.on = false }}
    const ctx = {shapes:[],scene:{add() {}},u:{night:{value:0},sun:{value:new Vector3(0,1,0)}}}
    const camps = createCamps(ctx,{motor:{geo,feet,position},foes,ground:{},crew,sites:CAMPS,on() {}}), run = s => { for (let t = 0; t < s; t += .05) camps.step(.05,false) }
    run(3)
    const here = CAMPS.map(c => men.filter(m => m.on && m.home.id === c.id).length)
    assert.ok(here.every(k => k === most),here.join())
    men.find(m => m.home.id === 'n').stung = true
    run(.2)
    assert.ok(camps.engaged)
    Object.assign(camps.list.find(c => c.id === 'n'),{owner:'mine',guards:0,team:-1})
    run(.2)
    assert.ok(!camps.list.some(c => c.id === 'n' && c.team >= 0))
  }
})
