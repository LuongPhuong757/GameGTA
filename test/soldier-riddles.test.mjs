// The riddles two solve by talking (src/soldier/riddle): that the words on
// the sheet and on the device are enough, that there is one right course and
// no other, and who sees which.
import test from 'node:test'
import assert from 'node:assert/strict'
import {RIDDLES} from '../src/soldier/riddle/index.js'
import {seen} from '../src/soldier/riddle/bomb.js'
import {looks,FORMS} from '../src/soldier/riddle/radio.js'
import {ALPHABET,WORDS} from '../src/soldier/riddle/cipher.js'
import {answer,ways} from '../src/soldier/riddle/locks.js'
import {trace,ways as runs} from '../src/soldier/riddle/grid.js'
import {appoint,may,part,tidy} from '../src/soldier/riddle/roles.js'
import {COST,MISSES,createDirector} from '../src/soldier/story/director.js'

const SEEDS = 2500, LEVELS = [1,2,3], plain = v => assert.deepEqual(JSON.parse(JSON.stringify(v)),v)
function each(kind, visit) {
  const R = RIDDLES[kind]
  for (const level of LEVELS) for (let n = 0; n < SEEDS; n++) {
    const seed = n*397+level, r = R.make(seed,level)
    try { visit(R,r,level,seed) } catch (e) { e.message = kind+' '+level+' '+seed+': '+e.message; throw e }
  }
}
// Through all of a riddle by what `next` makes of the words, with `others`:
// every other move there is, each to be a miss that changes nothing.
function through(R, r, next, others) {
  const s = R.fresh(r)
  let end, turns = 0, was = -1
  do {
    const move = next(s), right = R.solve(r,s)
    assert.deepEqual(move,right,'the words lead elsewhere')
    for (const line of [...R.rows(r,s),R.tell(r,s)]) assert.ok(line.length <= 90 && !/undefined|null|NaN/.test(line),line)
    for (const other of others(s,right)) {
      const before = JSON.stringify(s)
      assert.equal(R.act(r,s,other),'miss',JSON.stringify(other))
      assert.equal(JSON.stringify(s),before)
    }
    const share = R.share(s)
    assert.ok(share > was && share < 1)
    was = share
    end = R.act(r,s,move)
    plain(s)
  } while (end === 'ok' && ++turns < 9)
  assert.equal(end,'done')
}

test('all of them: solved without a miss, the same from the same seed, plain data, nonsense left alone', () => {
  for (const kind in RIDDLES) each(kind,(R,r,level,seed) => {
    plain(r)
    if (seed%5 === 0) assert.deepEqual(R.make(seed,level),r)
    const s = R.fresh(r)
    let end, n = 0
    for (const junk of [null,undefined,{},{cut:'1'},{cut:99},{set:[1]},{code:null},{levers:[2]},{turns:[4]},{turns:[0,1]},{word:'A'},{word:5}]) assert.equal(R.act(r,s,junk),null)
    do end = R.act(r,s,R.solve(r,s)); while (end === 'ok' && ++n < 9)
    assert.equal(end,'done')
  })
})
test('no two times are the same: neither what is there nor the rules', () => {
  for (const kind in RIDDLES) for (const level of LEVELS) {
    const all = new Set(), answers = new Set()
    for (let n = 0; n < 400; n++) { const r = RIDDLES[kind].make(n,level), s = RIDDLES[kind].fresh(r); all.add(RIDDLES[kind].rows(r,s).join()+JSON.stringify(r.boards ?? '')); answers.add(JSON.stringify(RIDDLES[kind].solve(r,s))) }
    assert.ok(all.size > 360,kind+' '+level+': '+all.size+' sheets')
    assert.ok(answers.size >= (kind === 'bomb' ? 4 : 20),kind+' '+level+': '+answers.size+' answers')
  }
})

