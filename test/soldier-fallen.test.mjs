// Chapters 8 to 10 as those before them went: who is dead is not heard and not
// spoken of as living; what each riddle came to is felt in play, with a line
// that says why; and whatever is lost, the story comes to its end.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createDirector,seeded,spoken,unwiped} from '../src/soldier/story/director.js'
import {chapterOf} from '../src/soldier/story/chapters.js'
import {CANDLES} from '../src/soldier/story/dark.js'
import {posted} from '../src/soldier/story/posted.js'
import {ENOUGH,ending} from '../src/soldier/story/ten.js'

// Where one has to be now: where a beat has several places, at the next of them.
const standing = d => { const s = unwiped(d.beat,d.now)[0]; return s ? {x:s.on[0],z:s.on[1],y:s.on[2]} : d.place }
// One run by the director alone: the beats that came, all that was heard.
function play(number, facts, {seed = 1, dull = false, votes = {}} = {}) {
  const c = chapterOf(number), said = [], played = [], fights = [], calls = []
  const d = createDirector(c,{pick:b => ({x:b.on?.[0] ?? 0,y:b.on?.[2] ?? -19.2,z:b.on?.[1] ?? 0}),spot:() => ({position:[0,0,0],yaw:0}),fight:f => { calls.push(f) },won:() => true,cleared:() => true,held:() => true,taken:() => 1,progress:() => ({beaten:1,share:1}),boss:() => 1,quarry:() => ({share:1,caught:true}),saga:() => facts},seeded(seed))
  const roll = seeded(seed*7+3)
  for (let k = 0; k < 90000 && !d.now.done; k++) {
    const b = d.beat, p = standing(d)
    if (b && b !== played.at(-1)) { played.push(b); if (b.force) fights.push(b) }
    if (b?.kind === 'choose' && !Object.keys(d.now.votes).length) d.vote(0,votes[b.id] ?? b.options[Math.floor(roll()*b.options.length)].id)
    if (b?.kind === 'break') for (const id of [b.what].flat()) d.now.broken[id] = 1
    if (b?.kind === 'solve' && d.now.riddle && !d.now.riddle.done) { if (dull) d.now.riddle.misses = 3; else d.act(0,d.hint(0)) }
    d.step(.25,[{x:p?.x ?? 0,z:p?.z ?? 0,y:p?.y,down:false}])
    const l = d.now.line
    if (l) assert.equal(typeof l.text,'string','one line in another in '+number+': '+l.text)
    if (l && said.at(-1)?.[2] !== l.id) said.push([l.who,l.text,l.id])
  }
  assert.ok(d.now.done,'stuck in '+number+' at '+d.now.at+' '+d.beat?.kind)
  return {facts:d.now.facts,said,played,fights,calls,log:d.now.log,all:said.map(([who,text]) => who+': '+text).join('\n')}
}
const some = (roll, ...v) => v[Math.floor(roll()*v.length)]
// What may have been settled by the time chapter `n` begins.
function past(n, k) {
  const r = seeded(k*131+n), ha = r() < .3, f = {family:some(r,'saved','lost',null),barge:some(r,'saved','lost',null),boatmen:some(r,'saved','lost',null),book:some(r,'read','lost',null),brother:some(r,'friend','bound','dead',null),bombs:some(r,'clear','lost',null),engineer:some(r,'power','radio',null),
    safe:some(r,'open','shut',null),khoi:some(r,'hurt','free',null),folk:some(r,'saved','lost',null),tape:some(r,'kept','lost',null),proof:some(r,0,2,4,6)}
  if (f.folk) f.bus = f.folk === 'saved' ? 'stay' : some(r,'stay','on')
  Object.assign(f,ha ? {held:'ha',lam:'dead',ha:some(r,'alive','dead')} : {held:'lam',lam:some(r,'alive','dead')})
  if (n > 8) {
    Object.assign(f,{grid:some(r,'lit','dark',null),deal:some(r,'real','fake','refused')})
    if (f.grid === 'dark' && f.engineer) Object.assign(f,{fallen:f.engineer === 'power' ? 'tin' : ha ? 'nguyet' : 'ha',engineer:'dead'})
  }
  if (n > 9) Object.assign(f,{order:some(r,'got','lost',null),ally:some(r,'alone',...f.brother === 'friend' ? ['brother'] : [],...f.folk === 'saved' ? ['folk'] : [])})
  return f
}
// Who is gone in each case, and by what names he would speak.
const GONE = [[f => f.lam === 'dead',['Lâm']],[f => f.ha === 'dead',['Hà']],[f => f.brother === 'dead',['Em trai Vy']],[f => f.fallen === 'tin',['Kỹ sư điện']],[f => f.fallen === 'ha' || f.held === 'ha',['Kỹ sư Hà']],[f => f.fallen === 'nguyet',['Kỹ sư sóng']],
  [f => f.bombs === 'lost',['Bác ghi sổ']],[f => f.folk === 'lost',['Người trên xe','Bà con']],[f => f.boatmen === 'lost',['Người lái thuyền']],[f => f.family === 'lost',['Người mẹ']]]

