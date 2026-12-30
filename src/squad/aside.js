// He whose machine runs the game for the others pauses, looks at the map or
// goes to another window: theirs goes on. His page does its ticks all the same,
// with no hand on anything and no picture drawn, while he himself stands aside:
// the others read that he is away for a moment, and nobody goes for him
// (crew.js). Out of sight a page is given no frames, and its own timers one
// turn a second; a worker's go on, and what it says is heard at once.
const EVERY = 40, MOST = .5
const TICKS = 'let t=0;onmessage=e=>{clearInterval(t);t=e.data?setInterval(()=>postMessage(0),e.data):0}'

export function createTicker(turn, make = () => new Worker(URL.createObjectURL(new Blob([TICKS],{type:'text/javascript'})))) {
  let worker = null, on = false
  return {
    get on() { return on },
    run(want) {
      if (on === !!want) return
      on = !!want
      if (on && !worker) { try { worker = make(); worker.onmessage = () => { if (on) turn() } } catch { worker = null } }
      worker?.postMessage(on ? EVERY : 0)
    }}
}

// What is asked of him who is not there.
export const idle = () => ({x:0,y:0,walk:false,lean:0,nade:0,knife:false,run:false,jump:false,jumpDown:false,trigger:false,sights:false,use:false,seat:false})
export const unmoved = () => ({dx:0,dy:0,zoom:0,locked:false,pointer:{dx:0,dy:0},span:1})

/* The ticks of the time that has gone by: `tick()` is one of them, `beat`
   seconds long. Of a page that was not let run for longer than MOST the rest is
   left out, as it is of a slow one in play. */
export function createDrift({beat, tick}) {
  let last = null, owed = 0
  return {
    stop() { last = null },
    turn(now) {
      if (last === null) { last = now; owed = 0; return 0 }
      owed += Math.min(MOST,Math.max(0,(now-last)/1000))
      last = now
      let n = 0
      for (; owed+1e-8 >= beat; owed -= beat, n++) tick()
      return n
    }}
}