// A reader who has nothing but the words: it knows no part of the rules' data.
function cut(r, s) {
  const R = RIDDLES.bomb, wires = R.tell(r,s).replace('Dây từ trên xuống: ','').split(', '), serial = R.tell(r,s,'seri').slice(5), signs = R.tell(r,s,'hình').slice(6).split(', ')
  const [,colour,beat] = /^Đèn (.+), (.+)$/.exec(R.tell(r,s,'đèn'))
  const say = c => {
    let m
    if (m = /^số cuối của seri (lẻ|chẵn)$/.exec(c)) return (+serial.at(-1)%2 ? 'lẻ' : 'chẵn') === m[1]
    if (m = /^seri có số (\d)$/.exec(c)) return serial.includes(m[1])
    if (m = /^đèn màu (.+)$/.exec(c)) return colour === m[1]
    if (m = /^đèn (nhấp nháy|sáng đều)$/.exec(c)) return beat === m[1]
    if (m = /^(không )?có hình (.+)$/.exec(c)) return signs.includes(m[2]) === !m[1]
    if (m = /^có đúng (\d) dây (.+)$/.exec(c)) return wires.filter(w => w === m[2]).length === +m[1]
    if (m = /^không có dây (.+)$/.exec(c)) return !wires.includes(m[1])
    if (m = /^dây (đầu tiên|cuối cùng) màu (.+)$/.exec(c)) return wires.at(m[1] === 'đầu tiên' ? 0 : -1) === m[2]
    assert.fail('unread: '+c)
  }
  for (const line of R.rows(r,s)) {
    const [,when,what] = /^\d\. (.+) → cắt dây (.+)$/.exec(line)
    if (when !== 'Không dòng nào đúng' && !(when[0].toLowerCase()+when.slice(1)).split(' và ').every(say)) continue
    let m, k
    if (m = /^thứ (\d)$/.exec(what)) k = m[1]-1
    else if (what === 'cuối cùng') k = wires.length-1
    else if (m = /^(.+) (đầu tiên|cuối cùng)$/.exec(what)) k = m[2] === 'đầu tiên' ? wires.indexOf(m[1]) : wires.lastIndexOf(m[1])
    assert.ok(wires[k],'no such wire: '+line)
    return {cut:seen(r,s).whole[k]}
  }
}
test('the bomb: the sheet and the four things on the device give one wire each time, and only that', () => {
  each('bomb',(R,r,level) => {
    assert.equal(r.wires.length,level+3)
    assert.equal(r.steps.length,level > 1 ? 3 : 2)
    through(R,r,s => cut(r,s),(s,right) => seen(r,s).whole.filter(k => k !== right.cut).map(k => ({cut:k})))
  })
})
test('the bomb: any of the rules may be the one that counts', () => {
  const which = [0,0,0,0]
  each('bomb',(R,r,level) => { if (level === 3) { const s = R.fresh(r); which[R.rows(r,s).findIndex((_,k,all) => { const one = {...r,steps:[[r.steps[0][k]]]}; return R.solve(one,s).cut !== null })]++ } })
  assert.ok(which.every(n => n > SEEDS*.18),which.join())
})
test('the radio: the wave of its own name, and the numbers put in order', () => {
  each('radio',(R,r) => through(R,r,s => {
    const told = R.tell(r,s), rows = R.rows(r,s)
    if (!s.tuned) {
      const line = rows.filter(l => l.startsWith(told.replace('Máy mang tên ','')+': '))
      assert.equal(line.length,1)
      const [,peaks,high,,form] = /: (\d) đỉnh, cao (\d) ô(, sóng (.+))?$/.exec(line[0]), want = [+peaks,+high,...form ? [FORMS.indexOf(form)] : []]
      return {set:r.knobs.map((k,n) => k.gives.indexOf(want[n]))}
    }
    const heard = told.match(/\d(?=,|$)/g).map(Number)
    return {code:rows.map(l => { const [,n,,way,by] = /= số (đầu tiên|thứ hai|thứ ba)(, (cộng|trừ) (\d))?$/.exec(l); return heard[['đầu tiên','thứ hai','thứ ba'].indexOf(n)]+(way ? (way === 'cộng' ? 1 : -1)*by : 0) })}
  },(s,right) => {
    if (s.tuned) return Array.from({length:40},(_,k) => [k%10,(k*7+1)%10,(k*3)%10]).filter(c => c.join() !== right.code.join()).map(code => ({code}))
    // Every other setting there is.
    return r.knobs.reduce((all,k) => all.flatMap(a => k.gives.map((_,n) => [...a,n])),[[]]).filter(a => a.join() !== right.set.join()).map(set => ({set}))
  }))
  each('radio',(R,r) => {
    assert.equal(new Set(r.list.map(o => looks(o.wave))).size,r.list.length)
    assert.ok(new Set(r.heard).size === 3 && r.knobs.every(k => new Set(k.gives).size === k.gives.length))
  })
})
test('the cipher: the key under its mark gives the word, no other mark does, and the wheels can be set to it', () => {
  const kinds = {}
  each('cipher',(R,r,level) => {
    kinds[r.kind] = (kinds[r.kind] ?? 0)+1
    through(R,r,s => {
      const [,mark,rest] = /^Dấu (.+?)\. Mật mã: (.+)$/.exec(R.tell(r,s)), sent = rest.split(r.kind === 'shift' ? ' ' : ', '), rows = R.rows(r,s)
      if (r.kind === 'signs') return {word:sent.map(g => new RegExp(mark+' (.)').exec(rows.find(l => l.startsWith(g+': ')))[1]).join('')}
      const key = rows.filter(l => l.startsWith(mark+': '))
      assert.equal(key.length,1)
      if (r.kind === 'shift') { const [,way,by] = /(lùi|tiến) (\d) chữ/.exec(key[0]); return {word:sent.map(c => { const to = ALPHABET[ALPHABET.indexOf(c)+(way === 'lùi' ? -by : +by)]; assert.ok(to,'round the end'); return to }).join('')} }
      const square = rows.filter(l => l.startsWith('Hàng ')).map(l => l.slice(8).split(' ')), first = /HÀNG/.test(key[0])
      return {word:sent.map(n => first ? square[n[0]-1][n[1]-1] : square[n[1]-1][n[0]-1]).join('')}
    },() => WORDS[level].filter(w => w !== r.word).map(word => ({word})))
    assert.equal(new Set(r.keys).size > 1,true)
    assert.ok(r.word.length === level+3 && r.wheels.length === r.word.length)
    for (const [k,c] of [...r.word].entries()) assert.ok(r.wheels[k].includes(c) && r.wheels[k][0] !== c && r.wheels[k].length === 6 && new Set(r.wheels[k]).size === 6)
    // The wheels alone do not give it away.
    assert.ok(WORDS[level].filter(w => [...w].every((c,k) => r.wheels[k].includes(c))).length >= 4)
  })
  assert.ok(Object.values(kinds).length === 3 && Object.values(kinds).every(n => n > SEEDS*.7),JSON.stringify(kinds))
})
test('the gates: of all the settings there are one lets the water through', () => {
  each('locks',(R,r,level,seed) => {
    assert.equal(r.boards.length,level > 1 ? 2 : 1)
    through(R,r,s => {
      const o = r.boards[s.step], rows = R.rows(r,s), stuck = R.tell(r,s).split(': ')[1].split(', ').map(Number)
      const open = rows.filter(l => l.startsWith('Mở cửa')).map(l => /^Mở cửa (.+), còn lại đóng$/.exec(l)[1].split(', ').map(Number)).filter(w => !w.some(k => stuck.includes(k)))
      assert.equal(open.length,1,'one way past those that are stuck')
      const up = /LÊN là MỞ/.test(rows.find(l => l.startsWith('Cần'))), odd = (/^Riêng cửa (.+) thì/.exec(rows.find(l => l.startsWith('Riêng')) ?? '')?.[1] ?? '').split(', ').map(Number)
      return {levers:o.arms.map((_,k) => stuck.includes(k+1) ? o.start[k] : +((open[0].includes(k+1) === up) !== odd.includes(k+1)))}
    },(s,right) => {
      if (seed%4) return []
      const o = r.boards[s.step], n = o.arms.length, fixed = answer(o)
      return Array.from({length:2**n},(_,m) => o.arms.map((_,k) => m >> k&1)).filter(l => l.some((v,k) => fixed[k] !== null && v !== right.levers[k])).map(levers => ({levers}))
    })
    for (const o of r.boards) assert.ok(ways(o).length > 1 && answer(o).some((v,k) => v !== null && v !== o.start[k]))
  })
})

