// Someone who gets away (src/soldier/quarry.js): one on foot, a boat of
// the enemy's over the river. Whether their ways are clear, whether they can
// be kept up with, and lost.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {BOAT,DENTS,DRUM,FOOT,FUSE,GONE,RAM,RISE,STRAY,SWIFT,TAKE,along,drops,flee,fresh,harm,helm,knots,pace,pursue,ram,road,spent,strand,stray,words} from '../src/soldier/quarry.js'
import {berths,createQuarry} from '../src/soldier/chase.js'
import {RUNS} from '../src/soldier/story/marina.js'
import {createDirector} from '../src/soldier/story/director.js'
import {seek} from '../src/soldier/guide.js'
import {inside} from '../src/island/polygon.js'
import {SHORE} from '../src/island/water/shore-data.js'
import {ISLES} from '../src/island/water/isles.js'
import {parkPiers} from '../src/island/water/parks.js'
import {shore,outlines} from '../src/coast/shore/index.js'
import {geometry} from '../src/game/motion/geometry.js'
import {createBanks} from '../src/soldier/afloat/banks.js'
import {KINDS,WATER,advance,beside,bump,launch,sail} from '../src/soldier/afloat/hull.js'
import {createClock} from '../src/squad/track.js'

const DT = 1/60

// Ways on foot such as one who runs takes: through streets, round corners, a
// stop at each; made up of the walks of a real town.
const WAYS = [
  [[354,72],[354.5,80.5],[356.5,100.5],[354.5,124.5],[352.5,145.5],[341.5,146.5],[330.5,157.5],[309.5,158.5],[304.5,159.5],[296.5,158.5],[292,160],[291.5,167.5],[322.5,167.5],[327.5,170.5],[325.5,190.5],[323.5,201.5],[324.5,206.5],[317.5,209.5],[304.5,208.5]],
  [[340,66.5],[312.5,66.8],[308.8,67.2],[308.5,82.5],[312.5,86.5],[313.5,92.5],[317.5,94.5],[325.5,93.5],[326.5,100.5],[325.5,106.5],[323.5,106.5],[323.5,124.5],[325.5,128.5],[326.5,141.5],[327.5,145.5],[335.5,150.5],[356.5,168.5],[356.5,212],[357.5,221.5],[361.5,225.5],[361.5,227.5],[368.5,234.5],[370.5,238.5]],
  [[361.5,67.5],[429.5,67.5],[431.5,70.5],[431.5,92.5],[415.5,94.5],[396.5,94.5],[396.5,106.5],[420.5,105.5],[429.5,106.5],[430.5,107.5],[431.5,110.5],[431.5,206.5]]
].map(way => way.map(([u,v]) => [u-1525,v+1167]))

// Someone after him who runs `speed` along the same streets, `late` seconds on.
function hunt(way, speed, late = 0, most = 120) {
  const r = road(way), q = fresh({who:'lam',way},r), me = {x:0,z:0}
  let s = -14, t = 0, wait = 0
  const steps = []
  while (!q.caught && !q.lost && t < most) {
    if (t > late) s += Math.min(speed,(q.s-s)/DT)*DT
    const p = along(r,Math.max(0,s)), a = along(r,0)
    Object.assign(me,s < 0 ? {x:a.x+s*Math.sin(a.yaw),z:a.z+s*Math.cos(a.yaw)} : p)
    const was = q.s
    flee(q,r,DT,[me])
    steps.push(q.s-was)
    if (q.stop) wait += DT
    t += DT
  }
  return {q,t,wait,steps}
}

