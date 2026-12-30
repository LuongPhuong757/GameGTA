// Harder for a larger squad without more of them (../src/soldier/growth.js,
// together.js, roles.js): one alone has it as ever.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {ABOUT,FAIR,SQUAD,fair,forSquad,nextOf,row,teamOf} from '../src/soldier/growth.js'
import {berths,standing} from '../src/soldier/few.js'
import {HEAVY,KINDS,ROLES,thick,through} from '../src/soldier/roles.js'
import {LOT,createTogether,lots,rounding} from '../src/soldier/together.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {drops} from '../src/soldier/battle.js'
import {createCamps} from '../src/soldier/camps.js'
import {SITES,solids} from '../src/soldier/posts.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'

test('one alone has it as ever; for more it only ever gets harder, within what was agreed', () => {
  for (const [what,list] of Object.entries(SQUAD)) assert.equal(list.length,5,what)
  const alone = Object.fromEntries(Object.entries(SQUAD).map(([k,v]) => [k,v[0]]))
  assert.deepEqual(alone,{about:4,stands:Infinity,house:Infinity,next:[2,4],harm:1,hits:1,stand:1,rest:1,pins:0,flanks:0,bunch:Infinity,apart:Infinity,heavy:0,share:1})
  for (const what of ['about','harm','hits','stand','pins','flanks','heavy']) assert.ok(SQUAD[what].every((v,k) => !k || v >= SQUAD[what][k-1]),what)
  for (const what of ['rest','share']) assert.ok(SQUAD[what].every((v,k) => !k || v <= SQUAD[what][k-1]),what)
  assert.ok(SQUAD.harm[4] <= 1.2 && SQUAD.hits[4] <= 1.15 && SQUAD.stand[4] <= 1.15)
  assert.ok(ABOUT.every((n,k) => n <= SQUAD.stands[k] && n <= 6))
  assert.deepEqual([0,1,2.7,5,9,NaN].map(row),[0,0,1,4,4,0])
  for (const n of [1,2,3,4,5]) { const [a,b] = SQUAD.next[n-1]; assert.equal(nextOf(n,() => 0),a); assert.equal(nextOf(n,() => 1),b) }
})

test('no one falls from full health to one man in under a second and a half, nor to all of them in under one', () => {
  const whole = 100, down = men => {
    const blows = []
    let left = whole
    for (let t = 0; t < 60; t += .05) for (const m of men) if ((left -= fair(blows,t,m,30,whole)) <= 0) return t
    return Infinity
  }
  assert.ok(down(['a']) >= 1.5,'one: '+down(['a']))
  assert.ok(down(['a','b','c','d']) >= .99,'four: '+down(['a','b','c','d']))
  assert.equal(fair([],0,'a',12,whole),12,'a single round does what it does')
  assert.equal(fair([],0,'a',12,Infinity),12)
  assert.ok(FAIR.part < 1)
})

test('thick armour stops what comes from before him, not from the side or behind', () => {
  // He looks to -z: a round that flies to +z comes from before him.
  const to = (x, z) => ({x,y:0,z})
  assert.equal(through(0,to(0,1),'body'),HEAVY.front)
  assert.equal(through(0,to(1,0),'body'),HEAVY.side)
  assert.equal(through(0,to(-1,.1),'limb'),HEAVY.side)
  assert.equal(through(0,to(0,-1),'body'),HEAVY.back)
  assert.equal(through(Math.PI/2,to(1,0),'body'),HEAVY.front)
  assert.equal(through(0,to(0,1),'blast'),1)
})

test('one in thick armour in a team, from three players on; never dealt by lot', () => {
  assert.ok(!KINDS.includes('heavy') && ROLES.heavy)
  const many = list => list.filter(k => k === 'heavy').length
  for (const n of [1,2]) assert.deepEqual(thick(['rush'],8,n),['rush'])
  for (const n of [3,4,5]) {
    assert.equal(many(thick([],8,n)),1)
    const all = thick([null,'medic',null,'rush'],8,n,1)
    assert.equal(all[2],'heavy')
    assert.deepEqual([all[1],all[3],all.length],['medic','rush',8])
    assert.deepEqual(thick([],3,n),[],'none among three')
  }
})

