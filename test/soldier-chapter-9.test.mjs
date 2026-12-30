import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createDirector,met,spoken,unwiped} from '../src/soldier/story/director.js'
import {chapters,chapterOf} from '../src/soldier/story/chapters.js'
import {BREAKS,CORNER,DRAIN,HORNS,HQ,DESK,KEYS,MEET,MIC,OUTPOSTS,PATROL,WEST,hq} from '../src/soldier/story/headquarters.js'
import {RELIEF,missing} from '../src/soldier/story/nine-scene.js'
import {temper} from '../src/soldier/story/nine.js'
import {AIM,SIDES,between,chance} from '../src/soldier/story/allies.js'
import {SITES,out,solids,stations,within} from '../src/soldier/posts.js'
import {things} from '../src/soldier/tasks.js'
import {createCamps} from '../src/soldier/camps.js'
import {createGround} from '../src/soldier/ground.js'
import {standing,ahead,seek} from '../src/soldier/guide.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {PANEL} from '../src/soldier/riddle/roles.js'

const nine = chapterOf(9), IDS = OUTPOSTS.map(s => s.id), ALL = [HQ,...OUTPOSTS], WINGS = ['fuel','radar','barracks']
const at = is => nine.beats.findIndex(is), POST = at(b => b.kind === 'post'), BOTH = w => at(b => b.open && b.when.wing === w)
const shapes = solids(ALL), geo = geometry({shapes},new Vector3()), feet = body(geo)

