// Who sees what of a riddle (story/director.js, a beat of kind 'solve'). One
// has his hands on the device: the first to come within reach of it, for as
// long as he stays. The others see the sheet alone, wherever they are, or
// where the beat has a `panel`, at that place. One who is on his own, or the
// only one on his feet, sees both. Those told of: {id, x, z, down}.
// A riddle with two places (`two`) has the second at the `panel`: whoever
// comes there first has that one (`mate`), and each has his own part of the
// sheet by it. The one place and the other are `side` 0 and 1.
//
// Two at once (`twin`): each device has a sheet of its own in its lid, so
// that whoever has his hands on one sees both, and two players can do one
// each. Those with free hands go to the nearest device no one is at; once
// both are taken they see the sheet of the nearer one.
//
// With three and more the sheet is cut (split.js): `deal`, who holds each piece
// of it, in their hands wherever they go; where there is a `panel` once one of
// them has been to it (`found`). `band`: who was there as it began, the ones it
// is dealt to; whoever comes later has a piece only if none of them can. It
// stays cut to its end, whoever leaves. Of two at once each sheet is dealt to
// the one at that device and to every other one of those with free hands.
import {MORE,SPLIT,deal,page,pieces} from './split.js'
import {RIDDLES} from './index.js'

// What was last settled of a riddle, on this machine: nothing is dealt, nor made
// again, while all stands as it did.
const last = new WeakMap()
export const REACH = 2.8, PANEL = 4
const TWO = ['safe']
export const twofold = kind => TWO.includes(kind)
const off = (p, at) => at ? Math.hypot(p.x-at.x,p.z-at.z) : Infinity
const reach = beat => beat.within ?? REACH

