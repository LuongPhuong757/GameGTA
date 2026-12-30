// A door by the street that someone has opened to the squad (director.js,
// 'hide'). Who stands in it is not seen by those who go by (../patrol.js), nor
// by the others of the squad: he looks out through the gap (../sight.js), and it
// is dark to both sides of that. There is room for all of them.

// How near the door that is, from where one stands to knock.
export const IN = 1.9
// Whether (x, z) is in the door that stands open. `now`, `beat`: the director's.
export function sheltered(now, beat, x, z) {
  if (beat?.kind !== 'hide' || !now.door || now.hunted) return false
  const s = beat.spots.find(s => s.door === now.door)
  return !!s && Math.hypot(s.on[0]-x,s.on[1]-z) < IN
}
// The eye: so far out from the door, over the street before it, and which way it looks.
const OUT = .3, EYE = 1.52
export const gap = d => ({x:d.x+Math.sin(d.yaw)*OUT,y:(d.y ?? -19.2)+EYE,z:d.z+Math.cos(d.yaw)*OUT,yaw:d.yaw+Math.PI})

const DARK = '#060709', EDGE = '#2a1c10'
export function createRefuge({doors, motor, lens, player}) {
  const refuge = {on:false,step}
  // Behind all that is written on the screen (status.css).
  const root = Object.assign(document.createElement('div'),{className:'ajar',hidden:true})
  root.setAttribute('aria-hidden','true')
  root.style.cssText = `position:fixed;inset:0;z-index:0;pointer-events:none;background:linear-gradient(90deg,${DARK} 0 17%,${EDGE} 17.4% 18.6%,rgba(6,7,9,.55) 18.8%,transparent 25% 76%,rgba(6,7,9,.6) 81%,${EDGE} 81.2% 81.9%,${DARK} 82.2%)`
  document.body.append(root)
  function step(now, beat) {
    const p = motor.position, on = !player.down && sheltered(now,beat,p.x,p.z)
    if (on === refuge.on) return
    refuge.on = on
    root.hidden = !on
    const d = on && doors.find(d => d.id === now.door)
    lens.peep = d ? gap(d) : null
  }
  return refuge
}
