// Houses in which someone is held (src/soldier/story/locks.js): shut on every
// side, the key on the leader of those outside, TNT for who is in a hurry, and
// never a way in that is lost.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {createLocks,doorsOf,barsOf,lockSolids} from '../src/soldier/story/locks.js'
import {createDirector} from '../src/soldier/story/director.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {pickHouse} from '../src/soldier/story/houses.js'
import {HILLS,HOUSES,PORCH,WORKS} from '../src/soldier/story/isle.js'
import {doors,lagoon,openings,rooms} from '../src/soldier/rooms/plans.js'
import {gap} from '../src/soldier/slots.js'
import {createDrums} from '../src/soldier/drums.js'
import {createGround} from '../src/soldier/ground.js'
import {solids,out} from '../src/soldier/posts.js'
import {into} from '../src/soldier/story/quarters.js'
import {one} from '../src/soldier/story/one.js'
import {two} from '../src/soldier/story/two.js'
import {three} from '../src/soldier/story/three.js'
import {five,heldIn} from '../src/soldier/story/five.js'
import {isle as island} from '../src/coast/isle/index.js'
import {inland,local} from '../src/coast/isle/layout.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'

const solid = d => ({x:d.x,y:d.y+d.h/2,z:d.z,w:d.w,h:d.h,d:d.d,yaw:d.yaw,tag:'break',...d.camera === false && {camera:false}})

// ---- a chapter with one such house, and nobody in the city but who is told of -----------
function world(chapter, {houses = rooms, me = [0,0], following = false, facts = {}, rolls = {}, reaches = true} = {}) {
  const ctx = {scene:new Scene()}, slots = lockSolids(ctx,chapter,houses), motor = {position:new Vector3(me[0],-19.1,me[1])}
  const ground = {ready:true,known:() => true,settle:(x,z) => [Math.floor(x),Math.floor(z)],height:() => -19.1,route:() => reaches ? [[0,0]] : null,relook() {}}
  const him = {me:true,down:false,position:motor.position,ground}, crew = {list:[him],up:() => crew.list.filter(c => !c.down),nearest:() => him}
  const foes = {men:[],following}, battle = {}, told = [], alarms = [], bells = []
  battle.told = m => told.push(m.news?.head)
  const patrols = {teams:[],cleared:new Set(),alarm:name => alarms.push(name),ahead:[]}, inner = {alarm:id => alarms.push('rooms '+id)}
  let run = null
  const pick = (b,lots) => b.indoors ? pickHouse(b.house ? houses.filter(h => h.plan === b.house) : chapter.houses ?? houses,motor.position,lots) : {x:0,y:-19.2,z:0}
  const story = createDirector(chapter,{pick,run:r => { if (r) run = r; return run },fight() {},won:() => false,waiting:() => false,progress:() => ({beaten:0,share:0}),cleared:p => patrols.cleared.has(p) || locks.passed(p),spot:() => ({position:motor.position.toArray(),yaw:0})},() => .3)
  Object.assign(story.now.facts,facts); Object.assign(story.now.run.rolls,rolls)
  const loot = {list:[],add:(kind,at,id) => { const l = {kind,p:at,id}; loot.list.push(l); return l }}
  const locks = createLocks(ctx,{chapter,houses,slots,crew,motor,foes,ground,battle,say:b => bells.push(b),loud:b => bells.push(b),loot,pick})
  locks.link({patrols,rooms:inner})
  const step = (s = .1) => { for (let t = 0; t < s-1e-9; t += .05) locks.step(.05,story.now) }
  const go = (x,z,y = motor.position.y) => { motor.position.set(x,y,z) }
  // Those before the house, their leader first.
  const guard = (place,at) => { const men = [0,1,2].map(k => ({on:true,dead:false,gen:1,role:k ? null : 'captain',march:{position:new Vector3(at[0]+k,-19.1,at[1])}})); patrols.teams.push({place,men,n:3}); return men }
  return {ctx,slots,locks,story,now:story.now,patrols,motor,crew,foes,battle,alarms,told,bells,loot,step,go,guard,at:k => { story.now.save = {at:k,spot:{position:motor.position.toArray(),yaw:0},facts:{...story.now.facts}}; story.back(1,false) },lock:id => locks.all.find(l => l.id === id)}
}
const ahead = (d,far) => [d.x-Math.sin(d.yaw)*d.n*far,d.z-Math.cos(d.yaw)*d.n*far]
const slot = (w,d) => w.slots.slots[d.slot]
const choice = c => c.beats.findIndex(b => b.kind === 'choose')

