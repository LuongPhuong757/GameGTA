// What the soldier carries besides his guns, and where more comes from.
// Plain data and sums: the same on every machine of a squad.
import {trial} from '../soldier/trial.js'
import {RARE,common} from './guns.js'
import {WORN} from './armour.js'

export const MOST = {grenade:5,fire:3,smoke:3,flash:3,rocket:4,tnt:3,cover:2,bandage:8,medkit:3}
export const BLASTS = ['grenade','fire','smoke','flash','rocket','tnt'], NADES = ['grenade','fire','smoke','flash']
export const NAMES = {grenade:'lựu đạn nổ',fire:'lựu đạn lửa',smoke:'lựu đạn khói',flash:'lựu đạn choáng',rocket:'tên lửa',tnt:'khối TNT',cover:'khiên dựng',bandage:'băng gạc',medkit:'túi cứu thương',ammo:'hộp đạn'}
// What the story puts in a box of its own.
export const BOX = {grenade:{grenade:2,smoke:1,flash:1,ammo:1},rocket:{rocket:1,grenade:1,ammo:1},tnt:{tnt:2,ammo:1},cover:{cover:2,ammo:1},flash:{flash:3,grenade:1,ammo:1}}
// What heals that everyone sets out with, and has again after a fall:
// nothing else gives him his health back.
export const AID = {bandage:3,medkit:1,cover:2}

// What heals: seconds it takes, how much of a hundred, and whether he must
// stand still for it and leave off when hit.
export const AIDS = {bandage:{time:1.6,mend:25,still:false},medkit:{time:4.5,mend:75,still:true}}

// The explosives that come with those the story has come to: with the first
// grenades the other three kinds.
export const knownOf = allowed => allowed.includes('grenade') ? [...new Set([...allowed,'fire','smoke','flash'])] : allowed

// A share of luck for each kind; what is left over is nothing at all.
const SPOILS = [['rocket',.02],['gun',.05],['armour',.06],['fire',.025],['smoke',.025],['flash',.03],['grenade',.06],['cover',.02]]
// What a man shot down leaves for `luck`, 0 to 1: a kind, or null. `allowed`:
// the explosives the story has come to.
export function leaves(luck, allowed = BLASTS) {
  for (const [kind,share] of SPOILS) if ((luck -= share) < 0) return BLASTS.includes(kind) && !allowed.includes(kind) ? null : kind
  return null
}
// How often he leaves rounds besides: seldom to one who has plenty, always to
// one who could hardly bring down five more. `men`: how many his rounds are
// good for (guns.js), so that there are always enough to go on with.
export const roundsOf = men => Math.max(.12,Math.min(1,1.5-men*.085))
// Which gun he leaves, if that is what it is: a marksman his own.
export const gunOf = (luck, high = false) => high ? 'kar' : common(luck)
// Which piece of armour he leaves, and of which level.
export const armourOf = (luck, level = Math.random()) => [WORN[luck < .55 ? 0 : 1],level < .72 ? 1 : 2]
export const MARKSMAN = .25

// What lies in a box found in the `street`, in a `house` or at a `post`:
// {holds, gun, armour: [kind, level] or null}. The rare guns, and the best
// armour, are only ever in those of a post.
export function parcel(place, allowed = BLASTS, chance = Math.random) {
  const holds = {ammo:place === 'post' ? 2 : 1}, more = place === 'post' ? 2 : 1, add = (kind,n = 1) => { holds[kind] = (holds[kind] ?? 0)+n }
  for (let k = 0; k < more; k++) {
    const kinds = allowed.filter(k => k !== 'rocket' && k !== 'tnt')
    if (kinds.length && chance() < .6) add(kinds[Math.floor(chance()*kinds.length)])
    if (chance() < .5) add('bandage')
    if (chance() < .12) add('medkit')
    if (chance() < .25) add('cover')
    if (allowed.includes('tnt') && place === 'post' && chance() < .5) add('tnt')
    if (allowed.includes('rocket') && chance() < .12) add('rocket')
  }
  const luck = chance(), pick = list => list[Math.floor(chance()*list.length)]
  const gun = place === 'post' ? luck < .35 ? pick(RARE) : luck < .65 ? common(chance()) : null : luck < (place === 'house' ? .25 : .14) ? common(chance()) : null
  const armour = place === 'post' ? [pick(WORN),chance() < .35 ? 3 : 2] : chance() < (place === 'house' ? 1 : .22) ? armourOf(chance(),chance()) : null
  return {holds,gun,armour}
}

// `most`: how many of each he can carry (soldier/growth.js) may change.
// `start`: what is in it from the start and again after a fall, none but on trial.
export function createPouch(start = trial.stock) {
  const now = {}, most = {...MOST}
  for (const kind of Object.keys(MOST)) now[kind] = start
  for (const kind of Object.keys(AID)) now[kind] = Math.max(start,AID[kind])
  return {now,most,
    room:kind => Math.max(0,(most[kind] ?? 0)-(now[kind] ?? 0)),
    // How many of them were taken; the rest stays where it lies.
    take(kind, n = 1) { const got = Math.max(0,Math.min(n,most[kind]-now[kind])); now[kind] += got; return got },
    spend(kind) { if (now[kind] < 1) return false; now[kind]--; return true },
    // As he had it at the start of his task; what heals he never has less of
    // than now.
    back(had) { for (const kind of Object.keys(now)) now[kind] = Object.hasOwn(AID,kind) ? Math.max(now[kind],had[kind] ?? 0) : had[kind] ?? 0 },
    // He who falls loses the explosives; what heals he keeps.
    empty() { for (const kind of BLASTS) now[kind] = start; for (const kind of Object.keys(AID)) now[kind] = Math.max(now[kind],start,AID[kind]) }}
}
