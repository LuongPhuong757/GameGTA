// The short films before chapters 2 to 10: the eye goes over from where he
// comes from to where he is bound, down to him, and into his own view without
// a cut. By chapter: [r, h, f] of the eye and of what it looks at, in metres
// from where he stands: to his right, up, and ahead.
export const BRIDGE = {least:10.5,after:1.6}
export const ways = {
  2:{eye:[[-6,30,-34],[-2,22,-16],[1,5,-7]],look:[[-10,14,-120],[30,6,40],[0,2,14]]},
  3:{eye:[[-6,30,-34],[-2,22,-16],[1,5,-7]],look:[[-10,14,-120],[30,6,40],[0,2,14]]},
  4:{eye:[[-6,30,-34],[-2,22,-16],[1,5,-7]],look:[[-10,14,-120],[30,6,40],[0,2,14]]},
  5:{eye:[[-6,30,-34],[-2,22,-16],[1,5,-7]],look:[[-10,14,-120],[30,6,40],[0,2,14]]},
  6:{eye:[[-6,30,-34],[-2,22,-16],[1,5,-7]],look:[[-10,14,-120],[30,6,40],[0,2,14]]},
  7:{eye:[[-6,30,-34],[-2,22,-16],[1,5,-7]],look:[[-10,14,-120],[30,6,40],[0,2,14]]},
  8:{eye:[[-6,30,-34],[-2,22,-16],[1,5,-7]],look:[[-10,14,-120],[30,6,40],[0,2,14]]},
  9:{eye:[[-6,30,-34],[-2,22,-16],[1,5,-7]],look:[[-10,14,-120],[30,6,40],[0,2,14]]},
  10:{eye:[[-6,30,-34],[-2,22,-16],[1,5,-7]],look:[[-10,14,-120],[30,6,40],[0,2,14]]}
}
// Through all of `keys` in turn, `k` 0 to 1, slow at both ends.
export function along(keys, k, into) {
  const n = keys.length-1, f = Math.min(n-1e-6,Math.max(0,(k*k*(3-2*k)))*n), i = Math.floor(f), t = f-i
  const p = j => keys[Math.max(0,Math.min(n,j))]
  for (let a = 0; a < 3; a++) {
    const w = p(i-1)[a], x = p(i)[a], y = p(i+1)[a], z = p(i+2)[a]
    into[a] = x+.5*t*(y-w+t*(2*w-5*x+4*y-z+t*(3*(x-y)+z-w)))
  }
  return into
}