test('every way into a house of the island is a door, and with all of them shut no way leads in', () => {
  const town = island(true).solids, works = solids(WORKS), shut = HOUSES.flatMap(h => doorsOf(h).map(solid))
  const lay = more => { const geo = geometry({shapes:[...town,...works,...more]},new Vector3()); return createGround(geo,body(geo,(x,z) => inland(...local(x,z)) < 0),HILLS) }
  for (const h of HOUSES) {
    const all = doorsOf(h), from = out(h,h.ways[0][0],h.Z+5)
    const ways = more => { const g = lay(more); for (let n = 0; n < 700; n++) g.step(new Vector3(h.x,0,h.z)); const a = g.settle(from.x,from.z); return h.rooms.map(([,x0,z0,x1,z1]) => { const p = out(h,(x0+x1)/2+1.6,(z0+z1)/2-1.6), b = g.settle(p.x,p.z); return !!g.route(a[0]+.5,a[1]+.5,b[0]+.5,b[1]+.5,16000) }) }
    assert.ok(ways(shut).every(w => !w),h.id+' shut')
    // Each by itself lets one in, to all of it.
    for (const [k,d] of all.entries()) {
      assert.ok(ways(shut.filter(s => Math.hypot(s.x-d.x,s.z-d.z) > .1)).every(Boolean),h.id+' '+k)
      // `n`: which way is in.
      const [x,z] = into(h,...ahead(d,-2)), [u,v] = into(h,...ahead(d,2))
      assert.ok(Math.abs(x) < h.X && Math.abs(z) < h.Z && (Math.abs(u) > h.X || Math.abs(v) > h.Z),h.id+' '+k)
    }
  }
  // Their guards stand before the front door.
  for (const side of ['w','e']) { const h = HOUSES.find(h => h.id === side), [x,z] = into(h,PORCH[side][0],PORCH[side][1]); assert.ok(Math.abs(x-h.ways[0][0]) < 1 && z > h.Z+3 && z < h.Z+8,side) }
})

test('a house of the city is shut at every door and barred at every window; bars stop a man and nothing else', () => {
  for (const r of rooms) {
    assert.equal(doorsOf(r).length,doors(r).length)
    assert.equal(barsOf(r).length,openings(r).filter(o => !o.door).length)
  }
  const w = world(three,{houses:[...rooms,...three.houses],me:[-20,-1890],facts:{}})
  w.at(0); w.step()
  const l = w.lock('boatmen'), h = three.houses[0]
  assert.equal(l.h,h)
  assert.ok(!l.off && w.now.places.boatmen.house === h.plan,'held from the first beat on')
  assert.ok(l.doors.length && l.doors.every(d => slot(w,d).y > -30 && slot(w,d).camera !== false))
  const bars = w.slots.slots.slice(l.first+l.doors.length,l.first+l.doors.length+barsOf(h).length)
  assert.ok(bars.every(b => b.camera === false && b.y > -30))
})

test('the leader has the key: he drops it, whoever walks over it has it, and a door opens before him', () => {
  const w = world(three,{houses:[...rooms,...three.houses],me:[-20,-1890]})
  w.at(0); w.step()
  const l = w.lock('boatmen'), d = l.doors[0], [x,z] = ahead(d,4), men = w.guard('boatmen',[x,z])
  w.step()
  assert.equal(l.man,men[0])
  // At a door: that it is shut, and who has the key.
  w.go(...ahead(d,1.2)); w.step()
  assert.equal(w.battle.news.head,'Cửa khoá')
  assert.match(w.battle.news.line,/Toán trưởng/)
  assert.equal(d.state,0)
  w.go(...ahead(d,30))
  const clear = w.story.chapter.beats.findIndex(b => b.kind === 'clear' && b.place === 'boatmen'), beat = w.story.chapter.beats[clear]
  assert.ok(w.locks.toward(w.now,beat).who)
  assert.match(w.locks.words(w.now,beat),/toán trưởng/)
  men[0].dead = true; w.step()
  assert.ok(w.now.places['boatmen-key'] && l.mesh.visible && !w.now.broken['boatmen-key'])
  assert.ok(w.locks.toward(w.now,beat).key)
  w.go(x,z); w.step()
  assert.equal(w.battle.news.head,'Đã lấy chìa khoá')
  assert.ok(w.now.broken['boatmen-key'] && !w.now.places['boatmen-key'] && !l.mesh.visible)
  assert.ok(w.locks.toward(w.now,beat).shut)
  // Quietly: nobody is roused.
  w.go(...ahead(d,1.2)); w.step()
  assert.equal(w.now.broken[d.id],2)
  assert.ok(slot(w,d).y < -30)
  assert.deepEqual(w.alarms,[])
  w.go(...ahead(d,-2)); w.step()
  assert.equal(w.locks.toward(w.now,beat),undefined)
})

