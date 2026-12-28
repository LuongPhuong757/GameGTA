// Someone who gets away (src/soldier/quarry.js): Lâm through Venice, a boat of
// the enemy's over the river. Whether their ways are clear, whether they can
// be kept up with, and lost.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {CLOSE,FOOT,BOAT,PRESS,along,flee,fresh,harm,helm,knots,pace,pursue,road,words} from '../src/soldier/quarry.js'
import {berths,createQuarry} from '../src/soldier/chase.js'
import {FLIGHTS,HILLS,WORKS} from '../src/soldier/story/venice.js'
import {RUNS} from '../src/soldier/story/marina.js'
import {createDirector} from '../src/soldier/story/director.js'
import {seek} from '../src/soldier/guide.js'
import {createGround} from '../src/soldier/ground.js'
import {solids} from '../src/soldier/posts.js'
import {venice,shores} from '../src/island/sights/venice.js'
import {LAGOON} from '../src/island/sights/zones.js'
import {inside} from '../src/island/polygon.js'
import {SHORE} from '../src/island/water/shore-data.js'
import {ISLES} from '../src/island/water/isles.js'
import {parkPiers} from '../src/island/water/parks.js'
import {shore,outlines} from '../src/coast/shore/index.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {createBanks} from '../src/soldier/afloat/banks.js'
import {KINDS,advance,launch,sail} from '../src/soldier/afloat/hull.js'
import {createClock} from '../src/squad/track.js'

const DT = 1/60