// The chapter as the game runs it, without a picture: the posts, what ties
// them together and the story, and a player who can do anything.
function stage({told = null, tanks = {}, facts = {}, rolls = {}} = {}) {
  const men = [], position = new Vector3(-588,-19.18,430), squad = [{x:-588,z:430,down:false}], calls = [], bursts = [], lamps = {}
  const foes = {men,MOST:8,following:false,get hunters() { return men.filter(m => m.on && !m.dead && !m.home).length },
    enlist({x,z},skill,more) { const m = {name:men.length,on:true,dead:false,known:1,place:new Vector3(x,0,z),aware:0,march:{position:new Vector3(x,-19.2,z)},...more}; men.push(m); return m },dismiss(m) { m.on = false }}
  const ctx = {shapes,scene:{add() {}},u:{night:{value:0},sun:{value:new Vector3(0,1,0)}},beacon:{value:{w:1}}}
  const news = [], camps = createCamps(ctx,{motor:{geo,feet,position},foes,ground:{},sites:ALL,about:nine.about,on:(name,c,more) => news.push([name,c.id,more])})
  const {light} = camps
  camps.light = (id, v) => { lamps[id] = v; light(id,v) }
  const battle = {state:'calm',call:(force,from) => { calls.push({...force,from}); battle.state = 'fight' },heard() {},ease() { battle.state = 'calm' }}
  const crew = {list:[{}],up:() => [],off:(x, z) => Math.hypot(position.x-x,position.z-z)}
  const scene = nine.scene({ctx,camps,battle,foes,crew,wrecks:{burst:p => bursts.push(p.clone())},tanks})
  const director = createDirector(nine,{pick:b => b.on ? {x:b.on[0],y:-19.2,z:b.on[1]} : null,fight:battle.call,progress:() => ({beaten:0,share:0}),won:() => battle.state === 'calm',quarry:() => ({share:0,caught:false}),
    held:id => camps.list.find(c => c.id === id).owner === 'mine',taken:id => camps.list.find(c => c.id === id).share,quiet:() => battle.state === 'calm' && !camps.engaged,
    spot:() => ({position:position.toArray(),yaw:0}),saga:() => facts,run:of => of ?? {seed:7,rolls}})
  if (told) director.follow(told)
  const go = (x, z) => { position.set(x,-19.18,z); Object.assign(squad[0],{x,z}) }
  const run = s => { for (let t = 0; t < s; t += .1) { camps.busy = battle.state === 'fight'; camps.step(.1,false); scene.step(.1,director.now,director); director.step(.1,squad) } }
  const camp = id => camps.list.find(c => c.id === id), site = id => ALL.find(s => s.id === id)
  const slay = c => { for (const m of men) if (m.on && !m.dead && m.home === c) { m.dead = true; camps.killed(m) } }
  // Takes a post by its own rules.
  function take(id) {
    const c = camp(id), s = site(id)
    if (id === 'fuel') { const b = BREAKS.find(b => b.id === 'depot'); go(b.x,b.z+6); director.now.broken.depot = 1; return run(3) }
    go(c.x,c.z)
    for (let k = 0; k < 400 && c.owner === 'foe'; k++) {
      const t = s.tasks[c.step], mean = !t || t.kind === 'flag'
      if (id !== 'radar' || k < 1) for (const w of stations(s)) { const p = out(s,w[0],w[1]); go(p.x,p.z); run(.1); slay(c) }
      if (mean) { go(c.x,c.z); run(1); battle.state = 'calm' }
      else if (t.kind === 'card') { if (c.card) go(...c.card); run(.2) }
      else if (t.kind === 'radio') { for (const [x,z] of t.at) { const p = out(s,x,z); camps.blast(new Vector3(p.x,-18.4,p.z),1.7) } run(.2) }
      else for (const [n,[x,z]] of t.at.entries()) if (c.step === s.tasks.indexOf(t) && !(c.work[n] >= 1)) { const p = out(s,x,z); go(p.x,p.z); run(t.time+.2) }
      if (IDS.includes(id) && director.now.broken[id]) break
    }
    assert.ok(id === 'h' ? c.owner === 'mine' : director.now.broken[id] || c.owner === 'mine',id+' could not be taken')
    run(.3)
  }
  // Till the beat after the headquarters, once all is said.
  const onward = () => { for (let k = 0; k < 90 && (director.now.at === POST || !director.beat.goal); k++) run(1) }
  // From a beat on, as if all before it had been.
  function start(k = POST) { director.now.save = {at:k,spot:{position:position.toArray(),yaw:0},facts:{ally:'alone',wing:'fuel',...director.now.facts,...facts}}; director.back(1,false); run(.3); assert.equal(director.now.at,k) }
  return {director,camps,camp,battle,scene,squad,position,men,calls,bursts,lamps,news,go,run,take,slay,start,onward}
}
const linesOf = b => [...b.lines ?? [],...(b.open ?? []).flatMap(o => [...o.lines,...o.after?.[1] ?? []]),...(b.count ?? []).flat(),...b.near?.lines ?? [],...Object.values(b.near?.each ?? {}).flat(2).filter(Boolean),...b.fail?.lines ?? [],...(b.at ?? []).map(a => a[1])]
// The chapter run by a player who does all that is asked, at once: the beats
// he comes by. `pick`: which option each vote gets.
function walk({facts = {}, rolls = {}, pick = {}, dull = false}) {
  const seen = [], where = {x:-588,z:430}, d = createDirector(nine,{pick:b => ({x:b.on[0],y:0,z:b.on[1]}),fight() {},progress:() => ({beaten:9,share:1}),won:() => true,held:() => true,waiting:() => false,quiet:() => true,quarry:() => ({share:1,caught:true}),
    saga:() => facts,run:of => of ?? {seed:5,rolls},spot:() => ({position:[0,0,0],yaw:0})})
  for (let t = 0; t < 4000 && !d.now.done; t += .25) {
    d.step(.25,[where])
    const b = d.beat
    if (!b) break
    if (seen.at(-1) !== b) seen.push(b)
    const next = b.kind === 'wipe' ? unwiped(b,d.now)[0]?.on : b.on
    if (next) Object.assign(where,{x:next[0],z:next[1]})
    if (b.kind === 'choose') d.vote(0,pick[b.id] ?? b.options[0].id)
    if (b.kind === 'solve') { if (dull) d.now.riddle.misses = 9; else d.act(0,d.hint()) }
    if (b.kind === 'break') for (const id of [b.what].flat()) d.now.broken[id] = 1
  }
  assert.ok(d.now.done)
  return {d,seen,goals:seen.filter(b => b.goal)}
}

