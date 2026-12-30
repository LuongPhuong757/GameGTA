import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {kyoto as gardens} from '../src/island/sights/kyoto.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {createGround} from '../src/soldier/ground.js'
import {solids} from '../src/soldier/posts.js'
import {four} from '../src/soldier/story/four.js'
import {createDirector,spoken} from '../src/soldier/story/director.js'
import {createStealth,notice,CALL} from '../src/soldier/story/stealth.js'
import {RIDDLES} from '../src/soldier/riddle/index.js'
import {WORKS,HILLS,HIDES,SETS,WATCH,WAYS,brother} from '../src/soldier/story/kyoto.js'

// Those who come though no bell has rung: at the gate, for the half page, after the brother.
const UNBID = four.beats.filter(b => b.wake && !b.loud).map(b => b.wake.goal)
const said = b => [...b.lines ?? [],...(b.at ?? []).map(a => a[1])].map(l => l[1]).join(' ')

// The chapter from its start to its end: `rolls` as the dice give, `wish` for
// the brother; `dull`: the cipher is got wrong; `rings`: the bells that ring.
function play({rolls = {road:0,set:0,hide:0,out:0}, facts = {}, wish = 'friend', dull = false, slow = false, rings = []} = {}) {
  const played = [], squad = [{x:0,z:0,down:false}], state = {fighting:false}
  const d = createDirector(four,{saga:() => facts,run:of => of ?? {seed:7,rolls},pick:b => ({x:b.on[0],y:b.on[2],z:b.on[1]}),fight() { state.fighting = true },progress:() => ({beaten:0,share:0}),won:() => !state.fighting,ease() { state.fighting = false },
    cleared:() => d.now.clock > 2,spot:() => null})
  for (let n = 0; n < 60*900 && !d.now.done; n++) {
    const b = d.beat, r = d.now.riddle
    if (b && played.at(-1) !== b) played.push(b)
    if (rings.includes(b?.quiet)) squad[0].x = 9999
    else if (d.place && !(slow && b.kind === 'solve')) Object.assign(squad[0],{x:d.place.x,z:d.place.z})
    else if (slow) squad[0].x = 9999
    if (state.fighting && d.now.clock > 2) state.fighting = false
    if (rings.includes(b?.quiet) && d.now.clock > 1) d.now.broken[b.quiet] = 1
    if (b?.kind === 'choose') d.vote(0,wish)
    if (b?.kind === 'break') d.now.broken[b.what] = 1
    if (r && !r.done && !slow) { if (dull) r.misses = 3; else { const kind = RIDDLES[r.kind]; d.act(0,kind.solve(kind.make(r.seed,r.level),r.state)) } }
    d.step(1/60,squad)
  }
  assert.ok(d.now.done && !d.now.late,'it came to its end: '+d.now.at)
  return {played,log:d.now.log,facts:d.now.facts,broken:d.now.broken,fights:played.filter(b => b.kind === 'fight' && !UNBID.includes(b.goal)).length}
}

test('no post to take or hold; no more than four or five at once with one shield, told of when first met', () => {
  assert.ok(four.beats.every(b => !['post','hold'].includes(b.kind)))
  const forces = four.beats.filter(b => b.force)
  assert.ok(forces.every(b => b.force.waves === 1 && b.force.size <= 5 && (b.force.shields ?? 0) <= 1))
  assert.match(said(forces.find(b => b.force.shields)),/khiên/)
  assert.ok(WATCH.every(t => t.men.length <= 3))
  assert.equal(WATCH.flatMap(t => t.men).filter(m => m.plate).length,1)
})

test('unseen there is no fight at all; every bell brings one against time, and more of them later', () => {
  const still = play({wish:'bound'}), loud = play({wish:'bound',rings:['bell','bell-2']})
  assert.equal(still.fights,0)
  assert.equal(still.facts.kyoto,'quiet')
  assert.equal(loud.facts.kyoto,'loud')
  assert.equal(loud.fights,3)
  assert.ok(loud.played.filter(b => b.kind === 'fight').every(b => b.limit))
  assert.ok(play({rings:['bell-2']}).fights === 1)
  // More men by the ledger for who was loud before.
  assert.ok(HIDES.every((_,k) => WATCH.some(t => t.roll?.[1] === k && t.when?.kyoto === 'loud')))
  // What sank in chapter 3 they do without.
  const throwers = arms => play({facts:{arms},rings:['bell']}).played.find(b => b.kind === 'fight' && b.loud).force.roles.includes('bomber')
  assert.ok(throwers('loose') && !throwers('sunk'))
})