test('the key lies where its bearer fell though his body is another man’s in the same moment', () => {
  const w = world(three,{houses:[...rooms,...three.houses],me:[-20,-1890]})
  w.at(0); w.step()
  const l = w.lock('boatmen'), [x,z] = ahead(l.doors[0],4), [m] = w.guard('boatmen',[x,z])
  w.step()
  assert.equal(l.man,m)
  const {gen} = m, fell = {...m.march.position}
  // As foes.js does it: down, and up again far off as somebody else.
  Object.assign(m,{gen:gen+1,last:{gen,x:fell.x,y:fell.y,z:fell.z},dead:false})
  Object.assign(m.march.position,{x:x+60,z:z+60})
  w.step()
  const key = w.now.places['boatmen-key']
  assert.ok(key && Math.hypot(key.x-fell.x,key.z-fell.z) < 3,JSON.stringify(key))
})

test('with the key and one door open the nearest is still the way in, and is said to be shut if it is', () => {
  const w = world(five,{me:[HOUSES[0].x,HOUSES[0].z]})
  w.at(five.beats.findIndex(b => b.kind === 'use' && b.place === 'captives')); w.step()
  const l = w.lock('prison'), beat = w.story.beat, [near,other] = l.doors
  w.now.broken[other.id] = 1; w.now.broken['prison-open'] = 1
  w.go(...ahead(near,6),near.y); w.step()
  let to = w.locks.toward(w.now,beat)
  assert.ok(to.x === other.x && to.z === other.z && !to.shut)
  w.now.broken['prison-key'] = 1; w.step()
  to = w.locks.toward(w.now,beat)
  assert.ok(to.x === near.x && to.z === near.z && to.shut)
  w.go(...ahead(near,1),near.y); w.step()
  assert.equal(near.state,2)
  assert.ok(!w.locks.toward(w.now,beat).shut)
})

test('a key that cannot be got, or that nobody has any more, is his at once', () => {
  // No way to where it lies.
  let w = world(three,{houses:[...rooms,...three.houses],me:[-20,-1890],reaches:false})
  w.at(0); w.step()
  let l = w.lock('boatmen'), men = w.guard('boatmen',ahead(l.doors[0],9))
  w.step(); men[0].dead = true; w.step()
  assert.ok(w.now.places['boatmen-key'])
  w.go(...ahead(l.doors[0],15)); w.step(2.5)
  assert.ok(w.now.broken['boatmen-key'],'handed over')
  // They are all down, and it was never seen to fall.
  w = world(three,{houses:[...rooms,...three.houses],me:[-20,-1890]})
  w.at(0); w.step(); w.patrols.cleared.add('boatmen'); w.step()
  assert.ok(w.now.broken['boatmen-key'])
  // He fell on the far side of a wall, inside.
  w = world(three,{houses:[...rooms,...three.houses],me:[-20,-1890]})
  w.at(0); w.step(); l = w.lock('boatmen'); men = w.guard('boatmen',ahead(l.doors[0],9)); w.step()
  men[0].march.position.set(l.h.middle.x,-19.1,l.h.middle.z); men[0].dead = true; w.step()
  assert.ok(w.now.broken['boatmen-key'])
  // Taken off the field and not shot (`gen`), he has it still, whoever is next.
  w = world(three,{houses:[...rooms,...three.houses],me:[-20,-1890]})
  w.at(0); w.step(); men = w.guard('boatmen',[0,0]); w.step()
  men[0].on = false; w.step()
  assert.equal(w.lock('boatmen').man,men[1])
  assert.ok(!w.now.broken['boatmen-key'] && !w.now.places['boatmen-key'])
})

