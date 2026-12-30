// The squad's talk (src/squad/voice*.js): what goes over the line and what is
// made of rubbish, both ways to pack the sound, when a microphone is heard,
// how a voice is put together again, and that the game's own words go on.
import test from 'node:test'
import assert from 'node:assert/strict'
import {ADPCM,BEHIND,CAN,EAR,FULL,LONGEST_VOICE,MIC,OPUS,STATE,VOICE_RATE,frame,spoken,unframe} from '../src/squad/voice-wire.js'
import {BLOCK,RATE,createGate} from '../src/squad/voice-gate.js'
import {PACK,canOpus,createCoder,createReader,evener,filler,opened,pressed,thinner} from '../src/squad/voice-codec.js'
import {Jitter} from '../src/squad/voice-worklet.js'
import {createVoice} from '../src/squad/voice.js'
import {createLink} from '../src/squad/link.js'
import {createRooms,pack,unpack,RATE as WORDS,ROOM} from '../src/squad/room.js'
import {wordsOf} from '../src/squad/voice-ui.js'

const tone = (n, {f = 300, level = .3, from = 0} = {}) => Float32Array.from({length:n},(_,i) => Math.sin(2*Math.PI*f*(i+from)/RATE)*level)
const rms = a => Math.sqrt(a.reduce((s,v) => s+v*v,0)/a.length)
const steepest = a => { let d = 0; for (let i = 1; i < a.length; i++) d = Math.max(d,Math.abs(a[i]-a[i-1])); return d }
const random = (seed => () => (seed = seed*16807%2147483647)/2147483647)(42)
const noise = (n, level) => Float32Array.from({length:n},() => (random()*2-1)*level)

test('a packet comes out as it went in, and never passes for a word of the game', () => {
  const bytes = frame({to:0,kind:OPUS,seq:65535,fresh:true,body:[7,8,9]})
  assert.ok(spoken(bytes))
  assert.equal(unpack(bytes),null)
  for (const data of [{a:1},[1],'x',1,null]) assert.ok(!spoken(pack(1,data)))
  bytes[0] = 2
  const {body,...rest} = unframe(bytes)
  assert.deepEqual(rest,{who:2,kind:OPUS,seq:65535,fresh:true,last:false})
  assert.deepEqual([...body],[7,8,9])
  for (const bad of [[],[1],[1,1],[1,1,1,0,0],[0,1,1,0,0,5],[9,1,1,0,0,5],[1,1,33,0,0,5],[1,2,1,0,0,5],new Array(LONGEST_VOICE+1).fill(1)]) assert.equal(unframe(Uint8Array.from(bad)),null)
})

test('without Opus the voice goes at 4 bits a sample and is still itself', () => {
  const thin = thinner(), fill = filler(), state = {v:0,k:0}, back = []
  let longest = 0
  for (let k = 0; k < 25; k++) {
    const bytes = pressed(thin(tone(PACK,{from:k*PACK})),state)
    longest = Math.max(longest,bytes.length)
    back.push(...fill(opened(bytes)))
  }
  assert.ok(longest+5 <= 330,'40 ms in '+longest)
  assert.equal(back.length,25*PACK)
  // The two low passes hold it back by their middles, 62 samples in all.
  const was = tone(back.length,{from:-62}).subarray(9600), now = Float32Array.from(back.slice(9600))
  assert.ok(rms(now.map((v,i) => v-was[i])) < rms(was)*.05)
  assert.equal(opened(Uint8Array.of(0,0,89,1)),null)
  assert.equal(opened(Uint8Array.of(0,0)),null)
})

test('a microphone at another rate comes to 48 kHz without a seam', () => {
  const even = evener(44100), out = []
  for (let k = 0; k < 50; k++) out.push(...even(Float32Array.from({length:882},(_,i) => Math.sin(2*Math.PI*300*(k*882+i)/44100)*.3)))
  assert.ok(Math.abs(out.length-48000) < 8)
  assert.ok(steepest(out) < 2*Math.PI*300/48000*.3*1.05)
  assert.ok(Math.abs(rms(out)-.3/Math.SQRT2) < .003)
})

