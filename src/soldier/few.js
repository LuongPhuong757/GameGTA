// Few at a time. Of all who are out for the squad only so many have it at once
// (growth.js, aboutOf); the others come one by one as those fall. Whoever puts
// men into the field asks here first whether there is room: the teams of a
// fight (battle.js), those sent from a post (camps.js), marksmen on their
// perches (story/snipers.js), a team on a hill (story/summit.js). Guards are
// there already; of those who know of the squad the ones too many are `spare`:
// they hold a corner with their rifles up, and take the place of who falls.
import {aboutOf,forSquad} from './growth.js'

// After so long out of touch a guard is no more in the fight; and who holds a
// place in it keeps it so long without having the squad in sight; one who is
// `out` looking for them (hunt.js) has his all the while.
const GONE = 8, KEEPS = 4
// Who has him so near is no onlooker: he takes the place of one farther off.
export const FACING = 16
const up = m => m.on !== false && !m.dead && !m.calm && !m.safe && !m.spare
const about = m => up(m) && (!m.home || !!m.high || !!m.seen || !!m.out || (m.lost ?? 0) < GONE)
// One of the story's own may count for more than one (`worth`, story/rival.js).
const worth = list => list.reduce((n,m) => n+(m.worth ?? 1),0)
export const engaged = foes => worth((foes.men ?? []).filter(about))
// How many are to be there at a time as things stand.
export const most = (foes, players) => aboutOf(players,foes.fewer ?? 0)
// How many stand anywhere, whether they know of the squad or not; and how many
// more of those who do not may (growth.js, `stands`, `house`).
export const standing = foes => foes.men.reduce((n,m) => n+(m.on && !m.dead),0)
export const berths = (foes, players, what = 'stands') => forSquad(what,players)-standing(foes)
// How many more may come now. While a marksman waits for his turn near by
// (`foes.perched`) one place is his.
export function room(foes, players) {
  const all = (foes.men ?? []).filter(about), high = worth(all.filter(m => m.high))
  return most(foes,players)-(worth(all)-high)-Math.max(high,foes.perched?.() ? 1 : 0)
}
// How many marksmen may be up: never none, or the last of them would be waited
// for; and only half of the places while others are out for the squad too.
export function perches(foes, players) {
  const others = (foes.men ?? []).filter(m => about(m) && !m.high).length, all = most(foes,players)
  return Math.max(1,Math.min(others ? all >> 1 : all,all-others))
}
/* Who of those who know of the squad is `spare`, `alive` being all of the
   enemy: never one sent after it, or one with a part of his own. Whoever has a
   place keeps it while he is in touch; but who is hit answers. */
export function reserve(alive, places) {
  const fixed = m => !m.home || !!m.high || !!m.lord || !!m.chief || !!m.aboard
  let left = places
  const rest = []
  for (const m of alive) {
    if (m.calm || m.safe || fixed(m)) { m.spare = false; if (!m.calm && !m.safe) left -= m.worth ?? 1 } else rest.push(m)
  }
  if (!rest.length) return
  left = Math.max(1,left)
  if (rest.length <= left) { for (const m of rest) m.spare = false; return }
  for (const m of rest) m.claim = (m.flinch > 0 ? -3000 : 0)+(!m.spare && (m.seen || m.out || m.lost < KEEPS) ? -1000 : 0)+(m.seen ? -100 : 0)+(m.seen && m.away < FACING ? -1500 : 0)+m.away
  rest.sort((a,b) => a.claim-b.claim)
  for (const [k,m] of rest.entries()) {
    if ((m.spare = k >= left) && m.sally > 0) Object.assign(m,{sally:0,side:null,way:null,spot:null,wait:0})
  }
}