test('whoever is dead is not heard in chapters 8 to 10, and no one speaks for those who were never saved', () => {
  const heard = new Set()
  for (const n of [8,9,10]) for (let k = 0; k < 90; k++) {
    const facts = past(n,k), run = play(n,facts,{seed:k+1,dull:k%3 === 1}), who = new Set(run.said.map(s => s[0])), why = n+' '+JSON.stringify(facts)
    for (const [is,names] of GONE) if (is(facts)) for (const name of names) assert.ok(!who.has(name),name+' '+why)
    for (const w of who) heard.add(w)
    for (const [,text] of run.said) assert.ok(text.length < 110,text)
    // One riddle in each, told of as won or lost.
    assert.deepEqual([run.played.filter(b => b.kind === 'solve').length,run.log.map(l => l.well)],[1,[k%3 !== 1]],why)
  }
  for (const w of ['Lâm','Hà','Em trai Vy','Kỹ sư điện','Kỹ sư Hà','Kỹ sư sóng','Bác ghi sổ','Người trên xe']) assert.ok(heard.has(w),w)
})
test('no one says more than three things in a row', () => {
  for (const n of [8,9,10]) for (let k = 0; k < 40; k++) {
    const {played,facts} = play(n,past(n,k),{seed:k+1})
    for (const b of played) { let last = null, row = 0; for (const [who,text] of spoken(b.lines,facts)) { row = text && who === last ? row+1 : 1; last = who; assert.ok(row <= 3,n+' '+text) } }
  }
})
test('the grid of chapter 8 lost: who held the switch dies at it, once, and nobody comes till it has been quiet', () => {
  for (const [facts,fallen,name] of [[{engineer:'power'},'tin','Kỹ sư điện'],[{engineer:'radio'},'ha','Kỹ sư Hà'],[{engineer:'radio',held:'ha',lam:'dead'},'nguyet','Kỹ sư sóng']]) {
    const lost = play(8,facts,{dull:true,votes:{deal:'refused'}}), won = play(8,facts,{votes:{deal:'refused'}})
    assert.deepEqual([lost.facts.grid,lost.facts.engineer,lost.facts.fallen],['dark','dead',fallen])
    assert.deepEqual([won.facts.grid,won.facts.engineer,won.facts.fallen],['lit',facts.engineer,undefined])
    const last = lost.said.findLastIndex(s => s[0] === name), after = lost.said.slice(last+1)
    assert.match(lost.said[last][1],/—$/)
    assert.equal(after[0][1],'')
    // The beat of it stands by itself, with no force; there is a way to go before the next fight.
    const k = lost.played.findIndex(b => b.when?.fallen === fallen)
    assert.ok(!lost.played[k].force && lost.played[k].lines.at(-1)[3].for >= 6 && lost.played[k+1].kind === 'go' && lost.played[k+1].rival)
    assert.match(won.all,new RegExp(name+': (Sáng cả|3,2|Điện chạy)'))
  }
  // With no engineer it costs no one.
  const none = play(8,{},{dull:true})
  assert.deepEqual([none.facts.engineer,none.facts.fallen],[undefined,undefined])
})
test('what the riddles before came to is felt in chapter 8, with a line that says why', () => {
  const run = (facts, seed = 1) => play(8,facts,{seed,votes:{deal:'refused'}}), gifts = r => r.played.map(b => b.gift?.id)
  // The ledger.
  assert.ok(gifts(run({book:'read'})).includes('eight-k') && /mặc cả/.test(run({book:'read'}).all) && !gifts(run({})).includes('eight-k'))
  for (let seed = 1; seed < 9; seed++) {
    // Those who come if he is heard; and one more of those who look for him before that.
    const waves = facts => run(facts,seed).fights.findLast(b => b.loud === 'on-ao' && b.save).force.waves, men = facts => run(facts,seed).played.filter(b => b.visit?.legs).map(b => b.size)
    assert.deepEqual([men({book:'lost'}),men({book:'read'}),men({})],[[6,6],[5,5],[5,5]])
    assert.equal(waves({book:'lost'}),waves({})+1)
    assert.equal(waves({book:'read'}),waves({}))
  }
  const told = facts => run(facts).played.some(b => spoken(b.lines,facts).some(l => /Toán Khôi gọi thêm tới rồi/.test(l[1])))
  assert.deepEqual([{book:'lost'},{book:'read'},{}].map(told),[true,false,false])
  // The island.
  const riddle = r => r.played.find(b => b.kind === 'solve')
  assert.ok(gifts(run({bombs:'clear'})).includes('eight-isle') && riddle(run({bombs:'clear'})).limit[0] > riddle(run({})).limit[0])
  assert.match(run({bombs:'lost'}).all,/bút chì của bác ấy/)
  assert.deepEqual(riddle(run({bombs:'lost'})).limit,riddle(run({})).limit)
  // Those of the bus: as many candles as are said, and a team less, beside the one at the doors.
  assert.equal(CANDLES.length,12)
  assert.deepEqual(['saved','lost',null].map(folk => run({folk}).played.find(b => b.place === 'goc-pho').patrol),[undefined,1,1])
  assert.match(run({folk:'lost',bus:'stay'}).all,/chỗ vệt đèn rọi tới/)
  // The safe.
  assert.match(run({safe:'open'}).all,/lên bản đồ/)
  assert.ok(!/bản đồ/.test(run({safe:'shut'}).all) && !/bản đồ/.test(run({}).all))
  const man = more => ({on:true,dead:false,safe:false,home:{},calm:true,known:0,march:{position:{x:1,z:2}},...more})
  assert.deepEqual(posted([man(),man({dead:true}),man({known:.5}),man({calm:false}),man({home:null}),man({on:false})]).length,1)
})
test('all riddles lost from chapter 8 on, the story is still played to its end, and with two or three lost it may still be believed', () => {
  // What is in hand at the start of chapter 8 with none, one of the three before lost.
  for (const before of [2,3,5,6]) for (const [dull8,dull9] of [[true,true],[true,false],[false,true],[false,false]]) {
    const a = play(8,{proof:before,engineer:'power'},{dull:dull8,votes:{deal:'refused'}}), b = play(9,a.facts,{dull:dull9}), c = play(10,b.facts,{votes:{colonel:'arrest',air:'all'}})
    assert.equal(c.facts.proof,before+(dull8 ? 0 : 1)+(dull9 ? 0 : 1))
    assert.equal(c.facts.end,c.facts.proof >= ENOUGH ? 'truth' : 'witness')
    assert.ok(ending(c.facts).rows.some(r => r.name === 'Vì sao'))
  }
})
