import test from 'node:test'
import assert from 'node:assert/strict'
import {forSquad} from '../src/soldier/growth.js'
import {Vector3} from 'three'
import {isle as island} from '../src/coast/isle/index.js'
import {WATER,world,local,inland} from '../src/coast/isle/layout.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {createGround} from '../src/soldier/ground.js'
import {solids,out} from '../src/soldier/posts.js'
import {createDirector,met} from '../src/soldier/story/director.js'
import {createStealth} from '../src/soldier/story/stealth.js'
import {COSTS,createQuarters,grazes,into,inRoom} from '../src/soldier/story/quarters.js'
import {five,heldIn,isleScene} from '../src/soldier/story/five.js'
import {isle,BEACH,BOATS,BREAKS,CAPTIVES,CELL,DOORWAY,EAST,GATE,HEAD,HELD,HIDDEN,HILLS,HOUSES,LANDINGS,MAN,PRISON_ROOMS,RUNS,SIRENS,START,STATION,WATCH,WEST,WORKS} from '../src/soldier/story/isle.js'
import {createBanks} from '../src/soldier/afloat/banks.js'
import {SWIFT,along,fresh,helm,pursue,ram,road,spent} from '../src/soldier/quarry.js'
import {KINDS,advance,bump,launch,sail} from '../src/soldier/afloat/hull.js'
import {shore,outlines} from '../src/coast/shore/index.js'
import {SHORE} from '../src/island/water/shore-data.js'
import {ISLES} from '../src/island/water/isles.js'
import {inside} from '../src/island/polygon.js'

const town = island(true).solids, works = solids(WORKS)
const shut = b => ({x:b.x,z:b.z,y:b.y+b.h/2,w:b.w,d:b.d,h:b.h,yaw:b.yaw,tag:'break'})
const lay = more => { const geo = geometry({shapes:[...town,...works,...more]},new Vector3()); return createGround(geo,body(geo,(x,z) => inland(...local(x,z)) < 0),HILLS) }
const know = (g,x,z) => { g.reset(); for (let n = 0; n < 700; n++) g.step(new Vector3(x,0,z)) }
const near = (g,x,z) => { const s = g.settle(x,z); return s && Math.hypot(s[0]+.5-x,s[1]+.5-z) < 1.3 ? [s[0]+.5,s[1]+.5] : null }
const beats = f => five.beats.filter(f)

test('what the enemy has put up on the island stands in nothing, and on its sand', () => {
  const walls = geometry({shapes:town},new Vector3())
  for (const s of works) {
    const [u,v] = local(s.x,s.z)
    // The raft lies out in the river.
    if (v > 290) { assert.ok(Math.abs(s.y+s.h/2-WATER-1.15) < .1); continue }
    assert.ok(walls.query(s.x-.3,s.z-.3,s.x+.3,s.z+.3,[],s.y-s.h/2+.3,s.y+s.h/2).every(w => w.tag === 'pier' || !walls.overlap(w,s.x,s.z,.3)),`in something: ${u} ${v}`)
    assert.ok(Math.abs(s.y-s.h/2-isle(0,0)[2]) < 3.2)
  }
})

test('the island can be walked from every landing to the prison, both bombs, both houses and off again', () => {
  const g = lay(BREAKS.map(shut)), gate = GATE.slice(0,2)
  const west = world(-68,8), east = world(78,8), bar = [[-60,22],[-100,20],[-140,22],[-170,34],[-200,48]].map(([u,v]) => world(u,v))
  const ways = [[world(20,60),LANDINGS[0],gate],[LANDINGS[1],world(-46,20),gate],[LANDINGS[2],world(50,14),gate],[gate,STATION],[gate,CELL],[gate,world(32,14),SIRENS[0].on,world(-4,38),SIRENS[1].on,world(-30,-8),world(-24,-34),SIRENS[2].on,CELL],[gate,west,HELD.w],[gate,world(44,6),east,HELD.e],[HELD.w,west,...bar,HIDDEN],[HELD.e,east,world(44,14),LANDINGS[0],world(20,66),world(20,100)]]
  for (const [n,way] of ways.entries()) for (let k = 1; k < way.length; k++) {
    const [x0,z0] = way[k-1], [x1,z1] = way[k]
    know(g,(x0+x1)/2,(z0+z1)/2)
    const a = g.settle(x0,z0), b = g.settle(x1,z1)
    assert.ok(a && b && g.route(a[0]+.5,a[1]+.5,b[0]+.5,b[1]+.5,16000),`no way: ${n} ${k}`)
  }
  for (const [x,z,y] of [GATE,CELL,CAPTIVES,MAN,DOORWAY,BEACH,STATION,...SIRENS.map(s => s.on),HELD.w,HELD.e,HIDDEN,...LANDINGS]) { know(g,x,z); assert.ok(near(g,x,z) && Math.abs(g.height(x,z)-y) < .3,`${local(x,z)}: ${g.height(x,z)}`) }
  for (const m of WATCH.flatMap(t => t.men)) for (let k = 0; k < m.beat.length; k++) {
    const [x,z] = m.beat[k], [u,v] = m.beat[Math.max(0,k-1)]
    know(g,x,z)
    assert.ok(near(g,x,z) && g.straight(u,v,x,z),'beat: '+local(x,z))
  }
})