test('the coder takes Opus only where all can read it, and does without once it breaks', async () => {
  const got = []
  const env = {AudioEncoder:class { static isConfigSupported = async config => ({supported:config.codec === 'opus'}); constructor(init) { this.init = init; this.encodeQueueSize = 0 } configure() {} close() {}
      encode(data) { if (env.fault) { this.init.error(new Error()); throw new Error() } this.init.output({byteLength:4,timestamp:data.timestamp,copyTo:to => to.fill(5)}) }},
    AudioData:class { constructor(o) { Object.assign(this,o) } close() {} }}
  assert.deepEqual(await canOpus(env),{encode:true,decode:false})
  assert.deepEqual(await canOpus({}),{encode:false,decode:false})
  const coder = createCoder(p => got.push(p),env)
  coder.take(tone(PACK),{fresh:true},true)
  coder.take(tone(PACK),{last:true},true)
  coder.take(tone(PACK),{},false)
  env.fault = true
  coder.take(tone(PACK),{},true)
  coder.take(tone(PACK),{},true)
  assert.deepEqual(got.map(p => [p.kind,p.fresh,p.last]),[[OPUS,true,false],[OPUS,false,true],[ADPCM,false,false],[ADPCM,false,false],[ADPCM,false,false]])
})

test('the reader marks what is missing, and rubbish does it no harm', () => {
  const got = [], reader = createReader((samples, note) => got.push([samples.length,note.cut,note.last]),{})
  const body = pressed(new Float32Array(640))
  reader.take({kind:ADPCM,seq:0,fresh:true,body})
  reader.take({kind:ADPCM,seq:1,body})
  reader.take({kind:ADPCM,seq:3,body,last:true})
  assert.deepEqual(got.map(g => [g[0],!!g[1],!!g[2]]),[[1920,true,false],[1920,false,false],[1920,true,true]])
  let made = 0, clock = 0
  const env = {AudioDecoder:class { constructor(init) { this.init = init; made++ } configure() {} decode() { this.init.error(new Error()); throw new Error() } close() {}},EncodedAudioChunk:class {}}
  const hurt = createReader(() => assert.fail(),env,() => clock)
  for (let k = 0; k < 100; k++) { hurt.take({kind:OPUS,seq:k,body:Uint8Array.of(255,1,2)}); clock += 10 }
  assert.ok(made <= 3,'not made anew for every bad packet')
  hurt.take({kind:ADPCM,seq:0,body:new Uint8Array(1000)})
  hurt.take({kind:ADPCM,seq:0,body:Uint8Array.of(1)})
})

// ---- when a microphone is heard ---------------------------------------------
const run = (gate, samples) => { const out = []; for (let k = 0; k+BLOCK <= samples.length; k += BLOCK) out.push(...gate.take(samples.slice(k,k+BLOCK)).map(b => ({...b,at:k/BLOCK}))); return out }

test('nothing is sent of a quiet room, and a word goes whole', () => {
  const gate = createGate()
  assert.equal(run(gate,noise(RATE*5,.002)).length,0)
  // A word of .4 s that swells up over 60 ms.
  const word = noise(RATE*2,.002)
  for (let i = 0; i < RATE*.4; i++) word[RATE/2+i] += Math.sin(2*Math.PI*180*i/RATE)*.2*Math.min(1,i/(RATE*.06))
  const sent = run(gate,word)
  assert.ok(sent[0].fresh && sent.at(-1).last && !gate.open)
  assert.equal(sent.filter(b => b.fresh).length,1)
  // It opened after the word began, yet what is sent begins before it.
  const opened = sent[0].at, before = sent.filter(b => b.at === opened).length
  assert.ok(opened <= 25+3,'opens within 60 ms')
  assert.ok(opened-before+1 <= 23,'and sends from before the word')
  const seconds = sent.length*.02
  assert.ok(seconds > .8 && seconds < 1.15,'the word and half a second more: '+seconds)
})

test('a pause between words does not cut, a click does not open, and a fan is got used to', () => {
  const gate = createGate(), talk = noise(RATE*3,.002)
  for (const from of [.5,1.2,1.9]) for (let i = 0; i < RATE*.35; i++) talk[RATE*from+i|0] += Math.sin(i*.03)*.15
  assert.equal(run(gate,talk).filter(b => b.fresh).length,1)
  const click = noise(RATE,.002)
  click.fill(.5,20000,20300)
  assert.equal(run(createGate(),click).length,0)
  const fan = createGate()
  run(fan,noise(RATE*2,.002))
  run(fan,noise(RATE*20,.03))
  assert.equal(fan.open,false)
  assert.equal(run(fan,noise(RATE*2,.03)).length,0)
  // Digital silence, as some microphones give at first, and then a voice.
  const mute = createGate()
  run(mute,new Float32Array(RATE))
  assert.ok(run(mute,tone(RATE/2)).length > 20)
})

