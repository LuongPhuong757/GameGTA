// The team at the end of the way out of Kyoto, and those left behind him who
// come up at his back (../src/soldier/story/summit.js); and the shot that cuts
// Vy short (stealth.js, deed.js, director.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {kyoto as gardens} from '../src/island/sights/kyoto.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {createGround} from '../src/soldier/ground.js'
import {solids} from '../src/soldier/posts.js'
import {HILLS,STEPS,TOPS,WAYS,WORKS,kyoto} from '../src/soldier/story/kyoto.js'
import {BEHIND,FEWEST,FRONT,REAR,TEAM,createSummit} from '../src/soldier/story/summit.js'
import {lengthOf} from '../src/soldier/speech.js'
import {createDirector} from '../src/soldier/story/director.js'
import {createStealth} from '../src/soldier/story/stealth.js'
import {createDeed} from '../src/soldier/story/deed.js'
import {four} from '../src/soldier/story/four.js'
import {aboutOf} from '../src/soldier/growth.js'

// The ground alone, with men who are where they are put and do nothing.
function field({k = 0, squad = 1, facts = {}, guards = 0} = {}) {
  const top = TOPS[k], men = [], position = new Vector3(top.mouth.x,0,top.mouth.z), heard = [], arms = {shots:0}
  const ground = {ready:true,open:() => true,height:() => 0}
  const list = Array.from({length:squad},(_,id) => ({id,position,velocity:new Vector3(),ground,low:{stance:0},shots:0}))
  const crew = {list,up:() => list,nearest:() => list[0],off:(x,z) => Math.hypot(position.x-x,position.z-z)}
  const foes = {men,fits:() => true,get hunters() { return men.filter(m => m.on && !m.dead && !m.home).length },dismiss(m) { m.on = false },
    enlist({x,z},skill,more) { const m = {name:men.length,gen:1,on:true,dead:false,yaw:0,march:{position:new Vector3(x,0,z)},skill,born:t,calm:!!more?.home,...more,home:more?.home ?? null}; men.push(m); return m }}
  const battle = {state:'calm',signs:[],told:m => heard.push(m.news),prowl:{teams:[],forget() {}}}
  const watch = {list:[],left:guards,engaged:false,step() {},reset() {},down:() => false,pack:() => []}
  let t = 0
  const s = createSummit({ctx:{camera:{}},foes,battle,crew,say() {},wrecks:{bangs:0}},watch,{tops:TOPS})
  const words = {some:['Vy','some'],clean:['Vy','clean'],many:['Vy','many'],none:['Vy','none'],front:['Vy','front']}
  const now = {at:9,clock:0,facts,queue:[],save:{at:9,facts:{...facts}},broken:{}}, story = {beat:{kind:'clear',place:'summit',top:k,words}}
  const run = (secs, each = () => {}) => { for (let n = 0; n < secs*10; n++) { t += .1; now.clock += .1; each(t); s.step(.1,now,story) } }
  const up = f => men.filter(m => m.on && !m.dead && f(m)), kill = list => list.forEach(m => m.dead = true)
  // All about are put down as they come, till it is over: how many of `list`
  // fell, and how many there ever were at a time.
  const clean = (done, secs = 400, every = 1) => { let most = 0; for (let n = 0; n < secs && !done(); n++) { run(every); const on = up(() => true); most = Math.max(most,on.length); kill(on.slice(0,2)) } return most }
  return {s,clean,top,men,battle,now,story,run,up,kill,crew,list,heard,watch,wake:() => { list[0].shots++ },
    holds:() => up(m => m.home?.team),rises:() => up(m => m.trail),low:() => up(m => m.calm && !m.home?.team),said:() => now.queue.map(l => l[1])}
}

test('a team stands there, as many as are to be there at a time: a captain, a shield, one up high and one with grenades; and it does not end but by them', () => {
  for (const k of [0,1]) for (const squad of [1,2,4]) {
    const f = field({k,squad})
    f.run(3)
    const men = f.holds()
    assert.equal(men.length,Math.min(TEAM[squad > 1 ? 1 : 0],aboutOf(squad)))
    assert.deepEqual([men.filter(m => m.role === 'captain').length,men.filter(m => m.role === 'bomber').length,men.filter(m => m.plate).length,men.filter(m => m.high).length],[1,1,1,1])
    assert.ok(men.every(m => m.calm && m.skill >= 1 && m.skill <= 1.05))
    f.run(60)
    assert.ok(!f.s.down('summit') && f.holds().length === men.length,'nobody comes and it is not over')
  }
})

