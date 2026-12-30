// How long what one end of a line has sent has been on its way. A home's line
// carries now fifty words a second and now, while files go down it, not two:
// so it is not counted in bytes what waits on it, but in time. The other end
// says now and then how many bytes have come (room.js, `got` and `took`); the
// oldest of those that have not is so old, against how long the way there and
// back takes at its best.
//
// In milliseconds: by so much more than at its best a word of the moment is
// left out rather than sent after, and a voice, which nobody wants late, sooner.
export const LATE = 500, LATE_VOICE = 350
// So often it is said what has come, or after so many bytes; and always a
// little after the last of them (createTeller), or he who sent it would think
// it on its way for ever and hold his tongue.
export const TOLD = 100, SAYS = 4096
// The best is forgotten this slowly, for a line may be another one an hour on;
// a crowded line does not become the usual one meanwhile.
const FORGET = 1.002, WORST = 1500

export function createWay() {
  let sent = 0, best = null
  const under = []
  const way = {put,told,late,get sent() { return sent },get best() { return best },
    age:now => under.length ? now-under[0].at : 0}
  // `own`: what is only said of the other's bytes. No answer to it is awaited,
  // or the two would answer each other without end.
  function put(bytes, now, own = false) {
    sent += bytes
    if (own) return
    const last = under.at(-1)
    // Those sent together are one: a page speaks a few dozen times a second.
    if (last && now-last.at < 20 && under.length > 1) last.to = sent
    else under.push({to:sent,at:now})
    // The other end never says anything of it: an older one.
    if (best === null && under.length > 400) under.shift()
  }
  // `n`: so many have come by now.
  function told(n, now) {
    if (n > sent) return
    let at = null
    while (under.length && under[0].to <= n) at = under.shift().at
    if (at !== null) best = Math.min(WORST,(best ?? Infinity)*FORGET,now-at)
    else best ??= WORST
  }
  // Whether it takes longer by more than `spare`.
  function late(now, spare = LATE) { return best !== null && way.age(now) > best+spare }
  return way
}

// The one who hears: `say(n)`, how many bytes have come till now.
export function createTeller(say, {now = () => performance.now(), later = (fn, ms) => { const t = setTimeout(fn,ms); t.unref?.(); return t }} = {}) {
  let got = 0, told = 0, at = now(), due = false, over = false
  function tell() { due = false; if (over || got === told) return; told = got; at = now(); say(got) }
  return {
    hear(bytes, own = false) {
      got += bytes
      if (own) return
      if (got-told >= SAYS || now()-at >= TOLD) tell()
      else if (!due) { due = true; later(tell,TOLD) }
    },
    stop() { over = true }}
}