test('every way Lâm takes is open ground, step by step, over the bridges', () => {
  const land = shores(), water = (x,z) => inside([LAGOON],x,z) && ![[2,0],[-2,0],[0,2],[0,-2]].every(([a,b]) => land.some(r => inside([r],x+a,z+b)))
  const geo = geometry({shapes:[...venice({plain:true}).solids,...solids(WORKS)]},new Vector3()), feet = body(geo,water), ground = createGround(geo,feet,HILLS)
  let high = -Infinity
  for (const [k,way] of FLIGHTS.entries()) {
    const r = road(way)
    assert.ok(r.long > 215 && r.long < 290,k+' is '+r.long)
    assert.ok(r.turns.length >= 3,k+' turns '+r.turns.length)
    let y = way[0][2], from = null
    for (let s = 0; s <= r.long; s += .25) {
      const p = along(r,s)
      // What is about him is looked at as the game does.
      if (!from || Math.hypot(p.x-from.x,p.z-from.z) > 30) { from = p; ground.reset(); for (let n = 0; n < 160; n++) ground.step(new Vector3(p.x,0,p.z)) }
      assert.ok(ground.open(Math.floor(p.x),Math.floor(p.z)),`${k}: shut at ${s} m, ${p.x+1525}, ${p.z-1167}`)
      // As chase.js finds the ground under him.
      const floor = feet.below(p.x,y+1,p.z,3.4)?.y
      assert.ok(Math.abs(floor-y) < .45,`${k}: a step of ${floor-y} at ${s} m`)
      assert.ok(feet.clear(p.x,floor+.3,p.z),`${k}: something in his way at ${s} m`)
      y = floor
      high = Math.max(high,y)
    }
  }
  assert.ok(high > -11,'one goes over the great bridge')
})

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
  for (const way of FLIGHTS) {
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
  const r = road(FLIGHTS[0]), q = fresh({who:'lam',way:FLIGHTS[0]},r)
  while (q.s < r.long*FOOT.least-.2) { flee(q,r,DT,[along(r,q.s)]); assert.ok(!q.caught) }
  for (let n = 0; n < 30; n++) flee(q,r,DT,[along(r,q.s)])
  assert.ok(q.caught && q.share === 1)
  assert.ok(pace(3,true) > 9 && pace(3) < 9 && pace(100) < pace(20))
})
test('the time runs only while he is out of reach, and is given back', () => {
  const r = road(FLIGHTS[2]), q = fresh({who:'lam',way:FLIGHTS[2]},r), far = {x:q.x-200,z:q.z}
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
// Her own way, with someone after her: `me(q, b, t)` → {x, z} or null.
function flight(way, me, most = 200, world = banks) {
  const r = road(way), q = fresh({who:'boat',way},r), p = along(r,0), b = launch({kind:'boat',x:p.x,z:p.z,yaw:p.yaw})
  let t = 0, hard = 0, wide = 0, last = null
  while (!q.caught && !q.lost && t < most) {
    last = me(q,b,t) ?? last
    const {x,z,yaw} = b
    sail(b,DT,helm(q,r,b,DT,world.free))
    advance(b,DT)
    hard = Math.max(hard,world.meet(b,x,z,yaw))
    pursue(q,r,b,DT,last ? [last] : [])
    const o = along(r,q.s)
    wide = Math.max(wide,Math.hypot(o.x-b.x,o.z-b.z))
    t += DT
  }
  return {q,b,t,hard,wide,long:r.long}
}
// A driver of no great skill: late, a little off his line, not all the
// throttle, and slow to turn the wheel.
function driver(late, skill = 1) {
  const b = launch({kind:'boat',x:88.5,z:-2024.5,yaw:Math.PI/2}), exit = [[108,-2028],[116,-2075],[112,-2125]]
  let x = 0, leg = 0
  return (q, foe, t) => {
    if (t < late) return b
    if (leg < exit.length && Math.hypot(exit[leg][0]-b.x,exit[leg][1]-b.z) < 14) leg++
    const [gx,gz] = exit[leg] ?? [foe.x,foe.z], off = Math.atan2(Math.sin(Math.atan2(gx-b.x,gz-b.z)+.16*Math.sin(t*.9)-b.yaw),Math.cos(Math.atan2(gx-b.x,gz-b.z)+.16*Math.sin(t*.9)-b.yaw))
    x += (Math.max(-1,Math.min(1,-off*2))-x)*(1-Math.exp(-3*DT))
    const {x:u,z:v,yaw} = b
    sail(b,DT,{x,y:(Math.abs(off) > .9 || q.d < 9 ? .5 : .92)*skill})
    advance(b,DT)
    banks.meet(b,u,v,yaw)
    return b
  }
}
test('her ways are open water, wide of every shore, pier and wall', () => {
  assert.ok(!banks.free(16,-2050,3) && !banks.free(-560,-1900,3) && !banks.free(34,-2135,3),'what stands there is known')
  for (const [k,way] of RUNS.entries()) {
    const r = road(way)
    for (let s = 0; s <= r.long; s += 2) { const p = along(r,s); assert.ok(banks.free(p.x,p.z,s < 60 ? 7 : 25),`${k}: at ${s} m, ${p.x}, ${p.z}`) }
  }
})
test('she keeps to it by herself, touches nothing, and is away in a minute or so', () => {
  for (const [k,way] of RUNS.entries()) {
    const {q,t,hard,wide,long} = flight(way,(q,b) => ({x:b.x-Math.sin(b.yaw)*110,z:b.z-Math.cos(b.yaw)*110}))
    assert.ok(q.lost && !q.caught,'at the end she is gone')
    assert.ok(t > 60 && t < 100,`${k}: ${t} s for ${long} m`)
    assert.equal(hard,0)
    assert.ok(wide < 45,k+' strays '+wide)
  }
})
test('a middling driver who sets out fifteen seconds late catches her; one who stays loses her', () => {
  for (const way of RUNS) {
    const late = flight(way,driver(15)), prompt = flight(way,driver(4)), none = flight(way,() => ({x:78,z:-1988}))
    assert.ok(late.q.caught && late.q.share === 1,'late: '+late.t)
    assert.ok(prompt.q.caught)
    assert.ok(none.q.lost && none.t > 25 && none.t < 75,'none: '+none.t)
    assert.ok(late.hard === 0)
  }
})
test('she is had by being kept close to, sooner hull to hull, or shot to pieces', () => {
  const r = road(RUNS[0]), b = launch({kind:'boat',x:0,z:-2280,yaw:-2}), close = (d, s = .5) => {
    const q = fresh({who:'boat',way:RUNS[0]},r)
    q.s = r.long*s
    Object.assign(b,along(r,q.s))
    let t = 0
    while (!q.caught && t < 20) { pursue(q,r,b,DT,[{x:b.x+Math.cos(b.yaw)*(KINDS.boat.size[0]/2+d),z:b.z-Math.sin(b.yaw)*(KINDS.boat.size[0]/2+d)}]); t += DT }
    return t
  }
  assert.ok(Math.abs(close(CLOSE-1)-PRESS) < .1)
  assert.ok(Math.abs(close(1)-PRESS/2) < .1)
  assert.ok(close(CLOSE+1) >= 20)
  assert.ok(close(1,.02) >= 20,'not in the harbour\'s mouth')
  const q = fresh({who:'boat',way:RUNS[0]},r)
  harm(q,1000)
  assert.ok(q.hp > 0)
  q.s = r.long/2; Object.assign(b,along(r,q.s)); pursue(q,r,b,DT,[{x:b.x+100,z:b.z}])
  harm(q,1000); pursue(q,r,b,DT,[{x:b.x+100,z:b.z}])
  assert.ok(q.caught)
  assert.ok(knots(100,0) < 7 && knots(10,500) < KINDS.boat.top*.8)
})
test('she goes round what lies in her way', () => {
  const p = along(road(RUNS[0]),420), ship = {on:true,x:p.x,z:p.z,yaw:Math.PI/2,long:22,wide:6}
  const world = createBanks({waterAt:(x,z) => !plots.some(r => inside(r,x,z)),shipping:[ship]},river)
  const {q,hard,t} = flight(RUNS[0],(q,b) => ({x:b.x-Math.sin(b.yaw)*110,z:b.z-Math.cos(b.yaw)*110}),200,world)
  // She may graze it, but is not held by it.
  assert.ok(q.lost && t < 115,`struck at ${hard}, ${t} s`)
})

// ---- in the story --------------------------------------------------------------
const chapter = {beats:[
  {kind:'go',save:true,goal:'Đi',place:'a',on:[0,0]},
  ...FLIGHTS.map((way,k) => ({kind:'chase',save:true,roll:['lam',k],goal:'Đuổi theo Lâm',quarry:{who:'lam',way}})),
  {kind:'chase',save:true,goal:'Đuổi theo ca nô',quarry:{who:'boat',way:RUNS[0],men:2}},
  {kind:'go',goal:'Đi tiếp',place:'b',on:[-1400,1200]}
]}
// The city as far as chase.js knows it, on two machines.
function stage(beats = chapter) {
  const motor = {position:new Vector3(),feet:{below:() => ({y:-19.2})}}, man = name => ({name,gen:0,on:false,dead:false,march:{position:new Vector3(),velocity:new Vector3(),action:{},yaw:0},pose:{},figure:{root:{position:new Vector3(),rotation:{},updateMatrixWorld() {}}}})
  const foes = {men:[0,1,2,3].map(man),following:false,enlist(at,skill,{home}) { const m = foes.men.find(m => !m.on); return Object.assign(m,{on:true,dead:false,gen:m.gen+1,home,aboard:null}) },dismiss(m) { m.on = false }}
  const b = launch({kind:'boat',...along(road(RUNS[0]),0)}), boats = {fleet:[launch({kind:'ski',x:0,z:0}),b],banks,aboard:(b,at,into) => into.set(b.x+at[0],-22+at[1],b.z+at[2])}
  const battle = {state:'calm',news:null}, ctx = {kit:Promise.resolve(null),scene:{add() {}},camera:{position:new Vector3()},u:{night:{value:0},sun:{value:new Vector3(0,1,0)}}}
  const crew = {list:[{position:motor.position}],up:() => crew.list,off:(x,z) => Math.hypot(motor.position.x-x,motor.position.z-z)}
  const quarry = createQuarry(ctx,{chapter:beats,motor,crew,foes,boats,battle})
  const story = createDirector(beats,{pick:b => ({x:b.on[0],y:-19.2,z:b.on[1]}),spot:() => ({position:motor.position.toArray(),yaw:0}),quarry:b => quarry.state(b),late:() => { battle.state = 'lost' },fight() {},ease() {}})
  return {motor,foes,b,boats,battle,quarry,story,run(s, act = () => {}) {
    for (let t = 0; t < s; t += DT) {
      act()
      if (b.helm && b.sunk < 0) { sail(b,DT,b.helm); advance(b,DT) }
      story.step(DT,[{...motor.position,down:false}])
      quarry.step(DT,story.now,story)
    }
  }}
}
test('no chapter without one is burdened with it', () => {
  assert.equal(createQuarry({},{chapter:{beats:[{kind:'go'}]}}),null)
  assert.deepEqual(berths({beats:[{kind:'go'}]}),[])
  assert.equal(berths(chapter).length,1)
})
test('a beat is lost with him, begins anew where it was kept, and is over with him caught', () => {
  const s = stage(), {quarry,story,battle,motor} = s
  motor.position.set(FLIGHTS[0][0][0]-60,-19.2,FLIGHTS[0][0][1])
  s.run(.5)
  assert.ok(quarry.now && !quarry.at,'he waits, and no arrow yet')
  motor.position.set(0,-19.2,0); s.run(.1)
  assert.equal(story.beat.kind,'chase')
  motor.position.set(FLIGHTS[0][0][0]-12,-19.2,FLIGHTS[0][0][1])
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
test('her men are aboard her, are gone with her, and with no one at the helm she is had', () => {
  const s = stage({beats:chapter.beats.slice(-2)}), {quarry,story,foes,b,motor} = s
  assert.ok(b.sunk > 4,'out of sight till she is wanted')
  const near = () => motor.position.set(b.x+40,-22,b.z)
  motor.position.set(100,-22,-2000); s.run(1,near)
  assert.ok(b.sunk < 0 && foes.men.filter(m => m.on).length === 2)
  s.run(45,near)
  assert.ok(quarry.now.share > .3 && foes.men[0].march.position.distanceTo(new Vector3(b.x,-22,b.z)) < 3 && !foes.men[0].safe)
  assert.ok(foes.men[0].calm && !foes.men[1].calm && foes.men[0].pose.seat && !foes.men[1].pose.seat)
  foes.men[0].dead = true
  s.run(1,near)
  assert.equal(story.beat.kind,'go')
  assert.ok(b.sunk < 0 && foes.men[1].calm,'she lies there, and he no longer fires')
  s.run(1,() => motor.position.set(0,-19,-1000))
  assert.ok(!quarry.now && b.sunk > 4 && !foes.men[1].on,'nothing is left over')
  quarry.reset()
})
test('the others see it move as the lead has it, and strike it', () => {
  const lead = stage({beats:chapter.beats.slice(-2)}), mate = stage({beats:chapter.beats.slice(-2)}), clock = createClock()
  mate.quarry.following = mate.foes.following = true
  mate.quarry.told = d => lead.quarry.harm(JSON.parse(JSON.stringify(d)))
  let t = 0, due = 0, worst = 0, most = 0, was = null
  lead.run(30,() => {
    lead.motor.position.set(lead.b.x+40,-22,lead.b.z)
    t += DT
    if ((due -= DT) <= 0) {
      due = 1/12
      const o = JSON.parse(JSON.stringify(lead.quarry.pack() ?? null))
      if (o) { assert.ok(JSON.stringify(o).length < 160,'small'); lead.foes.men.forEach((m,k) => { mate.foes.men[k].on = m.on }) }
      clock.hear(t,t+.03)
      mate.quarry.watch(o,t)
    }
    mate.quarry.moment = clock.at(t+.03)
    mate.quarry.step(DT,mate.story.now,mate.story)
    if (t < 12) return
    const b = mate.b
    worst = Math.max(worst,Math.hypot(b.x-lead.b.x,b.z-lead.b.z))
    if (was) most = Math.max(most,Math.hypot(b.x-was[0],b.z-was[1]))
    was = [b.x,b.z]
  })
  assert.ok(worst < 6,'behind by '+worst)
  assert.ok(most < 24*DT*1.6,'a leap of '+most)
  assert.ok(mate.foes.men[1].march.position.distanceTo(new Vector3(mate.b.x,-22,mate.b.z)) < 3)
  const {hp} = lead.quarry.now
  mate.b.foe(10)
  assert.equal(lead.quarry.now.hp,hp-10)
  // What makes no sense is not listened to.
  const {x} = mate.quarry.now
  for (const o of [[1],'x',{a:1},[99,...Array(11).fill(0)],[0,1,NaN,...Array(9).fill(0)],[0,1,'5',...Array(9).fill(0)],Array(400).fill(0)]) mate.quarry.watch(o,t+1)
  assert.equal(mate.quarry.now.x,x)
  lead.quarry.harm(-50); lead.quarry.harm(1e9); lead.quarry.harm(NaN)
  assert.equal(lead.quarry.now.hp,hp-10)
  mate.quarry.watch(undefined,t+2)
  assert.ok(!mate.quarry.now && mate.b.sunk > 4)
})
