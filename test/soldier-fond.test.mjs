// Chapters 1 to 3: what hangs on their riddles, won and lost, and that it is so
// in the chapters after; and the people of the story as Vy tells of them, true
// whoever is dead by then.
import test from 'node:test'
import assert from 'node:assert/strict'
import {TEAM} from '../src/soldier/growth.js'
import {IDLE,createDirector,forceFor,lasts,spoken} from '../src/soldier/story/director.js'
import {one} from '../src/soldier/story/one.js'
import {two} from '../src/soldier/story/two.js'
import {three} from '../src/soldier/story/three.js'

const CHAPTERS = [one,two,three], ASKED = ['radio','locks','bomb']
// One run through a chapter: what is played, said and sent. `dull`: the riddle
// is got wrong; `down`: Lâm is shot at the riddle.
function play(chapter, facts = {}, {rolls = {}, pick = 0, dull = false, down = false, quiet = () => true, on = null} = {}) {
  // He hears out what is said before he does what is asked.
  const said = [], played = [], sent = [], still = () => !d.now.line && d.now.queue.every(l => l[2]?.hush)
  const d = createDirector(chapter,{pick:b => ({x:b.on?.[0] ?? 50*played.length,y:-19.2,z:b.on?.[1] ?? 0}),spot:() => ({position:[0,0,0],yaw:0}),fight:f => sent.push(f),won:still,cleared:still,progress:() => ({beaten:1,share:1}),quarry:() => ({share:1,caught:true}),quiet,saga:() => facts,run:() => ({seed:7,rolls})},() => .3)
  on?.(d)
  for (let k = 0; k < 9000 && !d.now.done; k++) {
    const b = d.beat, p = d.place
    if (b && b !== played.at(-1)) played.push(b)
    if (b?.kind === 'choose') d.vote(0,(b.options.find(o => o.id === 'on') ?? b.options[pick]).id)
    if (b?.kind === 'break') d.now.broken[b.what] = 1
    if (b?.kind === 'solve') { if (down) d.now.broken['lam-down'] = 1; else if (dull) d.now.riddle.misses = 3; else d.act(0,d.hint(0)) }
    d.step(.25,[{x:(p?.x ?? 0)+(still() ? 0 : 900),z:p?.z ?? 0,y:p?.y,down:false}])
    if (d.now.line && said.at(-1)?.id !== d.now.line.id) said.push({...d.now.line,at:d.now.at,beat:d.beat})
  }
  assert.ok(d.now.done,chapter.title+' stops at '+d.now.at)
  return {facts:d.now.facts,log:d.now.log,played,said,sent}
}
const ways = {1:[{found:0,away:0},{found:1,away:1}],2:[0,1].flatMap(road => [0,1,2].map(house => ({road,house}))),3:[0,1,2].map(k => ({raid:k,escape:k}))}
const beat = (run, place, kind) => run.played.find(b => b.place === place && b.kind === kind)
// The most of the enemy there may be about at once by a beat's own account.
const men = b => TEAM*((b.inTurn ? 1 : b.patrol ?? 0)+(b.sides?.length ?? 0))+(b.captors ? b.captors+1 : 0)+(b.bar?.n ?? 0)

test('each riddle is won or lost for good, told in few words, and the chapter comes to its end', () => {
  for (const [n,c] of CHAPTERS.entries()) {
    const all = c.beats.filter(b => b.kind === 'solve'), {stake} = all[0]
    assert.deepEqual(all.map(b => b.riddle),[ASKED[n]])
    assert.ok(stake.name.length <= 24 && stake.won.length <= 70 && stake.lost.length <= 70 && /^chương \d/.test(stake.later),stake.name)
    for (const rolls of ways[n+1]) for (const pick of [0,1]) for (const dull of [false,true]) {
      const run = play(c,{},{rolls,pick,dull})
      assert.deepEqual(run.log.map(l => l.well),[!dull],c.title)
      if (n === 0) assert.equal(run.facts.radio,dull ? 'lost' : 'heard')
      if (n === 1) assert.deepEqual([run.facts.canal,run.facts.route],dull ? ['shut','road'] : ['open',pick ? 'road' : 'river'])
      if (n === 2) assert.equal(run.facts.barge,dull ? 'lost' : 'saved')
    }
  }
})
test('Lâm shot at the canal: the riddle is neither won nor lost', () => {
  const run = play(two,{},{down:true})
  assert.deepEqual([run.log,run.facts.canal,run.facts.held],[[],undefined,'ha'])
})