const me = (x, z) => ({position:{x,y:0,z}})
const foe = (name, x, z, prey, more) => ({name,on:true,dead:false,calm:false,seen:true,prey,away:Math.hypot(x-prey.position.x,z-prey.position.z),march:{position:{x,y:0,z}},home:null,...more})
test('one or two keep them down while another goes round, the next by the other side; none of it against one alone', () => {
  assert.equal(lots([me(0,0),me(LOT-1,0),me(2*LOT-3,0),me(90,0)]).length,2)
  for (const players of [1,2,3,4,5]) {
    const squad = Array.from({length:players},(_,k) => me(k,0)), together = createTogether(), hands = []
    const men = Array.from({length:6},(_,k) => foe(k,(k-2.5)*4,25,squad[k%players]))
    let most = 0
    for (let t = 0; t < 200; t += .5) {
      together.step(.5,men,squad,players)
      const out = men.filter(m => m.flank)
      most = Math.max(most,out.length)
      // The same man may set out again the moment he is done: each time counts.
      for (const m of out) if (m.had !== m.flank) { m.had = m.flank; hands.push(m.flank.hand) }
      assert.ok(new Set(out.map(m => m.flank.hand)).size === out.length,'no two by the same way')
      assert.ok(men.filter(m => m.pins).length <= forSquad('pins',players))
      assert.ok(out.every(m => !m.pins && rounding(m)))
    }
    assert.equal(most,forSquad('flanks',players),players+' players')
    if (players === 1) { assert.equal(hands.length,0); continue }
    assert.ok(hands.length > 2)
    // Two at a time are only ever on different sides (above).
    if (most < 2) assert.ok(hands.every((h,k) => !k || h !== hands[k-1]),'by turns: '+hands)
  }
  // Who finds no way stays where he is for a while.
  const c = [me(0,0),me(1,0)], together = createTogether(), men = [0,1,2].map(k => foe(k,k*3-3,20,c[0]))
  for (let t = 0; t < 8 && !men.some(m => m.flank); t += .5) together.step(.5,men,c,2)
  const m = men.find(m => m.flank)
  together.balk(m)
  assert.ok(!m.flank && m.balked > 0)
})

// ---- how many stand about ---------------------------------------------------
function town(players) {
  const list = Array.from({length:players},() => ({position:new Vector3(),velocity:new Vector3(),shots:0})), [first] = list, men = []
  const foes = {men,hunters:0,fewer:0,gate:() => ({x:60,z:0}),dismiss(m) { m.on = false },
    enlist({x,z}, skill, more) { const m = {name:men.length,on:true,dead:false,yaw:0,march:{position:new Vector3(x,0,z)},...more}; men.push(m); return m }}
  const ground = {ready:true,open:() => true,height:() => 0,settle:(x, z) => [Math.floor(x),Math.floor(z)],route:(a,b,x,z) => [x,z]}
  const crew = {list,up:() => list,off:(x, z) => Math.hypot(x-first.position.x,z-first.position.z),nearest:() => first}, battle = {state:'calm'}
  const patrols = createPatrols({foes,ground,motor:first,crew,battle,say() {}}), live = () => men.filter(m => m.on && !m.dead)
  const run = (s, beat) => { for (let t = 0; t < s; t += .1) patrols.step(.1,{at:1},beat,{x:-60,y:0,z:0}) }
  return {foes,men,live,run,patrols,kill(m) { m.dead = true; m.home.killed(m) }}
}
test('of a walking team no more stand there than are agreed; the rest come as they fall, and it is done with once all have', () => {
  for (const players of [1,2,3,5]) {
    const f = town(players), beat = {kind:'go',patrol:1}, all = Math.min(8,teamOf(players))
    f.run(8,beat)
    assert.equal(f.live().length,players > 1 ? Math.min(all,ABOUT[players-1]) : all,players+' players')
    const n = f.patrols.teams[0].n
    assert.equal(n,all)
    let most = 0
    for (let k = 0; k < all; k++) {
      assert.equal(f.patrols.teams.length,1,'not over with '+(all-k)+' to come')
      f.kill(f.live()[0])
      f.run(12,beat)
      most = Math.max(most,f.live().length)
    }
    assert.ok(most <= Math.max(all-1,ABOUT[players-1]))
    assert.equal(f.men.filter(m => m.dead).length,all)
  }
})

test('how many more may stand about', () => {
  const foes = {men:[{on:true},{on:true,calm:true},{on:true,dead:true},{on:false}]}
  assert.equal(standing(foes),2)
  assert.equal(berths(foes,1),Infinity)
  assert.equal(berths(foes,5),SQUAD.stands[4]-2)
})

test('what lies about is thinned, but one alone finds as much as ever', () => {
  assert.ok(drops(100,0,.05,1) && drops(100,0,.05,1,1) && !drops(100,0,.05,1,.3))
  assert.ok(drops(50,3,.99,0,.3),'one hurt with nothing left still finds some')
  for (const n of [1,2,3,4,5]) assert.ok(n*forSquad('share',n) <= 2)
})