test('whoever was saved can be asked, and no one else', () => {
  const names = {brother:['friend','bound','dead',null],boatmen:['saved','lost',null],folk:['saved','lost',null]}
  for (const brother of names.brother) for (const boatmen of names.boatmen) for (const folk of names.folk) {
    const all = {brother,boatmen,folk}, facts = Object.fromEntries(Object.entries(all).filter(([,v]) => v))
    const {seen,d} = walk({facts}), votes = seen.filter(b => b.kind === 'choose'), who = votes.find(b => b.id === 'ally')
    const there = [...brother === 'friend' ? ['brother'] : [],...boatmen !== 'lost' ? ['boatmen'] : [],...folk !== 'lost' ? ['folk'] : []]
    assert.deepEqual(who?.options.map(o => o.id) ?? [],there.length ? [...there,'alone'] : [])
    assert.equal(d.now.facts.ally,there[0] ?? 'alone')
    // Besides the one about the microphone, which is there for all.
    assert.deepEqual(votes.map(b => b.id),[...there.length ? ['ally'] : [],'wing','mic'])
  }
})

test('every company and every quarter first makes a chapter of its own, from the first beat to the last', () => {
  const ways = new Set()
  for (const ally of ['brother','boatmen','folk','alone']) for (const wing of WINGS) for (const end of [0,1]) for (const dull of [false,true]) {
    const {d,goals,seen} = walk({facts:{brother:'friend'},rolls:{end},pick:{ally,wing},dull})
    assert.deepEqual([d.now.facts.ally,d.now.facts.wing],[ally,wing])
    assert.ok(goals.length >= 8 && seen.length <= 28,goals.length+' of '+seen.length)
    assert.ok(goals.filter(b => b.limit).length >= 2,'some of it against the clock')
    assert.ok(goals.every(b => b.save || b.timed),'no goal without a start to come back to')
    // The way in is that of who came along.
    const way = goals[goals.findIndex(b => b.kind === 'post')-1]
    assert.equal(way.when.ally,ally)
    // One riddle in every one, and only that may be lost.
    assert.equal(goals.filter(b => b.kind === 'solve').length,1)
    assert.deepEqual([d.now.facts.order,d.now.facts.proof,d.now.log.map(l => l.well)],[dull ? 'lost' : 'got',dull ? undefined : 1,[!dull]])
    ways.add(goals.map(b => nine.beats.indexOf(b)).join())
  }
  assert.equal(ways.size,4*3*2)
})

test('who has no time left does it over, with what has fallen down for good', () => {
  for (const wing of WINGS) {
    const g = stage({facts:{wing}}), k = BOTH(wing), [one,other] = nine.beats[k].what
    g.start(k)
    g.take(one)
    g.battle.state = 'calm'
    g.run(1)
    g.director.now.limit = .1
    g.run(.5)
    assert.deepEqual([g.director.now.late,g.director.now.at],[true,k])
    g.director.back(1,false)
    g.scene.reset(g.director.now)
    g.run(.5)
    assert.deepEqual([g.director.now.late,g.director.now.at,!!g.director.now.broken[one],!!g.director.now.broken[other]],[false,k,true,false])
    assert.ok(g.director.now.limit > 290)
    g.take(other)
    g.battle.state = 'calm'
    g.run(1)
    assert.equal(g.director.now.at > k,true)
  }
})

