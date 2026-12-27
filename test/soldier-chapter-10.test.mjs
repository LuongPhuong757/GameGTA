import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {BREAKS,CAMP,WORKS,HILLS,TOWER,tower} from '../src/soldier/story/eiffel.js'
import {ten} from '../src/soldier/story/ten.js'
import {ATONCE} from '../src/soldier/growth.js'
import {forceFor} from '../src/soldier/story/director.js'
import {solids} from '../src/soldier/posts.js'
import {createCamps} from '../src/soldier/camps.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {eiffel} from '../src/island/sights/eiffel.js'
import {createGround} from '../src/soldier/ground.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'

const built = eiffel({plain:true}).solids, put = solids([...WORKS,CAMP])
const door = b => ({x:b.x,z:b.z,y:b.y+b.h/2,w:b.w,d:b.d,h:b.h,yaw:b.yaw,tag:'break'})
const land = extra => {
  const geo = geometry({shapes:[...built,...put,...extra]},new Vector3()), ground = createGround(geo,body(geo,null),HILLS)
  return (x, z) => { ground.reset(); for (let n = 0; n < 400; n++) ground.step(new Vector3(x,0,z)); return ground }
}
const long = (way, x, z) => { let l = 0; for (let k = 0; k < way.length; k += 2) { l += Math.hypot(way[k]-x,way[k+1]-z); x = way[k]; z = way[k+1] } return l }

test('what stands about the tower is clear of its own walls', () => {
  const geo = geometry({shapes:built},new Vector3())
  for (const s of put) assert.equal(geo.query(s.x-.3,s.z-.3,s.x+.3,s.z+.3,[],-19,-17).length,0,'in the way: '+[s.x-TOWER.x,s.z-TOWER.z])
})
test('there are two ways in to the camp, one of them for TNT to open', () => {
  assert.equal(ten.breaks,BREAKS)
  const from = tower(86,24), to = tower(62,31), [gate] = BREAKS
  const shut = land([door(gate)])(TOWER.x+70,TOWER.z+12), way = shut.route(from[0],from[1],to[0],to[1],16000)
  assert.ok(way,'by the front, with the gate still shut')
  const free = land([])(TOWER.x+70,TOWER.z+12), near = free.route(from[0],from[1],to[0],to[1],16000)
  assert.ok(near)
  assert.ok(long(way,...from)-long(near,...from) > 15,'and shorter through the gate')
  // Where the way goes through the row.
  const at = (way, u, all = [...from.slice(0,2),...way]) => { for (let k = 2; k < all.length; k += 2) if ((all[k-2]-u)*(all[k]-u) <= 0) return all[k-1]+(all[k+1]-all[k-1])*(u-all[k-2])/(all[k]-all[k-2] || 1) }
  assert.ok(Math.abs(at(near,gate.x)-gate.z) < 2.2,'by the side: '+(at(near,gate.x)-TOWER.z))
  assert.ok(Math.abs(at(way,gate.x)-TOWER.z) < 8.5,'by the front: '+(at(way,gate.x)-TOWER.z))
  // The front shut as well, there is no third way close by.
  const none = land([door(gate),{x:TOWER.x+80,z:TOWER.z,y:-18,w:1,d:17,h:3,yaw:0}])(TOWER.x+70,TOWER.z+12), about = none.route(from[0],from[1],to[0],to[1],3000)
  assert.ok(!about || long(about,...from) > 90)
})
test('from the avenue to the camp cover is never far, by either way', () => {
  const low = put.filter(s => s.h > .8 && s.h < 3)
  const near = (u, v) => Math.min(...low.map(s => Math.hypot(Math.max(0,Math.abs(s.x-TOWER.x-u)-s.w/2),Math.max(0,Math.abs(s.z-TOWER.z-v)-s.d/2))))
  for (let u = 252; u > 20; u -= 2) assert.ok(near(u,0) < 8.5,`none near ${u}, 0: ${near(u,0)}`)
  for (let u = 78; u > 40; u -= 2) assert.ok(near(u,28.5) < 8.5,`none near ${u}, 28: ${near(u,28.5)}`)
})
test('they come six at a time, one behind a shield, and TNT is at hand where it is wanted', () => {
  for (const b of ten.beats.filter(b => ['fight','hold'].includes(b.kind))) {
    const f = forceFor(b.force)
    assert.deepEqual([f.team,f.shields],[6,1])
    assert.ok(f.shooters <= ATONCE)
  }
  // He has two of his guard with him, as Vy says, whatever a team is.
  assert.deepEqual(ten.beats.filter(b => b.kind === 'boss' && b.force).map(b => forceFor(b.force).team),[2,2])
  const arch = ten.beats.findIndex(b => b.gift?.kind === 'tnt'), post = ten.beats.findIndex(b => b.kind === 'post')
  assert.ok(arch >= 0 && arch < post)
  const [x,z] = ten.beats[arch].on, [gate] = BREAKS
  assert.ok(Math.hypot(x-gate.x,z-gate.z) < 40)
  assert.equal(ten.beats.at(-1).if,'silence')
})

