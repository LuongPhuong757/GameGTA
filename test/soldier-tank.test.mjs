// The tank (src/soldier/tank.js): how it looks for someone, warns, fires, is
// destroyed, and what of it is told to the other machines.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {HP,LAY,LOCK,SHELL,createTanks,drive,during,follows,harmTo,off,roundTo,tankSolids} from '../src/soldier/tank.js'

const Y = -19.2
// A street with, at will, a wall across it at `z`, from `x0` to `x1`, `h` high.
function world({at = [0,30], path = [], walls = [], beats, unless, squad = 1, following = false} = {}) {
  const ctx = {u:{night:{value:0},sun:{value:new T.Vector3(0,1,0)}},scene:new T.Scene()}
  const list = [{id:'xe',x:0,z:0,y:Y,yaw:0,path,beats,unless}]
  const slots = tankSolids(ctx,list), burst = [], heard = [], told = [], dead = []
  const geo = {cast(p, q) {
    const l = p.distanceTo(q)
    let best = l
    for (const w of walls) {
      const t = (w.z-p.z)/(q.z-p.z)
      if (!(t > 0 && t < 1)) continue
      const x = p.x+(q.x-p.x)*t, y = p.y+(q.y-p.y)*t
      if (x > w.x0 && x < w.x1 && y < Y+w.h) best = Math.min(best,t*l)
    }
    if (q.y < Y) best = Math.min(best,(p.y-Y)/(p.y-q.y)*l)
    return best
  }}
  const men = Array.from({length:squad},(_,id) => ({id,position:new T.Vector3(at[0]+id*2,Y,at[1]),velocity:new T.Vector3(),low:null,shots:0,car:false,away:false,down:false,hurts:[],struck(n, man, how) { this.hurts.push([n,how]) }}))
  const crew = {list:men,up:() => men.filter(m => !m.down),get idle() { return men.every(m => m.down) },nearest:() => men[0],off:(x,z) => Math.min(...men.map(m => Math.hypot(m.position.x-x,m.position.z-z)))}
  let n = 1
  const tanks = createTanks(ctx,list,{slots,geo,crew,wrecks:{burst:(p,...more) => burst.push([p,...more])},loud:name => heard.push(name),tell:head => told.push(head),on:t => { now.broken[t.id] = 1; dead.push(t.id) },random:() => (n = n*16807%2147483647)/2147483647})
  tanks.following = following
  const now = {at:2,done:false,broken:{}}, beat = {kind:'break',what:'xe'}
  const run = (s, each) => { for (let k = 0; k < Math.round(s*60); k++) { each?.(k/60); tanks.step(1/60,now,beat) } }
  return {ctx,tanks,t:tanks.all[0],me:men[0],men,now,burst,heard,told,dead,run,slots}
}

test('it is there in its beats alone, and not at all once what stands for it is gone', () => {
  assert.ok(during(undefined,0,null) && during([2],2,null) && !during([2],3,null))
  assert.ok(during(['xe'],9,{kind:'break',what:'xe'}) && during(['xe'],9,{kind:'break',what:['a','xe']}) && during(['radio'],1,{place:'radio'}) && !during(['radio'],1,{place:'a'}))
  const w = world({beats:[3]})
  w.run(.1)
  assert.ok(!w.t.on && !w.t.body.root.visible && w.slots.slots[0].y < -500)
  w.now.at = 3
  w.run(.1)
  assert.ok(w.t.on && w.t.body.root.visible)
  assert.ok(Math.abs(w.slots.slots[0].y-(Y+.71)) < 1e-6,'its hull is a solid on the ground')
  const other = world({unless:'cổng'})
  other.now.broken['cổng'] = 1
  other.run(.1)
  assert.ok(!other.t.on)
})

test('it knows of no one behind a wall who keeps still, and lays its gun on one in sight', () => {
  const hid = world({walls:[{x0:-5,x1:5,z:20,h:4}]})
  hid.run(14)
  assert.equal(hid.burst.length,0)
  assert.equal(hid.t.trace,null)
  // A shot gives him away, but is not worth a shell.
  hid.me.shots++
  hid.run(6)
  assert.ok(hid.t.trace && !hid.t.trace.sure)
  assert.equal(hid.burst.length,0)
  const seen = world()
  seen.run(12)
  assert.ok(seen.t.seen === seen.me && seen.burst.length > 0)
})

