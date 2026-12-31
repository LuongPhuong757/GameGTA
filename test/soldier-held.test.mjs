// Whom Khôi holds (story/saga.js, `held`): Lâm, or, he having died by the
// player's own fire in chapter 2, engineer Hà. Chapters 3 to 10 with what was
// settled before one way and the other: who speaks, who is spoken of, that
// there is always something to do, and that the story can be ended.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createDirector,met,seeded,spoken,unwiped} from '../src/soldier/story/director.js'
import {HA,LAM} from '../src/soldier/story/saga.js'
import {chapterOf} from '../src/soldier/story/chapters.js'
import {ENDINGS,ending,fates} from '../src/soldier/story/ten.js'
import {five,isleScene} from '../src/soldier/story/five.js'
import {six} from '../src/soldier/story/six.js'

const name = who => new RegExp('(?<!\\p{L})'+who+'(?!\\p{L})','u')
const NAMED = {lam:name('Lâm'),ha:name('Hà'),nguyet:name('[Kk]ỹ sư sóng')}

// Where one has to be now: where a beat has several places, at the next of them.
const standing = d => { const s = unwiped(d.beat,d.now)[0]; return s ? {x:s.on[0],z:s.on[1],y:s.on[2]} : d.place }
// One run through a chapter: the beats played, and all that is said, asked or
// shown in them. `pick` 0 or 1: which option each time; `dull`: riddles fail.
export function play(number, facts, {seed = 1, pick = 0, dull = false, votes = {}} = {}) {
  const chapter = chapterOf(number), said = [], played = []
  const story = createDirector(chapter,{pick:b => ({x:b.on?.[0] ?? 0,y:-19.2,z:b.on?.[1] ?? 0}),spot:() => ({position:[0,0,0],yaw:0}),fight() {},won:() => true,cleared:() => true,held:() => true,progress:() => ({beaten:1,share:1}),boss:() => 1,quarry:() => ({share:1,caught:true}),saga:() => facts},seeded(seed))
  const say = lines => said.push(...spoken(lines,story.now.facts))
  for (let k = 0; k < 9000 && !story.now.done; k++) {
    const b = story.beat, p = standing(story)
    if (b && b !== played.at(-1)) {
      played.push(b)
      say(b.lines); say((b.at ?? []).map(a => a[1])); say((b.open ?? []).flatMap(o => o.lines))
      if (b.goal) said.push(['goal',b.goal])
      for (const o of b.options ?? []) said.push(['goal',o.title],['goal',o.text])
    }
    if (b?.kind === 'choose') story.vote(0,votes[b.id] ?? b.options[Math.min(pick,b.options.length-1)].id)
    if (b?.kind === 'break') for (const id of [b.what].flat()) story.now.broken[id] = 1
    if (b?.kind === 'solve') { if (dull) { if (story.now.riddle) story.now.riddle.misses = 3; if (b.fail) say(b.fail.lines.map(([w,t,when]) => [w,t,met(when,story.now.facts) ? undefined : {held:'-'}])) } else story.act(0,story.hint(0)) }
    story.step(.25,[{x:p?.x ?? 0,z:p?.z ?? 0,y:p?.y,down:false}])
  }
  return {facts:story.now.facts,said,played,done:story.now.done,at:story.now.at}
}
const pickOf = (roll, list) => list[Math.floor(roll()*list.length)]
// What a chapter may find settled, `n` of the many ways, and all of `held`.
function* pasts(number, held, n) {
  const roll = seeded(number*31+7), some = (...v) => pickOf(roll,[null,...v]), after = k => number > k
  for (let k = 0; k < n; k++) {
    const f = {family:some('saved','lost'),proof:pickOf(roll,[null,0,2,4,7]),route:some('river','road'),
      ...after(3) && {barge:some('saved','lost'),boatmen:some('saved','lost'),arms:some('sunk','loose')},...after(4) && {book:some('read','lost'),brother:some('friend','bound','dead')},
      ...after(5) && {bombs:some('clear','lost'),engineer:some('power','radio')},...after(6) && {khoi:some('hurt','free'),safe:some('open','shut')},
      ...after(7) && {folk:some('saved','lost'),tape:some('kept','lost')},...after(8) && {grid:some('lit','dark'),deal:some('real','fake','refused')},...after(9) && {ally:some('brother','boatmen','folk','alone')}}
    if (held === 'ha') Object.assign(f,{held,lam:'dead',...after(6) && {ha:['alive','dead',null][k%3]}})
    else Object.assign(f,held && {held},after(6) && {lam:['alive','dead',null][k%3]})
    yield [f,{seed:k+1,pick:k%2,dull:k%5 === 4}]
  }
}
const CHAPTERS = [3,4,5,6,7,8,9,10]

