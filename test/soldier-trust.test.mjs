// What lies between Vy and him (story/saga.js, `trust`), the vote about her
// microphone in chapter 9, and what comes of both: over every mixture of what
// can have been settled before.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createDirector,lasts,met,spoken,unwiped} from '../src/soldier/story/director.js'
import {HA,brought,recall,remember,trust} from '../src/soldier/story/saga.js'
import {eight} from '../src/soldier/story/eight.js'
import {seven} from '../src/soldier/story/seven.js'
import {nine} from '../src/soldier/story/nine.js'
import {ending,fates,ten} from '../src/soldier/story/ten.js'
import {due} from '../src/soldier/story/climb.js'
import {WORDS,passage} from '../src/soldier/story/passage.js'
import {recapOf} from '../src/soldier/story/recap.js'
import {FACES} from '../src/soldier/faces.js'
import {toneOf} from '../src/soldier/mood.js'

const OF = {family:['saved','lost'],boatmen:['saved','lost'],held:['lam','ha'],brother:['friend','bound','dead'],court:['stay','go'],bus:['stay','on'],deal:['real','fake','refused'],mic:['on','off']}
const all = Object.entries(OF).reduce((list,[k,v]) => list.flatMap(f => v.map(x => ({...f,[k]:x}))),[{}])
const why = JSON.stringify

/* A chapter played by a squad of so many who do all that is asked: the beats, and
   what is said, in order. `votes` {id: choice} or {id: [each one's]}. */
function play(chapter, facts, {votes = {}, many = 1, solve = true, rolls = {}} = {}) {
  const said = [], played = [], d = createDirector(chapter,{pick:b => ({x:b.on?.[0] ?? 0,y:b.on?.[2] ?? 0,z:b.on?.[1] ?? 0}),fight() {},won:() => true,cleared:() => true,held:() => true,taken:() => 1,progress:() => ({beaten:9,share:1}),boss:() => 1,quiet:() => true,
    quarry:() => ({share:1,caught:true}),saga:() => facts,run:of => of ?? {seed:5,rolls},spot:() => ({position:[0,0,0],yaw:0})})
  let last = 0
  for (let k = 0; k < 9000 && !d.now.done; k++) {
    const b = d.beat, next = unwiped(b,d.now)[0]?.on, p = next ? {x:next[0],y:next[2],z:next[1]} : d.place
    if (b && b !== played.at(-1)) played.push(b)
    if (b?.kind === 'choose') for (let n = 0; n < many; n++) d.vote(n,[votes[b.id] ?? b.options[0].id].flat()[n%[votes[b.id]].flat().length] ?? b.options[0].id)
    if (b?.kind === 'solve') { if (solve) d.act(0,d.hint()); else d.now.riddle.misses = 9 }
    if (b?.kind === 'break') for (const id of [b.what].flat()) d.now.broken[id] = 1
    d.step(.5,Array.from({length:many},(_,id) => ({id,x:p?.x ?? 0,y:p?.y ?? 0,z:p?.z ?? 0,down:false})))
    if (d.now.line && d.now.line.id !== last) { last = d.now.line.id; if (d.now.line.who) said.push([d.now.line.who,d.now.line.text,d.now.at]) }
  }
  assert.ok(d.now.done,'stuck at '+d.now.at+' '+why(facts))
  return {facts:d.now.facts,said,played,all:said.map(s => s[0]+': '+s[1]).join('\n'),now:d.now}
}

