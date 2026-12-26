// What a click at a place on the screen shoots at: the city's own solids
// under the cursor, in reach of the hand. Above the player a point is swung
// from; level with them or lower, it draws them to it; and the open sky, or
// what is too far off, is nothing at all: the line goes out and falls.
import { Vector3 } from 'three'

// How far a line reaches, and how much higher than the hand a point has to
// be to swing from, in metres and as a share of the way there.
export const REACH = 120
const RISE = 4, SLOPE = .16
// A click that near an edge, in pixels, takes the edge.
export const NEAR = 25
const RINGS = [9,17,NEAR], ROUND = 10
// A long ray is cast a stretch at a time: each asks only for what is by it.
const HAND = 1.28, STRETCH = 48

export function aimer(camera, motor, size = () => [innerWidth,innerHeight]) {
  const {geo} = motor
  const eye = new Vector3(), dir = new Vector3(), hand = new Vector3()
  const at = new Vector3(), way = new Vector3(), near = []

  // The way from the eye through a place on the screen, into `out`.
  function through(x, y, out = dir) {
    const [w,h] = size()
    return out.set(x/w*2-1,1-y/h*2,.5).unproject(camera).sub(eye).normalize()
  }
  function look() {
    camera.updateMatrixWorld()
    eye.setFromMatrixPosition(camera.matrixWorld)
    hand.copy(motor.position).y += HAND
  }

  const from = new Vector3(), to = new Vector3()
  // How far it is free from `a` that way, up to `most`.
  function cast(a, way, most) {
    for (let d = 0; d < most; d += STRETCH) {
      const length = Math.min(STRETCH,most-d)
      from.copy(a).addScaledVector(way,d)
      const free = geo.cast(from,to.copy(from).addScaledVector(way,length),.03,false)
      if (free < length-1e-4) return d+free
    }
    return most
  }

  // The first thing on the way there, or null.
  function hit(x, y) {
    through(x,y)
    // The street is no solid of the city's, and over water there is none.
    let most = REACH+eye.distanceTo(hand), street = false
    if (dir.y < 0) {
      const level = motor.street(motor.position.x,motor.position.z)
      const t = (eye.y-(level === -Infinity ? -19.2 : level))/-dir.y
      if (t > 0 && t < most) {
        most = t
        street = true
      }
    }
    const d = cast(eye,dir,most)
    if (d < most) street = false
    else if (!street) return null
    at.copy(eye).addScaledVector(dir,d)
    return street && motor.street(at.x,at.z) === -Infinity ? null : aim(street)
  }

  // From the hand the line may meet something sooner, and holds there.
  function aim(street) {
    way.subVectors(at,hand)
    let length = way.length()
    if (length < .9 || length > REACH) return null
    way.multiplyScalar(1/length)
    const free = cast(hand,way,length-.06)
    if (free < length-.2) {
      if (free < .9) return null
      at.copy(hand).addScaledVector(way,free)
      length = free
      street = false
    }
    const point = at.clone().addScaledVector(way,-.04)
    const solid = street ? null : geo.query(at.x-.2,at.z-.2,at.x+.2,at.z+.2,near,at.y-.2,at.y+.2)
      .find(s => s.camera && geo.overlap(s,at.x,at.z,.2))
    const floor = street || !!solid && Math.abs(geo.top(solid,at.x,at.z)-at.y) < .3
    const rise = point.y-hand.y
    const pull = street || !!solid?.dynamic || rise < Math.max(RISE,length*SLOPE)
    return {kind:pull ? 'pull' : 'swing', pull, point, id:solid?.id ?? -1, floor}
  }

  // At (x, y), {kind: 'swing' | 'pull', point, …} for motor.shoot, or
  // {kind: 'none'}; with the way the line goes, `dir`, either way.
  function target(x, y) {
    look()
    let found = hit(x,y)
    for (let i = 0; !found && i < RINGS.length; i++) for (let k = 0; !found && k < ROUND; k++) {
      const a = (k+i*.5)/ROUND*Math.PI*2
      found = hit(x+Math.cos(a)*RINGS[i],y+Math.sin(a)*RINGS[i])
    }
    found ??= {kind:'none'}
    // The way for the line that takes hold of nothing starts at the hand.
    found.dir = through(x,y,new Vector3()).multiplyScalar(REACH).add(eye).sub(hand).normalize()
    return found
  }
  // The way the cursor points, from the eye.
  function pointing(x, y, out) {
    look()
    return through(x,y,out)
  }
  return {target,pointing}
}
