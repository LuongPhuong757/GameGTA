// Chapter 7 (src/soldier/story/seven.js, avenue.js; ../src/soldier/hounds.js,
// breaks.js): that every run of it can be played, whatever was settled before
// and whatever the dice say; the ways past its road-blocks; the room its tank
// has; how the cars that come after one are steered.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {seven} from '../src/soldier/story/seven.js'
import {BREAKS,COURIER,FIRST,LANE,LOWER,PARK,ROUND,SECOND,SOUTH,SQUARE,TANKS,WORKS} from '../src/soldier/story/avenue.js'
import {scene} from '../src/soldier/story/seven-scene.js'
import {SITES,out,solids,stations} from '../src/soldier/posts.js'
import {createDirector,spoken} from '../src/soldier/story/director.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {createBreaks,there} from '../src/soldier/breaks.js'
import {CRUMB,FLIGHT,KEPT,backOf,drop,follow,press,speed,wheel} from '../src/soldier/hounds.js'
import {along,road} from '../src/soldier/quarry.js'
import {HULL} from '../src/soldier/tank.js'
import {gap} from '../src/soldier/slots.js'

// Every run there can be: {facts, run}.
const FACTS = {lam:['alive','dead',null],khoi:['hurt','free',null],brother:['friend','bound','dead',null],arms:['sunk','loose',null],boatmen:['saved','lost',null],family:['saved','lost',null],barge:['saved','lost',null],bus:['stay','on']}
const DICE = {out:2,way:3,cross:2,courier:2,tank:2,away:2}
const every = sets => Object.entries(sets).reduce((all,[k,v]) => all.flatMap(o => v.map(x => ({...o,[k]:x}))),[{}])
const RUNS = every(Object.fromEntries(Object.entries(DICE).map(([k,n]) => [k,Array.from({length:n},(_,i) => i)])))
const beatsOf = now => seven.beats.filter(b => there(b,now))
// The chapter gone through, what it settles itself settled on the way; `won`:
// how the riddle went.
function through({facts:old, run}, won = true) {
  const facts = {...old,folk:null,tape:null}, all = []
  for (const b of seven.beats) if (there(b,{facts,run})) { all.push(b); Object.assign(facts,b.kind === 'solve' && !won ? b.fail.facts : b.facts) }
  return {all,facts}
}

test('whatever was settled and however the dice fall, it is one whole chapter', () => {
  const kinds = {}
  for (const b of seven.beats) if (b.roll) assert.ok(b.roll[1] < DICE[b.roll[0]],b.roll+'')
  let n = 0
  for (const known of every(FACTS)) for (const rolls of [RUNS[0],RUNS.at(-1),RUNS[31],RUNS[52]]) {
    const won = !!(++n%5%2), facts = {...known,safe:['open','shut',null][n%7%3]}, {all,facts:facts7} = through({facts,run:{rolls}},won), of = f => all.filter(f).length, at = place => of(b => b.place === place)
    const say = JSON.stringify({facts,rolls,won})
    assert.ok(all.length >= 12 && all.length <= 25,all.length+' '+say)
    // One of each stage, never none and never two.
    for (const place of ['chan','qua','dailo','phong','bang']) assert.equal(at(place),1,place+say)
    assert.equal(at('qua2')+at('qua2h'),1,say)
    assert.equal(of(b => b.kind === 'break'),1,say)
    assert.equal(of(b => b.kind === 'post' || b.kind === 'chase'),1,say)
    assert.equal(of(b => b.kind === 'choose'),1,say)
    assert.equal(of(b => b.roll?.[0] === 'away' && b.save),1,say)
    assert.equal(all.at(-1).kind,'talk')
    // One riddle, and the choice is kept to: those helped, or the tape; the
    // riddle says whether it was of any use. Nothing else can be lost.
    assert.equal(of(b => b.kind === 'solve'),1,say)
    assert.ok(all.every(b => b.kind === 'solve' ? b.fail && b.stake : !b.fail && !b.stake),say)
    const stay = facts.bus === 'stay'
    assert.deepEqual([facts7.folk,facts7.tape,facts7.proof],[stay && won ? 'saved' : 'lost',!stay && won ? 'kept' : 'lost',!stay && won ? '+1' : undefined],say)
    assert.equal(at('bus'),stay ? 2 : 0); assert.equal(at('nguoi'),stay ? 1 : 0)
    // Nobody speaks who is dead, or not theirs.
    const who = new Set(all.flatMap(b => spoken([...b.lines ?? [],...(b.at ?? []).map(a => a[1])],facts)).map(l => l[0]))
    if (facts.lam !== 'alive') assert.ok(!who.has('Lâm'),say)
    if (facts.brother !== 'friend') assert.ok(!who.has('Em trai Vy'),say)
    assert.ok(!who.has('Vy') && who.has('Khôi'))
    for (const b of all) kinds[b.kind] = 1
  }
  assert.ok(['talk','clear','go','post','chase','choose','use','break','fight'].every(k => kinds[k]))
})

