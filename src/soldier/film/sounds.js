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
  // Under it all, hardly to be heard: a few low notes that come and go.
  bed(bell, out, k = 0) {
    for (const [i,f] of CHORDS[k%CHORDS.length].entries()) swell(bell,out,note(bell,'triangle',f),{at:bell.currentTime+i*.12,length:7.5,level:[.030,.018,.012][i],rise:2.6,cut:620})
  }
}