test('the cipher tells where the ledger is: solved it is read, got wrong or too late half a page is left; and nothing else burns it', () => {
  for (let hide = 0; hide < 3; hide++) for (const how of [{},{dull:true},{slow:true}]) {
    const {played,facts} = play({rolls:{road:1,set:hide%2,hide,out:0},...how}), lost = !!(how.dull || how.slow)
    assert.equal(facts.book,lost ? 'lost' : 'read')
    assert.equal(facts.proof,lost ? undefined : 1)
    const at = played.findLast(b => b.place === 'ledger' && b.on)
    assert.deepEqual(at.on,HIDES[hide].ledger)
    // Both ways he sees whose hand is under the report; the engineers are told of
    // at the end. That he signed it unread has a beat and a silence of its own.
    const read = played.findIndex(b => b.kind === 'use' && b.place === 'ledger'), own = played.findIndex(b => /đọc trước khi ký/.test(said(b)))
    assert.match(said(played[read])+said(played[read+1]),/chữ ký của tổ tôi/)
    assert.doesNotMatch(said(played[read]),/Hà|kỹ sư/)
    assert.ok(own > read && played[own].hush && spoken(played[own].lines,facts).filter(l => !l[0] && l[2].for >= 3).length === 2)
  }
  assert.equal(play({rings:['bell-2']}).facts.book,'read')
  // Found out on the way there, or slow on the road, he does it over.
  const others = four.beats.filter(b => b.kind !== 'solve')
  assert.ok(others.some(b => b.loud === 'bell-2') && others.every(b => !b.fail && !b.stake && b.facts?.book !== 'lost' && b.facts?.shift !== 'late'))
  assert.ok(!four.beats.some(b => [b.when?.shift].flat().includes('late')) && !WATCH.some(t => [t.when?.shift].flat().includes('late')))
})

// What is told of what hangs on it, and the director's own table of it.
test('what the cipher decides is told as it begins, and stands on the card', () => {
  const all = four.beats.filter(b => b.kind === 'solve')
  assert.ok(all.every(b => b.stake === all[0].stake || JSON.stringify(b.stake) === JSON.stringify(all[0].stake)))
  const {name,won,lost,later} = all[0].stake
  assert.ok(name.length <= 24 && won.length <= 70 && lost.length <= 70 && /5, 8, 9/.test(later))
  for (const dull of [false,true]) assert.deepEqual(play({dull}).log.map(l => l.well),[!dull])
})

test('the tune: hers as it begins; his behind the houses and again round the corner, both before the player decides, and told in no text', () => {
  for (const wish of ['friend','bound','dead']) for (const dull of [false,true]) {
    const {played} = play({wish,dull}), choose = played.findIndex(b => b.kind === 'choose'), before = played.slice(0,choose).filter(b => b.tune).map(b => b.tune)
    assert.deepEqual(before,dull ? ['vy','ut'] : ['vy','ut','ut'])
    const last = played[choose-1]
    assert.ok(last.spares && last.tune === 'ut' && last.lines[0][1] === '' && last.lines[0][3].for > 3.5,'heard to its end before a word is said')
    for (const b of played.slice(0,choose)) assert.doesNotMatch(said(b).split('Đứng yên!')[0],/sai.*nốt|em trai|giống bài/i)
    // Three ways, each with its own answer; dead he is heard no more, nor she for a while.
    const after = played.slice(choose+1), his = after.some(b => b.tune === 'ut' || (b.lines ?? []).some(l => l[0] === 'Em trai Vy'))
    assert.equal(his,wish !== 'dead')
    if (wish !== 'dead') continue
    const lines = after.flatMap(b => spoken(b.lines,{brother:'dead',book:dull ? 'lost' : 'read'})), cut = lines.findIndex(l => /ch—$/.test(l[1])), next = lines.findIndex((l,k) => k > cut && l[0] === 'Vy')
    assert.ok(next > cut+6)
    assert.ok(lines.slice(cut+1).findIndex(l => l[0] === 'Lính Hoàn Cầu') > 4 && lines.slice(cut+1,cut+6).reduce((n,l) => n+(l[2]?.for ?? 0),0) >= 6,'quiet before it goes on')
    assert.ok(lines.filter((l,k) => k > cut && l[0] === 'Vy').every(l => l[1].length < 85))
    assert.ok(lines.some(l => /phong bì tiền/.test(l[1])))
  }
})

