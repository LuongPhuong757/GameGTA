// A line shot at nothing: it runs out from the hand, takes hold of nothing
// and falls away.
import { Vector3 } from 'three'
import { createNib } from '../fiber/nib.js'

const OUT = .2, LIFE = 1.25, LENGTH = 110, STEPS = 16, MOST = 6
const COLOR = [1.05,1.08,1.15]

export function stray(ctx) {
  const lines = [], p = new Vector3()
  let nib = null, drawn = false
  function shoot(from, dir) {
    nib ??= createNib(ctx,MOST*(STEPS+3)*2)
    lines.push({from:from.clone(),dir:dir.clone(),t:0})
    if (lines.length > MOST) lines.shift()
  }
  // `hand`: the line leaves it until it is run out.
  function draw(dt, hand) {
    if (!lines.length && !drawn) return
    for (const line of lines) {
      line.t += dt
      const {from,dir,t} = line
      if (t < OUT) from.copy(hand)
      const run = Math.min(1,t/OUT)*LENGTH, fall = Math.max(0,t-OUT), alpha = Math.min(1,(LIFE-t)*2)
      if (alpha <= 0) continue
      nib.begin()
      for (let i = 0; i <= STEPS; i++) {
        const k = i/STEPS
        p.copy(from).addScaledVector(dir,run*k+fall*6)
        // The far end drops first, and the whole of it ripples.
        p.y -= fall*fall*(9+13*k)
        p.y += Math.sin(k*11+t*9)*Math.min(1.1,fall*2)*k
        nib.point(p,.026,COLOR,alpha,1.3,1)
      }
      nib.end()
    }
    while (lines[0]?.t > LIFE) lines.shift()
    nib.flush()
    drawn = lines.length > 0
  }
  return {shoot,draw}
}
