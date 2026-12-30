// What is laid in before it is heard or seen (src/soldier/larder.js): in the order it is
// needed, one file at a time, and none begun in a fight.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {createLarder,peopleOf,stock} from '../src/soldier/larder.js'
import {HEROES} from '../src/soldier/heroes.js'
import {PLAYS,pieceOf} from '../src/soldier/score.js'
import {chapters} from '../src/soldier/story/chapters.js'

globalThis.location = {href:'http://a.b/?chapter=1'}
const tick = () => new Promise(done => setImmediate(done))
test('the voices first, then the beginnings of the music, each file once', () => {
  for (const {number} of chapters) {
    const all = stock(number,{film:'walk'})
    assert.match(all[0],new RegExp('^voices/film-\\w+-'+number+'\\.bin$'))
    assert.match(all[1],new RegExp('^voices/c'+number+'-'))
    assert.equal(new Set(all).size,all.length)
    const at = (mood,k) => all.findIndex(p => p.startsWith('music/'+pieceOf(mood,number)) && p.endsWith('-'+k+'.bin'))
    for (const mood of ['walk','tense','fight']) { assert.ok(at(mood,0) > 0 && at(mood,1) > at(mood,0),mood) }
    // No more than two half minutes of any piece.
    assert.ok(all.every(p => p.startsWith('voices/') || /-[01]\.bin$/.test(p)))
  }
  assert.ok(stock(1,{film:'film',people:true,fine:true})[3].includes(PLAYS.film[0]))
  assert.ok(stock(2,{voices:false}).every(p => p.startsWith('music/')))
  assert.deepEqual(stock(2,{voices:false,music:false}),[])
})
test('whom the chapter is about, and the pictures of its end, last of all: files that there are', () => {
  const file = p => new URL('../'+p.replace('http://a.b/','').replace(/^(street|coda)\//,'data/$1/').replace(/\?.*/,''),import.meta.url)
  for (const {number} of chapters) for (const fine of [false,true]) {
    const all = stock(number,{film:'walk',people:true,fine,end:true}), who = all.filter(p => p.includes('/cast-')), ends = all.filter(p => p.includes('/coda/'))
    for (const p of [...who,...ends]) assert.ok(existsSync(file(p)),p)
    assert.equal(who.length,3*peopleOf(number,fine).length)
    // The first of the music, then they, then the rest of it; the end last.
    if (who.length) assert.ok(all.indexOf(who[0]) === 4 && all.indexOf(who.at(-1)) < all.findIndex((p,k) => k > 3 && p.startsWith('music/')))
    assert.deepEqual(all.slice(all.length-ends.length),ends)
  }
  assert.ok(stock(4,{people:true}).some(p => p.endsWith('/cast-ut-s.bin')))
  assert.equal(stock(6,{end:true}).filter(p => p.includes('/coda/')).length,8)
})
test('nobody of the story is left out who is made by a chapter\'s own doings', () => {
  const at = new URL('../src/soldier/story/',import.meta.url), names = ['one','two','three','four','five','six','seven','eight','nine','ten'], text = n => ['','-scene'].map(e => new URL(n+e+'.js',at)).filter(existsSync).map(u => readFileSync(u,'utf8')).join('\n')
  for (const [k,name] of names.entries()) {
    const t = text(name), low = peopleOf(k+1), all = peopleOf(k+1,true)
    if (/createKhoi\(|from '\.\/climb\.js'/.test(t)) assert.ok(low.includes('khoi'),name)
    for (const [,id] of t.matchAll(/createRival\(env,(\w+)Spec/g)) assert.ok(low.includes(id),name+' '+id)
    for (const [,id] of t.matchAll(/createPart\([^,]+,'(\w+)/g)) assert.ok(low.includes(id),name+' '+id)
    for (const [,seed] of t.matchAll(/(?:seed:|createPerson\(ctx,)(\d+)/g)) if (HEROES[seed]) assert.ok(all.includes(HEROES[seed]),name+' '+seed)
  }
})
test('one at a time; none is begun while there is fighting; one that fails holds up nothing', async () => {
  let fight = false, open = 0, most = 0, wait
  const got = []
  const l = createLarder({busy:() => fight,rest:() => new Promise(done => { wait = done }),get:async p => { most = Math.max(most,++open); await tick(); open--; got.push(p); if (p === 'b') throw Error('gone') }})
  const done = l.lay(['a','b','c','d'])
  await tick(); await tick()
  fight = true
  for (let k = 0; k < 8; k++) await tick()
  const so = got.length
  assert.ok(so < 4)
  for (let k = 0; k < 4; k++) { wait(); await tick(); await tick() }
  assert.equal(got.length,so)
  fight = false; wait()
  await done
  assert.deepEqual(got,['a','b','c','d'])
  assert.equal(most,1)
  await l.lay(['a','e'])
  assert.deepEqual(got.slice(4),['e'])
})
test('the next chapter\'s go before what the fights kept waiting of this one, its voices first of all', async () => {
  const got = [], next = stock(10,{film:'walk',people:true})
  assert.match(next[0],/^voices\/film-/)
  assert.match(next[1],/^voices\/c10-/)
  let free
  const l = createLarder({rest:() => tick(),get:async p => { got.push(p); if (p === 'now') await new Promise(done => { free = done }) }})
  const old = l.lay(['now','old-1',next[3],'old-2'])
  await tick()
  const all = l.lay(next,true)
  free(); await old; await all
  assert.deepEqual(got,['now',...next,'old-1','old-2'])
})
test('the page lays them in once it is ready, and the next chapter\'s once this one is over', () => {
  const page = readFileSync(new URL('../src/main.js',import.meta.url),'utf8'), game = readFileSync(new URL('../src/soldier/index.js',import.meta.url),'utf8')
  assert.match(page,/soldier\?\.speech\.load\(\)/)
  assert.match(game,/story\?\.now\.done && !stored && chapter\.number < 10.*larder\.lay\(stock\(chapter\.number\+1,.*,true\)/)
})