test('Lâm killed in chapter 2 is dead: he neither speaks, nor is held, looked for or carried off, in any chapter', () => {
  for (const n of CHAPTERS) for (const [facts,how] of pasts(n,'ha',72)) {
    const {said,played,done,facts:end} = play(n,facts,how), why = n+' '+JSON.stringify(facts)
    assert.ok(done && played.length > 5,'it runs to its end: '+why)
    assert.equal(end.lam,'dead',why)
    for (const [who,text] of said) {
      assert.notEqual(who,'Lâm',why)
      assert.ok(!/(cứu|tìm|đón|canh|trói cho|chở|băng cho|giữ) (kỹ sư )?Lâm(?!\p{L})|Lâm (bị|còn sống|ở trong|nhớ|mất máu)|anh kỹ sư(?! điện)|Cảm ơn anh, Lâm/iu.test(text),text+' '+why)
    }
  }
})
test('Hà, taken in his stead, is in the castle and nowhere else; on the island it is the engineer of the waves; after chapter 6 she speaks only if she lives', () => {
  let heard = 0, met_ = 0
  for (const n of CHAPTERS) for (const [facts,how] of pasts(n,'ha',72)) {
    const {said,played,facts:end} = play(n,facts,how), why = n+' '+JSON.stringify(facts), who = new Set(said.map(s => s[0])), all = said.map(s => s[1]).join('\n')
    // As one of the two on the island she is of the other story.
    assert.ok(!who.has('Kỹ sư Hà'),why)
    if (n < 6 || n > 6 && facts.ha !== 'alive') assert.ok(!who.has('Hà'),why)
    if (who.has('Hà') && n > 6) heard++
    if (n === 5) {
      assert.ok(!/kỹ sư Hà/i.test(all) && /kỹ sư sóng/i.test(all) && /Hà ở trong lâu đài/.test(all),why)
      assert.equal(who.has('Kỹ sư sóng'),end.engineer === 'radio',why)
    }
    if (n > 5 && who.has('Kỹ sư sóng')) assert.equal(facts.engineer,'radio')
    if (n === 6) {
      const from = said.findIndex(s => s[0] === 'Hà'), loose = played.find(b => b.scene === 'khoi')
      assert.ok(loose.place === 'ha' && from > said.findIndex(s => /Quan tài nhẹ/.test(s[1])),why)
      assert.ok(['alive','dead'].includes(end.ha) && (end.ha === 'alive') === (end.court === 'stay') && end.khoi === (end.ha === 'alive' ? 'free' : 'hurt'),why)
      assert.ok(/cô gái đọc tin/.test(all) && /bắn Lâm/.test(all),why)
    }
    // Dead she is only thought of.
    if (n > 6 && facts.ha !== 'alive') for (const [,text] of said) if (NAMED.ha.test(text)) { met_++; assert.ok(/bỏ cô ấy lại|cho Hà|Lâm, Hà/.test(text),text) }
  }
  assert.ok(heard > 20 && met_ > 5)
})
test('Lâm not shot: no Hà but the one on the island, no other in her place, no guilt; and `held` lam is as if nothing was said of it', () => {
  for (const n of CHAPTERS) for (const [facts,how] of pasts(n,null,60)) {
    const run = play(n,facts,how), why = n+' '+JSON.stringify(facts)
    assert.ok(run.done && run.played.length > 5,why)
    for (const [who,text] of run.said) {
      assert.ok(who !== 'Hà' && !NAMED.nguyet.test(who+' '+text),text+' '+why)
      assert.ok(!/bắn Lâm|đạn của tôi|Lâm chết vì|chết ở Venice/.test(text),text)
      if (who === 'Lâm') assert.ok(n === 6 || n > 6 && facts.lam === 'alive',text+' '+why)
    }
    assert.deepEqual(play(n,{...facts,held:'lam'},how).said,run.said,why)
  }
})
// Whoever is dead: which name says nothing more, and which words are only for
// one who lives.
const OUT = [['Lâm',f => f.lam === 'dead',4],['Hà',f => f.held === 'ha' && f.ha === 'dead',7],['Em trai Vy',f => f.brother === 'dead',5]]
test('no one who is dead says a word in the chapters after', () => {
  const heard = {}
  for (const held of ['ha',null]) for (const n of CHAPTERS) for (const [facts,how] of pasts(n,held,40)) {
    // Chapter 9 asks no one for help who is dead.
    if (facts.ally === 'brother' && facts.brother !== 'friend') facts.ally = 'alone'
    const who = new Set(play(n,facts,how).said.map(s => s[0]))
    for (const [name,dead,from] of OUT) if (n >= from && n !== (name === 'Lâm' ? 6 : 0)) dead(facts) ? assert.ok(!who.has(name),name+' '+n+' '+JSON.stringify(facts)) : who.has(name) && (heard[name] = 1)
  }
  assert.equal(Object.keys(heard).length,OUT.length,'and they do speak where they live')
})
test('every beat about the one held has its other half, and no line is for nobody', () => {
  for (const n of CHAPTERS) for (const b of chapterOf(n).beats.flatMap(b => b.wake ? [b,{when:b.when,lines:b.wake.lines}] : [b])) {
    const lines = [...b.lines ?? [],...(b.at ?? []).map(a => a[1]),...b.fail?.lines ?? []]
    for (const l of lines) assert.ok(l.length === 2 || l.length === 3 && typeof l[2] === 'object' || l.length === 4 && typeof l[2] === 'object' && Object.keys(l[3]).every(k => ['for','sets','early','low','hush'].includes(k)),l[1])
    // Where some lines are for one story only, the other has some as well.
    const is = (o, w) => (o[2]?.held ?? null) !== null && met({held:o[2].held},w)
    if (!b.when?.held && lines.length && lines.every(l => l[2]?.held)) for (const w of [{},{held:'ha'}]) assert.ok(lines.some(l => is(l,w)),n+' '+lines[0][1])
  }
  assert.ok(met(LAM,{}) && met(LAM,{held:'lam'}) && !met(LAM,{held:'ha'}) && met(HA,{held:'ha'}) && !met(HA,{}))
})
test('what Hà alive gives is what Lâm alive gave, and she dead gives nothing', () => {
  const beats = (n, facts, votes) => play(n,facts,{votes}).played
  const lam = {held:'lam',lam:'alive'}, alive = {held:'ha',lam:'dead',ha:'alive'}, dead = {...alive,ha:'dead'}, gone = {lam:'dead'}
  // The boat at the pier, and the way through the streets.
  const boat = f => beats(7,{...f,brother:'bound'}).some(b => b.place === 'ho')
  assert.deepEqual([lam,alive,dead,gone].map(boat),[true,true,false,false])
  // A false book in Lâm's hand: fewer come, and late.
  const few = f => beats(8,f,{deal:'fake'}).find(b => b.kind === 'fight' && b.when?.deal === 'fake').force.size
  assert.deepEqual([lam,alive,dead,gone].map(few),[4,4,5,5])
})
test('all four endings are come to either way, and their cards tell of Lâm and Hà as it went', () => {
  const ends = held => { const seen = new Set(); for (const proof of [0,7]) for (const colonel of ['arrest','kill']) for (const air of ['all','hide']) for (const ha of ['alive','dead']) { const run = play(10,{held,lam:'dead',...held === 'ha' && {ha},proof},{votes:{colonel,air}}); assert.ok(run.done); seen.add(run.facts.end) } return [...seen].sort() }
  assert.deepEqual(ends('ha'),Object.keys(ENDINGS).sort())
  assert.deepEqual(ends('lam'),Object.keys(ENDINGS).sort())
  for (const end of Object.keys(ENDINGS)) {
    const card = f => { const e = ending({end,proof:4,colonel:'arrest',...f}); return [e.text,...e.rows.map(r => r.name+': '+r.text)].join(' ').replaceAll(': Kỹ sư',': kỹ sư') }
    assert.match(card({held:'ha',lam:'dead',ha:'alive'}),/Về nhà: kỹ sư Hà.*Không về nữa: Lâm\./)
    assert.match(card({held:'ha',lam:'dead',ha:'dead'}),/Không về nữa: Lâm, kỹ sư Hà\./)
    assert.ok(name('Lâm').test(card({held:'ha',lam:'dead',ha:'alive'}).split('Về nhà')[0]),'whose fault it was')
    for (const f of [{lam:'alive'},{lam:'dead'},{held:'lam',lam:'alive',ha:'alive'}]) assert.ok(!NAMED.ha.test(card(f)) && !NAMED.lam.test(card(f).split(/Về nhà|Không về/)[0]))
  }
  assert.deepEqual(fates({held:'ha',lam:'dead'}).gone,['Lâm','kỹ sư Hà'])
})