test('no one left below: she says so, no one comes from behind, and the others who come do so from the front', () => {
  const f = field({facts:{below:0}})
  f.run(3)
  assert.deepEqual(f.said(),['clean'])
  assert.match(f.now.note,/Dưới chân đồi đã sạch/)
  f.wake(); f.run(1)
  assert.ok(f.s.engaged && f.now.queue[0][1] === 'none' && f.holds().every(m => !m.calm))
  f.run(40)
  assert.equal(f.men.length,aboutOf(1),'no one more while all of them stand')
  assert.equal(f.battle.raid ?? null,null)
  // One falls: the next is there within a few seconds, from the far side.
  f.kill(f.holds().slice(0,1)); f.run(1.5)
  assert.equal(f.up(() => true).length,aboutOf(1)-1)
  f.run(4)
  assert.equal(f.up(() => true).length,aboutOf(1))
  f.kill(f.up(() => true).slice(0,1)); f.run(5)
  assert.equal(f.men.length,TEAM[0])
  // Four of six down: the others after them, from the temple's side of the court.
  f.kill(f.up(() => true).slice(0,2)); f.run(1)
  assert.ok(f.battle.raid && f.battle.raid.n === FRONT[0].n[0] && f.now.queue[0][1] === 'front')
  assert.ok(f.clean(() => f.s.down('summit'),60,2) <= aboutOf(1))
  assert.ok(f.men.filter(m => !m.home).every(m => !m.trail && f.top.front.some(p => p.x === m.march.position.x && p.z === m.march.position.z)))
  assert.ok(f.s.down('summit') && !f.s.engaged && f.battle.guns === null && !('below' in f.now.facts))
  assert.equal(f.men.length,TEAM[0]+FRONT[0].n[0]+FRONT[1].n[0],'and as many at the last, while it is young')
})

test('the whole team put down without one of them the wiser: the others are told all the same, and it can be won', () => {
  for (const below of [0,4]) {
    const f = field({k:1,facts:{below}})
    f.run(3); f.kill(f.holds()); f.run(1)
    assert.ok(f.s.engaged && f.battle.raid,'they come')
    for (let n = 0; n < 12 && !f.s.down('summit'); n++) { f.run(12); f.kill(f.up(() => true)) }
    f.run(1)
    assert.ok(f.s.down('summit'))
  }
})

test('a place that is shut keeps none of them away: he stands beside it, and all of them are there to be put down', () => {
  const f = field({k:1}), shut = f.top.men[1]
  f.list[0].ground.open = (x,z) => x !== Math.floor(shut.x) || z !== Math.floor(shut.z)
  f.run(3)
  assert.equal(f.holds().length,aboutOf(1))
  assert.ok(f.holds().every(m => f.top.men.some(s => Math.hypot(s.x-m.march.position.x,s.z-m.march.position.z) < 5)))
})

test('who is slow about it gets no more of them at the end', () => {
  const f = field({facts:{below:0}})
  f.run(2); f.wake(); f.run(FRONT[1].before+2)
  f.clean(() => f.s.down('summit'))
  assert.ok(f.s.down('summit'))
  assert.equal(f.men.length,TEAM[0]+FRONT[0].n[0])
})

