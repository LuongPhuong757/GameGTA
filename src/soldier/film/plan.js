// When each picture of a film begins and each line of it is said, from what is
// said and from how long that takes: plain sums, the same on every machine,
// whether it plays the voices or not.
import {lengthOf} from '../speech.js'
import {met,span} from '../story/director.js'

// Before the first word of a picture, and between two.
const FIRST = .5, GAP = .4
/* `parts`: [{id, least, after, lines}] → {long, parts: [{id, at, end}],
   lines: [{who, text, name, radio, at, end}]}, in seconds. */
export function plan(parts, facts = {}, length = lengthOf) {
  const out = {long:0,parts:[],lines:[]}
  let at = 0
  for (const p of parts) {
    let t = at, any = false
    for (const [who,text,when,how = {}] of p.lines) {
      if (!met(when,facts)) continue
      t += how.wait ?? (any ? GAP : FIRST)
      const long = length(who,text) || span(text)
      out.lines.push({who,text,name:how.as ?? who,radio:how.there ? false : who !== 'Cắt',at:t,end:t += long})
      any = true
    }
    const end = Math.max(at+p.least,any ? t+p.after : at)
    out.parts.push({id:p.id,at,end})
    at = end
  }
  out.long = at
  return out
}
/* The film before a chapter, with what is seen between its two pictures, if
   there is anything: `whole`, as plan() has it, and `cut`, when its one picture
   gives way to the other; `more`: the part that comes in there, or null. The
   second half is only put off: {long, parts, lines, cut, by: for how long}. */
export function between(whole, cut, more, facts = {}, length = lengthOf) {
  if (!more) return {...whole,cut,by:0}
  const inner = plan([more],facts,length), by = inner.long, late = (o, s) => ({...o,at:o.at+s,end:o.end+s})
  return {cut,by,long:whole.long+by,
    parts:[{id:'cau',at:0,end:cut},late(inner.parts[0],cut),{id:'cau-2',at:cut+by,end:whole.long+by}],
    lines:[...whole.lines.filter(l => l.at < cut),...inner.lines.map(l => late(l,cut)),...whole.lines.filter(l => l.at >= cut).map(l => late(l,by))]}
}
export const partAt = (p, t) => { let k = 0; while (k+1 < p.parts.length && t >= p.parts[k+1].at) k++; return k }
// What is to be done for one who comes to a chapter: 'play', or, if he is in the
// middle of it, 'offer'; null: nothing. Seen before or not: there is a button to leave it.
export const due = ({begun, asked = null}) => asked === '0' ? null : asked !== null ? 'play' : begun ? 'offer' : 'play'