test('chapter 1\'s radio: overheard, word comes sooner and a team less walks about; lost, an ambush and a team more', () => {
  for (const [c,rolls] of [...ways[2].map(r => [two,r]),...ways[3].map(r => [three,r])]) {
    const [as,heard,lost] = [undefined,'heard','lost'].map(radio => play(c,radio ? {radio} : {},{rolls}))
    assert.ok(heard.sent.length > 2 && heard.sent.every(f => f.early > 0) && [...as.sent,...lost.sent].every(f => !f.early),c.title)
    const walk = (run, all = true) => run.played.reduce((n,b) => n+(b.patrol ?? 0)+(all ? b.sides?.length ?? 0 : 0),0)
    assert.equal(walk(heard),walk(as)-1,c.title); assert.equal(walk(lost),walk(as)+1,c.title)
    if (c === two) assert.ok(beat(lost,'gate','go').sides && !beat(as,'gate','go').sides)
    // Never more at once than in the chapter as it is without all that.
    const most = run => Math.max(...run.played.map(men))
    assert.ok(most(heard) <= most(as) && most(lost) <= most(as),c.title)
    for (const [run,re] of [[heard,/nghe/],[lost,/đổi sóng/]]) assert.ok(run.said.some(l => re.test(l.text)) && !as.said.some(l => /Chúng đổi sóng/.test(l.text)),'and why')
  }
  assert.equal(forceFor({waves:1,shooters:1,skill:1,early:6}).early,6)
  assert.ok(!('early' in forceFor({waves:1,shooters:1,skill:1})))
})
test('the canal\'s gates jammed, they stand in the way into the marina; else it is as it was', () => {
  const entry = f => beat(play(three,f),'entry','go')
  assert.ok(entry({route:'road',canal:'shut'}).bar && !entry({route:'road',canal:'open'}).bar && !entry({}).bar)
  assert.deepEqual([{},{route:'river'},{route:'river',canal:'open'},{canal:'open'},{route:'road'},{route:'road',canal:'open'}].map(f => entry(f).patrol),[1,1,1,1,2,2])
  // One way in for whatever was settled.
  for (const route of [undefined,'river','road']) for (const canal of [undefined,'open','shut']) for (const radio of [undefined,'heard','lost']) assert.equal(play(three,{route,canal,radio}).played.filter(b => b.place === 'entry').length,1)
})

test('what is said on the way waits till no one is after them', () => {
  const calm = play(two,{},{rolls:{road:1,house:0}}), never = play(two,{},{rolls:{road:1,house:0},quiet:() => false}), told = run => run.said.filter(l => /cà phê anh ấy pha|Thầy Khôi túm/.test(l.text)).length
  assert.equal(told(calm),2)
  // Not on the way, then; but in the next beat of talk, and not lost.
  const talks = k => two.beats[k].kind === 'talk', late = never.said.filter(l => /cà phê anh ấy pha|Thầy Khôi túm/.test(l.text))
  assert.ok(late.length === 2 && late.every(l => talks(l.at)))
})

