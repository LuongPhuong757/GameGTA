// A site (../../island/sights/kit.js) whose frames nest: a lamp set down
// within a beach's own frame has its light and its body where it is drawn.
// (A function and no class of its own: these modules load in a ring, and the
// kit may not be there yet when this one is read.)
import {Site} from '../../island/sights/kit.js'

export function site(plain) {
  const S = new Site(plain)
  S.at = (x,y,z,yaw,draw) => {
    const old = S.frame, p = S.world(x,y,z), turn = (old?.yaw ?? 0)+yaw
    S.frame = {x:p[0],y:p[1],z:p[2],yaw:turn,c:Math.cos(turn),s:Math.sin(turn)}
    // The batches keep a stack of their own.
    S.near.push(x,y,z,yaw); S.far.push(x,y,z,yaw)
    draw(S)
    S.near.pop(); S.far.pop()
    S.frame = old
  }
  return S
}