test('trust is worked out from what he chose, and never from a riddle he lost', () => {
  assert.equal(trust({}),null)
  assert.equal(trust({book:'lost',bombs:'lost',tape:'lost',folk:'lost',grid:'dark',nhan:'lost',barge:'lost',proof:0}),null)
  const rows = [['near',{family:'saved'}],['near',{family:'lost'}],['wary',{family:'lost',boatmen:'lost'}],['wary',{held:'ha'}],['wary',{brother:'dead'}],['near',{brother:'bound'}],['gone',{brother:'dead',bus:'on'}],
    ['gone',{held:'ha',court:'go',bus:'on'}],['gone',{family:'lost',boatmen:'lost',court:'go',bus:'on'}],['wary',{family:'lost',court:'go',bus:'on'}],['gone',{held:'ha',brother:'dead'}],
    // Everything given up for her makes up for two, and never for what is still to come, nor for her brother.
    ['wary',{brother:'dead',deal:'real'}],['wary',{held:'ha',brother:'dead',deal:'real'}],['near',{deal:'real'}],['wary',{deal:'real',mic:'off'}],['wary',{deal:'fake',mic:'off'}],['near',{mic:'on'}],['gone',{held:'ha',mic:'off'}]]
  for (const [want,f] of rows) assert.equal(trust(f),want,why(f))
  for (const f of all) {
    const t = trust(f), rank = ['near','wary','gone']
    assert.ok(rank.includes(t))
    assert.equal(trust({...f,book:'lost',tape:'lost',grid:'dark',folk:'lost',safe:'shut'}),t)
    // Never worse for having done what costs less.
    for (const [k,better] of [['family','saved'],['boatmen','saved'],['held','lam'],['brother','friend'],['court','stay'],['bus','stay'],['mic','on'],['deal','real']]) assert.ok(rank.indexOf(trust({...f,[k]:better})) <= rank.indexOf(t),why(f)+k)
  }
  // There are players in each, and enough of them.
  const share = t => all.filter(f => trust(f) === t).length/all.length
  for (const t of ['near','wary','gone']) assert.ok(share(t) > .09,t+' '+share(t))
})

test('it is worked out anew as each chapter begins, and what an earlier one kept of it is not believed', () => {
  const kept = new Map(), was = globalThis.localStorage
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k => kept.get(k) ?? null,setItem:(k,v) => kept.set(k,v),removeItem:k => kept.delete(k)}})
  try {
    remember(8,{family:'lost',held:'ha',trust:'near'})
    assert.deepEqual(brought(9),{family:'lost',held:'ha',trust:'wary'})
    assert.equal(recall(8).trust,'near')
    remember(9,{...brought(9),mic:'off'})
    assert.equal(brought(10).trust,'gone')
    assert.deepEqual(brought(4),{})
    remember(6,{radio:'heard',trust:'gone'})
    assert.deepEqual(brought(7),{radio:'heard'})
  } finally { Object.defineProperty(globalThis,'localStorage',{configurable:true,value:was}) }
})

test('chapter 8: one tape for each kind of trust', () => {
  for (const f of all) for (const t of [trust(f),null]) {
    const tape = eight.beats.find(b => b.place === 'radio' && b.kind === 'use').at.map(a => a[1]).filter(l => l[0] === 'Vy (băng ghi)' && met(l[2],{...f,trust:t}))
    assert.equal(tape.length,1,why(f))
    assert.equal(/Tôi biết anh sẽ đến/.test(tape[0][1]),!['wary','gone'].includes(t) || f.deal === 'real',why(f))
  }
})