test('those left below come up behind him, told of beforehand, fifteen to twenty-five seconds after the first shot; three at the least, six or eight at the most', () => {
  for (const [below,squad,come] of [[1,1,FEWEST],[4,1,4],[9,1,REAR[0]],[9,2,REAR[1]]]) for (const k of [0,1]) {
    const f = field({k,squad,facts:{below}})
    f.run(3)
    assert.deepEqual(f.said(),['some'])
    f.wake(); f.run(.2)
    assert.equal(f.now.queue[0][1],'many')
    assert.equal(f.battle.raid.n,come)
    assert.ok(Math.abs(f.battle.raid.left-BEHIND) < .5 && f.battle.raid.x === f.top.mouth.x)
    assert.ok(f.heard.some(n => n.from && n.from.x === f.top.mouth.x))
    // How far each has to go, at the pace they go it.
    const times = [], from = f.s.summit
    f.run(26,() => { for (const m of f.rises()) if (!m.timed) { m.timed = true; let far = 0, p = [m.march.position.x,m.march.position.z]; for (let n = 0; n < m.trail.length; n += 2) { far += Math.hypot(m.trail[n]-p[0],m.trail[n+1]-p[1]); p = [m.trail[n],m.trail[n+1]]; if (p[0] === f.top.mouth.x && p[1] === f.top.mouth.z) break }; times.push(from.since+far/5.2+m.born-f.men[0].born-3) } })
    assert.equal(times.length,Math.min(come,aboutOf(squad)-f.holds().length),'way '+k+', of '+below+': the rest wait till there is room')
    assert.ok(times.length > 0 && times.length < 4)
    assert.ok(times.every(s => s > 13 && s < 27),times.map(Math.round).join())
    const had = f.men.filter(m => m.trail).length
    assert.ok(f.clean(() => f.s.down('summit')) <= aboutOf(squad),'never more at a time')
    assert.ok(f.s.down('summit'))
    assert.ok(f.men.filter(m => m.trail).length === come && had < come+1,'all of them came, and count as well')
  }
})

test('till then they are about at its foot, where he may put them down first', () => {
  const f = field({facts:{below:4}})
  f.run(3)
  assert.ok(f.low().length >= 1 && f.up(() => true).length <= aboutOf(1))
  assert.match(f.now.note,/còn 4 tên/)
  for (let n = 3; n; n--) { f.kill(f.low().slice(0,1)); f.run(2); assert.match(f.now.note,new RegExp('còn '+n+' tên')); assert.ok(f.low().length >= 1,'the next is there') }
  assert.ok(!f.s.summit.roused,'the hill has not heard of it')
  f.kill(f.low()); f.run(1)
  assert.match(f.now.note,/đã sạch/)
  f.wake(); f.run(1)
  assert.equal(f.now.queue[0][1],'none')
})

test('how many there are: guards still up, a patrol he ran past, and not those he put down; a friend calls off most of them', () => {
  for (const [facts,guards,all] of [[{kyoto:'quiet',brother:'bound'},5,4],[{kyoto:'loud',brother:'bound'},1,5],[{kyoto:'loud',brother:'dead'},5,9],[{kyoto:'quiet',brother:'dead'},1,5],[{kyoto:'loud',brother:'friend'},5,7],[{kyoto:'quiet',brother:'friend'},5,4]]) {
    const f = field({facts,guards}), home = {}
    f.battle.prowl.teams.push({home,place:null})
    for (let n = 0; n < 4; n++) f.men.push({name:n,gen:1,on:true,dead:false,home,march:{position:new Vector3(900,0,900)}})
    Object.assign(f.story.beat,{kind:'go',counts:true,top:null,place:'foot'}); f.now.at = 7
    f.run(1)
    assert.equal(f.now.facts.below,Math.min(REAR[0],all),JSON.stringify(facts)+' '+guards)
    f.men[0].dead = true; f.run(1); f.men[0].on = false; f.run(1)
    assert.equal(f.now.facts.below,Math.min(REAR[0],all-1))
  }
})

test('after a fall it is the same again: the same team, and as many behind him as when it began', () => {
  const f = field({facts:{below:5}})
  f.run(3)
  for (let n = 0; n < 2; n++) { f.kill(f.low().slice(0,1)); f.run(2) }
  f.wake(); f.run(1)
  assert.equal(f.now.save.facts.below,3)
  f.run(10); f.kill(f.holds()); f.run(5)
  // Shot down: all are gone, and the story is where it was kept.
  f.men.forEach(m => m.on = false); f.men.length = 0
  f.now.facts = {...f.now.save.facts}; f.now.queue.length = 0; f.now.clock = 0
  f.s.reset(f.now)
  assert.equal(f.battle.guns,null)
  f.run(3)
  assert.equal(f.up(() => true).length,aboutOf(1))
  assert.match(f.now.note,/còn 3 tên/)
  assert.deepEqual(f.said(),[],'she does not tell him twice')
  assert.ok(!f.s.down('summit'))
})