test('a post fills up as its guards fall, also with the squad looking on; two in thick armour at most; and it can be laid bare', () => {
  const shapes = solids(), geo = geometry({shapes},new Vector3()), feet = body(geo), site = SITES.find(s => s.id === 'c')
  for (const [players,watched] of [[1,false],[5,false],[5,true]]) {
    const position = new Vector3(site.x,-19.18,site.z), men = [], list = Array.from({length:players},(_,id) => ({id,me:!id,position,velocity:new Vector3(),shots:0}))
    const crew = {list,self:list[0],up:() => list,off:(x,z) => Math.hypot(x-position.x,z-position.z),nearest:() => list[0]}
    const foes = {men,MOST:20,fewer:0,watched:() => watched,gate:() => ({x:position.x+50,z:position.z}),get hunters() { return 0 },dismiss(m) { m.on = false },
      enlist({x,z}, skill, more) { const m = {name:men.length,on:true,dead:false,known:1,calm:true,aware:0,away:99,march:{position:new Vector3(x,-19.2,z)},...more}; men.push(m); return m }}
    const camps = createCamps({shapes,camera:{},scene:{add() {}},u:{night:{value:0},sun:{value:new Vector3(0,1,0)}}},{motor:{geo,feet,position},foes,ground:{open:() => true},crew,on() {}}), c = camps.list.find(c => c.id === 'c')
    let most = 0, all = 0
    const up = () => men.filter(m => m.on && !m.dead), run = s => { for (let t = 0; t < s; t += .05) { camps.step(.05,false); if (players > 1) most = Math.max(most,up().length) } }
    run(25)
    assert.equal(men.length,up().length,'no one is put there and taken off again')
    assert.equal(up().length,players > 1 ? SQUAD.stands[4] : 16)
    for (let t = 0; t < 60 && c.guards > 0; t++) { const m = up().find(m => m.home === c); if (m) { m.dead = true; camps.killed(m); all++ } run(2) }
    assert.deepEqual([c.guards,all],[0,16])
    assert.ok(most <= SQUAD.stands[4])
    assert.equal(new Set(men.filter(m => m.role === 'heavy' && m.home === c).map(m => m.post)).size,players > 1 ? 2 : 0)
  }
})

test('with the squad at two posts far apart the places are shared, and stay so', () => {
  const shapes = solids(), geo = geometry({shapes},new Vector3()), feet = body(geo), men = []
  const list = ['a','d'].flatMap(id => { const s = SITES.find(s => s.id === id); return [0,1].map(() => ({id:0,position:new Vector3(s.x,-19.18,s.z),velocity:new Vector3(),shots:0})) }).map((c,id) => ({...c,id,me:!id}))
  const flat = (c, x, z) => Math.hypot(x-c.position.x,z-c.position.z), off = (x, z) => Math.min(...list.map(c => flat(c,x,z)))
  const crew = {list,self:list[0],up:() => list,off,nearest:(x,z) => list.reduce((a,b) => flat(a,x,z) <= flat(b,x,z) ? a : b)}
  const foes = {men,MOST:20,fewer:0,watched:() => false,gate:() => null,get hunters() { return 0 },dismiss(m) { m.on = false },
    enlist({x,z}, skill, more) { const m = {name:men.length,on:true,dead:false,known:1,calm:true,aware:0,away:99,march:{position:new Vector3(x,-19.2,z)},...more}; men.push(m); return m }}
  const camps = createCamps({shapes,camera:{},scene:{add() {}},u:{night:{value:0},sun:{value:new Vector3(0,1,0)}}},{motor:{geo,feet,position:list[0].position},foes,ground:{open:() => true},crew,on() {}})
  const run = s => { for (let t = 0; t < s; t += .05) camps.step(.05,false) }
  run(20)
  const had = men.length
  assert.equal(men.filter(m => m.on).length,SQUAD.stands[3])
  run(20)
  assert.equal(men.length,had,'no one is put there and taken off again without end')
})

test('a squad set down in the midst of a post has it full at once; and where the nearest places are in sight, others come', () => {
  const shapes = solids(), geo = geometry({shapes},new Vector3()), feet = body(geo), site = SITES.find(s => s.id === 'c'), men = []
  const position = new Vector3(site.x,-19.18,site.z), list = Array.from({length:5},(_,id) => ({id,me:!id,position,velocity:new Vector3(),shots:0})), off = (x, z) => Math.hypot(x-position.x,z-position.z)
  const sites = SITES.filter(s => s.id === 'c'), crew = {list,self:list[0],up:() => list,off,nearest:() => list[0]}
  let tries = 0
  // They see whatever is on one side of them, and a way in is seldom found.
  const foes = {men,MOST:20,fewer:0,watched:x => x < position.x+4,gate:() => ++tries%5 ? null : {x:position.x+50,z:position.z},get hunters() { return 0 },dismiss(m) { m.on = false },
    enlist({x,z}, skill, more) { const m = {name:men.length,on:true,dead:false,known:1,calm:true,seen:true,aware:1,away:99,march:{position:new Vector3(x,-19.2,z)},...more}; men.push(m); return m }}
  const camps = createCamps({shapes,camera:{},scene:{add() {}},u:{night:{value:0},sun:{value:new Vector3(0,1,0)}}},{sites,motor:{geo,feet,position},foes,ground:{open:() => true},crew,on() {}}), c = camps.list[0]
  const up = () => men.filter(m => m.on && !m.dead), run = s => { for (let t = 0; t < s; t += .05) camps.step(.05,false) }
  run(1)
  assert.equal(up().length,SQUAD.stands[4])
  let few = 0
  while (c.guards > SQUAD.stands[4]) { const m = up()[0]; m.dead = true; camps.killed(m); run(3); few += up().length < SQUAD.stands[4]-2 }
  assert.ok(few === 0,'never long without them')
  // Fallen, they are set back there, and so is the post.
  for (const m of men) m.on = false
  camps.regroup()
  run(1)
  assert.equal(up().length,Math.min(c.guards,SQUAD.stands[4]))
})