test('what the riddles before have come to is felt here', () => {
  const said = facts => { const {seen,d} = walk({facts,rolls:{end:0}}); return {seen,all:seen.flatMap(b => [...b.lines ?? [],...b.wake?.lines ?? [],...linesOf(b)]).filter(l => met(l[2],d.now.facts)).map(l => l.join(': ')).join('\n')} }
  // The ledger: he asks once more; or sends a team more.
  assert.ok(/vẫn đổi được cô ấy/.test(said({book:'read'}).all) && said({book:'read'}).seen.some(b => b.gift?.id === 'nine-k'))
  assert.ok(!/vẫn đổi được cô ấy/.test(said({book:'read',deal:'real'}).all) && !/vẫn đổi được cô ấy/.test(said({}).all))
  const {force,...sent} = nine.beats.find(b => b.when?.wing === 'fuel' && b.wake).wake
  assert.deepEqual([{},{book:'read'},{book:'lost'},{book:'lost',engineer:'radio'}].map(facts => temper(force,{broken:{fuel:1},facts},sent).waves),[1,1,2,2])
  assert.ok(/chẳng ai mặc cả/.test(said({book:'lost'}).all) && !/chẳng ai mặc cả/.test(said({}).all))
  // The safe: those who stand guard are on the maps.
  for (const [safe,want] of [['open',true],['shut',false],[undefined,false]]) {
    const g = stage({facts:{safe}})
    g.start()
    g.go(...hq(-20,-122))
    g.run(1)
    for (const m of g.men) { m.known = 0; m.calm = true }
    const marks = g.scene.marks()
    assert.equal(marks.length > 3 && marks.every(m => m.kind === 'foe' && m.alpha < 1),want,safe)
    if (want) { for (const m of g.men) m.known = 1; assert.equal(g.scene.marks().length,0,'never twice') }
  }
  // The city's grid: a lever less, or men who come though no one calls them.
  assert.deepEqual([{grid:'lit'},{grid:'dark'},{},{grid:'lit',engineer:'power'}].map(facts => { const g = stage({facts}); g.start(BOTH('fuel')); return g.camp('power').work.join('') }),['100','000','000','110'])
  for (const [facts,n] of [[{},0],[{grid:'lit'},0],[{grid:'dark'},1]]) {
    const g = stage({facts})
    g.start()
    Object.assign(g.director.now.broken,{radar:1,barracks:1,fuel:1})
    for (const w of stations(HQ).filter(w => w[3] === 0)) { const p = out(HQ,w[0],w[1]); g.go(p.x,p.z); g.run(.1); g.slay(g.camp('h')) }
    g.run(.5)
    assert.equal(g.calls.length,n)
    if (n) assert.deepEqual([g.calls[0].from,g.calls[0].waves,g.calls[0].team],[null,1,5])
  }
})

test('what has been done before thins those who come', () => {
  const force = {waves:2,size:6,shooters:3,skill:1,shields:1,roles:['rush','bomber','medic','captain']}, as = (broken = {}, facts = {}) => temper(force,{broken,facts})
  assert.deepEqual(as(),force)
  assert.deepEqual([as({barracks:1}).size,as({barracks:1}).shields],[5,0])
  assert.equal(as({radar:1}).waves,1)
  assert.equal(as({},{engineer:'radio'}).waves,1)
  assert.ok(!as({fuel:1}).roles.includes('bomber') && !as({},{arms:'sunk'}).roles.includes('bomber'))
  assert.ok(!as({},{khoi:'hurt'}).roles.includes('captain'))
  assert.equal(as({},{deal:'fake'}).shields,2)
  assert.equal(temper({waves:1,size:3},{broken:{barracks:1,radar:1},facts:{}}).size,3)
})

test('which guards are gone, by what has fallen', () => {
  const all = stations(HQ), chief = 16
  assert.deepEqual(missing(all),[])
  assert.ok(missing(all,{marksmen:true}).every(k => all[k][2]) && missing(all,{marksmen:true}).length === 3)
  assert.deepEqual(missing(all,{team:0}),[0,1,2,3,4,5])
  const third = missing(all,{third:true,chief})
  assert.ok(third.length >= 4 && third.every(k => !all[k][2] && k !== chief))
  // Never a whole team of any post, so that each is still to be fought for.
  for (const s of ALL) { const own = stations(s), gone = missing(own,{third:true,marksmen:true}); for (const t of s.teams.keys()) assert.ok(own.some((w,k) => w[3] === t && !gone.includes(k)),s.name) }
})

test('those who go along do little by themselves, and keep out of the line of fire', () => {
  assert.ok(chance(5) < .4 && chance(200) === AIM.least)
  // What two of them do in a minute, at thirty metres, against one man of 520.
  const burst = AIM.rounds*chance(30)*AIM.harm, minute = 60/((AIM.every[0]+AIM.every[1])/2+.4)
  assert.ok(burst*minute*2 < 520,'they would do the squad\'s work: '+burst*minute*2)
  assert.ok(between({x:0,z:0},{x:0,z:20},1,10) && !between({x:0,z:0},{x:0,z:20},4,10) && !between({x:0,z:0},{x:0,z:20},0,-3))
  assert.ok(Object.values(SIDES).every(s => s.n <= 3 && s.names.length === s.n))
})

