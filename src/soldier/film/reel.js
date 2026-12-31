// The opening film as a picture file, made beforehand (branch phim-dep), in
// place of the one the city plays itself (opening.js). It is fetched while the
// city loads and played as it comes. Where it can not be had, or not soon
// enough, `failed`, and the city plays its own.
//
// reel.play(t, loud) each tick while it is on: it runs, near `t` seconds;
// without such a call for a while it stands still, as the game does in a pause.
import {LONG,WORDS} from './reel-lines.js'

export const FILE = 'film/mo-dau.mp4', PATIENCE = 12
const STALE = 400, APART = .5
export const reelScore = () => ({long:LONG,parts:[{id:'reel',at:0,end:LONG}],lines:WORDS.map(([at,end,name,text]) => ({at,end,who:name,name,text,radio:false}))})
const stamp = typeof __REEL__ === 'undefined' ? '' : '?v='+__REEL__

export function createReel(root, {make = () => document.createElement('video'), url = new URL(FILE+stamp,location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,'')).href, clock = () => performance.now(), every = setInterval} = {}) {
  const film = make()
  let called = -Infinity, starting = false
  const reel = {film,failed:false,steady:false,play,stop,
    get ready() { return !reel.failed && film.readyState >= 3 },
    get at() { return film.currentTime },
    get stalled() { return film.readyState < 3 || film.seeking }}
  Object.assign(film,{className:'reel',playsInline:true,preload:'auto',disablePictureInPicture:true,hidden:true})
  film.addEventListener('error',() => { reel.failed = true; film.hidden = true })
  film.src = url
  root.prepend(film)
  every(() => { if (!reel.steady && !film.paused && clock()-called > STALE) film.pause() },200)
  // `t`: where it is to be, or null, to go by itself.
  function play(t, loud) {
    called = clock()
    film.hidden = false
    if (film.muted === loud) film.muted = !loud
    if (t !== null && Math.abs(film.currentTime-t) > APART && !film.seeking) film.currentTime = t
    if (!film.paused || starting || film.ended) return
    starting = true
    // Not allowed any sound yet: then without, till the first tap.
    film.play()?.catch(() => { if (!film.muted) { film.muted = true; return film.play()?.catch(() => {}) } }).finally(() => { starting = false })
  }
  function stop() { called = -Infinity; film.pause(); film.hidden = true }
  return reel
}
