// The sounds of a boat, made on the spot as the rifle's are (../sounds.js):
// its engine and the water along the hull for as long as he is aboard, and
// the knock when it strikes something. `voice.play` is the page's (main.js).
export function createEngine(voice) {
  let on = null, noise = null
  function hiss(bell) {
    if (noise?.sampleRate === bell.sampleRate) return noise
    noise = bell.createBuffer(1,bell.sampleRate*2,bell.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random()*2-1
    return noise
  }
  function start(kind) {
    voice.play?.((bell, to) => {
      const gain = bell.createGain(), filter = bell.createBiquadFilter(), wash = bell.createGain(), band = bell.createBiquadFilter(), water = bell.createBufferSource()
      // Two eights that beat against each other, or the ski's rasp.
      const voices = (kind === 'ski' ? [['sawtooth',1,.42],['square',2.01,.16],['sawtooth',.5,.3]] : [['sawtooth',1,.42],['sawtooth',1.017,.36],['square',.5,.4]]).map(([type,k,level]) => {
        const o = bell.createOscillator(), g = bell.createGain()
        o.type = type; g.gain.value = level
        o.connect(g).connect(filter)
        o.start()
        return [o,k]
      })
      filter.type = 'lowpass'; band.type = 'bandpass'; band.Q.value = .5
      gain.gain.value = wash.gain.value = 0
      water.buffer = hiss(bell); water.loop = true
      filter.connect(gain).connect(to)
      water.connect(band).connect(wash).connect(to)
      water.start()
      on = {bell,gain,filter,voices,wash,band,water,kind}
    })
  }
  function stop() {
    if (!on) return
    const {bell,gain,wash,voices,water} = on, at = bell.currentTime
    for (const g of [gain,wash]) { g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(0,at,.1) }
    for (const [o] of voices) o.stop(at+.7)
    water.stop(at+.7)
    on = null
  }
  // Each tick aboard: speed, throttle 0 to 1, how much it planes, slides.
  function run(kind, v, gas, plane, slip = 0) {
    if (!on) start(kind)
    if (!on) return
    const {bell,gain,filter,voices,wash,band} = on, at = bell.currentTime, ski = on.kind === 'ski'
    // One gear: the note goes up with the throttle first, then the speed.
    const f = ski ? 62+gas*48+v*3.1 : 34+gas*20+v*1.75
    for (const [o,k] of voices) o.frequency.setTargetAtTime(f*k,at,.09)
    filter.frequency.setTargetAtTime((ski ? 420 : 210)+f*4.2+gas*380,at,.08)
    band.frequency.setTargetAtTime(520+v*46,at,.1)
    // Both die away by themselves when the game stands still.
    for (const [g,level] of [[gain,(ski ? .055 : .075)+.06*gas],[wash,Math.min(.16,.005*v+.05*plane+.008*Math.abs(slip))]]) {
      g.gain.cancelScheduledValues(at)
      g.gain.setTargetAtTime(level,at,.07)
      g.gain.setTargetAtTime(0,at+.2,.06)
    }
  }
  // `hard`, 0 to 1; `sand`: a keel on a beach, not a hull on a quay.
  function knock(hard, sand = false) {
    voice.play?.((bell, to) => {
      const at = bell.currentTime, s = bell.createBufferSource(), f = bell.createBiquadFilter(), g = bell.createGain(), o = bell.createOscillator(), h = bell.createGain()
      const long = sand ? .55 : .2+.2*hard
      s.buffer = hiss(bell)
      f.type = sand ? 'bandpass' : 'lowpass'
      f.frequency.setValueAtTime(sand ? 900 : 500+1600*hard,at)
      f.frequency.exponentialRampToValueAtTime(sand ? 260 : 120,at+long)
      g.gain.setValueAtTime(.12+.4*hard,at)
      g.gain.exponentialRampToValueAtTime(.0001,at+long)
      s.connect(f).connect(g).connect(to)
      s.start(at,Math.random()); s.stop(at+long+.03)
      o.frequency.setValueAtTime(118,at)
      o.frequency.exponentialRampToValueAtTime(46,at+.16)
      h.gain.setValueAtTime(sand ? .08 : .1+.4*hard,at)
      h.gain.exponentialRampToValueAtTime(.0001,at+.2)
      o.connect(h).connect(to)
      o.start(at); o.stop(at+.23)
    })
  }
  return {run,stop,knock}
}