test('the ground of the hill: every place on it can be stood on, and is reached from the head of the stair', () => {
  const shapes = [...gardens({plain:true}).solids,...solids(WORKS),...STEPS], geo = geometry({shapes},new Vector3()), ground = createGround(geo,body(geo,() => false),HILLS), top = TOPS[0]
  const know = (x,z) => { ground.reset(); for (let n = 0; n < 420; n++) ground.step(new Vector3(x,0,z)) }
  know(top.at[0],top.at[1])
  for (const p of [...top.men.filter(m => !m.high),...top.front,...top.patches]) {
    assert.ok(ground.open(Math.floor(p.x),Math.floor(p.z)) && ground.height(p.x,p.z) >= 4.7,'no place: '+(p.x+815)+' '+(p.z+1034))
    assert.ok(ground.route(p.x,p.z,top.mouth.x,top.mouth.z,16000),'no way: '+(p.x+815)+' '+(p.z+1034))
  }
  // Up on the temple's floor, by its steps.
  const [x,z] = kyoto(387,72)
  assert.ok(ground.height(x,z) > 6 && ground.route(top.mouth.x,top.mouth.z,x,z,16000))
  // Up the stair, and what is on the landing leaves a way past.
  know(...kyoto(402,145))
  assert.ok(ground.route(...kyoto(402,182).slice(0,2),...kyoto(401,97).slice(0,2),16000))
  for (const p of [...top.low,...top.rise]) { know(p.x,p.z); assert.ok(ground.open(Math.floor(p.x),Math.floor(p.z)),'no place below: '+(p.x+815)+' '+(p.z+1034)) }
  for (const p of [...TOPS[1].low,...TOPS[1].rise]) { know(p.x,p.z); assert.ok(ground.open(Math.floor(p.x),Math.floor(p.z)),'no place in the garden: '+(p.x+815)+' '+(p.z+1034)) }
  // Outside the gate nothing of the road-block stands on a man's place.
  know(TOPS[1].at[0],TOPS[1].at[1])
  for (const p of TOPS[1].men.filter(m => !m.high)) assert.ok(ground.open(Math.floor(p.x),Math.floor(p.z)),'no place outside: '+(p.x+815)+' '+(p.z+1034))
  assert.ok(WAYS.every((w,k) => TOPS[k].id === w.id))
})

test('the last word: she is cut short, he falls on the moment her voice breaks off, then it is still; and it is never told again', () => {
  const beat = four.beats.find(b => b.kind === 'talk' && b.spares && b.when?.brother === 'dead')
  assert.match(beat.lines[0][1],/mười ch—$/)
  const d = createDirector({beats:[{...beat,when:undefined},{kind:'go',place:'x',goal:'x'}]},{pick:() => ({x:99,y:0,z:0}),spot:() => null}), squad = [{x:0,z:0,down:false}]
  const secs = until => { let t = 0; while (!until() && t < 60) { d.step(1/60,squad); t += 1/60 } return t }
  secs(() => d.now.line)
  const read = secs(() => d.now.broken['brother-shot'])
  // Her voice, and the shot a little before the end of it, so that it is cut off; without one, the time to read it.
  const long = lengthOf(...beat.lines[0])-beat.lines[0][3].early || 3.2
  assert.ok(long > 1.5 && Math.abs(read-long) < .1,`${read} s for ${long}`)
  assert.ok(!d.now.line?.text,'nothing more is on the screen')
  const still = secs(() => d.now.line?.text)
  assert.ok(still > 4.9 && still < 5.2 && d.now.line.who === 'Cắt' && d.now.line.text === 'Vy.')
  // Shot down later in that beat he does not hear it again, nor does it happen again.
  delete d.now.broken['brother-shot']
  d.back(1,true)
  secs(() => d.now.at === 1)
  assert.ok(!d.now.broken['brother-shot'] && d.now.at === 1)
})

