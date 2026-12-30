// Lâm in chapter 2 (src/soldier/story/ward.js, two.js): what the squad's fire
// does to him and the enemy's does not, what the others see of it, that the
// story goes on without him from wherever he falls; and the teams who hold
// him (patrol.js, `groups`).
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {BURST,createWard,struck} from '../src/soldier/story/ward.js'
import {createDirector} from '../src/soldier/story/director.js'
import {two} from '../src/soldier/story/two.js'
import {GATE,HILLS,MARKET,WORKS,venice as spot} from '../src/soldier/story/venice.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {pickHouse} from '../src/soldier/story/houses.js'
import {lagoon,solids as walls} from '../src/soldier/rooms/index.js'
import {venice,shores} from '../src/island/sights/venice.js'
import {LAGOON} from '../src/island/sights/zones.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {createGround} from '../src/soldier/ground.js'
import {solids} from '../src/soldier/posts.js'

const DT = 1/60, v3 = (x,y,z) => new Vector3(x,y,z)
// An open field with the squad and one to be brought out of it, on one machine.
const SPEC = {id:'lam',name:'Lâm',seed:21,place:'held',free:0,rest:{at:[2],place:'locks',dx:1,dz:1},gone:[3],safe:[4],hurt:[['Vy','Trúng rồi!']]}
function field(following = false) {
  const me = {id:'a',me:true,position:v3(0,0,0),velocity:v3(0,0,0),down:false}, mate = {id:'b',position:v3(30,0,0),velocity:v3(0,0,0),down:false}
  const flat = {ready:true,open:() => true,height:() => 0,settle:(x,z) => [Math.floor(x),Math.floor(z)],route:(a,b,c,d) => [c,d]}
  me.ground = mate.ground = flat
  const list = [me,mate], off = (x,z) => Math.min(...list.map(c => Math.hypot(c.position.x-x,c.position.z-z)))
  const crew = {list,up:() => list.filter(c => !c.down),off,nearest:(x,z) => list.reduce((a,b) => Math.hypot(a.position.x-x,a.position.z-z) <= Math.hypot(b.position.x-x,b.position.z-z) ? a : b)}
  const foes = {men:[],following,gate:() => null}, battle = {news:null}, fired = [], marks = {trace() {}}, wrecks = {}, sent = []
  battle.told = o => sent.push(o)
  const now = {at:0,broken:{},places:{held:{x:4,y:0,z:0,yaw:0}, locks:{x:20,y:0,z:20}},queue:[],done:false,late:false}
  const actor = {stride:1,phase:0}, person = {actor,ready:true,shade:null,hide() {},draw() {}}
  const ward = createWard({camera:{position:v3(0,1,0)}},SPEC,{motor:{position:me.position,feet:{below:() => ({y:0})}},crew,foes,battle,marks,wrecks,fired,geo:{cast:() => 99},person})
  ward.following = following
  const f = {me,mate,foes,battle,marks,wrecks,now,ward,sent,run(s) { for (let t = 0; t < s; t += DT) ward.step(DT,now) },
    // The player's own round, a mate's, one of the enemy's; each aimed `y` high.
    mine(y, x = ward.at.x) { const o = me.position; fired.forEach(g => g(v3(x,y,ward.at.z),v3(o.x-1,y,o.z))) },
    theirs(y) { const {x,z} = ward.at; marks.trace(v3(mate.position.x,y,mate.position.z),v3(x-2,y,z)) },
    foe(y) { const gun = v3(12,y,0); foes.men.push({on:true,dead:false,calm:false,gun,march:{position:v3(12,0,0)}}); marks.trace(gun,v3(ward.at.x-3,y,0)); foes.men.length = 0 },
    blast(d, foe = false) { wrecks.felt(v3(ward.at.x+d,.2,ward.at.z),1,foe) }}
  f.run(.1)
  return f
}

test('a round strikes his head or his body, or goes by', () => {
  const p = {x:0,y:0,z:0}, by = (y, off = 0) => struck(v3(off,y,-10),v3(off,y,10),p)
  assert.equal(by(1.65),'head'); assert.equal(by(1),'body'); assert.equal(by(1,.3),'body')
  assert.equal(by(1,.5),null); assert.equal(by(1.65,.3),null); assert.equal(by(2),null)
  // It stops short of him.
  assert.equal(struck(v3(0,1,-10),v3(0,1,-2),p),null)
  // He sits, or keeps low: over his head it goes by.
  assert.equal(struck(v3(0,1.5,-10),v3(0,1.5,10),p,1.12),null)
})

