// The last passage as it is gone through (story/last.js), the wall in it
// (story/wall.js) and the small things by the way (story/traces.js): what can
// be told of them without a page.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as module from 'node:module'
import {ASKS,HANDS,TIMES,WORDS,passage} from '../src/soldier/story/passage.js'
import {COLS,OF,ROWS,SIDES,beyond,candles,comes,hang,stands} from '../src/soldier/story/wall.js'
import {fates,ten} from '../src/soldier/story/ten.js'
import {met,spoken} from '../src/soldier/story/director.js'
import {FACES,TILES} from '../src/soldier/faces.js'
import {MOODS,moodOf} from '../src/soldier/mood.js'

// Styles are for a page; without this node cannot read last.js.
module.registerHooks?.({load:(url, context, next) => url.endsWith('.css') ? {format:'module',source:'',shortCircuit:true} : next(url,context)})
const {STILLS} = module.registerHooks ? await import('../src/soldier/story/stills.js') : {STILLS:{car:1,shelf:1}}
const lastly = module.registerHooks ? await import('../src/soldier/story/last.js') : null, page = {skip:!lastly && 'needs a newer node'}

const OPEN = {held:['lam','ha'],family:['saved','lost'],boatmen:['saved','lost'],barge:['saved','lost'],brother:['friend','bound','dead'],bombs:['clear','lost'],engineer:['power','radio','dead'],khoi:['free','hurt'],
  bus:['stay','on'],folk:['saved','lost'],deal:['real','fake','refused'],colonel:['arrest','spare','kill'],air:['all','hide'],wing:['fuel','barracks'],lam:['alive','dead'],ha:['alive','dead'],end:['truth','heroes','witness','silence']}
// Many mixtures of it all, the same every time.
function* mixtures(n) {
  let v = 1
  const next = m => { v = v*48271%2147483647; return Math.floor(v/2147483647*m) }
  for (let k = 0; k < n; k++) { const f = {}; for (const [key,of] of Object.entries(OPEN)) f[key] = of[next(of.length)]; yield f }
  yield {}
}
const every = [...mixtures(1500)]

test('all of it has a place on the wall, one each, and says there what was worked out', () => {
  for (const f of every) {
    const p = passage(f), items = hang(p), why = JSON.stringify(f)
    assert.equal(new Set(items.map(i => i.c+' '+i.r)).size,items.length,why)
    for (const i of items) if (!(i.c >= 0 && i.c < COLS*SIDES.length && i.r >= 0 && i.r < ROWS && [i.x,i.y,i.z,i.turn].every(Number.isFinite))) assert.fail(why)
    for (const o of p.wall) {
      const mine = items.filter(i => i.id === o.id), up = mine.filter(i => i.state === 'up').length
      if (['family','couple'].includes(o.id)) { assert.equal(mine.length,1,why); assert.equal(up,+!!o.up,why) } else assert.deepEqual([mine.length,up],[o.n,o.up],why+o.id)
      assert.equal(mine.filter(i => i.slip).length,o.slip ? 1 : 0,why)
    }
    const others = items.filter(i => i.id === 'stranger')
    assert.deepEqual([others.length,others.filter(i => i.state === 'up').length],[p.strangers.n,p.strangers.up],why)
    assert.equal(items.filter(i => i.state === 'hand').length,p.hands.length,why)
    for (const h of p.hands) assert.equal(items.filter(i => i.state === 'hand' && i.id === OF[h]).length,1,why+h)
    assert.equal(items.filter(i => i.id === 'bulletin').length,+p.wipe,why)
    assert.deepEqual(hang(passage({...f})),items)
  }
})
test('pictures do not lie over one another by more than a corner', () => {
  for (const f of every.slice(0,300)) {
    const items = hang(passage(f))
    for (const [k,a] of items.entries()) for (const b of items.slice(k+1)) {
      const w = (a.w+b.w)/2-Math.abs(a.z-b.z), h = (a.h+b.h)/2-Math.abs(a.y-b.y)
      if (w > .1 && h > .1) assert.fail(JSON.stringify([f,a,b]))
    }
  }
})
test('whoever stands there has room, none more than are to come, and he who asks is there', () => {
  for (const f of every) {
    const p = passage(f), items = hang(p), all = stands(p,items), why = JSON.stringify(f)
    for (const [k,a] of all.entries()) for (const b of all.slice(k+1)) if (Math.hypot(a.x-b.x,a.z-b.z) < .55) assert.fail(why+JSON.stringify([a,b]))
    for (const o of all) if (o.x < SIDES[0].x+.4) assert.fail(why+' in the wall')
    assert.ok(all.filter(o => o.id !== 'police').length <= Math.max(p.folk,p.hands.length+!!p.asker),why)
    assert.equal(all.filter(o => o.asks).length,+!!p.asker,why)
    for (const o of all) if (o.item !== undefined) assert.equal(items[o.item].state,'hand')
    assert.deepEqual(all.filter(o => o.item !== undefined).map(o => o.id),p.hands,why)
    // Where a squad comes to stand is free, and not yet past it.
    for (const k of [0,1,2,3,4]) { const {position:[x,,z]} = comes(k); assert.ok(!beyond(x,z,items) && all.every(o => Math.hypot(o.x-x,o.z-z) > 1),why+k) }
    for (const spot of candles(p,items)) assert.ok(spot.every(Number.isFinite) && spot[0] > SIDES[0].x)
  }
})
test('five of a squad do not stand in one another', () => {
  const all = [0,1,2,3,4].map(k => comes(k).position)
  for (const [k,a] of all.entries()) for (const b of all.slice(k+1)) assert.ok(Math.hypot(a[0]-b[0],a[2]-b[2]) > 1)
})
test('whoever may speak there has a face and a short line, and every picture is there', () => {
  assert.equal(ten.asks,ASKS)
  assert.deepEqual(Object.keys(HANDS).sort(),Object.keys(OF).sort())
  for (const [who,text] of Object.values(ASKS)) { assert.ok(TILES.includes(FACES[who]?.[0]),who); assert.ok(text.length <= 90,text) }
  for (const f of every) { const p = passage(f); for (const id of p.pictures) assert.ok(STILLS[id],id); if (p.asker) assert.ok(ASKS[p.asker.who]) }
})
test('the card has everyone once, and says of nobody unfound that he is dead', () => {
  for (const f of every) {
    const {home,gone,sought} = fates(f), all = [...home,...gone,...sought]
    assert.equal(new Set(all).size,all.length,JSON.stringify(f))
    assert.equal(sought.includes('gia đình ở khu phố trống'),f.family === 'lost')
    if (!f.bombs) assert.ok(!sought.some(s => s.startsWith('kỹ sư')))
  }
  assert.deepEqual(fates({}).sought,[])
})