test('the brother stands till that very moment; the rifle is up by itself, and is one man\'s alone', () => {
  const men = [], position = new Vector3(0,0,3), said = [], shots = []
  const list = [0,1].map(id => ({id,position:id ? new Vector3(0,0,1) : position,velocity:new Vector3(),shots:0}))
  const crew = {self:{id:0},list,up:() => list,off:() => 5,nearest:() => list[0]}
  const foes = {men,hunters:0,dismiss(m) { m.on = false },enlist({x,z},skill,more) { const m = {name:0,gen:1,on:true,dead:false,gone:0,march:{position:new Vector3(x,0,z)},...more}; men.push(m); return m },wound({man}) { man.dead = true }}
  const arms = {shots:0,kick:0,gun:{muzzle:[0,0,0]}}, lens = {yaw:2,pitch:0,kick() {}}
  const env = {motor:{position,velocity:new Vector3()},arms,player:{down:false},foes,battle:{heard() {}},ground:null,say:n => said.push(n),crew,lens,marks:{shot:(...a) => shots.push(a)},figure:() => ({gun:{matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}}}),gear:() => ({hold() {}})}
  const s = createStealth(env,{teams:[],spares:() => ({from:[0,-2],stand:[0,0],away:[[0,-9]],fate:'brother',shot:'brother-shot'})})
  const now = {at:5,said:4,queue:[],broken:{},facts:{},run:{rolls:{}}}, story = {beat:{spares:true}}, run = n => { while (n--) { s.step(1/60,now,story) } }
  run(30)
  const keys = () => { const o = {x:1,y:1,trigger:true}; s.hands(o); return o }
  assert.deepEqual(keys(),{x:1,y:1,trigger:true},'his own till he has chosen')
  now.facts.brother = 'dead'; now.at = 6; run(60)
  assert.ok(!men[0].dead && men[0].safe,'he still stands')
  const o = keys()
  assert.ok(o.raise && !o.trigger && !o.x && !o.y && s.pack().some(p => p[0] === -2 && p[1] === 0))
  for (let n = 0; n < 120; n++) keys()
  assert.ok(Math.abs(lens.yaw) < .05,'turned to him')
  now.broken['brother-shot'] = 1; run(1)
  assert.ok(men[0].dead)
  assert.deepEqual([said.filter(n => n === 'shot').length,shots.length,arms.shots],[1,1,1])
  run(120)
  assert.deepEqual(keys(),{x:1,y:1,trigger:true})
  assert.equal(shots.length,1)
  // Come back after a fall he is not there a second time.
  men[0].on = false
  s.reset(now); run(60)
  assert.equal(men.length,1)
  // At another's machine it is seen, and only heard from where he is.
  const other = createDeed({...env,crew:{self:{id:1}}}), one = {on:true,dead:false,gen:1,march:{position}}
  other.by = 0; other.step(.1,one); one.dead = true; other.step(.1,one)
  assert.ok(other.done && shots.length === 1)
})

test('the rifle is that of one who was for it, however near the others stand', () => {
  const shot = (votes, up = [0,1,2]) => {
    const men = [], list = [1,4,9].map((z,id) => ({id,position:new Vector3(0,0,z),velocity:new Vector3()}))
    const crew = {self:{id:0},list,up:() => list.filter(p => up.includes(p.id)),off:() => 5,nearest:() => list.find(p => up.includes(p.id))}
    const foes = {men,hunters:0,dismiss() {},enlist({x,z},skill,more) { const m = {name:0,gen:1,on:true,dead:false,gone:0,march:{position:new Vector3(x,0,z)},...more}; men.push(m); return m },wound({man}) { man.dead = true }}
    const s = createStealth({motor:{position:list[0].position,velocity:new Vector3()},player:{down:false},foes,battle:{heard() {}},ground:null,say() {},crew},{teams:[],spares:() => ({from:[0,-2],stand:[0,0],away:[[0,-9]],fate:'brother',shot:'brother-shot'})})
    const now = {at:5,said:4,queue:[],broken:{},votes,facts:{},run:{rolls:{}}}, story = {beat:{spares:true}}
    s.step(1/60,now,story); now.facts.brother = 'dead'; now.at = 6; s.step(1/60,now,story)
    return s.pack().find(p => p[0] === -2)[1]
  }
  assert.equal(shot({0:'friend',1:'dead',2:'dead'}),1)
  assert.equal(shot({0:'friend',1:'bound',2:'dead'}),2)
  assert.equal(shot({0:'dead',1:'dead',2:'dead'}),0)
  // He has fallen meanwhile: the next who was for it, and with none left the nearest.
  assert.equal(shot({0:'friend',1:'dead',2:'dead'},[0,2]),2)
  assert.equal(shot({0:'friend',1:'dead',2:'friend'},[0,2]),0)
})
