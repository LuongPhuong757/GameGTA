import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {BREAKS,CAMP,WORKS,HILLS,TOWER,tower} from '../src/soldier/story/eiffel.js'
import {ten} from '../src/soldier/story/ten.js'
import {ATONCE} from '../src/soldier/growth.js'
import {forceFor} from '../src/soldier/story/director.js'
import {solids} from '../src/soldier/posts.js'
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
