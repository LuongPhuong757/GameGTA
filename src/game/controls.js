import { tapKey } from './input/tap.js'
import { overlay } from './input/overlay.js'
import { pointers } from './input/pointers.js'
import { gamepad } from './input/gamepad.js'
import { switches, arrows } from './dances.js'
import { MAP_KEY } from './routes/plot.js'

const shortcuts = {
  KeyP:'togglePause', Escape:'togglePause', Slash:'togglePause',
  KeyR:'reset', KeyV:'reset', KeyF:'pull', KeyT:'face', KeyH:'hide', KeyM:'toggleMusic', KeyU:'openRadio', KeyG:'dance', KeyL:'toggleNight',
  [MAP_KEY]:'map',
  // The action modes (src/action): start or leave one, and the two strikes.
  Digit1:'hunt', Digit2:'chase', Digit3:'dodge', KeyJ:'strike', KeyK:'yank'
}
// What the keys do for the soldier (src/soldier): R loads the rifle, and
// nothing swings, dances or races. M is the map, the radio is on U.
const soldiering = {...shortcuts, KeyR:'reload'}
for (const code of ['KeyF','KeyT','KeyG','KeyJ','KeyK','KeyV','Digit1','Digit2','Digit3']) delete soldiering[code]
// 1 to 3: his guns, 4 the launcher, 5 a bandage, 6 the first-aid kit,
// 7 TNT, 8 the shield he sets down; G, T,
// B and V take a kind of grenade in hand, X the dagger: the left button then
// aims while it is held, and throws (ordnance/).
Object.assign(soldiering,{Digit1:'gun1',Digit2:'gun2',Digit3:'gun3',Digit4:'launcher',Digit5:'bandage',Digit6:'medkit',Digit7:'tnt',Digit8:'trench',KeyM:'map',KeyC:'crouch',KeyZ:'prone'})
const NADES = ['KeyG','KeyT','KeyB','KeyV']
const actions = {
  KeyE:'grip', Space:'jump', KeyQ:'dive', ControlLeft:'dive', ControlRight:'dive'
}
// G, T, B and V are the soldier's grenades, X his dagger, F takes a car and E another seat in it,
// and on foot Q and E lean out to the sides;
// elsewhere G is the dance above, and F and E the lines.
const directions = new Set([
  'KeyW','KeyA','KeyS','KeyD','KeyC','ShiftLeft','ShiftRight',
  'ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyG','KeyT','KeyB','KeyV','KeyF','KeyE','KeyQ','KeyX'
])

// A quick tap between simulation steps must still get one full tick, even
// during frame drops. Overlapping hands/keys count as one continuous hold.
function button() {
  const sources = new Set()
  let value = false, edges = 0
  return {
    set(source, on) {
      const before = sources.size > 0
      if (on) sources.add(source)
      else sources.delete(source)
      if (before !== (sources.size > 0)) edges++
    },
    tick() {
      if (edges) {
        edges--
        value = !value
      }
      return value
    },
    get value() { return value },
    reset() { sources.clear(); value = false; edges = 0 }
  }
}

