// The squad's talk: a microphone and a loudspeaker, each on or off. With the
// microphone on one just talks; everyone is as loud wherever he is. It goes
// through the game's own room (link.js), never from page to page, and is
// kept nowhere. Out of a room there is no microphone, no audio context and
// no work.
import {CAN,EAR,FULL,MIC,STATE,frame,unframe} from './voice-wire.js'
import {BLOCK,createGate} from './voice-gate.js'
import {PACK,canOpus,createCoder,createReader,evener} from './voice-codec.js'
import {Jitter} from './voice-worklet.js'

// How long after a packet one is still shown as speaking.
const SHOWN = 300
const LOUDEST = 2
// What the browser says no with, and what it means here.
const NO = {NotAllowedError:'denied',SecurityError:'denied',NotFoundError:'none',OverconstrainedError:'none',NotReadableError:'busy',AbortError:'busy'}
const worklet = () => new URL('./voice-worklet.js',import.meta.url)
const safe = act => { try { return act() } catch { return null } }

/* `raw(bytes, full)`: to the room, unless more than `full` bytes wait.
   `state`: off, asking, on, denied, insecure, none, busy, lost or old. */
export function createVoice({raw, env = globalThis, now = () => performance.now()}) {
  const tab = safe(() => env.sessionStorage), kept = safe(() => env.localStorage)
  const load = (store, key) => safe(() => store.getItem('squad-'+key)), save = (store, key, value) => safe(() => store.setItem('squad-'+key,value))
  const loud = Number(load(kept,'volume') ?? 1)
  // The microphone's switch is remembered by this tab alone, through its
  // chapters: a game opened another day begins with it off.
  const voice = {mic:load(tab,'mic') === 'on',ear:load(kept,'ear') !== 'off',volume:loud >= 0 && loud <= LOUDEST ? loud : 1,state:'off',in:false,talking:false,mates:new Map(),watch:new Set(),
    flipMic,flipEar,louder,room,lost,leave,hear,speaks,sent:0,left:0,got:0,
    // Whether the browser waits for a key or a press before any sound.
    get waiting() { return !!ctx && ctx.state !== 'running' && voice.in && (voice.state === 'on' || voice.ear && speakers.size > 0) },
    get out() { return out },get context() { return ctx }}
  let ctx = null, desk = null, out = null, run = 0, mic = null, opus = {encode:false,decode:false}, id = 0, seq = 0, tried = -1e9
  const speakers = new Map(), changed = () => { for (const f of voice.watch) f() }
  const known = canOpus(env).then(able => { opus = able })

  // ---- the switches -------------------------------------------------------
  function flipMic(on = !voice.mic) {
    voice.mic = on
    save(tab,'mic',on ? 'on' : 'off')
    if (on && voice.in) open()
    else { close(); voice.state = 'off' }
    tell()
    changed()
  }
  function flipEar(on = !voice.ear) {
    voice.ear = on
    save(kept,'ear',on ? 'on' : 'off')
    if (!on) hush()
    level()
    rest()
    tell()
    changed()
  }
  function louder(value) {
    voice.volume = Math.max(0,Math.min(LOUDEST,+value || 0))
    save(kept,'volume',voice.volume)
    level()
    changed()
  }
  const level = () => out?.gain.setTargetAtTime(voice.ear ? voice.volume : 0,ctx.currentTime,.015)

  // ---- the audio context: its own, so that it goes on while the game is
  // paused or its sound is off ----------------------------------------------
  function begin() {
    if (ctx || !env.AudioContext) return
    ctx = new env.AudioContext({latencyHint:'interactive'})
    ctx.onstatechange = changed
    out = ctx.createGain()
    out.gain.value = voice.ear ? voice.volume : 0
    // Five at once, or one turned up, do not break.
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -6
    limit.ratio.value = 12
    limit.attack.value = .003
    limit.release.value = .12
    out.connect(limit).connect(ctx.destination)
    desk = ctx.audioWorklet ? ctx.audioWorklet.addModule(worklet()).then(() => true,() => false) : Promise.resolve(false)
  }
  function wake() { if (voice.in && ctx && ctx.state !== 'running' && ctx.state !== 'closed' && (voice.ear || voice.state === 'on')) ctx.resume().catch(() => {}) }
  function rest() { if (ctx && !voice.ear && !mic) ctx.suspend().catch(() => {}); else wake() }
  function hush() { for (const s of speakers.values()) s.off(); speakers.clear() }

  // ---- speaking ---------------------------------------------------------------
  function fail(why) { close(); voice.state = why; voice.mic = false; save(tab,'mic','off'); tell(); changed() }
  async function open() {
    close()
    const turn = run, media = env.navigator?.mediaDevices
    if (!env.isSecureContext) return fail('insecure')
    if (!media?.getUserMedia || !env.AudioContext || !env.AudioWorkletNode) return fail('old')
    voice.state = 'asking'
    changed()
    let stream = null
    const drop = () => { for (const t of stream?.getTracks() ?? []) t.stop() }
    try {
      // The mouse is the game's while it is played: to answer it is needed.
      const {state} = await env.navigator.permissions?.query({name:'microphone'}).catch(() => ({})) ?? {}
      if (turn !== run) return
      if (state === 'prompt' && env.document?.pointerLockElement) env.document.exitPointerLock()
      stream = await media.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:{ideal:1}}})
      if (turn !== run) return drop()
      begin()
      wake()
      const ready = await desk
      await known
      if (turn !== run) return drop()
      if (!ready) throw new Error('No worklet')
      const source = ctx.createMediaStreamSource(stream), node = new env.AudioWorkletNode(ctx,'squad-voice-take',{numberOfInputs:1,numberOfOutputs:1,channelCount:1,channelCountMode:'explicit'})
      // Nothing of it is heard here: it is only kept going.
      source.connect(node).connect(ctx.destination)
      const gate = createGate(), even = evener(ctx.sampleRate)
      let rest = new Float32Array(0), pair = [], first = false
      const coder = createCoder(p => { if (turn === run) send(p) },env)
      // Two blocks to a packet.
      function pack({block, fresh, last}) {
        pair.push(block)
        first ||= fresh
        if (pair.length < 2 && !last) return
        const samples = new Float32Array(PACK)
        pair.forEach((b,k) => samples.set(b,k*BLOCK))
        coder.take(samples,{fresh:first,last},opus.encode && [...voice.mates.values()].every(m => !m.ear || m.opus))
        pair = []
        first = false
      }
      node.port.onmessage = ({data}) => {
        if (turn !== run) return
        const more = even(data), all = new Float32Array(rest.length+more.length)
        all.set(rest)
        all.set(more,rest.length)
        let at = 0
        for (; at+BLOCK <= all.length; at += BLOCK) for (const b of gate.take(all.slice(at,at+BLOCK))) pack(b)
        rest = all.slice(at)
        if (voice.talking !== gate.open) { voice.talking = gate.open; changed() }
      }
      for (const track of stream.getTracks()) track.onended = () => {
        if (turn !== run) return
        // Unplugged: once more, with the one there is now.
        if (now()-tried > 5000) { tried = now(); open() } else fail('lost')
      }
      mic = {stop() { drop(); node.port.postMessage(0); node.port.onmessage = null; source.disconnect(); node.disconnect(); coder.close() }}
      voice.state = 'on'
      tell()
      changed()
    } catch (error) {
      drop()
      if (turn === run) fail(NO[error?.name] ?? 'busy')
    }
  }
  // The track is stopped, and the browser's own sign goes out.
  function close() {
    run++
    mic?.stop()
    mic = null
    voice.talking = false
    rest()
  }
  // Only while someone listens. What finds the line full is left out: his
  // number is used up, and they know that something is missing.
  function send({kind, body, fresh, last}) {
    if (![...voice.mates.values()].some(m => m.ear)) return
    if (raw(frame({kind,seq,fresh,last,body}),FULL)) voice.sent++
    else voice.left++
    seq = seq+1&65535
  }
  function tell() { if (voice.in) raw(frame({kind:STATE,body:[(voice.state === 'on' ? MIC : 0)|(voice.ear ? EAR : 0)|(opus.decode ? CAN : 0)]})) }

  // ---- listening ----------------------------------------------------------------
  // `bytes`: a packet as it came, whoever sent it and whatever is in it.
  function hear(bytes) {
    const p = unframe(bytes), mate = p && voice.mates.get(p.who)
    if (!mate) return
    if (p.kind === STATE) {
      const [is] = p.body
      Object.assign(mate,{mic:!!(is&MIC),ear:!!(is&EAR),opus:!!(is&CAN)})
      if (!mate.mic) mate.until = 0
      return changed()
    }
    voice.got++
    const before = speaks(p.who)
    mate.until = p.last ? 0 : now()+SHOWN
    if (before !== speaks(p.who)) changed()
    if (!voice.ear) return
    begin()
    if (!ctx) return
    if (!speakers.has(p.who)) speakers.set(p.who,speaker())
    // Held till it can be heard, it would only come late.
    if (ctx.state !== 'running') { wake(); return }
    speakers.get(p.who).take(p)
  }
  function speaks(who) { return who === id ? voice.talking : (voice.mates.get(who)?.until ?? 0) > now() }
  function speaker() {
    let node = null, gone = false
    const reader = createReader((samples, note) => node?.play(samples,note),env)
    desk.then(ready => {
      if (gone || !ctx) return
      if (ready) {
        const it = new env.AudioWorkletNode(ctx,'squad-voice-play',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1]})
        it.connect(out)
        node = {play:(samples, {cut, last}) => it.port.postMessage({samples,cut,last},[samples.buffer]),off() { it.port.postMessage(0); it.disconnect() }}
      } else {
        const it = ctx.createScriptProcessor(1024,0,1), sound = new Jitter(ctx.sampleRate)
        it.onaudioprocess = e => sound.pull(e.outputBuffer.getChannelData(0))
        it.connect(out)
        node = {play:(samples, note) => sound.push(samples,note),off() { it.onaudioprocess = null; it.disconnect() }}
      }
    })
    return {take:p => { if (node) reader.take(p) },off() { gone = true; node?.off(); reader.close() }}
  }

  // ---- the room --------------------------------------------------------------------
  const come = who => { if (who !== id && !voice.mates.has(who)) voice.mates.set(who,{mic:false,ear:false,opus:false,until:0}) }
  function gone(who) { voice.mates.delete(who); speakers.get(who)?.off(); speakers.delete(who) }
  // What the room itself has to say (room.js).
  function room(m) {
    if (m.welcome) {
      id = m.welcome
      voice.in = true
      for (const type of ['keydown','pointerdown','pointerup','touchend']) env.addEventListener?.(type,wake,{capture:true,passive:true})
      for (const who of m.here ?? []) come(who)
      if (voice.mic && !mic && voice.state !== 'asking') open()
      known.then(tell)
    }
    if (m.joined) { gone(m.joined); come(m.joined); known.then(tell) }
    if (m.left) gone(m.left)
    changed()
  }
  // The line is down, and will be up again: the microphone stays as it is.
  function lost() { for (const who of [...voice.mates.keys()]) gone(who); changed() }
  // Out of the room: all of it stops.
  function leave() {
    lost()
    voice.in = false
    if (voice.mic || mic) { voice.mic = false; save(tab,'mic','off') }
    close()
    voice.state = 'off'
    for (const type of ['keydown','pointerdown','pointerup','touchend']) env.removeEventListener?.(type,wake,{capture:true})
    ctx?.close().catch(() => {})
    ctx = out = desk = null
    changed()
  }
  return voice
}