test('a third of the guards elsewhere are gone with the barracks, and the first team with the horns', () => {
  const g = stage({facts:{ally:'folk',wing:'barracks'}})
  g.start()
  const c = g.camp('h'), n = c.guards
  g.director.now.broken.lure = 1
  g.run(.3)
  assert.equal(c.guards,n-6)
  assert.equal(c.teams,2)
  assert.equal(g.calls.length,0,'no one has been called for that')
  g.director.now.broken.barracks = 1
  g.run(.3)
  assert.equal(c.guards,n-6-missing(stations(HQ),{third:true,chief:16}).filter(k => k > 5).length)
  assert.ok(!c.down.includes(16),'the general is there')
  assert.ok(g.camp('fuel').guards < 8 && g.camp('fuel').teams === 2)
})

test('straight for the headquarters: everything is in the way', () => {
  const g = stage()
  g.start()
  const c = g.camp('h')
  assert.equal(c.step,0)
  // The first team down: those of the barracks come, once.
  const first = stations(HQ).map((w,k) => [w,k]).filter(([w]) => w[3] === 0)
  for (const [w] of first) { const p = out(HQ,w[0],w[1]); g.go(p.x,p.z); g.run(.1) }
  assert.equal(g.calls.length,0)
  for (const m of g.men) if (m.home === c && first.some(([,k]) => k === m.post)) { m.dead = true; g.camps.killed(m) }
  g.run(.3)
  assert.deepEqual(g.calls.map(f => [f.from,f.waves,f.team]),[['barracks',RELIEF.waves,6]])
  g.battle.state = 'calm'
  g.run(1)
  assert.equal(g.calls.length,1)
  assert.equal(g.director.now.broken.relief,1)
  assert.ok(!g.director.now.broken.inner && g.lamps.h === 1)
  g.take('h')
  g.onward()
  assert.equal(g.director.beat.kind,'solve')
})

test('no radio, no one comes; the barracks gone and the radio not, they come from elsewhere', () => {
  for (const [broken,calls] of [[{radar:1},[]],[{barracks:1},[null]]]) {
    const g = stage()
    g.start()
    Object.assign(g.director.now.broken,broken)
    for (const w of stations(HQ).filter(w => w[3] === 0)) { const p = out(HQ,w[0],w[1]); g.go(p.x,p.z); g.run(.1); g.slay(g.camp('h')) }
    g.run(.5)
    assert.deepEqual(g.calls.map(c => c.from),calls)
  }
})

test('all four first: no tank, no marksmen, no help, no lights, and the gates open', () => {
  for (const order of [IDS,IDS.toReversed()]) {
    const g = stage()
    g.start(BOTH('fuel'))
    // The clock is not what is looked at here.
    g.director.now.limit = 9999
    for (const id of order) { g.take(id); g.battle.state = 'calm'; g.run(1) }
    const {broken} = g.director.now, c = g.camp('h')
    assert.ok(IDS.every(id => broken[id]) && broken.side && broken.inner && broken.still)
    assert.equal(g.lamps.h,0)
    assert.equal(c.dark,true)
    g.start()
    assert.equal(c.step,1,'nothing left to open')
    const high = stations(HQ).flatMap(([,,h],k) => h ? [k] : [])
    assert.equal(high.length,3)
    assert.ok(high.every(k => c.down.includes(k)))
    const before = g.calls.length
    g.take('h')
    // The box of his orders comes at once after it, with men of its own.
    assert.ok(g.director.now.at === POST ? g.calls.length === before : g.director.beat.kind === 'solve' && g.calls.length === before+1,'no one is left to come')
    g.onward()
    assert.equal(g.director.beat.kind,'solve')
  }
})

test('two of the levers have been thrown for him who saved the man of the power house', () => {
  const g = stage({facts:{engineer:'power'}})
  g.start(BOTH('fuel'))
  assert.deepEqual(g.camp('power').work,[1,1,0])
  assert.deepEqual(stage().camp('power').work,[0,0,0])
})