const crewOf = list => ({list,up:() => list,off:(x, z) => Math.min(...list.map(c => Math.hypot(x-c.position.x,z-c.position.z))),nearest(x, z) { return list.reduce((a,b) => Math.hypot(a.position.x-x,a.position.z-z) <= Math.hypot(b.position.x-x,b.position.z-z) ? a : b) }})
test('the camp\'s extra guards, put up from far off, stand on no one and in nothing; once it is taken no one is awake', () => {
  const geo = geometry({shapes:[...built,...put]},new Vector3()), feet = body(geo,null), men = [], at = new Vector3(TOWER.x+88,-19.2,TOWER.z)
  const foes = {men,following:false,get hunters() { return 0 },dismiss(m) { m.on = false },
    enlist({x,z}, skill, more) { const m = {name:men.length,on:true,dead:false,aware:0,march:{position:new Vector3(x,-19.2+(more.high ?? 0),z)},...more}; men.push(m); return m }}
  const crew = crewOf([{position:at},{position:at.clone()}])
  // Nothing of the ground is known as yet, as when he comes from afar.
  const camps = createCamps({shapes:[],scene:{add() {}},u:{night:{value:0},sun:{value:new Vector3(0,1,0)}}},{motor:{geo,feet,position:at},foes,crew,sites:[CAMP],on() {},ground:{known:() => false,open:() => false,settle:() => null}})
  for (let t = 0; t < 6; t += .05) camps.step(.05,false)
  assert.ok(men.length > 12,'more than are planned: '+men.length)
  for (const m of men) {
    const p = m.march.position
    for (const o of men) assert.ok(o === m || Math.hypot(o.march.position.x-p.x,o.march.position.z-p.z) > 1,'two on one spot')
    if (!m.high) assert.ok(!geo.query(p.x-.4,p.z-.4,p.x+.4,p.z+.4,[],-19,-17.5).some(s => geo.overlap(s,p.x,p.z,.35)),'in a wall')
  }
  men[0].stung = true
  camps.step(.05,false)
  assert.ok(camps.engaged)
  Object.assign(camps.list[0],{owner:'mine',team:-1})
  camps.step(.05,false)
  assert.ok(!camps.engaged)
})
test('a patrol finds its way where a canal or a house lies in line with the goal', () => {
  // Only the goal itself can be walked to; what is in line with it is water.
  const men = [], goal = {x:0,y:0,z:-80}, position = new Vector3(0,0,0), wet = (x, z) => Math.abs(x) < 12 && z > -70 && z < -8
  const ground = {ready:true,open:(x, z) => !wet(x,z),height:() => 0,settle:(x, z) => wet(x,z) ? null : [Math.floor(x),Math.floor(z)],route:(a, b, x, z) => wet(x,z) ? null : [30,-10,30,-70,x,z]}
  const foes = {men,hunters:0,gate:() => ({x:-40,z:20}),dismiss() {},enlist({x,z}, skill, more) { const m = {name:men.length,on:true,dead:false,seen:false,yaw:0,wait:0,way:null,march:{position:new Vector3(x,0,z)},...more}; men.push(m); return m }}
  const p = createPatrols({foes,ground,motor:{position,velocity:new Vector3()},crew:crewOf([{shots:0,position,velocity:new Vector3()}]),battle:{state:'calm'},say() {}})
  for (let t = 0; t < 3; t += .1) p.step(.1,{at:0},{kind:'go',patrol:1},goal)
  assert.equal(p.teams.length,1)
  assert.ok(p.teams[0].ends[0][0] > 20,'round by the side')
})