test('the rooms are rooms: no sight through a house, a way into each, and round by another; men stand where a man can', () => {
  const geo = geometry({shapes:[...town,...works]},new Vector3()), g = lay([]), a = new Vector3(), b = new Vector3()
  for (const h of HOUSES) {
    know(g,h.x,h.z)
    const from = out(h,0,h.Z+4.5), y = isle(0,0)[2]+1.5, mid = h.rooms.map(([,x0,z0,x1,z1]) => out(h,(x0+x1)/2,(z0+z1)/2))
    const clear = (p,q) => geo.cast(a.set(p.x,y,p.z),b.set(q.x,y,q.z),.03,false) > Math.hypot(p.x-q.x,p.z-q.z)-.05
    // From the middle of a room no other's is in sight, but one here and there.
    let seen = 0, all = 0
    for (let i = 0; i < mid.length; i++) for (let j = 0; j < i; j++) { all++; if (clear(mid[i],mid[j])) seen++ }
    assert.ok(seen/all < .2,h.id+' '+seen+'/'+all)
    for (const [id,...box] of h.rooms) {
      assert.ok(box[2]-box[0] < 12 && box[3]-box[1] < 11,'short sight lines')
      for (const [x,z] of h.men[id]) {
        assert.ok(inRoom([id,...box],[x,z],-.5),id)
        const p = out(h,x,z), to = near(g,p.x,p.z), o = g.settle(from.x,from.z)
        assert.ok(to && g.route(o[0]+.5,o[1]+.5,to[0],to[1],9000),`${id}: ${x} ${z}`)
        const [u,v] = into(h,p.x,p.z)
        assert.ok(Math.hypot(u-x,v-z) < 1e-6)
      }
    }
  }
  assert.deepEqual([PRISON_ROOMS.length,WEST.length,EAST.length],[6,4,4])
  assert.equal(new Set([...PRISON_ROOMS,...WEST,...EAST]).size,14)
})

test('no one is left on the island, or on the water, without a boat; and the one that gets away has open water', () => {
  const [u,v] = local(HEAD.position[0],HEAD.position[2])
  assert.ok(Math.abs(u-20) < 1 && v > 100 && v < 118 && HEAD.position[1] > WATER+1.2)
  const plots = [[SHORE],...Object.values(ISLES).map(r => [r]),...outlines().flatMap(o => o.rings.map(r => [r]))]
  const river = geometry({shapes:[...shore(true).flatMap(p => p.solids),...town,...works]},new Vector3())
  const banks = createBanks({waterAt:(x,z) => inland(...local(x,z)) < 0 && !plots.some(r => inside(r,x,z))},river)
  for (const b of BOATS) assert.ok(banks.free(b.x,b.z,2),'aground: '+local(b.x,b.z))
  for (const [a,b,p,far] of [[BOATS[0],BOATS[1],START.position,9],[BOATS[2],BOATS[3],HIDDEN,24]]) { assert.ok(Math.hypot(a.x-b.x,a.z-b.z) > 5); for (const o of [a,b]) assert.ok(Math.hypot(o.x-p[0],o.z-(p.length === 3 && p === HIDDEN ? p[1] : p[2])) < far) }
  // The trip over is short: a dozen seconds at speed.
  assert.ok(Math.hypot(START.position[0]-HEAD.position[0],START.position[2]-HEAD.position[2]) < 230)
  for (const [k,way] of RUNS.entries()) {
    const r = road(way)
    assert.ok(r.long > 3300 && r.long < 4200,k+': '+r.long)
    assert.deepEqual(way[0],RUNS[0][0],'one berth')
    for (let s = 0; s <= r.long; s += 3) { const p = along(r,s); assert.ok(banks.free(p.x,p.z,s < 60 ? 7 : 25),`${k}: at ${s} m, ${local(p.x,p.z)}`) }
  }
})