test('who comes up by the drain is inside, shut in till the general has fallen', () => {
  const g = stage({facts:{ally:'boatmen'}}), c = g.camp('h')
  g.start()
  g.director.now.broken.drain = 1
  g.run(.3)
  assert.equal(c.step,1)
  assert.ok(!g.director.now.broken.inner)
  g.take('h')
  assert.ok(g.director.now.broken.inner)
})

test('fallen half way, the same is still gone at the headquarters', () => {
  const g = stage({facts:{wing:'fuel'}})
  g.start(BOTH('fuel'))
  g.director.now.limit = 9999
  g.take('radar')
  g.take('power')
  g.start()
  g.go(-706,700)
  g.run(25)
  // As the game does it: the men are gone, the posts are filled again.
  for (const m of g.men) m.on = false
  g.camps.regroup()
  g.director.back(1,true)
  g.scene.reset(g.director.now)
  g.run(1)
  const c = g.camp('h'), high = stations(HQ).flatMap(([,,h],k) => h ? [k] : [])
  assert.ok(high.every(k => c.down.includes(k)),'no marksman gets up again')
  assert.equal(c.guards,stations(HQ).length-3)
  assert.equal(c.step,1)
  assert.equal(g.lamps.h,0)
  assert.equal(g.camp('fuel').owner,'foe')
  g.start(BOTH('fuel'))
  assert.deepEqual(standing(g.director,{camps:g.camps}).map(c => c.id),['barracks'])
})

test('the general who falls before his gate is open does not end it', () => {
  const g = stage(), c = g.camp('h')
  g.start()
  for (const w of stations(HQ)) { const p = out(HQ,w[0],w[1]); g.go(p.x,p.z); g.run(.1); g.slay(c) }
  assert.ok(c.card)
  g.battle.state = 'calm'
  g.take('h')
  assert.equal(c.owner,'mine')
})

test('those from the barracks come once, whoever runs it, and anew after a fall', () => {
  const g = stage(), front = () => { for (const w of stations(HQ).filter(w => w[3] === 0)) { const p = out(HQ,w[0],w[1]); g.go(p.x,p.z); g.run(.1); g.slay(g.camp('h')) } }
  g.start()
  front()
  g.run(.3)
  assert.equal(g.calls.length,1)
  // Another takes over while they are about.
  const next = stage({told:JSON.parse(JSON.stringify(g.director.snapshot()))})
  next.battle.state = 'fight'
  next.go(...hq(0,-110))
  next.run(1)
  next.battle.state = 'calm'
  next.run(1)
  assert.deepEqual([next.calls.length,next.director.now.broken.relief],[0,1])
  // The squad falls to them.
  g.battle.state = 'calm'
  g.scene.reset(g.director.now)
  g.run(1)
  assert.equal(g.calls.length,2)
})

test('without a tank in the game none is waited for', () => {
  const g = stage({tanks:null})
  g.start()
  assert.equal(g.director.now.broken.still,1)
  g.take('h')
  g.onward()
  assert.equal(g.director.beat.kind,'solve')
})

test('the fuel goes up tank after tank, once, and not again for who comes later', () => {
  const g = stage()
  g.start()
  g.take('fuel')
  g.run(4)
  assert.equal(g.bursts.length,3)
  const late = stage({told:JSON.parse(JSON.stringify(g.director.snapshot()))})
  late.run(4)
  assert.equal(late.bursts.length,0)
  // Nor for one who was told of it as it happened, and runs it from now on.
  const next = stage(), {now} = g.director
  next.scene.watch(.1,null,createDirector(nine,{}).now)
  next.director.follow(g.director.snapshot())
  next.scene.watch(.1,null,now)
  next.run(4)
  assert.equal(next.bursts.length,0)
  assert.equal(late.lamps.h,1)
})

test('he is sent to the nearest that is asked for, and to the power house only by his own will', () => {
  const g = stage(), at = (x, z, last) => ahead(g.director,{camps:g.camps},{x,z},last)?.id
  g.start(BOTH('fuel'))
  assert.equal(at(-600,500),'radar')
  assert.equal(at(-588,760),'barracks')
  assert.equal(at(-900,980),'barracks')
  Object.assign(g.director.now.broken,{radar:1})
  assert.equal(at(-600,500),'barracks')
  g.start()
  assert.equal(at(-600,500),'h')
  assert.equal(seek({story:g.director,battle:{camps:g.camps},p:{x:-600,z:500}}).name,'Chiếm Tổng hành dinh, tìm lệnh có chữ ký Khôi')
})

