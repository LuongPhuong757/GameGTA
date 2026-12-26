// A key that does one thing held and another tapped: the soldier's left Shift
// runs, or holds his breath, while it is down, and let go again at once it is
// the crouch key. Times are in milliseconds.
export const TAP = 220

export function tapKey(limit = TAP) {
  let since = null
  return {
    down(at) { since = at },
    // Whether letting go now was a tap.
    up(at) {
      const tap = since !== null && at-since <= limit
      since = null
      return tap
    },
    reset() { since = null }
  }
}
