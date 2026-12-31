import test from 'node:test'
import assert from 'node:assert/strict'
import {HALF,IDLE,PATIENCE,createDirector,forceFor,reckon,unwiped,verdict} from '../src/soldier/story/director.js'
import {RIDDLES} from '../src/soldier/riddle/index.js'
import {one} from '../src/soldier/story/one.js'
import {chapters,chapterOf} from '../src/soldier/story/chapters.js'
import {SITES,out,stations} from '../src/soldier/posts.js'
import {CAMP as BASE,WORKS as YARDS,HILLS as LAWN,STANDS,TOWER as FOOT} from '../src/soldier/story/eiffel.js'
import {createBoss,wear,PARTS,ROUND,BLAST,STILL} from '../src/soldier/story/boss.js'
import {eiffel,TOWER} from '../src/island/sights/eiffel.js'
import {createSpots} from '../src/soldier/story/spots.js'
import {WORKS,HILLS} from '../src/soldier/story/venice.js'
import {createGround} from '../src/soldier/ground.js'
import {solids} from '../src/soldier/posts.js'
import * as town3 from '../src/soldier/story/kyoto.js'
import {createStealth,heard,notice} from '../src/soldier/story/stealth.js'
import {kyoto as gardens} from '../src/island/sights/kyoto.js'
import {createMarch} from '../src/soldier/march.js'
import {newArms} from '../src/soldier/rifle.js'
import {venice,shores} from '../src/island/sights/venice.js'
import {swiss} from '../src/island/sights/swiss.js'
import {LAGOON,LAKE,ROCK,brim} from '../src/island/sights/zones.js'
import {WORKS as KEEP,HILLS as ALPS,WALLS,BALCONY,castle} from '../src/soldier/story/castle.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {Vector3,Object3D,Skeleton} from 'three'

// A squad that goes where it is sent, in a city that gives way.
function stage(chapter = one, random = undefined) {
  const log = [], squad = [{x:0,z:0,down:false}], state = {fighting:false,lasts:3,n:0,waves:0,beaten:0,played:[]}
  const director = createDirector(chapter,{
    pick:() => ({x:50*++state.n,y:-19.2,z:0}),
    fight(f,post,done = 0) { log.push(f); Object.assign(state,{fighting:true,waves:f.waves,beaten:done,clock:0}) }, progress:() => ({beaten:state.beaten,share:state.beaten/state.waves}),won:() => !state.fighting,ease() { state.fighting = false },quarry:() => ({share:Math.min(1,director.now.clock/2),caught:director.now.clock > 2,lost:false}),held:() => director.now.clock > 3,cleared:() => director.now.clock > 2,
    spot:() => ({position:[squad[0].x,0,0],yaw:0})},random)
  const run = (until, most = 60*600) => {
    while (!until() && most-- > 0) {
      const at = director.place, door = unwiped(director.beat,director.now)[0]
      if (at) squad[0].x = at.x
      squad[0].z = 0
      if (door) [squad[0].x,squad[0].z] = door.on
      if (state.fighting && (state.clock += 1/60) > state.lasts) { state.clock = 0; if (++state.beaten >= state.waves) state.fighting = false }
      if (director.beat?.kind === 'choose') director.vote(0,director.beat.options.find(o => [state.wish].flat().includes(o.id))?.id ?? director.beat.options[0].id)
      if (director.beat?.kind === 'break' && director.now.clock > 2) for (const id of [director.beat.what].flat()) director.now.broken[id] = 1
      // Each beat as it comes up, for what is to be counted.
      const move = !state.dull && director.hint(0)
      if (move) director.act(0,move)
      if (director.beat && state.played.at(-1) !== director.beat) state.played.push(director.beat)
      director.step(1/60,squad)
    }
    assert.ok(most > 0,'the chapter came to a stop at beat '+director.now.at)
  }
  return {director,log,squad,state,run}
}

test('he trusts her only after he has seen the meter himself: until then she has no name, and he knows her voice', () => {
  const meter = one.beats.findIndex(b => b.kind === 'use' && b.place === 'meter'), said = one.beats.slice(0,meter+2).flatMap(b => b.lines ?? [])
  const name = said.findIndex(([who,text]) => who === 'Vy' && /tên Vy/.test(text))
  assert.ok(name > 0 && said.slice(0,name).every(([who]) => who !== 'Vy'))
  assert.ok(one.beats.slice(0,meter).every(b => (b.lines ?? []).every(([,text]) => !/là Cắt|tên Vy/.test(text))))
  const task = one.beats.findIndex(b => b.goal), opening = one.beats.slice(0,task).flatMap(b => b.lines)
  assert.ok(one.beats[meter+1].kind === 'talk' && task === 2)
  assert.match(opening.at(-1)[1],/đừng tin tôi.*tự đến/)
  assert.ok(opening.some(([who,text]) => who === 'Cắt' && /đọc tin khí độc/.test(text)))
})
// Not those said only when several play.
const alone = l => !l[2]?.many
test('the chapter can be played from its first line to its end', () => {
  const {director,log,state,run} = stage()
  // Long enough for all that is said in it.
  state.lasts = 25
  run(() => director.now.done)
  assert.equal(log.length,state.played.filter(b => b.force).length)
  assert.equal(director.now.said,state.played.reduce((n,b) => n+(b.lines ?? []).filter(alone).length+(b.at ?? []).filter(a => alone(a[1])).length,0))
})

// A place to be held, whatever the chapters have.
const HELD = {beats:[{kind:'talk',lines:[['Cắt','Đi.']]},{kind:'hold',save:true,place:'radio',within:17,force:{waves:3,size:5,shields:1,shooters:3,skill:1},at:[[.4,['Vy','Một.']],[.8,['Vy','Hai.']]]},{kind:'talk',lines:[['Cắt','Xong.']]}]}
test('the fallen come back to the last beat kept, its places and waves as they were', () => {
  const {director,log,state,run} = stage(HELD)
  run(() => director.beat?.kind === 'hold' && director.now.share >= .5)
  const places = structuredClone(director.now.places), called = log.length, {told} = director.now
  assert.equal(director.now.beaten,2)
  director.back()
  assert.equal(director.beat.kind,'hold')
  assert.equal(state.beaten,2)
  assert.equal(director.now.told,told)
  assert.equal(director.now.falls,1)
  assert.deepEqual(director.now.places,places)
  assert.equal(log.length,called+1)
  run(() => director.now.done)
})