// ---- a voice put together again ---------------------------------------------
/* Packets of a tone at the times given, in seconds, and what is heard. */
function listen(times, {seconds = 3, rate = RATE, level = .3, sound = new Jitter(rate), skip = []} = {}) {
  const out = new Float32Array(Math.round(seconds*rate/128)*128)
  let k = 0, n = 0, deepest = 0
  for (let i = 0; i < out.length; i += 128) {
    for (; n < times.length && times[n] <= i/rate; n++) { if (!skip.includes(n)) sound.push(tone(PACK,{from:n*PACK,level}),{cut:skip.includes(n-1),last:n === times.length-1}); k++ }
    sound.pull(out.subarray(i,i+128))
    if (i > rate) deepest = Math.max(deepest,sound.depth)
  }
  return {out,sound,deepest}
}
const steady = (n, late = () => 0) => Array.from({length:n},(_,k) => k*.04+late(k))
// The steepest a tone of 300 Hz at .3 goes from one sample to the next, and
// a fade of 5 ms over it: more than that is a click.
const SMOOTH = 2*Math.PI*300/RATE*.3+.3/240+.002

test('packets in time are heard as one sound, soon, and without a click', () => {
  for (const rate of [48000,44100]) {
    const {out,sound,deepest} = listen(steady(50),{rate})
    assert.equal(sound.dry,0)
    assert.ok(steepest(out) < SMOOTH*48000/rate)
    const starts = out.findIndex(v => Math.abs(v) > .01)/rate
    assert.ok(starts < .1,'heard after '+starts)
    assert.ok(deepest <= .13,'held '+deepest)
    assert.ok(Math.abs(rms(out.subarray(rate/2,rate*1.5))-.3/Math.SQRT2) < .005)
    assert.equal(rms(out.subarray(rate*2.5|0)),0)
  }
})

test('packets that jitter get a longer reserve, and one that is lost makes no click', () => {
  const {out,sound} = listen(steady(150,k => k%7 === 3 ? .09 : 0).sort((a,b) => a-b),{seconds:7})
  assert.ok(sound.dry <= 3,'ran dry '+sound.dry)
  assert.ok(steepest(out) < SMOOTH)
  const holes = listen(steady(50),{skip:[10,20,21]})
  assert.ok(steepest(holes.out) < SMOOTH)
  assert.ok(rms(holes.out.subarray(RATE,RATE*1.5)) > .15)
})

test('what comes late in a heap is caught up with', () => {
  // Nothing for .5 s, then all of it at once: played a little faster.
  const slow = listen(steady(250,k => k >= 25 && k < 38 ? 1.5-k*.04 : 0),{seconds:12})
  assert.ok(steepest(slow.out) < SMOOTH*1.08)
  assert.ok(slow.sound.depth <= .1)
  // Two seconds: jumped over at once.
  const sound = new Jitter(RATE), out = new Float32Array(RATE*1.28|0)
  for (let k = 0; k < 45; k++) sound.push(tone(PACK,{from:k*PACK}))
  for (let i = 0; i < out.length; i += 128) { if (i%PACK < 128) sound.push(tone(PACK,{from:(45+i/PACK|0)*PACK})); sound.pull(out.subarray(i,Math.min(out.length,i+128))) }
  assert.ok(sound.depth < .2,'still behind by '+sound.depth)
  assert.ok(steepest(out) < SMOOTH*1.08)
  // More than it can hold is refused, not written over what is being heard.
  const full = new Jitter(RATE)
  for (let k = 0; k < 500; k++) full.push(tone(PACK))
  assert.ok(full.depth <= 2)
})

// ---- through the server ---------------------------------------------------------
const page = () => { const got = []; return {got,full:[],send(b, full) { got.push(b); this.full.push(full) },close() {}} }
function room(n) {
  const rooms = createRooms(), pages = Array.from({length:n},page)
  const seats = pages.map((p,k) => rooms.join(p,{code:'ABCD',key:'key-number-'+k,mode:'1'},0))
  return {pages,seats,clear() { for (const p of pages) p.got.length = p.full.length = 0 }}
}

