// What is laid in before it is heard (src/soldier/larder.js): in the order it is
// needed, one file at a time, and none begun in a fight.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createLarder,stock} from '../src/soldier/larder.js'
import {PLAYS,pieceOf} from '../src/soldier/score.js'
import {chapters} from '../src/soldier/story/chapters.js'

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
  assert.ok(stock(1,{film:'film'})[3].includes(PLAYS.film[0]))
  assert.ok(stock(2,{voices:false}).every(p => p.startsWith('music/')))
  assert.deepEqual(stock(2,{voices:false,music:false}),[])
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
test('the page lays them in once it is ready, and the next chapter\'s once this one is over', () => {
  const page = readFileSync(new URL('../src/main.js',import.meta.url),'utf8'), game = readFileSync(new URL('../src/soldier/index.js',import.meta.url),'utf8')
  assert.match(page,/soldier\?\.speech\.load\(\)/)
  assert.match(game,/story\?\.now\.done && !stored && chapter\.number < 10/)
})