test('the first quarter falls to what is asked there, not to a count of the dead', () => {
  for (const id of WINGS) {
    const g = stage({facts:{wing:id}})
    g.start(at(b => b.kind === 'break' && b.post === id))
    g.take(id)
    // Those who come to it then are to be put down too.
    assert.ok(g.director.now.woke > 0 && g.calls.at(-1).size !== 0)
    g.battle.state = 'calm'
    g.run(6)
    assert.equal(g.director.now.at,BOTH(id))
    assert.ok(g.director.now.save.at >= g.director.now.at-1)
  }
})

test('the ground: every guard, thing and gate can be walked to from the street', () => {
  const ground = createGround(geo,feet), doors = BREAKS.filter(b => b.kind === 'gate')
  assert.ok(doors.every(b => geo.query(b.x-.4,b.z-.4,b.x+.4,b.z+.4,[],-19.1,-17).length === 0),'nothing stands in a gate')
  for (const s of ALL) {
    const clear = (p, r = .4) => !geo.query(p.x-r,p.z-r,p.x+r,p.z+r,[],-19.1,-17).some(o => geo.overlap(o,p.x,p.z,r))
    const by = things(s).map(o => [[0,1.1],[0,-1.1],[1.5,0],[-1.5,0]].map(([a,b]) => out(s,o.x+a,o.z+b)).find(p => clear(p)))
    assert.ok(by.every(Boolean),s.name+' works')
    const spots = [out(s,4.2,-1.7),out(s,0,1.7),...by,...stations(s).filter(p => !p[2]).map(p => out(s,p[0],p[1]))]
    for (const p of spots) assert.ok(clear(p) && within(s,p.x,p.z,.6),s.name+' '+p.x+' '+p.z)
    for (const [x,z] of stations(s).filter(p => p[2])) assert.ok(s.towers.some(t => t[0] === x && t[1] === z))
    const seen = reach(geo,out(s,...s.gate),{...s,w:s.w+16,d:s.d+16})
    for (const p of spots) assert.ok(seen(p),s.name+' cannot be walked to: '+(p.x-s.x).toFixed(1)+' '+(p.z-s.z).toFixed(1))
  }
  assert.ok(ground)
})
// Which places of a post can be walked to from `from`, by half metres.
function reach(geo, from, s) {
  const seen = new Set(), key = (i, j) => i+','+j, m = out(s,...s.mid), todo = [[Math.round(from.x*2),Math.round(from.z*2)]]
  const open = (i, j) => { const x = i/2, z = j/2; return Math.abs(x-m.x) < s.w/2+3 && Math.abs(z-m.z) < s.d/2+3 && !geo.query(x-.34,z-.34,x+.34,z+.34,[],-19.1,-17).some(o => geo.overlap(o,x,z,.34)) }
  while (todo.length) { const [i,j] = todo.pop(); if (seen.has(key(i,j)) || !open(i,j)) continue; seen.add(key(i,j)); todo.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]) }
  return p => [-1,0,1].some(a => [-1,0,1].some(b => seen.has(key(Math.round(p.x*2)+a,Math.round(p.z*2)+b))))
}

test('with its gates shut the inner yard is shut, and each of the three opens it', () => {
  const gates = BREAKS.filter(b => b.kind === 'gate'), yard = {x:hq(0,-30)[0],z:hq(0,-30)[1]}, street = out(HQ,...HQ.gate)
  const wide = {...HQ,w:HQ.w+24,d:HQ.d+16}
  for (const open of [null,...gates.map(g => g.id)]) {
    const g = geometry({shapes:[...shapes,...gates.filter(b => b.id !== open).map(b => ({...b,y:b.y+b.h/2}))]},new Vector3())
    assert.equal(reach(g,street,wide)(yard),open !== null,open ?? 'shut')
  }
})