test('what is done with the brother is felt on the way out, by either way, and all of it leads to the coral island', () => {
  // Those sent, and those who look for him on the way.
  const hard = b => (b.force?.size ?? 0)+4*(b.patrol ?? 0)
  for (let out = 0; out < 2; out++) {
    const [friend,bound,dead] = ['friend','bound','dead'].map(wish => play({rolls:{road:0,set:0,hide:1,out},wish}))
    assert.ok(friend.broken[WAYS[out].id] && !friend.played.some(b => b.kind === 'break'),'he opens it')
    assert.ok(bound.played.some(b => b.kind === 'break') && dead.played.some(b => b.kind === 'break'))
    const men = p => p.played.reduce((n,b) => n+hard(b),0)
    assert.ok(men(friend) < men(bound) && men(bound) < men(dead))
    for (const [k,p] of [friend,bound,dead].entries()) {
      assert.equal(p.facts.brother,['friend','bound','dead'][k])
      assert.ok(p.played.length >= 12 && p.played.length <= 24,'beats: '+p.played.length)
      assert.match(said(p.played.at(-1)),/ kỹ sư .*Đảo San Hô/)
      assert.ok(p.played.at(-2).place !== 'hold' && p.played.filter(b => b.limit).length >= 2)
    }
  }
  assert.equal(four.next,'Chương 5: Đảo San Hô')
})

test('earlier chapters are felt: the boatmen, the barge, the boat full of people, and in time at the gate', () => {
  const who = facts => play({facts,rolls:{road:0,set:0,hide:0,out:1}}).played.flatMap(b => (b.lines ?? []).map(l => l[0]))
  for (const [facts,name] of [[{boatmen:'saved'},'Người lái thuyền'],[{barge:'saved'},'Ông cụ lái đò'],[{family:'saved'},'Người mẹ']]) { assert.ok(who(facts).includes(name)); assert.ok(!who({}).includes(name)) }
  assert.equal(play().facts.shift,'in')
  // The gates of the canal in chapter 2: open, a box; stuck, none.
  assert.ok(play({facts:{canal:'open'}}).played.some(b => b.gift?.id === 'four-canal') && !play().played.some(b => b.gift?.id === 'four-canal'))
  assert.ok(!play({facts:{canal:'shut'}}).played.some(b => b.gift?.id === 'four-canal'))
})

test('those who go to see, or search, can get from their beats to wherever the player passes, and back', () => {
  const shapes = [...gardens({plain:true}).solids,...solids(WORKS)], geo = geometry({shapes},new Vector3()), ground = createGround(geo,body(geo,() => false),HILLS)
  for (const t of WATCH) for (const m of t.men) {
    const [u,v] = m.beat[0], goals = t.roll?.[0] === 'hide' ? [HIDES[t.roll[1]].ledger] : t.roll ? [SETS[t.roll[1]].on] : [[-589,-859]]
    for (const [x,z] of goals) {
      ground.reset()
      for (let n = 0; n < 500; n++) ground.step(new Vector3((u+x)/2,0,(v+z)/2))
      const to = ground.settle(x,z)
      assert.ok(to && ground.route(u,v,to[0]+.5,to[1]+.5,8000),t.name+' '+(x+815)+' '+(z+1034))
      assert.ok(ground.route(to[0]+.5,to[1]+.5,u,v,8000),'back: '+t.name)
    }
  }
})