test('the first round of the squad\'s wounds him, the next kills him; a burst is one', () => {
  const f = field(), {now,ward} = f
  assert.equal(ward.stage,'bound')
  f.mine(.6); f.mine(.6)
  assert.ok(now.broken['lam-hurt'] && !now.broken['lam-down'],'a burst')
  assert.deepEqual(now.queue,SPEC.hurt)
  assert.ok(f.battle.news.bad && f.sent.length === 1,'and all are told')
  f.run(BURST+.1); f.mine(.6)
  assert.ok(now.broken['lam-down'] && !now.broken['lam-mute'],'he has a last word')
  assert.equal(ward.stage,'down')
  f.run(1); f.mine(.6)
  assert.equal(f.sent.length,2,'and no more is done to him')
})

test('one in the head, or a blast, kills at once; so does a mate\'s; the enemy\'s never', () => {
  let f = field(); f.mine(1)
  assert.ok(f.now.broken['lam-down'] && f.now.broken['lam-mute'])
  f = field(); f.blast(2)
  assert.ok(f.now.broken['lam-down'] && f.now.broken['lam-mute'])
  f = field(); f.blast(6); f.blast(1,true)
  assert.deepEqual(f.now.broken,{})
  f = field(); f.theirs(.6)
  assert.ok(f.now.broken['lam-hurt'])
  f = field(); for (let k = 0; k < 6; k++) { f.foe(.6); f.foe(1); f.run(BURST+.1) }
  assert.deepEqual(f.now.broken,{})
  // Nor is it counted by a machine that is told of it.
  f = field(true); f.mine(1); f.theirs(.6); f.blast(1)
  assert.deepEqual(f.now.broken,{})
})

test('off in the boat, at the last word, or with the squad down, nothing happens to him', () => {
  const f = field()
  f.now.at = 3; f.run(.1)
  assert.ok(!f.ward.at && f.ward.stage === null)
  f.now.at = 4; f.run(.1)
  f.mine(1.65); f.blast(1)
  f.now.at = 1; f.now.late = true; f.mine(1.65)
  assert.deepEqual(f.now.broken,{})
})

test('loose he comes along, keeps out of the line of fire, and waits where he is wanted', () => {
  const f = field(), {ward,me,now,foes} = f
  now.at = 1; f.run(.1)
  me.position.set(0,0,40); f.mate.position.set(0,0,41); f.run(12)
  assert.ok(Math.hypot(ward.at.x,ward.at.z-40) < 8,'left behind '+ward.at.z)
  // A man of theirs fires from the south: he is not between them for long.
  foes.men.push({on:true,dead:false,calm:false,gun:v3(0,1.4,70),march:{position:v3(0,0,70)}})
  let low = 0, inway = 0
  for (let k = 0; k < 600; k++) { f.run(DT); if (k > 240) { if (ward.at.low > .8) low++; if (ward.at.z > 41 && Math.abs(ward.at.x) < 1) inway++ } }
  assert.ok(low > 200,'keeps low '+low)
  assert.ok(inway < 30,'in the line of fire '+inway)
  foes.men.length = 0
  now.at = 2; me.position.set(20,0,16); f.run(12)
  assert.ok(Math.hypot(ward.at.x-21,ward.at.z-21) < 1.6,'at his place')
})

test('the others have him where the lead has; what is done to him stays so after a fall', () => {
  const a = field(), b = field(true)
  a.now.at = b.now.at = 1
  a.me.position.set(0,0,20)
  let t = 0, worst = 0
  for (let k = 0; k < 400; k++) {
    t += DT
    a.run(DT/2)
    if (k%5 === 0) { const o = a.ward.pack(); assert.ok(JSON.stringify(o).length < 60); b.ward.watch(JSON.parse(JSON.stringify(o)),t) }
    b.ward.moment = t-.1
    b.run(DT/2)
    if (k > 60) worst = Math.max(worst,Math.hypot(a.ward.at.x-b.ward.at.x,a.ward.at.z-b.ward.at.z))
  }
  assert.ok(worst < 1.2,'behind by '+worst)
  for (const o of [undefined,'x',[1],[1,2,3,4,5,NaN]]) b.ward.watch(o,t+1)
  a.mine(1.65)
  assert.equal(a.ward.stage,'down')
  const {x,z} = a.ward.at
  a.ward.reset(); a.me.position.set(-30,0,-30); a.run(1)
  assert.equal(a.ward.stage,'down')
  assert.ok(Math.hypot(a.ward.at.x-x,a.ward.at.z-z) < .1,'he lies where he fell')
})