test('who runs after him has him before the end or at it; who stands still loses him', () => {
  for (const way of WAYS) {
    const fast = hunt(way,9), fair = hunt(way,7.4,2), slow = hunt(way,5.2), none = hunt(way,0)
    assert.ok(fast.q.caught && fast.t > 18 && fast.t < 45,'fast: '+fast.t)
    assert.ok(fair.q.caught && !fair.q.away,'fair: '+fair.t)
    // Even at a jog, for he waits at his corners; but it is close.
    assert.ok(slow.q.caught && slow.wait > 1,'slow: '+slow.t)
    assert.ok(none.q.lost && none.t > FOOT.grace+6 && none.t < 60,'none: '+none.t)
    // Never a leap, nor back.
    for (const {steps} of [fast,fair,slow,none]) assert.ok(steps.every(v => v >= 0 && v < 9.5*DT))
  }
})
test('he is not to be had before his time, however near one is', () => {
  const r = road(WAYS[0]), q = fresh({who:'lam',way:WAYS[0]},r)
  while (q.s < r.long*FOOT.least-.2) { flee(q,r,DT,[along(r,q.s)]); assert.ok(!q.caught) }
  for (let n = 0; n < 30; n++) flee(q,r,DT,[along(r,q.s)])
  assert.ok(q.caught && q.share === 1)
  assert.ok(pace(3,true) > 9 && pace(3) < 9 && pace(100) < pace(20))
})
test('the time runs only while he is out of reach, and is given back', () => {
  const r = road(WAYS[2]), q = fresh({who:'lam',way:WAYS[2]},r), far = {x:q.x-200,z:q.z}
  for (let t = 0; t < 8; t += DT) flee(q,r,DT,[far])
  assert.ok(q.away > 7.8 && !q.lost)
  assert.match(words(q,90),/^Cách 90 m · Mất dấu sau [45] giây$/)
  for (let t = 0; t < 5; t += DT) flee(q,r,DT,[{x:q.x+9,z:q.z}])
  assert.equal(q.away,0)
  assert.equal(words(q,30.2),'Cách 30 m')
  // With all of them down it stands still.
  for (let t = 0; t < 20; t += DT) flee(q,r,DT,[])
  assert.ok(!q.lost && q.away === 0)
})

