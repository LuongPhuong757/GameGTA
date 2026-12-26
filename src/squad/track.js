// What another machine says of something that moves, a dozen times a second,
// made smooth: it is shown a little late, between the last two reports.
export const LATE = .11
const AHEAD = .12

// The other's clock on this one's: `hear(sent, now)` for each report, then
// `at(now)` is the moment of theirs to show. Where reports come unevenly (a
// busy wifi, a machine short of breath) it is shown later, up to LATEST, so
// that there are two to move between; and sooner again once they come evenly.
// The change is slow enough to pass for a pace a little faster or slower.
export const LATEST = .4
const SPARE = .02, LATER = .3, SOONER = .04
export function createClock() {
  let gap = null, late = LATE, need = 0, last = null, shown = null
  return {
    hear(sent, now) {
      const g = now-sent, fresh = gap === null || g > gap+2
      const was = gap
      gap = fresh || g < gap ? g : gap+(g-gap)*.01
      // A quicker report corrects the clock; what is shown does not leap for it.
      if (fresh) late = LATE
      else late += was-gap
      const span = last === null || fresh ? 0 : sent-last
      last = sent
      // A pause in the game is no measure of the line.
      if (span >= 0 && span < .6) need = Math.max(span+g-gap+SPARE,need*.997)
    },
    at(now) {
      if (gap === null) return null
      const dt = shown === null ? 0 : Math.max(0,Math.min(.1,now-shown)), want = Math.max(LATE,Math.min(LATEST,need))
      shown = now
      late = want > late ? Math.min(want,late+LATER*dt) : Math.max(want,late-SOONER*dt)
      return now-gap-late
    },
    get late() { return late }}
}

// `turns`: which of the numbers are angles.
export function createTrack(turns = []) {
  const list = [], out = []
  return {
    push(t, values) {
      const last = list.at(-1)
      if (last && t <= last.t) return
      // After a gap, or a leap, it starts afresh.
      if (last && (t-last.t > 1.5 || Math.hypot(values[0]-last.v[0],values[2]-last.v[2]) > 14)) list.length = 0
      list.push({t,v:values})
      if (list.length > 12) list.shift()
    },
    at(t) {
      if (!list.length) return null
      while (list.length > 2 && list[1].t <= t) list.shift()
      const [a,b = a] = list, k = b === a ? 0 : Math.max(0,Math.min(1+AHEAD/(b.t-a.t),(t-a.t)/(b.t-a.t)))
      for (let i = 0; i < a.v.length; i++) {
        const d = b.v[i]-a.v[i]
        out[i] = a.v[i]+(turns.includes(i) ? Math.atan2(Math.sin(d),Math.cos(d)) : d)*k
      }
      return out
    },
    clear() { list.length = 0 }}
}