test('TNT opens it at any time and rouses them all; a small bang, or one aside, does not', () => {
  const w = world(five,{rolls:{held:0}}), h = HOUSES[0]
  w.at(0); w.go(...ahead(doorsOf(h)[0],20),-20.6); w.step()
  const l = w.lock('prison'), d = l.doors[1], at = far => { const [x,z] = ahead(d,far); return {x,y:d.y+.3,z} }
  assert.ok(!l.off && l.doors.every(d => !d.state))
  w.locks.blast(at(1),.5); w.locks.blast(at(4),1); w.locks.blast(at(9),1.8)
  assert.equal(d.state,0)
  assert.equal(w.locks.near(at(1).x,at(1).z),d)
  assert.ok(!w.locks.passed('gate'))
  w.locks.blast(at(1),1.8); w.step()
  assert.equal(w.now.broken[d.id],1)
  assert.ok(l.doors.filter(o => o !== d).every(o => !o.state),'the others hold')
  assert.deepEqual([...w.alarms].sort(),['gate','rooms prison'])
  assert.ok(w.bells.includes('crash') && w.locks.passed('gate'))
  assert.ok(!w.locks.toward(w.now,{kind:'break',what:['r1']}) || w.locks.toward(w.now,{kind:'break',what:['r1']}).x === d.x)
  // One close by has done for a grenade right in the door too.
  const e = l.doors[2], [x,z] = ahead(e,.8)
  w.locks.blast({x,y:e.y+.2,z},.75)
  assert.equal(w.now.broken[e.id],1)
})

test('there is TNT not far from a door for who wants it at once, and only one box', () => {
  for (const [chapter,opt] of [[three,{houses:[...rooms,...three.houses],me:[-20,-1890]}],[five,{}]]) {
    const w = world(chapter,opt)
    w.at(0); w.step()
    if (chapter === five) { w.go(...ahead(doorsOf(HOUSES[0])[0],20),-20.6); w.step(1) }
    const box = w.loot.list.filter(o => o.id === 'tnt-'+chapter.locks[0].id)
    assert.equal(box.length,1,chapter.title)
    assert.ok(box[0].holds.tnt >= 1)
    assert.ok(chapter.locks[0].id !== 'prison' || Math.min(...w.lock('prison').doors.map(d => gap(d,box[0].p.x,box[0].p.z))) < 26)
    w.locks.reset(); w.step()
    assert.equal(w.loot.list.filter(o => o.id === 'tnt-'+chapter.locks[0].id).length,1)
  }
})

test('after a fall doors and key are as they were at the beat he comes back to', () => {
  const w = world(five,{rolls:{held:0}}), l = () => w.lock('prison')
  w.at(8); w.step()
  const door = l().doors[0]
  w.now.save = {at:8,spot:null,facts:{}}; w.step()
  w.now.places['prison-key'] = {x:1,y:2,z:3}
  w.now.save = {at:9,spot:null,facts:{}}; w.step()
  delete w.now.places['prison-key']; w.now.broken['prison-key'] = 1
  Object.assign(w.now.broken,{[door.id]:1,'prison-open':1,r1:1}); w.step()
  assert.equal(door.state,1)
  w.locks.reset(); w.locks.back(w.now); w.step()
  assert.equal(door.state,0)
  assert.deepEqual(w.now.places['prison-key'],{x:1,y:2,z:3})
  assert.ok(!w.now.broken['prison-key'] && !w.now.broken['prison-open'] && w.now.broken.r1)
  // Those who had it are down for good: it is not to be had again.
  w.now.broken['prison-key'] = 1
  delete w.now.save.locks.keys['prison-key']; w.patrols.cleared.add('gate')
  w.locks.back(w.now)
  assert.equal(w.now.broken['prison-key'],1)
})