// ---- on the river -----------------------------------------------------------
const pieces = [...shore(true),parkPiers()], plots = [[SHORE],...Object.values(ISLES).map(r => [r]),...outlines().flatMap(o => o.rings.map(r => [r]))]
const river = geometry({shapes:pieces.flatMap(p => p.solids)},new Vector3())
const banks = createBanks({waterAt:(x,z) => !plots.some(r => inside(r,x,z))},river)
// Her own way, with someone after her: `me(q, b, t)` → {x, z} or null; if that
// is a boat, its hull meets hers as afloat/index.js has it.
function flight(way, me, most = 330, world = banks) {
  const r = road(way), q = fresh({who:'boat',way},r), p = along(r,0), b = Object.assign(launch({kind:'boat',x:p.x,z:p.z,yaw:p.yaw}),{swift:SWIFT})
  let t = 0, hard = 0, wide = 0, last = null, early = Infinity, ready = 0, away = 0
  while (!q.caught && !q.lost && q.sunk < 0 && t < most) {
    last = me(q,b,t) ?? last
    const {x,z,yaw} = b
    sail(b,DT,helm(q,r,b,DT,world.free))
    advance(b,DT)
    hard = Math.max(hard,world.meet(b,x,z,yaw))
    if (last?.kind && touch(last,b,q)) break
    pursue(q,r,b,DT,last ? [last] : [])
    if (!spent(q)) { if (t > 8) early = Math.min(early,q.d); ready = t }
    away = Math.max(away,q.away)
    const o = along(r,q.s)
    wide = Math.max(wide,Math.hypot(o.x-b.x,o.z-b.z))
    t += DT
  }
  return {q,b,t,hard,wide,early,ready,away,long:r.long}
}
function touch(me, b, q) {
  for (const [u,r] of KINDS[me.kind].rounds) for (const [v,s] of KINDS[b.kind].rounds) {
    const ax = Math.sin(me.yaw)*u, az = Math.cos(me.yaw)*u, bx = Math.sin(b.yaw)*v, bz = Math.cos(b.yaw)*v, x = me.x+ax-b.x-bx, z = me.z+az-b.z-bz, l = Math.hypot(x,z)
    if (l >= r+s || l < 1e-4) continue
    const nx = x/l, nz = z/l, deep = (r+s-l)/2
    me.x += nx*deep; me.z += nz*deep; b.x -= nx*deep; b.z -= nz*deep
    if (ram(q,bump(me,ax-nx*r,az-nz*r,nx,nz,b,bx+nx*s,bz+nz*s))) return true
  }
  return false
}
// A driver of no great skill: late, a little off his line, not all the
// throttle, and slow to turn the wheel. He steers for where she is.
function driver(late, {gas = .92, kind = 'boat', wild = .16} = {}) {
  const b = launch({kind,x:88.5,z:-2024.5,yaw:Math.PI/2}), exit = [[108,-2028],[116,-2075],[112,-2125]]
  let x = 0, leg = 0
  return (q, foe, t) => {
    if (t < late) return b
    if (leg < exit.length && Math.hypot(exit[leg][0]-b.x,exit[leg][1]-b.z) < 14) leg++
    const [gx,gz] = exit[leg] ?? [foe.x,foe.z], to = Math.atan2(gx-b.x,gz-b.z)+wild*Math.sin(t*.9)-b.yaw, off = Math.atan2(Math.sin(to),Math.cos(to))
    x += (Math.max(-1,Math.min(1,-off*2))-x)*(1-Math.exp(-3*DT))
    const {x:u,z:v,yaw} = b
    sail(b,DT,{x,y:Math.abs(off) > .9 ? .5 : gas})
    advance(b,DT)
    banks.meet(b,u,v,yaw)
    return b
  }
}
test('her ways are open water, wide of every shore, pier and wall', () => {
  assert.ok(!banks.free(16,-2050,3) && !banks.free(-560,-1900,3) && !banks.free(34,-2135,3),'what stands there is known')
  for (const [k,way] of RUNS.entries()) {
    const r = road(way)
    for (let s = 0; s <= r.long; s += 2) { const p = along(r,s); assert.ok(banks.free(p.x,p.z,s < 10 ? 2.4 : s < 60 ? 7 : 25),`${k}: at ${s} m, ${p.x}, ${p.z}`) }
  }
})
const behind = d => (q, b) => ({x:b.x-Math.sin(b.yaw)*d,z:b.z-Math.cos(b.yaw)*d})
test('she keeps to it by herself, touches nothing, and is away in the end', () => {
  for (const [k,way] of RUNS.entries()) {
    const {q,t,hard,wide,long} = flight(way,behind(90))
    assert.ok(q.lost && !q.caught,'at the end she is gone')
    assert.ok(t > 150 && t < 300,`${k}: ${t} s for ${long} m`)
    assert.equal(hard,0)
    assert.ok(wide < 60,k+' strays '+wide)
  }
})
test('no one has her in the first part, by boat or by ski, but he keeps her in sight; then a middling driver rams her; the whole of it is some two minutes', () => {
  for (const [k,way] of RUNS.entries()) {
    const seen = {late:driver(15),prompt:driver(5),sharp:driver(4,{gas:1,wild:.04}),ski:driver(5,{gas:1,kind:'ski',wild:.08})}
    for (const [name,who] of Object.entries(seen)) {
      const {q,t,ready,early,away,hard} = flight(way,who)
      assert.ok(q.sunk === 0 && q.doom === 'ram',`${k} ${name}: ${JSON.stringify({t,d:q.d,share:q.share,lost:q.lost,dents:q.dents})}`)
      assert.ok(ready > 85 && ready < 170,`${k} ${name}: tired after ${ready}`)
      assert.ok(t > 95 && t < 220 && t-ready > 2,`${k} ${name}: ${t} s, of it ${t-ready} to catch her`)
      assert.ok(early > 12,`${k} ${name}: ${early} m off before her time`)
      assert.equal(away,0,name+' keeps up')
      assert.equal(hard,0)
    }
    const none = flight(way,() => ({x:78,z:-1988}))
    assert.ok(none.q.lost && none.t > 20 && none.t < 75,'who stays loses her: '+none.t)
  }
})
const abroad = (s = .7, o = {}) => {
  const r = road(RUNS[0]), q = fresh({who:'boat',way:RUNS[0],...o},r), b = launch({kind:'boat',x:0,z:0})
  q.s = r.long*s
  Object.assign(b,along(r,q.s))
  const run = (t, off = 100) => { const me = [{x:b.x+off,z:b.z}]; for (let k = 0; k < t/DT; k++) pursue(q,r,b,DT,me) }
  run(DT)
  return {q,r,b,run}
}
test('a hard knock sends her up at once, and only once; a touch does nothing, many of them do in the end', () => {
  const a = abroad()
  assert.ok(!ram(a.q,.5) && !ram(a.q,RAM-.5) && a.q.sunk < 0 && a.q.dents === RAM-.5)
  assert.ok(ram(a.q,RAM+.2) && a.q.sunk === 0 && a.q.doom === 'ram' && !ram(a.q,20))
  const b = abroad(), hits = []
  while (!ram(b.q,2) && hits.length < 50) hits.push(1)
  assert.equal(hits.length,Math.ceil(DENTS/2)-1)
  // To lie beside her for however long is nothing any more.
  const c = abroad()
  c.run(30,KINDS.boat.size[0]/2+.5)
  assert.ok(c.q.sunk < 0 && !c.q.caught)
  // Not before her time either is a real ram for nothing.
  assert.ok(ram(abroad(.1).q,6))
  assert.ok(!ram(a.q,NaN))
})
test('the rounds of one who is alone do nothing; those of a squad set her alight, and she goes up burning', () => {
  const a = abroad()
  for (let k = 0; k < 200; k++) harm(a.q,20,1)
  assert.equal(a.q.hp,a.q.full)
  harm(a.q,1000,2)
  assert.ok(a.q.hp === 0 && a.q.fire === 0 && a.q.sunk < 0 && !a.q.caught)
  a.run(FUSE-.2); assert.ok(a.q.sunk < 0)
  a.run(.3); assert.ok(a.q.sunk >= 0 && a.q.doom === 'shot')
  const early = abroad(.2)
  harm(early.q,1000,3)
  assert.ok(early.q.hp > 0 && early.q.fire < 0,'not in the first part')
})
test('with no one at the helm she runs on, and goes up when she strikes something, or by herself', () => {
  const a = abroad(), b = abroad()
  assert.ok(!strand(a.q,9),'with him there a bank is only a bank')
  stray(a.q); stray(b.q)
  assert.ok(helm(a.q,a.r,a.b,DT,() => true).y > .5,'she runs on')
  a.run(1)
  assert.ok(!strand(a.q,1) && strand(a.q,4) && a.q.doom === 'aground' && a.q.sunk === 0)
  b.run(STRAY-.3); assert.ok(b.q.sunk < 0)
  b.run(.5); assert.equal(b.q.doom,'stray')
})
test('she is had once she is down; with a load only once that is fished out, near by', () => {
  const a = abroad(), b = abroad(.7,{load:'Vớt cặp giấy'})
  ram(a.q,9); ram(b.q,9)
  a.run(GONE-.2); assert.ok(!a.q.caught)
  a.run(.4); assert.ok(a.q.caught && a.q.share === 1)
  b.run(20,TAKE+2); assert.ok(!b.q.caught && b.q.away === 0 && !b.q.lost)
  assert.match(words(b.q,40),/^Cách 40 m · Lại sát để vớt$/)
  b.run(DT,TAKE-1); assert.ok(b.q.caught)
  const c = abroad(.7,{load:'x'}); ram(c.q,9); c.run(RISE-.3,1)
  assert.ok(!c.q.caught,'not before it has come up')
})
test('what is said of her fits who is there', () => {
  const {q} = abroad(.3); assert.match(words(q,90),/hết tốc lực$/)
  const a = abroad().q; a.hp = a.full/2
  assert.match(words(a,40,1),/đâm vào!$/)
  assert.match(words(a,40,2),/Ca nô hỏng 50%$/)
  assert.ok(knots(10,900) > KINDS.boat.top && knots(10,900) > KINDS.ski.top && knots(10,900,1,true) < KINDS.boat.top*.65)
})
test('her drums lie where she has been, a boat can pass them, and they are always the same', () => {
  for (const way of RUNS) {
    const {long} = road(way), all = drops({who:'boat',way},long)
    assert.ok(all.length > 8 && all.length < 20 && all[0].s >= DRUM.from && all.at(-1).s < long*BOAT.least)
    assert.deepEqual(all,drops({who:'boat',way},long))
    for (let k = 1; k < all.length; k++) assert.ok(all[k].s-all[k-1].s >= 100 && all[k].side !== all[k-1].side)
  }
})
test('she goes round what lies in her way', () => {
  const p = along(road(RUNS[0]),420), ship = {on:true,x:p.x,z:p.z,yaw:Math.PI/2,long:22,wide:6}
  const world = createBanks({waterAt:(x,z) => !plots.some(r => inside(r,x,z)),shipping:[ship]},river)
  const {q,hard,t} = flight(RUNS[0],behind(90),330,world)
  // She may graze it, but is not held by it.
  assert.ok(q.lost && t < 300,`struck at ${hard}, ${t} s`)
})

