// What those sent after the player know of him: not where he is, but where
// one of them last saw or heard him. They go there and search about; how a
// team is told of before it is there (battle.js) is here too. Plain sums.
import {heard,veiled} from './story/stealth.js'

// Seconds from the word that a team comes to the team itself; how far off it
// starts; how near the word's place has to be to hold good.
export const WARN = 8, FROM = [55,76], CLOSE = 34, LEAST = 38, MOST = 92
// How far a man looks, by how the other stands, and the part of it at which
// he makes out one who does not run; to each side of where he faces; and how
// near he feels someone behind him. `KEPT`: how far off he still follows one
// he has, in the light.
const SIGHT = [75,58,34], KEPT = 140, SLOW = .65, CONE = 1.2, TOUCH = 5
// A shot is heard so far off. After so long without a trace they are told
// about where he is, so that no fight goes on for ever.
const SHOT = 90, WORD = 26, ROUGH = 12
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))

// Whether one at `man` {x, z, yaw}, looking along (-sin yaw, -cos yaw), would
// make out `him` {x, z, stance, speed} if nothing stood between. `had`: he
// has him in sight already.
export function spies(man, him, had = false) {
  const dx = him.x-man.x, dz = him.z-man.z, near = Math.hypot(dx,dz), d = near*veiled(man,him)
  if (d >= (had && !him.dark ? KEPT : SIGHT[0])) return false
  if (had || near < TOUCH) return true
  return d < SIGHT[him.stance ?? 0]*(him.speed > 2.6 ? 1 : SLOW) && Math.abs(wrap(Math.atan2(-dx,-dz)-man.yaw)) < CONE
}

/* Of the guards of a place who have been roused, those who go out after him,
   `out`: half of them, those nearest to where he was seen last, `at`; the rest
   hold it. Once no more than two are left these go as well, but never one who
   is `bound` to whom they hold, or who does not know that floor (`pinned`),
   or whose post is `within` a house: he waits there for who comes in.
   Whoever is out stays so. Before they are roused nobody goes (patrol.js). */
export const LAST = 2
export function seekers(men, at, more = 0) {
  const all = men.length+more, may = men.filter(m => !m.bound && !m.within && !m.pinned && !m.high)
  const n = Math.min(may.length,all <= LAST ? all : Math.floor(all/2))
  const cost = m => (m.out ? -1000 : 0)+(m.plate > 0 || m.role === 'captain' ? 200 : 0)+Math.hypot(m.march.position.x-at.x,m.march.position.z-at.z)
  const out = new Set([...may].sort((a,b) => cost(a)-cost(b)).slice(0,n))
  for (const m of men) if (!!m.out !== out.has(m)) Object.assign(m,{out:out.has(m),way:null,spot:null,wait:0,sally:0,side:null})
  return out
}

// Which way something at `at` lies from `p`, for one who looks along `yaw`.
export function side(p, at, yaw) {
  const a = wrap(Math.atan2(-(at.x-p.x),-(at.z-p.z))-yaw)
  return Math.abs(a) < Math.PI/4 ? 'phía trước' : Math.abs(a) > Math.PI*3/4 ? 'sau lưng' : a > 0 ? 'bên trái' : 'bên phải'
}

/* The trace of each of the squad: {x, z, t, n}, `t` seconds old, `n` which
   one it is. */
export function createTraces(random = Math.random) {
  const all = new Map()
  const near = r => { const a = random()*6.2832, d = r*Math.sqrt(random()); return [Math.cos(a)*d,Math.sin(a)*d] }
  function mark(c, off = 0) {
    const [x,z] = off ? near(off) : [0,0], was = all.get(c)
    // One in sight is the same trace, moved.
    all.set(c,{x:c.position.x+x,z:c.position.z+z,t:0,n:(was?.n ?? 0)+(was && was.t < 1.5 && !off ? 0 : 1),shots:c.shots ?? 0})
  }
  return {mark,
    of(c) { if (!all.has(c)) mark(c,ROUGH); return all.get(c) },
    // `men`: where those are who are after someone, {x, z}; `told`: whether
    // there are any among them who get word of him by radio.
    step(dt, squad, men, told = true) {
      for (const c of squad) {
        const trace = all.get(c)
        if (!trace) continue
        trace.t += dt
        const shots = c.shots ?? 0, fired = shots !== trace.shots
        trace.shots = shots
        if (!men.length || c.down || c.away && !c.car) continue
        const d = men.reduce((n,m) => Math.min(n,Math.hypot(m.x-c.position.x,m.z-c.position.z)),Infinity)
        // What is heard far off is placed less well.
        if (fired && d < SHOT) { if (trace.t > .6) mark(c,1+d*.09) }
        else if (trace.t > 1.2 && d < heard(c.velocity?.length() ?? 0,!!c.car)) mark(c,2)
        else if (told && trace.t > WORD) mark(c,ROUGH)
      }
    },
    clear() { all.clear() }}
}
