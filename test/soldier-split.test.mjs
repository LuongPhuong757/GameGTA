// The sheet of a riddle in pieces, for three and more (src/soldier/riddle/
// split.js, roles.js): together the pieces say what the sheet says, each is in
// somebody's hands at any time, and nobody has it all while others could help.
import test from 'node:test'
import assert from 'node:assert/strict'
import {RIDDLES} from '../src/soldier/riddle/index.js'
import {FACES,cut} from '../src/soldier/riddle/faces.js'
import {HOLDERS,MORE,deal,page,pieces} from '../src/soldier/riddle/split.js'
import {PANEL,appoint,part} from '../src/soldier/riddle/roles.js'
import {looks} from '../src/soldier/riddle/radio.js'
import {ALONE,createDirector} from '../src/soldier/story/director.js'

const KINDS = Object.keys(RIDDLES)
// Every step of some riddles of each kind and level.
function steps(visit, seeds = 60) {
  for (const kind of KINDS) for (const level of [1,2,3]) for (let n = 0; n < seeds; n++) {
    const R = RIDDLES[kind], r = R.make(n*31+level,level), s = R.fresh(r)
    let end
    do { try { visit(kind,r,s,level) } catch (e) { e.message = kind+' '+level+' '+n+': '+e.message; throw e } end = R.act(r,s,R.solve(r,s)); assert.notEqual(end,'miss') } while (end !== 'done')
  }
}

test('the pieces together say what the whole sheet says, and there are enough of them for three hands', () => {
  const lower = t => t.toLowerCase()
  steps((kind,r,s) => {
    const list = pieces(kind,r,s), all = list.map(p => lower(p.say)).join(' | '), rows = RIDDLES[kind].rows(r,s)
    assert.ok(list.length >= 3,kind+' '+list.length)
    assert.ok(list.every(p => p.say.length <= 90 && p.text && !/undefined|NaN/.test(p.say+p.text+p.head)),JSON.stringify(list))
    if (kind === 'bomb') assert.deepEqual(list.map(p => p.say),rows)
    if (kind === 'radio' && !s.tuned) for (const o of r.list) assert.equal(list.filter(p => p.head === o.name).map(p => lower(p.text)).join(', '),looks(o.wave).toLowerCase())
    if (kind === 'radio' && s.tuned) assert.deepEqual(list.map(p => lower(p.head+' = '+p.text)),rows.map(lower))
    if (kind === 'cipher' && r.kind === 'signs') assert.deepEqual(list.map(p => p.say),rows)
    if (kind === 'cipher' && r.kind === 'shift') r.marks.forEach((m,k) => assert.equal(m+': '+list.filter(p => p.head === m).map(p => lower(p.text)).join(' '),rows[k]))
    if (kind === 'cipher' && r.kind === 'square') assert.deepEqual(list.map(p => lower(p.say)),rows.map(lower))
    if (kind === 'locks') for (const w of rows.slice(0,-1).filter(t => t.startsWith('Mở cửa'))) assert.ok(all.includes(w.match(/[\d, ]+(?=, còn)/)[0].trim()),w)
    if (kind === 'grid') for (const q of r.list) { const [a,b] = list.filter(p => p.head === q.name); assert.ok(q.outs.every(n => a.text.includes(n+1)) && b.text === 'Tải '+q.load) }
    if (kind === 'safe') assert.equal(list.filter(p => p.lock !== undefined).length,r.signs.length*2)
  })
})