test('to break in before one is asked is to choose: once, and nothing is asked again', () => {
  // The guardhouses: whoever the dice have there, and the other is gone.
  for (const held of [0,1]) for (const side of ['w','e']) for (const lam of ['lam','ha']) {
    const w = world(five,{rolls:{held},facts:{held:lam}})
    w.at(0); w.step()
    const l = w.lock(side), d = l.doors[0], [x,z] = ahead(d,1)
    w.go(...ahead(d,8),-20.6); w.now.queue = []; w.step()
    assert.ok(w.now.queue.some(([,line]) => /Chỉ kịp cứu một/.test(line)),'he is told first')
    w.locks.blast({x,y:d.y+.2,z},1.8); w.step()
    const who = w.now.facts.engineer
    assert.equal(heldIn(who,held),side)
    assert.ok(w.now.broken['engineer-early'])
    const line = w.now.queue.find(([,line]) => /Nhà bên kia/.test(line))[1]
    assert.match(line,who === 'power' ? /chọn kỹ sư điện/ : lam === 'lam' ? /chọn kỹ sư Hà/ : /chọn cô kỹ sư sóng/)
    assert.ok(w.lock(side === 'w' ? 'e' : 'w').off && !l.off,'nobody is held at the other end')
    // The choice is passed over, and his part follows.
    const left = five.beats.filter(b => b.kind === 'choose' && !(b.quiet && w.now.broken[b.quiet]))
    assert.equal(left.length,0)
  }
  // The two boatmen, before the choice and while it is asked.
  for (const at of [0,choice(three)]) {
    const w = world(three,{houses:[...rooms,...three.houses],me:[-20,-1890]})
    w.at(at); w.step()
    const l = w.lock('boatmen'), d = l.doors[0], [x,z] = ahead(d,1)
    w.locks.blast({x,y:d.y+.2,z},1.8)
    assert.equal(w.now.facts.port,'boatmen')
    w.now.line = null; w.now.queue = []
    w.step(); w.story.step(.05,[{x:0,z:0,down:false}]); w.step()
    assert.notEqual(w.story.beat.kind,'choose')
    assert.equal(w.now.queue.filter(([,l]) => /tàu đạn đành/.test(l)).length+(w.now.line && /tàu đạn đành/.test(w.now.line.text) ? 1 : 0),1,'told, and once')
    if (at) assert.equal(w.story.beat.place,'boatmen')
  }
})

test('chosen otherwise, nobody is held there any more; and a house he has been by is not the one', () => {
  const w = world(three,{houses:[...rooms,...three.houses],me:[-20,-1890]})
  w.at(0); w.step()
  w.now.facts.port = 'ship'; w.step()
  assert.ok(w.lock('boatmen').off && w.now.places.boatmen,'not while he is by')
  w.go(400,-1700); w.step()
  assert.ok(!w.now.places.boatmen)
  const v = world(one), r = rooms[0]
  assert.equal(one.locks[0].from,choice(one))
  v.at(0); v.step()
  assert.ok(v.lock('family').off && !v.now.places.family)
  v.go(r.box[2]+5,r.middle.z); v.step()
  assert.ok(v.locks.knows(r) && !rooms.every(v.locks.knows))
  v.at(choice(one)); v.step()
  assert.ok(v.now.places.family.house && !v.lock('family').off)
})

test('what the story draws later is what is there from the start', () => {
  for (const house of [0,1,2]) {
    const w = world(two,{rolls:{house},houses:[...rooms,...lagoon],me:[1200,300]})
    w.at(0); w.step()
    const at = structuredClone(w.now.places.held), k = two.beats.findIndex(b => b.indoors && b.roll[1] === house)
    assert.equal(at.house,two.beats[k].house)
    // The director's own way, without it.
    delete w.now.places.held
    w.story.now.save = {at:k,spot:null,facts:{}}; w.story.back(1,false); w.story.step(.05,[{x:0,z:0,down:false}])
    const q = w.now.places.held
    assert.deepEqual([q.x,q.z,q.house,q.cell],[at.x,at.z,at.house,at.cell])
  }
})

test('who follows sees doors and key as they are told of, and settles nothing himself', () => {
  const w = world(five,{following:true,rolls:{held:0}})
  w.now.at = 9
  const door = () => w.lock('prison').doors[0]
  w.go(...ahead(doorsOf(HOUSES[0])[0],1),-20.6); w.step()
  w.now.places['prison-key'] = {x:1,y:-20.7,z:3}; w.step()
  assert.ok(w.lock('prison').mesh.visible)
  delete w.now.places['prison-key']; w.now.broken['prison-key'] = 1
  const before = JSON.stringify(w.now); w.step(1)
  assert.equal(JSON.stringify(w.now),before)
  assert.equal(door().state,0)
  w.now.broken[door().id] = 2; w.step(1)
  assert.equal(door().state,2)
  assert.ok(slot(w,door()).y < -30 && door().swing === 1)
})