test('the cables: the list and the lamp give one way that bears the load, and whoever forgets the lamp is in doubt', () => {
  each('grid',(R,r,level,seed) => {
    assert.equal(r.boards.length,level > 2 ? 3 : 2)
    assert.equal(new Set(r.boards.map(o => o.name)).size,r.boards.length)
    through(R,r,s => {
      const o = r.boards[s.step], rows = R.rows(r,s), [,name,,lamp] = /^Khu cần điện: ([^.]+)(\. Đèn báo (.+))?$/.exec(R.tell(r,s))
      const mine = rows.filter(l => l.startsWith(name+': '))
      assert.equal(mine.length,1)
      const [,out,load] = /đường ra (\d hoặc \d), tải (\d+)$/.exec(mine[0])
      let more = 0
      if (level > 1) { const [,which,by] = /^Đèn báo (.+): cộng thêm (\d+)\. Đèn .+: giữ nguyên$/.exec(rows.at(-1)); if (which.toLowerCase() === lamp) more = +by }
      const good = by => runs(o).filter(w => out.split(' hoặc ').includes(String(w.out+1)) && w.run.every(k => o.most[k] >= +load+by))
      assert.equal(good(more).length,1)
      if (more) assert.ok(good(0).length > 1)
      const turns = [...o.start]
      good(more)[0].run.forEach((k,n) => { turns[k] = good(more)[0].turns[n] })
      return {turns}
    },(s,right) => {
      if (seed%4) return []
      // The other ways the current can take, the board as it was, and the right way broken off.
      const o = r.boards[s.step], {run} = trace(o,right.turns), was = JSON.stringify(run)
      const others = runs(o).filter(w => JSON.stringify(w.run) !== was).map(w => { const turns = [...right.turns]; w.run.forEach((k,n) => { turns[k] = w.turns[n] }); return {turns} })
      return [...others,{turns:o.start},{turns:right.turns.map((t,k) => k === run[1] ? (t+1)%4 : t)}]
    })
    for (const o of r.boards) assert.equal(trace(o,o.start).out,-1)
  })
})