test('the bases keep clear of one another, of the other posts and of the tank\'s way', () => {
  for (const a of ALL) for (const b of [...ALL,...SITES,...chapters.filter(c => c !== nine && c.base).map(c => c.base)]) if (a !== b) {
    const p = out(a,...a.mid), q = b.mid ? out(b,...b.mid) : b
    assert.ok(Math.hypot(p.x-q.x,p.z-q.z) > 100,a.name+' and '+b.name)
  }
  // The tank is 3.44 wide.
  const [[x0,z],[x1]] = PATROL
  for (let u = Math.min(x0,x1)-3.5; u <= Math.max(x0,x1)+3.5; u += .5) assert.ok(!geo.query(u-.3,z-2.2,u+.3,z+2.2,[],-19.1,-17).length,'on its way in the street at '+u)
  assert.ok(nine.tanks.every(t => t.unless === 'still' && t.beats.length))
})

test('each base is taken in its own way, and none asks for more men at once than six', () => {
  const ways = OUTPOSTS.map(s => s.tasks[0]?.kind ?? 'blown')
  assert.equal(new Set(ways).size,4)
  assert.ok(!ways.includes('flag'),'no waiting about')
  assert.ok(HQ.teams.every(t => t.length === 6) && OUTPOSTS.every(s => s.teams.every(t => t.length === 4)))
  assert.equal(RELIEF.size,6)
  assert.ok(nine.beats.every(b => !b.force || (b.force.size ?? 4) <= 6))
})

test('all that is asked for lies clear of what is built, and off the guards till they are the task', () => {
  const quiet = [...Object.values(MEET),CORNER,HORNS]
  for (const [x,z] of [...quiet,WEST,DRAIN.hole,DRAIN.out,DESK,KEYS,MIC]) assert.ok(!geo.query(x-.5,z-.5,x+.5,z+.5,[],-19.1,-17).length,x+' '+z)
  for (const [x,z] of quiet) for (const s of ALL) for (const [u,v] of stations(s)) { const p = out(s,u,v); assert.ok(Math.hypot(p.x-x,p.z-z) >= 40,s.name+' and '+x+' '+z+': '+Math.hypot(p.x-x,p.z-z)) }
  assert.ok(within(HQ,...DRAIN.out.slice(0,2),0))
  assert.ok(Math.hypot(DESK[0]-KEYS[0],DESK[1]-KEYS[1]) > PANEL+12,'the key is read by another')
})

test('what is said is short enough to be read, and by those who are there', () => {
  for (const [who,text] of nine.beats.flatMap(linesOf).filter(l => l[0])) {
    assert.ok(text.length < 110,text)
    assert.ok(['Cắt','Khôi','Vy (băng ghi)','Lâm','Kỹ sư điện','Kỹ sư Hà','Hà','Kỹ sư sóng','Em trai Vy','Người lái thuyền','Người trên xe','Lính Khôi','Nhạn','Vy'].includes(who),who)
  }
  // She is not there: it is out of the loudspeaker that he hears her, and she is not drawn.
  for (const b of nine.beats) if (linesOf(b).some(l => l[0] === 'Vy')) assert.equal(b.place,'mic')
  assert.ok(!nine.friend && !nine.friends)
  for (const deal of ['real','fake','refused',null]) assert.ok(nine.beats.slice(0,3).some(b => met(b.when,{deal}) && spoken(b.lines,{deal}).some(l => /Vy ở trên tháp/.test(l[1]))),'he knows from the start where she is, and goes for the orders')
})

test('a way leads from the barracks to the headquarters, once the squad is near', () => {
  const g = stage(), {about} = nine
  assert.ok(Math.hypot(about.x+588,about.z-551) > about.within,'the city is not there yet at the edge')
  assert.equal(g.camps.send(g.camp('barracks'),6,1,110),false)
  g.go(...hq(-20,-122))
  for (let k = 0; k < 900; k++) g.camps.step(.01,false)
  assert.ok(g.camps.send(g.camp('barracks'),6,1,110,1))
  // Never nearer than that when they are first seen, however straight the way.
  const at = g.camps.latest(), [x,z] = hq(-20,-122), far = Math.hypot(at.x-x,at.z-z)
  assert.ok(far > 80 && far < 111,'first seen at '+far)
  assert.ok(at.x > x+60,'from the east')
})
