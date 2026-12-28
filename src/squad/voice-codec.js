// The sound of a voice packed for the way: Opus where the browser has it
// (WebCodecs), or else ADPCM at 16 kHz, 4 bits a sample, which any page can
// read, also one at an http address, where browsers have no WebCodecs. In
// and out it is always 48 kHz, one channel.
import {ADPCM,OPUS} from './voice-wire.js'
import {RATE} from './voice-gate.js'

// Samples in a packet: 40 ms.
export const PACK = 1920
const LONGEST = 5760
const OPUS_IN = {codec:'opus',sampleRate:RATE,numberOfChannels:1,bitrate:24000,opus:{frameDuration:40000,application:'voip',signal:'voice'}}
const OPUS_OUT = {codec:'opus',sampleRate:RATE,numberOfChannels:1}

export async function canOpus(env = globalThis) {
  const ask = async (Maker, config) => { try { return !!Maker && !!(await Maker.isConfigSupported(config)).supported } catch { return false } }
  return {encode:await ask(env.AudioEncoder,OPUS_IN),decode:await ask(env.AudioDecoder,OPUS_OUT)}
}

// ---- from one rate to another -------------------------------------------
// The low pass between 48 and 16 kHz, either way.
const TAPS = 63
const low = (() => {
  const h = Float32Array.from({length:TAPS},(_,i) => { const k = i-(TAPS-1)/2, x = 2*Math.PI*7200/RATE*k; return (k ? Math.sin(x)/(Math.PI*k) : 2*7200/RATE)*(.54-.46*Math.cos(2*Math.PI*i/(TAPS-1))) })
  const sum = h.reduce((a,b) => a+b,0)
  return h.map(v => v/sum)
})()
function filter() {
  let past = new Float32Array(TAPS-1)
  return samples => {
    const all = new Float32Array(past.length+samples.length)
    all.set(past)
    all.set(samples,past.length)
    past = all.slice(samples.length)
    return all
  }
}
export function thinner() {
  const join = filter()
  return samples => {
    const all = join(samples), out = new Float32Array(samples.length/3|0)
    for (let n = 0; n < out.length; n++) { let v = 0; for (let k = 0; k < TAPS; k++) v += low[k]*all[n*3+k]; out[n] = v }
    return out
  }
}
export function filler() {
  const join = filter()
  return samples => {
    const wide = new Float32Array(samples.length*3)
    for (let n = 0; n < samples.length; n++) wide[n*3] = samples[n]*3
    const all = join(wide), out = new Float32Array(wide.length)
    for (let n = 0; n < out.length; n++) { let v = 0; for (let k = 0; k < TAPS; k++) v += low[k]*all[n+k]; out[n] = v }
    return out
  }
}
// A microphone that comes at another rate, brought to 48 kHz as it runs.
export function evener(from, to = RATE) {
  if (from === to) return samples => samples
  const step = from/to
  let past = new Float32Array(3), at = 0
  return samples => {
    const all = new Float32Array(past.length+samples.length), out = []
    all.set(past)
    all.set(samples,past.length)
    for (; at+3 < all.length; at += step) { const i = at|0; out.push(curve(all[i],all[i+1],all[i+2],all[i+3],at-i)) }
    const i = Math.min(at|0,all.length-3)
    past = all.slice(i)
    at -= i
    return Float32Array.from(out)
  }
}
const curve = (a, b, c, d, t) => b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))

// ---- ADPCM (IMA) -----------------------------------------------------------
const STEPS = Int32Array.from([7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767])
const TURN = [-1,-1,-1,-1,2,4,6,8]
function follow(s, nibble) {
  const step = STEPS[s.k]
  let d = step>>3
  if (nibble&4) d += step
  if (nibble&2) d += step>>1
  if (nibble&1) d += step>>2
  s.v = Math.max(-32768,Math.min(32767,s.v+(nibble&8 ? -d : d)))
  s.k = Math.max(0,Math.min(88,s.k+TURN[nibble&7]))
  return s.v
}
// Each packet says where it starts from, so that any of them may be lost.
export function pressed(samples, s = {v:0,k:0}) {
  const out = new Uint8Array(3+(samples.length+1>>1))
  out[0] = s.v>>8&255
  out[1] = s.v&255
  out[2] = s.k
  for (let i = 0; i < samples.length; i++) {
    const want = Math.max(-32768,Math.min(32767,Math.round(samples[i]*32767)))
    let d = want-s.v, nibble = 0, step = STEPS[s.k]
    if (d < 0) { nibble = 8; d = -d }
    if (d >= step) { nibble |= 4; d -= step }
    if (d >= step>>1) { nibble |= 2; d -= step>>1 }
    if (d >= step>>2) nibble |= 1
    follow(s,nibble)
    out[3+(i>>1)] |= i&1 ? nibble<<4 : nibble
  }
  return out
}
export function opened(bytes) {
  if (bytes.length < 4 || bytes[2] > 88) return null
  const s = {v:(bytes[0]<<8|bytes[1])<<16>>16,k:bytes[2]}, out = new Float32Array((bytes.length-3)*2)
  for (let i = 0; i < out.length; i++) out[i] = follow(s,i&1 ? bytes[3+(i>>1)]>>4 : bytes[3+(i>>1)]&15)/32768
  return out
}

