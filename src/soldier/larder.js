// What a chapter is going to need, laid in beforehand. The friends all load
// over the room maker's one home line, and a file of half a megabyte
// for each of them fills it for a second or more, while the words of the game
// wait behind it. So the voices, the beginnings of the music, those the chapter
// is about and the pictures of its end come while people wait
// in the waiting room, watch the film and talk, one file after another; none is
// begun while there is fighting; and the next chapter's once this one is over.
//
// It tells the server that it is ahead of time (scripts/shelf.mjs, rankOf):
// whatever is wanted now goes before it.
//
// It only sees to it that the browser has the files, and keeps nothing of them
// itself. Whoever wants them (score.js, speech.js, cast.js, closing.js) asks for
// them as ever, and gets them from there.
import {again} from '../again.js'
import {streetFile} from '../render/kit.js'
import {PIECES} from './score-table.js'
import {PACKS} from './speech-table.js'
import {pieceFile,pieceOf} from './score.js'
import {filmFile} from './speech.js'
import {HEROES} from './heroes.js'
import {chapterOf} from './story/chapters.js'
import {fileOf,picturesOf,SCENES} from './story/coda.js'
import {STILLS} from './story/stills.js'

// Which moods' music, and which half minute of it, in the order it is needed.
const FIRST = ['walk','tense','fight'], THEN = ['fight','tense','walk'], LAST = ['tender','riddle','sorrow','rise'], BOSS = ['boss']
// Whose bodies hang on the soldier's bones: they are there on every setting.
const MEN = {3:['ken'],4:['ut'],6:['khoi','vac'],8:['khoi','nhan'],10:['khoi']}
// Those besides whom a chapter's film or its own doings bring in.
const ALSO = {1:['vy'],3:['lam','vy'],7:['lam','ha'],8:['vy']}
// Who has a body of a name other than his sheets' (four.js).
const BODY = {ut:{4:'ut-s'}}
/* The story's own people in a chapter, by the name of their files. `fine`:
   there are the detailed bodies of the city's people, and so those that hang on
   their joints (friend.js). */
export function peopleOf(chapter, fine = false) {
  const c = chapterOf(chapter), told = [c.friend,...c.friends ?? [],c.ward].map(f => HEROES[f?.seed]).filter(Boolean)
  return [...new Set([...MEN[chapter] ?? [],...fine ? [...told,...ALSO[chapter] ?? []] : []])]
}
export function stock(chapter, {film = null, voices = true, music = true, people = false, fine = false, end = false} = {}) {
  const tune = (mood, k) => { const name = pieceOf(mood,chapter); return name && 'music/'+pieceFile(PIECES[name].file,k) }
  // Someone is there to be fought by himself.
  const duel = chapterOf(chapter).beats.some(b => b.kind === 'boss' || b.rival) ? BOSS : []
  const voice = name => PACKS[name] && 'voices/'+PACKS[name].file
  return [...new Set([
    ...voices ? ['voices/'+filmFile(PACKS.film.file,chapter),voice('c'+chapter),voice('all')] : [],
    // The first to be heard; then those who are seen; then what comes later.
    ...music && film ? [tune(film,0)] : [],
    ...people ? peopleOf(chapter,fine).flatMap(id => [(BODY[id]?.[chapter] ?? id)+'.bin',id+'.webp',id+'-n.webp']).map(f => streetFile('cast-'+f).href) : [],
    ...music ? [...[...FIRST,...duel].map(m => tune(m,0)),film && tune(film,1),...[...THEN,...duel].map(m => tune(m,1)),...LAST.map(m => tune(m,0))] : [],
    ...end ? [...picturesOf(SCENES[chapter] ?? []),...chapterOf(chapter).passage ? Object.values(STILLS) : []].map(fileOf) : []
  ].filter(Boolean))]
}
const home = path => new URL(path,location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,''))
const later = ms => new Promise(done => setTimeout(done,ms))

/* `busy`: () => whether there is fighting: nothing is begun then. lay(paths,
   first): `first` puts them before what still waits, which was the last chapter's. */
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
    lay(paths, first = false) {
      const fresh = [...new Set(paths)].filter(p => !had.has(p) || first && queue.includes(p))
      for (const p of fresh) { had.add(p); if (queue.includes(p)) queue.splice(queue.indexOf(p),1) }
      queue.splice(first ? 0 : queue.length,0,...fresh)
      return run()
    }}
}