test('the captain keeps to his way and touches nothing; one who sets out late from the jetty rams him, though not before his time; one who stays has not', () => {
  const plots = [[SHORE],...Object.values(ISLES).map(r => [r]),...outlines().flatMap(o => o.rings.map(r => [r]))], DT = 1/60
  const banks = createBanks({waterAt:(x,z) => inland(...local(x,z)) < 0 && !plots.some(r => inside(r,x,z))},geometry({shapes:[...shore(true).flatMap(p => p.solids),...town,...works]},new Vector3()))
  const chase = (way, late) => {
    const r = road(way), q = fresh({who:'boat',way},r), p = along(r,0), b = Object.assign(launch({kind:'boat',x:p.x,z:p.z,yaw:p.yaw}),{swift:SWIFT}), [x,z] = world(37,112), me = launch({kind:'boat',x,z,yaw:Math.atan2(p.x-x,p.z-z)})
    let t = 0, hard = 0, early = Infinity
    const touch = () => { for (const [u,m] of KINDS.boat.rounds) for (const [v,n] of KINDS.boat.rounds) { const ax = Math.sin(me.yaw)*u, az = Math.cos(me.yaw)*u, bx = Math.sin(b.yaw)*v, bz = Math.cos(b.yaw)*v, x = me.x+ax-b.x-bx, z = me.z+az-b.z-bz, l = Math.hypot(x,z); if (l < m+n && ram(q,bump(me,ax-x/l*m,az-z/l*m,x/l,z/l,b,bx+x/l*n,bz+z/l*n))) return true } return false }
    for (; !q.caught && !q.lost && t < 300; t += DT) {
      const {x,z,yaw} = b, u = me.x, v = me.z, w = me.yaw
      sail(b,DT,helm(q,r,b,DT,banks.free)); advance(b,DT); hard = Math.max(hard,banks.meet(b,x,z,yaw))
      if (t > late) { const a = Math.atan2(b.x-me.x,b.z-me.z)-me.yaw, off = Math.atan2(Math.sin(a),Math.cos(a)); sail(me,DT,{x:Math.max(-1,Math.min(1,-off*2)),y:Math.abs(off) > .9 ? .5 : .92}); advance(me,DT); banks.meet(me,u,v,w) }
      if (touch()) break
      pursue(q,r,b,DT,[{x:me.x,z:me.z}])
      if (t > 8 && !spent(q)) early = Math.min(early,q.d)
    }
    return {q,t,hard,early}
  }
  for (const [k,way] of RUNS.entries()) {
    const late = chase(way,14), none = chase(way,Infinity)
    assert.ok(late.q.doom === 'ram' && late.hard === 0 && late.early > 12 && late.t > 95 && late.t < 200,`${k}: ${late.t} s, struck ${late.hard}, ${late.early} m off`)
    assert.ok(none.q.lost && none.t > 15 && none.hard === 0,`${k}: ${none.t} s`)
  }
})

