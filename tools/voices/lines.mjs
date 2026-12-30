// Every line that can be spoken: from the chapters as they are in play, all
// branches of them, from what else puts words in the queue, and from the film.
import {existsSync} from 'node:fs'
import {ALIAS,keyOf} from '../../src/soldier/speech.js'
import {WARN} from '../../src/soldier/story/houses.js'
import {BRIDGE,VILLAGE,WALLS} from '../../src/soldier/story/castle.js'
import {SCENES} from '../../src/soldier/story/coda.js'
import {FACES} from '../../src/soldier/faces.js'
import {SAME,CAST,cutOf,moodOf,recipeOf,sayingOf,thereOf,voiceOf} from './cast.mjs'
import {spoken} from './spoken.mjs'

export const NAMES = ['one','two','three','four','five','six','seven','eight','nine','ten']
export const PEOPLE = new Set([...Object.keys(FACES),...Object.keys(CAST),...Object.keys(SAME),...Object.keys(ALIAS)])
// Said by the code itself, not by a chapter: story/stealth.js.
const LOOSE = [[4,'Giọng lính','Ngừng bắn! Chỗ này để tôi.']]
// The film's own plain data, once it is there.
const FILM = new URL('../../src/soldier/film/script.js',import.meta.url)

const line = o => Array.isArray(o) && (o[0] === null || typeof o[0] === 'string') && typeof o[1] === 'string'
// Functions that make lines out of how things stand: asked with every way they
// can stand that makes a difference to one of them.
const WAYS = [null,'lam','ha'].flatMap(held => [0,1].map(k => ({at:0,broken:{},facts:{held},run:{seed:1,rolls:{held:k}},queue:[]})))
// `each(who, text, beat, number, part)` for all in `o`.
function walk(o, each, b = {}, k = -1, part = 'lines', seen = new Set()) {
  if (!o || typeof o !== 'object' && typeof o !== 'function' || seen.has(o)) return
  if (line(o)) { each(o[0],o[1],{...b,when:{...b.when,...o[2]},...o[3]?.there && {there:true}},k,part); return }
  if (typeof o === 'function') return
  seen.add(o)
  for (const [name,v] of Object.entries(o)) {
    const here = /^\d+$/.test(name) ? part : name
    if (typeof v === 'function' && (name === 'lines' || name === 'near')) for (const now of WAYS) { let made = null; try { made = v(now) } catch { /* not in this way */ } walk(made,each,b,k,part === 'early' ? 'early' : here) }
    else walk(v,each,b,k,part === 'fail' || part === 'wake' || part === 'early' ? part : here,seen)
  }
}
/* → {lines: [{who, text, key, chapters, mood, there, voice, say: [pieces], cut}],
   odd: what looks like a line but is no one's we know}. */
export async function collect() {
  const all = new Map(), odd = []
  function add(chapter, who, text, b = {}, k = -1, part = 'lines', late = false) {
    if (who === null || !text) return
    if (!PEOPLE.has(who)) { if (/[\s.!?]/.test(text)) odd.push([chapter,who,text]); return }
    const own = sayingOf(who,text), say = own ? own.split('|').map(s => s.trim()) : spoken(text), key = keyOf(who,text)
    if (!say.length) return
    const old = all.get(key)
    if (old && (old.who !== who && ALIAS[old.who] !== who && ALIAS[who] !== old.who || old.text !== text)) throw Error('One key for two lines: '+old.text+' / '+text)
    if (old) { if (!old.chapters.includes(chapter)) old.chapters.push(chapter); old.there &&= thereOf(chapter,who,text,b,k,late); return }
    all.set(key,{key,who,text,chapters:[chapter],mood:moodOf(who,text,b,part),there:thereOf(chapter,who,text,b,k,late),voice:voiceOf(who,text),say,cut:cutOf(who,text)})
  }
  for (const [i,name] of NAMES.entries()) {
    const chapter = (await import('../../src/soldier/story/'+name+'.js'))[name], n = i+1
    const {beats,...rest} = chapter
    // In the last chapter she is there from when she is cut loose.
    const free = beats.findIndex(b => b.kind === 'use' && b.place === 'vy')
    beats.forEach((b,k) => walk(b,(who,text,b,k,part) => add(n,who,text,b,k,part,free >= 0 && k >= free),b,k))
    walk(rest,(who,text,b,_,part) => add(n,who,text,b.there ? {there:true} : {},-1,part))
    // Told by Vy where someone is held (houses.js, createHeld).
    if (n !== 10 && (chapter.friend || chapter.friends)) for (const text of WARN) add(n,'Vy',text,{},-1,'hurt')
    if (n === 6) for (const p of [VILLAGE,BRIDGE,WALLS].flatMap(o => Object.values(o).flat())) if (p.hint) add(n,'Vy',p.hint,{force:{}})
  }
  // At the end of a chapter, of whoever was left behind; not by radio.
  for (const [n,scenes] of Object.entries(SCENES)) for (const s of scenes) walk(s.lines,(who,text,b) => add(+n,who,text,b),{there:true,coda:true,warm:!!s.warm})
  for (const [n,who,text] of LOOSE) add(n,who,text,{kind:'fight'})
  if (existsSync(FILM)) walk({...await import(FILM)},(who,text,b) => add(0,who,text,{...b,kind:'talk'}))
  return {lines:[...all.values()],odd}
}
export {recipeOf}
