// The action modes' sounds, made on the spot as the race's bell is: each is
// a function of the audio context and where to play it (sound.effect).
let noise = null
function hiss(bell) {
  if (noise?.sampleRate === bell.sampleRate) return noise
  noise = bell.createBuffer(1,bell.sampleRate,bell.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random()*2-1
  return noise
}
function tone(bell, out, {type = 'sine', from, to = from, length, level, delay = 0}) {
  const at = bell.currentTime+delay, voice = bell.createOscillator(), gain = bell.createGain()
  voice.type = type
  voice.frequency.setValueAtTime(from,at)
  voice.frequency.exponentialRampToValueAtTime(Math.max(20,to),at+length)
  gain.gain.setValueAtTime(0,at)
  gain.gain.linearRampToValueAtTime(level,at+.004)
  gain.gain.exponentialRampToValueAtTime(.0001,at+length)
  voice.connect(gain).connect(out)
  voice.start(at)
  voice.stop(at+length+.03)
}
function burst(bell, out, {type = 'lowpass', from, to = from, q = .8, length, level, delay = 0}) {
  const at = bell.currentTime+delay, voice = bell.createBufferSource(), filter = bell.createBiquadFilter(), gain = bell.createGain()
  voice.buffer = hiss(bell)
  filter.type = type
  filter.Q.value = q
  filter.frequency.setValueAtTime(from,at)
  filter.frequency.exponentialRampToValueAtTime(to,at+length)
  gain.gain.setValueAtTime(level,at)
  gain.gain.exponentialRampToValueAtTime(.0001,at+length)
  voice.connect(filter).connect(gain).connect(out)
  voice.start(at,Math.random()*.4)
  voice.stop(at+length+.03)
}
const tune = (notes, type = 'triangle', gap = .09, level = .16) => (bell,out) =>
  notes.forEach((n,i) => tone(bell,out,{type,from:220*2**(n/12),length:.34,level,delay:i*gap}))

export const sounds = {
  web(bell,out) {
    burst(bell,out,{type:'bandpass',from:1400,to:5200,q:1.6,length:.16,level:.5})
    tone(bell,out,{type:'triangle',from:900,to:210,length:.12,level:.1})
  },
  miss(bell,out) { burst(bell,out,{type:'bandpass',from:2600,to:900,q:2,length:.12,level:.16}) },
  // Each smash of a combo rings a step higher.
  smash(bell,out,combo = 1) {
    burst(bell,out,{from:5200,to:160,length:.42,level:.85})
    tone(bell,out,{from:170,to:38,length:.36,level:.75})
    tone(bell,out,{type:'square',from:330*2**(Math.min(12,combo)/12),length:.12,level:.05,delay:.02})
  },
  // A shot blowing up on the city, `near` 0 to 1.
  boom(bell,out,near = 1) {
    const level = .12+.78*near*near
    burst(bell,out,{from:900+4200*near,to:70,length:.55+.35*near,level})
    tone(bell,out,{from:120,to:28,length:.5,level:level*.9})
    burst(bell,out,{type:'bandpass',from:2400,to:600,q:.7,length:.5,level:level*.22,delay:.12})
  },
  graze(bell,out) { burst(bell,out,{type:'bandpass',from:900,to:3800,q:3,length:.18,level:.28}) },
  hit(bell,out) {
    burst(bell,out,{from:3600,to:400,length:.16,level:.6})
    tone(bell,out,{type:'square',from:240,to:90,length:.14,level:.14})
  },
  aim(bell,out) { tone(bell,out,{type:'square',from:700,to:1250,length:.6,level:.022}) },
  shot(bell,out) {
    tone(bell,out,{type:'sawtooth',from:1350,to:190,length:.2,level:.09})
    burst(bell,out,{type:'highpass',from:3000,length:.05,level:.08})
  },
  hurt(bell,out) {
    burst(bell,out,{from:900,to:120,length:.24,level:.75})
    tone(bell,out,{type:'sawtooth',from:150,to:60,length:.22,level:.2})
  },
  lock(bell,out) { tone(bell,out,{type:'square',from:1560,length:.045,level:.022}) },
  wave:tune([0,7,12],'sawtooth',.1,.07),
  clear:tune([12,16,19]),
  won:tune([12,16,19,24,19,24]),
  lost:tune([7,3,0,-5],'triangle',.16)
}
