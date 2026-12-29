// What one who comes late is told (src/soldier/story/recap.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {BEGUN,LONG,SETTLED,recapOf} from '../src/soldier/story/recap.js'
import {chapters} from '../src/soldier/story/chapters.js'

const lines = o => Object.entries(o).flatMap(([n,list]) => list.map(l => [+n,...l]))

test('each chapter has its line, short, and one for every story it can begin with', () => {
  for (const c of chapters) for (const facts of [{},{held:'lam'},{held:'ha'}]) {
    const [first] = recapOf({facts},null,{number:c.number})
    assert.ok(first,'chapter '+c.number+' '+JSON.stringify(facts))
  }
  for (const [n,text] of [...lines(BEGUN),...lines(SETTLED)]) {
    assert.ok(text.length <= LONG,text)
    assert.match(text,/[.]$/,text)
    // Nobody is named before the squad knows of him.
    if (n < 7) assert.doesNotMatch(text,/Khôi|thầy/i,text)
    if (n < 4) assert.doesNotMatch(text,/Út|em trai/i,text)
  }
})

test('every fact a line hangs on is one that its own chapter settles', () => {
  for (const [n,text,when] of lines(SETTLED)) {
    const own = JSON.stringify(chapters[n-1].beats)
    assert.ok(Object.keys(when).some(k => own.includes('"'+k+'"') || own.includes('"id":"'+k+'"')),n+': '+text)
  }
})

test('at most four lines: how it began, the last news, the task and the others', () => {
  const now = {facts:{held:'lam',barge:'saved',boatmen:'saved',arms:'loose'}}
  assert.deepEqual(recapOf(now,{goal:'Đuổi theo ca nô của tên sĩ quan'},{number:3,names:['Mai','Ưng','Én'],mine:'Én'}),[
    'Số đo thật nằm trong một cuốn sổ giấu ở khu Kyoto. Lâm lại bị bắt rồi.',
    'Hai người lái thuyền đã được cứu. Tàu đạn của chúng thì đi thoát.',
    'Việc bây giờ: Đuổi theo ca nô của tên sĩ quan.',
    'Tổ của bạn: Mai, Ưng.'])
  // Who is dead is not spoken of as living.
  const dead = recapOf({facts:{held:'ha',lam:'dead'}},null,{number:6}).join(' ')
  assert.doesNotMatch(dead,/Lâm bị giam|Lâm đã được cứu/)
  assert.deepEqual(recapOf({facts:{}},null,{number:1,names:['Cắt'],mine:'Cắt'}).length,1)
  for (const c of chapters) for (const b of c.beats) if (typeof b.goal === 'string') assert.ok(recapOf({facts:{}},b,{number:c.number}).every(l => l.length <= LONG),b.goal)
})