test('the sheet of one who holds a piece shows that and no other', () => {
  steps((kind,r,s) => {
    const list = pieces(kind,r,s), html = cut(kind,r,s,[list[0]],0,'<span>Én</span>')
    assert.equal(html.match(/data-do="row:/g).length,1)
    assert.ok(html.includes('Phần còn lại') && html.includes(list[0].text) && !/undefined|NaN/.test(html))
    // Not the scheme with the ways of the others on it.
    if (kind === 'locks') assert.equal(html.match(/class="gate/g).length,list[0].way.length)
    assert.ok(cut(kind,r,s,list,0,'').length && FACES[kind])
  },6)
})

test('dealt fairly, kept by who has them, and what is let go is taken up at once', () => {
  for (const n of [3,4,6,9,13]) for (const h of [1,2,3,4,5]) {
    const list = Array.from({length:n},(_,k) => ({k})), ids = Array.from({length:h},(_,k) => k+1), own = deal(list,ids), has = id => own.filter(o => o === id).length
    assert.ok(own.every(o => ids.includes(o)))
    const some = ids.slice(0,HOLDERS)
    assert.ok(Math.max(...some.map(has))-Math.min(...some.map(has)) <= 1)
    assert.deepEqual(deal(list,ids,own),own,'nobody has to learn anew')
    if (h < 2) continue
    const left = ids.slice(1), then = deal(list,left,own)
    assert.ok(then.every(o => left.includes(o)) && own.every((o,k) => o === 1 || o === then[k]))
    // Back again he is given something, of the one with the most.
    const back = deal(list,ids,then)
    if (n >= some.length && h <= HOLDERS) assert.ok(back.includes(1) && back.filter((o,k) => o !== then[k]).length === 1)
  }
  assert.deepEqual(deal([{}, {}],[]),[null,null])
})

const BEAT = {bomb:{},radio:{},cipher:{},locks:{},grid:{},safe:{panel:'second',panelOn:[8,0,0]}}
function room(kind, level = 1, more = {}, first = [1,2,3,4,5]) {
  const beat = {kind:'solve',riddle:kind,level,place:'dev',on:[0,0,0],limit:100,...BEAT[kind],...more}
  const d = createDirector({beats:[beat,{kind:'talk',lines:[]}]},{pick:b => ({x:b.on[0],y:b.on[2],z:b.on[1]}),spot:() => null,run:of => of ?? {seed:77,rolls:{}}},() => .37)
  const squad = first.map(id => ({id,x:100+id,y:0,z:0,down:false}))
  const look = () => { d.step(.05,squad); appoint(d,squad); return squad.map(p => part(d,squad,p.id)) }
  return {d,squad,look,who:id => squad.find(p => p.id === id)}
}
const both = d => [d.now.riddle,d.now.twin].filter(Boolean)
// Every piece in the hands of one who stands, sees it and may have it.
function held({d,squad}, parts) {
  for (const r of both(d)) {
    if (r.done || !r.deal) continue
    const list = pieces(r.kind,RIDDLES[r.kind].make(r.seed,r.level),r.state)
    assert.equal(r.deal.length,list.length)
    r.deal.forEach((id,k) => { const n = squad.findIndex(p => p.id === id); assert.ok(n >= 0 && !squad[n].down,'piece '+k+' of '+id); assert.ok(parts[n].alone || parts[n].sheet && parts[n].mine.includes(k)); if (list[k].lock !== undefined && !parts[n].alone) assert.notEqual([r.hand,r.mate][list[k].lock],id) })
  }
}

test('three, four or five: whoever is not at the device holds a piece, he who is does not', () => {
  for (const kind of KINDS) for (const level of [1,2,3]) for (const n of [3,4,5]) {
    const o = room(kind,level,{},[1,2,3,4,5].slice(0,n))
    o.look()
    o.who(2).x = 0
    if (kind === 'safe') o.who(3).x = 8
    const parts = o.look()
    held(o,parts)
    assert.ok(parts[1].hand)
    const hold = parts.filter(p => p.mine.length).length, free = n-(kind === 'safe' ? 2 : 1)
    if (free > 1) { assert.equal(hold,Math.min(free,HOLDERS,o.d.now.riddle.deal.length),kind+' '+n); assert.ok(!parts[1].sheet) } else assert.ok(hold >= 2,'who is at a lock reads for the other')
    // And the same on another machine, from what is sent.
    const far = createDirector({beats:[{...o.d.beat}]},{}); far.follow(JSON.parse(JSON.stringify(o.d.snapshot())))
    assert.deepEqual(o.squad.map(p => part(far,o.squad,p.id).mine),parts.map(p => p.mine))
  }
})

test('one or two are as they were; for more there is a little more time, once', () => {
  for (const [n,most] of [[1,100*ALONE.solve],[2,100],[3,100+MORE],[5,100+MORE]]) {
    const o = room('bomb',1,{},[1,2,3,4,5].slice(0,n))
    for (let k = 0; k < 10; k++) o.look()
    assert.ok(Math.abs(o.d.now.limit-most) < 1,n+': '+o.d.now.limit)
    if (n > 2) continue
    assert.ok(!o.d.now.riddle.deal && o.squad.every(p => part(o.d,o.squad,p.id).mine === undefined))
  }
})

test('who falls or leaves lets his piece go to another at once; the last one reading has all of it', () => {
  const o = room('cipher',2)
  o.who(1).x = 0
  held(o,o.look())
  const was = [...o.d.now.riddle.deal]
  o.who(3).down = true
  let parts = o.look()
  held(o,parts)
  assert.ok(o.d.now.riddle.deal.every((id,k) => was[k] === 3 || was[k] === id),'the others keep theirs')
  o.squad.splice(o.squad.findIndex(p => p.id === 4),1)
  parts = o.look()
  held(o,parts)
  o.who(5).down = true
  parts = o.look()
  assert.equal(new Set(o.d.now.riddle.deal).size,1)
  assert.equal(parts[1].mine.length,o.d.now.riddle.deal.length)
  // And he who is left by himself does both, as one alone always has.
  o.who(2).down = true
  parts = o.look()
  assert.ok(parts[0].alone && parts[0].hand && parts[0].sheet && parts[0].mine === undefined)
  // Back on his feet the next is given his share.
  o.who(3).down = o.who(2).down = false
  parts = o.look()
  held(o,parts)
  assert.ok(o.squad.every((p,k) => p.id === 1 || p.down || parts[k].mine.length))
})

test('who comes in the middle of it has none till the next, unless no other is there to read', () => {
  const o = room('grid',1,{},[1,2,3])
  o.who(1).x = 0
  o.look()
  o.squad.push({id:4,x:50,y:0,z:0,down:false,fresh:true})
  let parts = o.look()
  held(o,parts)
  assert.ok(parts[3].idle && !parts[3].sheet && parts[3].others.length === 2)
  // His being new is forgotten with the next team; the riddle still knows.
  o.squad[3].fresh = false
  assert.ok(!o.look()[3].sheet)
  o.who(2).down = o.who(3).down = true
  parts = o.look()
  held(o,parts)
  assert.ok(parts[3].sheet && parts[3].mine.length === o.d.now.riddle.deal.length)
  // Who came during the task before is no latecomer to this one.
  const late = room('grid',1,{},[1,2,3])
  late.squad[2].fresh = true
  late.look()
  late.squad[2].fresh = false
  late.look()
  assert.deepEqual([late.d.now.riddle.band,late.d.now.riddle.split],[[1,2,3],true])
})

test('where the rules hang on a wall one of them has to go there first, and then all have them with them', () => {
  const o = room('locks',2,{panel:'wall',panelOn:[60,0,0]},[1,2,3])
  o.who(1).x = 0
  let parts = o.look()
  assert.ok(!o.d.now.riddle.deal && parts.slice(1).every(p => !p.sheet && p.seek))
  o.who(3).x = 60+PANEL-1
  parts = o.look()
  held(o,parts)
  assert.ok(parts.slice(1).every(p => p.sheet && !p.seek))
  o.who(3).x = 300
  assert.ok(o.look()[2].sheet)
})

test('two at once: each at a device has a part of its sheet, the rest are shared out between them', () => {
  const twin = {twin:{place:'b',on:[40,0,0],prop:'b2'}}
  for (const n of [3,4,5]) {
    const o = room('bomb',1,twin,[1,2,3,4,5].slice(0,n))
    o.look()
    o.who(1).x = 0; o.who(2).x = 40
    let parts = o.look()
    held(o,parts)
    assert.deepEqual([o.d.now.riddle.hand,o.d.now.twin.hand],[1,2])
    assert.ok(parts[2].mine.length && parts[2].at === 0 && parts[0].mine.length < 3,'nobody has all of the first')
    if (n > 3) assert.ok(parts[3].at === 1 && parts[1].mine.length < 3)
    // The first done, all help with the other.
    while (!o.d.now.riddle.done) o.d.act(1,o.d.hint(1))
    parts = o.look()
    held(o,parts)
    // Three rules: of four there one keeps watch.
    assert.ok([0,2].filter(k => parts[k].mine.length && parts[k].at === 1).length >= (n > 3 ? 1 : 2))
    while (o.d.hint(2)) o.d.act(2,o.d.hint(2))
    o.d.step(.1,o.squad)
    assert.equal(o.d.now.at,1)
  }
})

test('nothing is made anew while all stands as it did', () => {
  const o = room('safe',2)
  o.who(1).x = 0
  o.look()
  const {deal:was} = o.d.now.riddle, {make} = RIDDLES.safe
  let made = 0
  RIDDLES.safe.make = (...a) => { made++; return make(...a) }
  for (let k = 0; k < 50; k++) o.look()
  o.who(3).down = true
  o.look()
  RIDDLES.safe.make = make
  assert.equal(made,0)
  assert.notEqual(o.d.now.riddle.deal,was)
  assert.equal(page('safe',o.d.now.riddle.state),0)
})
