// Those who stand about in a chapter (../src/soldier/story/crowd.js), with the
// city's own bodies: how many are drawn, in how many draws, and where.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PerspectiveCamera,Scene,ShaderMaterial,Vector3} from 'three'
import {readKit} from '../src/render/kit.js'
import {createCrowd,OUT,SEVEN} from '../src/soldier/story/crowd.js'
import {seven} from '../src/soldier/story/seven.js'
import {LAUNCH,scene as sceneOf7} from '../src/soldier/story/seven-scene.js'
import {LAKE,ROCK} from '../src/island/sights/zones.js'

const wash = readFileSync('src/render/wash.frag','utf8'), bin = readFileSync('data/street/kit.bin'), kit = readKit(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length))
const world = () => ({scene:new Scene(),camera:new PerspectiveCamera(),u:{night:{value:0},sun:{value:new Vector3()}},kit:Promise.resolve(kit),material:({name}) => new ShaderMaterial({name,fragmentShader:wash})})
const seen = ctx => { const all = []; ctx.scene.traverse(o => { if (o.isMesh && o.visible) all.push({name:o.name,n:o.geometry.isInstancedBufferGeometry ? o.geometry.instanceCount : 1}) }); return all }
const people = ctx => seen(ctx).filter(m => m.name.startsWith('Sidewalk')), count = list => list.reduce((n,m) => n+m.n,0)

test('several who stand there are one draw for each body among them, and none from afar', async () => {
  const ctx = world(), crowd = createCrowd(ctx,SEVEN.map(({seed},k) => ({seed,x:k,y:0,z:0,yaw:0}))), near = new Vector3(3,2,6)
  await ctx.kit; await null
  crowd.step(.1,near)
  assert.equal(count(people(ctx)),SEVEN.length)
  assert.ok(people(ctx).length <= 5,people(ctx).length+' draws')
  crowd.n = OUT; crowd.step(.1,near)
  assert.equal(count(people(ctx)),OUT)
  crowd.step(.1,new Vector3(400,0,0)); assert.equal(people(ctx).length,0)
  crowd.n = 0; crowd.step(.1,near); assert.equal(people(ctx).length,0)
  // Nobody walks through one of them, and they look round at him.
  crowd.n = SEVEN.length
  const body = new Vector3(3.1,0,.1)
  for (let k = 0; k < 40; k++) crowd.step(.1,near,body)
  assert.ok(crowd.actors.every(a => Math.hypot(a.x-body.x,a.z-body.z) > .44))
})

