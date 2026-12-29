// What of a story's state has changed since it was last told, by its first
// names: most of it stands still for minutes. All of it again now and then,
// and for a while after someone has come or all have started again, so that
// whoever missed a word has it soon.
export const WHOLE = 2, FRESH = 4
export function createDelta() {
  let was = {}, since = 0, fresh = 0
  return {
    // `dt`: seconds since the last word. The changed ones, or null if none.
    tell(state, dt) {
      const whole = (fresh -= dt) > 0 || (since += dt) >= WHOLE, out = {}
      if (whole) since = 0
      let any = false
      for (const key in state) {
        const text = JSON.stringify(state[key])
        if (text === undefined || !whole && was[key] === text) continue
        was[key] = text; out[key] = state[key]; any = true
      }
      return any ? out : null
    },
    renew() { was = {}; since = 0; fresh = FRESH }}
}
