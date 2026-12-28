// Who sees what of a riddle (story/director.js, a beat of kind 'solve'). One
// has his hands on the device: the first to come within reach of it, for as
// long as he stays. The others see the sheet alone, wherever they are, or
// where the beat has a `panel`, at that place. One who is on his own, or the
// only one on his feet, sees both. Those told of: {id, x, z, down}.
// A riddle with two places (`two`) has the second at the `panel`: whoever
// comes there first has that one (`mate`), and each has his own part of the
// sheet by it. The one place and the other are `side` 0 and 1.
export const REACH = 2.8, PANEL = 4
const TWO = ['safe']
export const twofold = kind => TWO.includes(kind)
const off = (p, at) => at ? Math.hypot(p.x-at.x,p.z-at.z) : Infinity
const reach = beat => beat.within ?? REACH

// On the one machine that runs the story: whose hands are on it. He keeps
// his place while he is there; it is sent to the others with the riddle.
export function appoint({now, beat}, squad) {
  const r = now.riddle
  if (!r) return
  const first = (at, held, not) => {
    const near = squad.filter(p => !p.down && p.id !== not && off(p,at) < reach(beat)+(p.id === held ? .5 : 0))
    return near.some(p => p.id === held) ? held : near.sort((a,b) => off(a,at)-off(b,at))[0]?.id ?? null
  }
  r.hand = first(now.places[beat.place],r.hand)
  if (twofold(r.kind)) r.mate = first(now.places[beat.panel],r.mate,r.hand)
}
// What the player `id` has of it: `hand`, `sheet`, `alone`, and `seek`, where
// he has to go to see the sheet, with how far that is; `side`: which of two
// places is his, null for both.
export function part({now, beat}, squad, id) {
  const r = now.riddle, me = squad.find(p => p.id === id)
  if (!r || !me || me.down) return {hand:false,sheet:false,alone:false,seek:null,away:0,side:null}
  const alone = squad.every(p => p.down || p.id === id), at = beat.panel ? now.places[beat.panel] : null
  const hand = r.hand === id, away = beat.panel ? off(me,at) : 0
  if (twofold(r.kind)) {
    const mate = !hand && r.mate === id, has = hand || mate
    return {hand:has,alone,sheet:has,seek:!alone && !has && r.hand !== null && (r.mate ?? null) === null ? at : null,away,side:alone || !has ? null : +mate}
  }
  // Where no one is at the device yet, whoever is not by the panel goes there first.
  return {hand,alone,sheet:alone || !hand && (!beat.panel || away < PANEL),seek:!alone && !hand && beat.panel && r.hand !== null && away >= PANEL ? at : null,away,side:null}
}

// A move as it may come from another machine: only what a riddle knows.
const small = (list, most, top) => Array.isArray(list) && list.length <= most && list.every(v => Number.isInteger(v) && v >= 0 && v <= top)
export function tidy(m) {
  if (!m || typeof m !== 'object') return null
  if (typeof m.say === 'string') return m.say.trim() ? {say:m.say.slice(0,90)} : null
  if (Number.isInteger(m.cut) && m.cut >= 0 && m.cut < 9) return {cut:m.cut}
  if (typeof m.word === 'string' && /^[A-Z]{2,9}$/.test(m.word)) return {word:m.word}
  for (const [key,most,top] of [['set',4,9],['code',3,9],['levers',9,1],['dial',3,9]]) if (small(m[key],most,top)) return {[key]:[...m[key]]}
  return null
}
// Whether one who stands at `p` may do that: anyone may say something, only
// one at the device lay hands on it. What another machine says of where he
// is lags a little.
export const may = ({now, beat}, move, p) => !!move && !!now.riddle && (move.say !== undefined || off(p,now.places[beat?.place]) < reach(beat)+2 || twofold(now.riddle.kind) && off(p,now.places[beat?.panel]) < reach(beat)+2)