test('the riddle by the bus: lost, it burns and fewer are counted; won, all of them; and no name is given away before', () => {
  const run = {rolls:RUNS[0]}, words = o => o.all.flatMap(b => b.lines ?? []).map(l => l[1]).join('\n')
  const [won,lost] = [true,false].map(w => through({facts:{bus:'stay'},run},w)), solve = won.all.find(b => b.kind === 'solve')
  assert.ok(solve.fail.sets === 'lua' && /sáu, bảy\. Đủ cả rồi/.test(words(won)) && !/Lúc lên xe là bảy/.test(words(won)))
  assert.ok(/Bốn\. Lúc lên xe là bảy/.test(words(lost)) && !/Đủ cả rồi/.test(words(lost)) && !lost.all.some(b => /seven-[km]-/.test(b.gift?.id)))
  // After it there is nothing to do and no one to fight for some while.
  const count = lost.all.find(b => /Lúc lên xe là bảy/.test(b.lines.map(l => l[1]).join())), still = count.lines.filter(l => !l[0]).map(l => l[3].for)
  assert.ok(count.kind === 'talk' && still.at(-1) >= 6 && still.reduce((a,b) => a+b) >= 12)
  // Read from the far side of the lot, by one who then walks back.
  for (const b of seven.beats.filter(b => b.kind === 'solve')) { const d = Math.hypot(b.on[0]-b.panelOn[0],b.on[1]-b.panelOn[1]); assert.ok(d > 9 && d < 26,d+'') }
})

test('killed at the riddle, one is at the same riddle again, with the whole of its time and nothing lost', () => {
  for (const bus of ['stay','on']) {
    const story = createDirector(seven,{pick:b => ({x:b.on[0],y:-19.2,z:b.on[1]}),spot:() => ({position:[0,0,0],yaw:0}),fight() {},won:() => true,cleared:() => true,held:() => true,progress:() => ({beaten:1,share:1}),quarry:() => ({share:1,caught:true}),saga:() => ({})},() => .4)
    const step = n => { for (let k = 0; k < n; k++) { const p = story.place, b = story.beat; if (b?.kind === 'choose') story.vote(0,bus); if (b?.kind === 'break') story.now.broken[b.what] = 1; story.step(.25,[{x:p?.x ?? 0,z:p?.z ?? 0,down:false}]) } }
    for (let k = 0; k < 9000 && story.beat?.kind !== 'solve'; k++) step(1)
    const {at,limit} = story.now
    step(200)
    assert.ok(story.now.limit < limit-30)
    story.back()
    assert.deepEqual([story.now.at,story.now.limit,story.now.riddle.misses,story.now.facts.folk ?? null],[at,limit,0,bus === 'on' ? 'lost' : null])
  }
})

test('what was settled before is felt on the way: the list from the safe, those of the barge', () => {
  const run = {rolls:RUNS[0]}, of = (facts, f) => through({facts:{bus:'stay',...facts},run}).all.filter(f)
  const looking = safe => of({safe},b => b.place === 'tim').length
  assert.deepEqual([null,'open','shut'].map(looking),[0,0,1])
  const boxes = barge => of({barge},b => b.kind === 'talk' && /seven-d/.test(b.gift?.id)).length, men = barge => of({barge},b => b.place === 'phong')[0].size
  assert.deepEqual([null,'saved','lost'].map(b => [boxes(b),men(b)]),[[0,4],[1,4],[0,5]])
  // On the maps while it is still to be done, for him who has the list.
  const bus = BREAKS.find(b => b.kind === 'bus'), s = scene({ctx:{camera:{position:new Vector3(bus.x,0,bus.z)}},blaze:{burn:(at, dt, heat) => heats.push(heat)}},bus), heats = []
  const pin = (facts, broken = {}) => { s.step(.1,{facts,broken}); return s.marks().length }
  assert.deepEqual([pin({safe:'open'}),pin({safe:'open',bus:'stay'}),pin({safe:'open',bus:'on'}),pin({safe:'open',folk:'saved'}),pin({safe:'shut'}),pin({})],[1,1,0,0,0,0])
  assert.equal(heats.length,0)
  pin({},{lua:1})
  assert.ok(heats.length === 2 && heats[0] > .9)
})

