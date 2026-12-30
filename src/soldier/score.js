// The music of the game: real recordings (data/music, CREDITS.md there says
// whose), one mood at a time (mood.js), all the way through: under the films,
// under talk, on the way and in a fight. It lies low there, and lower under
// every word and every shot of his own.
//
// A piece is a file of short parts (tools/music/cut.py), each a recording of
// its own that runs a little into the next. Only the part that is heard and
// the one after it are decoded, a few megabytes, and laid end to end on the
// sound's own clock. No more than two pieces sound at a time, the one that
// goes and the one that comes. A piece is fetched when it is first wanted, or
// a little before, after everything else the page asks for; and half a minute of
// it at a time (scripts/pieces.mjs), for the friends all load it over one home's line.
//
// score.step(dt, {mood, talk, said, quiet}) each tick: `mood`, what mood.js
// says; `talk`, someone has something to say; `said`, a voice is heard, or
// will be in SOONER; `quiet`, the player's own radio takes the place of the
// way's music. score.hold(on): the game stands still. score.shot(): he has
// fired, or another near him. `score.on`: his radio has to be still.
import {again} from '../again.js'
import {readPack} from './speech.js'
import {PIECES} from './score-table.js'

// Which piece goes with a mood; where there are two, by turns from chapter to
// chapter. For another piece: its name here, and tools/music/cut.py again.
export const PLAYS = {
  walk:['the-long-dark','undertow'],
  tense:['intervention'],
  fight:['juggernaut','emergent'],
  boss:['goliath'],
  riddle:['time-and-space'],
  tender:['in-this-moment'],
  sorrow:['she-moved-mountains'],
  rise:['resolutions'],
  film:['uprising']
}
export const pieceOf = (mood, chapter = 1) => { const all = PLAYS[mood]; return all ? all[(chapter-1)%all.length] : null }
// How loud, all in decibels. VOICE: the voices as they come out of the game,
// in LUFS (measured: Cắt -18, Vy, by radio, -14, all together -16). The music
// lies so far below them while nobody speaks (`still`) and under their words
// (`words`), and `shot` lower yet while there is firing. Of what is taken off
// under words, `dip` is taken where the words are. TRIM: a mood that is to be
// louder or softer than the others: where men are about, his steps and shots
// far off (-28 to -31) have to come through.
export const VOICE = -16, UNDER = {still:-8,words:-14,shot:-3,dip:-4}, TRIM = {tense:-3,fight:-3,boss:-2}
// The pieces as they lie in their files, in LUFS; what the dip takes off by itself.
const PIECE = -20, DIPPED = -.5
const gainOf = db => 10**(db/20)
export const levelOf = mood => gainOf(VOICE+UNDER.still-PIECE+(TRIM[mood] ?? 0))
// Before a word it goes down SOONER, and over FALL seconds; it stays down
// STAYS after it, and is back in RISE.
export const SOONER = .15
const FALL = .12, STAYS = .35, RISE = .7, FIRES = .4
// In seconds: how a mood comes and goes; how still it is after a death.
export const FADE = {in:2.5,out:2.5,fight:1.5,after:3,sorrow:3,gone:.8}, STILL = 4.5
// The parts run into each other over JOIN; the next is decoded AHEAD of its
// time; a piece goes on where it was if that is not longer ago than BACK; and
// LINGER after the last word the player's radio may be heard again.
const PAD = .15, JOIN = .04, AHEAD = 5, BACK = 90, LINGER = 4, KEPT = 5
// The next file of a piece is fetched so many parts before its first is decoded.
const EARLY = 2
export const pieceFile = (file, k) => file.replace(/\.bin$/,'-'+k+'.bin')
// What is about to be wanted, soon after the start.
const SOON = ['fight','tense','tender']
const home = name => new URL('music/'+name,location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,''))

/* `ctx`: () => the page's audio context, or null while there is no sound;
   `wanted`: () => whether music is on; `chapter`: its number. */