// What tells the story, whoever says it: a clue, a name, a day that is past.
const STORY = /khí độc|tin giả|tờ tin|bản tin|cuốn sổ|số đo là|nhà nước|đêm lụt|sáu giờ|số bảy|tắt đèn|để đèn|chim về tổ|thủng một lỗ|khẩu súng lục|xấp giấy|thầy|bánh mì|Kền|Vạc|Nhạn|Khôi|thằng Út|em tôi|kỹ sư (Lâm|Hà)|đuổi tám triệu|Tổ tôi/i
const about = b => !!b && b.kind !== 'talk' && b.kind !== 'boss' && !!(b.force || b.captors || b.groups || b.patrol || b.sides || b.bar || b.visit)
test('chapters 1 to 3: while men are after the squad only what helps just then is said; the story waits for a quiet moment, and all of it is told', () => {
  for (const [n,c] of CHAPTERS.entries()) for (const facts of [{},{held:'ha',lam:'dead'},{family:'saved',held:'lam',route:'road',canal:'open'}]) for (const rolls of ways[n+1]) for (const pick of [0,1]) for (const dull of [false,true]) {
    let d = null
    // They are after him from the first moment of every beat that has any of them.
    const calm = play(c,facts,{rolls,pick,dull}), hunted = play(c,facts,{rolls,pick,dull,quiet:() => !about(d?.beat),on:it => { d = it }})
    for (const l of hunted.said) if (about(l.beat)) assert.ok(!STORY.test(l.text) && l.text.length < 110,c.title+': '+l.text)
    const words = run => [...new Set(run.said.map(l => l.text).filter(Boolean))].sort()
    assert.deepEqual(words(hunted),words(calm))
  }
})
test('a line that waits gives way to what helps now, keeps nothing up, survives a fall, and is told in the next talk at the latest', () => {
  const tale = (who, text) => [who,text,null,{hush:true}], beats = [{kind:'go',save:true,place:'a',lines:[tale('Cắt','clue'),['Vy','left!']]},{kind:'fight',save:true,cut:true,force:{waves:1,shooters:1,skill:1},lines:[['Vy','down!']]},{kind:'talk',lines:[['Vy','well']]}]
  const run = quiet => {
    const said = [], d = createDirector({beats},{pick:() => ({x:9,y:0,z:0}),spot:() => ({}),fight() {},won:() => d.now.clock > 9,progress:() => ({beaten:0,share:0}),quiet:() => quiet(d)})
    let fell = false
    for (let k = 0; k < 900 && !d.now.done; k++) {
      d.step(.1,[{x:d.now.clock > 5 ? 9 : 90,z:0}])
      if (d.now.at === 1 && d.now.clock > 4 && !fell) { fell = true; d.back(1) }
      if (d.now.line && said.at(-1)?.id !== d.now.line.id) said.push({...d.now.line,at:d.now.at,clock:d.now.clock})
    }
    return said
  }
  assert.deepEqual(run(() => true).map(l => l.at+l.text),['0left!','0clue','1down!','2well'])
  assert.deepEqual(run(d => d.now.at !== 1 && d.now.clock > 3 && d.now.at > 0).map(l => l.at+l.text),['0left!','1down!','2well','2clue'])
  const never = run(() => false)
  assert.deepEqual(never.map(l => l.at+l.text),['0left!','1down!','2well','2clue'])
  assert.ok(never.at(-1).clock >= IDLE && never.at(-1).clock < IDLE+1)
})
test('nobody listens for much more than twenty seconds before he can do something again', () => {
  for (const [n,c] of CHAPTERS.entries()) for (const facts of [{},{held:'ha',lam:'dead'},{held:'lam',route:'road',canal:'open'}]) for (const rolls of ways[n+1]) for (const pick of [0,1]) for (const dull of [false,true]) {
    let long = 0
    for (const b of play(c,facts,{rolls,pick,dull}).played) {
      if (b.kind !== 'talk') { long = 0; continue }
      long += spoken(b.lines,facts).reduce((n,l) => n+lasts(...l),0)
      // But for Kền on his knees, and Lâm dead: there nothing is to be done.
      if (!b.rival && !/sorrow/.test(b.mood ?? '') && b.loud !== 'lam-down') assert.ok(long < 25,c.title+' '+long.toFixed(0)+' s: '+b.lines[0][1])
    }
  }
})

