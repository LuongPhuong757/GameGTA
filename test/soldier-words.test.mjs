// What a player has to be told, and in what order, for the story to be followed
// at all: each of these was a place where a fresh reader lost the thread.
import test from 'node:test'
import assert from 'node:assert/strict'
import {met} from '../src/soldier/story/director.js'
import {chapterOf} from '../src/soldier/story/chapters.js'
import {BEGUN} from '../src/soldier/story/recap.js'

const linesOf = b => [...b.lines ?? [],...(b.at ?? []).map(a => a[1]),...b.last ? [b.last] : [],...b.wake?.lines ?? [],...b.fail?.lines ?? [],...(b.spots ?? []).flatMap(s => s.lines ?? [])]
// Every line of a chapter as it is met, with these facts.
const told = (n, facts = {}) => chapterOf(n).beats.flatMap((b,k) => met(b.when,facts) ? linesOf(b).filter(l => l?.[1] && met(l[2],facts)).map(l => ({k,b,who:l[0],text:l[1]})) : [])
const first = (list, test) => list.findIndex(l => test.test(l.text))

test('chapter 1: the zero is seen before anybody says that the gas is a lie, and one errand is gone', () => {
  const {beats} = chapterOf(1), list = told(1), zero = first(list,/^Số không/), lie = first(list,/tin giả/)
  assert.ok(zero >= 0 && lie > zero)
  assert.ok(!list.slice(0,zero).some(l => /số không|không có khí|khí giả|nói dối/i.test(l.text)))
  const see = beats[list[zero].k]
  assert.ok(see.place === 'meter' && see.lines[0][3].for >= 2,'first of all it is only looked at')
  assert.ok(!beats.some(b => ['store','safe'].includes(b.place)))
  // Nor does anybody come only to fill the time before the choice, but at the door.
  const choice = beats.findIndex(b => b.kind === 'choose')
  assert.deepEqual(beats.slice(0,choice).filter(b => b.wake || b.patrol || b.kind === 'solve' && b.force).map(b => b.place),['hide-2'])
})

test('chapters 4 and 5: why the two engineers matter now is said as he sets out, and again on the way', () => {
  for (const brother of ['friend','bound','dead']) assert.equal(told(4,{brother,book:'read'}).filter(l => /bịt miệng hai kỹ sư/.test(l.text)).length,1,brother)
  for (const brother of ['friend','bound','dead',null]) assert.equal(told(5,{brother}).filter(l => /không còn ai từng đo/.test(l.text)).length,3,String(brother)+", one for each landing")
  assert.match(JSON.stringify(BEGUN[5]),/hai kỹ sư/)
})

test('the night of the flood is told in the quiet of chapter 3 before anybody drops the name of it', () => {
  for (const held of ['lam','ha',null]) {
    const list = told(3,{held}), k = first(list,/Đêm lụt/)
    assert.ok(k >= 0 && list[k].b.kind === 'talk' && /Bốn mươi người không về/.test(list[k].text),String(held))
  }
  for (const n of [1,2]) assert.ok(!told(n).some(l => /đêm lụt/i.test(l.text)))
})

test('chapter 6 costs something and gives something either way: whoever goes after Khôi has an easier riddle in 7', () => {
  const {beats} = chapterOf(7)
  for (const bus of ['on','stay']) {
    const [free,hurt] = ['free','hurt'].map(khoi => beats.filter(b => b.kind === 'solve' && met(b.when,{bus,khoi})))
    const [none] = [beats.filter(b => b.kind === 'solve' && met(b.when,{bus}))]
    assert.deepEqual([free.length,hurt.length,none.length],[1,1,1],bus)
    assert.ok(hurt[0].level < free[0].level && hurt[0].limit[0] > free[0].limit[0] && hurt[0].riddle === free[0].riddle)
    assert.ok(/bảng cũ/.test(JSON.stringify(hurt[0].lines)) && !/bảng cũ/.test(JSON.stringify(free[0].lines)))
  }
})

test('chapter 8: the ledger is seen to be hidden before it is said to lie there', () => {
  const list = told(8,{deal:'real'}), hid = first(list,/Tôi giấu nó/), lies = first(list,/còn dưới thùng đạn/)
  assert.ok(hid >= 0 && lies > hid)
})