test('in every run there is a way round what shuts the street', () => {
  for (const brother of FACTS.brother) for (const khoi of FACTS.khoi) for (const rolls of RUNS) {
    const now = {facts:{brother,khoi},run:{rolls}}, up = BREAKS.filter(b => there(b,now)), at = p => up.filter(b => b.x === p.x && b.z === p.z)
    for (const p of [FIRST,SOUTH,PARK,SECOND,LOWER]) assert.ok(at(p).length <= 1,'two in one gap')
    const first = [FIRST,SOUTH,PARK].map(p => at(p)[0])
    // Just one of the three a car goes through; or the friend's, that is open.
    if (brother === 'friend') assert.equal(first[0],undefined)
    else assert.deepEqual([first.every(Boolean),first.filter(b => b.ram).length],[true,1])
    // TNT for the others, and it is enough for concrete.
    const past = beatsOf({...now,facts:{...now.facts,lam:'dead',barge:'lost'}}).find(b => b.place === 'qua')
    if (brother !== 'friend') assert.equal(past.gift.kind,'tnt')
    // The second time: through the lower street, or TNT for it.
    const again = beatsOf(now).find(b => ['qua2','qua2h'].includes(b.place))
    assert.ok(at(LOWER)[0].ram || again.gift.kind === 'tnt')
    // The tank stands on the avenue, or concrete does.
    assert.equal(!!at(SECOND)[0],!TANKS[0].beats.includes(again.place))
  }
})

test('a road-block shuts its street to a car, and once open lets one through', () => {
  for (const [at,id] of [[FIRST,'chan-1'],[SOUTH,'chan-nam'],[SECOND,'chan-2'],[LOWER,'chan-duoi']]) {
    const block = BREAKS.find(b => b.id === id), walls = solids(WORKS).filter(s => Math.abs(s.x-at.x) < 1 && Math.abs(s.z-at.z) < 20)
    const spans = walls.map(s => [s.z-(s.yaw ? s.w : s.d)/2,s.z+(s.yaw ? s.w : s.d)/2]), [low,high] = [block.z-block.w/2,block.z+block.w/2]
    assert.ok(spans.some(s => Math.abs(s[1]-low) < 1) && spans.some(s => Math.abs(s[0]-high) < 1),id)
    assert.ok(high-low > 4,'wide enough to drive through')
  }
})

test('trestles go down before a fast car, concrete before TNT, and neither is there in another run', () => {
  const ctx = {scene:new Scene(),u:{night:{value:0},sun:{value:new Vector3()}},loose:[]}, fell = []
  const list = [{id:'a',kind:'block',x:0,z:0,w:6,d:1.3,h:1.4,least:.95,shuts:true,roll:['way',0]},{id:'b',kind:'bar',x:50,z:0,w:6,d:.9,h:1.1,least:.7,ram:7,shuts:true,roll:['way',1],when:{brother:['dead',null]}}]
  const b = createBreaks(ctx,list,{slots:{put() {}},on:o => fell.push(o.id)}), now = (way, brother = null) => ({run:{rolls:{way}},facts:{brother}}), up = () => b.all.filter(o => !o.out && !o.gone).map(o => o.id)
  b.restore({},now(0))
  assert.deepEqual(up(),['a'])
  // A car does nothing to concrete, a grenade neither; TNT and rockets do.
  const car = {x:0,z:-2.4,loose:{vx:0,vz:20,y:-19.2,size:[1.9,4.6,1.4]}}
  ctx.loose.push(car)
  b.step(1/60,{},now(0))
  b.blast(new Vector3(0,-19,1.4),.6)
  assert.deepEqual([up(),b.marks({x:0,z:0}).map(m => m.weak)],[['a'],[false]])
  b.blast(new Vector3(0,-19,1.4),1)
  assert.deepEqual([up(),fell,b.marks({x:0,z:0})],[[],['a'],[]])
  // The other run.
  b.restore({},now(1,'friend'))
  assert.deepEqual(up(),[])
  b.restore({},now(1))
  assert.deepEqual([up(),b.marks({x:900,z:0})],[['b'],[]])
  Object.assign(car,{x:50,z:-2.6}); car.loose.vz = 4
  b.step(1/60,{},now(1))
  assert.deepEqual(up(),['b'],'too slow')
  car.loose.vz = 15
  b.step(1/60,{},now(1))
  assert.ok(!up().length && fell.at(-1) === 'b' && car.loose.vz > 9 && car.loose.vz < 15,'and it goes on, slower')
})

