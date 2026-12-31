// How the enemy works together against a squad: one or two keep it down with
// their fire while another goes round to a side, no two by the same way. Not
// against one who is alone. Who does what is settled here, twice a second;
// where each stands and by which way he gets there is foes.js's, who looks for
// no more ways than he ever did, one man at a time.
import {forSquad} from './growth.js'

// Players this near one another are one lot. How far round he goes, in radians
// from the way the rest came by, and how much of that before he turns in; how
// long he has for it; how long till the next, and till one who found no way
// tries again.
export const LOT = 14, ROUND = [1.45,2.05], HALF = .55, LASTS = [15,19], NEXT = [4,8], BALKED = 14
// Of one who keeps up the fire: so many rounds more in a burst; and for how
// long he still fires at where he saw one last, while another is on his way.
export const PIN = {rounds:2,blind:3}
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
// Whether he is still on his way round, and does nothing else.
export const rounding = m => !!m.flank && m.flank.leg < 3

// The squad in lots, each a list of those who are near one of the others in it.
export function lots(squad) {
  const left = [...squad], all = []
  while (left.length) {
    const lot = [left.shift()]
    for (const a of lot) for (let k = left.length-1; k >= 0; k--) if (Math.hypot(left[k].position.x-a.position.x,left[k].position.z-a.position.z) < LOT) lot.push(...left.splice(k,1))
    all.push(lot)
  }
  return all
}

export function createTogether(random = Math.random) {
  const any = (a,b) => a+(b-a)*random()
  // By the first of a lot: seconds till the next sets out, and the side the last went by.
  const known = new Map()
  let clock = 0
  const fit = m => m.on && !m.dead && !m.calm && !m.halt && !m.trail && !m.spare && !m.high && !m.lord && !m.led && !m.aboard && !(m.shaken > 0) && !(m.daze > 0) && m.away < 60
  // A plain rifleman who is free to leave his place.
  const free = m => !m.role && !(m.plate > 0) && !m.chief && !m.pinned && !m.bound && (!m.home || m.home.chase || m.out) && !(m.sally > 0) && !(m.balked > clock)
  const drop = m => { m.flank = null; m.side = null }
  function step(dt, men, squad, players) {
    clock += dt
    const pins = forSquad('pins',players), flanks = forSquad('flanks',players)
    for (const m of men) { m.pins = m.covers = false; if (m.flank && (!flanks || !fit(m) || (m.flank.t -= dt) <= 0)) drop(m) }
    if (!pins) return
    const all = lots(squad)
    for (const c of known.keys()) if (!all.some(l => l[0] === c)) known.delete(c)
    for (const lot of all) {
      const near = men.filter(m => fit(m) && lot.includes(m.prey))
      if (near.length < 2) continue
      if (!known.has(lot[0])) known.set(lot[0],{rest:any(1,3),hand:0})
      const s = known.get(lot[0]), out = near.filter(m => m.flank)
      s.rest -= dt
      // Who fires: those who stand most, then those who have him before them;
      // and always fewer than all, or none would go.
      const holds = near.filter(m => !m.flank && m.role !== 'rush' && !(m.sally > 0)).sort((a,b) => worth(b)-worth(a)).slice(0,Math.min(pins,near.length-1))
      for (const m of holds) { m.pins = true; m.covers = out.some(rounding) }
      if (out.length >= flanks || s.rest > 0 || !holds.some(m => m.seen)) continue
      const x = lot.reduce((n,c) => n+c.position.x,0)/lot.length, z = lot.reduce((n,c) => n+c.position.z,0)/lot.length
      const angle = m => Math.atan2(m.march.position.z-z,m.march.position.x-x), rest = near.filter(m => !m.flank)
      const mid = Math.atan2(rest.reduce((n,m) => n+Math.sin(angle(m)),0),rest.reduce((n,m) => n+Math.cos(angle(m)),0))
      const off = m => wrap(angle(m)-mid), who = rest.filter(m => !m.pins && free(m))
      if (!who.length) continue
      // Not by the way the last took, nor the one another is on.
      const hand = out[0] ? -out[0].flank.hand : s.hand ? -s.hand : Math.sign(off(who.reduce((a,b) => Math.abs(off(a)) >= Math.abs(off(b)) ? a : b))) || 1
      const m = who.reduce((a,b) => off(a)*hand >= off(b)*hand ? a : b)
      m.flank = {hand,mid,by:any(...ROUND),leg:0,t:any(...LASTS)}
      Object.assign(m,{way:null,spot:null,wait:0,duck:0,stay:0,strafe:0,range:any(10,17)})
      Object.assign(s,{hand,rest:any(...NEXT)})
    }
    for (const m of men) if (m.flank) m.side = m.flank.mid+m.flank.hand*m.flank.by
  }
  const worth = m => (m.role === 'heavy' || m.plate > 0 ? 4 : 0)+(m.seen ? 2 : 0)+(m.spot?.behind ? 1 : 0)-m.away/100
  return {step,
    // There is no way round for him: another tries, later, by the other side.
    balk(m) { m.balked = clock+BALKED; drop(m) },
    clear() { known.clear() }}
}
