// The music as it is played (src/soldier/score.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,statSync} from 'node:fs'
import {FADE,PLAYS,STILL,UNDER,VOICE,createScore,levelOf,pieceOf} from '../src/soldier/score.js'
import {PIECES} from '../src/soldier/score-table.js'
import {MOODS} from '../src/soldier/mood.js'
import {readPack} from '../src/soldier/speech.js'
import {EACH,pieces} from '../scripts/pieces.mjs'
import {power,settle} from '../src/radio/aside.js'

const file = name => new URL('../data/music/'+name,import.meta.url)
const open = name => { const b = readFileSync(file(PIECES[name].file)); return readPack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)) }
test('every mood has its music and is loud enough to say so; all of it under 20 MB, all of it named', () => {
  const said = readFileSync(file('CREDITS.md'),'utf8')
  let all = 0
  for (const mood of MOODS) { assert.ok(levelOf(mood) > 0 && levelOf(mood) < 1); for (const name of PLAYS[mood]) assert.ok(PIECES[name],name) }
  for (const [name,{file:f,long,loop}] of Object.entries(PIECES)) {
    assert.ok(existsSync(file(f)),f)
    all += statSync(file(f)).size
    assert.ok(said.includes('/library/'+name+'/'),name)
    const {list,base,buffer} = open(name), sum = list.parts.reduce((n,p) => n+p[2],0), last = list.parts.at(-1)
    assert.ok(Math.abs(sum-long) < .02)
    assert.ok(Math.abs(list.parts.slice(0,list.loop).reduce((n,p) => n+p[2],0)-loop) < .02)
    assert.equal(base+last[0]+last[1],buffer.byteLength)
    // MP3 frames, each part a file of its own.
    for (const [first] of list.parts) assert.equal(new DataView(buffer).getUint16(base+first) >> 5,0x7ff)
  }
  assert.ok(all < 20e6,all)
  assert.notEqual(pieceOf('fight',1),pieceOf('fight',2))
  assert.equal(pieceOf(null),null)
})

// As the build sends them: half a minute to a file.
const sent = new Map(Object.values(PIECES).flatMap(p => pieces(p.file,readFileSync(file(p.file)))))
const answer = name => { const b = sent.get(name); return {ok:!!b,arrayBuffer:async () => b.buffer.slice(b.byteOffset,b.byteOffset+b.length)} }
test('its files hold the same bytes, and no more than half a minute each', () => {
  for (const [name,{file:f}] of Object.entries(PIECES)) {
    const whole = open(name), mine = [...sent].filter(([n]) => n.startsWith(f.slice(0,-4)+'-')), first = readPack(answer(mine[0][0]) && mine[0][1].buffer.slice(mine[0][1].byteOffset,mine[0][1].byteOffset+mine[0][1].length))
    assert.deepEqual(first.list,{...whole.list,each:EACH})
    const all = Buffer.concat([Buffer.from(first.buffer).subarray(first.base),...mine.slice(1).map(m => m[1])])
    assert.ok(all.equals(Buffer.from(whole.buffer).subarray(whole.base)),name)
    assert.ok(mine.every(m => m[1].length < 460e3),name)
  }
})

