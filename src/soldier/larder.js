// What a chapter is going to need to be heard, laid in beforehand. The friends
// all load over the room maker's one home line, and a file of half a megabyte
// for each of them fills it for a second or more, while the words of the game
// wait behind it. So the voices and the beginnings of the music come while people wait
// in the waiting room, watch the film and talk, one file after another; none is
// begun while there is fighting; and the next chapter's once this one is over.
//
// It tells the server that it is ahead of time (scripts/shelf.mjs, rankOf):
// whatever is wanted now goes before it.
//
// It only sees to it that the browser has the files. Whoever plays them
// (score.js, speech.js) asks for them as ever, and gets them from there.
import {again} from '../again.js'
import {PIECES} from './score-table.js'
import {PACKS} from './speech-table.js'
import {pieceFile,pieceOf} from './score.js'
import {filmFile} from './speech.js'

// Which moods' music, and which half minute of it, in the order it is needed.
const FIRST = ['walk','tense','fight'], THEN = ['fight','tense','walk'], LAST = ['tender','riddle','sorrow']
export function stock(chapter, {film = null, voices = true, music = true} = {}) {
  const tune = (mood, k) => { const name = pieceOf(mood,chapter); return name && 'music/'+pieceFile(PIECES[name].file,k) }
  const voice = name => PACKS[name] && 'voices/'+PACKS[name].file
  return [...new Set([
    ...voices ? ['voices/'+filmFile(PACKS.film.file,chapter),voice('c'+chapter),voice('all')] : [],
    ...music ? [film && tune(film,0),...FIRST.map(m => tune(m,0)),film && tune(film,1),...THEN.map(m => tune(m,1)),...LAST.map(m => tune(m,0))] : []
  ].filter(Boolean))]
}
const home = path => new URL(path,location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,''))
const later = ms => new Promise(done => setTimeout(done,ms))

/* `busy`: () => whether there is fighting: nothing is begun then. */
export function createLarder({busy = () => false, get = path => again(home(path),{priority:'low',headers:{'X-Ahead':'1'}}).then(r => r.arrayBuffer()), rest = later} = {}) {
  const had = new Set(), queue = []
  let on = false
  async function run() {
    if (on) return
    on = true
    while (queue.length) {
      while (busy()) await rest(1000)
      // One that does not come is left to whoever wants it.
      try { await get(queue.shift()) } catch {}
    }
    on = false
  }
  return {get left() { return queue.length+(on ? 1 : 0) },
    lay(paths) { for (const p of paths) if (!had.has(p)) { had.add(p); queue.push(p) } return run() }}
}