export function controls(canvas, config) {
  const {soldier} = config, commands = soldier ? soldiering : shortcuts
  const holds = soldier ? {Space:'jump'} : actions
  const abort = new AbortController()
  function on(target, type, fn, options) {
    target.addEventListener(type, fn, { signal:abort.signal, ...options })
  }
  // `assist` is the view that follows by itself, `haptics` the pulse
  // under a pressed button, and `multiplayer` others in the city.
  const state = { paused:false, sound:false, music:false, night:false, clear:false, hide:false, boundary:false, summit:false,
    board:false, quality:'auto', assist:false, haptics:false, multiplayer:false }
  // The saved settings, so the first frame does not announce them.
  state.sound = !!config.sound?.on
  state.music = !!config.sound?.music
  state.assist = !!config.assist?.on
  state.haptics = !!config.haptics?.on
  state.multiplayer = !!config.multiplayer?.on
  const keys = new Set()
  // Those that went down since the last tick.
  const taps = new Set()
  // Left Shift, tapped, is the soldier's crouch key too (input/tap.js).
  const shift = tapKey()
  const jump = button(), grip = button(), dive = button()
  let gripWins = false
  const held = {jump, grip, dive}
  const ui = overlay(on, state, invoke, !!config.haptics?.able, !!soldier)
  const pointer = pointers(on, canvas, state, held, ui, invoke, role=>config.haptics?.tap(role), !!soldier)
  const pad = gamepad(on, state, held, ui, invoke)
  // The pause menu offers Vibration to a gamepad that can rumble.
  ui.rumbles = pad.haptic

  function invoke(action, event) {
    if (action === 'hide') return sync({hide:!state.hide})
    if (action === 'fullscreen') return ui.fullscreen()
    // Escape, B or Resume from a panel the menu opened goes back to the menu.
    if (action === 'togglePause' && ui.back()) return
    if (event?.type === 'cancel' && pointer.justExited) return
    // A mouse click that resumes play at a new location also restores look.
    const capture = state.paused && pointer.restore && event?.pointerType === 'mouse'
    config[action === 'resume' ? 'togglePause' : action]?.()
    if (capture && !state.paused) pointer.lock(event)
  }

  function keyboard(e) {
    const {code} = e
    if (e.type === 'keyup') {
      keys.delete(code)
      held[holds[code]]?.set(code, false)
      if (soldier && code === 'ShiftLeft' && shift.up(e.timeStamp)) invoke('crouch')
      return
    }
    const typing = e.isComposing || e.target.isContentEditable || e.target.matches?.('textarea, input, select')
    // Tab opens and closes the leaderboard. Shift+Tab, and Tab in a text
    // field, still move focus.
    if (code === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !typing) {
      e.preventDefault()
      reset()
      if (!e.repeat) invoke('leaderboard')
      return
    }
    // OS shortcuts can swallow keyup, particularly on macOS.
    if (code === 'Tab' || e.metaKey || e.altKey) return reset()
    if (e.defaultPrevented || typing) return
    const command = commands[code]
    if (e.ctrlKey && !code.startsWith('Control') && command) return
    if (code === 'Space' && e.target.matches?.('button')) return
    if (!command && (state.paused || !holds[code] && !directions.has(code))) return
    e.preventDefault()
    if (e.repeat || code === 'Escape' && pointer.justExited) return
    if (command !== 'hide') ui.activity('keys')
    if (command) return invoke(command)
    // While a dance plays, Left and Right switch it and leave the view alone.
    if (config.dancing && switches[code]) return invoke(switches[code])
    if (holds[code]) held[holds[code]].set(code, true)
    else {
      keys.add(code)
      taps.add(code)
      if (code === 'ShiftLeft') shift.down(e.timeStamp)
    }
  }
  on(window,'keydown',keyboard)
  on(window,'keyup',keyboard,{capture:true})
  on(window,'blur',reset)
  on(window,'pagehide',reset)
  on(document,'visibilitychange',reset)
  on(document,'freeze',reset)

  function reset() {
    keys.clear()
    taps.clear()
    shift.reset()
    grip.reset()
    jump.reset()
    dive.reset()
    gripWins = false
    pointer.reset()
    pad.reset()
  }

  function sync(next) {
    let dirty = false
    for (const key in state) {
      if (next[key] === undefined) continue
      // Every option is a switch except the graphics mode, which has a name.
      const value = key === 'quality' ? next[key] : !!next[key]
      if (value === state[key]) continue
      state[key] = value
      dirty = true
      if (key === 'paused') {
        pointer.pauseChanged()
        reset()
      }
    }
    if (dirty) ui.update()
  }

  // A key let go before the next tick was still pressed.
  const tapped = code => taps.has(code)
  function read() {
    const asked = answer()
    taps.clear()
    return asked
  }
  function answer() {
    // A resting stick must not skew keyboard movement or cancel forward.
    const right = keys.has('KeyD'), left = keys.has('KeyA')
    const forward = keys.has('KeyW'), back = keys.has('KeyS')
    const steering = right || left || forward || back
    const x = steering ? right - left : pointer.x + pad.x
    const y = steering ? forward - back : pointer.y + pad.y
    const length = Math.max(1, Math.hypot(x,y))
    const jumped = jump.value, gripped = grip.value, diving = dive.value
    const swing = grip.tick(), plunge = dive.tick()
    // For the soldier the left button, or the button that swings, fires, and
    // the right one, or the button that dives, brings the sights up.
    if (soldier) return {
      x:x/length, y:y/length, walk:false, lean:(keys.has('KeyE') ? 1 : 0)-(keys.has('KeyQ') ? 1 : 0) || pad.lean,
      nade:NADES.findIndex(code => keys.has(code) || tapped(code))+1, knife:keys.has('KeyX') || tapped('KeyX') || pad.knife,
      run:keys.has('ShiftLeft') || keys.has('ShiftRight') || pointer.run || pad.run,
      jump:jump.tick(), jumpDown:jump.value && !jumped,
      trigger:pointer.trigger() || swing, sights:pointer.cursor.aim || plunge,
      use:keys.has('KeyF') || tapped('KeyF') || pad.use, seat:keys.has('KeyE') || tapped('KeyE') || pad.seat
    }
    // Overlap is normal when exchanging Q for E at the bottom of a
    // dive. Honour the new press before the previous finger lifts.
    if (swing && !gripped) gripWins = true
    else if (plunge && !diving) gripWins = false
    return {
      x:x/length, y:y/length,
      walk:keys.has('KeyC'),
      run:keys.has('ShiftLeft') || keys.has('ShiftRight') || pointer.run || pad.run,
      jump:jump.tick(), jumpDown:jump.value && !jumped,
      grip:swing, gripDown:swing && !gripped, gripUp:!swing && gripped,
      dive:plunge && !(swing && gripWins),
      // The swing button thrown sideways: -1 left, 1 right.
      whip:pointer.whip,
      // A thumb on the swing button aims the swing with the view, and so
      // does the swing key when a mouse turns it.
      aim:pointer.aiming || swing && pointer.cursor.on
    }
  }

  // Per-tick rates for sticks and arrow keys. Pointer deltas are integrated
  // once, independent of how many fixed steps fall in a single frame.
  function look(dt=1/60) {
    const delta = pointer.look(dt)
    const turn = arrows(keys, !!config.dancing)
    delta.dx += (turn.x * 2.35 + pad.dx) * dt
    delta.dy += (turn.y * 1.38 + pad.dy) * dt
    delta.zoom += pad.zoom*dt
    // The Controls page's camera settings: the vertical look the other way
    // round, and a speed for every look (input/sense.js).
    return config.sense ? config.sense.apply(delta) : delta
  }

  function dispose() {
    reset()
    abort.abort()
    pointer.dispose()
    pad.dispose()
    ui.dispose()
  }

  return { read, look, reset, sync, menu:ui, say:ui.say, rumble:pad.rumble, feel:pad.feel, cursor:pointer.cursor, lend:pointer.lend,
    get device(){return ui.device}, get hide() { return state.hide }, dispose }
}
