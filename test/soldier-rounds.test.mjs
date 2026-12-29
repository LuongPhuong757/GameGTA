// What guards do while all is quiet, and who of them leaves his place in a
// fight (src/soldier/rounds.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {LEASH,OUTING,createFooting,createRounds,level,sally} from '../src/soldier/rounds.js'
import {seeded} from '../src/soldier/story/director.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'

const gap = (a, b) => Math.hypot(a.x-b.x,a.z-b.z)
// Men who walk as they are told, on a floor that is there if `floor(x, z)`.
function post({n = 4, floor = () => true, rounds = {r:7,stay:3.6,at:{x:0,z:0}}, given = null, route, seed = 5} = {}) {
  const random = seeded(seed), home = {x:0,z:0,r:8,rounds}, asked = []
  const r = createRounds({footing:(x,z,y) => floor(x,z) ? y : null,random,route:route && ((m,x,z) => { asked.push(clock); return route(m,x,z) })})
  let clock = 0
  const men = Array.from({length:n},(_,k) => ({name:k,on:true,dead:false,calm:true,halt:false,turn:null,aboard:null,safe:false,trail:null,daze:0,high:0,way:null,home,patch:home,
    march:{position:new Vector3(Math.cos(k*2.4)*(3+k*.8),0,Math.sin(k*2.4)*(3+k*.8))},...r.fresh(),...given?.[k]}))
  const run = (s, each = () => {}) => { for (let t = 0; t < s; t += .05) {
    clock += .05
    r.step(.05,men.filter(m => m.on && !m.dead))
    for (const m of men) if (m.way && !m.halt) {
      const p = m.march.position, dx = m.way[0]-p.x, dz = m.way[1]-p.z, l = Math.hypot(dx,dz)
      if (l < .2) { m.way.splice(0,2); if (!m.way.length) m.way = null } else { const s = Math.min(l,1.8*.05); p.x += dx/l*s; p.z += dz/l*s }
    }
    each()
  } }
  return {men,home,run,asked}
}

test('no guard stands on one spot, they do not go in step, and one is always near what they guard', () => {
  for (const seed of [1,2,3,4,5,6]) {
    const s = post({seed}), seen = s.men.map(() => []), ways = []
    let close = Infinity, alone = 0, looks = new Set()
    s.run(60,() => {
      s.men.forEach((m,k) => seen[k].push(m.march.position.clone()))
      ways.push(s.men.filter(m => m.way).length)
      for (const m of s.men) if (m.gaze !== null) looks.add(m.gaze)
      for (const a of s.men) for (const b of s.men) if (a.name < b.name) close = Math.min(close,gap(a.march.position,b.march.position))
      alone = Math.max(alone,Math.min(...s.men.map(m => Math.hypot(m.march.position.x,m.march.position.z))))
    })
    for (const all of seen) {
      const still = Math.max(...all.filter((_,k) => k%20 === 0).map(a => all.filter(b => gap(a,b) < .6).length/all.length))
      assert.ok(still < .75,'he stands: '+still)
      assert.ok(all.every(p => gap(p,all[0]) < 14 && Math.hypot(p.x,p.z) > .6))
    }
    assert.ok(Math.max(...ways) <= 2 && ways.some(n => n === 0) && ways.some(n => n > 0))
    assert.ok(alone < 4.6,'no one by them: '+alone)
    assert.ok(looks.size > 20)
  }
})
test('a round that was given is walked in turn, with its rests, round what stands between; one point is kept', () => {
  const round = [[6,0,1],[6,6,1],[0,6,1]], s = post({n:2,given:[{round},{round:[[-6,-6]]}],floor:(x,z) => !(x > 2 && x < 4 && z > -2 && z < 8),route:(m,x,z) => [m.march.position.x,-4,x,-4,x,z].map((v,k) => k === 0 ? m.march.position.x : v)})
  const at = []
  s.run(120,() => { const m = s.men[0]; if (!m.way) { const k = round.findIndex(([x,z]) => Math.hypot(x-m.march.position.x,z-m.march.position.z) < .5); if (k >= 0 && k !== at.at(-1)) at.push(k) } })
  assert.ok(at.length >= 6 && at.every((k,n) => !n || k === (at[n-1]+1)%3),at.join())
  assert.ok(s.asked.length > 0,'the wall is gone round by a way')
  assert.ok(gap(s.men[1].march.position,{x:-6,z:-6}) < .5 && s.men[1].gaze !== null)
  assert.equal(s.men[0].round,round)
})
test('who is told to halt, to look, or fights, is let be; and no more than one way is looked for in a tick', () => {
  const s = post({n:4,given:[0,1,2,3].map(k => ({round:[[9*(k+1),0],[9*(k+1),9]]})),floor:() => false,route:() => null})
  Object.assign(s.men[0],{halt:true}); s.men[1].calm = false; s.men[2].turn = 1
  s.run(30)
  assert.ok(s.men.slice(0,3).every(m => !m.way && m.gaze === null))
  assert.ok(s.asked.length > 1 && new Set(s.asked).size === s.asked.length)
  // One who does not know the player's floor goes on with his in a fight.
  const t = post({n:1}); Object.assign(t.men[0],{calm:false,pinned:true})
  let went = 0; t.run(30,() => { went += t.men[0].way ? 1 : 0 })
  assert.ok(went > 20)
})
test('within his house he stays, and where there is no floor he does not set foot', () => {
  const s = post({n:3,rounds:{r:8,stay:0,inward:true,within:(x,z) => Math.abs(x) < 5 && Math.abs(z) < 7},floor:(x,z) => !(Math.abs(x-1) < .5 && z < 4)})
  s.run(60,() => { for (const m of s.men) { const p = m.march.position; assert.ok(Math.abs(p.x) < 6 && Math.abs(p.z) < 7.2) } })
  // One with nowhere to go still looks about.
  const t = post({n:1,floor:() => false}), looks = new Set()
  t.run(30,() => looks.add(t.men[0].gaze))
  assert.ok((t.men[0].round?.length ?? 1) === 1 && looks.size > 5)
})
test('after a fight he goes back to his place, and has a round there again', () => {
  const s = post({n:3,route:(m,x,z) => [x,z]}), before = s.men.map(m => m.march.position.clone())
  s.run(20)
  for (const m of s.men) { m.calm = false; m.way = null; m.march.position.set(26+3*m.name,0,20); m.round = m.draft = null }
  s.run(1)
  for (const m of s.men) m.calm = true
  s.run(60)
  s.men.forEach((m,k) => assert.ok(gap(m.march.position,before[k]) < 13 && m.round.length > 1,m.name+' '+gap(m.march.position,before[k])))
})
test('a floor holds him but for its edge, a wall and a gap', () => {
  const box = (x,y,z,w,h,d) => ({x,y,z,w,h,d,yaw:0,tag:'post'})
  const geo = geometry({shapes:[box(0,9.8,0,12,.4,12),box(3,11,0,.3,2,6),box(20,9.8,0,12,.4,12)]},new Vector3()), firm = createFooting(geo,body(geo,null))
  assert.ok(Math.abs(firm(0,0,10)-10) < .01 && firm(5.8,0,10) === null && firm(8,0,10) === null && firm(3,0,10) === null)
  assert.ok(level(firm,{x:-4,y:10,z:4.5},4.5,4.5) !== null)
  assert.equal(level(firm,{x:0,y:10,z:0},5,0),null,'through the wall')
  assert.equal(level(firm,{x:4.6,y:10,z:4.6},16,4.6),null,'over the gap')
})

