// The radio where the game has music of its own (soldier/score.js): it is off
// until someone turns it on, and has a switch of its own, kept from visit to
// visit. Whoever had chosen a station by hand before has it still.
const POWER = 'swing-radio-on', STATION = 'swing-radio', TUNE = 'swing-tune'
const safe = act => { try { return act() } catch { return null } }

/* Before the sound is made. Music and radio had one switch: whoever turned it
   off did not mean the music there is now. Once only. */
export function settle(kept = safe(() => localStorage)) {
  safe(() => {
    if (kept.getItem(POWER) !== null) return
    const quiet = kept.getItem(TUNE) === 'off'
    kept.setItem(POWER,kept.getItem(STATION) !== null && !quiet ? 'on' : 'off')
    if (quiet) kept.removeItem(TUNE)
  })
}
export function power(kept = safe(() => localStorage)) {
  let on = safe(() => kept.getItem(POWER)) === 'on'
  return {get on() { return on },set on(value) { on = !!value; safe(() => kept.setItem(POWER,on ? 'on' : 'off')) }}
}