test('chapter 7: as many by the bus as are said to be, those in it seen till it is open, and the boat comes in', async () => {
  const ctx = world(), bus = seven.breaks.find(b => b.kind === 'bus'), motor = {position:new Vector3(bus.x,bus.y,bus.z+12)}, s = sceneOf7({ctx,kit:{},motor,blaze:{burn() {}}},bus), story = {chapter:seven}
  const now = (facts, more = {}) => ({facts,broken:{},places:{},at:40,woke:0,...more}), has = name => seen(ctx).some(m => m.name === name)
  await ctx.kit; await null
  ctx.camera.position.set(bus.x,bus.y+2,bus.z+12)
  const by = {places:{nguoi:{}}}
  for (const [state,out,inside] of [[now({}),0,true],[now({bus:'stay'}),0,true],[now({bus:'stay',folk:'saved'},by),7,false],[now({bus:'stay',folk:'lost'},{broken:{lua:1}}),0,false],[now({bus:'stay',folk:'lost'},{...by,broken:{lua:1}}),4,false],[now({bus:'on'},{broken:{lua:1}}),0,false]]) {
    s.step(.1,state,story)
    assert.deepEqual([count(people(ctx)),has('Story seated')],[out,inside],JSON.stringify(state.facts))
  }
  // She who counts is not among the four.
  assert.ok(SEVEN.slice(OUT).some(p => p.seed === 78))
  const inside = (r,x,z) => { let k = false; for (let i = 0, j = r.length-2; i < r.length; j = i, i += 2) if ((r[i+1] > z) !== (r[j+1] > z) && x < (r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) k = !k; return k }
  const boat = ctx.scene.children.find(o => o.name === 'Story launch'), at = seven.beats.findIndex(b => b.place === 'ho'), [lies] = seven.boats
  ctx.camera.position.set(4222,-17,-45); motor.position.set(4222,-19.2,-45)
  s.reset(now({}))
  s.step(.1,now({lam:'dead'}),story); assert.equal(boat.visible,false)
  s.step(.1,now({lam:'alive'},{at}),story); assert.ok(boat.visible && Math.hypot(boat.position.x-LAUNCH.out[0],boat.position.z-LAUNCH.out[1]) < 1)
  for (let k = 0; k < 600; k++) {
    s.step(.1,now({lam:'alive'},{at,woke:1}),story)
    const {x,z} = boat.position, c = Math.cos(boat.rotation.y), t = Math.sin(boat.rotation.y)
    for (const [u,v] of [[1.3,4.6],[-1.3,4.6],[1.3,-4],[-1.3,-4]]) { const px = x+u*c+v*t, pz = z-u*t+v*c; assert.ok(inside(LAKE,px,pz) && !inside(ROCK,px,pz),'aground '+px+' '+pz) }
    assert.ok(Math.hypot(x-lies.x,z-lies.z) > 7)
  }
  assert.ok(Math.hypot(boat.position.x-LAUNCH.in[0],boat.position.z-LAUNCH.in[1]) < .2)
  // Whoever joins later, or comes back, finds her there.
  s.reset(now({})); s.step(.1,now({ha:'alive'},{at:at+9}),story); assert.ok(Math.abs(boat.position.z-LAUNCH.in[1]) < .2)
})

test('chapter 9: the same seven are where they are met, and by their horns from the assault on; with another company nobody is', async () => {
  const {nine} = await import('../src/soldier/story/nine.js'), {scene} = await import('../src/soldier/story/nine-scene.js'), {HORNS,MEET,WALL} = await import('../src/soldier/story/headquarters.js')
  const ctx = {...world(),lamps:[]}, motor = {position:new Vector3(0,-19.2,0),feet:{below:() => null}}
  let s = null
  const camps = {list:['h','fuel','radar','barracks','power'].map(id => ({id,owner:'mine',work:[0,0,0],down:[],x:9999,z:9999})),site:c => ({tasks:[],teams:[],...c}),light() {}}, foes = {men:[],hunters:0,dismiss() {},gate:() => null}
  s = scene({ctx,kit:{},motor,camps,foes,crew:{list:[],self:null,off:() => 999,up:() => []},battle:{state:'calm'},wrecks:{burst() {}}})
  await ctx.kit; await null
  ctx.camera.position.set(WALL.x,-17,WALL.z-8)
  const story = {chapter:nine,beat:nine.beats[2]}, now = (at, rolls = {}, facts = {}) => ({at,facts:{ally:'folk',...facts},broken:{},places:{},run:{rolls}}), paper = () => seen(ctx).some(m => m.name === 'Story order')
  const shown = [[now(2),true],[now(60,{end:0},{order:'got'}),true],[now(60,{end:1}),true],[now(60,{end:1},{order:'lost'}),false]]
  for (const [state,is] of shown) { s.watch(.1,null,state,story); assert.equal(paper(),is) }
  for (const [at,ally,[x,z],n] of [[nine.raid-1,'folk',MEET.folk,7],[nine.raid,'folk',HORNS,7],[nine.raid-1,'alone',MEET.folk,0]]) {
    ctx.camera.position.set(x,-17,z+14); motor.position.set(x,-19.2,z+9)
    s.watch(.1,null,now(at,{},{ally}),story)
    assert.equal(count(people(ctx)),n,at+ally)
    if (n) assert.ok(people(ctx).length <= 5)
  }
  assert.ok(nine.raid > 0 && Math.hypot(HORNS[0]-MEET.folk[0],HORNS[1]-MEET.folk[1]) > 60)
})