test('the tank has its lane and its round to itself, and cover is never far from it', () => {
  const works = solids(WORKS).filter(s => Math.abs(s.x+190) < 170 && s.z < -200)
  for (const s of works) assert.ok(Math.abs(s.z-LANE.z)-s.d/2 > HULL.w/2+.4,`in the lane: ${s.x} ${s.z}`)
  const lane = TANKS.find(t => t.id === 'xe-7'), plaza = TANKS.find(t => t.id === 'xe-b')
  for (const [,z] of lane.path) assert.equal(z,LANE.z)
  // From anywhere in the street to the next thing to get behind. The cars
  // that stand there (x) fill the gaps at the crossings.
  const all = [...works.map(s => s.x),-247,-185,-120]
  for (let x = -320; x < -60; x += 2) assert.ok(all.some(v => Math.abs(v-x) <= 11),`nothing near ${x}`)
  assert.equal(plaza.path,ROUND)
  const stand = solids(WORKS).filter(s => Math.abs(s.x+237) < 60 && Math.abs(s.z+28) < 70)
  assert.ok(stand.length > 12)
  for (let k = 1; k < ROUND.length; k++) for (let t = 0; t <= 1; t += .02) {
    const x = ROUND[k-1][0]+(ROUND[k][0]-ROUND[k-1][0])*t, z = ROUND[k-1][1]+(ROUND[k][1]-ROUND[k-1][1])*t
    for (const s of stand) assert.ok(gap(s,x,z) > HULL.w/2+.4,`on its round: ${s.x} ${s.z}`)
  }
  // Each that is to be destroyed comes with what does it, and not if the one
  // on the avenue has been already: there is one tank.
  for (const t of TANKS.slice(1)) {
    const own = seven.beats.filter(b => b.kind === 'break' && b.what === t.id)
    assert.ok(own.length && own.every(b => ['rocket','tnt'].includes(b.gift.kind) && b.unless === 'xe-a') && t.unless === 'xe-a' && t.beats.includes(t.id))
  }
})

test('the post is a small one, and every guard stands clear of what is there', () => {
  assert.deepEqual(SQUARE.tasks.map(t => t.kind),['radio'])
  const own = solids([SQUARE])
  for (const [x,z] of stations(SQUARE)) { const p = out(SQUARE,x,z); assert.ok(own.every(s => gap(s,p.x,p.z) > .3),`${x} ${z}`) }
  assert.ok(!SITES.some(s => s.id === SQUARE.id))
})

test('every drive is short and timed, something happens on it, and Vy is heard on tape only', () => {
  const drives = seven.beats.filter(b => b.kind === 'go')
  // Each has its own time, or goes on in that of the one before; none is short, and none leaves time to stroll.
  assert.ok(drives.every(b => b.timed ? !b.limit && !b.save : b.limit?.length === 2 && b.limit[0] >= 150 && b.limit[1] <= 230))
  // From car to car: someone comes after them.
  for (const b of drives.filter(b => ['chan','qua','qua2','qua2h','dailo'].includes(b.place))) assert.ok(b.hounds && b.hounds.n <= 2 && b.hounds.men <= 3 && b.hounds.at.length === b.hounds.n)
  // Those of a colonel who is hurt are fewer.
  const men = khoi => drives.filter(b => b.place === 'chan' && [b.when.khoi].flat().includes(khoi)).reduce((n,b) => n+b.hounds.n*b.hounds.men,0)
  assert.ok(men('hurt') < men('free'))
  for (const b of seven.beats) for (const [who] of [...b.lines ?? [],...(b.at ?? []).map(a => a[1])]) assert.notEqual(who,'Vy')
})

