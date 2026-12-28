// What of the talk runs on the audio thread: the microphone cut into blocks
// of 20 ms, and one speaker's sound played as it comes in. This file is
// loaded there as it is, so it brings in no other; the page takes `Jitter`
// from it too, for browsers without that thread (an http address).

const RATE = 48000
// Samples over which sound comes and goes at every edge: 5 ms.
const EDGE = 240
// In seconds: the reserve kept against a late packet, at first and at most;
// how far over it is played a little faster; and jumped over.
const LEAST = .04, MOST = .2, OVER = .025, FAR = .4
const PACKET = .04, FASTER = 1.06, LOOK = .4, SIZE = RATE*2

// The sound of one who speaks, between when it comes and when it is heard.
// Positions are samples since the start.
export class Jitter {
  constructor(rate = RATE) {
    this.rate = rate
    this.ring = new Float32Array(SIZE)
    this.write = 0
    this.read = 0
    this.cuts = []
    this.end = -1
    this.on = false
    this.gain = 0
    this.speed = 1
    this.margin = LEAST
    this.low = Infinity
    this.since = 0
    this.waited = 0
    this.jump = 0
    this.dry = 0
  }
  get depth() { return (this.write-this.read)/RATE }
  // `cut`: these do not go on from those before; `last`: he has done speaking.
  push(samples, {cut = false, last = false} = {}) {
    if (this.write+samples.length-this.read > SIZE-8) { this.broken = true; return }
    if ((cut || this.broken) && this.write > this.read) this.cuts.push(this.write)
    this.broken = false
    for (let i = 0; i < samples.length; i++) this.ring[(this.write+i)%SIZE] = samples[i]
    this.write += samples.length
    if (last) this.end = this.write
  }
  // Fills `out` with what is to be heard next, at the output's own rate.
  pull(out) {
    if (!this.on) {
      const {depth} = this
      this.waited = depth > 0 ? this.waited+out.length/this.rate : 0
      if (depth <= 0 || depth < this.margin+PACKET-.001 && this.end !== this.write && this.waited < this.margin+PACKET*2) return void out.fill(0)
      this.on = true
      this.gain = this.since = this.waited = 0
      this.low = Infinity
      this.speed = 1
    }
    const step = RATE/this.rate*this.speed, {ring} = this
    let i = 0
    for (; i < out.length; i++) {
      let edge = this.cuts[0] ?? this.write
      if (this.read >= edge) {
        if (!this.cuts.length) break
        this.cuts.shift()
        this.gain = 0
        edge = this.cuts[0] ?? this.write
      }
      if (this.jump) {
        this.gain -= 1/EDGE
        if (this.gain <= 0) {
          this.gain = 0
          this.read = Math.max(this.read,Math.min(this.jump,this.write-1))
          while (this.cuts.length && this.cuts[0] <= this.read) this.cuts.shift()
          this.jump = 0
          edge = this.cuts[0] ?? this.write
        }
      } else this.gain = Math.min(1,this.gain+1/EDGE)
      // Down to nothing at every edge, also where more may yet come.
      this.gain = Math.max(0,Math.min(this.gain,(edge-this.read-1)/EDGE))
      const n = Math.floor(this.read), t = this.read-n, at = k => ring[Math.max(0,Math.min(k,edge-1))%SIZE]
      const a = at(n-1), b = at(n), c = at(n+1), d = at(n+2)
      out[i] = this.gain*(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))))
      this.read += step
    }
    if (i < out.length) {
      out.fill(0,i)
      this.read = this.write
      this.on = false
      this.jump = 0
      // Run dry while he was speaking: more is kept in reserve from now on.
      if (this.end !== this.write) { this.dry++; this.margin = Math.min(MOST,this.margin+.02) }
      return
    }
    this.low = Math.min(this.low,this.depth)
    if ((this.since += out.length/this.rate) < LOOK) return
    // The least there was of late is what was never needed.
    if (this.low > this.margin+FAR) this.jump = this.read+(this.low-this.margin)*RATE
    this.speed = this.low > this.margin+OVER ? FASTER : this.low <= this.margin ? 1 : this.speed
    this.margin = Math.max(LEAST,this.margin-.001)
    this.low = Infinity
    this.since = 0
  }
}

if (globalThis.AudioWorkletProcessor) {
  registerProcessor('squad-voice-play',class extends AudioWorkletProcessor {
    constructor() {
      super()
      this.sound = new Jitter(sampleRate)
      this.port.onmessage = ({data}) => { if (data) this.sound.push(data.samples,data); else this.off = true }
    }
    process(_, [[out]]) {
      if (out) this.sound.pull(out)
      return !this.off
    }
  })
  registerProcessor('squad-voice-take',class extends AudioWorkletProcessor {
    constructor() {
      super()
      this.block = new Float32Array(Math.round(sampleRate/50))
      this.n = 0
      this.port.onmessage = () => { this.off = true }
    }
    process([input]) {
      const from = input[0]
      for (let i = 0; from && i < from.length; i++) {
        this.block[this.n++] = from[i]
        if (this.n < this.block.length) continue
        const full = this.block
        this.block = new Float32Array(full.length)
        this.n = 0
        this.port.postMessage(full,[full.buffer])
      }
      return !this.off
    }
  })
}