// ---- those before the house (patrol.js) ----------------------------------------------
test('men who hold a place are there before any beat asks, whole but for those he shot, and come in once it is broken into', () => {
  const men = [], me = {me:true,shots:0,position:new Vector3(40,-19.1,0),velocity:new Vector3()}
  const crew = {list:[me],up:() => [me],off:(x,z) => Math.hypot(x-me.position.x,z-me.position.z),nearest:() => me}
  let seen = false
  const foes = {men,watched:() => seen,enlist(p,skill,o) { const m = {...o,on:true,dead:false,calm:true,gen:1,seen:false,march:{position:new Vector3(p.x,-19.1,p.z)}}; men.push(m); return m },dismiss(m) { m.on = false }}
  const ground = {ready:true,open:() => true,height:() => -19.2,settle:(x,z) => [x,z],route:() => [[0,0]],straight:() => true,paved:() => true}
  const p = createPatrols({foes,ground,motor:me,camera:{position:new Vector3()},crew,battle:{state:'calm'},say() {}}), there = () => men.filter(m => m.on && !m.dead)
  p.ahead = [{place:'gate',captors:3,shields:1,led:true,at:{x:0,y:-19.2,z:0}}]
  // Not before his eyes, but by and by all the same.
  seen = true; p.step(.1,{at:2},{kind:'talk'},null)
  assert.equal(there().length,0)
  seen = false; for (let k = 0; k < 10; k++) p.step(.1,{at:2},{kind:'talk'},null)
  assert.equal(there().length,4)
  const chief = there().filter(m => m.role === 'captain')
  assert.ok(chief.length === 1 && !chief[0].plate && there().filter(m => m.plate).length === 1)
  // Two are shot; he goes far off, and comes back: the others, and no more.
  for (const m of there().filter(m => !m.role).slice(0,2)) { m.dead = true; m.home.killed(m) }
  me.position.x = 300; p.step(.1,{at:3},{kind:'talk'},null)
  assert.equal(there().length,0)
  me.position.x = 40; for (let k = 0; k < 10; k++) p.step(.1,{at:3},{kind:'talk'},null)
  assert.equal(there().length,2)
  assert.ok(there().some(m => m.role === 'captain'))
  p.alarm('gate')
  assert.ok(p.teams[0].mode === 'chase' && p.teams[0].roams && p.engaged)
  // After a fall they are whole again.
  p.reset(false,true); p.ahead = [{place:'gate',captors:3,shields:1,led:true,at:{x:0,y:-19.2,z:0}}]
  for (let k = 0; k < 10; k++) p.step(.1,{at:3},{kind:'talk'},null)
  assert.equal(there().length,4)
  // Room for three only as he comes back, and those three are down already:
  // nobody is waited for who can never come.
  const [,,,last] = there(), cells = there().slice(0,3).map(m => [Math.floor(m.march.position.x),Math.floor(m.march.position.z)].join())
  for (const m of there()) if (m !== last) { m.dead = true; m.home.killed(m) }
  me.position.x = 300; p.step(.1,{at:3},{kind:'talk'},null)
  ground.open = (x,z) => cells.includes([x,z].join())
  me.position.x = 40; assert.ok(!p.cleared.has('gate'))
  for (let k = 0; k < 10; k++) p.step(.1,{at:3},{kind:'talk'},null)
  assert.ok(p.cleared.has('gate') && !there().length)
})