test('another machine takes up the story from what it is sent', () => {
  const a = stage(), b = stage()
  a.run(() => a.director.beat?.place === 'case')
  b.director.follow(JSON.parse(JSON.stringify(a.director.snapshot())))
  assert.deepEqual(b.director.now,a.director.now)
  assert.equal(b.director.beat,a.director.beat)
  b.squad[0].x = 0
  b.run(() => b.director.now.done)
})

test('whatever the dice give and whatever is chosen, the first chapters come to their end, and some of it is always new', () => {
  for (const c of chapters.slice(0,5)) {
    const ways = new Set(), choices = c.beats.filter(b => b.kind === 'choose')
    for (let n = 0; n < 24; n++) {
      const throws = [n%2/2+.1,Math.floor(n/2)%3/3+.1,n%5/5]
      let dice = n
      const {director,state,run} = stage(c,() => throws[dice = (dice+1)%3])
      state.wish = choices[0]?.options[n%2].id
      state.dull = n%4 === 3
      run(() => director.now.done)
      assert.ok(!director.now.late)
      ways.add(state.played.map(b => c.beats.indexOf(b)).join())
      // At most one riddle and two decisions in any one play.
      assert.ok(state.played.filter(b => b.kind === 'solve').length <= 1 && state.played.filter(b => b.kind === 'choose').length <= 2)
      assert.ok(state.played.some(b => b.limit),'something to be done in time')
    }
    assert.ok(ways.size >= 4,c.title+' '+ways.size)
  }
})

test('a place is held once the last wave is down and one of the squad is there', () => {
  const {director,state,run} = stage(HELD)
  run(() => director.beat?.kind === 'hold' && director.place)
  const {x,z} = director.place, away = {x:x+99,z,down:false}
  Object.assign(state,{fighting:false,beaten:state.waves})
  for (let k = 0; k < 60*40; k++) director.step(1/60,[away,{x,z,down:true}])
  assert.equal(director.beat.kind,'hold')
  director.step(1/60,[away,{x,z,down:false}])
  assert.notEqual(director.beat.kind,'hold')
})

test('more come at a time for a squad, within what the city holds', () => {
  const base = {waves:3,shooters:2,skill:1}
  assert.deepEqual(forceFor(base,1),{...base,shooters:3,team:4})
  assert.equal(forceFor(base,2).team,8)
  for (let n = 2; n <= 4; n++) {
    const f = forceFor(base,n), g = forceFor(base,n-1)
    assert.ok(f.waves === 3 && f.team >= g.team && f.team <= 8 && f.shooters <= f.team)
  }
})

test('a place is on open pavement, a way off, and can be walked to', () => {
  let routed = 0
  const ground = {ready:true,paved:(i,j) => j >= 0,open:(i,j) => j >= 0,route() { routed++; return [0,0] }}
  const spots = createSpots(ground)
  let at = null
  for (let k = 0; k < 600 && !at; k++) at = spots.pick('a',[48,72],{x:0,z:5})
  assert.ok(at && routed === 1)
  assert.ok(at.z > 0 && Math.hypot(at.x,at.z-5) > 46 && Math.hypot(at.x,at.z-5) < 74)
})

test('every chapter can be played through, and is written as it should be', () => {
  for (const [n,c] of chapters.entries()) {
    const {director,log,state,run} = stage(c)
    run(() => director.now.done)
    assert.equal(log.length,state.played.filter(b => b.force && !b.force.after).length,c.title)
    assert.ok(c.number > (chapters[n-1]?.number ?? 0))
    // What it says comes next does.
    if (chapters[n+1]?.number === c.number+1) assert.equal(c.next,'Chương '+chapters[n+1].number+': '+chapters[n+1].title)
    const gifts = c.beats.filter(b => b.gift).map(b => b.gift.id)
    if (n) assert.equal(new Set(gifts).size,gifts.length)
    for (const b of c.beats) {
      if (b.force) { assert.ok(b.force.waves >= 1 && b.force.waves <= {1:1,2:2,3:2,4:3,5:3,6:3,7:3,8:3,9:2,10:4}[c.number] && b.force.shooters <= 3); assert.notEqual(b.kind,'post') }
      if (b.kind === 'hold') assert.ok([c.friend,...c.friends ?? []].some(f => f?.place === b.place) || c.beats.some(o => o.prop && o.place === b.place))
      // Before the courtyard of chapter 6 Khôi is a name out of the past: the dead
      // teacher, by one who knew him. He says nothing, and nobody has heard of him.
      const known = c.number > 6 || c.number === 6 && c.beats.indexOf(b) >= c.beats.findIndex(b => b.scene === 'khoi')
      for (const [who,line] of [...b.lines ?? [],...(b.at ?? []).map(a => a[1])]) assert.ok((known || !/Khôi/.test(who) && (!/Khôi/.test(line) || c.number < 7 && ['Cắt','Bác ghi sổ'].includes(who) && !/Khôi/.test(line.replace(/[Tt]hầy Khôi/g,'')))) && line.length < 110,line)
      for (const [,line] of [...b.lines ?? [],...(b.at ?? []).map(a => a[1])]) assert.ok(line.length < 110,line)
    }
    // Each has a post of its own; what stands there is taken once at most, and
    // by the first six not at all. (Chapter 5 has none, `held`.)
    if (!c.held) assert.equal(c.post,(c.base ?? SITES[{1:0,2:1,4:2,6:3,8:4}[c.number]]).id)
    assert.ok(c.beats.filter(b => b.kind === 'post' && [b.post].flat().includes(c.post)).length <= (c.number < 7 ? 0 : 1))
  }
  assert.equal(chapterOf('3').number,3)
  assert.equal(chapterOf('10').number,10)
  assert.equal(chapterOf('5').number,5)
  assert.equal(chapterOf('x'),one)
  // Marksmen from the third post on.
  assert.deepEqual(SITES.map(s => stations(s).filter(p => p[2] > 0).length),[0,0,0,2,2])
})