function bench(chapter = 1) {
  const log = {started:[],ramps:[]}, packs = Object.fromEntries(Object.entries(PIECES).map(([n,p]) => [p.file,n]))
  const param = name => ({value:0,setValueAtTime(v) { this.value = v },setTargetAtTime(v,t,c) { this.value = v; log.ramps.push([name,v,t,c]) },linearRampToValueAtTime() {},cancelScheduledValues() {}})
  const bell = {state:'running',currentTime:0,destination:{},alive:0,
    createGain:() => ({gain:param('gain'),connect:to => to,disconnect() {}}),
    createBiquadFilter:() => ({frequency:param(),Q:param(),gain:param('words'),connect:to => to,disconnect() {}}),
    createBufferSource:() => { const s = {connect:to => to,start(at,from) { bell.alive++; log.started.push([at,from]) },stop(at) { s.end = at ?? bell.currentTime; sources.push(s) },onended:null}; return s },
    decodeAudioData:async b => ({length:b.byteLength,numberOfChannels:2})}
  const sources = [], gets = []
  let slow = null
  const get = async name => { gets.push(name); if (slow) await slow; return answer(name) }
  let music = true
  const score = createScore({ctx:() => bell,wanted:() => music,chapter,get,url:n => n})
  const rest = () => new Promise(done => setImmediate(done))
  const run = async (s, how, dt = .1) => { for (let t = 0; t < s; t += dt) { bell.currentTime += dt; for (const x of sources.splice(0)) if (x.end <= bell.currentTime) { bell.alive--; x.onended?.() } else sources.push(x); score.step(dt,how); await rest(); await rest() } }
  return {bell,log,score,run,gets,packs,music(on) { music = on },hang(p) { slow = p }}
}
test('part after part without a hole, round the loop, never more than two or three of them open', async () => {
  const {score,run,log,bell} = bench()
  await run(300,{mood:'walk'})
  const list = open('the-long-dark').list, long = PIECES['the-long-dark'].long
  assert.ok(300 > long*1.5)
  let at = log.started[0][0], k = 0
  for (const [start,from] of log.started) {
    assert.ok(Math.abs(start-at-(k ? -.02 : 0)) < 1e-3,'part '+k)
    assert.ok(from >= .1 && from < .16)
    at += list.parts[k < list.parts.length ? k : list.loop+(k-list.parts.length)%(list.parts.length-list.loop)][2]
    k++
  }
  assert.ok(bell.alive <= 3)
  assert.ok(score.kept.open < 6e6,'as the bench has it')
})
test('one gives way to the other; after a death nothing for a while', async () => {
  const {score,run} = bench()
  await run(5,{mood:'fight'})
  assert.equal(score.playing,'juggernaut')
  assert.equal(score.on,true)
  await run(.3,{mood:'boss'})
  assert.equal(score.playing,'goliath')
  assert.equal(score.voices.length,2)
  await run(FADE.fight*1.3+.5,{mood:'boss'})
  assert.equal(score.voices.length,1)
  await run(STILL-.5,{mood:'sorrow'})
  assert.equal(score.playing,null)
  await run(1,{mood:'sorrow'})
  assert.equal(score.playing,'she-moved-mountains')
  await run(3,{mood:null})
  assert.equal(score.voices.length,0)
})
test('lower under a word and under his own shot; his radio only on the way', async () => {
  const {score,run} = bench()
  await run(2,{mood:'walk'})
  const db = () => 20*Math.log10(score.level)-20-VOICE, near = (a, b) => assert.ok(Math.abs(a-b) < 1.01,a+' '+b)
  near(db(),UNDER.still)
  assert.equal(score.on,false)
  await run(.2,{mood:'walk',talk:true,said:true})
  near(db(),UNDER.words)
  await run(.2,{mood:'walk',talk:true})
  near(db(),UNDER.words)
  assert.equal(score.on,true)
  await run(5,{mood:'walk'})
  assert.equal(score.on,false)
  score.shot(); await run(.1,{mood:'walk'})
  near(db(),UNDER.still+UNDER.shot)
  await run(5,{mood:'walk',quiet:true})
  assert.equal(score.playing,null)
  await run(2,{mood:'fight',quiet:true})
  assert.equal(score.playing,'juggernaut')
})
test('paused it stops and goes on where it was; off it is off, and nothing is fetched', async () => {
  const {score,run,log,bell,music,gets} = bench()
  await run(20,{mood:'walk'})
  score.hold(true)
  await new Promise(done => setTimeout(done,320))
  assert.equal(score.voices.length,0)
  const n = log.started.length
  await run(3,{mood:'walk'})
  assert.equal(log.started.length,n)
  score.hold(false)
  await run(1,{mood:'walk'})
  assert.ok(log.started[n][1] > 1,'in the middle of a part')
  music(false)
  await run(5,{mood:'fight'})
  assert.equal(score.voices.length,0)
  const quiet = bench()
  quiet.music(false)
  await quiet.run(10,{mood:'fight'})
  assert.deepEqual(quiet.gets,[])
  quiet.bell.state = 'suspended'; quiet.music(true)
  await quiet.run(1,{mood:'fight'})
  assert.deepEqual(quiet.gets,[],'nor before the first tap')
  assert.ok(gets.length >= 1)
})
test('a file that does not come is asked for again later, and what plays goes on', async () => {
  let fail = true
  const {bell} = bench(), score = createScore({ctx:() => bell,get:async name => { if (fail && name.startsWith('goliath')) return {ok:false}; return answer(name) },url:n => n})
  const run = async (s, mood) => { for (let t = 0; t < s; t += .1) { bell.currentTime += .1; score.step(.1,{mood}); await new Promise(done => setImmediate(done)) } }
  await run(2,'fight'); await run(5,'boss')
  assert.equal(score.playing,'juggernaut')
  fail = false
  await run(20,'boss')
  assert.equal(score.playing,'goliath')
})
test('the radio is off till it is asked for; a station chosen by hand stays', () => {
  const store = more => { const m = new Map(Object.entries(more)); return {getItem:k => m.get(k) ?? null,setItem:(k,v) => m.set(k,v),removeItem:k => m.delete(k)} }
  const now = more => { const s = store(more); settle(s); return [power(s).on,s.getItem('swing-tune')] }
  assert.deepEqual(now({}),[false,null])
  assert.deepEqual(now({'swing-radio':'wnyc'}),[true,null])
  assert.deepEqual(now({'swing-radio':'wnyc','swing-tune':'off'}),[false,null])
  assert.deepEqual(now({'swing-radio-on':'off','swing-tune':'off'}),[false,'off'])
  const s = store({}), p = power(s); p.on = true
  assert.equal(power(s).on,true)
})
test('of a piece no more is fetched than is about to be heard; a file that comes late makes a hole, and no part is lost', async () => {
  const a = bench()
  await a.run(10,{mood:'walk'})
  assert.equal(a.gets.length,2,'the next half minute, well ahead')
  await a.run(20,{mood:'walk'})
  assert.ok(a.gets.filter(n => n.startsWith('the-long-dark')).length <= 3,a.gets)
  assert.ok(a.gets.every(n => n.startsWith('the-long-dark')),'and nothing of another piece')
  assert.equal(new Set(a.gets).size,a.gets.length)
  const b = bench()
  await b.run(2,{mood:'walk'})
  let come
  b.hang(new Promise(done => { come = done }))
  await b.run(60,{mood:'walk'})
  const list = open('the-long-dark').list
  assert.equal(b.log.started.length,2*EACH)
  b.hang(null); come()
  await b.run(3,{mood:'walk'})
  const [at,from] = b.log.started[2*EACH]
  assert.ok(Math.abs(at-b.bell.currentTime) < 3.2 && from < .2,'the ninth, from its beginning')
  assert.ok(list.parts.length > 2*EACH)
})