// ---- who is seen ----------------------------------------------------------------
test('in the castle the one who is held is there, and the other is not', () => {
  const people = [six.friend,...six.friends], here = facts => { const {played} = play(6,facts); return people.filter(f => played.some(b => b.place === f.place)).map(f => f.place) }
  assert.deepEqual(here({}),['lam'])
  assert.deepEqual(here({held:'ha',lam:'dead'}),['ha'])
  // Hà, whom one knows from the island in the other story, looks the same.
  assert.equal(six.friends[0].seed,five.friend.seed)
  assert.ok(six.friends[0].seed%2 === 0 && six.friends[0].hurt === six.friend.hurt)
})
test('on the island the engineer of the waves sits where Hà would', () => {
  const env = {crew:{list:[],up:() => []},battle:{},wrecks:{},foes:{men:[]},motor:{position:{x:0,y:0,z:0}},arms:{},player:{},say() {}}, scene = isleScene(env), seen = facts => {
    const now = {at:1,places:{},facts,run:{rolls:{held:0}},broken:{},queue:[],said:0}
    scene.watch_.step = scene.rooms.step = () => {}
    scene.rooms.toward = () => null
    scene.step(.1,now,{beat:null,chapter:five})
    return Object.keys(now.places).sort()
  }
  assert.deepEqual(seen({}),['captives','ha','man','tin'])
  assert.deepEqual(seen({held:'ha'}),['captives','man','nguyet','tin'])
})
test('the clock of the beat before runs on in one that is `timed`, and who falls there has some of it again', () => {
  const beats = [{kind:'go',save:true,limit:100,place:'a',on:[0,0],within:2},{kind:'go',save:true,timed:40,place:'b',on:[50,0],within:2},{kind:'go',place:'c',on:[90,0],within:2}]
  const d = createDirector({beats},{pick:b => ({x:b.on[0],y:0,z:0}),spot:() => null,fight() {}}), him = {x:9,z:0,down:false}, two = [him,him]
  const run = s => { for (let k = 0; k < s*10; k++) d.step(.1,two) }
  run(50); him.x = 0; run(.2)
  assert.equal(d.now.at,1)
  assert.ok(Math.abs(d.now.limit-50) < 1)
  run(30); d.back(2)
  assert.equal(d.now.limit,40)
  him.x = 50; run(.2)
  assert.deepEqual([d.now.at,d.now.limit],[2,0])
})