test('what comes one after another lasts as long as was worked out', page, () => {
  for (const f of every) {
    const p = passage(f), all = lastly.sequence(p), list = all.filter(o => o.kind !== 'word'), sum = list.reduce((s,o) => s+o.long,0), kinds = list.map(o => o.kind)
    assert.ok(Math.abs(sum-p.seconds) < 1e-9 && list.every(o => o.long > 0),JSON.stringify(f))
    assert.deepEqual(list.filter(o => o.kind === 'picture').map(o => o.id),p.pictures)
    assert.equal(list.filter(o => ['ask','walk'].includes(o.kind) && o.id).length,+!!p.asker)
    assert.equal(kinds.indexOf('ask') > 0,p.first === 'asker')
    assert.deepEqual([kinds[0],...kinds.slice(-2)],['dark','walk','out'])
    // The last word between the wall and the card, if there is one, no longer than others wait for it.
    assert.deepEqual(all.slice(-3).map(o => o.kind),p.words.length ? ['walk','word','out'] : [kinds.at(-3),'walk','out'])
    assert.ok(all.every(o => o.kind !== 'word' || o.long > 4 && o.long < 20),JSON.stringify(all))
    // One who comes late has the wall, and nothing before it.
    assert.deepEqual(lastly.sequence(p,{late:true}).map(o => o.kind).filter(k => k !== 'word'),['dark','walk','out'])
  }
})