// Guards on open ground, the player where he is put, no walls: `teams` as
// stealth.js has them, each man walking nowhere.
function yard(teams, {rolls = {}, facts = {}, spares = null, squad = 1, calls, open} = {}) {
  const men = [], motor = {position:new Vector3(0,0,500),velocity:new Vector3(),geo:{cast:(a,b) => a.distanceTo(b)}}, arms = {shots:0}, heard = [], battle = {heard() {},told:m => heard.push(m.news.head)}, wounds = []
  const foes = {men,hunters:0,enlist({x,z},skill,more) { const m = {name:men.length,gen:0,gone:0,on:true,calm:true,yaw:more.home.yaw,wait:0,way:null,march:{position:new Vector3(x,0,z)},...more}; men.push(m); return m },dismiss(m) { m.on = false },
    wound(prey) { wounds.push(prey); prey.man.dead = true }}
  const crew = {list:Array.from({length:squad},() => ({position:motor.position,velocity:motor.velocity,shots:0,low:{stance:1}}))}
  Object.assign(crew,{up:() => crew.list,nearest:() => crew.list[0],off:(x,z) => Math.hypot(motor.position.x-x,motor.position.z-z)})
  const s = createStealth({motor,arms,player:{down:false},foes,battle,ground:{ready:true,open,settle:(x,z) => [Math.floor(x),Math.floor(z)],route:(a,b,x,z) => [x,z]},say() {},crew},{teams,spares,...calls && {calls}})
  const now = {at:4,said:0,queue:[],broken:{},facts,run:{rolls}}, story = {beat:{watch:true,quiet:'bell',kind:'go'}}
  const run = (secs, each = () => {}) => { for (let n = 0; n < secs*20; n++) { each(); for (const m of men) { m.away = crew.off(m.march.position.x,m.march.position.z); if (m.dead) m.gone += .05 } s.step(.05,now,story) } }
  const kill = m => { m.dead = true; m.home.quiet(m) }
  return {men,motor,arms,battle,heard,wounds,s,now,story,run,kill,foes}
}
const stand = (x,z,yaw = 0,more) => ({beat:[[x,z]],yaw,...more})

test('from behind, crouched, there is time for the dagger; at a run there is not', () => {
  const g = {x:0,z:0,yaw:0}, behind = speed => ({x:0,z:1.6,speed,stance:1})
  assert.ok(1/notice(g,behind(2.4),true) > 1.8,'two seconds, nearly')
  assert.ok(1/notice(g,behind(5.2),true) < .5)
  assert.ok(1/notice(g,{x:0,z:-1.6,speed:0,stance:1},true) < .5,'not before his face')
})

test('one with a single place to watch from steps to the side and back, his eyes where they were', () => {
  for (const [open,side] of [[() => true,1],[x => x <= 0,-1],[() => false,0]]) {
    const y = yard([{men:[stand(0,0)]}],{open}), xs = new Set(), turns = new Set()
    y.motor.position.set(0,0,60)
    y.run(12,() => { for (const m of y.men) if (m.wait = 0, m.way) { xs.add(m.way[0]); turns.add(m.turn); m.march.position.set(m.way[0],0,m.way[1]); if (m.turn !== null) m.way = null } })
    assert.ok([...xs].every(x => x === 0 || Math.abs(x-side*1.7) < 1e-9) && xs.size === (side ? 2 : 0),side+': '+[...xs])
    if (side) assert.ok(turns.has(Math.PI))
  }
})

test('found out, one of them calls: shot he is followed by another who begins anew, and only a whole call rings the bell', () => {
  const y = yard([{men:[stand(0,0),stand(4,0)]}])
  y.motor.position.set(0,0,30)
  y.run(1)
  assert.equal(y.s.words(),'Chưa ai thấy bạn')
  y.arms.shots++; y.s.list; y.men.forEach(m => m.seen = true)
  // One of the crew's own shots.
  y.men[0].stung = true
  y.run(CALL*.7)
  const first = y.s.calling.g.man
  assert.ok(first.halt && y.battle.signs[0].calls && y.battle.signs[0].share > .4)
  assert.match(y.s.words(),/bộ đàm/)
  assert.equal(y.s.pack()[0][1],3)
  y.kill(first)
  y.run(CALL*.8)
  assert.ok(!y.now.broken.bell,'he had to begin anew')
  y.run(CALL*.5)
  assert.ok(y.now.broken.bell)
  assert.ok(y.heard.includes('Chuông báo động!'))
})

test('out of their sight the call is given up; all of them down, too; and where no bell is, no one calls', () => {
  const y = yard([{men:[stand(0,0)]}])
  y.motor.position.set(0,0,30)
  y.run(.5); y.men[0].stung = true; y.men[0].seen = true
  y.run(4)
  assert.ok(y.s.calling)
  y.men[0].seen = false; y.men[0].stung = false
  y.run(CALL*2)
  assert.ok(!y.s.calling && !y.now.broken.bell)
  const z = yard([{men:[stand(0,0)]}],{calls:() => 1})
  z.story.beat.quiet = undefined
  z.motor.position.set(0,0,30); z.run(.5); z.men[0].stung = z.men[0].seen = true
  z.run(6)
  assert.equal(Object.keys(z.now.broken).length,0)
})