test('LAY seconds of warning before each shell, seen and heard', () => {
  const w = world()
  let began = null, fired = null
  w.run(14,s => {
    if (fired !== null) return
    if (w.t.lay >= 0 && began === null) { began = s; assert.equal(w.burst.length,0) }
    if (w.t.lay > .1) assert.ok(w.t.line.visible && w.t.ring.visible)
    if (w.burst.length) fired = s
  })
  assert.ok(began !== null && fired-began >= LAY-.03 && LAY >= 2,`${began} ${fired}`)
  assert.ok(w.heard.includes('lock') && w.heard.includes('locked') && w.heard.includes('cannon'))
  const [p,size,chain,share] = w.burst[0]
  assert.deepEqual([size,chain,share],[SHELL.size,3,SHELL.share])
  assert.ok(Math.hypot(p.x,p.z-30) < 1.2,'on one who does not move it is laid well')
})

test('who runs is ahead of the ring, and it is let go of before the shot', () => {
  const mark = {x:0,y:0,z:30}
  follows(mark,{x:10,z:30},1,.5)
  assert.ok(mark.x > 1 && mark.x < 2.5)
  const held = mark.x
  follows(mark,{x:10,z:30},LAY-LOCK,.5)
  follows(mark,null,.5,.5)
  assert.equal(mark.x,held)
  const w = world()
  w.run(16,() => { if (w.t.lay >= 0) w.me.position.x += 5.2/60 })
  assert.ok(w.burst.length && Math.hypot(w.burst[0][0].x-w.me.position.x,w.burst[0][0].z-w.me.position.z) > 3)
})

test('a wall he gets behind takes the shell', () => {
  const w = world({walls:[{x0:4,x1:12,z:26,h:1.2}]})
  w.run(16,() => { if (w.t.lay >= 0 && w.me.position.x < 7) w.me.position.x += 5/60; if (w.me.position.x >= 7) w.me.low = {stance:1,crouch:1,prone:0,lean:0,yaw:0} })
  assert.ok(w.burst.length)
  // Before the wall, or where he was: not on his side of it.
  assert.ok(w.burst[0][0].z < 26.01 || w.burst[0][0].x < 5)
})

test('too near for the gun, it does not lay it', () => {
  const w = world({at:[0,6.5]})
  w.run(10)
  assert.equal(w.burst.length,0)
})

test('the small gun is mild', () => {
  const w = world()
  w.run(20)
  const all = w.me.hurts.reduce((s,[n]) => s+n,0)
  assert.ok(w.me.hurts.every(([,how]) => how === 'round') && all < 70,`${all}`)
})

test('three rockets, or TNT and one', () => {
  assert.ok(3*harmTo(.3,1) >= HP && 2*harmTo(.3,1) < HP)
  assert.ok(harmTo(1,1.8)+harmTo(.3,1) >= HP && harmTo(1,1.8) < HP)
  assert.equal(harmTo(3,1),0)
  assert.equal(harmTo(5,1.8),0)
  assert.ok(20*harmTo(0,.75) >= HP && 10*harmTo(0,.75) < HP)
  const w = world()
  w.run(.2)
  assert.ok(w.tanks.struck(new T.Vector3(1.75,Y+1,0)) && w.heard.includes('ricochet'))
  assert.ok(w.t.hp < HP && w.t.hp > HP-1 && !w.heard.includes('clang'))
  assert.ok(!w.tanks.struck(new T.Vector3(9,Y+1,0)))
  const side = new T.Vector3(1.97,Y+1,.5)
  w.tanks.blast(side,1); w.tanks.blast(side,1)
  assert.ok(w.t.on && w.tanks.boss.share > .6 && !w.dead.length)
  w.tanks.blast(side,1)
  assert.ok(w.t.gone && w.now.broken.xe === 1 && w.tanks.boss === null)
  w.burst.length = 0
  w.run(1)
  assert.equal(w.burst.length,1,'it goes up once')
  assert.ok(w.t.body.root.visible && w.slots.slots[0].y > -30,'the wreck stays, and is solid')
})