const at = nine.beats.findIndex(b => b.id === 'mic'), MICS = nine.beats.filter(b => b.place === 'mic')
test('chapter 9: the vote about the microphone is there for all, and before it nobody hears more than another', () => {
  assert.ok(at > nine.raid && nine.beats[at].options.length === 2)
  const heard = new Map()
  for (const nhan of ['home','lost',null]) for (const t of ['near','wary','gone',null]) for (const held of ['lam','ha',null]) for (const brother of ['friend','dead',null]) for (const mic of ['on','off']) for (const end of [0,1]) {
    const facts = Object.fromEntries(Object.entries({nhan,trust:t,held,brother}).filter(([,v]) => v)), r = play(nine,facts,{votes:{mic},rolls:{end}})
    assert.equal(r.facts.mic,mic)
    const k = r.played.indexOf(nine.beats[at]), before = r.said.filter(s => s[2] === at-1 || s[2] === at-2).map(s => s.join()).join('\n')
    assert.ok(k > 0)
    heard.set(nhan,(heard.get(nhan) ?? new Set()).add(before))
    // One thing against her that he sees or is told, and it is one.
    assert.equal(/Nhạn,/.test(before),nhan === 'home')
    assert.equal(/chữ Vy/.test(before),nhan !== 'home')
    const does = r.played.filter(b => b.kind === 'use' && b.place === 'mic')
    assert.equal(does.length,mic === 'off' ? 1 : 0)
    assert.equal(/tôi—/.test(r.all),mic === 'off')
    assert.equal(/Muốn lừa tôi thì đã giấu/.test(r.all),mic === 'on')
    // The way on is the same, whichever it was.
    assert.ok(r.said.some(s => /ngọn tháp/.test(s[1])))
  }
  for (const [nhan,set] of heard) assert.equal(set.size,1,nhan)
  // Neither side is called the right one, on either both are told what it may cost.
  for (const o of nine.beats[at].options) assert.match(o.text,/Nếu sai/)
})
test('the microphone: a line broken off in a word, and silence after it', () => {
  const k = nine.beats.findIndex(b => b.kind === 'use' && b.place === 'mic'), [,line] = nine.beats[k].at[0], after = nine.beats[k+1]
  assert.match(line[1],/—$/)
  assert.ok(lasts(...line) > 1)
  assert.ok(after.lines.every(l => !l[0]) && after.lines[0][3].for >= 3)
  assert.equal(toneOf(after,9),'still')
  for (const b of MICS) assert.ok(b.kind === 'talk' ? !b.save : b.save,'a start to come back to')
})
test('a squad votes on it as on all else, and who comes in the middle is not waited for and is told', () => {
  for (const [votes,want] of [[['on','off','off'],'off'],[['on','on','off'],'on'],[['off','off','off','off','on'],'off']]) assert.equal(play(nine,{},{votes:{mic:votes},many:votes.length}).facts.mic,want)
  const d = createDirector(nine,{pick:b => ({x:b.on[0],y:0,z:b.on[1]}),fight() {},progress:() => ({beaten:9,share:1}),won:() => true,held:() => true,quiet:() => true,saga:() => ({}),run:of => of ?? {seed:5,rolls:{end:0}},spot:() => ({position:[0,0,0],yaw:0})})
  const [x,z] = nine.beats[at].on, one = {id:0,x,z,y:0,down:false}, two = {...one,id:1,fresh:true}
  d.now.save = {at,spot:{position:[x,0,z],yaw:0},facts:{ally:'alone',wing:'fuel'}}
  d.back(2,false)
  d.step(.1,[one,two])
  assert.equal(d.beat.id,'mic')
  d.vote(0,'off')
  for (let k = 0; k < 40; k++) d.step(.1,[one,two])
  assert.equal(d.now.facts.mic,'off')
  // The other machine draws the same from what it is sent.
  const other = createDirector(nine,{pick:b => ({x:b.on[0],y:0,z:b.on[1]}),fight() {},saga:() => ({}),run:of => of ?? {seed:5,rolls:{end:0}},spot:() => null})
  other.follow(JSON.parse(why(d.snapshot())))
  assert.deepEqual([other.beat.kind,other.beat.place,other.now.facts.mic],['use','mic','off'])
  const told = f => recapOf({facts:f},{goal:'x'},{number:9})
  assert.ok(told({order:'got',mic:'off'}).some(l => /Đã tắt micro/.test(l)) && told({order:'got',mic:'on'}).some(l => /Đã để micro/.test(l)))
  assert.ok(!told({order:'got'}).some(l => /micro/.test(l)))
})