// ---- one who speaks, one who listens --------------------------------------
/* `out({kind, body, fresh, last})`: each packet as it is ready. */
export function createCoder(out, env = globalThis) {
  let opus = null, broken = false, at = 0, thin = thinner(), state = {v:0,k:0}
  const notes = new Map()
  function make() {
    const made = new env.AudioEncoder({error() { broken = true; opus = null },
      output(chunk) {
        const body = new Uint8Array(chunk.byteLength), note = notes.get(chunk.timestamp)
        chunk.copyTo(body)
        for (const key of notes.keys()) if (key <= chunk.timestamp) notes.delete(key)
        out({kind:OPUS,body,fresh:!!note?.fresh,last:!!note?.last})
      }})
    made.configure(OPUS_IN)
    return made
  }
  // `rich`: whether all who listen can read Opus.
  function take(samples, {fresh = false, last = false} = {}, rich = false) {
    if (rich && !broken) try {
      opus ??= make()
      if (opus.encodeQueueSize > 12) return
      notes.set(at,{fresh,last})
      const data = new env.AudioData({format:'f32-planar',sampleRate:RATE,numberOfFrames:samples.length,numberOfChannels:1,timestamp:at,data:samples})
      at += Math.round(samples.length/RATE*1e6)
      opus.encode(data)
      data.close()
      return
    } catch { broken = true; opus = null }
    if (fresh) { thin = thinner(); state = {v:0,k:0} }
    out({kind:ADPCM,body:pressed(thin(samples),state),fresh,last})
  }
  function close() { try { opus?.close() } catch { /* closed by its own fault */ } opus = null; notes.clear() }
  return {take,close,get broken() { return broken }}
}
/* `play(samples, {cut, last})`: `cut`, that they do not go on from those
   before. Whatever comes in, it hands out sound or nothing. */
export function createReader(play, env = globalThis, now = () => performance.now()) {
  let opus = null, retry = 0, at = 0, seq = -1, kind = 0, fill = filler()
  const notes = new Map()
  function make() {
    const made = new env.AudioDecoder({error() { if (opus === made) opus = null; retry = now()+500; notes.clear() },
      output(data) {
        try {
          const n = data.numberOfFrames, note = notes.get(data.timestamp) ?? {}
          for (const key of notes.keys()) if (key <= data.timestamp) notes.delete(key)
          if (!n || n > LONGEST || data.sampleRate !== RATE) return
          const samples = new Float32Array(n)
          data.copyTo(samples,{planeIndex:0,format:'f32-planar'})
          play(samples,note)
        } catch { /* a sound not to be read is none */ } finally { data.close() }
      }})
    made.configure(OPUS_OUT)
    return made
  }
  function take(p) {
    const cut = p.fresh || p.kind !== kind || p.seq !== (seq+1&65535)
    if (p.kind !== kind) fill = filler()
    seq = p.seq
    kind = p.kind
    if (p.kind === ADPCM) {
      const samples = p.body.length*6 <= LONGEST ? opened(p.body) : null
      if (samples) play(fill(samples),{cut,last:p.last})
      return
    }
    if (!env.AudioDecoder || now() < retry) return
    try {
      opus ??= make()
      if (opus.decodeQueueSize > 25) return
      notes.set(at,{cut,last:p.last})
      opus.decode(new env.EncodedAudioChunk({type:'key',timestamp:at,duration:40000,data:p.body}))
      at += 40000
    } catch { opus = null; retry = now()+500 }
  }
  function close() { try { opus?.close() } catch { /* closed by its own fault */ } opus = null }
  return {take,close}
}
