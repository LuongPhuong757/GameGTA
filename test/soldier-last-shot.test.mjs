import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {FILE,GONE,createLastShot} from '../src/soldier/story/last-shot.js'
import {createStealth} from '../src/soldier/story/stealth.js'
import {createSpeech,keyOf} from '../src/soldier/speech.js'
import {PACKS} from '../src/soldier/speech-table.js'
import {met} from '../src/soldier/story/director.js'
import {HIDES} from '../src/soldier/story/kyoto.js'
import {moodOf,toneOf} from '../src/soldier/mood.js'
import {four} from '../src/soldier/story/four.js'
import {fileOf} from '../worker/files.js'

// A context whose gains write down what is done to them.
function bell() {
  const b = {state:'running',currentTime:10,destination:{},made:[],
    param:(value = 1) => { const p = {value,log:[]}; for (const n of ['cancelScheduledValues','setValueAtTime','linearRampToValueAtTime','setTargetAtTime','exponentialRampToValueAtTime']) p[n] = (...a) => { p.log.push([n,...a]); return p }; return p},
    node:o => { const n = {connect:to => to,disconnect() {},...o}; b.made.push(n); return n },
    createGain:() => b.node({gain:b.param()}),createBiquadFilter:() => b.node({frequency:b.param(),Q:b.param(),gain:b.param()}),createOscillator:() => b.node({frequency:b.param(),start() {},stop() {}}),
    createStereoPanner:() => b.node({pan:b.param()}),createBuffer:(_, n) => ({getChannelData:() => new Float32Array(n)}),sampleRate:8000,
    createBufferSource:() => b.node({source:true,start(...a) { this.started = a },stop(at) { this.stopped = at }}),
    decodeAudioData:data => Promise.resolve({duration:3,sampleRate:48000,bytes:data.byteLength,getChannelData:() => new Float32Array(10).fill(1)})}
  return b
}
const settled = () => new Promise(done => setTimeout(done,5))

test('the shot is a file of its own, sent as it is, and never coded with loss', () => {
  const file = new URL('../data/music/'+FILE,import.meta.url)
  assert.ok(existsSync(file),FILE)
  assert.equal(readFileSync(file).subarray(0,4).toString(),'fLaC')
  assert.ok(readFileSync(file).length < 4e5)
  assert.ok(fileOf('/music/'+FILE))
  assert.match(readFileSync(new URL('../data/music/CREDITS.md',import.meta.url),'utf8'),/phat-sung/)
})

test('everything else stops on it: her voice, the city, what the game sounds; and the shot goes past all that', async () => {
  const b = bell(), did = [], voice = {bell:() => b,drop:(...a) => did.push(['city',...a]),bare:act => act(b,{bare:true}),speech:{cut:s => did.push(['cut',s])}}, kicks = []
  const last = createLastShot({voice,lens:{kick:(...a) => kicks.push(a)},get:async () => ({ok:true,arrayBuffer:async () => new ArrayBuffer(8)}),url:n => n,page:null})
  for (let k = 0; k < 4; k++) { last.ready(); await settled() }
  assert.ok(last.here)
  last.fire(true)
  assert.deepEqual(did,[['cut',GONE.rest],['city',GONE.city,GONE.back]])
  assert.equal(b.made.filter(n => n.source && n.started).length,1)
  last.fire(false)
  assert.ok(kicks[0][0] > .05 && kicks[1][0] < kicks[0][0])
  // Without its file there is still a shot.
  assert.ok(b.made.length > 4)
})

test('speech.cut: the voice is gone in milliseconds though it was already fading, and what sounds under it stays shut', async () => {
  const b = bell(), who = 'Vy', text = four.beats.find(o => o.when?.brother === 'dead' && o.spares).lines[0][1], key = keyOf(who,text)
  const list = JSON.stringify({[key]:[0,4]}), pack = new Uint8Array(4+list.length+4)
  new DataView(pack.buffer).setUint32(0,list.length,true); pack.set(new TextEncoder().encode(list),4)
  const speech = createSpeech({ctx:() => b,get:async () => ({ok:true,arrayBuffer:async () => pack.buffer}),url:n => n,env:{performance}})
  speech.under(b,{})
  await speech.fetch(Object.keys(PACKS))
  assert.ok(speech.say(who,text,{low:.48}) > 2)
  await settled()
  const gain = b.made.filter(n => n.gain?.value === .48).at(-1)
  assert.ok(gain && speech.heard,'as low as it is asked for')
  speech.stop()
  speech.cut(1.6)
  assert.deepEqual(gain.gain.log.slice(-3).map(l => l[0]),['cancelScheduledValues','setValueAtTime','linearRampToValueAtTime'])
  assert.ok(gain.gain.log.at(-1)[2]-10 < .006)
  const under = b.made.find(n => n.gain?.log.some(l => l[0] === 'setTargetAtTime' && l[2] === 11.6))
  assert.ok(under,'opens again after 1.6 s')
  speech.cut(); speech.cut()
})

test('every machine hears it once, at the word; nobody who comes later does', () => {
  const heard = [], env = id => ({motor:{position:new Vector3(),velocity:new Vector3()},arms:{shots:0,kick:0,gun:{muzzle:[0,0,0]}},player:{down:false},foes:{men:[],hunters:0,enlist:() => null,dismiss() {}},battle:{heard() {}},ground:null,say:n => heard.push(n),
    crew:{self:{id},list:[],up:() => [],off:() => 5,nearest:() => ({id:0,position:new Vector3()})},last:{ready() {},fire:mine => heard.push([id,mine])}})
  const spares = () => ({from:[0,-2],stand:[0,0],away:[[0,-9]],fate:'brother',shot:'brother-shot'}), story = {beat:{spares:true}}
  const now = {at:6,said:4,queue:[],broken:{},facts:{brother:'dead'},run:{rolls:{}}}
  const [host,guest,late] = [0,1,2].map(id => createStealth(env(id),{teams:[],spares}))
  host.step(1/60,now,story); guest.watch(1/60,[[-2,0,0]],now,story)
  assert.deepEqual(heard,[])
  now.broken['brother-shot'] = 1
  for (let k = 0; k < 5; k++) { host.step(1/60,now,story); guest.watch(1/60,[[-2,0,0]],now,story); late.watch(1/60,[],now,story) }
  assert.deepEqual(heard,[[0,false],[1,false]].map(([id]) => [id,heard.find(h => h[0] === id)[1]]))
  host.reset(now); host.step(1/60,now,story)
  assert.equal(heard.length,2)
})

test('no music from her cry to the commander\'s last word, though there was shooting; and he counts nobody', () => {
  const after = four.beats.filter(b => b.kind === 'talk' && b.spares && b.when?.brother === 'dead')
  for (const b of after) assert.equal(moodOf({kind:'talk',tone:toneOf(b,4),hot:true,near:true}),null)
  // One of them is played, whatever the dice and however he got there.
  for (const kyoto of ['quiet','loud']) for (const [k,h] of HIDES.entries()) {
    const on = after.slice(1).filter(b => met(b.when,{brother:'dead',kyoto}) && (!b.roll || b.roll[1] === k))
    assert.equal(on.length,1,kyoto+k)
    if (kyoto === 'quiet') assert.ok(on[0].lines[0][1].includes(h.post))
  }
  const said = four.beats.flatMap(b => b.lines ?? []).filter(l => l[0] === 'Lính Hoàn Cầu').map(l => l[1]).join('\n')
  assert.match(said,/Chốt bờ hồ/)
  assert.doesNotMatch(said,/[Mm]ột (người|tên)|giết|chết/)
})