test('the server passes a voice on under its sender, apart from the words of the game', () => {
  const {pages,seats,clear} = room(3), voice = frame({kind:OPUS,seq:4,body:new Uint8Array(120).fill(9)})
  clear()
  seats[1].receive(voice,0)
  assert.deepEqual(pages.map(p => p.got.length),[1,0,1])
  const heard = unframe(pages[0].got[0])
  assert.equal(heard.who,2)
  assert.equal(heard.body.length,120)
  assert.equal(pages[0].full[0],BEHIND,'left out for a page that is behind')
  seats[1].receive(pack(0,{a:1}),0)
  assert.equal(pages[0].full[1],undefined,'and the words of the game are not')
  // As much talk as one likes takes none of the game's share, nor the other way.
  clear()
  for (let k = 0; k < 500; k++) seats[1].receive(voice,10)
  assert.equal(pages[0].got.length,VOICE_RATE-1)
  for (let k = 0; k < WORDS-1; k++) seats[1].receive(pack(0,{k}),20)
  assert.equal(pages[0].got.filter(b => !spoken(b)).length,WORDS-1)
  clear()
  seats[1].receive(frame({kind:OPUS,body:new Uint8Array(LONGEST_VOICE)}),2000)
  seats[1].receive(frame({to:ROOM,kind:OPUS,body:[1]}),2000)
  seats[1].receive(frame({to:77,kind:OPUS,body:[1]}),2000)
  assert.deepEqual(pages.map(p => p.got.filter(b => !('took' in unpack(b).data)).length),[0,0,0])
})

test('a line that is full takes no voice, and what comes of others goes by the game', () => {
  let socket = null
  const was = globalThis.WebSocket, heard = [], sent = []
  globalThis.WebSocket = class { constructor() { socket = this; this.readyState = 1; this.bufferedAmount = 0 } send(b) { sent.push(b) } close() {} }
  try {
    const link = createLink({code:'ABCD',mode:'1',key:'key-number-1',place:{href:'http://a.b/'},on:{room() {},voice:b => heard.push(b)}})
    assert.equal(link.raw(Uint8Array.of(1),FULL),false)
    socket.onopen()
    assert.equal(link.raw(Uint8Array.of(1),FULL),true)
    socket.bufferedAmount = FULL+1
    assert.equal(link.raw(Uint8Array.of(1),FULL),false)
    link.send(0,{a:1})
    assert.equal(sent.length,2)
    socket.onmessage({data:frame({to:2,kind:OPUS,body:[1]}).buffer})
    socket.onmessage({data:pack(2,{me:1}).buffer})
    assert.equal(heard.length,1)
    assert.equal(link.inbox.length,1)
  } finally { globalThis.WebSocket = was }
})

// ---- the switches -------------------------------------------------------------------
const wait = () => new Promise(done => setTimeout(done,5))
function browser({secure = true, refuse = null, kept = {}} = {}) {
  const asked = [], tracks = [], sent = [], nodes = [], contexts = []
  const store = values => ({values,getItem:k => values[k] ?? null,setItem(k, v) { values[k] = String(v) }})
  const node = () => ({gain:{value:1,setTargetAtTime(v) { this.value = v }},threshold:{},ratio:{},attack:{},release:{},connect:to => to,disconnect() {}})
  const env = {isSecureContext:secure,sessionStorage:store(kept),localStorage:store({}),addEventListener() {},removeEventListener() {},
    navigator:{mediaDevices:secure ? {async getUserMedia(o) { asked.push(o); if (refuse) throw Object.assign(new Error(),{name:refuse}); const t = {live:true,stop() { this.live = false }}; tracks.push(t); return {getTracks:() => [t]} }} : undefined},
    AudioContext:class { constructor() { contexts.push(this); this.state = 'running'; this.sampleRate = 48000; this.currentTime = 0; if (secure) this.audioWorklet = {addModule:async () => {}} } createGain = node; createDynamicsCompressor = node; createMediaStreamSource = node; createScriptProcessor = node; async resume() { this.state = 'running' } async suspend() { this.state = 'suspended' } async close() { this.state = 'closed' }},
    AudioWorkletNode:class { constructor(_, name) { Object.assign(this,node()); this.name = name; this.port = {posted:[],postMessage(m) { this.posted.push(m) }}; nodes.push(this) }}}
  const voice = createVoice({env,raw:b => { sent.push(b); return true }})
  const speak = () => { const {port} = nodes.findLast(n => n.name === 'squad-voice-take'); for (let k = 0; k < 40; k++) port.onmessage?.({data:tone(BLOCK,{from:k*BLOCK})}) }
  return {env,voice,asked,tracks,sent,nodes,contexts,speak,packets:() => sent.map(b => { b[0] = 1; return unframe(b) })}
}
const said = (who, flags) => frame({to:who,kind:STATE,body:[flags]})