test('looked at without a break they still come: on a round from where nobody looks, or after a while', () => {
  const men = [], me = {me:true,shots:0,position:new Vector3(40,-19.1,0),velocity:new Vector3()}
  const crew = {list:[me],up:() => [me],off:(x,z) => Math.hypot(x-me.position.x,z-me.position.z),nearest:() => me}
  let eyes = () => false
  const foes = {men,watched:(x,y,z) => eyes(x,z),enlist(p,skill,o) { const m = {...o,on:true,dead:false,calm:true,gen:1,seen:false,march:{position:new Vector3(p.x,-19.1,p.z)}}; men.push(m); return m },dismiss(m) { m.on = false }}
  const ground = {ready:true,known:() => true,open:() => true,height:() => -19.2,settle:(x,z) => [Math.floor(x),Math.floor(z)],route:() => [[0,0]],straight:() => true,paved:() => true}
  const r = rooms.find(r => r.plan === 'bank'), cell = r.cells.findIndex(c => c.hold), there = () => men.filter(m => m.on && !m.dead)
  const begin = () => { for (const m of men) m.on = false; const p = createPatrols({foes,ground,motor:me,camera:{position:new Vector3()},crew,battle:{state:'calm'},say() {},rooms}); p.ahead = [{place:'family',captors:3,at:{...r.at(r.cells[cell].hold),y:-19.1,house:r.plan,cell}}]; return (n) => { for (let k = 0; k < n; k++) p.step(.1,{at:2},{kind:'talk'},null) } }
  me.position.set(r.box[2]+14,-19.1,r.middle.z)
  begin()(10)
  const chief = there().find(m => m.role === 'captain'), start = chief.march.position.clone()
  // Only that one spot is looked at: he comes at once, from elsewhere.
  eyes = (x,z) => Math.hypot(x-start.x,z-start.z) < 2
  begin()(10)
  const other = there().find(m => m.role === 'captain')
  assert.ok(other && other.march.position.distanceTo(start) > 2)
  // Everything is: not at once, but not never.
  eyes = () => true
  const go = begin(), off = crew.off(...Object.values(r.at(r.cells[cell].hold)))
  if (off > 30) { go(20); assert.equal(there().length,0) }
  go(130)
  assert.equal(there().length,4)
})

test('no drums are stood before a door that is shut, though it looks like a wall', () => {
  const w = world(one,{facts:{first:'family'}})
  w.step()
  // At every house there may be a lock on, whichever it is this time.
  for (const r of rooms) for (const d of doorsOf(r)) { assert.ok(w.locks.before(...ahead(d,1.4)),r.plan); assert.ok(!w.locks.before(...ahead(d,9)),r.plan) }
  const ctx = {scene:new Scene(),u:{night:{value:0},sun:{value:new Vector3(0,1,0)}}}, wall = i => i < 0
  const ground = {ready:true,known:() => true,open:i => !wall(i),paved:i => !wall(i)}
  const put = keep => { const drums = createDrums(ctx); drums.use(ground,{below:() => ({y:-19.1})}); if (keep) drums.keep(keep); for (let k = 0; k < 400; k++) drums.step(.02,{x:20,y:-19.1,z:0},() => false); return drums.list.map(t => t.p.z) }
  const all = put()
  assert.ok(all.length > 3)
  const door = z => Math.abs(z-all[0]) < 5
  assert.ok(put((x,z) => !door(z)).every(z => Math.abs(z-all[0]) > 3))
})

test('nobody is put at a house in the moment its doors go shut: the ways there are still the old ones', () => {
  const w = world(one,{facts:{first:'family'}}), k = choice(one)
  w.at(k)
  let first = null
  for (let n = 0; n < 40 && !first; n++) { w.step(.05); first = w.patrols.ahead.find(o => o.place === 'family') }
  assert.equal(first?.wait,true)
  w.step(.4)
  assert.equal(w.patrols.ahead.find(o => o.place === 'family').wait,false)
  // Told so, none of them comes, not for the beat that asks for them either.
  const men = [], me = {me:true,shots:0,position:new Vector3(40,-19.1,0),velocity:new Vector3()}
  const crew = {list:[me],up:() => [me],off:(x,z) => Math.hypot(x-me.position.x,z-me.position.z),nearest:() => me}
  const foes = {men,watched:() => false,enlist(p,skill,o) { const m = {...o,on:true,dead:false,calm:true,gen:1,march:{position:new Vector3(p.x,-19.1,p.z)}}; men.push(m); return m },dismiss(m) { m.on = false }}
  const ground = {ready:true,open:() => true,height:() => -19.2,settle:(x,z) => [x,z],route:() => [[0,0]],straight:() => true,paved:() => true}
  const p = createPatrols({foes,ground,motor:me,camera:{position:new Vector3()},crew,battle:{state:'calm'},say() {}}), at = {x:0,y:-19.2,z:0}, beat = {kind:'clear',place:'x',captors:3}
  p.ahead = [{place:'x',captors:3,at,wait:true}]
  for (let n = 0; n < 10; n++) p.step(.1,{at:2},beat,at)
  assert.equal(men.length,0)
  p.ahead = [{place:'x',captors:3,at,wait:false}]
  for (let n = 0; n < 10; n++) p.step(.1,{at:2},beat,at)
  assert.ok(men.length > 2)
})
