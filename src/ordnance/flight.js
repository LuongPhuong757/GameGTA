// How a grenade and a rocket fly. Steps of a fixed length, so the arc shown
// before a throw is the way it then goes, on every machine alike.
//
// `meet(o, d, most)`: what a line from `o` along `d` first strikes within
// `most` metres, {d, n: the surface's normal}, or null.
import {Vector3} from 'three'

export const STEP = 1/60, FUSE = 3.5, SIZE = {grenade:.75,rocket:1}
const G = 12.5, SPEED = 58, SINK = 1.6, LIFE = 5
// A 'quick' one (the colonel's, story/boss.js) does not lie about.
export const DOWN = .9
// The stunning one's fuse is short, but it always comes down first.
export const SNAP = 1.9, LANDS = .2
// How much of its speed is left off a surface: into it, and along it.
const BOUNCE = .30, SLIDE = .42, SKIN = .06, STILL = .3, ROLLS = 5

const d = new Vector3()

// How far one can be thrown standing, and how much farther at a run: so many
// metres for each metre a second the way it goes.
export const FAR = 55, RUNUP = 1.3
// How to throw from `at` for it to go off at `to`: higher the farther, so
// that it clears a car in between. It comes down short and rolls the rest,
// by as much as it would on level ground.
const UP = new Vector3(0,1,0)
export function lob(at, to, kind = 'grenade') {
  const x = to.x-at.x, z = to.z-at.z, far = Math.hypot(x,z), level = to.y
  const floor = (o, d, most) => { const t = (level-o.y)/d.y; return d.y < 0 && t >= -1e-6 && t <= most ? {d:Math.max(0,t),n:UP} : null }
  let share = kind === 'fire' ? 1 : .86, v
  for (let n = 0; ; n++) {
    const t = .72+.027*far*share, k = share/t
    v = new Vector3(x*k,(to.y+SKIN-at.y)/t+G*t/2,z*k)
    if (n === 2 || kind === 'fire' || far < .5) return v
    const o = toss(at,v,kind)
    while (!o.over && !o.rest) fly(o,floor)
    share = Math.max(.5,Math.min(1,share*far/Math.max(.5,Math.hypot(o.p.x-at.x,o.p.z-at.z))))
  }
}
// A throw from `at` with the velocity `v`.
// `kind`: 'grenade', or 'fire', which breaks where it first comes down, or
// 'smoke', which starts to pour soon after, or 'flash', which stuns.
export const POURS = .45
export function toss(at, v, kind = 'grenade') {
  return {kind,p:at.clone(),v:v.clone(),t:0,rest:false,over:false,bounced:0}
}
export const launch = (at, way) => ({kind:'rocket',p:at.clone(),v:way.clone().multiplyScalar(SPEED),t:0,rest:false,over:false,bounced:0})

// When it goes off, if nothing sets it off before.
const down = (o, more) => Math.min(FUSE,(o.down ?? FUSE)+more)
const ends = o => o.kind === 'rocket' ? LIFE : o.kind === 'smoke' ? down(o,POURS) : o.kind === 'quick' ? down(o,DOWN) : o.kind === 'flash' ? Math.max(Math.min(SNAP,FUSE),down(o,LANDS)) : FUSE
// One tick. `over` is set where it goes off.
export function fly(o, meet) {
  if (o.over) return o
  o.t += STEP
  const rocket = o.kind === 'rocket'
  if (!o.rest) {
    o.v.y -= (rocket ? SINK : G)*STEP
    let left = STEP
    // A corner may turn it twice in a tick.
    for (let k = 0; k < 3 && left > 1e-6; k++) {
      const speed = o.v.length(), most = speed*left
      if (most < 1e-6) break
      d.copy(o.v).multiplyScalar(1/speed)
      const hit = meet(o.p,d,most+SKIN)
      if (!hit) { o.p.addScaledVector(d,most); break }
      const go = Math.max(0,hit.d-SKIN)
      o.p.addScaledVector(d,go)
      if (rocket) { o.over = true; o.n = hit.n.clone(); return o }
      left -= go/speed
      const into = o.v.dot(hit.n)
      if (into >= 0) break
      // Hopping no more, it rolls on, slower and slower.
      const rolls = hit.n.y > .7 && -into < .9
      o.v.addScaledVector(hit.n,-into)
      if (rolls) o.v.multiplyScalar(Math.max(0,1-ROLLS*STEP/Math.max(.05,o.v.length())))
      else o.v.multiplyScalar(SLIDE).addScaledVector(hit.n,-into*BOUNCE)
      if (!rolls || !o.bounced) o.bounced++
      if (hit.n.y > .7) o.down ??= o.t
      if (o.kind === 'fire' && o.down !== undefined) { o.over = true; return o }
      if (hit.n.y > .7 && o.v.length() < STILL) { o.v.set(0,0,0); o.rest = true; break }
    }
  }
  if (o.t >= ends(o)-1e-9) o.over = true
  return o
}

// The arc of a throw, every `every` ticks, to where it goes off.
export function arc(at, v, meet, every = 3, kind = 'grenade') {
  const o = toss(at,v,kind), points = [o.p.clone()]
  for (let n = 1; !o.over; n++) {
    fly(o,meet)
    if (n%every === 0 || o.over) points.push(o.p.clone())
  }
  return points
}