test('the chapter: one riddle in two places, one of two engineers, and no more than one way of each', () => {
  assert.ok(!beats(b => b.kind === 'hold' || b.kind === 'post').length)
  const [solve] = beats(b => b.kind === 'solve')
  assert.ok(solve.twin && Math.hypot(solve.on[0]-solve.twin.on[0],solve.on[1]-solve.twin.on[1]) > 30)
  for (const k of [0,1]) assert.notEqual(heldIn('radio',k),heldIn('power',k))
  // What was settled before: no more than one hardship to a task.
  const table = facts => beats(b => met(b.when,facts)), gate = book => table({book}).filter(b => b.place === 'gate')
  assert.deepEqual(['read',undefined,'lost'].map(book => gate(book).map(b => b.patrol)),[[0],[1],[0]])
  // The two who are about there if it burnt come by no chance (patrol.js), but stand in the list.
  assert.equal(WATCH.filter(t => t.when?.book === 'lost' && t.at === undefined && t.men.length === 2).length,2)
  assert.ok(table({barge:'saved'}).some(b => b.gift?.id === 'isle-barge') && !table({}).some(b => b.gift?.id === 'isle-barge') && !table({barge:'lost'}).some(b => b.gift?.id === 'isle-barge'))
  for (const at of [0,1,2]) assert.equal(WATCH.filter(t => t.at === at && t.when?.barge === 'lost').length,1)
  const {name,won,lost,later} = solve.stake
  assert.ok(name.length <= 24 && won.length <= 70 && lost.length <= 70 && /6, 8/.test(later))
  for (const land of [0,1,2]) for (const held of [0,1]) for (const off of [0,1,2]) for (const engineer of ['radio','power']) for (const bombs of ['clear','lost']) for (const brother of [undefined,'friend','dead','bound']) for (const arms of [undefined,'sunk','loose']) for (const who of [undefined,'ha']) {
    const rolls = {land,held,off}, facts = {bombs,brother,arms,engineer,held:who}
    const run = beats(b => (!b.roll || rolls[b.roll[0]] === b.roll[1]) && met(b.when,facts))
    assert.ok(run.length >= 14 && run.length <= 25,run.length+' beats')
    const go = run.find(b => b.kind === 'break' && b.when), free = run.find(b => b.kind === 'use' && b.when?.engineer), end = run.find(b => b.roll?.[0] === 'off'), shut = run[run.indexOf(end)-1]
    assert.equal(go.what,heldIn(engineer,held) === 'w' ? WEST : EAST)
    assert.deepEqual(free.on,HELD[heldIn(engineer,held)])
    // Out through a ring of them, and on to the jetty by the same clock, or to
    // the hidden boat, which others have found.
    assert.ok(shut.kind === 'fight' && shut.limit && (off ? end.force && end.timed : end.captors >= 4 && end.limit && end.wake.force))
    assert.ok(run.every(b => !b.limit || Math.min(...[b.limit].flat()) >= 150),'no clock under two minutes and a half')
    assert.ok(run.filter(b => ['fight','break','clear'].includes(b.kind)).every(b => (b.force?.waves ?? 0)*(b.force?.size ?? 0) >= 4 || b.captors && (b.patrol || b.wake)))
    // Whoever is saved tells of the wall that chapter 6 needs.
    assert.ok(free.lines.some(([,l]) => /đoạn tường nứt/.test(l)))
    assert.equal(run.filter(b => b.force).length,(bombs === 'lost' ? 6 : 5)-(off ? 0 : 1))
  }
})

