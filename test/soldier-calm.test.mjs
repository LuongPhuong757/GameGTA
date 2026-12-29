// The quiet music, and the radio that is still while it plays (src/soldier/calm.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createCalm,LEVEL,LINGER,MUSIC} from '../src/soldier/calm.js'

function bench() {
  const log = {levels:[],started:0,stopped:0}
  const node = more => ({connect(to) { return to },disconnect() {},...more})
  const bell = {state:'running',currentTime:0,destination:{},decodeAudioData:async () => ({duration:49}),
    createGain:() => node({gain:{value:1,setTargetAtTime:v => log.levels.push(v)}}),
    createBufferSource:() => node({start() { log.started++ },stop() { log.stopped++ }})}
  return {log,bell,get:async () => ({ok:true,arrayBuffer:async () => new ArrayBuffer(8)})}
}
const rest = () => new Promise(done => setTimeout(done,5))
test('the music is there', () => assert.ok(existsSync(new URL('../data/voices/'+MUSIC,import.meta.url))))
test('quiet music under a film, quieter under its words, and gone some seconds after the last', async () => {
  const {log,bell,get} = bench(), calm = createCalm({ctx:() => bell,get,url:n => n})
  calm.step(.1,{})
  assert.equal(calm.on,false)
  calm.step(.1,{film:true}); await rest()
  calm.step(.1,{film:true})
  assert.equal(calm.level,LEVEL.film)
  calm.step(.1,{film:true,talk:true,said:true})
  assert.equal(calm.level,LEVEL.words)
  for (let t = 0; t < LINGER-.2; t += .1) calm.step(.1,{})
  assert.ok(calm.on,'it stays between two lines')
  for (let t = 0; t < 1; t += .1) calm.step(.1,{})
  assert.equal(calm.on,false)
  assert.equal(calm.level,0)
  for (let t = 0; t < 7; t += .1) calm.step(.1,{})
  assert.deepEqual([log.started,log.stopped,calm.playing],[1,1,false])
})
test('the radio is still for talk though no sound may be made, or no music is wanted', async () => {
  const none = createCalm({ctx:() => null})
  none.step(.1,{talk:true})
  assert.equal(none.on,true)
  const {bell,get} = bench(), off = createCalm({ctx:() => bell,wanted:() => false,get,url:n => n})
  off.step(.1,{talk:true}); await rest(); off.step(.1,{talk:true})
  assert.deepEqual([off.on,off.level],[true,0])
})
