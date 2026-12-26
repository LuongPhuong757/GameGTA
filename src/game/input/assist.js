// The camera assist is one switch, the same for touch, keyboard and gamepad,
// off until turned on in this browser, or on from the start where a free
// mouse cursor leaves no hand on the view (`start`). With it the view comes round by
// itself behind the way the player moves (follow.js), and a hand on the view
// still has it at once.
const key = 'swing-assist'

export function cameraAssist(storage=()=>localStorage, start=false) {
  let on = start
  try { on = (storage().getItem(key) ?? (start ? 'on' : 'off')) === 'on' } catch { /* Storage unavailable. This page only. */ }
  return {
    get on() { return on },
    set(value) {
      on = !!value
      try {
        storage().setItem(key,on ? 'on' : 'off')
      } catch { /* This page only. */ }
    }
  }
}