// ---- the rooms at work ----------------------------------------------------------
function barracks(n = 1) {
  const men = [], h = HOUSES[1], motor = {position:new Vector3(h.x,-20.7,h.z+60),velocity:new Vector3()}, told = [], list = Array.from({length:n},(_,id) => ({id,me:!id,position:motor.position,down:false,shots:0}))
  const crew = {list,up:() => list,off:(x,z) => Math.min(...list.map(c => Math.hypot(c.position.x-x,c.position.z-z)))}, battle = {told:m => told.push(m)}, marks = {shot() {},trace() {}}, wrecks = {bangs:0,felt() {}}
  const foes = {men,following:false,enlist({x,z},skill,{home,post,role}) { const m = {on:true,dead:false,calm:true,stung:false,seen:false,away:99,home,post,role,march:{position:new Vector3(x,-20.7,z)}}; men.push(m); return m },dismiss(m) { m.on = false }}
  const held = {x:0,y:0,z:0}, rooms = createQuarters({foes,crew,battle,say() {},marks,wrecks,motor},{houses:HOUSES,held:() => [held]})
  const now = {broken:{},limit:100}, beat = {kind:'break',what:WEST}, story = {beat,next:1,chapter:{beats:[beat]}}
  const step = (s = .1) => { for (let t = 0; t < s; t += .05) rooms.step(.05,now,story) }
  const stand = (x,z) => { const p = out(h,x,z); motor.position.set(p.x,-20.7,p.z) }
  return {men,rooms,now,story,step,stand,told,crew,battle,marks,wrecks,held,foes,alive:id => men.filter(m => m.on && !m.dead && m.home.id === 'room-'+id),kill:m => { m.dead = true; m.home.killed(m) }}
}
test('men are put in their rooms, know of no one till he is in the door, and one room after another is done with', () => {
  const w = barracks()
  w.step(1)
  assert.equal(w.men.length,7,'two to a room, and one by whoever is held')
  assert.ok(w.men.every(m => m.calm) && !w.rooms.engaged)
  // Into the first room: that one, and no other.
  w.stand(-7,5); w.step()
  assert.ok(w.alive('w1').every(m => !m.calm) && ['w2','w3','w4'].every(id => w.alive(id).every(m => m.calm)))
  w.men.forEach(m => { m.away = 9 })
  assert.ok(w.rooms.engaged)
  const first = w.rooms.toward(w.now,w.story.beat)
  assert.ok(inRoom(HOUSES[1].rooms[0],into(HOUSES[1],first.x,first.z)))
  w.alive('w1').forEach(w.kill); w.step()
  assert.equal(w.now.broken.w1,1)
  assert.match(w.battle.news.line,/3 phòng/)
  // Fallen, and back: what is done stays done, the others are at their posts.
  w.men.forEach(m => { m.on = false })
  w.stand(0,30); w.rooms.reset(w.now); w.step(1)
  assert.deepEqual(WEST.map(id => w.alive(id).length),[0,2,2,1])
  // A shot, and the rest hold their rifles up; one seen in the door has him.
  w.crew.list[0].shots++; w.step()
  assert.ok(w.alive('w3').every(m => m.aim && m.calm))
  Object.assign(w.alive('w3')[0],{seen:true,away:6}); w.step(.6)
  assert.ok(w.alive('w3').every(m => !m.calm))
  // Too long over one, and the next comes to help.
  w.step(14)
  assert.ok([...w.alive('w2'),...w.alive('w4')].some(m => !m.calm && m.home.chase))
  // Rooms done with: no one is left behind, but nobody goes before his eyes.
  Object.assign(w.now.broken,{w2:1,w3:1,w4:1}); w.step()
  assert.equal(w.alive('w3').length,2)
  w.alive('w3')[0].seen = false; w.step()
  assert.ok(WEST.every(id => !w.alive(id).length))
})
test('for a squad there are more to a room, never more than there is room for', () => {
  const w = barracks(3)
  w.story.beat.what = PRISON_ROOMS
  const h = HOUSES[0], p = out(h,0,16)
  w.crew.list[0].position.set(p.x,-20.7,p.z)
  w.step(3)
  const there = () => w.men.filter(m => m.on && !m.dead)
  assert.equal(there().length,forSquad('house',3))
  // Those at the other end give way to those of the prison he is before.
  assert.ok(PRISON_ROOMS.reduce((n,id) => n+w.alive(id).length,0) >= 11,there().map(m => m.home.id).join())
})
test('given a fright they run out of the house with their rifles down, and are gone once nobody looks; no more of them come', () => {
  const by = [HOUSES[0].x+20,HOUSES[0].z+30], far = [HOUSES[0].x+40,HOUSES[0].z+60]
  let afraid = false, looks = true
  const men = [], motor = {position:new Vector3(HOUSES[0].x,-20.7,HOUSES[0].z+50)}, list = [{id:0,me:true,position:motor.position,down:false,shots:0}]
  const crew = {list,up:() => list,off:(x,z) => Math.hypot(motor.position.x-x,motor.position.z-z)}, battle = {}
  const foes = {men,following:false,watched:() => looks,enlist({x,z},skill,{home,post,role}) { const m = {on:true,dead:false,calm:false,stung:false,seen:false,away:50,home,post,role,wait:0,prey:{ground:{route:(a,b,x,z) => [x,z]}},march:{position:new Vector3(x,-20.7,z)}}; men.push(m); return m },dismiss(m) { m.on = false }}
  const rooms = createQuarters({ctx:{camera:{}},foes,crew,battle,say() {},wrecks:{bangs:0},motor},{houses:[HOUSES[0]],flees:() => afraid ? [by,far] : null}), now = {broken:{},limit:0}
  const step = s => { for (let t = 0; t < s; t += .05) { rooms.step(.05,now,{beat:{}}); for (const m of men) if (m.on) { m.wait -= .05; if (m.way) { m.march.position.set(m.way[0],-20.7,m.way[1]); m.way = null } } } }
  looks = false; step(1); looks = true
  const n = men.length
  assert.ok(n >= 8 && men.every(m => m.on && !m.led))
  afraid = true; step(.1)
  assert.ok(men.every(m => m.on && m.led && m.calm && !m.aim) && !rooms.engaged)
  step(5)
  assert.ok(men.every(m => m.on && Math.hypot(m.march.position.x-far[0],m.march.position.z-far[1]) < 6),'there, and before his eyes')
  assert.ok(men.every(m => m.halt),'and there they stay')
  looks = false; step(.2)
  assert.ok(men.length === n && men.every(m => !m.on))
})
test('the prison is emptied by three flood sirens, or stormed by whoever would rather', () => {
  const all = five.beats, k = all.findIndex(b => b.kind === 'wipe'), wipe = all[k]
  assert.ok(wipe.spots === SIRENS && SIRENS.length === 3 && wipe.quiet === 'prison-clear' && wipe.wake.force && all[k+1].place === 'captives')
  // One player has a way to go from one to the next, and from none of them far to the prison: its men are there to run.
  for (const [n,s] of SIRENS.entries()) {
    const [x,z] = s.on, h = HOUSES[0], [a,b] = into(h,x,z)
    assert.ok(Math.hypot(Math.max(0,Math.abs(a)-h.X),Math.max(0,Math.abs(b)-h.Z)) < 60)
    assert.ok(SIRENS.every((o,m) => m === n || Math.hypot(o.on[0]-x,o.on[1]-z) > 70))
    assert.ok(five.traces.some(t => t.kind === 'siren' && t.x === x && t.z === z))
  }
  const me = {position:new Vector3(SIRENS[0].on[0],-20.7,SIRENS[0].on[1])}, heard = []
  const env = {crew:{list:[],up:() => [me],off:(x,z) => Math.hypot(me.position.x-x,me.position.z-z)},battle:{},wrecks:{},foes:{men:[]},motor:{position:me.position,geo:geometry({shapes:[]},new Vector3())},arms:{},player:{},say() {},far:(name,at,off) => heard.push([name,off])}
  const scene = isleScene(env), now = {at:k,facts:{},broken:{},hands:{},places:{},run:{rolls:{held:0,off:1}},queue:[]}, go = s => { for (let t = 0; t < s; t += .1) scene.step(.1,now,{beat:all[now.at]}) }
  go(2); assert.equal(heard.length,0); assert.ok(now.astir,'said before the last of them is turned')
  now.hands['coi-1'] = .2; go(1)
  assert.deepEqual(heard.map(h => h[0]),['siren'])
  Object.assign(now.broken,{'coi-1':1,'coi-2':1}); go(1)
  assert.ok(!now.broken.fright && !now.broken['prison-0'])
  now.broken['coi-3'] = 1; go(1)
  assert.ok(now.broken.fright && HOUSES[0].ways.every((_,n) => now.broken['prison-'+n] === 2) && /chạy/.test(env.battle.news.head) && !now.broken['prison-clear'])
  // Those who come to look wait till most who ran are gone: never more men about than when the rooms were stormed.
  env.foes.men = Array.from({length:10},() => ({on:true,led:true})); go(.2); assert.ok(now.astir)
  env.foes.men.length = 4; go(.2); assert.ok(!now.astir && wipe.force.size <= 2)
  // He falls before they come: sirens and prison are both as they were.
  const kept = {...now.broken}; for (const s of SIRENS) delete now.broken[s.id]; go(.2)
  assert.ok(!now.broken.fright && now.astir); Object.assign(now.broken,kept)
  // Past it, the house is on record as empty; and nothing wails in the ears of who takes a bomb apart.
  now.at = all.findIndex(b => b.kind === 'solve'); go(.2); heard.length = 0; go(12)
  assert.ok(now.broken['prison-clear'] && PRISON_ROOMS.every(id => now.broken[id]) && !heard.length)
  // Both ways lead to the same door; only of the sirens is anything written down.
  const run = storm => {
    const him = {x:0,z:0,down:false}, d = createDirector({...five,beats:all.slice(k,k+4)},{pick:b => b.on && {x:b.on[0],z:b.on[1],y:b.on[2]},fight() {},progress:() => ({}),won:() => true,held:() => false,spot:() => ({position:[0,0,0],yaw:0})}), said = new Set()
    for (let t = 0; t < 200 && d.now.at < 3 && !d.now.done; t += .1) { const s = SIRENS.find(s => !d.now.broken[s.id]), [x,z] = d.now.at < 1 && s && !storm ? s.on : CAPTIVES; if (storm && t > 5) d.now.broken['prison-clear'] = 1; Object.assign(him,{x,z}); d.step(.1,[him]); if (d.now.line) said.add(d.now.line.text) }
    return {at:d.now.at,said:[...said].join('|')}
  }
  const quiet = run(false), loud = run(true)
  assert.ok(quiet.at === 3 && /báo động giả\./.test(quiet.said) && loud.at === 3 && !/Tôi ghi rồi: báo động giả/.test(loud.said))
})
test('a round through those they came for, or a grenade beside them, costs time; one past them does not', () => {
  const at = {x:0,y:0,z:0}, p = (x,y,z) => new Vector3(x,y,z)
  assert.ok(grazes(p(-5,1.4,0),p(5,.6,0),at) && !grazes(p(-5,1.4,.6),p(5,1.4,.6),at) && !grazes(p(-5,1.4,0),p(-1,1.4,0),at) && !grazes(p(-5,2.2,0),p(5,2.2,0),at))
  const w = barracks(2)
  Object.assign(w.crew.list[1],{me:false,position:new Vector3(-5,0,0)})
  w.step(2)
  w.marks.shot(p(-5,1,0),p(5,1,0))
  assert.equal(w.now.limit,100-COSTS)
  assert.match(w.battle.news.head,/Trúng/)
  w.marks.shot(p(-5,1,0),p(5,1,0))
  assert.equal(w.now.limit,100-COSTS,'one burst counts once')
  w.step(2); w.marks.trace(p(20,1,0),p(-20,1,0))
  assert.equal(w.now.limit,100-COSTS,'the enemy\'s own do not count')
  w.marks.trace(p(-5,1,0),p(5,1,0))
  assert.equal(w.now.limit,100-2*COSTS,'a mate\'s do')
  w.step(2); w.wrecks.felt(p(1,0,1),1,1)
  assert.equal(w.now.limit,100-2*COSTS)
  w.wrecks.felt(p(1,0,1),1)
  assert.equal(w.now.limit,100-3*COSTS)
})

