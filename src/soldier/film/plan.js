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
export const partAt = (p, t) => { let k = 0; while (k+1 < p.parts.length && t >= p.parts[k+1].at) k++; return k }
// What is to be done for one who comes to a chapter: 'play', or, if he is in the
// middle of it, 'offer'; null: nothing. Seen before or not: there is a button to leave it.
export const due = ({begun, asked = null}) => asked === '0' ? null : asked !== null ? 'play' : begun ? 'offer' : 'play'