const CAMP = [...YARDS,BASE]
test('chapter 2 can be walked through Venice, over its bridges and past the works there', () => {
  const inside = (r,x,z) => { let k = false; for (let i = 0, j = r.length-2; i < r.length; j = i, i += 2) if ((r[i+1] > z) !== (r[j+1] > z) && x < (r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) k = !k; return k }
  // The city's own coast is a little rougher than the quays.
  const land = shores(), water = (x,z) => inside(LAGOON,x,z) && ![[2,0],[-2,0],[0,2],[0,-2]].every(([a,b]) => land.some(r => inside(r,x+a,z+b)))
  const town = venice({plain:true}).solids, works = solids(WORKS), walls = geometry({shapes:town},new Vector3())
  for (const s of works) assert.equal(walls.query(s.x-.3,s.z-.3,s.x+.3,s.z+.3,[],-19,-17).length,0)
  const geo = geometry({shapes:[...town,...works]},new Vector3()), feet = body(geo,water), ground = createGround(geo,feet,HILLS)
  for (const s of works) assert.ok(feet.street(s.x,s.z) > -Infinity)
  // From one place of the story to the next, by way of a street corner where
  // they are too far apart for one look.
  const [X,Z] = LAGOON, places = Object.fromEntries(chapterOf(2).beats.filter(b => b.on).map(b => [b.place,b.on]))
  const way = [places.gate,places.well,[X+292,Z+159],[X+360.5,Z+232],[X+367,Z+340],places.mark]
  let high = -Infinity
  for (let k = 1; k < way.length; k++) {
    const [x0,z0] = way[k-1], [x1,z1] = way[k], at = new Vector3((x0+x1)/2,0,(z0+z1)/2)
    ground.reset()
    for (let n = 0; n < 400; n++) ground.step(at)
    assert.ok(ground.open(Math.floor(x1),Math.floor(z1)),'shut: '+k)
    const route = ground.route(x0,z0,x1,z1,16000)
    assert.ok(route,'no way: '+k)
    for (let n = 0; n < route.length; n += 2) high = Math.max(high,ground.height(route[n],route[n+1]))
  }
  assert.ok(high > -11,'over the great bridge')
  // Where a place says it is, there is the ground.
  for (const [x,z,y] of Object.values(places)) { ground.reset(); for (let n = 0; n < 60; n++) ground.step(new Vector3(x,0,z)); if (x < X+440) assert.ok(Math.abs(ground.height(x,z)-y) < .1) }
})

test('chapter 4 can be walked through Kyoto, to each place the ledger may be in, and out by both ways', () => {
  const pond = brim(1), water = (x,z) => { let k = false; for (let i = 0, j = pond.length-2; i < pond.length; j = i, i += 2) if ((pond[i+1] > z) !== (pond[j+1] > z) && x < (pond[j]-pond[i])*(z-pond[i+1])/(pond[j+1]-pond[i+1])+pond[i]) k = !k; return k }
  const town = gardens({plain:true}).solids, works = solids(town3.WORKS), walls = geometry({shapes:town},new Vector3())
  for (const s of works) assert.equal(walls.query(s.x-.3,s.z-.3,s.x+.3,s.z+.3,[],Math.max(-19,s.y-s.h/2+.3),s.y-s.h/2+2.2).length,0,'in a wall: '+(s.x+815)+' '+(s.z+1034))
  const shapes = [...town,...works,...town3.STEPS], geo = geometry({shapes},new Vector3()), feet = body(geo,water), ground = createGround(geo,feet,town3.HILLS)
  const know = (x,z) => { ground.reset(); for (let n = 0; n < 420; n++) ground.step(new Vector3(x,0,z)) }
  const open = (x,z) => ground.open(Math.floor(x),Math.floor(z)), {kyoto} = town3
  const {SETS,HIDES,WAYS} = town3, gate = kyoto(226,239)
  const walk = way => { for (let k = 1; k < way.length; k++) {
    const [x0,z0] = way[k-1], [x1,z1] = way[k], name = (x0+815)+' '+(z0+1034)+' to '+(x1+815)+' '+(z1+1034)
    know((x0+x1)/2,(z0+z1)/2)
    assert.ok(open(x1,z1),'shut: '+name)
    assert.ok(ground.route(x0,z0,x1,z1,16000),'no way: '+name)
  } }
  for (const s of SETS) walk([gate,s.lane,[s.lane[0],-884],[s.lane[0],-921],s.on,s.sheet])
  const [gold,hall,dance] = HIDES.map(h => h.ledger), [stair,north] = WAYS
  walk([SETS[0].on,kyoto(180,45),kyoto(112,40),gold,kyoto(112,40),kyoto(165,100),kyoto(180,170),kyoto(212,204),stair.foot,kyoto(330,214),kyoto(402,205),kyoto(402,184)])
  walk([SETS[0].on,kyoto(180,130),kyoto(134,160),hall,kyoto(180,170),kyoto(212,204)])
  walk([SETS[1].on,kyoto(268,120),kyoto(300,130),dance,kyoto(290,190),stair.foot])
  walk([kyoto(180,170),kyoto(200,110),kyoto(226,60),north.foot,kyoto(278,60),north.bar])
  walk([dance,kyoto(300,130),north.foot])
  const beats4 = chapterOf(4).beats.filter(b => b.on && b.place !== 'kerb' && b.place !== 'summit')
  for (const {place,on:[x,z,y]} of beats4) { know(x,z); assert.ok(open(x,z),place+' '+x+' '+z); assert.ok(Math.abs(ground.height(x,z)-y) < .25,place+' '+ground.height(x,z)+' '+y) }
  for (const s of SETS) { know(s.sheet[0],s.sheet[1]); assert.ok(open(...s.sheet)) }
  // Every guard's beat, and the way of the one who lets him go.
  const beats = [...town3.WATCH.flatMap(t => t.men.map(m => m.beat)),...HIDES.map(({brother:b}) => [b.from,...b.by,b.stand.slice(0,2),...b.away])]
  for (const beat of beats) for (let k = 0; k < beat.length; k++) {
    const [x,z] = beat[k], [u,v] = beat[Math.max(0,k-1)]
    know(x,z)
    assert.ok(open(x,z) && ground.straight(u,v,x,z),'beat: '+(x+815)+' '+(z+1034))
  }
  // The hill is climbed as the player climbs it.
  const march = createMarch({shapes,crossing:true,edges:[],waterAt:water},newArms())
  march.reset([kyoto(402,186)[0],-19.1,kyoto(402,186)[1]],0)
  const [tx,tz,ty] = stair.end
  let t = 0
  // Past what stands on it now, by the way the enemy knows there.
  know(...kyoto(402,110))
  const past = ground.route(kyoto(402,170)[0],kyoto(402,170)[1],tx,tz,16000)
  assert.ok(past,'no way up the hill')
  for (const [x,z] of [...Array.from({length:past.length/2},(_,k) => past.slice(2*k,2*k+2)),[tx,tz]]) for (let n = 0; n < 60*25 && Math.hypot(march.position.x-x,march.position.z-z) > 1; n++)
    march.step(t += 1/60,1/60,{y:1},Math.atan2(-(x-march.position.x),-(z-march.position.z)))
  assert.ok(Math.hypot(march.position.x-tx,march.position.z-tz) < 1.1 && Math.abs(march.position.y-ty) < .3,'on the hill: '+march.position.toArray())
})

test('a guard sees what is before him, hears who runs, and is sure sooner the nearer', () => {
  const g = {x:0,z:0,yaw:0}, at = (x,z,speed = 1.8) => ({x,z,speed})
  assert.ok(notice(g,at(0,-10),true) > notice(g,at(0,-25),true) && notice(g,at(0,-25),true) > 0)
  assert.equal(notice(g,at(0,-10),false),0)
  assert.equal(notice(g,at(0,5),true),0)
  assert.ok(notice(g,at(0,5,9),false) > 0)
  assert.equal(notice(g,at(0,-60),true),0)
  assert.ok(heard(1.8) === 0 && heard(9) > heard(5.2))
  // A car, even at a crawl and behind him.
  assert.ok(notice(g,{x:0,z:25,speed:1,car:true},false) > 0)
})

test('guards are roused a team at a time, never more than three, and those down stay down', () => {
  const men = [], motor = {position:new Vector3(0,0,30),velocity:new Vector3()}, arms = {shots:0}, battle = {heard() {}}
  const foes = {men,hunters:0,enlist({x,z},skill,{home}) { const m = {on:true,home,calm:true,yaw:0,wait:0,march:{position:new Vector3(x,0,z)}}; men.push(m); return m },dismiss(m) { m.on = false }}
  const teams = [[0,5],[10,15],[20,25]].map(l => ({men:l.map(x => ({beat:[[x,0]],yaw:0}))}))
  const s = createStealth({motor,arms,player:{down:false},foes,battle,say() {}},{teams,spares:null})
  const now = {at:4,said:0,queue:[]}, story = {beat:{watch:true}}, run = n => { while (n--) { for (const m of men) m.away = 30; s.step(1/60,now,story) } }
  run(5)
  assert.equal(men.length,6)
  assert.ok(men.every(m => m.calm))
  arms.shots++
  run(1)
  assert.equal(men.filter(m => !m.calm).length,2)
  const first = s.list.filter(g => s.awake.has(g.team))
  for (const g of first) { g.man.dead = true; g.home.quiet(g.man) }
  s.reset(now)
  assert.equal(s.list.filter(g => g.down).length,2)
  s.reset({at:-1})
  assert.equal(s.list.filter(g => g.down).length,0)
})

test('a blast is heard as a shot is', () => {
  const motor = {position:new Vector3(0,-19.2,30),velocity:new Vector3()}, wrecks = {bangs:0}, news = []
  const man = () => ({on:true,dead:false,seen:false,away:30,yaw:0,march:{position:new Vector3(0,-19.2,0)}})
  const foes = {hunters:0,enlist:(at,skill,more) => Object.assign(man(),more),dismiss() {}}
  const s = createStealth({motor,wrecks,arms:{shots:0},player:{down:false},ground:null,foes,battle:{heard() {}},say() {}},{teams:[{men:[{beat:[[0,0]],yaw:0}]}],spares:{from:[0,0],stand:[0,0],away:[[0,0]]}})
  const story = {beat:{watch:true}}, step = () => s.step(.1,{at:1,said:0,queue:[]},story)
  step(); step()
  assert.equal(s.awake.size,0)
  wrecks.bangs++
  step()
  assert.equal(s.awake.size,1)
})

test('chapter 6 can be walked through the village, over the roofed bridge and into both courts', () => {
  const inside = (r,x,z) => { let k = false; for (let i = 0, j = r.length-2; i < r.length; j = i, i += 2) if ((r[i+1] > z) !== (r[j+1] > z) && x < (r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) k = !k; return k }
  const water = (x,z) => inside(LAKE,x,z) && !inside(ROCK,x,z)
  const town = swiss({plain:true}).solids, works = solids(KEEP), walls = geometry({shapes:town},new Vector3())
  for (const s of works) assert.ok(walls.query(s.x-.3,s.z-.3,s.x+.3,s.z+.3,[],-18.4,-17).every(w => !walls.overlap(w,s.x,s.z,.2) || Math.abs(w.slope) > .5),'in a wall: '+s.x+' '+s.z)
  const geo = geometry({shapes:[...town,...works]},new Vector3()), feet = body(geo,water), ground = createGround(geo,feet,ALPS)
  const {beats} = chapterOf(6), places = Object.fromEntries(beats.filter(b => b.on).map(b => [b.place,b.on]))
  const way = [places.village,places.hide,[4109.5,-290],places.square,[4200,-420],places.shore,[4338,-420],[4382,-388],[4420,-352],places.gate,castle(10,-3),places.court,places.lam,castle(10,-3),places.gate]
  for (let k = 1; k < way.length; k++) {
    const [x0,z0] = way[k-1], [x1,z1] = way[k], at = new Vector3((x0+x1)/2,0,(z0+z1)/2)
    ground.reset()
    for (let n = 0; n < 400; n++) ground.step(at)
    assert.ok(ground.open(Math.floor(x1),Math.floor(z1)),'shut: '+k)
    assert.ok(ground.route(x0,z0,x1,z1,16000),'no way: '+k)
  }
  for (const [x,z,y] of Object.values(places)) { ground.reset(); for (let n = 0; n < 60; n++) ground.step(new Vector3(x,0,z)); assert.ok(Math.abs(ground.height(x+.01,z+.01)-y) < .2,x+' '+z) }
  // The marksmen stand on the walls, and Khôi on his balcony.
  for (const w of [...WALLS.north,...WALLS.south]) assert.ok(Math.abs(feet.below(w.x,-19.1+w.high+.3,w.z,2).y-(-19.2+w.high)) < .2,w.hint)
  assert.ok(Math.abs(feet.below(BALCONY.x,BALCONY.y+.3,BALCONY.z,1).y-BALCONY.y) < .02)
})

test('the squad votes: most win, and level it goes to who revived most', () => {
  assert.equal(verdict({}),null)
  assert.equal(verdict({a:'x',b:'y',c:'y'}),'y')
  assert.equal(verdict({a:'x',b:'y'},{a:1,b:3}),'y')
  assert.equal(verdict({b:'y',a:'x'},{}),'x')
  // How it came about is told too.
  assert.deepEqual(reckon({1:'x',2:'y',3:'y'}),{choice:'y',by:'most',who:'2',counts:[2,1]})
  assert.deepEqual(reckon({1:'x',2:'y'},{2:3}),{choice:'y',by:'revives',who:'2',counts:[1,1]})
  assert.deepEqual(reckon({1:'x',2:'y'}),{choice:'x',by:'order',who:'1',counts:[1,1]})
  // He who has revived most does not outvote the others.
  assert.equal(verdict({a:'x',b:'y',c:'y'},{a:9}),'y')
  // All must have voted, or the wait be over; a stray vote is no vote.
  const chapter = {beats:[{kind:'choose',options:[{id:'x'},{id:'y'}]},{kind:'talk',if:'x',lines:[['A','x']]},{kind:'talk',if:'y',lines:[['A','y']]}]}
  const make = () => createDirector(chapter,{spot:() => null}), pair = [{id:'p',x:0,z:0,down:false},{id:'q',x:0,z:0,down:true}]
  const d = make()
  d.step(1/60,pair)
  d.vote('p','nonsense'); d.vote('p','y')
  for (let k = 0; k < 600; k++) d.step(1/60,pair)
  assert.equal(d.now.at,0)
  d.vote('q','x')
  // All have: three seconds more, in which one may still change his mind.
  for (let k = 0; k < 120; k++) d.step(1/60,pair)
  assert.equal(d.now.at,0)
  d.vote('q','y')
  for (let k = 0; k < 170; k++) d.step(1/60,pair)
  assert.equal(d.now.at,0)
  for (let k = 0; k < 12; k++) d.step(1/60,pair)
  assert.deepEqual([d.now.choice,d.now.at],['y',2])
  assert.deepEqual([d.now.tally.at,d.now.tally.by,d.now.tally.counts],[0,'most',[2]])
  // Who is alone does not wait, and is told of no count.
  const alone = make()
  alone.step(1/60,[pair[0]]); alone.vote('p','x'); alone.step(1/60,[pair[0]])
  assert.deepEqual([alone.now.choice,alone.now.tally],['x',null])
  const slow = make()
  slow.step(1/60,pair)
  slow.vote('p','x')
  for (let k = 0; k < 60*31; k++) slow.step(1/60,pair)
  assert.equal(slow.now.choice,'x')
})

test('the time for a vote runs from the first vote on, and not before the options are there; one of five settles nothing while the others read', () => {
  const chapter = {beats:[{kind:'choose',lines:[['A','Một câu dài để nghe cho hết đã rồi hãy chọn.']],options:[{id:'x'},{id:'y'}]},{kind:'talk',lines:[['A','z']]}]}
  const start = n => { const d = createDirector(chapter,{spot:() => null}), squad = Array.from({length:n},(_,id) => ({id,x:0,z:0,down:false})); return {d,run(s) { for (let t = 0; t < s; t += 1/60) d.step(1/60,squad) }} }
  // Nobody has voted: nothing, however long. A vote that comes while it is still being said waits for that.
  for (const n of [1,2,5]) { const {d,run} = start(n); run(300); assert.deepEqual([d.now.at,d.now.clock],[0,0],n+'') }
  const {d,run} = start(5)
  run(.1); d.vote(0,'x'); run(1); assert.equal(d.now.clock,0)
  run(10); assert.ok(d.now.clock > 0)
  run(PATIENCE+5); assert.deepEqual([d.now.at,d.now.wait],[0,HALF])
  // Three of the five, and then the last two have had their time.
  d.vote(1,'y'); d.vote(2,'y'); run(.1)
  assert.deepEqual([d.now.at,d.now.choice],[1,'y'])
  // Half of them at once: the usual time for the others.
  const e = start(5); e.run(10); for (const id of [0,1,2]) e.d.vote(id,'x')
  e.run(PATIENCE-1); assert.equal(e.d.now.at,0); e.run(1.2); assert.equal(e.d.now.at,1)
  // Four who never do keep nobody for ever.
  const f = start(5); f.run(10); f.d.vote(3,'y'); f.run(HALF-1); assert.equal(f.d.now.at,0); f.run(1.2); assert.equal(f.d.now.choice,'y')
})

test('the seventy-two hours are over at six in the morning, and every chapter keeps to it', () => {
  const hour = c => (((6-Number(c.left.match(/Còn (\d+) giờ/)[1]))%24)+24)%24, at = Object.fromEntries(chapters.map(c => [c.number,hour(c)]))
  assert.deepEqual([at[1],at[3],at[6],at[7]],[6,6,5,15],'as it is said in them')
  for (const c of chapters) if (c.dark) assert.ok(at[c.number] >= 19 || at[c.number] <= 5,c.number+' is by night: '+at[c.number])
  const left = chapters.map(c => Number(c.left.match(/\d+/)[0]))
  assert.ok(left.every((n,k) => !k || n < left[k-1]))
})

test('every place a task names can be found by the game itself (index.js, pick)', () => {
  for (const c of chapters) {
    const known = new Set(c.beats.filter(b => b.on || b.spot || b.indoors || b.far || b.quarry).map(b => b.place))
    for (const b of c.beats) if (b.place) assert.ok(known.has(b.place),c.number+' '+b.kind+' '+b.place)
  }
})

test('the last chapter asks twice, and both answers are remembered to the end', () => {
  const last = chapterOf(10), asked = last.beats.filter(b => b.kind === 'choose')
  assert.deepEqual(asked.map(b => b.id),['colonel','air'])
  // Arrested he tells of the page himself: that is not asked then.
  for (const wish of [['spare','all'],['spare','hide'],['arrest','all'],['kill','all']]) {
    const {director,state,run} = stage(last)
    state.wish = wish
    run(() => director.now.done)
    assert.deepEqual([director.now.facts.colonel,director.now.facts.air],wish)
    const card = last.ending(director.now.facts)
    assert.ok(card.title && card.text)
    assert.ok(director.now.said > 20)
    director.restart()
    assert.deepEqual([director.now.choice,director.now.votes],[null,{}])
  }
})

// The city he fights in, as far as he knows of it: flat, open and empty.
function duel(facts = {}) {
  const men = Array.from({length:3},(_,name) => ({name,on:false,dead:false,hp:100,flinch:0,seen:true,away:15,way:null,arms:{slow:1},march:{position:new Vector3()},figure:{body:Object.assign(new Object3D(),{material:null,skeleton:new Skeleton([])})}})), log = {blasts:[],dismissed:0,hits:0}
  const motor = {position:new Vector3(-540,-19.2,1290),velocity:new Vector3(),geo:{cast:(p,q) => p.distanceTo(q)},feet:{below:() => ({y:-19.2})}}, player = {down:false}
  const foes = {men,enlist({x,z},skill,{high = 0} = {}) { const m = men.find(m => !m.on); Object.assign(m,{on:true,dead:false,hp:100,skill,high,calm:false}); m.march.position.set(x,-19.2+high,z); return m },
    dismiss(m) { m.on = false; log.dismissed++ },wound({man,damage}) { man.hp -= damage; return man.dead = man.hp <= 0 }}
  const env = {ctx:{u:{night:{value:1},sun:{value:new Vector3(0,1,0)}},scene:{add() {}}},kit:{},motor,player,foes,battle:{hit() { log.hits++ }},far() {},
    ground:{ready:true,settle:(x,z) => [Math.floor(x),Math.floor(z)],route:(a,b,x,z) => [x,z]},blaze:{puff() {}},wrecks:{blast:p => log.blasts.push(p.clone())},
    rifle:{trace:(o,way,most) => way.y < 0 && (o.y+19.2)/-way.y < most ? {d:Math.max(0,(o.y+19.2)/-way.y),n:new Vector3(0,1,0)} : null}}
  const scene = createBoss(env,STANDS), now = {at:0,facts}, story = {now,chapter:{beats:[1,2,3].map(phase => ({kind:'boss',phase}))},beat:{kind:'boss',phase:1}}
  return {scene,now,story,log,motor,player,men,tick(n = 1) { for (let k = 0; k < n; k++) scene.step(1/60,now,story) }}
}
test('Khôi has three parts, no one shot counts for much, and his own body', () => {
  assert.ok(PARTS.length === 3 && wear(5000,9999) === 5000-BLAST && wear(500,118) === 500-ROUND && wear(500,36) === 464 && wear(10,36) === 0)
  const {scene,now,story,log,men,tick} = duel(), {boss,man} = scene
  assert.equal(man,men.at(-1))
  tick()
  // Two men with shields go before him, and till they are down he feels little.
  assert.ok(man.on && boss.on && !man.high)
  const guards = men.filter(m => m !== man && m.on)
  assert.equal(guards.length,2)
  man.hp -= 36; tick()
  const little = boss.share
  for (const m of guards) m.dead = true
  tick(); man.hp -= 36; tick()
  assert.ok(little > 0 && boss.share-little > 3*little)
  for (let k = 0; k < 200 && boss.share < 1; k++) { man.hp -= 36; tick() }
  assert.ok(boss.share === 1 && !man.on && log.hits === 0,'he goes off at the end of the first')
  now.at = 1; story.beat = {kind:'boss',phase:2}
  tick()
  assert.ok(boss.share === 0 && man.high > 4)
  const seen = new Set()
  for (let k = 0; k < 200 && boss.share < 1; k++) { seen.add(man.march.position.x+','+man.march.position.z); man.hp -= 36; tick() }
  assert.ok(seen.size >= 2 && boss.share === 1,'from tower to tower')
  now.at = 2; story.beat = {kind:'boss',phase:3}
  tick()
  for (let k = 0; k < 200 && boss.share < 1; k++) { man.hp -= 36; tick() }
  assert.ok(man.on && !man.dead && man.safe && scene.knelt === 'down' && log.hits === 0,'beaten he goes down on his knees')
  now.at = 3; story.beat = {kind:'choose'}
  tick(60)
  assert.ok(man.on && !man.dead && !boss.on,'and waits for what they decide')
  now.facts.colonel = 'kill'
  tick(5)
  assert.ok(man.dead && man.on && log.hits === 1,'he falls only by that')
})
test('spared he goes; hurt in chapter 6 he has two parts and gives way sooner', () => {
  const free = duel(), lame = duel({khoi:'hurt'})
  const shots = ({scene,now,story,men,tick}, n = 0) => { story.beat = {kind:'boss',phase:3}; now.at = 2; tick(); while (scene.boss.share < 1 && n < 400) { scene.man.hp -= 36; tick(); n++ } return n }
  const whole = shots(free), less = shots(lame)
  assert.ok(less < whole && lame.scene.boss.parts === 2 && free.scene.boss.parts === 3)
  free.now.at = 3; free.story.beat = {kind:'talk'}; free.now.facts.colonel = 'spare'
  free.tick(60)
  free.scene.man.way = null
  free.tick(60*4)
  assert.ok(!free.scene.man.on && !free.scene.man.dead)
})
test('turn 2: he stands open for a moment, once, on his tower or lame', () => {
  for (const [phase,facts] of [[2,{}],[3,{khoi:'hurt'}]]) {
    const {scene,now,story,men,tick} = duel(facts), {man} = scene, idle = () => man.calm && man.halt && !man.aim && man.mark === 0
    now.broken = {}; now.at = phase-1; story.beat = {kind:'boss',phase}
    tick(30)
    man.mark = .8; man.aim = true
    now.broken.missed = 1
    tick(2)
    assert.ok(idle(),'at once')
    tick((STILL-.2)*60)
    assert.ok(idle() && !scene.warned,'and no ring on the ground meanwhile')
    tick(30)
    assert.ok(!man.halt && man.turn === null,'then he goes on')
    // Not again for the same squad, whether it falls or not.
    scene.reset(); tick(5)
    assert.ok(man.on && !man.halt)
    // Another run has it again.
    scene.reset(); now.broken = {}; tick(5)
    now.broken.missed = 1; tick(2)
    assert.ok(idle())
    // A step of him gone ends it.
    if (phase === 2) { for (let k = 0; k < 9; k++) { man.hp -= 60; tick() } assert.ok(!man.halt) }
  }
})
test('his grenades are told of well before they go off, and he begins a part anew once the player falls', () => {
  const {scene,now,story,log,tick} = duel()
  now.at = 2; story.beat = {kind:'boss',phase:3}
  let shown = 0
  for (let k = 0; k < 60*20 && !log.blasts.length; k++) { tick(); if (scene.warned) shown++ }
  assert.equal(log.blasts.length,1)
  assert.ok(shown/60 > 2.4,'shown for '+shown/60)
  scene.man.hp -= 60; tick()
  assert.ok(scene.boss.share > 0)
  scene.reset()
  assert.ok(!scene.man.on && !scene.warned)
  tick()
  assert.ok(scene.boss.on && scene.boss.share === 0 && scene.boss.phase === 3)
})

test('the lawn of chapter 10 and its camp can be walked, to every guard and each thing to be done there', () => {
  assert.deepEqual([FOOT.x,FOOT.z],[TOWER.x,TOWER.z])
  const built = eiffel({plain:true}).solids, works = solids(CAMP).filter(s => s.y < -10)
  const geo = geometry({shapes:[...built,...works]},new Vector3()), ground = createGround(geo,body(geo,null),LAWN)
  const look = (x,z) => { ground.reset(); for (let n = 0; n < 400; n++) ground.step(new Vector3(x,0,z)) }
  const way = [...new Map(chapterOf(10).beats.filter(b => b.on?.[2] < -10).map(b => [b.place,b.on])).values()]
  assert.ok(way.length >= 2)
  let from = [LAWN[0][2]-3,1277]
  // What is worked at in the camp, and every guard who stands on the grass.
  const at = BASE.tasks.flatMap(t => t.at ?? [])
  assert.ok(at.length)
  const about = [...at.map(([x,z]) => [x-Math.sign(x)*1.6,z-Math.sign(z)*1.6]),...stations(BASE).filter(s => !s[2])].map(([x,z]) => { const p = out(BASE,x,z); return [p.x,p.z] })
  // The lawn is longer than one look: some way first.
  for (const [x,z] of [...way.flatMap(([x,z],k) => k ? [[x,z]] : [[-315,1277],[x,z]]),...about]) {
    look((from[0]+x)/2,(from[1]+z)/2)
    assert.ok(ground.open(Math.floor(x),Math.floor(z)),'shut: '+[x,z])
    assert.ok(Math.abs(ground.height(x,z)+19.2) < .1)
    assert.ok(ground.route(...from,x,z,16000),'no way to: '+[x,z])
    from = [x,z]
  }
})

test('what is settled is remembered, and undone with the beat it was settled in', () => {
  const chapter = {beats:[{kind:'choose',id:'way',save:true,options:[{id:'x',facts:{n:'+1'}},{id:'y'}]},{kind:'use',place:'a',time:1},{kind:'talk',when:{way:'x'},lines:[['A','x']]},{kind:'talk',when:{way:['y'],old:null},lines:[['A','y']]}]}
  const world = {spot:() => null,pick:() => ({x:9,y:0,z:0}),saga:() => ({n:2})}, d = createDirector(chapter,world), squad = [{id:0,x:0,z:0,down:false}]
  assert.equal(d.now.facts.n,2)
  d.step(.1,squad); d.vote(0,'x'); d.step(.1,squad)
  assert.deepEqual([d.now.facts.way,d.now.facts.n,d.now.at],['x',3,1])
  d.back(1)
  assert.deepEqual([d.now.facts.way,d.now.facts.n,d.now.at],[undefined,2,0])
  d.step(.1,squad); d.vote(0,'y'); d.step(.1,squad)
  squad[0].x = 9
  for (let k = 0; k < 40 && d.now.at < 3; k++) d.step(.1,squad)
  assert.deepEqual([d.now.facts.way,d.now.facts.n,d.now.at],['y',2,3])
})

test('out of time a mission fails, or where it may the story goes on another way', () => {
  const squad = [{id:0,x:0,z:0,down:false}], make = (b, more = {}) => { const log = [], d = createDirector({beats:[{save:true,...b},{kind:'talk',lines:[['A','x']]}]},{spot:() => null,pick:() => ({x:9,y:0,z:0}),fight() {},won:() => false,progress:() => ({beaten:0}),late:() => log.push('late'),...more}); return {d,log} }
  const hard = make({kind:'go',place:'a',limit:[2,4]})
  for (let k = 0; k < 60; k++) hard.d.step(.1,squad)
  assert.ok(hard.d.now.late && hard.d.now.at === 0 && hard.log.length === 1)
  // As much time at the next try, and no more.
  hard.d.back(1)
  const again = hard.d.now.limit
  hard.d.back(1)
  assert.ok(!hard.d.now.late && again >= 2 && hard.d.now.limit === again)
  // Before any of them is there the clock of a fight stands.
  let about = false
  const fight = make({kind:'fight',force:{waves:1,shooters:1,skill:1},limit:3},{waiting:() => !about})
  for (let k = 0; k < 50; k++) fight.d.step(.1,squad)
  assert.equal(fight.d.now.limit,4)
  // Whoever hides where none of them can come does not hold it up for ever.
  const hidden = make({kind:'fight',force:{waves:1,shooters:1,skill:1},limit:3},{waiting:() => true})
  for (let k = 0; k < 10*(IDLE+8); k++) hidden.d.step(.1,squad)
  assert.ok(hidden.d.now.late)
  // But as long as no place is found for those who are due no time is lost.
  let none = true
  const sealed = make({kind:'fight',force:{waves:1,shooters:1,skill:1},limit:3},{waiting:() => true,stranded:() => none})
  for (let k = 0; k < 10*(IDLE+200); k++) sealed.d.step(.1,squad)
  assert.ok(!sealed.d.now.late && sealed.d.now.limit === 4)
  none = false
  for (let k = 0; k < 60; k++) sealed.d.step(.1,squad)
  assert.ok(sealed.d.now.late)
  about = true
  for (let k = 0; k < 50; k++) fight.d.step(.1,squad)
  assert.ok(fight.d.now.late)
  const soft = make({kind:'solve',riddle:'bomb',place:'a',limit:100,fail:{facts:{boat:'lost'},lines:[['A','bùm']]}}), wrong = {n:-1}
  soft.d.step(.1,squad)
  const {limit} = soft.d.now
  soft.d.now.riddle.misses = 2
  while (soft.d.now.at === 0) { soft.d.now.riddle.misses++; soft.d.step(.1,squad) }
  assert.ok(limit > 100 && !soft.d.now.late && soft.d.now.facts.boat === 'lost' && soft.d.now.at === 1 && !soft.log.length)
})

test('one alone first beats the men, then has the riddle to himself, and more time for it all', () => {
  const chapter = {beats:[{kind:'solve',save:true,riddle:'bomb',place:'a',limit:100,force:{waves:1,shooters:1,skill:1}},{kind:'talk',lines:[['A','x']]}]}
  const make = n => { const state = {won:false}, d = createDirector(chapter,{spot:() => null,pick:() => ({x:0,y:0,z:0}),fight() {},won:() => state.won,progress:() => ({beaten:0})}), squad = Array.from({length:n},(_,id) => ({id,x:0,z:0,down:false})); return {d,state,run:t => { for (let k = 0; k < t*10; k++) d.step(.1,squad) }} }
  const right = d => { const r = d.now.riddle, kind = RIDDLES[r.kind]; while (!r.done && d.act(0,kind.solve(kind.make(r.seed,r.level),r.state))) ; return r.done }
  const solo = make(1), pair = make(2)
  solo.run(5); pair.run(5)
  assert.ok(solo.d.now.limit === 150 && Math.abs(pair.d.now.limit-95) < .2)
  assert.ok(solo.d.now.riddle.wait && !right(solo.d) && !pair.d.now.riddle.wait)
  solo.state.won = true
  solo.run(2)
  assert.ok(solo.d.now.limit < 149 && right(solo.d))
  solo.run(.2)
  assert.equal(solo.d.now.at,1)
})

test('whoever falls has the same task again: the same riddle, time and men, even on a page loaded anew', () => {
  let kept = null, dice = 0
  const calls = [], force = {waves:1,shooters:1,skill:1}, squad = [{id:0,x:0,z:0,down:false}]
  const chapter = {beats:[0,1,2].map(k => ({kind:'solve',save:true,roll:['way',k],riddle:'bomb',place:'a',limit:[50,500],force}))}
  const make = () => createDirector(chapter,{spot:() => null,pick:() => ({x:0,y:0,z:0}),fight:f => calls.push(JSON.stringify(f)),won:() => false,progress:() => ({beaten:0}),run:of => of ? kept = structuredClone(of) : kept},() => (dice += .37)%1)
  const seen = d => { const {at,limit,riddle:{seed}} = d.now; return {at,seed,limit} }
  const d = make()
  d.step(0,squad)
  const first = seen(d)
  // However often he falls, they are as many and as good.
  for (let k = 0; k < 4; k++) { d.back(1); assert.deepEqual(seen(d),first) }
  const anew = make()
  anew.step(0,squad)
  assert.deepEqual(seen(anew),first)
  assert.ok(calls.length === 6 && new Set(calls).size === 1)
  // Once the chapter is over the dice are thrown again.
  kept = null
  anew.restart()
  anew.step(0,squad)
  assert.notEqual(anew.now.riddle.seed,first.seed)
})