test('what the director does for this chapter: words on the way, a place to come back to, a door, two posts', () => {
  const him = {x:0,z:0,down:false}
  const beats = [{kind:'go',place:'a',on:[100,0,0],within:5,at:[[.5,['Vy','half']]]},{kind:'post',save:true,back:HEAD,post:['n','s']},{kind:'use',place:'a',time:.1,within:4,sets:'cage'},{kind:'talk',lines:[['Vy','end']]}]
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

test('the man of the measurements: named and heard before the bombs; lost, he holds the door and is not heard again, and it stays quiet after', () => {
  const all = five.beats, solve = all.findIndex(b => b.kind === 'solve'), who = b => [...b.lines ?? [],...(b.at ?? []).map(a => a[1]),...b.fail?.lines ?? []].filter(l => l[0] === 'Bác ghi sổ').map(l => l[1])
  assert.match(who(all[solve-1]).join(' '),/ghi số đo ở đây.*bút chì/)
  const clear = all.slice(solve+1).filter(b => met(b.when,{bombs:'clear'})), lost = all.slice(solve+1).filter(b => met(b.when,{bombs:'lost'}))
  assert.equal(clear.flatMap(who).length,2)
  assert.equal(all[solve].fail.lines.at(-1)[0],'Bác ghi sổ')
  assert.equal(lost.flatMap(who).length,0)
  // After the fight for the others; some seconds with neither men nor an order.
  const k = lost.findIndex(b => /bác ghi sổ/.test(JSON.stringify(b.lines ?? '')))
  assert.ok(lost[k-2].kind === 'fight' && lost[k-1].kind === 'go' && lost[k].kind === 'talk' && !lost[k].force && lost[k].lines.at(-1)[3].for >= 6)
})

test('those who are dead say nothing in it: the brother, and whoever was not got off', () => {
  for (const brother of ['friend','bound','dead',null]) for (const held of ['lam','ha']) for (const engineer of ['power','radio']) {
    const facts = {brother,held,engineer,bombs:'clear'}, lines = beats(b => met(b.when,facts)).flatMap(b => [...b.lines ?? [],...(b.at ?? []).map(a => a[1])]).filter(l => met(l[2],facts)), who = new Set(lines.map(l => l[0]))
    assert.equal(who.has('Em trai Vy'),brother === 'friend')
    assert.equal(beats(b => b.tune && met(b.when,facts)).length,brother === 'friend' ? 1 : 0)
    for (const [name,there] of [['Kỹ sư Hà',engineer === 'radio' && held === 'lam'],['Kỹ sư sóng',engineer === 'radio' && held === 'ha'],['Kỹ sư điện',engineer === 'power']]) assert.equal(who.has(name),there,name)
    // On the way over only why the two matter now, and nothing of people he has not met; by someone who still talks.
    const told = beats(b => b.place === 'shore').flatMap(b => b.at.map(a => a[1])).filter(l => /không còn ai từng đo/.test(l[1]) && met(l[2],facts))
    assert.equal(new Set(told.map(l => l[1])).size,1)
    assert.ok(told.every(l => l[0] === (brother === 'dead' ? 'Cắt' : 'Vy')))
  }
})

// ---- those who speak are seen ------------------------------------------------
const figures = [five.friend,...five.friends]
test('whoever is freed is seen till the squad is indoors elsewhere: he at his door, the others on the beach, and none goes before the eyes of anyone', () => {
  const geo = geometry({shapes:[...town,...works]},new Vector3()), me = {position:new Vector3(CELL[0],CELL[2],CELL[1])}, state = {}
  const world = (facts, broken = {}) => ({at:0,facts,broken,places:{},run:{rolls:{held:0,off:1}},queue:[]})
  const env = {crew:{list:[],up:() => [me],off:(x,z) => Math.hypot(me.position.x-x,me.position.z-z)},battle:{},wrecks:{burst() { state.burst = true }},foes:{men:[]},motor:{position:me.position,geo},arms:{},player:{},say() {}}
  const freed = five.beats.findIndex(b => b.place === 'captives'), at = (p, [x,z]) => p && p.x === x && p.z === z
  const go = (scene, now, s) => { for (let t = 0; t < s; t += .1) scene.step(.1,now,{beat:five.beats[now.at]}) }
  for (const bombs of [undefined,'lost']) {
    const scene = isleScene(env), now = world({})
    me.position.set(CELL[0]+1.5,CELL[2],CELL[1]+1.5)
    now.at = freed; go(scene,now,.3)
    assert.ok(at(now.places.captives,CAPTIVES) && at(now.places.man,MAN))
    now.at = freed+1; go(scene,now,2)
    assert.ok(at(now.places.captives,CAPTIVES) && at(now.places.man,MAN),'he stands beside them')
    if (bombs) {
      // It goes up while he is still in there: who is left of them is out by then.
      now.facts.bombs = bombs; now.at = freed+3; go(scene,now,20)
      assert.ok(state.burst && now.broken.blown && at(now.places.captives,BEACH) && !now.places.man)
      go(scene,now,3)
      assert.ok(!now.places.man,'he does not come again')
      continue
    }
    const h = HOUSES[0], p = out(h,0,16)
    me.position.set(p.x,CELL[2],p.z); go(scene,now,2)
    assert.ok(at(now.places.man,DOORWAY),'behind the walls he has gone')
    const e = HOUSES[2]
    me.position.set(e.x,CELL[2],e.z); go(scene,now,2)
    assert.ok(at(now.places.captives,BEACH))
  }
  for (const place of ['captives','man']) assert.ok(figures.some(f => f.place === place && f.seed%2 === 1),'a man, by his voice')
  assert.ok(Math.hypot(BEACH[0]-STATION[0],BEACH[1]-STATION[1]) > 14 && Math.hypot(DOORWAY[0]-STATION[0],DOORWAY[1]-STATION[1]) > 14)
})
test('the engineer goes along in the boat the squad is in, where a seat is free', () => {
  const b = (id, seats) => ({id,kind:'boat',sunk:-1,seats}), fleet = [b(1,[null,null,null,null,null]),b(2,[0,3,null,null,null]),{...b(3,[7,null,null,null,null]),foe() {}}]
  const env = {crew:{list:[],up:() => [],off:() => 0},battle:{},wrecks:{},foes:{men:[]},motor:{position:new Vector3()},arms:{},player:{},say() {},drive:{boats:{fleet}}}
  const scene = isleScene(env), now = {at:five.beats.findIndex(b => b.kind === 'chase')-1,facts:{engineer:'power'},broken:{},places:{},run:{rolls:{held:0,off:1}},queue:[]}, step = () => scene.step(.1,now,{beat:five.beats[now.at]})
  fleet[1].seats = [null,null,null,null,null]
  now.at = five.beats.findIndex(b => b.roll?.[0] === 'off'); step()
  assert.ok(now.places.tin.x && !now.places.ha,'on the jetty')
  now.at = five.beats.findIndex(b => b.kind === 'chase'); step()
  assert.ok(now.places.tin.x,'there till someone is aboard')
  fleet[1].seats = [0,3,null,null,null]; step()
  assert.deepEqual(now.places.tin,{boat:2})
  fleet[1].seats = [null,null,null,null,null]; step()
  assert.deepEqual(now.places.tin,{boat:2},'he stays in it')
})
test('no line is longer than can be read, and nobody speaks in it whom no one can see, but by radio', () => {
  const radio = ['Vy','Ông cụ lái đò','Em trai Vy','Giọng trầm','Cắt',null], there = {'Người lái thuyền':'boatman','Người đánh cá':'captives','Bác ghi sổ':'man','Kỹ sư Hà':'ha','Kỹ sư sóng':'nguyet','Kỹ sư điện':'tin'}
  for (const b of five.beats) for (const [who] of [...b.lines ?? [],...(b.at ?? []).map(a => a[1]),...b.fail?.lines ?? []]) assert.ok(radio.includes(who) || figures.some(f => f.place === there[who]),who)
  assert.ok(five.beats.every(b => !b.goal || b.goal.length <= 46))
})
