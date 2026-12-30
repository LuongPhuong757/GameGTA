// Chapter 3 as it is seen: the six on the barge, the officer, and whether the
// goals alone tell what is afoot (src/soldier/story/three.js, folk.js, officer.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {three} from '../src/soldier/story/three.js'
import {createDirector,goalOf,lasts,met} from '../src/soldier/story/director.js'
import {WHO,createFolk,whereabouts} from '../src/soldier/story/folk.js'
import {officerAt,outfit} from '../src/soldier/story/officer.js'
import {BARGE,BREAKS,FOLK,OFFICER,RUNS} from '../src/soldier/story/marina.js'
import {road} from '../src/soldier/quarry.js'
import {createGround} from '../src/soldier/ground.js'
import {body} from '../src/game/motion/body.js'
import {geometry} from '../src/game/motion/geometry.js'
import {marina} from '../src/coast/shore/marina.js'

const {beats} = three, first = is => beats.findIndex(is), BOMB = first(b => b.folk === 'aboard'), SOLVE = first(b => b.kind === 'solve'), GREET = first(b => b.folk === 'ashore'), TALK = beats.findLastIndex(b => b.folk === 'ashore')
const ctx = () => { const camera = new PerspectiveCamera(); return {kit:Promise.resolve(null),camera,scene:{add() {}},u:{night:{value:0},sun:{value:new Vector3(0,1,0)}}} }
const now = (at, facts = {}, more = {}) => ({at,facts,broken:{},clock:0,done:false,places:{},...more})
function crowd(player) {
  const c = ctx(), folk = createFolk(c,beats)
  const run = (s, n) => { for (let t = 0; t < s; t += .05) { c.camera.position.set(player.x,player.y+1.7,player.z); folk.step(.05,n,player) } }
  return {c,folk,run,all:folk.all}
}

test('six are aboard from the moment the goal names them, on the deck, and nobody before or once they are lost', () => {
  assert.equal(WHO.length,6)
  assert.ok(new Set(WHO.map(n => n%2+':'+(n >> 1)%(n%2 ? 7 : 5))).size <= 6,'no more draws than one body each')
  assert.match(beats[BOMB].goal,/6 người trên sà lan/)
  assert.equal(beats[BOMB].goal,beats[SOLVE].goal)
  for (const [k,b] of beats.entries()) if (k < BOMB) assert.equal(whereabouts(now(k),beats),null,b.kind)
  const p = {x:63,y:-19.2,z:-1977}, {folk,run,all} = crowd(p)
  run(1,now(BOMB))
  assert.equal(folk.phase,'aboard')
  for (const o of all) assert.ok(Math.abs(o.x-BARGE.x) < BARGE.w/2-.4 && Math.abs(o.z-BARGE.z) < BARGE.d/2-.2 && Math.abs(o.y-(BARGE.y+BARGE.h)) < .01,'on deck '+o.k)
  for (const a of all) for (const b of all) assert.ok(a === b || Math.hypot(a.x-b.x,a.z-b.z) > 1)
  // Lost: there till the barge goes, and then no one.
  run(.2,now(SOLVE+1,{barge:'lost'},{clock:1}))
  assert.equal(folk.phase,'aboard')
  run(.1,now(SOLVE+1,{barge:'lost'},{clock:2,broken:{barge:1}}))
  assert.equal(folk.phase,null)
  assert.equal(whereabouts(now(SOLVE+1,{barge:'lost'},{clock:1}),beats),null,'nor for one who comes in then')
})

test('saved they are all on the quay as he has counted to six, he before the player; then they go, and are gone', () => {
  const p = {x:63,y:-19.2,z:-1977}, {c,folk,run,all} = crowd(p), saved = {barge:'saved'}
  run(1,now(SOLVE)); run(.1,now(GREET,saved))
  // As the director has it, with him at the bomb: from the goal to the end of his first words.
  const d = createDirector({beats:beats.slice(GREET,TALK+1)},{pick:b => ({x:b.on[0],y:-19.2,z:b.on[1]}),spot:() => ({position:[0,0,0]}),saga:() => saved})
  let t = 0, heard = false
  for (; t < 40 && !(heard && d.now.line?.text !== 'Năm, sáu. Tôi đếm hai lần rồi, đủ cả!'); t += .05) { d.step(.05,[{...p,down:false}]); heard ||= /^Năm, sáu/.test(d.now.line?.text); run(.05,now(d.now.at+GREET,saved)) }
  assert.ok(heard && t < 14,t.toFixed(1))
  for (const o of all) assert.ok(o.leg >= 3 && o.y === -19.2 && o.z > -1991,'ashore '+o.k)
  const tu = all[0], off = Math.hypot(tu.x-p.x,tu.z-p.z), turn = Math.atan2(p.x-tu.x,p.z-tu.z)-tu.yaw
  assert.ok(off > 1.8 && off < 3.2,`he stands ${off.toFixed(1)} m off`)
  assert.ok(Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn))) < .3,'and looks at him')
  // They do not leave under his eyes: he looks after them.
  const watch = n => { const o = all.find(o => !o.out); if (o) c.camera.lookAt(new Vector3(o.x,-18,o.z)); c.camera.updateMatrixWorld(); run(.5,n) }
  const after = now(TALK+1,saved)
  for (let k = 0; k < 40; k++) watch(after)
  assert.ok(all.every(o => !o.out),'twenty seconds on they are still seen')
  for (let k = 0; k < 160; k++) watch(after)
  assert.ok(all.every(o => o.out),'home')
  const late = crowd(p); late.run(1,after)
  assert.ok(late.all.every(o => o.out),'one who comes in later finds nobody')
})