test('his last words wait till the shooting is over, but not for ever', () => {
  const words = quiet => { const d = createDirector({beats:[{kind:'talk',hush:true,lines:[['Lâm','x']]},{kind:'talk',lines:[['Vy','y']]}]},{quiet:() => quiet(d)}); let t = 0; while (d.now.line?.who !== 'Lâm' && t < 90) { d.step(.1,[{x:0,z:0}]); t += .1 } return t }
  assert.ok(words(() => true) < .3)
  const t = words(d => d.now.clock > 12); assert.ok(t > 12 && t < 12.5)
  const most = words(() => false); assert.ok(most > 39 && most < 41)
})

// ---- the people ---------------------------------------------------------------------
test('told of before they are met: the seven, six o\'clock, the brother and his roof, the coffee, the tune', () => {
  for (const rolls of ways[1]) for (const pick of [0,1]) {
    const {said} = play(one,{},{rolls,pick}), at = re => said.findIndex(l => re.test(l.text)), order = [/số bảy nào cũng gạch hai gạch/i,/lúc sáu giờ/,/"Ăn sáng chưa\?"/,/thằng Út/,/Là Lâm,/]
    const found = order.map(at)
    assert.ok(found.every((k,n) => k >= 0 && k > (found[n-1] ?? -1)),found.join())
    assert.equal(said.findIndex(l => /Lâm/.test(l.text)),found.at(-1),'no name before she knows the voice')
  }
  const {said} = play(two), at = re => said.findIndex(l => re.test(l.text))
  assert.ok(at(/cà phê anh ấy pha/) < said.findIndex(l => l.who === 'Lâm') && at(/không gọi được cho Vy.*Ăn sáng chưa/) > 0)
  assert.ok(play(three).played.some(b => b.tune === 'vy'))
})
test('of the brother nothing hints before chapter 4 at where he is', () => {
  for (const c of CHAPTERS) for (const facts of [{},{held:'ha',lam:'dead'}]) for (const {who,text} of play(c,facts).said) {
    assert.notEqual(who,'Em trai Vy')
    if (/Út|em tôi|em trai/.test(text)) assert.ok(who === 'Vy' && !/lính|súng|đánh thuê|chúng/i.test(text),text)
  }
})
test('Lâm dead: he is silent, one thing is left of him, then quiet; the next morning at six nobody rings', () => {
  for (const mute of [false,true]) {
    const all = two.beats.find(b => b.kind === 'talk' && (mute ? b.loud : b.unless) === 'lam-mute').lines
    assert.equal(all.filter(([who]) => who === 'Lâm').length,mute ? 0 : 2)
    assert.ok(all.some(([,text]) => /[Ss]áu giờ/.test(text)))
    assert.ok(all.at(-1)[0] === null && all.at(-1)[3].for >= 6,'nothing is asked of him for a while')
  }
  const dead = {held:'ha',lam:'dead'}, run = play(three,dead), alive = play(three)
  assert.match(run.said[0].text,/Sáu giờ/); assert.ok(run.said[1].who === null && run.said[1].at === run.said[0].at)
  // She does not chat with who shot him, nor is he waited for.
  assert.ok(!run.said.some(l => /cà phê/.test(l.text)) && !alive.said.some(l => l.who === 'Lâm'))
  assert.match(run.said.at(-1).text,/anh gọi tôi đi/)
})
test('the six: one of them has a name before the riddle, and when they are lost it is quiet before the next order', () => {
  const lost = play(three,{},{dull:true}), saved = play(three), named = run => run.said.findIndex(l => /ông cụ lái đò/i.test(l.text))
  for (const run of [lost,saved]) assert.ok(named(run) >= 0 && run.said[named(run)].at < three.beats.findIndex(b => b.kind === 'solve'))
  assert.ok(!lost.said.some(l => l.who === 'Ông cụ lái đò') && saved.said.some(l => l.who === 'Ông cụ lái đò'))
  const b = lost.played[lost.played.findIndex(b => b.kind === 'solve')+1]
  assert.ok(b.kind === 'talk' && spoken(b.lines,{}).filter(([who,,how]) => who === null && how.for >= 4).length === 2)
})