// ---- in the story -------------------------------------------------------------
// Played by one who goes where he is sent; `fall(now, beat)`: what befalls Lâm.
function play(rolls, route, befall = () => {}) {
  let fighting = false, left = 0, k = 0
  const p = {x:0,z:0,down:false}, seen = []
  const d = createDirector(two,{pick:() => ({x:50*++k,y:0,z:0}),fight() { fighting = true; left = 1 },ease() { fighting = false },won:() => !fighting,progress:() => ({beaten:0,share:0}),cleared:() => d.now.clock > 1,spot:() => ({position:[p.x,0,0],yaw:0}),run:of => of ? undefined : {seed:5,rolls}})
  let most = 60*900
  while (!d.now.done && !d.now.late && most-- > 0) {
    if (d.place) p.x = d.place.x
    if (fighting && (left -= DT) < 0) fighting = false
    if (d.beat?.kind === 'choose') d.vote(0,route)
    const m = d.hint(0); if (m) d.act(0,m)
    if (d.beat && seen.at(-1) !== d.beat) seen.push(d.beat)
    befall(d.now,d.beat,d)
    d.step(DT,[p])
  }
  assert.ok(d.now.done,'stuck at '+d.now.at)
  return {d,seen}
}
const about = two.beats.filter(b => b.without)

test('alive he is held by Khôi later, whichever house, road and way out', () => {
  for (let road = 0; road < 2; road++) for (let house = 0; house < 3; house++) for (const route of ['river','road']) {
    const {d,seen} = play({road,house},route)
    assert.equal(d.now.facts.held,'lam'); assert.equal(d.now.facts.lam,undefined); assert.equal(d.now.facts.route,route)
    assert.ok(!seen.some(b => b.loud),'no word of his death')
    assert.equal(new Set(seen.flatMap(b => b.house ?? [])).size,1)
    // Only once he is loose is he to be followed; and in the boat he is gone.
    assert.ok(two.ward.free < two.ward.rest.at[0] && two.ward.gone.every(k => two.beats[k].when.route === 'river'))
  }
})
test('shot at any time while he is about, the story goes on without him, once and for all', () => {
  for (const mute of [false,true]) for (const route of ['river','road']) for (const at of about) {
    const k = two.beats.indexOf(at)
    if (at.when?.route && at.when.route !== route || two.ward.gone.includes(k) || two.ward.safe.includes(k)) continue
    const roll = at.roll?.[1] ?? 1
    let fell = false
    const {d,seen} = play({road:0,house:roll},route,(now,b,d) => {
      if (b === at) { now.broken['lam-hurt'] = now.broken['lam-down'] = 1; if (mute) now.broken['lam-mute'] = 1 }
      // And then he himself falls, on the way out.
      if (!fell && b?.goal === 'Phá vòng vây' && now.clock > .1) { fell = true; d.back(1) }
    })
    assert.ok(fell)
    assert.equal(d.now.facts.lam,'dead',at.goal); assert.equal(d.now.facts.held,'ha')
    const after = seen.slice(seen.indexOf(at)+1)
    assert.ok(after.every(b => b.loud),'nothing more of him')
    assert.ok(after.some(b => b.lines?.some(([who]) => who === 'Lâm')) === !mute,'a last word, if he had time')
    assert.equal(after.filter(b => b.lines?.some(([,l]) => /Kyoto/.test(l))).length,1,'where the ledger is, told once')
    d.back(1); assert.ok(d.now.broken['lam-down'],'dead he stays')
    d.restart(); assert.deepEqual(d.now.broken,{}); assert.equal(d.now.facts.lam,undefined,'but for a new start')
  }
})
test('a fall before he was shot, at a beat about him, does not bring him back', () => {
  let fell = false
  const {d} = play({road:0,house:0},'road',(now,b,d) => { if (!fell && b?.kind === 'solve' && now.clock > .3) { now.broken['lam-down'] = 1; fell = true; d.back(1) } })
  assert.equal(d.now.facts.held,'ha')
})
test('every beat with men and a clock has the time for it', () => {
  for (const [k,b] of two.beats.entries()) {
    if (b.limit) assert.ok([b.limit].flat()[0] >= 150,b.goal)
    if (b.timed) assert.ok(two.beats[k-1].limit,'under the clock of the one before')
    for (const [,line] of [...b.wake?.lines ?? [],...two.ward.hurt]) assert.ok(line.length < 110,line)
  }
  assert.equal(new Set(two.beats.flatMap(b => b.gift ? [b.gift.id] : [])).size,two.beats.filter(b => b.gift).length)
})