test('rounds wear it down, twice as fast from behind, also those of a follower', () => {
  assert.ok(roundTo(1.25,false) > 0 && roundTo(1.25,true) === 2*roundTo(1.25,false) && roundTo(NaN) === 0)
  const count = z => { const w = world(); w.run(.1); w.t.speed = 0; let n = 0; while (w.t.on && n++ < 1000) w.tanks.struck(new T.Vector3(w.t.x+Math.sin(w.t.yaw)*z,Y+1,w.t.z+Math.cos(w.t.yaw)*z),1.25); assert.equal(w.now.broken.xe,1); return n }
  const front = count(3.15), back = count(-3.15)
  assert.ok(front >= 180 && front <= 220,`${front}`)
  assert.ok(Math.abs(back*2-front) < 4,`${back}`)
  // At a follower's nothing is taken off there: the lead is told, not of every round by itself.
  const f = world({following:true}), sent = []
  f.t.on = true
  f.tanks.told = (k, d) => sent.push([k,d])
  f.run(2,s => { if (Math.round(s*60)%8 === 0) f.tanks.struck(new T.Vector3(1.75,Y+1,0),1.25) })
  assert.ok(f.t.hp === HP && sent.length > 3 && sent.length <= 10,`${sent.length}`)
  const lead = world()
  lead.run(.1)
  for (const [k,d] of sent) lead.tanks.harm(k,d)
  assert.ok(lead.t.hp < HP-5 && lead.t.hp > HP-10)
  for (const bad of [[3,5],[0,1e9],[0,-4],[0,NaN]]) lead.tanks.harm(...bad)
  assert.ok(lead.t.hp > HP-10)
})

test('it keeps to its way, forward and back, and stops for who stands before it', () => {
  const t = {x:0,z:0,yaw:0,speed:0,back:false}
  let n = 0
  while (!drive(t,[0,12],1/60) && n++ < 1200);
  assert.ok(Math.hypot(t.x,t.z-12) < .6)
  n = 0
  while (!drive(t,[0,0],1/60) && n++ < 1200);
  assert.ok(Math.abs(t.z) < .6 && Math.abs(t.yaw) < .1,'backward, without turning round')
  const w = world({path:[[0,-14],[0,14]],at:[60,60]})
  let low = 0, high = 0
  w.run(60,() => { low = Math.min(low,w.t.z); high = Math.max(high,w.t.z) })
  assert.ok(low < -13 && high > 5)
  const stop = world({path:[[0,40]],at:[0,14],walls:[{x0:-3,x1:3,z:12,h:4}]})
  stop.run(20)
  assert.ok(stop.t.z < 14-3.15-1 && !stop.me.hurts.length)
})

test('told to the others, it stands, warns and falls as at the lead', () => {
  const lead = world(), far = world({following:true})
  let warned = false
  for (let k = 0; k < 60*14; k++) {
    lead.tanks.step(1/60,lead.now,{})
    if (k%5 === 0) far.tanks.watch(JSON.parse(JSON.stringify(lead.tanks.pack() ?? null)))
    far.tanks.step(1/60,far.now,{})
    warned ||= far.t.ring.visible
    if (lead.t.lay > .3) assert.ok(Math.abs(far.t.lay-lead.t.lay) < .15)
  }
  assert.ok(warned && far.heard.includes('cannon') && far.heard.includes('lock'))
  assert.equal(far.burst.length,0,'the blast itself is told by wrecks.js')
  assert.ok(Math.abs(far.t.aim-lead.t.aim) < .1)
  // A blast at a follower is counted by the lead alone.
  far.tanks.blast(new T.Vector3(1.9,Y+1,0),1)
  assert.equal(far.t.hp,HP)
  lead.tanks.blast(new T.Vector3(1.9,Y+1,0),1)
  far.tanks.watch(lead.tanks.pack())
  assert.equal(far.t.hp,HP-34)
  lead.tanks.blast(new T.Vector3(1.9,Y+1,0),1.8)
  Object.assign(far.now.broken,lead.now.broken)
  far.tanks.watch(lead.tanks.pack())
  far.tanks.step(1/60,far.now,{})
  assert.ok(far.t.gone && !far.dead.length)
})

test('after a fall it is back where it began, no better; from the start, as new', () => {
  const w = world({path:[[0,20]],at:[50,60]})
  w.run(5)
  w.tanks.blast(new T.Vector3(w.t.x+1.9,Y+1,w.t.z),1)
  w.tanks.reset(w.now)
  assert.deepEqual([w.t.z,w.t.hp,w.t.on],[0,HP-34,false])
  w.now.broken.xe = 1
  w.tanks.reset(w.now)
  assert.ok(w.t.gone && w.t.body.root.visible)
  w.now.at = -1; w.now.broken = {}
  w.tanks.reset(w.now)
  assert.deepEqual([w.t.hp,w.t.gone],[HP,false])
  // Said to be broken by another, or by the play helper: no second blast.
  w.now.at = 2; w.now.broken = {xe:1}
  w.run(1)
  assert.ok(w.t.gone && !w.dead.length && !w.burst.length)
})