function fight(n, more = {}) {
  const patch = {x:0,z:0,r:7,rounds:{r:7}}, him = {position:new Vector3(20,0,0)}
  const men = Array.from({length:n},(_,k) => ({name:k,on:true,dead:false,calm:false,halt:false,high:0,seen:true,prey:him,home:patch,patch,way:null,march:{position:new Vector3(k-1,0,2*k-3)},...more}))
  return {men,him,patch}
}
test('one or two go round to his side for a while, and the rest hold, one of them close by', () => {
  for (const [n,most] of [[1,0],[2,1],[3,1],[4,2],[8,2]]) {
    const {men,him,patch} = fight(n), random = seeded(n), went = new Set()
    let out = 0, turns = 0, last = ''
    for (let t = 0; t < 90; t += .1) {
      sally(men,.1,random)
      const now = men.filter(m => m.sally > 0)
      out = Math.max(out,now.length)
      const names = now.map(m => m.name).join(); if (names !== last) { last = names; turns++ }
      for (const m of now) {
        went.add(m.name)
        // From him, the place lies along -x: a side is well off that.
        const off = Math.abs(Math.atan2(Math.sin(m.side-Math.PI),Math.cos(m.side-Math.PI)))
        assert.ok(off > 1.3 && off < 2.6 && !m.stays)
      }
      if (now.length === 2) assert.notEqual(now[0].hand,now[1].hand)
      assert.ok(men.filter(m => !(m.sally > 0)).length >= Math.ceil(n/2) && men.filter(m => m.stays).length === 1)
    }
    assert.equal(out,most)
    if (n > 2) assert.ok(turns > 4 && went.size > most,'they take turns')
  }
})
test('they can not be lured off: too far away, out of sight or alarmed no more, they are back at their place', () => {
  const start = () => { const f = fight(4); sally(f.men,.1,seeded(3)); sally(f.men,.1,seeded(4)); assert.equal(f.men.filter(m => m.sally > 0).length,2); return f }
  const a = start(); a.him.position.x = OUTING+20; sally(a.men,.1,seeded(3))
  assert.ok(a.men.every(m => !(m.sally > 0) && m.side == null))
  const b = start(), far = b.men.find(m => m.sally > 0); far.march.position.set(LEASH+8,0,0); sally(b.men,.1,seeded(3))
  assert.ok(!(far.sally > 0) && far.tied > 3 && far.wait === 0)
  const c = start(); for (const m of c.men) m.seen = false
  for (let t = 0; t < 3; t += .1) sally(c.men,.1,seeded(3))
  assert.ok(c.men.every(m => !(m.sally > 0)))
  const d = start(); for (const m of d.men) m.calm = true; sally(d.men,.1,seeded(3))
  assert.ok(d.men.every(m => !(m.sally > 0) && !m.stays))
  // The one who stayed is dead: another stays.
  const e = start(), kept = e.men.find(m => m.stays); sally(e.men.filter(m => m !== kept),.1,seeded(3))
  assert.equal(e.men.filter(m => m !== kept && m.stays && !(m.sally > 0)).length,1)
})