test('alone no microphone is asked for and nothing runs; in a room the switch opens it and stops it', async () => {
  const b = browser(), {voice} = b
  voice.flipMic()
  await wait()
  assert.deepEqual([b.asked.length,b.contexts.length,voice.state],[0,0,'off'])
  voice.flipMic(false)
  voice.room({welcome:1,host:1,here:[1,2]})
  await wait()
  assert.deepEqual([b.asked.length,b.contexts.length],[0,0])
  voice.flipMic()
  await wait()
  assert.equal(voice.state,'on')
  assert.deepEqual(b.asked[0].audio,{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:{ideal:1}})
  // Nobody listens yet: nothing is sent.
  b.speak()
  assert.ok(voice.talking)
  assert.equal(b.packets().filter(p => p.kind !== STATE).length,0)
  voice.hear(said(2,EAR))
  b.speak()
  const packets = b.packets().filter(p => p.kind !== STATE)
  assert.ok(packets.length > 10 && packets.every(p => p.kind === ADPCM))
  voice.flipMic()
  assert.equal(b.tracks[0].live,false,'the browser\'s sign goes out')
  assert.equal(b.packets().at(-1).body[0]&MIC,0,'and the others are told')
  b.speak()
  assert.equal(b.packets().filter(p => p.kind !== STATE).length,packets.length)
  voice.flipMic()
  await wait()
  voice.leave()
  assert.deepEqual([b.tracks[1].live,voice.mic,b.contexts[0].state,b.env.sessionStorage.values['squad-mic']],[false,false,'closed','off'])
})

test('the microphone is on again in the next chapter, and off again before it has opened', async () => {
  const b = browser({kept:{'squad-mic':'on'}})
  assert.equal(b.asked.length,0)
  b.voice.room({welcome:2,host:1,here:[1,2]})
  await wait()
  assert.equal(b.voice.state,'on')
  // The line comes back by itself: the same track goes on.
  b.voice.lost()
  b.voice.room({welcome:2,host:1,here:[1,2]})
  await wait()
  assert.deepEqual([b.asked.length,b.tracks[0].live],[1,true])
  b.voice.flipMic()
  b.voice.flipMic()
  b.voice.flipMic()
  await wait()
  assert.ok(b.tracks.every(t => !t.live))
  assert.equal(b.voice.state,'off')
})

test('why there is no microphone is said, and the others are heard all the same', async () => {
  for (const [how,state] of [[{refuse:'NotAllowedError'},'denied'],[{refuse:'NotFoundError'},'none'],[{refuse:'NotReadableError'},'busy'],[{secure:false},'insecure']]) {
    const b = browser(how), {voice} = b
    voice.room({welcome:1,host:1,here:[1,2]})
    voice.flipMic()
    await wait()
    assert.deepEqual([voice.state,voice.mic],[state,false])
    assert.ok(wordsOf(voice)[0].length > 20 && wordsOf(voice)[1].length > 5)
    voice.hear(said(2,MIC|EAR))
    const body = pressed(new Float32Array(640))
    // The first finds no player yet.
    voice.hear(frame({to:2,kind:ADPCM,seq:0,body}))
    await wait()
    assert.ok(voice.speaks(2))
    voice.hear(frame({to:2,kind:ADPCM,seq:1,last:true,body}))
    assert.ok(!voice.speaks(2))
    const heard = b.nodes.find(n => n.name === 'squad-voice-play')
    assert.equal(heard ? heard.port.posted.length : -1,how.secure === false ? -1 : 1)
  }
})

test('whatever a page sends, the talk does not break', async () => {
  const b = browser(), {voice} = b
  voice.room({welcome:1,host:1,here:[1,2]})
  voice.hear(said(2,MIC|EAR|CAN))
  await wait()
  for (let k = 0; k < 3000; k++) {
    const bytes = Uint8Array.from({length:random()*60|0},() => random()*256)
    if (bytes.length > 2 && k%4) { bytes[0] = 2; bytes[1] = 1; bytes[2] = [OPUS,ADPCM,STATE][k%3] }
    voice.hear(bytes)
    if (k%50 === 0) await wait()
  }
  // The loudspeaker off: nothing more is made of what comes.
  voice.flipEar(false)
  const n = b.nodes.length
  voice.hear(frame({to:2,kind:ADPCM,body:pressed(new Float32Array(640))}))
  assert.equal(b.nodes.length,n)
  assert.equal(b.packets().at(-1).body[0]&EAR,0)
})
