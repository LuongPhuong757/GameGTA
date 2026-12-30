// What stands at the top of the picture, one under the other: the task, whom
// it is against, what hangs on it, the news of the moment. The arrow to where
// to go stays out from under them.

// How far the arrow's point must be below them, over its size `k`: it stands
// on its point with the metres over it; at the edge it lies about its middle.
const TALL = 97, LYING = 38, BESIDE = 46, SOFT = 90

// Where the arrow is drawn. `box`: {mid, half, floor}, its middle across, half
// its width and its lower edge; `spot`: {x, y, out} (action/hud.js, place).
// It gives way by degrees as it comes in from the side, and does not jump.
export function clear(spot, box, k = 1) {
  if (!(box.floor > 0)) return spot.y
  const low = box.floor+(spot.out ? LYING : TALL)*k
  if (spot.y >= low) return spot.y
  const off = Math.abs(spot.x-box.mid)-box.half-BESIDE*k
  return spot.y+(low-spot.y)*Math.min(1,Math.max(0,1-off/SOFT))
}

// Which way a place is from him, up being ahead, in radians, as the sign by
// the news turns.
export const bearing = (p, at, yaw) => Math.atan2(at.x-p.x,-(at.z-p.z))+yaw