test('a hound comes by the very way he has come', () => {
  let trail = {list:[],gone:0}
  // East, then round a corner to the north.
  for (let x = 0; x < 200; x += .5) trail = drop(trail,x,0)
  for (let z = 0; z < 100; z += .5) trail = drop(trail,200,z)
  assert.ok(trail.list.length <= KEPT && trail.list.every((c,k,all) => !k || Math.hypot(c.x-all[k-1].x,c.z-all[k-1].z) >= CRUMB))
  const s = backOf(trail,160)
  assert.ok(s.z === 0 && Math.abs(s.x-140) < 8 && Math.abs(s.yaw-Math.PI/2) < 1e-6)
  assert.equal(backOf(trail,5000),null)
  // Driven along it, it takes the corner and gets there.
  const car = {x:s.x,z:s.z,dx:1,dz:0}
  let n = s.n, f = 15, far = 0
  for (let t = 0; t < 40; t += 1/30) {
    const w = follow(trail,n,car.x,car.z,6+f*.55), ask = wheel(car,f,w.to,24)
    n = w.n
    far = Math.max(far,w.off)
    if (w.end && Math.hypot(w.to.x-car.x,w.to.z-car.z) < 8) break
    const yaw = Math.atan2(car.dx,car.dz)-ask.x*Math.min(f/6,8/Math.max(f,1))/30
    f = Math.max(0,f+(ask.y > 0 ? 6 : ask.y < 0 ? -12 : -1)/30)
    Object.assign(car,{dx:Math.sin(yaw),dz:Math.cos(yaw)})
    car.x += car.dx*f/30; car.z += car.dz*f/30
  }
  assert.ok(car.z > 80 && far < 6,`${car.x} ${car.z} ${far}`)
  // Far from where he left off he begins another.
  assert.equal(drop(trail,400,400).list.length,1)
})

test('the courier can be kept up with, stopped by pressing him, and lost', () => {
  for (const way of COURIER) {
    const r = road(way), run = pace => { const q = {away:0,hold:0,share:0,lost:false,caught:false}; let s = 0, me = -70, t = 0; while (s < r.long-12 && !q.caught && !q.lost) { const d = s-me, v = speed(d,s); s += v/30; me = Math.min(s-4,me+pace/30); t += 1/30; press(q,d,d-4.6,1/30) } return {q,s,t} }
    const good = run(28), slow = run(9)
    assert.ok(good.q.caught && good.t > 5 && good.t < 45,JSON.stringify(good))
    assert.ok(slow.q.lost || slow.s >= r.long-12)
    const a = along(r,0)
    assert.ok(Math.hypot(a.x-2650,a.z-88) < 120,'he starts where they have come to')
  }
  assert.ok(FLIGHT.close > 4)
})

test('those at the kerb are there as he drives up, and go for him at once', () => {
  const men = [], him = {id:0,position:new Vector3(0,-19.2,0),velocity:new Vector3(20,0,0),car:true,shots:0,away:false,down:false}
  const crew = {list:[him],up:() => [him],off:(x,z) => Math.hypot(him.position.x-x,him.position.z-z),nearest:() => him}
  const foes = {men,hunters:0,enlist(p, skill, o) { const m = {...o,on:true,dead:false,wait:0,yaw:0,march:{position:new Vector3(p.x,-19.2,p.z)}}; men.push(m); return m },dismiss(m) { m.on = false },gate:() => null}
  const battle = {state:'calm'}, patrols = createPatrols({foes,ground:{ready:true},motor:{position:him.position},crew,battle,say() {}})
  const beat = {sides:[[140,8],[400,8]],size:5}, now = {at:1}
  const go = x => { him.position.x = x; for (let k = 0; k < 6; k++) patrols.step(1/60,now,beat,null) }
  go(0)
  assert.equal(men.length,0)
  go(60)
  assert.ok(men.length === 5 && men.every(m => m.home === men[0].home) && !patrols.engaged)
  go(90)
  assert.ok(patrols.engaged && men.every(m => !m.calm))
  // Left behind, they are gone, and are not there again.
  go(300)
  assert.ok(men.slice(0,5).every(m => !m.on))
  go(100)
  assert.equal(men.filter(m => m.on).length,0)
})

test('a tank beat waits for the tank, and for the men that came with it', () => {
  let won = false
  const d = createDirector({beats:[{kind:'break',what:'x',force:{waves:1,shooters:1,skill:1}},{kind:'talk',lines:[['a','b']]}]},{fight() {},won:() => won,progress:() => ({beaten:0,share:0}),spot:() => null})
  const run = () => { for (let k = 0; k < 30; k++) d.step(1/60,[{x:0,z:0}]) }
  run()
  d.now.broken.x = 1
  run()
  assert.equal(d.now.at,0)
  won = true
  run()
  assert.equal(d.now.at,1)
})