test('a body in the way is seen, gone to, and wakes his team to a search; one behind their backs is not', () => {
  const north = Math.PI
  for (const [yaw,seen] of [[0,true],[north,false]]) {
    // `man.yaw` 0 looks along -z: the body lies there, 15 m off.
    const y = yard([{men:[stand(0,-15)]},{men:[stand(0,0,yaw)]}])
    y.motor.position.set(60,0,60)
    y.run(.5)
    y.kill(y.men[0])
    y.run(3)
    assert.equal(y.s.list[1].doubt > .4,seen,'yaw '+yaw)
    if (!seen) continue
    y.men[1].march.position.set(0,0,-13)
    y.run(1)
    assert.ok(y.s.hunt.has(1) && y.heard.includes('Chúng thấy xác đồng bọn'))
    assert.match(y.s.words(),/lục soát/)
    // It lies long enough to be come upon, and no longer than that.
    y.run(20)
    assert.ok(y.men[0].gone <= 8.1)
    y.run(30)
    assert.ok(y.men[0].gone > 8.1)
  }
})

test('who is there hangs on the dice, on what came before and on how many play', () => {
  const teams = [{name:'a',roll:['set',0],men:[stand(0,0)]},{name:'a',roll:['set',1],men:[stand(5,0)]},{name:'b',when:{kyoto:'loud'},men:[stand(9,0)]},{name:'c',men:[stand(20,0),stand(24,0,0,{pair:true})]}]
  const there = o => { const y = yard(teams,o); y.motor.position.set(0,0,40); y.run(1); return y.men.map(m => m.march.position.x) }
  assert.deepEqual(there({rolls:{set:0}}),[0,20])
  assert.deepEqual(there({rolls:{set:1},facts:{kyoto:'loud'}}),[5,9,20])
  assert.deepEqual(there({rolls:{set:0},squad:2}),[0,20,24])
  // The one he is after is there though he comes upon the place at once, and
  // is down once he is, and stays so when the player falls.
  const y = yard(teams,{rolls:{set:0}})
  Object.assign(y.story.beat,{kind:'clear',place:'a'})
  y.motor.position.set(0,0,4)
  y.run(.2)
  assert.equal(y.s.down('a'),false)
  y.kill(y.men.find(m => m.march.position.x === 0)); y.run(.2)
  assert.ok(y.s.down('a') && !y.s.down('c') && !y.s.down('none'))
  y.kill(y.men.find(m => m.march.position.x === 20))
  y.s.reset(y.now)
  assert.ok(y.s.down('a') && y.s.down('c'))
})

test('the brother: he holds his fire and goes, stays bound, or falls', () => {
  for (const fate of ['friend','bound','dead']) {
    const y = yard([{men:[stand(0,-30)]}],{spares:() => ({from:[0,-8],stand:[0,-5],away:[[0,-90]],fate:'brother'})})
    y.motor.position.set(0,0,0)
    y.run(.5); y.men[0].stung = y.men[0].seen = true; y.run(1)
    assert.equal(y.s.awake.size,1)
    Object.assign(y.story.beat,{watch:false,quiet:undefined,spares:true}); y.now.at = 5
    // He comes whistling, and has not seen him; then his rifle is up.
    Object.assign(y.story.beat,{tune:'ut'}); y.now.line = {who:null,text:''}; y.now.said = 3
    y.run(1)
    assert.ok(y.s.him.man.safe && !y.s.him.man.aim)
    y.now.line = {who:'Giọng lính',text:'Đứng yên!'}; y.now.said = 4
    y.run(1)
    const {man} = y.s.him
    assert.ok(man.safe && man.aim && y.men[0].calm)
    assert.equal(y.now.queue[0][1],'Ngừng bắn! Chỗ này để tôi.')
    y.now.said = 9
    y.run(1)
    assert.ok(!man.aim)
    y.story.beat.spares = false; y.now.at = 6; y.now.facts.brother = fate
    y.run(1)
    if (fate === 'dead') { assert.ok(man.dead && y.wounds.length === 1 && !man.safe); y.run(20); assert.ok(man.gone <= 8.1) }
    if (fate === 'bound') { y.run(40); assert.ok(man.on && !man.dead && man.low === 1); y.motor.position.set(0,0,80); y.run(1); assert.ok(!man.on) }
    if (fate === 'friend') { assert.deepEqual(man.way,[0,-90]); assert.equal(y.s.awake.size,0); y.run(6); assert.ok(!man.on) }
  }
  assert.equal(brother({run:{rolls:{hide:2}}}).stand,HIDES[2].brother.stand)
})