export function createScore({ctx, wanted = () => true, chapter = 1, get = url => again(url,{priority:'low'}), url = home, table = PIECES}) {
  const packs = new Map(), left = new Map()
  let desk = null, now = null, going = [], mood, held = false, time = 0, from = 0, talked = 0, fired = 0, spoken = 0, soon = 0, dip = 1, cut = 0, turn = 0
  const score = {on:false,step,hold,shot() { fired = FIRES },ready:bring,
    get playing() { return now?.name ?? null },get mood() { return mood ?? null },get level() { return now ? now.want*dip : 0 },
    // For the tools: how many recordings are held, decoded or not, in bytes.
    get kept() { let packed = 0, open = 0; for (const p of packs.values()) for (const f of p.files.values()) packed += f.buffer.byteLength; for (const v of [now,...going]) for (const s of v?.parts ?? []) open += s.buffer.length*s.buffer.numberOfChannels*4; return {packed,open} },
    get voices() { return [now,...going].filter(Boolean) }}

  // ---- the files -------------------------------------------------------------
  function bring(name) {
    let p = packs.get(name)
    if (!p) {
      p = {pack:null,files:new Map(),at:0,busy:false,again:0}
      packs.set(name,p)
    }
    if (!p.pack) fetchIt(name,p,0)
    p.at = time
    return p.pack
  }
  // One file of it, `k`, unless it is here or on its way.
  function fetchIt(name, p, k) {
    if (p.busy || p.files.has(k) || time < p.again) return
    p.busy = true
    get(url(pieceFile(table[name].file,k))).then(r => { if (!r.ok) throw Error(name); return r.arrayBuffer() }).then(b => {
      if (k) p.files.set(k,{buffer:b,base:-p.pack.parts[k*p.pack.each][0]})
      else { const {buffer,base,list} = readPack(b); p.files.set(0,{buffer,base}); p.pack = list }
      p.busy = false
      // Those not heard for longest are let go; the browser has them still.
      const old = [...packs].filter(([n,o]) => o.pack && n !== now?.name && o !== p).sort((a,b) => a[1].at-b[1].at)
      while (old.length >= KEPT) packs.delete(old.shift()[0])
    }).catch(() => { p.busy = false; p.again = time+20 })
  }

  // ---- the way to the ear ------------------------------------------------------
  function wire(bell) {
    if (desk?.bell === bell) return desk
    const all = bell.createGain(), words = bell.createBiquadFilter()
    words.type = 'peaking'
    words.frequency.value = 2200
    words.Q.value = .6
    words.gain.value = 0
    words.connect(all).connect(bell.destination)
    dip = 1
    cut = 0
    return desk = {bell,all,words}
  }

  // ---- one piece ----------------------------------------------------------------
  // `k`: the part to begin with, `into`: how far into it.
  function begin(name, pack, level, rise) {
    const {bell,words} = wire(ctx()), was = left.get(name), gain = bell.createGain()
    const [k,into] = was && time-was.time < BACK ? was.at : [0,0]
    gain.gain.value = 0
    gain.connect(words)
    now = {name,pack,files:packs.get(name),gain,bell,want:level,rise,turn:++turn,parts:[],next:k,into,at:null,busy:false}
    decode(now)
  }
  // Part `k` as it came, or null while its file is not here: then it is asked for.
  function coded(v, k) {
    const p = v.files, n = Math.floor(k/v.pack.each), f = p.files.get(n)
    if (!f) { fetchIt(v.name,p,n); return null }
    const [first,count] = v.pack.parts[k]
    return f.buffer.slice(f.base+first,f.base+first+count)
  }
  function decode(v) {
    const part = coded(v,v.next), now = v.bell.currentTime
    if (!part) return
    // Its file came late: on from where the music stopped.
    if (v.at !== null && v.at < now) v.at = now+.05
    v.busy = true
    v.bell.decodeAudioData(part).then(buffer => { v.busy = false; if (!v.over) lay(v,buffer) },() => { v.busy = false; if (!v.over) onward(v) })
  }
  const after = (v, k) => k+1 < v.pack.parts.length ? k+1 : v.pack.loop, onward = v => { v.next = after(v,v.next) }
  // A part in its place after the one before it, both heard over JOIN.
  function lay(v, buffer) {
    const {bell} = v, long = v.pack.parts[v.next][2], source = bell.createBufferSource(), gain = bell.createGain(), g = gain.gain, t = bell.currentTime+.05, first = v.at === null
    if (first) { v.at = t-v.into; v.gain.gain.setValueAtTime(0,t); v.gain.gain.setTargetAtTime(v.want,t,v.rise/3) }
    // Late: from where it would be by now, softly.
    const start = Math.max(v.at-(first ? 0 : JOIN/2),t), end = v.at+long+JOIN/2
    if (end-start > .1) {
      g.setValueAtTime(0,start)
      g.linearRampToValueAtTime(1,start+JOIN)
      g.setValueAtTime(1,end-JOIN)
      g.linearRampToValueAtTime(0,end)
      source.buffer = buffer
      source.connect(gain).connect(v.gain)
      const part = {k:v.next,at:v.at,source,gain,buffer}
      source.onended = () => { gain.disconnect(); v.parts = v.parts.filter(p => p !== part) }
      source.start(start,PAD+start-v.at)
      source.stop(end+.01)
      v.parts.push(part)
    }
    v.at += long
    // Asleep for so long that whole parts went by: on from here.
    if (v.at < t) v.at = t
    onward(v)
  }
  const place = v => { const t = v.bell.currentTime, p = v.parts.findLast(p => p.at <= t+.001) ?? v.parts[0]; return p ? [p.k,Math.max(0,t-p.at)] : [v.next,0] }
  function leave(v, fall) {
    if (v.at !== null) left.set(v.name,{at:place(v),time})
    v.over = true
    v.gain.gain.cancelScheduledValues?.(v.bell.currentTime)
    v.gain.gain.setTargetAtTime(0,v.bell.currentTime,fall/4)
    v.ends = v.bell.currentTime+fall*1.3
    going.push(v)
  }
  // Whoever is still on his way out when a third comes goes quicker.
  function clear(bell, all) {
    if (going.length) going = going.filter(v => {
      if (!all && v.bell === bell && bell.currentTime < v.ends) return true
      for (const p of v.parts) { p.source.onended = null; try { p.source.stop() } catch {} p.gain.disconnect() }
      v.parts = []
      v.gain.disconnect()
      return false
    })
  }

  // ---- each tick ----------------------------------------------------------------
  function step(dt, {mood:to = null, talk = false, said = false, quiet = false} = {}) {
    time += dt
    fired -= dt
    spoken = said ? STAYS : spoken-dt
    talked = talk ? LINGER : Math.max(0,talked-dt)
    const was = mood
    if (to !== mood) {
      mood = to
      // After a death nothing for a while, and then what is left.
      from = to === 'sorrow' && was !== undefined && was !== 'film' ? time+STILL : to === null ? Infinity : 0
    }
    score.on = mood !== 'walk' || talked > 0
    const bell = ctx()
    if (!bell || bell.state !== 'running') return
    clear(bell)
    if (held) return
    const name = mood && wanted() && !(quiet && !score.on) ? pieceOf(mood,chapter) : null
    // It is made ready at once, though it may not be heard yet.
    const pack = name ? bring(name) : null
    if (now && now.name !== name && (pack || !name || from > time)) {
      const fall = mood === null || mood === 'sorrow' ? FADE.gone : mood === 'fight' || mood === 'boss' ? FADE.fight : was === 'fight' ? FADE.after : FADE.out
      leave(now,fall)
      now = null
      if (going.length > 1) { const v = going[0]; v.gain.gain.setTargetAtTime(0,bell.currentTime,.08); v.ends = Math.min(v.ends,bell.currentTime+.4) }
    }
    if (pack && !now && time >= from) begin(name,pack,levelOf(mood),mood === 'fight' || mood === 'boss' ? FADE.fight : mood === 'sorrow' ? FADE.sorrow : FADE.in)
    if (now) {
      if (!now.busy && (now.at === null || now.at-bell.currentTime < AHEAD)) decode(now)
      let k = now.next
      for (let i = 0; i < EARLY; i++) k = after(now,k)
      fetchIt(now.name,now.files,Math.floor(k/now.pack.each))
      const under = spoken > 0, less = gainOf((under ? UNDER.words-UNDER.still-DIPPED : 0)+(fired > 0 ? UNDER.shot : 0)), words = under ? UNDER.dip : 0
      if (less !== dip) { desk.all.gain.setTargetAtTime(less,bell.currentTime,(less < dip ? FALL : RISE)/3); dip = less }
      if (words !== cut) { cut = words; desk.words.gain.setTargetAtTime(words,bell.currentTime,(words ? FALL : RISE)/3) }
      // What is likely next, one at a time, once this one is well under way.
      if ((soon += dt) > 6) { soon = 0; const next = SOON.map(m => pieceOf(m,chapter)).find(n => !packs.get(n)); if (next && ![...packs.values()].some(p => p.busy)) bring(next) }
    }
  }
  function hold(on) {
    if (held === !!on) return
    held = !!on
    const bell = ctx()
    // Not with a click; and nothing is left to run for nobody.
    if (held && now) { leave(now,.12); now = null }
    if (held && bell) setTimeout(() => { if (held) clear(bell,true) },260)
  }
  return score
}