test('where they stand and walk is open quay, and so is the officer\'s way', () => {
  const built = marina({plain:true}).solids, geo = geometry({shapes:[...built,...BREAKS.filter(b => b.id !== 'pier').map(b => ({...b,y:b.y+b.h/2}))]},new Vector3()), feet = body(geo,null), ground = createGround(geo,feet,[])
  const look = (x,z) => { ground.reset(); for (let n = 0; n < 400; n++) ground.step(new Vector3(x,0,z)) }
  look(60,-1980)
  for (const [x,z] of [...FOLK.ashore,...FOLK.way.slice(0,2)]) assert.ok(ground.open(Math.floor(x),Math.floor(z)) && Math.abs(ground.height(x,z)+19.2) < .1,[x,z]+'')
  look(54,-1920)
  for (const [x,z] of FOLK.way.slice(3,6)) assert.ok(ground.open(Math.floor(x),Math.floor(z)),[x,z]+'')
  let y = -19.2
  const r = road(OFFICER)
  for (let k = 1; k < OFFICER.length; k++) for (let s = 0; s <= 1; s += .04) {
    const [ax,az] = OFFICER[k-1], [bx,bz] = OFFICER[k], x = ax+(bx-ax)*s, z = az+(bz-az)*s, at = feet.below(x,y+1,z,3.4)
    assert.ok(at && Math.abs(at.y-y) < .8,`${x.toFixed(1)}, ${z.toFixed(1)}: ${at?.y}`)
    y = at.y
  }
  assert.ok(Math.hypot(OFFICER.at(-1)[0]-RUNS[0][0][0],OFFICER.at(-1)[1]-RUNS[0][0][1]) < 4 && r.long/6.3 < 16)
})

test('the officer: behind the gate as Kền is down, out along the jetty, aboard, and gone with her', () => {
  const pier = beats.find(b => b.officer === 'runs'), chase = beats.find(b => b.kind === 'chase'), long = road(OFFICER).long
  assert.deepEqual(officerAt(beats.find(b => b.rival === 'down'),0),{s:0})
  assert.ok(officerAt(pier,3).s === 0 && officerAt(pier,8).s > 25 && officerAt(pier,8).s < 32 && officerAt(pier,60).s === long)
  assert.ok(officerAt(chase,9).s < long,'he runs on if the gate went early')
  assert.equal(officerAt(chase,60),'aboard')
  assert.equal(officerAt(chase,3,true),'aboard','nor is he left behind')
  assert.equal(officerAt(chase,60,true,true),null)
  assert.equal(officerAt(beats.find(b => b.place === 'beach'),0),null)
  assert.ok(chase.quarry.waits[0]+4 > long/6.3-4,'she gives him time')
  const g = outfit(), p = g.attributes.position.array, tags = g.attributes.tag
  assert.ok(p.every(Number.isFinite) && g.attributes.normal.array.every(Number.isFinite) && g.index.count/3 < 1200)
  for (let k = 0; k < tags.count; k++) assert.ok([0,1,2,3,6,9,10,12,13].includes(tags.getX(k)))
})

test('the goals alone say it: who holds the jetty, who flees with what, the gate, the chase, the papers, and why the beach', () => {
  for (const [held,name] of [['lam','Lâm'],['ha','Hà']]) {
    const facts = {held}, goals = beats.slice(first(b => b.place === 'quayside')).filter(b => b.goal && met(b.when,facts) && (!b.roll || b.roll[1] === 0) && b.when?.radio !== 'lost' && !(b.when?.radio?.includes?.('lost'))).map(b => b.goal)
    assert.deepEqual(goals,['Ra cầu tàu, chặn tên sĩ quan giữ giấy tờ','Vượt qua Kền, kẻ giữ cầu tàu','Hạ Kền để ra cầu tàu','Phá cổng cầu tàu, tên sĩ quan đang chạy','Đuổi ca nô của tên sĩ quan, lấy cặp giấy','Cập bờ phía tây, mở đường đến chỗ '+name])
  }
})

test('with the gate gone he is after the officer at once, whoever is still ashore', () => {
  const k = first(b => b.officer === 'runs'), state = {fighting:false,eased:0}, player = {x:78,y:-19.2,z:-1980,down:false}
  const d = createDirector({beats:beats.slice(k,k+4)},{pick:b => ({x:b.on[0],y:-19.2,z:b.on[1]}),spot:() => ({position:[0,0,0]}),fight(f) { state.fighting = true; state.force = f },won:() => !state.fighting,ease() { state.eased++ },progress:() => ({beaten:0,share:0}),quarry:() => ({share:0})})
  // First he is seen to run; then they come.
  for (let t = 0; t < 5; t += .1) d.step(.1,[player])
  assert.equal(state.force,undefined)
  for (let t = 0; t < 5; t += .1) d.step(.1,[player])
  assert.ok(state.force.least === undefined && d.beat.goal === goalOf(d.beat,d.now))
  d.now.broken.pier = 1; d.step(.1,[player])
  assert.ok(d.beat.kind === 'chase' && state.eased === 1 && state.fighting)
})

test('what is said of them can be read as it is said', () => {
  for (const b of beats) for (const [who,text,,how] of b.lines ?? []) if (who && /sà lan|sĩ quan|Kền/.test(text)) assert.ok(text.length <= 90 && lasts(who,text,how) < 9,text)
})