// He who goes through it, with nothing drawn: what he was shown and told.
function walker(facts, {late,mates = 0,at = null} = {}) {
  const heard = {}, said = [], shown = [], log = {over:0,ready:0,clear:0,walls:0,gone:0}
  globalThis.addEventListener = (type, f) => { heard[type] = f }
  globalThis.document ??= {}
  document.body = {classList:{toggle() {},remove() {}}}
  document.createElement = () => ({style:{},replaceChildren(o) { log.still = o ?? null }})
  const node = () => ({addEventListener() {},classList:{add() {}},querySelector:() => ({after() {}}),hidden:true})
  const screen = {root:node(),leave:node(),button:node(),show() {},dark(v) { log.dark = v },say(l) { if (l && l.text !== said.at(-1)) said.push(l.text) },skip() {},offer(on) { log.offer = on }}
  const p = passage(facts), motor = {position:{x:0,y:0,z:0},reset([x,y,z]) { Object.assign(this.position,{x,y,z}) }}
  const last = lastly.createLast({ctx:{},motor,lens:{},crew:{list:Array.from({length:1+mates},() => ({}))},squad:{id:1},ready() { log.ready++ },clear() { log.clear++ },over() { log.over++ }},
    {screenOf:() => screen,picture:id => { shown.push(id); return {style:{}} },wallOf() { log.walls++; const items = hang(p); return {items,people:stands(p,items),step() {},dispose() { log.gone++ }} }})
  const key = (type, code = 'Enter') => heard[type]({type,code,preventDefault() {},stopPropagation() {}})
  last.begin(facts,{late})
  // On foot along the wall, at the pace of one who looks, or standing `at`.
  const go = (until, dt = 1/30) => { let t = 0; while (last.on && t < until) { if (last.free && !at) { const m = motor.position; m.z -= 1.1*dt } last.tick(dt); t += dt } return t }
  return {last,log,said,shown,p,motor,go,key}
}
const PAST = every.filter((f,k) => k%25 === 0)
test('one who walks along it sees each picture and hears each question once, and then has done', page, () => {
  for (const f of PAST) {
    const w = walker(f), t = w.go(300), why = JSON.stringify(f)
    assert.ok(!w.last.on && t < 120,why+t)
    assert.deepEqual(w.shown,w.p.pictures,why)
    const names = Object.values(HANDS).map(h => h[1]), told = w.said.filter(t => names.includes(t)), last = w.p.words.map(l => l[1]).filter(Boolean)
    assert.deepEqual(w.said.filter(t => !names.includes(t)),[...w.p.asker ? [ASKS[w.p.asker.who][1]] : [],...last],why)
    // And it is written there who takes a picture down, of each once at the most.
    assert.ok(told.length && new Set(told).size === told.length && told.every(t => w.p.hands.some(h => HANDS[h][1] === t)),why+told)
    assert.deepEqual([w.log.over,w.log.ready,w.log.walls,w.last.free,w.last.hush],[1,1,1,false,false],why)
    w.last.reset()
    assert.deepEqual([w.log.gone,w.last.left,w.log.over],[1,0,1])
  }
})
test('alone one may stay; with others it is over in the end, for whoever stands still as well', page, () => {
  for (const f of PAST.slice(0,20)) {
    const alone = walker(f,{at:true}); alone.go(200); assert.ok(alone.last.on)
    const room = walker(f,{at:true,mates:4}), t = room.go(300)
    assert.ok(!room.last.on && t <= lastly.LIMIT+12,JSON.stringify(f)+t)
  }
})
test('the key held leaves out the film, and then the wall; a tap leaves out nothing', page, () => {
  const f = {end:'witness',family:'saved',boatmen:'lost',khoi:'free',bus:'on',folk:'lost'}, w = walker(f,{at:true})
  assert.ok(w.p.pictures.length && w.p.first === 'pictures',JSON.stringify(w.p.first))
  const hold = s => { w.key('keydown'); w.go(s); w.key('keyup') }
  w.go(4)
  hold(.3); w.go(.2)
  assert.equal(w.last.free,false)
  assert.ok(w.log.still)
  hold(.8)
  assert.equal(w.log.still,null,'the picture goes with it')
  assert.equal(w.last.step.kind,'walk')
  assert.equal(w.log.over,0)
  w.go(9)
  assert.ok(w.last.on)
  hold(1.5)
  assert.equal(w.last.step.kind,'word')
  hold(1.5)
  assert.equal(w.last.on,false)
  assert.equal(w.log.over,1)
  // From the wall it is on to the last word, and from that to the card.
  const v = walker({...f,lam:'alive'},{at:true})
  const press = () => { v.key('keydown'); v.go(.8); v.key('keyup') }
  v.go(4); press(); v.go(9); press()
  assert.equal(v.last.step.kind,'word')
  v.go(1); press(); v.go(1)
  assert.deepEqual([v.last.on,v.log.over],[false,1])
})
test('the last word is one for every way he may have fared', () => {
  assert.equal(ten.words,WORDS)
  for (const f of every) assert.equal(WORDS.filter(w => met(w.when,f)).length,1,JSON.stringify(f))
  for (const l of WORDS.flatMap(w => w.lines)) assert.ok(l[1].length <= 90 && (!l[0] || l[0] === 'Cắt' || TILES.includes(FACES[l[0]]?.[0])),l[0])
})
test('late, he has the wall alone; begun anew nothing of it is left', page, () => {
  const f = {end:'truth',family:'saved',boatmen:'saved',barge:'lost',khoi:'free',bus:'stay',folk:'saved',lam:'dead'}, w = walker(f,{late:true})
  w.go(300)
  assert.deepEqual(w.shown,[])
  const again = walker(f); again.go(5); again.last.reset()
  assert.deepEqual([again.last.on,again.log.over,again.last.left],[false,0,0])
  again.last.begin(f); again.go(300)
  assert.equal(again.log.walls,2)
})
test('no arms there, and no step in the dark', page, () => {
  const w = walker({end:'truth'}), press = () => ({x:1,y:1,walk:1,trigger:1,throw:1,jump:1})
  let input = press(); w.last.read(input)
  assert.deepEqual(input,{x:0,y:0,walk:0,trigger:0,throw:0,jump:0})
  while (!w.last.free) w.go(.1)
  input = press(); w.last.read(input)
  assert.deepEqual(input,{x:1,y:1,walk:1,trigger:0,throw:0,jump:0})
})

