// A ring in the city where the next line would take hold (motor.js, `easy`),
// and by it a word when there is nothing to hold: small, and only in the air
// or with the swing button down. With a free cursor it shows instead where
// a click would really take hold, when that is not just under the cursor.
// And the crosshair, which stands for the cursor of a captured mouse.
import { Vector3 } from 'three'
import { CROSS } from './pointers.js'

const style = `
.web-mark{position:fixed;left:0;top:0;width:30px;height:30px;margin:-15px 0 0 -15px;z-index:1;pointer-events:none;will-change:transform}
.web-mark[hidden]{display:none}
.web-mark i{position:absolute;inset:0;box-sizing:border-box;border:3px solid #fff;border-radius:50%;
  box-shadow:0 0 0 2px #201b34,inset 0 0 0 2px #201b34;transition:transform .12s}
.web-mark i::after{content:"";position:absolute;inset:7px;border-radius:50%;background:#47d8c7;box-shadow:0 0 0 1.5px #201b34}
.web-mark.pull i::after{background:#ffb648}
.web-mark.none i{border-color:#ff5367;transform:scale(.8) rotate(45deg)}
.web-mark.none i::after{inset:10px 3px;border-radius:0;background:#ff5367}`

export function webmark(camera) {
  const node = document.createElement('div')
  node.className = 'web-mark'
  node.hidden = true
  node.setAttribute('aria-hidden','true')
  node.append(document.createElement('i'))
  const sheet = document.createElement('style')
  sheet.textContent = style
  document.head.append(sheet)
  const cross = document.createElement('div')
  cross.className = 'web-aim'
  cross.hidden = true
  cross.setAttribute('aria-hidden','true')
  cross.style.top = CROSS*100+'%'
  document.body.append(cross,node)
  const p = new Vector3(), at = new Vector3()
  let missing = 0
  // Each frame drawn: `action`, the motor's; `dt` since the last;
  // `held`, whether the swing button is; `click`, {point, pull} a click
  // would shoot at with {x, y} the cursor, false for nothing to show.
  // `locked`, whether the mouse is captured.
  function draw(action, dt, off, held, click, locked) {
    const aim = !off && !!locked
    if (cross.hidden === aim) cross.hidden = !aim
    if (aim && click && cross.dataset.aim !== click.kind) cross.dataset.aim = click.kind
    if (click !== undefined && !held) return spot(click,off)
    node.classList.remove('pull')
    const flying = action.mode === 'air' || action.mode === 'jump'
    missing = held && flying && !action.mark && !action.anchor ? missing+dt : 0
    const none = missing > .25
    const show = !off && !action.dive && !action.anchor && !action.wall && (action.mark ? flying || action.mode === 'ground' : none)
    if (node.hidden === show) node.hidden = !show
    if (!show) return at.set(0,0,0)
    camera.updateMatrixWorld()
    let x = innerWidth/2, y = innerHeight*.3
    if (action.mark) {
      // The ring glides from one grip to the next.
      if (at.lengthSq() && at.distanceTo(action.mark) < 40) at.lerp(action.mark,1-Math.exp(-dt*24))
      else at.copy(action.mark)
      p.copy(at).applyMatrix4(camera.matrixWorldInverse)
      const ahead = p.z < 0
      p.applyMatrix4(camera.projectionMatrix)
      x = (p.x*.5+.5)*innerWidth
      y = (.5-p.y*.5)*innerHeight
      // Out of the picture, it waits at the edge it left by.
      if (!ahead) { x = innerWidth-x; y = 104 }
      x = Math.min(innerWidth-26,Math.max(26,x))
      y = Math.min(innerHeight-26,Math.max(104,y))
    }
    node.classList.toggle('none',!action.mark)
    node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
  }
  function spot(click, off) {
    let show = !off && !!click?.point
    if (show) {
      camera.updateMatrixWorld()
      p.copy(click.point).project(camera)
      const x = (p.x*.5+.5)*innerWidth, y = (.5-p.y*.5)*innerHeight
      show = p.z < 1 && Math.hypot(x-click.x,y-click.y) > 13
      node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
      node.classList.remove('none')
      node.classList.toggle('pull',!!click.pull)
    }
    if (node.hidden === show) node.hidden = !show
    at.set(0,0,0)
  }
  return {draw}
}