test('chapter 10 begins with what came of the microphone; of who has not been asked it says nothing', () => {
  const start = (facts) => play(ten,facts,{votes:{colonel:'kill',air:'all'}})
  const on = start({mic:'on',trust:'near'}), off = start({mic:'off',trust:'wary'}), none = start({})
  assert.match(on.said[0].join(),/đừng mở cửa.*nhà đâ—/)
  assert.match(off.said[0].join(),/^Đài Hoàn Cầu/)
  assert.match(none.said[0].join(),/^Vy,(Cắt, họ|Họ) trói tôi/)
  assert.ok(!/micro/.test(none.all))
  // She has said it herself where she was let speak; else it is told why she asked to.
  assert.ok(!/được cầm micro/.test(on.all) && /May mà tôi không tắt/.test(on.all))
  assert.equal(off.all.match(/được cầm micro/g).length,1)
  assert.deepEqual([fates({mic:'off'}).sought,fates({mic:'on'}).sought,fates({}).sought],[['người ở cả một dãy nhà'],[],[]])
})

const REASONS = [/lúc tôi đang xin anh đừng bắn/,/Tôi đã dặn anh cẩn thận/,/Anh tắt\.$/m,/Anh bỏ Lâm nằm đó/]
test('chapter 10 over every mixture: trust, the last vote, the ending, the card and the last word agree', () => {
  const ends = new Map(), reasons = new Set()
  for (const f of all) for (const air of ['all','hide']) for (const reach of ['far','near']) {
    const facts = {...f,trust:trust(f),proof:reach === 'far' ? 8 : 0,signal:undefined,lam:f.held === 'ha' || f.court === 'go' ? 'dead' : 'alive',...f.held === 'ha' && {ha:f.court === 'go' ? 'dead' : 'alive'},nhan:'home',engineer:'power'}
    delete facts.signal
    const r = play(ten,facts,{votes:{colonel:'spare',air}}), gone = facts.trust === 'gone', n = why({...f,air,reach})
    assert.equal(r.facts.reach,reach,n)
    const against = gone && air === 'hide', given = REASONS.map((x,k) => x.test(r.all) ? k : -1).filter(k => k >= 0)
    assert.equal(given.length,against ? 1 : 0,n+given)
    if (against) {
      const k = given[0]
      reasons.add(k)
      assert.ok([f.brother === 'dead',f.held === 'ha',f.mic === 'off',f.court === 'go'][k],n)
      // The one that weighs most.
      if (f.brother === 'dead') assert.equal(k,0,n)
    }
    assert.equal(/Tên đầu tiên: Cắt/.test(r.all),against,n)
    assert.equal(/chối được nữa\. Cả anh/.test(r.all),against && reach === 'far',n)
    if (reach === 'far') assert.equal(r.all.match(/Cả nước (đang nghe|nghe thấy rồi)/g)?.length,1,n)
    assert.equal(/Hoàn Cầu đã nói dối/.test(r.all),air === 'hide' && !gone,n)
    assert.equal(/Tôi định đọc, dù anh bảo không/.test(r.all),air === 'all' && gone,n)
    assert.equal(/Đừng nói gì cả/.test(r.all),gone || f.brother === 'dead' && f.deal !== 'real',n)
    assert.equal(r.played.filter(b => b.kind === 'use').length,1,'she is freed once')
    const want = reach === 'near' ? 'witness' : against || air === 'all' ? 'truth' : 'heroes'
    assert.equal(r.facts.end,want,n)
    assert.equal(due({...r.facts,end:undefined}),want,'those who come set out before it is said')
    ends.set(want+facts.trust+air,1)
    const card = ending(r.facts)
    assert.equal(/Vy đọc cả trang cuối/.test(card.text),against && reach === 'far',n)
    // The last word, after the wall.
    const last = passage(r.facts).words
    assert.equal(WORDS.filter(w => met(w.when,r.facts)).length,1,n)
    assert.equal(last.some(l => /cà phê|cũng chưa|tôi ăn được/.test(l[1]) && l[0] === 'Vy'),!against && f.brother !== 'dead',n)
  }
  assert.deepEqual([...reasons].sort(),[0,1,2,3],'each of the four is somebody\'s')
  for (const key of ['heroesnearhide','heroeswaryhide','truthnearall','truthwaryall','truthgoneall','truthgonehide']) assert.ok(ends.has(key),key)
  assert.ok(![...ends.keys()].some(k => k.startsWith('heroesgone')))
})
test('Khôi arrested: the page is not asked about, whoever Vy is to him, for he will tell of it himself', () => {
  for (const f of all.slice(0,40)) {
    const r = play(ten,{...f,trust:trust(f),proof:8,lam:'alive',nhan:'home',engineer:'power'},{votes:{colonel:'arrest',air:'hide'}})
    assert.deepEqual([r.played.filter(b => b.kind === 'choose').map(b => b.id),r.facts.air,r.facts.end],[['colonel'],'all','truth'],why(f))
    assert.ok(!/Tên đầu tiên: Cắt/.test(r.all) && /Đọc hết/.test(r.all))
  }
})
test('whoever begins in the middle of it all is told what he always was', () => {
  const rolls = {lawn:0,cell:0,way:0,bomb:0}
  for (const air of ['all','hide']) for (const held of [null,'ha']) {
    const none = play(ten,held ? {held,proof:8} : {proof:8},{votes:{colonel:'spare',air},rolls}), near = play(ten,{...held && {held},proof:8,trust:'near'},{votes:{colonel:'spare',air},rolls})
    assert.equal(none.all,near.all)
    assert.equal(none.facts.end,air === 'all' ? 'truth' : 'heroes')
  }
})
test('all of it is short, by people with a face, and in plain words of the north', () => {
  const lines = [...MICS,...nine.beats.filter(b => b.when?.mic),...ten.beats.filter(b => b.when?.mic || b.when?.trust === 'gone')].flatMap(b => [...b.lines ?? [],...(b.at ?? []).map(a => a[1])]).filter(l => l[0])
  assert.ok(lines.length > 25)
  for (const [who,text] of lines) assert.ok(text.length <= 90 && (who === 'Cắt' || FACES[who]),text.length+text)
  assert.deepEqual(spoken(ten.beats.find(b => b.kind === 'use' && b.when.trust === 'gone').lines,HA)[0],['Vy','Cởi dây đi. Đừng nói gì cả.'])
})