const BEATS = [{kind:'solve',riddle:'locks',level:2,place:'gate',panel:'board',on:[0,0,0],panelOn:[20,0,0],limit:90},{kind:'talk',lines:[]}]
const world = () => ({pick:b => ({x:b.on[0],y:b.on[2],z:b.on[1]}),spot:() => ({position:[0,0,0],yaw:0}),fight() {},progress:() => ({beaten:0,share:0}),won:() => true})
test('in the story: the places are found, the hint solves it, a miss costs time, and how it ended is on record', () => {
  const story = createDirector({beats:BEATS},world()), squad = [{id:1,x:0,z:1},{id:2,x:20,z:1}]
  story.step(.1,squad)
  assert.deepEqual(story.now.places,{gate:{x:0,y:0,z:0},board:{x:20,y:0,z:0}})
  const left = story.now.limit, right = story.hint()
  assert.equal(story.act(1,{levers:right.levers.map(v => 1-v)}),'miss')
  assert.ok(Math.abs(story.now.limit-(left-COST)) < 1e-6 && story.now.riddle.misses === 1 && MISSES === 3)
  assert.equal(story.act(1,story.hint()),'ok')
  assert.equal(story.act(1,story.hint()),'done')
  assert.equal(story.hint(),null)
  story.step(.1,squad)
  assert.deepEqual([story.now.solved,story.now.riddle],[{at:0,well:true},null])
  plain(story.snapshot())
})
test('whose hands are on it, who sees the sheet, and that one alone sees both', () => {
  const story = createDirector({beats:BEATS},world()), at = (...list) => list.map(([id,x,down]) => ({id,x,z:0,down:!!down}))
  story.step(.1,at([1,9],[2,30]))
  const say = squad => { appoint(story,squad); return squad.map(p => { const {hand,sheet,seek} = part(story,squad,p.id); return (hand ? 'h' : '')+(sheet ? 's' : '')+(seek ? '>' : '') }).join() }
  assert.equal(say(at([1,9],[2,30])),',','no one at the device: nothing but the way there')
  assert.equal(say(at([1,2],[2,30])),'h,>')
  assert.equal(say(at([1,2],[2,21])),'h,s')
  assert.equal(say(at([1,2],[2,1],[3,21])),'h,>,s','he keeps his place while he is there')
  assert.equal(say(at([1,9],[2,1],[3,21])),'>,h,s')
  assert.equal(say(at([1,9],[2,1,true],[3,2])),'>,,h')
  assert.equal(say(at([1,2],[2,21,true])),'hs,','the only one on his feet sees both')
  assert.equal(say(at([0,2])),'hs')
  const near = createDirector({beats:[{...BEATS[0],panel:undefined}]},world()), two = at([1,1],[2,400])
  near.step(.1,two)
  appoint(near,two)
  assert.deepEqual([part(near,two,1).sheet,part(near,two,2).sheet],[false,true],'without a place of its own the sheet is with all the others')
})
// ---- two at once ------------------------------------------------------------
const TWIN = [{kind:'solve',riddle:'bomb',place:'a',on:[0,0,0],limit:100,twin:{place:'b',on:[40,0,0],prop:'bomb2'},fail:{facts:{bombs:'lost'}},facts:{bombs:'clear'}},{kind:'talk',lines:[['Vy','a']]}]
const crowd = (...list) => list.map(([id,x,down]) => ({id,x,z:0,down:!!down}))
test('two riddles at once: each worked at by whoever is there, under one clock, both to be done', () => {
  const story = createDirector({beats:TWIN},world()), us = crowd([1,1],[2,41])
  story.step(.1,us); appoint(story,us)
  assert.deepEqual(story.now.places,{a:{x:0,y:0,z:0},b:{x:40,y:0,z:0}})
  assert.notEqual(story.now.riddle.seed,story.now.twin.seed)
  const two = story.hint(2), left = story.now.limit
  assert.equal(story.act(2,two),'ok')
  assert.deepEqual([story.now.riddle.state.cut.length,story.now.twin.state.cut.length],[0,1])
  assert.equal(story.act(1,{cut:[0,1,2,3].find(k => k !== story.hint(1).cut)}),'miss')
  assert.ok(story.now.limit < left-COST+1 && story.now.riddle.misses === 1 && story.now.twin.misses === 0)
  assert.equal(story.act(2,story.hint(2)),'done')
  story.step(.1,us)
  assert.ok(story.now.share === .5 && story.now.at === 0)
  // What is said is heard by all, whichever it was said at.
  assert.equal(story.act(2,{say:'Seri K'}),'sent')
  assert.equal(story.now.riddle.sent.text,'Seri K')
  while (story.hint(1)) story.act(1,story.hint(1))
  story.step(.1,us)
  assert.deepEqual([story.now.at,story.now.riddle,story.now.twin,story.now.facts.bombs],[1,null,null,'clear'])
  plain(story.snapshot())
})
test('either of the two got wrong too often, and it is over for both; one alone does them in turn', () => {
  const lost = createDirector({beats:TWIN},world()), us = crowd([1,1],[2,41])
  lost.step(.1,us); appoint(lost,us)
  for (let k = 0; k < MISSES; k++) lost.act(2,{cut:[0,1,2,3].find(k => k !== lost.hint(2).cut)})
  lost.step(.1,us)
  assert.deepEqual([lost.now.at,lost.now.facts.bombs,lost.now.solved],[1,'lost',{at:0,well:false}])
  const one = createDirector({beats:TWIN},world()), me = crowd([1,1])
  one.step(.1,me)
  assert.ok(Math.abs(one.now.limit-150) < .2)
  for (const x of [1,41]) { const him = crowd([1,x]); appoint(one,him); const p = part(one,him,1); assert.ok(p.hand && p.sheet && p.alone); while (!(x < 9 ? one.now.riddle : one.now.twin).done) assert.ok(one.act(1,one.hint(1))) }
  one.step(.1,me)
  assert.equal(one.now.at,1)
})
test('of two at once each is sent to the nearest no one is at, sees its sheet once he is there, and the rest read along', () => {
  const story = createDirector({beats:TWIN},world())
  story.step(.1,crowd([1,1],[2,3]))
  const say = squad => { appoint(story,squad); return squad.map(p => { const {hand,sheet,at,toward} = part(story,squad,p.id); return (hand ? 'h' : '')+(sheet ? 's' : '')+(toward ? at : '-') }).join() }
  assert.equal(say(crowd([1,10],[2,12])),'0,1','one to each, whoever is nearer')
  assert.equal(say(crowd([1,1],[2,2])),'hs0,1')
  assert.equal(say(crowd([1,1],[2,39])),'hs0,hs1')
  assert.equal(say(crowd([1,1],[2,39],[3,30])),'hs0,hs1,s1')
  assert.equal(say(crowd([1,1],[2,39,true],[3,30])),'hs0,-,1')
  story.now.riddle.done = true
  assert.equal(say(crowd([1,1],[2,39])),'s1,hs1')
  assert.equal(say(crowd([1,1],[2,20])),'1,1'.replace('1,1','s1,1'))
  assert.ok(may(story,{cut:1},{x:40,z:1}) && may(story,{cut:1},{x:1,z:0}) && !may(story,{cut:1},{x:20,z:0}))
})
test('from another machine only a plain move is taken, and only from one who is there', () => {
  for (const good of [{cut:0},{set:[1,2,0]},{code:[9,0,3]},{word:'SONG'},{levers:[1,0,1]},{turns:[3,0,1,2]},{say:'Seri K-1'}]) assert.deepEqual(tidy({...good,more:1}),good)
  for (const bad of [null,5,'cut',{},{cut:-1},{cut:1.5},{cut:40},{set:[1,2,3,4,5]},{set:['1']},{code:[10]},{word:'<b>'},{word:'A'.repeat(40)},{levers:[2]},{turns:[4]},{turns:Array(16).fill(0)},{say:' '},{say:{}}]) assert.equal(tidy(bad),null)
  assert.equal(tidy({say:'a'.repeat(500)}).say.length,90)
  const story = createDirector({beats:BEATS},world())
  assert.equal(may(story,{cut:1},{x:0,z:0}),false)
  story.step(.1,[{id:1,x:0,z:0}])
  assert.ok(may(story,{cut:1},{x:3,z:0}) && !may(story,{cut:1},{x:9,z:0}) && may(story,{say:'a'},{x:900,z:0}) && !may(story,null,{x:0,z:0}))
})

