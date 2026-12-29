// The quiet music under the films and under talk (tools/music/calm.mjs made
// it). While it plays the radio is still: main.js asks `on` of it.
//
// calm.step(dt, {film, talk, said}) each tick: `film`, one is on; `talk`,
// someone has something to say or a mate speaks; `said`, a voice is heard now.
// calm.hold(on): the game stands still.
export const MUSIC = 'nhac-81c50d1361.bin'
// Where the loop lies in the file; it has some of its other end on each side.
const FROM = .5, LONG = 48
// How loud: over a film's silence, under its words, and under talk in play.
export const LEVEL = {film:.34,words:.15,talk:.13}
// So long it stays after the last word, lest it come and go between two lines.
export const LINGER = 4
const home = name => new URL('voices/'+name,location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,''))

/* `ctx`: () => the page's audio context, or null as long as there is no sound;
   `wanted`: () => whether music is on. */
export function createCalm({ctx, wanted = () => true, get = url => fetch(url,{priority:'low'}), url = home}) {
  let left = 0, held = false, buffer = null, asked = false, desk = null, want = 0, idle = 0
  const calm = {on:false,step,hold,get playing() { return !!desk?.source },get level() { return want }}
  function fetchIt(bell) {
    if (asked) return
    asked = true
    get(url(MUSIC)).then(r => { if (!r.ok) throw new Error(''+r.status); return r.arrayBuffer() }).then(b => bell.decodeAudioData(b)).then(b => { buffer = b },() => { setTimeout(() => { asked = false },20000) })
  }
  function begin(bell) {
    const gain = bell.createGain(), source = bell.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.loopStart = FROM
    source.loopEnd = FROM+LONG
    gain.gain.value = 0
    source.connect(gain).connect(bell.destination)
    source.start(0,FROM)
    desk = {bell,gain,source}
  }
  function to(level, time) {
    if (!desk || Math.abs(level-want) < .001) return
    want = level
    desk.gain.gain.setTargetAtTime(level,desk.bell.currentTime,time)
  }
  function step(dt, {film = false, talk = false, said = false}) {
    left = film || talk ? LINGER : Math.max(0,left-dt)
    calm.on = left > 0
    const bell = ctx()
    if (!bell || bell.state !== 'running') return
    if (calm.on && !buffer) return fetchIt(bell)
    const level = !calm.on || held || !wanted() ? 0 : film ? said ? LEVEL.words : LEVEL.film : LEVEL.talk
    if (level && !desk) begin(bell)
    to(level,level > want ? .9 : level ? .25 : .7)
    // Not kept running for nobody.
    idle = level ? 0 : idle+dt
    if (desk && idle > 6) { desk.source.stop(); desk.source.disconnect(); desk.gain.disconnect(); desk = null; want = 0 }
  }
  function hold(on) { held = on; if (on) to(0,.06) }
  return calm
}