test('her brother shot, she forgives nothing: on no tape, and not over coffee, whatever he gave for her', () => {
  const tape = brother => seven.beats.find(b => b.kind === 'use' && b.when?.bus === 'stay' && b.at).at.map(a => a[1]).filter(l => met(l[2],{brother})).map(l => l[1])
  for (const b of ['friend','bound','dead',undefined]) { const said = tape(b); assert.equal(said.length,1); assert.equal(/không giận/.test(said[0]),b !== 'dead') }
  for (const end of ['truth','heroes','witness','silence']) for (const t of ['near','wary','gone']) for (const air of ['all','hide']) for (const held of ['lam','ha']) for (const alive of ['alive','dead']) {
    const words = passage({end,trust:t,air,held,lam:held === 'ha' ? 'dead' : alive,ha:held === 'ha' ? alive : undefined,brother:'dead'}).words
    assert.match(words.at(-1)[1],end === 'silence' ? /Tôi đi chuyến sau/ : /Tôi ngồi lại đây/)
  }
  assert.match(ending({end:'silence',brother:'dead',trust:'wary'}).text,/mỗi người một chuyến thuyền/)
})
test('of the engineer and the mast one thing is said, and it is the right one', () => {
  for (const signal of ['weak','strong']) { const facts = {engineer:'radio',signal}, said = []
    for (const b of ten.beats) if (b.kind === 'talk' && b.when?.engineer === 'radio' && met(b.when,facts)) { said.push(b.lines[0][1]); Object.assign(facts,b.facts) }
    assert.equal(said.length,1); assert.match(said[0],signal === 'weak' ? /Bỏ cột đó đi/ : /bộ khuếch đại/); assert.equal(facts.signal,'strong') }
})
