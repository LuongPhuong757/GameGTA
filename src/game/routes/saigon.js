// Saigon's race, in the shape of course.js: the same names, read the same
// way. Distances are metres in Saigon's frame (x east, z south, Bitexco at
// the origin). No imports: the game and the Worker's leaderboard read it.
export const physics = '3.0'
export const version = 'saigon-1-p3.0'
export const title = 'Vòng Sài Gòn'
// North on the race map: up it, as x runs east.
export const north = [0,-1]

// The start is Bitexco's helipad (island/saigon/towers.js).
export const start = {x:29.2,y:171.8,z:-35.6,r:16}

// Off the helipad, up Nguyễn Huệ to the city hall, up Đồng Khởi to the
// cathedral, along Lê Duẩn, down to the river and over Ba Son bridge.
const S = 'sphere'
export const rings = [
  [68,70,-152,13,S], [-95,20,-305,13,S], [-262,16,-462,13,S],
  [-242,34,-574,13,S], [-364,18,-687,13,S], [-470,22,-786,13,S],
  [-610,30,-971,13,S], [-430,22,-1170,13,S], [-215,20,-1402,13,S],
  [0,18,-1358,13,S], [188,20,-1183,13,S], [346,22,-1030,13,S],
  [505,26,-932,13,S], [640,40,-857,13,S]
]
export const legs = [['The Drop',0],['Nguyễn Huệ',2],['Đồng Khởi',4],['Đức Bà',5],['Lê Duẩn',8],
  ['Ba Son',11],['Cầu Ba Son',rings.length-1]].map(([name,end])=>({name,end}))

// What the course test's pilots would take. Not measured on this course
// yet: set from its length at the pace of the island's pilots.
export const windows = {novice:[130,240],expert:[100,200],ratio:.95}
export const margin = 3
export const topSpeed = 200
export const pace = 150

const flat = (a,b)=>Math.hypot(b[0]-a[0],b[2]-a[2])
const from = [start.x,start.y,start.z,start.r]
const before = i=>i ? rings[i-1] : from

// The way through each checkpoint, along the line from the one before to
// the one after: these streets run on a slant.
export function facing(i) {
  const a = before(i), c = rings[Math.min(rings.length-1,i+1)]
  const d = flat(a,c) || 1
  return [(c[0]-a[0])/d,(c[2]-a[2])/d]
}
export const length = rings.reduce((sum,ring,i)=>sum+flat(before(i),ring),0)
export const fastest = rings.map((ring,i)=>
  Math.floor(100*Math.max(0,flat(before(i),ring)-ring[3]-before(i)[3]-2*margin)/topSpeed))
export const fastestRun = Math.floor(fastest.reduce((sum,leg)=>sum+leg,0)*topSpeed/pace)
