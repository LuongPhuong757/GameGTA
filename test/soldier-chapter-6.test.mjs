import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {swiss} from '../src/island/sights/swiss.js'
import {LAKE,ROCK} from '../src/island/sights/zones.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {createGround} from '../src/soldier/ground.js'
import {solids} from '../src/soldier/posts.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {six} from '../src/soldier/story/six.js'
import {BREAKS,HILLS,PASS,WORKS,castle} from '../src/soldier/story/castle.js'

const inside = (r,x,z) => { let k = false; for (let i = 0, j = r.length-2; i < r.length; j = i, i += 2) if ((r[i+1] > z) !== (r[j+1] > z) && x < (r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) k = !k; return k }
const water = (x,z) => inside(LAKE,x,z) && !inside(ROCK,x,z)
const town = swiss({plain:true}).solids, works = solids(WORKS)
const lay = more => { const geo = geometry({shapes:[...town,...works,...more]},new Vector3()), g = createGround(geo,body(geo,water),HILLS), [x,z] = castle(-8,0); for (let n = 0; n < 700; n++) g.step(new Vector3(x,0,z)); return g }
const wall = BREAKS.map(b => ({...b,y:b.y+b.h/2,tag:'break'}))
// Someone, or something, all across the main way.
const [px,pz] = castle(10,2), barred = {x:px,z:pz,y:-18,w:18,d:2,h:4,yaw:0,tag:'x'}

test('two ways lead into the inner court: the main one, and by TNT through the cracked wall', () => {
  const [a,b] = castle(-25,-19), [x,z] = castle(-1,12.4), way = more => lay(more).route(a,b,x,z,16000)
  assert.ok(way(wall),'the main way')
  assert.equal(way([...wall,barred]),null)
  assert.ok(way([barred]),'by the wall, once it is down')
  // One can come to the wall to set the charge.
  const [u,v] = castle(-12.5,6)
  assert.ok(lay([...wall,barred]).route(a,b,u,v,16000))
  assert.equal(six.breaks[0].kind,'wall')
  assert.equal(six.beats.find(b => b.place === 'court').gift.kind,'tnt')
})

test('those who bar the main way stand where they can, and let him be once Khôi speaks', () => {
  const men = [], ground = lay(wall), [mx,mz] = castle(-25,-19), motor = {position:new Vector3(mx,-18.6,mz),velocity:new Vector3()}
  const foes = {men,hunters:0,enlist({x,z},skill,{home,plate}) { const m = {on:true,home,plate,calm:true,yaw:0,wait:0,seen:false,away:40,march:{position:new Vector3(x,-18.6,z)}}; men.push(m); return m },dismiss(m) { m.on = false },gate:() => null}
  const battle = {state:'calm'}, p = createPatrols({foes,ground,motor,battle,say() {}})
  const now = {at:3}, beat = {bar:PASS}
  for (let n = 0; n < 30; n++) p.step(1/30,now,beat,null)
  assert.equal(men.length,3)
  assert.equal(men.filter(m => m.plate).length,1)
  for (const m of men) assert.ok(ground.open(Math.floor(m.march.position.x),Math.floor(m.march.position.z)))
  // Still there in the next beat, and no more of them.
  now.at = 4
  for (let n = 0; n < 60; n++) p.step(1/30,now,beat,null)
  assert.ok(men.length === 3 && men.every(m => m.on))
  men[0].stung = true
  p.step(1/30,now,beat,null)
  assert.ok(p.engaged)
  men[0].seen = true
  p.release()
  p.step(1/30,now,{},null)
  assert.ok(!p.engaged && men.every(m => m.on && m.calm))
  men[0].seen = false
  p.step(1/30,now,{},null)
  assert.ok(men.every(m => !m.on))
})

test('fours with a shield, and Khôi and Lâm as they were', () => {
  for (const b of six.beats) if (b.force) assert.ok(b.force.size === 4 && b.force.shields === 1)
  const khoi = six.beats.find(b => b.scene === 'khoi'), shot = six.beats.find(b => b.scene === 'shot')
  assert.equal(khoi.lines.length,6)
  assert.equal(shot.lines.length,6)
  assert.equal(khoi.lines[0][1],'Vẫn vào bằng cửa chính. Tôi dạy cậu tệ thật.')
})
