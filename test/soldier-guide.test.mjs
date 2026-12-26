import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createGuide,seek} from '../src/soldier/guide.js'
import {createTrail} from '../src/soldier/trail.js'
import {geometry} from '../src/game/motion/geometry.js'
import {ground} from '../src/game/routes/ground.js'
import {body} from '../src/game/motion/body.js'
import {WORKS,HILLS,venice as spot} from '../src/soldier/story/venice.js'
import {two} from '../src/soldier/story/two.js'
import {solids} from '../src/soldier/posts.js'
import {venice,shores} from '../src/island/sights/venice.js'
import {LAGOON} from '../src/island/sights/zones.js'

const wall = (x,z,w,d) => ({x,z,w,d,y:-9.2,h:20,tag:'building'})
const place = shapes => { const geo = geometry({shapes},new Vector3()); return {geo,feet:body(geo)} }
// Two rows of blocks 80 by 40 with streets of 16 between them.
const blocks = []
for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) blocks.push(wall(i*96,j*56,80,40))
const long = w => { let l = 0; for (let k = 2; k < w.length; k += 2) l += Math.hypot(w[k]-w[k-2],w[k+1]-w[k-1]); return l }
const find = (trail,x,z) => { for (let n = 0; n < 4000; n++) { const w = trail.find(x,z); if (w !== undefined) return w } }
const crosses = (w,shapes) => { for (let k = 2; k < w.length; k += 2) { const n = Math.ceil(Math.hypot(w[k]-w[k-2],w[k+1]-w[k-1])); for (let q = 0; q <= n; q++) { const x = w[k-2]+(w[k]-w[k-2])*q/n, z = w[k-1]+(w[k+1]-w[k-1])*q/n; for (const s of shapes) if (Math.abs(x-s.x) < s.w/2 && Math.abs(z-s.z) < s.d/2) return true } } return false }

test('the way keeps to the streets and is hardly longer than it must be', () => {
  const {geo,feet} = place(blocks), trail = createTrail(geo,feet)
  assert.ok(trail.aim(240,140))
  const way = find(trail,-240,-140)
  assert.ok(way)
  assert.equal(crosses(way,blocks),false)
  assert.ok(long(way) < 780,'as the streets go: '+long(way))
  assert.ok(way.length < 60)
  // From elsewhere it is known at once, or nearly.
  assert.ok(trail.find(-144,-84,2000))
})

test('far from the player the streets are those of the maps', () => {
  // Nothing stands there yet: only the plan tells of the houses.
  const streets = []
  for (let i = -6; i < 6; i++) streets.push({points:[i*96+48,-360,i*96+48,360],width:12,name:'',cls:1})
  for (let j = -6; j < 6; j++) streets.push({points:[-600,j*56+28,600,j*56+28],width:12,name:'',cls:0})
  const city = ground({blocks:new Float32Array(blocks.flatMap(s => [s.x,s.z,s.w/2,s.d/2,0,20])),plan:{streets,blocks:[]}})
  const {geo,feet} = place([]), trail = createTrail(geo,feet)
  trail.use(city)
  assert.ok(trail.aim(240,140))
  const way = find(trail,-240,-140)
  assert.equal(crosses(way,blocks),false)
  assert.ok(long(way) < 800,'as the streets go: '+long(way))
})

test('a goal walled in has no way, and says so', () => {
  const {geo,feet} = place([wall(0,-20,44,4),wall(0,20,44,4),wall(-20,0,4,44),wall(20,0,4,44)]), trail = createTrail(geo,feet)
  assert.ok(trail.aim(0,0))
  assert.equal(find(trail,80,0),null)
})

