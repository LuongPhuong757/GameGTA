// The race of the city on the bay, in the shape of course.js: the same
// names, read the same way. Distances are metres in its frame (x north, z
// east over the water, the middle of the lagoon at the origin). No imports:
// the game and the Worker's leaderboard read it.
export const physics = '3.0'
export const version = 'bay-1-p3.0'
export const title = 'Vòng Vịnh Mây'
// North on the race map: up it, as x runs north.
export const north = [1,0]

// The start is the top of the red bridge's near tower (island/bay/span.js).
export const start = {x:607,y:93.8,z:235,r:16}

// Off the bridge to the old town, up the Grand Canal, over the roofs, out
// along the boulevard and round among the towers.
const S = 'sphere'
export const rings = [
  [574,46,221,14,S], [430,46,160,14,S], [215,46,110,15,S], [60,40,60,15,S], [-55,38,-40,15,S],
  [-2,40,-160,15,S], [55,44,-330,15,S], [55,48,-498,15,S], [223,48,-498,15,S],
  [348,48,-446,14,S], [401,48,-320,14,S], [401,44,-180,14,S], [401,34,-38,14,S], [507,40,56,14,S]
]
export const legs = [['Cú nhảy',0],['Kênh Lớn',5],['Mái ngói',6],['Đại lộ Vịnh',9],['Phố tháp',12],
  ['Cầu Đỏ',rings.length-1]].map(([name,end])=>({name,end}))

// What the course test's pilots would take. Not measured on this course
// yet: set from its length at the pace of the island's pilots.
export const windows = {novice:[90,200],expert:[70,160],ratio:.95}
export const margin = 3
export const topSpeed = 200
export const pace = 150

const flat = (a,b)=>Math.hypot(b[0]-a[0],b[2]-a[2])
const from = [start.x,start.y,start.z,start.r]
const before = i=>i ? rings[i-1] : from

// The way through each checkpoint, along the line from the one before to
// the one after.
export function facing(i) {
  const a = before(i), c = rings[Math.min(rings.length-1,i+1)]
  const d = flat(a,c) || 1
  return [(c[0]-a[0])/d,(c[2]-a[2])/d]
}
export const length = rings.reduce((sum,ring,i)=>sum+flat(before(i),ring),0)
export const fastest = rings.map((ring,i)=>
  Math.floor(100*Math.max(0,flat(before(i),ring)-ring[3]-before(i)[3]-2*margin)/topSpeed))
export const fastestRun = Math.floor(fastest.reduce((sum,leg)=>sum+leg,0)*topSpeed/pace)