test('the safe: what one lock shows and the other reads is enough, and only both together open it', () => {
  each('safe',(R,r,level) => {
    assert.equal(r.steps.length,level > 2 ? 3 : 2)
    const s = R.fresh(r)
    for (const [n] of r.steps.entries()) {
      // Each by the words of the two: what is on his own, what the other reads.
      const two = [0,1].map(side => {
        const told = R.tell(r,s,side), read = R.rows(r,s,1-side)
        assert.ok(told.startsWith('Ổ '+(side+1)) && !told.includes('Ổ '+(2-side)) && !read.join().includes('Ổ '+(2-side)))
        for (const line of [...read,...R.rows(r,s),R.tell(r,s)]) assert.ok(line.length <= 90 && !/undefined|null|NaN/.test(line),line)
        const [,sign,,number,,lamp] = /hình (.+?)(, số (\d))?(, đèn (.+))?$/.exec(told), rows = read.filter(l => l.startsWith(sign+': '))
        assert.equal(rows.length,1)
        const [,a,b] = / = (\d) và (.+)$/.exec(rows[0]), by = /^số ghi (cộng|trừ) (\d)$/.exec(b)
        const out = [+a,by ? +number+(by[1] === 'cộng' ? 1 : -1)*by[2] : +b], swap = /^Đèn (.+): đổi/.exec(read.at(-1))?.[1]
        return lamp && lamp === swap ? out.reverse() : out
      })
      // One that is wrong lets both go, whichever was first.
      for (const first of [0,1]) {
        assert.equal(R.act(r,s,{dial:[first,...two[first]]}),'ok')
        assert.equal(R.act(r,s,{dial:[1-first,two[1-first][0],(two[1-first][1]+1)%10]}),'miss')
        assert.deepEqual(s,{step:n,set:[null,null]})
      }
      for (const junk of [{dial:[2,1,1]},{dial:[0,10,1]},{dial:[0,1]},{dial:'011'}]) assert.equal(R.act(r,s,junk),null)
      const last = n === r.steps.length-1
      assert.equal(R.act(r,s,{dial:[1,...two[1]]}),'ok')
      assert.equal(R.act(r,s,{dial:[0,...two[0]]}),last ? 'done' : 'ok')
    }
  })
})
test('the safe: each of two has a lock and reads for the other; one alone has both', () => {
  const beat = {kind:'solve',riddle:'safe',level:2,place:'safe',panel:'second',on:[0,0,0],panelOn:[8,0,0],limit:90}
  const story = createDirector({beats:[beat,{kind:'talk',lines:[]}]},world()), at = (...list) => list.map(([id,x,down]) => ({id,x,z:0,down:!!down}))
  story.step(.1,at([1,20],[2,30]))
  const say = squad => { appoint(story,squad); return squad.map(p => { const {hand,sheet,seek,side} = part(story,squad,p.id); return (hand && sheet ? 'h'+(side ?? '') : '')+(seek ? '>' : '') }).join() }
  assert.equal(say(at([1,20],[2,30])),',')
  assert.equal(say(at([1,1],[2,30])),'h0,>')
  assert.equal(say(at([1,1],[2,8])),'h0,h1')
  assert.equal(say(at([1,1],[2,8],[3,7])),'h0,h1,')
  assert.equal(say(at([1,1],[2,8,true])),'h,','the other being down he sees both')
  assert.equal(say(at([1,8],[2,30])),'h1,')
  assert.equal(say(at([1,1])),'h')
  assert.ok(may(story,{dial:[1,2,3]},{x:9,z:0}) && !may(story,{dial:[1,2,3]},{x:20,z:0}))
  assert.deepEqual(tidy({dial:[1,2,3],more:1}),{dial:[1,2,3]})
  assert.equal(tidy({dial:[1,2,12]}),null)
  // Whoever is alone and his hint: it opens.
  for (let n = 0; n < 4; n++) story.act(1,story.hint())
  assert.equal(story.now.riddle.done,true)
})
test('a code typed wrong is typed over whole: radio and safe', async () => {
  const {FACES} = await import('../src/soldier/riddle/faces.js'), type = (face, r, s, ui, digits) => { for (const n of digits) face.press(r,s,ui,'digit',n); return face.press(r,s,ui,'go') }
  for (const seed of [3,58,204]) {
    const r = RIDDLES.radio.make(seed,1), s = {tuned:true}, ui = FACES.radio.start(r,s)
    // As heard is never the code itself (radio.js), and the first thing tried.
    assert.equal(RIDDLES.radio.act(r,s,type(FACES.radio,r,s,ui,r.heard)),'miss')
    const right = RIDDLES.radio.solve(r,s)
    assert.deepEqual(type(FACES.radio,r,s,ui,right.code),right)
    const k = RIDDLES.safe.make(seed,1), t = RIDDLES.safe.fresh(k), hands = FACES.safe.start(k,t,1)
    assert.deepEqual(type(FACES.safe,k,t,hands,[1,2]),{dial:[1,1,2]})
    assert.deepEqual(type(FACES.safe,k,t,hands,[3,4]),{dial:[1,3,4]})
  }
})