test('through Venice the line goes over the bridges, from the car to the church', () => {
  const inside = (r,x,z) => { let k = false; for (let i = 0, j = r.length-2; i < r.length; j = i, i += 2) if ((r[i+1] > z) !== (r[j+1] > z) && x < (r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) k = !k; return k }
  const land = shores(), water = (x,z) => inside(LAGOON,x,z) && !land.some(r => inside(r,x,z))
  const geo = geometry({shapes:[...venice({plain:true}).solids,...solids(WORKS)]},new Vector3()), trail = createTrail(geo,body(geo,water),HILLS)
  let from = spot(432,40.3)
  for (const b of two.beats.filter(b => b.kind === 'go' && b.on && b.place !== 'gate')) {
    assert.ok(trail.aim(b.on[0],b.on[1]),b.place)
    const way = find(trail,from[0],from[1])
    assert.ok(way,'to '+b.place)
    assert.ok(Math.hypot(way.at(-2)-b.on[0],way.at(-1)-b.on[1]) < 5,b.place)
    from = b.on
  }
})

test('what is asked: a post is led to, a fight leaves only the pin', () => {
  const camp = {id:'a',x:50,z:0,name:'Chốt A'}, battle = {camp,inside:null,camps:{list:[camp],engaged:false,at:null,target:() => ({x:52,z:4,high:1.5})}}, p = {x:0,z:0}
  const at = (beat,place = null) => ({beat,place,now:{done:false}})
  const go = seek({story:at({kind:'go',goal:'Đi',place:'x'},{x:9,y:-19.2,z:9}),battle,p})
  assert.ok(go.arrow && go.way && go.name === 'Đi')
  const post = seek({story:at({kind:'post',goal:'Chiếm',post:'a'}),battle,p})
  assert.ok(post.arrow && post.x === 50)
  battle.camps.engaged = true
  assert.equal(seek({story:at({kind:'post',goal:'Chiếm',post:'a'}),battle,p}).arrow,false)
  const fight = seek({story:at({kind:'fight',goal:'Hạ'}),battle,p},go)
  assert.ok(fight.x === 9 && !fight.arrow && !fight.way)
  assert.equal(seek({story:at({kind:'fight',goal:'Hạ'}),battle,p},null),null)
  assert.equal(seek({story:at({kind:'talk'}),battle,p},go),null)
  const hold = {kind:'hold',goal:'Giữ',place:'x',within:15}
  assert.equal(seek({story:at(hold,{x:9,y:-19.2,z:0}),battle,p}).arrow,false)
  assert.equal(seek({story:at(hold,{x:40,y:-19.2,z:0}),battle,p}).arrow,true)
  battle.camps.engaged = false
  // Inside it, to what is to be done there.
  battle.camps.at = camp
  const work = seek({story:at({kind:'post',goal:'Chiếm',post:'a'}),battle,p})
  assert.ok(work.arrow && !work.way && work.x === 52)
  battle.camps.target = () => null
  assert.equal(seek({story:at({kind:'post',goal:'Chiếm',post:'a'}),battle,p}).arrow,false)
  battle.camps.at = null
  assert.equal(seek({story:null,battle,p}).name,'Chiếm Chốt A')
})

test('the line shortens as he goes, and is drawn anew when he strays', () => {
  const {geo,feet} = place(blocks), position = new Vector3(-240,-19,-140)
  const story = {beat:{kind:'go',goal:'Đi',place:'x'},place:{x:240,y:-19.2,z:140},now:{done:false}}
  const guide = createGuide({geo,feet,hills:[],motor:{position},story,battle:{},arms:{}})
  const run = s => { for (let t = 0; t < s; t += 1/60) guide.step(1/60) }
  run(3)
  const first = long(guide.way)
  position.set(guide.way[4],-19,guide.way[5])
  run(.5)
  assert.ok(long(guide.way) < first)
  assert.equal(guide.marks()[0].way,guide.way)
  position.set(-48,-19,-252)
  run(4)
  assert.ok(Math.hypot(guide.way[2]-position.x,guide.way[3]-position.z) < 8)
  assert.equal(crosses(guide.way,blocks),false)
  position.set(236,-19,138)
  run(.5)
  assert.equal(guide.way,null)
  assert.ok(guide.goal)
})
