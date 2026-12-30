// What is heard in the films besides the voices, made on the spot as the
// rifle's are (../sounds.js): each takes the audio context and where to play.
let noise = null
function hiss(bell) {
  if (noise?.sampleRate === bell.sampleRate) return noise
  noise = bell.createBuffer(1,bell.sampleRate,bell.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random()*2-1
  return noise
}
function swell(bell, out, source, {at, length, level, rise, cut}) {
  const gain = bell.createGain(), filter = bell.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = cut
  gain.gain.setValueAtTime(.0001,at)
  gain.gain.exponentialRampToValueAtTime(level,at+rise)
  gain.gain.exponentialRampToValueAtTime(.0001,at+length)
  source.connect(filter).connect(gain).connect(out)
  source.start(at)
  source.stop(at+length+.05)
}
const note = (bell, type, f) => { const o = bell.createOscillator(); o.type = type; o.frequency.value = f; return o }
const CHORDS = [[110,164.8,261.6],[87.3,174.6,220],[73.4,146.8,220],[82.4,164.8,246.9]]
export const cues = {
  // An old telephone's two bells, struck by turns.
  ring(bell, out) {
    const at = bell.currentTime
    for (let k = 0; k < 22; k++) for (const [f,level] of [[k%2 ? 1244 : 1480,.030],[k%2 ? 3320 : 3980,.010]]) {
      const o = note(bell,'sine',f), gain = bell.createGain(), t = at+k*.052
      gain.gain.setValueAtTime(level,t)
      gain.gain.exponentialRampToValueAtTime(.0001,t+(k > 20 ? .5 : .12))
      o.connect(gain).connect(out)
      o.start(t)
      o.stop(t+.55)
    }
  },
  // Knuckles on wood.
  knock(bell, out) {
    const at = bell.currentTime, o = note(bell,'sine',210), gain = bell.createGain(), n = bell.createBufferSource()
    o.frequency.exponentialRampToValueAtTime(105,at+.07)
    gain.gain.setValueAtTime(.34,at)
    gain.gain.exponentialRampToValueAtTime(.0001,at+.11)
    o.connect(gain).connect(out)
    o.start(at)
    o.stop(at+.13)
    n.buffer = hiss(bell)
    swell(bell,out,n,{at,length:.06,level:.22,rise:.003,cut:1500})
  },
  // An engine that goes by, or away: `long` seconds of it.
  engine(bell, out, long = 5, level = .05) {
    const at = bell.currentTime
    for (const [type,f,l] of [['sawtooth',58,level],['triangle',87,level*.8]]) { const o = note(bell,type,f); o.frequency.linearRampToValueAtTime(f*.82,at+long); swell(bell,out,o,{at,length:long,level:l,rise:long*.42,cut:260}) }
    const n = bell.createBufferSource()
    n.buffer = hiss(bell)
    n.loop = true
    swell(bell,out,n,{at,length:long,level:level*.5,rise:long*.45,cut:520})
  },
  // Small water against wood, now and then.
  water(bell, out, long = 6) {
    const at = bell.currentTime, n = bell.createBufferSource()
    n.buffer = hiss(bell)
    n.loop = true
    swell(bell,out,n,{at,length:long,level:.010,rise:long*.4,cut:420})
    for (let t = .5; t < long-1; t += 1.1+Math.random()*1.3) { const l = bell.createBufferSource(); l.buffer = hiss(bell); swell(bell,out,l,{at:at+t,length:.55,level:.022,rise:.16,cut:760}) }
  },
  // Through a street, or under a door.
  wind(bell, out, long = 6) {
    const at = bell.currentTime
    for (const [k,[f,q,level]] of [[340,3,.05],[610,7,.03]].entries()) {
      const n = bell.createBufferSource(), band = bell.createBiquadFilter()
      n.buffer = hiss(bell)
      n.loop = true
      band.type = 'bandpass'
      band.Q.value = q
      band.frequency.setValueAtTime(f,at)
      band.frequency.linearRampToValueAtTime(f*1.35,at+long*(.35+.2*k))
      band.frequency.linearRampToValueAtTime(f*.85,at+long)
      n.connect(band)
      const gain = bell.createGain()
      gain.gain.setValueAtTime(.0001,at)
      gain.gain.exponentialRampToValueAtTime(level,at+long*.4)
      gain.gain.exponentialRampToValueAtTime(.0001,at+long)
      band.connect(gain).connect(out)
      n.start(at)
      n.stop(at+long+.05)
    }
  },
  // A clock on a desk.
  clock(bell, out, long = 6) {
    const at = bell.currentTime
    for (let k = 0; k < long; k++) for (const [d,f,level] of [[0,2100,.030],[.5,1650,.022]]) { const n = bell.createBufferSource(); n.buffer = hiss(bell); const o = note(bell,'triangle',f); swell(bell,out,n,{at:at+k+d,length:.03,level,rise:.001,cut:3800}); swell(bell,out,o,{at:at+k+d,length:.035,level:level*.35,rise:.001,cut:5000}) }
  },
  // What is left of a fire.
  fire(bell, out, long = 6) {
    const at = bell.currentTime, n = bell.createBufferSource()
    n.buffer = hiss(bell)
    n.loop = true
    swell(bell,out,n,{at,length:long,level:.012,rise:.8,cut:300})
    for (let t = .2; t < long-.6; t += .08+Math.random()**2*.9) { const c = bell.createBufferSource(); c.buffer = hiss(bell); swell(bell,out,c,{at:at+t,length:.012+.02*Math.random(),level:.02+.04*Math.random(),rise:.001,cut:2200+2600*Math.random()}) }
  },
  // Cups and bowls, further down the table.
  china(bell, out) {
    const at = bell.currentTime
    for (const [t,f] of [[.7,2350],[.83,2980],[2.6,2610]]) for (const [m,level] of [[1,.016],[2.76,.006]]) swell(bell,out,note(bell,'sine',f*m),{at:at+t,length:.42/m,level,rise:.002,cut:9000})
  },
  // A lamp that swings on its hook.
  creak(bell, out, long = 6) {
    const at = bell.currentTime
    for (let t = .5, k = 0; t < long-.8; t += 1.3, k++) { const o = note(bell,'sawtooth',k%2 ? 310 : 265); o.frequency.linearRampToValueAtTime(k%2 ? 372 : 238,at+t+.3); swell(bell,out,o,{at:at+t,length:.34,level:.007,rise:.12,cut:900}) }
  },
  // Valves that are warm.
  hum(bell, out, long = 5) { for (const [f,level] of [[100,.018],[200,.007]]) swell(bell,out,note(bell,'sine',f),{at:bell.currentTime,length:long,level,rise:1,cut:500}) },
  // Under it all, hardly to be heard: a few low notes that come and go.
  bed(bell, out, k = 0) {
    for (const [i,f] of CHORDS[k%CHORDS.length].entries()) swell(bell,out,note(bell,'triangle',f),{at:bell.currentTime+i*.12,length:7.5,level:[.030,.018,.012][i],rise:2.6,cut:620})
  }
}
