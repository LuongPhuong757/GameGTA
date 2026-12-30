// The one shot of chapter 4 that is like no other (four.js, stealth.js): it cuts
// her off in the middle of a word, and everything else with her. One recording,
// laid together beforehand (tools/soldier/shot.py): the crack, the blow under it,
// what comes back from the hills and the water, birds, and a thin ringing. While
// it is loud nothing else is heard, so nothing can push it over the top. Every
// machine makes it for its own player.
//
// createLastShot({voice, lens}) → {ready(), fire(mine)}: `ready`, called again
// and again while it may be near, fetches and decodes it; `fire`: now, `mine` if
// it is his own rifle.
import {again} from '../../again.js'
import {sounds} from '../sounds.js'

export const FILE = 'phat-sung-db6cccdd63.bin'
// In seconds: how long the city is gone and how it comes back; how long what
// the game itself sounds is; how long the picture is dark, and how it clears.
export const GONE = {city:3,back:4,rest:1.6}, DARK = .03, CLEARS = .14
// The view thrown up and aside: his own rifle, and one beside him.
const KICK = [[.02,-.006],[.075,.02]]
// Tried again so long after the file could not be had, in calls of ready().
const AGAIN = 600
const home = name => new URL('music/'+name,location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,''))

export function createLastShot({voice, lens = null, get = url => again(url), url = home, page = globalThis.document}) {
  let data = null, asked = 0, buffer = null, busy = false, veil = null
  function ready() {
    if (buffer || busy) return
    if (!data) {
      if (asked > 0) { asked--; return }
      busy = true
      get(url(FILE)).then(r => { if (!r.ok) throw Error(FILE); return r.arrayBuffer() }).then(b => { data = b; busy = false },() => { asked = AGAIN; busy = false })
      return
    }
    const bell = voice.bell?.()
    if (bell?.state !== 'running') return
    busy = true
    // Decoding empties what it is given.
    bell.decodeAudioData(data.slice(0)).then(b => { buffer = b; busy = false },() => { data = null; asked = AGAIN; busy = false })
  }
  function sound(bell, out) {
    if (buffer) {
      const source = bell.createBufferSource()
      source.buffer = buffer
      source.connect(out)
      source.onended = () => source.disconnect()
      source.start()
      return
    }
    // It never came: the heaviest there is of what is made on the spot.
    const low = bell.createGain()
    low.gain.value = .4
    low.connect(out)
    sounds.cannon(bell,low)
    sounds.ringing(bell,low,3)
  }
  // A blink of the picture: dark, not bright, once, and gone.
  function blink() {
    if (!page?.body) return
    if (!veil) { veil = page.createElement('div'); veil.setAttribute('aria-hidden','true'); veil.style.cssText = 'position:fixed;inset:0;z-index:2;pointer-events:none;background:#000;opacity:0'; page.body.append(veil) }
    veil.animate?.([{opacity:.92},{opacity:.92,offset:DARK/(DARK+CLEARS)},{opacity:0}],{duration:(DARK+CLEARS)*1000})
  }
  function fire(mine = false) {
    voice.speech?.cut(GONE.rest)
    voice.drop?.(GONE.city,GONE.back)
    voice.bare?.(sound)
    lens?.kick(...KICK[+!!mine])
    blink()
    buffer = null
  }
  return {ready,fire,get here() { return !!buffer }}
}