// ---- in the story --------------------------------------------------------------
const chapter = {beats:[
  {kind:'go',save:true,goal:'Đi',place:'a',on:[0,0]},
  ...WAYS.map((way,k) => ({kind:'chase',save:true,roll:['lam',k],goal:'Đuổi theo Lâm',quarry:{who:'lam',way}})),
  {kind:'chase',save:true,goal:'Đuổi theo ca nô',quarry:{who:'boat',way:RUNS[0],men:2,load:'Vớt cặp giấy'},facts:{proof:'+1'}},
  {kind:'go',save:true,goal:'Đi tiếp',place:'b',on:[-1400,1200]}
]}
// The city as far as chase.js knows it, on two machines.
function stage(beats = chapter) {
  const motor = {position:new Vector3(),feet:{below:() => ({y:-19.2})}}, man = name => ({name,gen:0,on:false,dead:false,march:{position:new Vector3(),velocity:new Vector3(),action:{},yaw:0},pose:{},figure:{root:{position:new Vector3(),rotation:{},updateMatrixWorld() {}}}})
  const foes = {men:[0,1,2,3].map(man),following:false,enlist(at,skill,{home}) { const m = foes.men.find(m => !m.on || m.dead); return Object.assign(m,{on:true,dead:false,gen:m.gen+1,home,aboard:null}) },dismiss(m) { m.on = false },wound({man}) { if (man.safe) return false; man.dead = true; return true }}
  const b = launch({kind:'boat',...along(road(RUNS[0]),0)}), boats = {fleet:[launch({kind:'ski',x:0,z:0}),b],banks,aboard:(b,at,into) => into.set(b.x+at[0],-22+at[1],b.z+at[2]),bursts:0,thumps:[],boat:null,burst(b) { boats.bursts++; b.sunk = 0; b.helm = null; b.vx = b.vz = b.spin = 0 },thump:(at,harm = 0) => boats.thumps.push(harm)}
  const battle = {state:'calm',news:null,hit() {}}, ctx = {kit:Promise.resolve(null),scene:{add() {}},camera:{position:new Vector3()},u:{night:{value:0},sun:{value:new Vector3(0,1,0)}}}
  const crew = {list:[{position:motor.position}],up:() => crew.list,off:(x,z) => Math.hypot(motor.position.x-x,motor.position.z-z)}
  const quarry = createQuarry(ctx,{chapter:beats,motor,crew,foes,boats,battle})
  const story = createDirector(beats,{pick:b => ({x:b.on[0],y:-19.2,z:b.on[1]}),spot:() => ({position:motor.position.toArray(),yaw:0}),quarry:b => quarry.state(b),late:() => { battle.state = 'lost' },fight() {},ease() {}})
  // More of the squad, somewhere else.
  const joined = () => crew.list.push({position:new Vector3(0,-19,0)})
  return {motor,foes,crew,joined,b,boats,battle,quarry,story,run(s, act = () => {}) {
    for (let t = 0; t < s; t += DT) {
      act()
      if (b.helm && b.sunk < 0) { sail(b,DT,b.helm); advance(b,DT) }
      story.step(DT,[{...motor.position,down:false}])
      quarry.step(DT,story.now,story)
    }
  }}
}
// The officer's boat as chapter 3 has it: she lies there, and waits.
const berthed = (waits = [8,45]) => {
  const s = stage({beats:[{kind:'go',save:true,goal:'Đi',place:'a',on:[78,-1900]},{kind:'break',save:true,what:'pier',goal:'Phá cổng'},{kind:'chase',save:true,goal:'Đuổi',quarry:{who:'boat',way:RUNS[0],men:2,waits,board:'Lên ca nô',name:'Ca nô của hắn'}},{kind:'talk',lines:[['Vy','x']]}]})
  s.mine = launch({kind:'boat',x:88.5,z:-2024.5,yaw:0}); s.mine.seats = [null,null]
  s.boats.fleet.unshift(s.mine)
  s.motor.position.set(78,-19.2,-1960)
  s.run(.2)
  return s
}
test('she lies at her berth long before, waits for them to find a boat, and shows them the way to it', () => {
  const s = berthed(), {story,quarry,b,motor,mine,boats,battle} = s
  assert.ok(b.sunk < 0 && !quarry.now,'there, and no one aboard')
  motor.position.set(78,-19.2,-1900); s.run(.2)
  motor.position.set(78,-19.2,-1985); s.run(.2)
  assert.ok(story.beat.kind === 'break' && quarry.now && s.foes.men.some(m => m.on))
  story.now.broken.pier = 1
  s.run(20)
  assert.equal(story.beat.kind,'chase')
  assert.ok(Math.abs(b.f) < .1 && b.z > -2076 && !quarry.now.away)
  const goal = seek({story,battle,p:motor.position,quarry})
  assert.deepEqual([goal.x,goal.z,goal.name,goal.arrow],[88.5,-2024.5,'Lên ca nô',true])
  assert.equal(quarry.at.z,b.z)
  assert.match(quarry.words(),/Hắn đang nổ máy$/)
  // One of them has found one: she is off, and the arrow is over her.
  mine.seats[0] = 1; boats.boat = mine
  s.run(1)
  assert.ok(quarry.board === null && quarry.goal === null && quarry.now.v > 0)
  assert.equal(seek({story,battle,p:motor.position,quarry}).name,'Đuổi')
  s.run(5)
  assert.ok(b.z < -2080)
})
test('she does not wait for ever, nor for one who shoots at her, nor goes in the first moments', () => {
  const till = act => { const s = berthed(); s.motor.position.set(78,-19.2,-1900); s.run(.2); s.motor.position.set(78,-19.2,-1985); s.story.now.broken.pier = 1; s.run(.1); act?.(s); let t = 0; while (s.quarry.words().includes('nổ máy') && t < 90) { s.run(.5); t += .5 } return t }
  assert.ok(Math.abs(till()-45) < 2.5)
  assert.ok(Math.abs(till(s => s.b.foe(20,'shot'))-8) < 1.5)
  assert.ok(Math.abs(till(s => { s.mine.seats[0] = 1 })-8) < 1.5)
})
test('no chapter without one is burdened with it', () => {
  assert.equal(createQuarry({},{chapter:{beats:[{kind:'go'}]}}),null)
  assert.deepEqual(berths({beats:[{kind:'go'}]}),[])
  assert.equal(berths(chapter).length,1)
})
test('a beat is lost with him, begins anew where it was kept, and is over with him caught', () => {
  const s = stage(), {quarry,story,battle,motor} = s
  motor.position.set(WAYS[0][0][0]-60,-19.2,WAYS[0][0][1])
  s.run(.5)
  assert.ok(quarry.now && !quarry.at,'he waits, and no arrow yet')
  motor.position.set(0,-19.2,0); s.run(.1)
  assert.equal(story.beat.kind,'chase')
  motor.position.set(WAYS[0][0][0]-12,-19.2,WAYS[0][0][1])
  s.run(1)
  const goal = seek({story,battle,p:motor.position,quarry})
  assert.ok(goal.arrow && !goal.way && Math.abs(goal.x-quarry.now.x) < .01 && goal.name === 'Đuổi theo Lâm')
  s.run(70)
  assert.ok(battle.state === 'lost' && story.now.late,'who stands still has lost him')
  battle.state = 'calm'
  story.back(1,false); quarry.reset(); s.run(.1)
  assert.ok(quarry.now.s < 2 && !quarry.now.lost && quarry.now.away === 0 && !story.now.late)
  s.run(60,() => { const q = quarry.now; if (story.beat.quarry?.who === 'lam') motor.position.set(q.x+1,-19.2,q.z) })
  assert.equal(story.beat.quarry.who,'boat')
})
const tail = {beats:chapter.beats.slice(-2)}
// Under way, `s` seconds on, someone 40 m off.
function going(s, {squad = false} = {}) {
  const g = stage(tail), near = () => g.motor.position.set(g.b.x+40,-22,g.b.z)
  if (squad) g.joined()
  g.motor.position.set(100,-22,-2000)
  g.run(s,near)
  return {...g,near}
}
test('her men are aboard her; he who steers is to be had only by a squad, and then she runs on, and goes up', () => {
  const s = stage(tail)
  assert.ok(s.b.sunk > 4,'out of sight till she is wanted')
  const {quarry,story,foes,b,near,run,boats,motor} = going(120,{squad:true})
  assert.ok(b.sunk < 0 && foes.men.filter(m => m.on).length === 2)
  assert.ok(quarry.now.share > .6 && foes.men[0].march.position.distanceTo(new Vector3(b.x,-22,b.z)) < 3 && !foes.men[0].safe)
  assert.ok(foes.men[0].calm && !foes.men[1].calm && foes.men[0].pose.seat && !foes.men[1].pose.seat)
  foes.men[0].dead = true
  const from = [b.x,b.z]
  run(2,near)
  assert.ok(b.sunk < 0 && !boats.bursts && Math.hypot(b.x-from[0],b.z-from[1]) > 8,'she runs on')
  run(STRAY,near)
  assert.deepEqual([boats.bursts,b.sunk >= 0,foes.men[1].dead,story.beat.kind],[1,true,true,'chase'],'and all aboard with her')
  run(2,near)
  motor.position.set(quarry.now.x+3,-22,quarry.now.z); run(.1)
  assert.equal(story.beat.kind,'go')
  run(1,() => motor.position.set(0,-19,-1000))
  assert.ok(!quarry.now && b.sunk > 4,'nothing is left over')
  assert.ok(going(120).foes.men[0].safe,'not by one who is alone')
})
test('rammed she goes up, her load floats up with a mark of its own, and is taken once', () => {
  const {quarry,story,b,near,run,boats,battle,motor} = going(20), told = []
  battle.told = o => told.push(o.news.head)
  b.foe(.5,'ram'); b.foe(50); b.foe(300,'blast'); b.foe(9,'bank')
  assert.ok(b.sunk < 0 && quarry.now.hp === quarry.now.full,'a touch, his own rounds and a bank do nothing')
  assert.equal(quarry.goal,null)
  b.foe(6,'ram'); b.foe(6,'ram')
  assert.equal(boats.bursts,1)
  assert.equal(quarry.at,null)
  assert.ok(quarry.state(story.beat).share < .3,'what is said further on is not said')
  run(2,near)
  const at = quarry.at, goal = seek({story,battle,p:motor.position,quarry})
  assert.ok(at && Math.hypot(at.x-b.x,at.z-b.z) > 10 && Math.hypot(at.x-b.x,at.z-b.z) < 40 && banks.free(at.x,at.z,3.5))
  assert.ok(goal.arrow && goal.name === 'Vớt cặp giấy' && goal.x === at.x)
  assert.ok(story.beat.kind === 'chase' && !story.now.facts.proof)
  run(30,near)
  assert.ok(story.beat.kind === 'chase' && !story.now.late,'it waits')
  motor.position.set(at.x+TAKE-1,-22,at.z); run(.5)
  assert.ok(story.beat.kind === 'go' && story.now.facts.proof === 1)
  run(3)
  assert.equal(told.filter(h => h === 'Đã vớt được').length,1)
  assert.equal(story.now.facts.proof,1)
})
test('whoever falls has the same chase again, whole; not once her load is taken', () => {
  const {quarry,story,b,near,run,boats,battle,motor} = going(110)
  b.foe(6,'ram'); run(1,near)
  story.back(1,true); quarry.reset(); battle.state = 'calm'
  motor.position.set(100,-22,-2000); run(.5)
  assert.ok(story.beat.kind === 'chase' && quarry.now.s < 5 && quarry.now.sunk < 0 && b.sunk < 0 && quarry.now.dents === 0 && !quarry.goal)
  run(1,near); b.foe(6,'ram'); run(2,near)
  assert.equal(boats.bursts,2)
  motor.position.set(quarry.at.x,-22,quarry.at.z); run(.2)
  story.back(1,true); quarry.reset(); run(.2)
  assert.ok(story.beat.kind === 'go' && story.now.facts.proof === 1)
})
test('drums are thrown over her stern; who runs into one is told by its blast, once', () => {
  const {quarry,b,run,boats,foes} = going(60), own = launch({kind:'boat',x:0,z:0})
  const drums = () => { const o = quarry.pack(), k = o.indexOf(-1,12); return k < 0 ? [] : o.slice(k+1) }
  assert.ok(drums().length >= 3 && drums().length <= 18)
  const [,x,z] = drums()
  Object.assign(own,{x,z}); boats.boat = own
  run(.5,() => {})
  assert.ok(boats.thumps.length === 1 && boats.thumps[0] > 0 && drums()[0] < 0)
  run(3,() => {})
  assert.equal(boats.thumps.length,1)
  assert.ok(foes.men[0].on && b.sunk < 0)
})
test('the others see it move as the lead has it, and strike it', () => {
  const lead = stage(tail), mate = stage(tail), clock = createClock()
  lead.joined(); mate.joined()
  mate.quarry.following = mate.foes.following = true
  mate.quarry.told = (...o) => lead.quarry.harm(...JSON.parse(JSON.stringify(o)))
  let t = 0, due = 0, worst = 0, most = 0, was = null
  const along_ = () => {
    if (lead.b.sunk < 0) lead.motor.position.set(lead.b.x+40,-22,lead.b.z)
    t += DT
    if ((due -= DT) <= 0) {
      due = 1/12
      const o = JSON.parse(JSON.stringify(lead.quarry.pack() ?? null))
      if (o) { assert.ok(JSON.stringify(o).length < 260,'small'); lead.foes.men.forEach((m,k) => { mate.foes.men[k].on = m.on }) }
      clock.hear(t,t+.03)
      mate.quarry.watch(o,t)
    }
    mate.quarry.moment = clock.at(t+.03)
    mate.quarry.step(DT,mate.story.now,mate.story)
    if (t < 12 || lead.b.sunk >= 0) return
    const b = mate.b
    worst = Math.max(worst,Math.hypot(b.x-lead.b.x,b.z-lead.b.z))
    if (was) most = Math.max(most,Math.hypot(b.x-was[0],b.z-was[1]))
    was = [b.x,b.z]
  }
  lead.run(30,along_)
  assert.ok(worst < 8,'behind by '+worst)
  assert.ok(most < 31*DT*1.6,'a leap of '+most)
  assert.ok(mate.foes.men[1].march.position.distanceTo(new Vector3(mate.b.x,-22,mate.b.z)) < 3)
  const {hp} = lead.quarry.now
  mate.b.foe(10)
  assert.equal(lead.quarry.now.hp,hp-10)
  // One runs into a drum: it is gone for all, and goes up on the lead's too.
  const drum = () => { const o = lead.quarry.pack(), k = o.indexOf(-1,12); return k < 0 ? null : o.slice(k+1,k+4) }
  while (!drum() || drum()[0] < 400) lead.run(1,along_)
  const own = launch({kind:'boat',x:drum()[1],z:drum()[2]}), hit = drum()[0]
  mate.boats.boat = own
  lead.run(.3,along_)
  assert.ok(drum()[0] === -hit && lead.boats.thumps.length === 1 && !lead.boats.thumps[0] && mate.boats.thumps[0] > 0)
  mate.boats.boat = null
  lead.run(3,along_)
  assert.ok(mate.boats.thumps.length === 1 && !(drum()?.[0] === hit))
  // What makes no sense is not listened to.
  const {x} = mate.quarry.now
  for (const o of [[1],'x',{a:1},[99,...Array(11).fill(0)],[0,1,NaN,...Array(9).fill(0)],[0,1,'5',...Array(9).fill(0)],Array(400).fill(0)]) mate.quarry.watch(o,t+1)
  assert.equal(mate.quarry.now.x,x)
  lead.quarry.harm(-50); lead.quarry.harm(1e9); lead.quarry.harm(NaN)
  assert.equal(lead.quarry.now.hp,hp-10)
  // Her end, which the mate's own bow brings, and what floats up from her.
  mate.b.foe(5,'ram')
  assert.equal(lead.boats.bursts,0,'no one of the squad is near her')
  lead.crew.list[1].position.set(lead.b.x+3,-22,lead.b.z)
  mate.b.foe(5,'ram')
  lead.run(3,along_)
  assert.ok(lead.boats.bursts === 1 && mate.boats.bursts === 1 && lead.foes.men[0].dead)
  assert.ok(Math.hypot(mate.quarry.at.x-lead.quarry.at.x,mate.quarry.at.z-lead.quarry.at.z) < .1 && mate.quarry.goal === 'Vớt cặp giấy')
  // Anyone may take it.
  lead.crew.list[1].position.set(lead.quarry.at.x+2,-22,lead.quarry.at.z)
  lead.run(.3,along_)
  assert.ok(lead.story.beat.kind === 'go' && mate.quarry.now.caught)
  mate.quarry.watch(undefined,t+2)
  assert.ok(!mate.quarry.now && mate.b.sunk > 4)
})
for (const how of ['shot down by a mate','with her helmsman dead']) test(how+' she burns, bursts once and goes down for both', () => {
  const lead = stage(tail), mate = stage(tail)
  lead.joined(); mate.joined()
  mate.quarry.following = mate.foes.following = true
  mate.quarry.told = (...o) => lead.quarry.harm(...JSON.parse(JSON.stringify(o)))
  let t = 0
  const along_ = () => {
    if (lead.b.sunk < 0) lead.motor.position.set(lead.b.x+40,-22,lead.b.z)
    lead.foes.men.forEach((m,k) => { mate.foes.men[k].on = m.on })
    mate.quarry.watch(JSON.parse(JSON.stringify(lead.quarry.pack() ?? null)),t += DT)
    mate.quarry.moment = t
    mate.quarry.step(DT,mate.story.now,mate.story)
  }
  lead.run(20,along_)
  if (how[0] === 's') while (lead.quarry.now.hp > 0) { mate.b.foe(10,'shot'); lead.run(.05,along_) }
  else lead.foes.men[0].dead = mate.foes.men[0].dead = true
  lead.run(1,along_)
  assert.ok(lead.quarry.now.fire > 0 && mate.quarry.now.fire > 0 && !lead.boats.bursts && !mate.boats.bursts)
  while (lead.quarry.now.sunk < 2.2) lead.run(.1,along_)
  assert.ok(Math.abs(mate.quarry.now.sunk-lead.quarry.now.sunk) < .1)
  assert.deepEqual([lead.boats.bursts,mate.boats.bursts],[1,1])
  assert.equal(mate.quarry.goal,'Vớt cặp giấy')
})
