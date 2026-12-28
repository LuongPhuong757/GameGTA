// Who sees what of a riddle (story/director.js, a beat of kind 'solve'). One
// has his hands on the device: the first to come within reach of it, for as
// long as he stays. The others see the sheet alone, wherever they are, or
// where the beat has a `panel`, at that place. One who is on his own, or the
// only one on his feet, sees both. Those told of: {id, x, z, down}.
//
// Two at once (`twin`): each device has a sheet of its own in its lid, so
// that whoever has his hands on one sees both, and two players can do one
// each. Those with free hands go to the nearest device no one is at; once
// both are taken they see the sheet of the nearer one.
export const REACH = 2.8, PANEL = 4
const off = (p, at) => at ? Math.hypot(p.x-at.x,p.z-at.z) : Infinity
const reach = beat => beat.within ?? REACH

// On the one machine that runs the story: whose hands are on it. He keeps
// his place while he is there; it is sent to the others with the riddle.
export function appoint({now, beat}, squad) {
  if (now.riddle) lay(now.riddle,now.places[beat.place],beat,squad)
  if (now.twin) lay(now.twin,now.places[beat.twin.place],beat,squad)
}
function lay(r, at, beat, squad) {
  const near = squad.filter(p => !p.down && off(p,at) < reach(beat)+(p.id === r.hand ? .5 : 0))
  r.hand = near.some(p => p.id === r.hand) ? r.hand : near.sort((a,b) => off(a,at)-off(b,at))[0]?.id ?? null
}
// What the player `id` has of it: `hand`, `sheet`, `alone`, and `seek`, where
// he has to go to see the sheet, with how far that is. Of two at once also
// `at`, which of them he is concerned with, 0 or 1, and `toward`, its place.
export function part({now, beat}, squad, id) {
  if (now.twin) return half({now,beat},squad,id)
  const r = now.riddle, me = squad.find(p => p.id === id)
  if (!r || !me || me.down) return {hand:false,sheet:false,alone:false,seek:null,away:0}
  const alone = squad.every(p => p.down || p.id === id), at = beat.panel ? now.places[beat.panel] : null
  const hand = r.hand === id, away = beat.panel ? off(me,at) : 0
  // Where no one is at the device yet, whoever is not by the panel goes there first.
  return {hand,alone,sheet:alone || !hand && (!beat.panel || away < PANEL),seek:!alone && !hand && beat.panel && r.hand !== null && away >= PANEL ? at : null,away}
}

function half({now, beat}, squad, id) {
  const both = [[now.riddle,now.places[beat.place]],[now.twin,now.places[beat.twin.place]]], me = squad.find(p => p.id === id)
  const left = [0,1].filter(k => !both[k][0].done)
  if (!me || me.down || !left.length) return {hand:false,sheet:false,alone:false,seek:null,away:0,at:left[0] ?? 1,toward:null}
  const alone = squad.every(p => p.down || p.id === id), mine = left.find(k => both[k][0].hand === id)
  const is = (at, hand, sheet) => ({hand,alone,sheet:sheet || alone,seek:null,away:off(me,both[at][1]),at,toward:both[at][1]})
  if (mine !== undefined) return is(mine,true,true)
  // The nearest of the free to the nearest free device, the same everywhere.
  let free = squad.filter(p => !p.down && !left.some(k => both[k][0].hand === p.id)), open = left.filter(k => (both[k][0].hand ?? null) === null)
  while (free.length && open.length) {
    const [p,k] = free.flatMap(p => open.map(k => [p,k,off(p,both[k][1])])).reduce((a,b) => b[2] < a[2] ? b : a)
    if (p.id === id) return is(k,false,false)
    free = free.filter(q => q !== p)
    open = open.filter(q => q !== k)
  }
  return is(left.reduce((a,b) => off(me,both[b][1]) < off(me,both[a][1]) ? b : a),false,true)
}

// A move as it may come from another machine: only what a riddle knows.
const small = (list, most, top) => Array.isArray(list) && list.length <= most && list.every(v => Number.isInteger(v) && v >= 0 && v <= top)
export function tidy(m) {
  if (!m || typeof m !== 'object') return null
  if (typeof m.say === 'string') return m.say.trim() ? {say:m.say.slice(0,90)} : null
  if (Number.isInteger(m.cut) && m.cut >= 0 && m.cut < 9) return {cut:m.cut}
  if (typeof m.word === 'string' && /^[A-Z]{2,9}$/.test(m.word)) return {word:m.word}
  for (const [key,most,top] of [['set',4,9],['code',3,9],['levers',9,1]]) if (small(m[key],most,top)) return {[key]:[...m[key]]}
  return null
}
// Whether one who stands at `p` may do that: anyone may say something, only
// one at the device lay hands on it. What another machine says of where he
// is lags a little.
export const may = ({now, beat}, move, p) => !!move && !!now.riddle && (move.say !== undefined || [beat?.place,beat?.twin?.place].some(name => name && off(p,now.places[name]) < reach(beat)+2))