test('told to be still there is no music, whatever else is going on', () => {
  for (const film of [null,...MOODS]) assert.equal(moodOf({hush:true,film,done:true,lost:false}),null)
  assert.equal(moodOf({hush:false,film:'sorrow',done:true}),'sorrow')
})

test('what stands by the way hangs on the same as what is said of it', async () => {
  const [{three},{five},{seven},{eight}] = await Promise.all(['three','five','seven','eight'].map(n => import(`../src/soldier/story/${n}.js`)))
  const words = (chapter, facts) => chapter.beats.filter(b => met(b.when,facts)).flatMap(b => [...spoken(b.lines,facts),...(b.at ?? []).filter(([,l]) => met(l[2],facts)).map(([,l]) => l)]).map(l => l[1])
  const has = (chapter, part, facts) => words(chapter,facts).some(t => t.includes(part))
  for (const [chapter,key,sides,part] of [[three,'family',['saved','lost'],'dán kín từ bên trong'],[seven,'khoi',['free','hurt'],'ăm cái chăn']]) {
    assert.deepEqual([...sides,null].map(v => has(chapter,part,{[key]:v})),[true,false,false],part)
    for (const t of chapter.traces.filter(t => t.when)) assert.deepEqual([...sides,null].map(v => met(t.when,{[key]:v})),[true,false,false])
  }
  assert.deepEqual(['lost','saved',null].map(family => [has(five,'Em gái tôi',{family,boatmen:'saved',arms:'loose'}),has(five,'bà Sáu',{family,boatmen:'saved',arms:'loose'})]),[[true,false],[false,true],[false,true]])
  assert.deepEqual(['loose','sunk',null].map(arms => met(five.traces[0].when,{arms})),[true,false,false])
  // One of the three at the most, and none after the bombs went off.
  for (const f of every) assert.equal(['Tín từng','Hà từng','Nguyệt từng'].filter(part => has(eight,part,f)).length,+(f.bombs === 'clear' && ['power','radio'].includes(f.engineer)),JSON.stringify(f))
  for (const part of ['trạm đo','dán kín từ bên trong','ăm cái chăn','Em gái tôi','bà Sáu','Tín từng','Hà từng','Nguyệt từng','Mỗi tháng một cuộn']) {
    const said = [three,five,seven,eight].flatMap(c => c.beats).flatMap(b => [...b.lines ?? [],...(b.at ?? []).map(l => l[1])]).filter(l => l[1]?.includes(part))
    assert.ok(said.length && said.every(l => l[1].length <= 90),part)
  }
})

test('a picture no one has drawn yet is left out, and all else stays as long as it was', page, () => {
  for (const f of every) {
    const p = passage(f), q = lastly.drawnOnly(p,() => false), half = lastly.drawnOnly(p,id => id === p.pictures[0]), sum = lastly.sequence(q).filter(o => o.kind !== 'word').reduce((s,o) => s+o.long,0)
    assert.deepEqual([q.pictures,q.wall,q.asker,q.hands],[[],p.wall,p.asker,p.hands])
    assert.ok(Math.abs(sum-q.seconds) < 1e-9 && lastly.sequence(q).every(o => o.long > 0),JSON.stringify(f))
    assert.equal(lastly.sequence(q).find(o => o.kind === 'walk').long > 10,true)
    assert.deepEqual(half.pictures,p.pictures.slice(0,1))
  }
})
