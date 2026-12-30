// The rifle's sounds, made on the spot like the action modes' (action/sounds.js):
// each is a function of the audio context and where to play it (sound.effect).
let noise = null
function hiss(bell) {
  if (noise?.sampleRate === bell.sampleRate) return noise
  noise = bell.createBuffer(1,bell.sampleRate*1.5,bell.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random()*2-1
  return noise
}
function burst(bell, out, {type = 'lowpass',from,to = from,q = .7,length,level,delay = 0,attack = 0}) {
  const at = bell.currentTime+delay, voice = bell.createBufferSource(), filter = bell.createBiquadFilter(), gain = bell.createGain()
  voice.buffer = hiss(bell)
  filter.type = type
  filter.Q.value = q
  filter.frequency.setValueAtTime(from,at)
  filter.frequency.exponentialRampToValueAtTime(to,at+length)
  gain.gain.setValueAtTime(attack ? .0001 : level,at)
  if (attack) gain.gain.exponentialRampToValueAtTime(level,at+attack)
  gain.gain.exponentialRampToValueAtTime(.0001,at+length)
  voice.connect(filter).connect(gain).connect(out)
  voice.start(at,Math.random()*.6)
  voice.stop(at+length+.03)
}
function tone(bell, out, {type = 'sine',from,to = from,length,level,delay = 0}) {
  const at = bell.currentTime+delay, voice = bell.createOscillator(), gain = bell.createGain()
  voice.type = type
  voice.frequency.setValueAtTime(from,at)
  voice.frequency.exponentialRampToValueAtTime(Math.max(20,to),at+length)
  gain.gain.setValueAtTime(level,at)
  gain.gain.exponentialRampToValueAtTime(.0001,at+length)
  voice.connect(gain).connect(out)
  voice.start(at)
  voice.stop(at+length+.03)
}
const beside = (bell,out,side) => {
  if (!bell.createStereoPanner) return out
  const pan = bell.createStereoPanner()
  pan.pan.value = Math.max(-1,Math.min(1,side))*.75
  pan.connect(out)
  return pan
}
const click = (bell,out,delay,pitch,level) => {
  burst(bell,out,{type:'bandpass',from:pitch,to:pitch*.7,q:3.5,length:.045,level,delay})
  tone(bell,out,{type:'triangle',from:pitch*.42,to:pitch*.2,length:.05,level:level*.22,delay})
}
// The other guns, against the first: `pitch`, how loud, how long the body of
// it lasts, how deep its thump is, and how long the street answers.
const VOICES = {
  heavy:{pitch:.82,level:1.08,body:.21,deep:140,tail:.7},light:{pitch:1.35,level:.62,body:.11,deep:190,tail:.35},pistol:{pitch:1.22,level:.72,body:.12,deep:185,tail:.4},
  shotgun:{pitch:.60,level:1.25,body:.30,deep:105,tail:.95},sniper:{pitch:.92,level:1.25,body:.27,deep:120,tail:1.5},magnum:{pitch:.74,level:1.35,body:.32,deep:96,tail:1.8},
  minigun:{pitch:1.05,level:.55,body:.085,deep:150,tail:.22}
}
function bang(bell, out, {pitch,level,body,deep,tail}) {
  const k = pitch*(.95+Math.random()*.1)
  burst(bell,out,{type:'highpass',from:1900*k,to:900*k,length:.05,level:.42*level})
  burst(bell,out,{from:6200*k,to:240,length:body,level:.62*level})
  tone(bell,out,{from:deep*(.95+Math.random()*.1),to:36,length:body*.85,level:.6*level})
  burst(bell,out,{type:'bandpass',from:900*k,to:200,q:.6,length:tail,level:.12*level,delay:.05,attack:.03})
}
// The one tune of Vy and her brother, by its notes: [semitones over its first,
// when, how long]. She hums it right; he whistles it, always with the same
// note wrong, the long one in the second half, which was right in the first.
const TUNE = [[0,0,.19],[2,.19,.19],[4,.38,.19],[7,.57,.48],[4,1.07,.19],[2,1.26,.44], [2,1.86,.19],[4,2.05,.19],[9,2.24,.28],[7,2.54,.52],[4,3.08,.19],[0,3.27,.55]]
const WRONG = 9
const TUNES = {
  vy:{base:247,type:'triangle',level:.085,cut:720,shake:[5.1,2.2],slide:.045,notes:TUNE},
  ut:{base:932,type:'sine',level:.040,cut:3600,shake:[5.8,9],slide:.03,breath:.006,notes:TUNE.map(([n,...t],k) => [k === WRONG ? n-1 : n,...t])}}
export const TUNE_LASTS = 3.9
export const sounds = {
  // Hummed ('vy') or whistled ('ut'): one voice that slides from note to note.
  // Nothing for a name it does not know.
  tune(bell, out, who, near = 1) {
    const t = TUNES[who]
    if (!t) return
    const at = bell.currentTime+.05, voice = bell.createOscillator(), shake = bell.createOscillator(), much = bell.createGain(), filter = bell.createBiquadFilter(), gain = bell.createGain(), end = at+TUNE_LASTS
    voice.type = t.type
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(t.cut,at)
    shake.frequency.setValueAtTime(t.shake[0],at)
    much.gain.setValueAtTime(t.shake[1],at)
    let low = .0001
    gain.gain.setValueAtTime(low,at)
    for (const [k,[n,from,long]] of t.notes.entries()) {
      const f = t.base*2**(n/12), on = at+from, off = on+long
      if (!k) voice.frequency.setValueAtTime(f*.96,at)
      else voice.frequency.setValueAtTime(t.base*2**(t.notes[k-1][0]/12),on)
      voice.frequency.exponentialRampToValueAtTime(f,on+t.slide)
      gain.gain.setValueAtTime(low,on)
      gain.gain.exponentialRampToValueAtTime(t.level*near,on+.045)
      gain.gain.setValueAtTime(t.level*near,off-.05)
      low = t.level*near*((t.notes[k+1]?.[1] ?? Infinity)-from-long < .05 ? .35 : .002)
      gain.gain.exponentialRampToValueAtTime(low,off)
      if (t.breath) burst(bell,out,{type:'bandpass',from:f*1.6,q:1.2,length:long,level:t.breath*near,delay:.05+from,attack:.03})
    }
    shake.connect(much).connect(voice.frequency)
    voice.connect(filter).connect(gain).connect(out)
    for (const o of [voice,shake]) { o.start(at); o.stop(end) }
  },
  // A charge counting down; a switch thrown; a radio shot to pieces.
  beep(bell, out, near = 1, side = 0) { tone(bell,beside(bell,out,side),{type:'square',from:1960,length:.07,level:.09*near}) },
  snap(bell, out, near = 1, side = 0) { const to = beside(bell,out,side); click(bell,to,0,1300,.5*near); click(bell,to,.07,620,.6*near); tone(bell,to,{from:120,to:38,length:.5,level:.22*near,delay:.05}) },
  fizz(bell, out, near = 1, side = 0) { const to = beside(bell,out,side); burst(bell,to,{type:'highpass',from:2600,to:5200,length:.35,level:.32*near}); for (let k = 0; k < 6; k++) burst(bell,to,{type:'bandpass',from:3400+Math.random()*2600,q:5,length:.05,level:.3*near,delay:.05+k*.07+Math.random()*.04}); tone(bell,to,{type:'sawtooth',from:900,to:60,length:.45,level:.10*near}) },
  // The crack, the thump behind it, the action, and the street's answer.
  // `voice`: which gun's.
  shot(bell, out, voice = 'rifle') {
    if (voice !== 'rifle' && VOICES[voice]) return bang(bell,out,VOICES[voice])
    const k = .94+Math.random()*.12
    burst(bell,out,{type:'highpass',from:1900*k,to:900,length:.05,level:.42})
    burst(bell,out,{from:6200*k,to:260,length:.17,level:.62})
    tone(bell,out,{from:165*k,to:44,length:.13,level:.55})
    burst(bell,out,{type:'bandpass',from:2900*k,q:4,length:.03,level:.12,delay:.045})
    burst(bell,out,{type:'bandpass',from:900*k,to:240,q:.6,length:.62,level:.10,delay:.05,attack:.03})
  },
  // Someone else's rifle, `near` 0 to 1 and `side` -1 to 1.
  distant(bell, out, near = .5, side = 0) {
    const to = beside(bell,out,side), k = .84+Math.random()*.1, level = .05+.4*near*near
    burst(bell,to,{type:'highpass',from:1500*k,to:800,length:.05,level:level*.5*near})
    burst(bell,to,{from:1200+4200*near*k,to:190,length:.2,level})
    tone(bell,to,{from:140*k,to:42,length:.14,level:level*.7})
    burst(bell,to,{type:'bandpass',from:620*k,to:200,q:.6,length:.7,level:.05+.05*near,delay:.07,attack:.04})
  },
  // The same of a shotgun: deeper, and longer in the street.
  scatter(bell, out, near = .5, side = 0) {
    const to = beside(bell,out,side), k = .92+Math.random()*.1, level = .06+.52*near*near
    burst(bell,to,{type:'highpass',from:1200*k,to:600,length:.05,level:level*.6*near})
    burst(bell,to,{from:900+3300*near*k,to:120,length:.32,level})
    tone(bell,to,{from:104*k,to:32,length:.27,level:level*.9})
    burst(bell,to,{type:'bandpass',from:480*k,to:150,q:.6,length:.95,level:.06+.07*near,delay:.07,attack:.04})
    for (const d of [.42,.60]) click(bell,to,d,d < .5 ? 900 : 1250,.16*near*near)
  },
  // Something going up in the street, `near` 0 to 1: the crack, the body of
  // it, and the roll down the avenue.
  blast(bell, out, near = 1, side = 0) {
    const to = beside(bell,out,side*.6), level = .06+.84*near*near, late = .25*(1-near)
    burst(bell,to,{type:'highpass',from:1400,to:500,length:.07,level:level*.6*near,delay:late})
    burst(bell,to,{from:700+5200*near,to:60,length:.75,level,delay:late})
    tone(bell,to,{from:92,to:26,length:.8,level:level*.95,delay:late})
    burst(bell,to,{from:420,to:70,length:2.4,level:level*.34,delay:late+.12,attack:.12})
    for (const d of [.5,.72,1.05]) burst(bell,to,{type:'bandpass',from:2600*(.7+.6*Math.random()),to:1100,q:3,length:.06,level:level*.10,delay:late+d})
  },
  // A tank (tank.js): its gun, its tracks, its engine as it stands, the beep
  // as it lays the gun and once it has, a rocket on its plates, and a round
  // that goes off them.
  cannon(bell, out, near = 1, side = 0) {
    const to = beside(bell,out,side*.6), level = .10+.85*near*near, late = .2*(1-near)
    burst(bell,to,{type:'highpass',from:2400,to:700,length:.05,level:level*.6*near,delay:late})
    burst(bell,to,{from:900+3600*near,to:70,length:.5,level,delay:late})
    tone(bell,to,{from:118,to:24,length:.62,level:level*1.05,delay:late})
    burst(bell,to,{type:'bandpass',from:520,to:110,q:.6,length:1.9,level:level*.3,delay:late+.08,attack:.05})
  },
  tracks(bell, out, near = 1, side = 0) {
    const to = beside(bell,out,side), level = .28*near*near
    burst(bell,to,{from:210,to:120,length:.44,level:level*1.5,attack:.06})
    tone(bell,to,{type:'sawtooth',from:46+4*Math.random(),to:43,length:.44,level:level*.34})
    for (const d of [0,.12,.24]) burst(bell,to,{type:'bandpass',from:1500+700*Math.random(),to:900,q:4,length:.05,level:level*.5,delay:d})
    if (Math.random() < .3) tone(bell,to,{type:'triangle',from:1150+400*Math.random(),to:1500,length:.2,level:level*.12,delay:.1})
  },
  idle(bell, out, near = 1, side = 0) { const to = beside(bell,out,side), level = .16*near*near; tone(bell,to,{type:'sawtooth',from:38,to:36,length:.8,level:level*.4}); burst(bell,to,{from:130,to:90,length:.8,level,attack:.15}) },
  horn(bell, out, near = 1, side = 0) { const to = beside(bell,out,side); for (const f of [311,392]) tone(bell,to,{type:'sawtooth',from:f,to:f*.985,length:.7+.3*Math.random(),level:.03+.06*near,attack:.03}) },
  // A flood siren cranked by hand: up it goes, and slowly down again.
  siren(bell, out, near = 1, side = 0) {
    const at = bell.currentTime, gain = bell.createGain(), filter = bell.createBiquadFilter()
    filter.frequency.setValueAtTime(700+900*near,at)
    gain.gain.setValueAtTime(.0001,at)
    gain.gain.exponentialRampToValueAtTime(.018+.06*near,at+1)
    gain.gain.setValueAtTime(.018+.06*near,at+3.4)
    gain.gain.exponentialRampToValueAtTime(.0001,at+6)
    filter.connect(gain).connect(beside(bell,out,side))
    for (const f of [1,1.007]) {
      const voice = bell.createOscillator()
      voice.type = 'sawtooth'
      voice.frequency.setValueAtTime(150*f,at)
      voice.frequency.exponentialRampToValueAtTime(440*f,at+2.4)
      voice.frequency.setValueAtTime(440*f,at+3.4)
      voice.frequency.exponentialRampToValueAtTime(210*f,at+6)
      voice.connect(filter)
      voice.start(at)
      voice.stop(at+6.05)
    }
  },
  lock(bell, out, near = 1, side = 0) { tone(bell,beside(bell,out,side),{type:'square',from:880,length:.07,level:.035+.05*near}) },
  locked(bell, out, near = 1, side = 0) { tone(bell,beside(bell,out,side),{type:'square',from:1480,length:.06,level:.045+.06*near}) },
  clang(bell, out, near = 1, side = 0) {
    const to = beside(bell,out,side)
    for (const f of [212,347,561]) tone(bell,to,{type:'triangle',from:f,to:f*.97,length:.7,level:.16*near})
    burst(bell,to,{from:2400,to:200,length:.16,level:.4*near})
  },
  ricochet(bell, out, near = 1, side = 0) {
    const to = beside(bell,out,side), f = 2300+900*Math.random()
    tone(bell,to,{type:'triangle',from:f*1.5,to:f*1.45,length:.05,level:.22*near})
    tone(bell,to,{from:f,to:f*.45,length:.34,level:.12*near,delay:.02})
    burst(bell,to,{type:'bandpass',from:4200,to:1500,q:5,length:.24,level:.16*near})
  },
  ignite(bell, out, near = 1, side = 0) {
    burst(bell,beside(bell,out,side),{type:'bandpass',from:260,to:900,q:.6,length:.7,level:.05+.35*near*near,attack:.12})
  },
  whiz(bell, out, near = 1, side = 0) {
    burst(bell,beside(bell,out,side),{type:'bandpass',from:3800+1800*Math.random(),to:900,q:5,length:.11,level:.26})
  },
  hurt(bell, out) {
    burst(bell,out,{from:900,to:120,length:.14,level:.5})
    tone(bell,out,{from:120,to:46,length:.18,level:.5})
  },
  tick(bell, out) { tone(bell,out,{type:'triangle',from:1900,to:1500,length:.05,level:.2}) },
  kill(bell, out) {
    tone(bell,out,{type:'triangle',from:980,to:900,length:.09,level:.26})
    tone(bell,out,{type:'triangle',from:1480,to:1400,length:.14,level:.24,delay:.07})
  },
  heal(bell, out) { for (const [k,f] of [523,659,784].entries()) tone(bell,out,{from:f,length:.22,level:.17,delay:k*.075}) },
  wave(bell, out) {
    for (const [k,f] of [196,196,294].entries()) tone(bell,out,{type:'sawtooth',from:f,to:f*.98,length:k === 2 ? .7 : .16,level:.085,delay:k*.2})
  },
  rest(bell, out) { for (const [k,f] of [392,494,587].entries()) tone(bell,out,{type:'triangle',from:f,length:.35,level:.15,delay:k*.12}) },
  // Someone comes on the radio; a new thing to do.
  squelch(bell, out) {
    burst(bell,out,{type:'bandpass',from:2300,to:1700,q:1.1,length:.13,level:.11})
    tone(bell,out,{type:'square',from:1250,length:.05,level:.022,delay:.12})
  },
  // No one at the other end of it: only the hiss.
  static(bell, out) { burst(bell,out,{type:'bandpass',from:2100,to:1500,q:.8,length:.85,level:.07,attack:.02}); burst(bell,out,{type:'bandpass',from:1900,to:1300,q:.8,length:.85,level:.045,delay:.6,attack:.2}); burst(bell,out,{type:'bandpass',from:3400,to:2600,q:2,length:.5,level:.05,delay:.3,attack:.1}) },
  goal(bell, out) { for (const [k,f] of [440,660].entries()) tone(bell,out,{type:'triangle',from:f,length:.2,level:.12,delay:k*.11}) },
  // Cloth and straps, as he gets down.
  rustle(bell, out) { burst(bell,out,{type:'bandpass',from:900,to:420,q:.7,length:.2,level:.13,attack:.04}); burst(bell,out,{type:'bandpass',from:1700,to:900,q:1.2,length:.09,level:.07,delay:.12}) },
  // The pin, the throw, a grenade on stone, the launcher, and what is found.
  pin(bell, out) { click(bell,out,0,3100,.2); click(bell,out,.09,2300,.14) },
  toss(bell, out) { burst(bell,out,{type:'bandpass',from:500,to:1500,q:.8,length:.2,level:.16,attack:.05}) },
  // The dagger: out of its sheath, through the air, into a man, into a wall.
  draw(bell, out) { burst(bell,out,{type:'bandpass',from:2600,to:5200,q:3,length:.13,level:.10,attack:.03}) },
  slash(bell, out) { burst(bell,out,{type:'bandpass',from:900,to:3000,q:1.1,length:.17,level:.20,attack:.07,delay:.05}) },
  stab(bell, out, near = 1, side = 0) { const to = beside(bell,out,side); burst(bell,to,{from:700,to:130,length:.12,level:.45*near}); burst(bell,to,{type:'bandpass',from:2400,to:1100,q:1.4,length:.07,level:.16*near}) },
  stuck(bell, out, near = 1, side = 0) { const to = beside(bell,out,side); burst(bell,to,{from:1500,to:240,length:.07,level:.34*near}); tone(bell,to,{type:'triangle',from:1150,to:1080,length:.22,level:.09*near}) },
  clink(bell, out, near = 1, side = 0) {
    const to = beside(bell,out,side)
    tone(bell,to,{type:'triangle',from:2100+500*Math.random(),to:1500,length:.07,level:.16*near})
    burst(bell,to,{type:'bandpass',from:1900,to:900,q:2,length:.05,level:.14*near})
  },
  launch(bell, out) {
    burst(bell,out,{from:5200,to:180,length:.5,level:.75})
    tone(bell,out,{from:120,to:34,length:.32,level:.6})
    burst(bell,out,{type:'bandpass',from:900,to:2600,q:.7,length:1.1,level:.22,delay:.06,attack:.08})
  },
  // A car's door, a crash (`hard` 0 to 1), tyres that slide, a man struck.
  door(bell, out) { click(bell,out,0,900,.16); burst(bell,out,{from:420,to:90,length:.16,level:.42,delay:.12}); tone(bell,out,{from:95,to:48,length:.12,level:.32,delay:.12}) },
  // One of their traps close by (story/traps.js): two thin notes of drawn wire.
  tink(bell, out, near = 1, side = 0) {
    const to = beside(bell,out,side)
    tone(bell,to,{type:'triangle',from:3250,to:3180,length:.10,level:.03+.10*near})
    tone(bell,to,{from:4870,to:4800,length:.16,level:.015+.05*near,delay:.045})
  },
  // Their alarm: tins that knock together, and the horn over them.
  alarm(bell, out, near = 1, side = 0) {
    const to = beside(bell,out,side), level = .05+.3*near*near
    for (const f of [830,1245]) tone(bell,to,{type:'square',from:f,to:f*1.01,length:.42,level:level*.28})
    for (const d of [0,.07,.16,.27]) { burst(bell,to,{type:'bandpass',from:2100+1700*Math.random(),q:6,length:.06,level:level*.7,delay:d}); tone(bell,to,{type:'triangle',from:1500+900*Math.random(),to:1300,length:.09,level:level*.3,delay:d}) }
  },
  // Knuckles on a door, softly.
  knock(bell, out, near = 1, side = 0) {
    out = beside(bell,out,side)
    tone(bell,out,{from:205,to:105,length:.11,level:.2*near})
    burst(bell,out,{from:1500,to:600,length:.05,level:.12*near})
  },
  crash(bell, out, hard = .5) {
    burst(bell,out,{from:900+3200*hard,to:110,length:.16+.3*hard,level:.16+.6*hard})
    tone(bell,out,{from:130,to:38,length:.2,level:.12+.45*hard})
    if (hard > .25) for (const d of [.05,.13,.24]) burst(bell,out,{type:'bandpass',from:2400+1800*Math.random(),to:1300,q:3,length:.07,level:.2*hard,delay:d})
  },
  screech(bell, out, much = .5) {
    const f = 820+180*Math.random()
    tone(bell,out,{type:'sawtooth',from:f,to:f*.88,length:.3,level:.022+.035*much})
    burst(bell,out,{type:'bandpass',from:1250,to:950,q:2.2,length:.32,level:.05+.12*much,attack:.05})
  },
  thump(bell, out) { burst(bell,out,{from:520,to:80,length:.16,level:.5}); tone(bell,out,{from:105,to:42,length:.15,level:.5}) },
  swap(bell, out) { click(bell,out,0,1200,.2); click(bell,out,.16,1700,.2) },
  pick(bell, out) { click(bell,out,0,1500,.2); tone(bell,out,{type:'triangle',from:587,to:880,length:.16,level:.15,delay:.05}) },
  // A bolt worked by hand, or a pump; barrels that turn, `share` 0 to 1.
  bolt(bell, out, pump = 0) {
    for (const [d,f] of pump ? [[0,900],[.17,1250]] : [[0,2100],[.12,1500],[.40,1300],[.50,2300]]) click(bell,out,d,f,.24)
    if (pump) for (const d of [0,.17]) burst(bell,out,{type:'bandpass',from:600,to:1100,q:1,length:.11,level:.16,delay:d})
  },
  spin(bell, out, share = 1) { tone(bell,out,{type:'sawtooth',from:90+190*share,to:100+210*share,length:.16,level:.030+.030*share}); burst(bell,out,{type:'bandpass',from:900+900*share,q:3,length:.12,level:.045}) },
  // The stunning grenade's bang, and what is left in the ears for `long` s.
  stun(bell, out, near = 1, side = 0) {
    const to = beside(bell,out,side*.6), level = .05+.7*near*near
    burst(bell,to,{type:'highpass',from:2600,to:900,length:.09,level:level*.9})
    burst(bell,to,{from:5200*near+900,to:160,length:.32,level})
    tone(bell,to,{from:150,to:40,length:.25,level:level*.6})
  },
  ringing(bell, out, long = 3) {
    tone(bell,out,{from:3150,to:3080,length:long+.8,level:.055})
    tone(bell,out,{from:4210,to:4150,length:long*.7,level:.025})
    burst(bell,out,{from:260,to:120,length:long,level:.10,attack:.05})
  },
  // A bottle on stone, smoke pouring out, cloth wound, a bag undone.
  shatter(bell, out, near = 1, side = 0) {
    const to = beside(bell,out,side)
    for (let k = 0; k < 7; k++) tone(bell,to,{type:'triangle',from:2600+2600*Math.random(),to:2200,length:.05+.09*Math.random(),level:.10*near,delay:k*.018+.03*Math.random()})
    burst(bell,to,{type:'highpass',from:3600,to:2200,length:.12,level:.26*near})
  },
  hiss(bell, out, near = 1, side = 0) { burst(bell,beside(bell,out,side),{type:'bandpass',from:4200,to:1500,q:.7,length:1.45,level:.05+.22*near*near,attack:.08}) },
  wrap(bell, out) { for (const d of [0,.36,.74,1.1]) burst(bell,out,{type:'bandpass',from:1500+500*Math.random(),to:2600,q:.8,length:.2,level:.13,delay:d,attack:.05}) },
  kit(bell, out) { burst(bell,out,{type:'bandpass',from:2400,to:4800,q:1.6,length:.32,level:.16}); click(bell,out,.42,1500,.16); for (const d of [1,1.9,2.7,3.5]) burst(bell,out,{type:'bandpass',from:1300+500*Math.random(),to:2400,q:.8,length:.24,level:.12,delay:d,attack:.06}) },
  dry(bell, out) { click(bell,out,0,2600,.22) },
  // In step with the hands (rig.js): out, in, and the bolt.
  // `k`: how long it takes, against the first rifle's.
  reload(bell, out, k = 1) {
    if (k !== 1) {
      click(bell,out,.36*k,1400,.24); click(bell,out,1.62*k,1150,.30); click(bell,out,1.90*k,2200,.26); click(bell,out,1.98*k,1700,.30)
      return tone(bell,out,{from:210,to:90,length:.07,level:.16,delay:1.62*k})
    }
    click(bell,out,.36,1500,.24)
    burst(bell,out,{type:'bandpass',from:700,to:1300,q:1.2,length:.12,level:.10,delay:.38})
    burst(bell,out,{type:'bandpass',from:480,to:900,q:.9,length:.16,level:.07,delay:.92})
    click(bell,out,1.62,1150,.30)
    tone(bell,out,{from:210,to:90,length:.07,level:.16,delay:1.62})
    click(bell,out,1.90,2200,.26)
    click(bell,out,1.96,1700,.30)
  },
  // A round striking, `near` 0 to 1.
  strike(bell, out, near = 1) {
    const level = .03+.16*near*near
    burst(bell,out,{type:'bandpass',from:3200+1500*Math.random(),to:700,q:1.4,length:.07,level,delay:.02+.10*(1-near)})
  },
  brass(bell, out) {
    for (const d of [0,.07]) tone(bell,out,{type:'triangle',from:4600+900*Math.random(),to:3900,length:.06,level:.012,delay:.42+d+Math.random()*.05})
  }
}