// ---- who holds him --------------------------------------------------------------
const within = (r,x,z) => { let k = false; for (let i = 0, j = r.length-2; i < r.length; j = i, i += 2) if ((r[i+1] > z) !== (r[j+1] > z) && x < (r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) k = !k; return k }
const land = shores(), water = (x,z) => within(LAGOON,x,z) && ![[2,0],[-2,0],[0,2],[0,-2]].every(([a,b]) => land.some(r => within(r,x+a,z+b)))
const geo = geometry({shapes:[...venice({plain:true}).solids,...solids(WORKS),...walls(lagoon)]},v3(0,0,0)), ground = createGround(geo,body(geo,water),HILLS)
const look = (x, z) => { ground.reset(); for (let n = 0; n < 500; n++) ground.step(v3(x,0,z)) }
function guards(players = 1) {
  const men = Array.from({length:20},(_,name) => ({name,gen:0,on:false,dead:false,yaw:0,march:{position:v3(0,0,0),velocity:v3(0,0,0)}}))
  const [x,,] = spot(352,0), z = spot(0,100)[1], position = v3(x,-19.2,z)
  const list = Array.from({length:players},(_,k) => ({id:k,me:!k,position,velocity:v3(0,0,0),down:false}))
  const crew = {list,up:() => list,off:(a,b) => Math.hypot(position.x-a,position.z-b),nearest:() => list[0]}
  const foes = {men,enlist(p,skill,more) { const m = men.find(m => !m.on); if (!m) return null; Object.assign(m,{on:true,dead:false,calm:true,seen:false,way:null},more); m.march.position.set(p.x,-19.2,p.z); return m },dismiss(m) { m.on = false },gate:() => ({x:x+50,z})}
  const battle = {state:'calm',news:null}, patrols = createPatrols({foes,ground,motor:{position},crew,battle,say() {},rooms:lagoon})
  return {men,foes,battle,patrols,position,
    // All of them, those too who come only as the first fall.
    down(t, more) { for (let k = 0; k < 400 && t.n > 0; k++) { for (const m of t.men) if (m.on && !m.dead && m.home === t.home) { m.dead = true; t.home.killed(m) } if (t.n > 0) more() } }}
}
test('three teams hold him: about the market, at the doors, and with him inside; what is done stays done', () => {
  look(...MARKET[2])
  for (const players of [1,2]) for (const beat of two.beats.filter(b => b.house)) {
    const s = guards(players), r = lagoon.find(r => r.plan === beat.house), place = pickHouse([r],s.position,[.5,.9]), now = {at:7}
    const inside = m => m.march.position.x > r.box[0] && m.march.position.x < r.box[2] && m.march.position.z > r.box[1] && m.march.position.z < r.box[3]
    s.patrols.step(DT,now,beat,place)
    assert.equal(s.patrols.teams.length,3,beat.house)
    const [square,door,room] = s.patrols.teams, all = s.men.filter(m => m.on)
    assert.ok(room.n === 4*players && all.length <= 20,all.length+' men')
    if (players === 1) assert.deepEqual([square.n,door.n,room.n],[4,4,4])
    assert.ok(room.men.every(inside) && !square.men.some(inside) && !door.men.some(inside))
    assert.ok(all.every(m => m.round?.length || m.bound),'none stands still')
    assert.ok(room.men.filter(m => m.bound).length === 1)
    const {x,z} = room.men.find(m => m.bound).march.position
    assert.ok(Math.hypot(x-place.x,z-place.z) < 4.2,'one is always by him')
    // The first is done with; then the squad falls and comes back.
    const more = () => s.patrols.step(.5,now,beat,place)
    s.down(square,more)
    assert.match(s.battle.news.line,/2 tốp/)
    s.patrols.reset(false,true)
    assert.equal(s.men.filter(m => m.on && !m.dead).length,0)
    s.men.forEach(m => Object.assign(m,{on:false,dead:false}))
    s.patrols.step(DT,now,beat,place)
    assert.equal(s.patrols.teams.length,2)
    assert.ok(!s.patrols.cleared.has('held'))
    for (const t of [...s.patrols.teams]) s.down(t,more)
    assert.ok(s.patrols.cleared.has('held'))
  }
})
test('those who stand in the way stand on open ground', () => {
  for (const b of two.beats) if (b.bar) { const [x,z,y] = b.bar.at; look(x,z); assert.ok(ground.open(Math.floor(x),Math.floor(z)),b.bar.name); assert.ok(Math.abs(ground.height(x,z)-y) < .3) }
  look(GATE[0],GATE[1]); assert.ok(ground.open(Math.floor(GATE[0]),Math.floor(GATE[1])))
})
