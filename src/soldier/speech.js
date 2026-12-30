// The voices of those who speak. Every line was spoken beforehand
// (tools/voices) and lies in a pack, one for each chapter, fetched behind
// everything else; one line is decoded as its turn comes and let go once it
// is over. How long each takes is in a table that is part of the game
// (speech-table.js), so that every machine knows it, whether it plays them
// or not, and before any of it has been fetched.
//
// const speech = createSpeech({ctx:() => audio context or null, film: number})
// speech.say(who, text, {radio, low}) → the seconds it takes; 0 if no one has
//   spoken it, or it is switched off: then there is only the text to read.
//   It cuts off whoever is speaking. `radio`: false for one who stands there;
//   if it is not given, as the table has it (tools/voices/cast.mjs, THERE).
//   `low`: how loud, against how it was made.
// speech.stop(); speech.hold(on): a pause, and on from the same word after it.
// speech.ready(lines) → Promise: the packs of these [who, text] are here, or
//   are not to be had; it never fails. speech.fetch(names): the same by name.
// The voices of the films go to the page a chapter to a file (scripts/films.mjs):
// `film` says which is this one's, and what is not in it is in the whole.
// speech.on, speech.volume (0 to 1.5): switch(on) and louder(volume), kept.
// speech.soft: a player is talking, so the characters are quieter.
// speech.under(bell, out): where the noise of the fight goes in place of
//   `out`: a little lower while someone speaks.
// speech.cut(for): whoever speaks is cut off as with a knife, and so is all that
//   sounds through `under`, which stays shut so many seconds.
import {again} from '../again.js'
import {PACKS} from './speech-table.js'

// How long a radio is open before anyone is heard on it: its click comes first.
export const OPEN = .16
// What is left of the noise while someone speaks, and of a voice while one of
// the players does.
const DUCK = .62, SOFT = .4
export const LOUDEST = 1.5
// A line that could not be had for so long is left out: it would come in after
// its own words.
const LATE = 1.1
// How long being cut off takes: no click, and no fading either.
const KNIFE = .004

// One person under two names has one voice (tools/voices/cast.mjs has who has which).
export const ALIAS = {'Kỹ sư Hà':'Hà','Giọng trên sóng':'Vy'}
// Two numbers of 32 bits over it, as text: short, and the same everywhere.
export function keyOf(who, text) {
  let a = 0x811c9dc5, b = 0x9747b28c
  const s = (ALIAS[who] ?? who ?? '')+'|'+text.normalize('NFC')
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a^c,0x01000193); b = Math.imul(b^c,0x5bd1e995); b ^= b>>>15 }
  return (a>>>0).toString(36).padStart(7,'0')+((b>>>0)%46656).toString(36).padStart(3,'0')
}
// key → [pack's name, seconds, whether he stands there]
const lengths = new Map()
for (const [name,{lines}] of Object.entries(PACKS)) for (const [key,hundredths] of Object.entries(lines)) lengths.set(key,[name,Math.abs(hundredths)/100,hundredths < 0])
/* How long a line takes to say, with the radio's click before it and the
   silence it leaves behind it; 0 for one that no one has spoken. The same on every machine. */
export const lengthOf = (who, text) => { const at = text && lengths.get(keyOf(who,text)); return at ? at[1]+OPEN : 0 }

// Whether he who says it stands there, and is not heard by radio.
export const hereOf = (who, text) => !!(text && lengths.get(keyOf(who,text))?.[2])

// A pack: a length, a list {key: [first, count]}, and the lines one after
// another, each a small file of its own.
export function readPack(buffer) {
  const size = new DataView(buffer).getUint32(0,true)
  return {base:4+size,buffer,list:JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))}
}
export const filmFile = (file, n) => file.replace(/\.bin$/,'-'+n+'.bin')
const home = name => new URL('voices/'+name,location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,''))
// A coded clip begins with up to a seventh of a second of nothing: where it
// begins to sound, less a breath.
function lead(buffer) {
  const wave = buffer.getChannelData?.(0) ?? [], far = Math.min(wave.length,.3*buffer.sampleRate)
  let i = 0
  while (i < far && Math.abs(wave[i]) < .003) i++
  return i < far ? Math.max(0,i/buffer.sampleRate-.025) : 0
}
const safe = act => { try { return act() } catch { return null } }

