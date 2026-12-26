// The hour of a clear city (render/clear.js). Its day and its night each last
// ten minutes and turn into one another slowly by themselves; the Sky switch
// and L turn them at once, and the ten minutes begin again.

// How long each lasts, how long a turn takes by itself, and at a key (seconds).
export const HOURS={half:600,turn:45,key:2.5}

// `state.night` is the switch. step(dt) returns how far into the night it is, 0 to 1.
export function hours(state,{half,turn,key}=HOURS){
  let since=0,was=!!state.night,slow=false,at=+was
  return {
    step(dt){
      since+=dt
      if(!!state.night!==was){was=!!state.night;since=0;slow=false}
      else if(since>=half){was=state.night=!was;since=0;slow=true}
      const most=dt/(slow?turn:key)
      at+=Math.min(most,Math.max(-most,+was-at))
      if(at===+was)slow=false
      return at
    },
    // A new start shows the hour that is set, unless it is turning by itself.
    reset(){
      if(!slow)at=+!!state.night
      return at
    }
  }
}