// On the one machine that runs the story: whose hands are on it. He keeps
// his place while he is there; it is sent to the others with the riddle.
export function appoint(story, squad) {
  const {now, beat} = story
  if (!now.riddle) return
  hands(story,squad)
  const both = [now.riddle,now.twin].filter(Boolean)
  if (!now.riddle.band) {
    // Who came during the task before this one is told apart till the next look
    // (soldier/index.js), and is one of them then.
    if (squad.some(p => p.fresh) && !last.has(now.riddle)) { last.set(now.riddle,{}); return }
    const band = squad.filter(p => !p.fresh).map(p => p.id), split = band.length >= SPLIT
    for (const r of both) Object.assign(r,{band,split,found:!beat.panel || twofold(r.kind),deal:null,page:null})
    if (split && now.limit > 0) now.limit += MORE
  }
  if (now.riddle.split) both.forEach((r,k) => share(r,k,both,now.places[beat.panel],squad))
}
// Who has which piece of the sheet of `r`, the k-th of `both`.
function share(r, k, both, panel, squad) {
  if (r.done || r.wait) return
  const up = squad.filter(p => !p.down), at = [...both.filter(o => !o.done).map(o => o.hand),r.mate].filter(id => id != null)
  const free = up.filter(p => !at.includes(p.id)), old = free.filter(p => r.band.includes(p.id)), left = both.filter(o => !o.done)
  if (!r.found && !(r.found = old.some(p => off(p,panel) < PANEL))) return
  let ids = (old.length ? old : free).map(p => p.id)
  if (left.length > 1) ids = ids.filter((_,n) => n%2 === k)
  // He who is at one of two has its sheet in the lid before him; and at a safe
  // each reads for the other lock, when there is but one more to read.
  const here = [r.hand,r.mate].filter(id => up.some(p => p.id === id))
  if (both.length > 1 || twofold(r.kind) && ids.length < 2) ids = both.length > 1 ? [...here,...ids] : [...ids,...here]
  if (!ids.length) { if (r.deal) r.deal = null; return }
  const one = page(r.kind,r.state), sign = [one,r.hand,r.mate,...ids].join(), was = last.get(r) ?? {}
  if (r.deal && was.sign === sign) return
  const made = was.made ?? RIDDLES[r.kind].make(r.seed,r.level), list = pieces(r.kind,made,r.state)
  last.set(r,{sign,made})
  const own = deal(list,ids,r.page === one ? r.deal : null,(id,p) => p.lock !== undefined && id === (p.lock ? r.mate : r.hand))
  r.page = one
  if (own.join() !== r.deal?.join()) r.deal = own
}
function hands({now, beat}, squad) {
  if (now.twin) { lay(now.riddle,now.places[beat.place],beat,squad); return lay(now.twin,now.places[beat.twin.place],beat,squad) }
  const r = now.riddle
  if (!r) return
  lay(r,now.places[beat.place],beat,squad)
  if (twofold(r.kind)) lay(r,now.places[beat.panel],beat,squad,'mate',r.hand)
}
// `not`: one who is at the other place already.
function lay(r, at, beat, squad, as = 'hand', not = undefined) {
  const held = r[as], near = squad.filter(p => !p.down && p.id !== not && off(p,at) < reach(beat)+(p.id === held ? .5 : 0))
  r[as] = near.some(p => p.id === held) ? held : near.sort((a,b) => off(a,at)-off(b,at))[0]?.id ?? null
}
// What the player `id` has of it: `hand`, `sheet`, `alone`, and `seek`, where
// he has to go to see the sheet, with how far that is; `side`: which of two
// places is his, null for both. Of two at once also `at`, which of them he is
// concerned with, 0 or 1, and `toward`, its place.
// Of a sheet that is cut also `mine`, his pieces by their number, and `others`,
// the ids of who has the rest; `idle`: he has none.
export function part(story, squad, id) {
  const {now} = story, is = whole(story,squad,id), r = now.riddle
  if (!r?.split || is.alone) return is
  const both = [r,now.twin].filter(Boolean), holds = o => !!o && !o.done && !!o.deal?.includes(id)
  // Whichever he has his hands on; else the one he reads for.
  const at = is.hand || !now.twin ? is.at ?? 0 : Math.max(0,both.findIndex(holds)), o = both[at], mine = holds(o) ? o.deal.flatMap((who,k) => who === id ? [k] : []) : []
  const me = squad.find(p => p.id === id), up = !!me && !me.down, places = [story.beat.place,story.beat.twin?.place]
  // Sent to a device no one is at he goes there, whatever he holds meanwhile.
  return {...is,...now.twin && !is.hand && mine.length && {at,...is.sheet && {toward:now.places[places[at]],away:off(me,now.places[places[at]])}},sheet:mine.length > 0,mine,others:[...new Set(o?.deal ?? [])].filter(who => who !== id && who !== null),
    idle:up && !is.hand && !!o?.deal && !mine.length,...o?.found && !is.hand && !twofold(o.kind) && {seek:null}}
}
function whole({now, beat}, squad, id) {
  if (now.twin) return half({now,beat},squad,id)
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

function half({now, beat}, squad, id) {
  const both = [[now.riddle,now.places[beat.place]],[now.twin,now.places[beat.twin.place]]], me = squad.find(p => p.id === id)
  const left = [0,1].filter(k => !both[k][0].done)
  if (!me || me.down || !left.length) return {hand:false,sheet:false,alone:false,seek:null,away:0,side:null,at:left[0] ?? 1,toward:null}
  const alone = squad.every(p => p.down || p.id === id), mine = left.find(k => both[k][0].hand === id)
  const is = (at, hand, sheet) => ({hand,alone,sheet:sheet || alone,seek:null,side:null,away:off(me,both[at][1]),at,toward:both[at][1]})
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
  for (const [key,most,top] of [['set',4,9],['code',3,9],['levers',9,1],['dial',3,9],['turns',15,3]]) if (small(m[key],most,top)) return {[key]:[...m[key]]}
  return null
}
// Whether one who stands at `p` may do that: anyone may say something, only
// one at the device lay hands on it. What another machine says of where he
// is lags a little.
export const may = ({now, beat}, move, p) => !!move && !!now.riddle && (move.say !== undefined || [beat?.place,beat?.twin?.place,twofold(now.riddle.kind) ? beat?.panel : null].some(name => name && off(p,now.places[name]) < reach(beat)+2))