// The voices of the film a page is going to begin with, asked for while the city
// loads; createSpeech asks for the same file later on and has it from the browser.
export function filmAhead(n, {get = (...a) => again(...a), env = globalThis} = {}) {
  if (safe(() => env.localStorage.getItem('speech')) === 'off') return null
  return get(home(filmFile(PACKS.film.file,n)),{priority:'low'}).catch(() => {})
}
export function createSpeech({ctx, film = 0, get = url => again(url,{priority:'low'}), url = home, env = globalThis}) {
  const kept = safe(() => env.localStorage), loud = Number(safe(() => kept.getItem('speech-volume')) ?? 1)
  const packs = new Map(), arrived = new Map()
  let turn = 0, now = null, held = false, desk = null, hush = null, last = null, shut = 0
  const speech = {on:safe(() => kept.getItem('speech')) !== 'off',volume:loud >= 0 && loud <= LOUDEST ? loud : 1,soft:false,say,stop,hold,ready,fetch:bring,under,cut,
    switch(on = !speech.on) { speech.on = on; safe(() => on ? kept.removeItem('speech') : kept.setItem('speech','off')); if (!on) stop() },
    louder(value) { speech.volume = Math.max(0,Math.min(LOUDEST,Number(value) || 0)); safe(() => kept.setItem('speech-volume',speech.volume)); level() },
    // Someone is speaking just now, or is about to; what it took last time, for the tools.
    get busy() { return !!now },get heard() { return !!now?.source },
    // In how many seconds the voice begins; 0 while it is heard.
    get due() { return now?.source ? Math.max(0,now.began+now.from-now.bell.currentTime) : Infinity },last:null}

  // ---- the packs ------------------------------------------------------------
  const WHOLE = 'films', fileOf = name => name === WHOLE ? PACKS.film.file : name === 'film' && film ? filmFile(PACKS.film.file,film) : PACKS[name].file
  function pack(name) {
    if (!packs.has(name)) packs.set(name,get(url(fileOf(name))).then(r => { if (!r.ok) throw Error(name); return r.arrayBuffer() }).then(b => { const p = readPack(b); arrived.set(name,p); return p },
      // The film's own file is not to be had: then the whole. Else it is asked for
      // again by whoever wants it next.
      async () => { const all = name === 'film' && film ? await pack(WHOLE) : null; if (!all) packs.delete(name); return all }))
    return packs.get(name)
  }
  function bring(names) { return Promise.all(names.filter(n => PACKS[n]).map(pack)).then(() => {}) }
  function ready(lines) { return bring([...new Set(lines.map(([who,text]) => text && lengths.get(keyOf(who,text))?.[0]).filter(Boolean))]) }

  // ---- the way to the ear: straight, or as from a small radio ------------------
  function wire(bell) {
    if (desk?.bell === bell) return desk
    const out = bell.createGain(), low = bell.createBiquadFilter(), high = bell.createBiquadFilter(), radio = bell.createGain()
    low.type = 'highpass'; low.frequency.value = 260; low.Q.value = .7
    high.type = 'lowpass'; high.frequency.value = 4200; high.Q.value = .7
    // What the filters take away is given back.
    radio.gain.value = 1.26
    low.connect(high).connect(radio).connect(out).connect(bell.destination)
    desk = {bell,out,radio:low}
    out.gain.value = want()
    return desk
  }
  const want = () => speech.volume*(speech.soft ? SOFT : 1)
  function level() { if (desk) desk.out.gain.setTargetAtTime(want(),desk.bell.currentTime,.05) }
  function under(bell, out) {
    if (hush?.out !== out) { const gain = bell.createGain(); gain.gain.value = now?.source ? DUCK : 1; gain.connect(out); hush = {out,gain,bell} }
    return hush.gain
  }
  const duck = on => hush?.gain.gain.setTargetAtTime(on ? DUCK : 1,Math.max(hush.bell.currentTime,shut),on ? .04 : .18)
  function cut(long = 0) {
    stop()
    for (const [bell,g] of [[last?.bell,last?.gain.gain],[hush?.bell,hush?.gain.gain]]) {
      if (!g) continue
      const at = bell.currentTime
      g.cancelScheduledValues(at)
      g.setValueAtTime(g.value,at)
      g.linearRampToValueAtTime(0,at+KNIFE)
    }
    last = null
    if (!hush) return
    shut = hush.bell.currentTime+long
    hush.gain.gain.setTargetAtTime(1,shut,.25)
  }

  // ---- one line ---------------------------------------------------------------
  function say(who, text, {radio, low = 1} = {}) {
    const at = text && lengths.get(keyOf(who,text))
    stop()
    if (!at || !speech.on) return 0
    const line = now = {turn:++turn,key:keyOf(who,text),name:at[0],long:at[1],radio:radio ?? !at[2],low,asked:env.performance.now(),from:0,buffer:null,source:null}
    const p = arrived.get(at[0])
    if (p) decode(line,p)
    else pack(at[0]).then(p => p ? decode(line,p) : over(line))
    return at[1]+OPEN
  }
  function decode(line, p) {
    const bell = ctx(), at = p.list[line.key]
    if (line !== now) return
    if (!at && line.name === 'film' && film) { line.name = WHOLE; pack(WHOLE).then(p => p ? decode(line,p) : over(line)); return }
    if (!at || env.performance.now()-line.asked > LATE*1000) return over(line)
    // The sound is only just being let on, by the first tap.
    if (!bell || bell.state !== 'running') { setTimeout(decode,80,line,p); return }
    const first = p.base+at[0]
    bell.decodeAudioData(p.buffer.slice(first,first+at[1])).then(buffer => {
      if (line !== now) return
      line.buffer = buffer
      line.from = lead(buffer)
      if (!held) play(line,Math.max(0,OPEN-(env.performance.now()-line.asked)/1000))
    },() => over(line))
  }
  function play(line, wait = 0) {
    const bell = ctx()
    if (!bell) return over(line)
    const {out,radio} = wire(bell), source = bell.createBufferSource(), gain = bell.createGain(), at = bell.currentTime+wait
    level()
    source.buffer = line.buffer
    gain.gain.value = line.low
    source.connect(gain).connect(line.radio ? radio : out)
    source.onended = () => { gain.disconnect(); if (line.source === source && !held) over(line) }
    source.start(at,line.from)
    Object.assign(line,{source,gain,bell,began:at-line.from})
    speech.last = {key:line.key,after:env.performance.now()-line.asked}
    duck(true)
  }
  function over(line) { if (line !== now) return; now = null; duck(false) }
  // Not with a click: over a few hundredths of a second.
  function fade({source, gain, bell}) {
    last = {gain,bell}
    source.onended = () => { gain.disconnect(); if (last?.gain === gain) last = null }
    gain.gain.setTargetAtTime(0,bell.currentTime,.018)
    source.stop(bell.currentTime+.1)
  }
  function stop() {
    if (!now) return
    if (now.source) fade(now)
    over(now)
  }
  function hold(on) {
    if (held === !!on) return
    held = !!on
    const line = now
    if (!line?.buffer) return
    if (held) { if (!line.source) return; line.from = Math.max(0,Math.min(line.buffer.duration,line.bell.currentTime-line.began)); const {source,gain,bell} = line; line.source = null; fade({source,gain,bell}); duck(false) }
    // A breath before the word he was at.
    else { line.from = Math.max(0,line.from-.15); play(line) }
  }
  let soft = false
  Object.defineProperty(speech,'soft',{get:() => soft,set(on) { if (soft === !!on) return; soft = !!on; level() }})
  return speech
}
