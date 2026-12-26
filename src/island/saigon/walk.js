// The walking street of Nguyễn Huệ: where its middle runs, from Lê Lợi
// down to the river. from and way: its axis; t0..t1 along it; half its
// width; d metres to the left. Worker-safe.
export const WALK = {from:[-262,-436],way:[.731,.683],t0:52,t1:600,half:11.4,d:-1.5}
export function onWalk(x,z,room = 0) {
  const {from,way,t0,t1,half,d} = WALK, u = x-from[0], v = z-from[1]
  const t = u*way[0]+v*way[1], s = u*way[1]-v*way[0]
  return t > t0-room && t < t1+room && Math.abs(s-d) < half+room
}
