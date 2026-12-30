// The Swiss corner as the story uses it: the village, the roofed bridge and
// the castle on the water (../../island/sights/swiss.js). In the castle: its
// own measure, u east and v south of its middle, and `y` over the street.
import {WALK} from '../../island/real/village.js'
const X = 4490, Z = -300, STREET = -19.2, FLOOR = .54
export const castle = (u, v, y = FLOOR) => [X+u,Z+v,STREET+y]
export const place = (x, z, y = 0) => [x,z,STREET+y]

// Where the ground goes up and down and no car comes (../ground.js).
export const HILLS = [[4078,-484,4166,-226],[4166,-478,X+46,-262]]

const work = (id, x, z, y, more) => ({id,name:'Thụy Sĩ '+id,x,z,y,yaw:0,watch:[],barriers:[],tents:[],crates:[],lamps:[],bags:[],stack:false,...more})
// Where the road is shut, on the way up to the village; and who stands on the
// roofed bridge, half-way over (`bar`, ../patrol.js).
export const BLOCK = [4104,-62]
export const SPAN = {name:'span',n:3,shields:1,at:[4386,-384.5,STREET+1.3]}
export const WORKS = [
  work('road',...BLOCK,0,{w:28,d:22,stack:true,bags:[[-7,2,4.2],[1,-1,4.2],[8,3,4.2],[-3,9,3.6],[5,11,3.6]],barriers:[[-11,-3],[-8.4,-3],[11,-2]],crates:[[-9,-6],[10,-7]],lamps:[[3,-7]]}),
  // Down the lane from its southern end: things to be behind, now on the one
  // side of it and now on the other, for whoever is under fire from above.
  work('lane',4109.5,-280,.13,{w:15,d:92,bags:[[-2.6,38,3.6],[2.9,26,3.6],[-3,13,3.6],[2.7,1,3.6],[-2.8,-12,3.6],[3,-25,3.6]],crates:[[3.4,39],[-3.6,1.6],[3.6,-12.4]],barriers:[[-3.8,26],[3.8,13]]}),
  // The square in the middle of the village, across its lane.
  work('village',4112,-372,.13,{w:34,d:28,stack:true,flag:[1.4,-3.3,7.4,1.15],
    bags:[[-6,2,4.2],[5.6,5,4.2],[-10,-6,4,1],[1,-8,4.2],[13,-1,4,1]],barriers:[[-6,-12],[-3.4,-12],[3.4,12]],tents:[[-9,8,5.6,3.4,2.5]],crates:[[11,-7],[-3,10]],lamps:[[8,-10]]}),
  // Where the roofed bridge leaves the shore.
  work('bridge',4278,-430,0,{w:22,d:24,bags:[[-3,-7,4.2,1],[-3,6,4.2,1],[4,-9,4]],barriers:[[-8,-4],[-8,5]],crates:[[5.6,8]],lamps:[[2,9.6]]}),
  // The little yard to the west, by which the cracked wall is reached.
  work('west',X-24,Z,FLOOR,{w:22,d:14,bags:[[-4,-3,3.6],[4,1.6,3.6]],crates:[[-8.4,3],[7.6,-2]],lamps:[[-9,-1]]}),
  // The castle's two courts.
  work('north',X-2,Z-15,FLOOR,{w:22,d:20,bags:[[-5,-4,3.6],[4.4,-1,3.6],[-2,4.6,3,1]],crates:[[6.4,-7]],lamps:[[-7.6,5]]}),
  work('south',X+2,Z+15.6,FLOOR,{w:30,d:16,stack:true,bags:[[-7,3.4,4],[8.4,2.6,3,1],[1,6,4],[-10.4,-1.6,3,1]],crates:[[-9.6,7]],lamps:[[-12,7.4],[11.4,-3.6]]})
]
// Two ways lead from the northern court to the southern: round the keep's
// east side, and by the western yard, through a wall that gives to TNT. In
// one of them men stand (`bar`, ../patrol.js), the dice say which (`way`).
export const BREAKS = [{id:'crack',kind:'wall',x:X-12.75,z:Z+8.75,yaw:0,w:3.6,d:.7,h:4.6,y:STREET+FLOOR,done:'Tường nứt đã đổ, lối vào sân trong mở'}]
export const PASS = {name:'pass',n:4,shields:1,at:castle(8,6),away:castle(9,-5)}
export const YARD = {name:'yard',n:4,shields:1,at:castle(-20,1),away:castle(-24,-3)}

// Where marksmen may be (snipers.js): `high` over the street, `yaw` the way
// they look (0: south), `hide` [x, y, z]: where to he draws back once he has
// fired, `hint` what Vy says of him when no one finds him.
// The village: balconies on both sides of its lane, the west side to the left
// of one who comes up it.
const balcony = (z, side) => ({x:side < 0 ? 4102.9 : 4116.1,z,high:6,yaw:side < 0 ? Math.PI/2 : -Math.PI/2,hide:[side*2,0,0],
  hint:'Hắn ở ban công dãy nhà bên '+(side < 0 ? 'trái' : 'phải')+(z > -300 ? ', phía đầu làng.' : z > -420 ? ', qua quảng trường.' : ', tận cuối làng.')})
const LEFT = [-468.2,-433.1,-415.9,-397.8,-274.1,-257.3], RIGHT = [-448.9,-413.7,-395.6,-289.9,-254.8]
export const VILLAGE = [...LEFT.map(z => balcony(z,-1)),...RIGHT.map(z => balcony(z,1))]
// Vạc in it (vac.js): what he may be behind once he is down in the street; which
// way he leaves; and where he is found in the end, at the foot of the bridge.
export const VAC = {first:[4110,-372,-19.07],exit:[4110,-452],grave:[4278.6,-429.2,-19.2],perches:VILLAGE,
  covers:[[4112.2,-279],[4106.7,-292],[4112.5,-305],[4106,-370],[4117.6,-367],[4102,-378],[4113,-380],[4125,-373]]}
// His notebook, by his hand.
export const BOOK = [4277.6,-428.3,-19.2]
// Over the water, against whoever comes to the bridge: on its roof, where he
// lies down behind the ridge, and on the arm of a pylon of the cable cars,
// where its mast hides him.
const ridge = (x, z, hint) => ({x,z,high:7.75,yaw:-1.9,hide:[-.9,-1.9,-1.8],hint})
export const BRIDGE = [
  ridge(4336,-420.5,'Hắn nằm trên mái cầu, ngay khúc quanh đầu tiên.'),ridge(4349,-412,'Hắn ở trên mái cầu, giữa khúc quanh đầu và quãng giữa.'),ridge(4360,-404,'Hắn ở trên mái cầu, quãng giữa.'),ridge(4380,-389.5,'Hắn ở trên mái cầu, chỗ khúc quanh thứ hai.'),
  ...[4288.6,4291.4].map(x => ({x,z:-321.4,high:44,yaw:Math.PI,hide:[4290-x,-2.2,2.2],hint:'Ngẩng lên: hắn ở trên cột cáp treo, bên phải cây cầu.'}))
]
// The castle's walls, over the one court and the other.
const wall = (u, v, high, yaw) => ({x:X+u,z:Z+v,high,yaw,hide:[0,-2.2,yaw ? .8 : -.8],hint:'Hắn ở trên tường thành phía '+(yaw ? 'nam.' : 'bắc.')})
export const WALLS = {
  north:[wall(-10,-26,15.6,0),wall(-16.4,-25.2,15.6,0),wall(-23.4,-24.4,15.6,0)],
  south:[wall(-2,25.9,13.1,Math.PI),wall(-8,26,13.1,Math.PI),wall(-16.6,25.4,15.6,Math.PI)]
}

// The shot in the inner court (six-scene.js): Vạc on the wall over it, and
// beside him another who has a rifle.
export const OVER = [WALLS.south[0],WALLS.south[1]]
// Who comes by water for the one that is hurt: where he waits in the inner
// court, round a corner from where that one lies; the boat he has, and how it
// goes once they are aboard: from under the south wall across the bridge's view
// to the shore of the village.
export const NOOK = castle(21.5,20.5)
export const SKIFF = {kind:'boat',x:4492,z:-262,yaw:-Math.PI/2}
export const HOME = [[4492,-262],[4446,-262],[4404,-268],[4368,-288],[4352,-322],[4342,-354],[4336,-384]]

// What lies on the way (traps.js), by the stretch it is on: a wire from post
// to post, `w` metres across the way, or a mine. Of each stretch the dice
// leave `n`. A wire has its charge at the end that `side` says; `yaw` 0: it
// runs from west to east.
const deck = (at, across, more) => {
  // So many metres along the bridge from the shore, and to its right.
  let k = 0
  for (; k < WALK.length-2; k++) { const l = Math.hypot(WALK[k+1][0]-WALK[k][0],WALK[k+1][1]-WALK[k][1]); if (at < l) break; at -= l }
  const [ax,az] = WALK[k], [bx,bz] = WALK[k+1], l = Math.hypot(bx-ax,bz-az), u = (bx-ax)/l, v = (bz-az)/l
  return {x:ax+u*at-v*across,z:az+v*at+u*across,y:STREET+1.3,yaw:Math.atan2(u,v),...more}
}
const lane = (dx, z, more) => ({x:4109.5+dx,z,y:STREET+.13,yaw:0,...more}), inner = (u, v, more) => { const [x,z,y] = castle(u,v); return {x,z,y,yaw:0,...more} }
export const TRAPS = [
  {name:'lane',n:4,from:[4109.5,-290,75],spots:[lane(-2,-262,{kind:'wire',w:6.4,side:1}),lane(2.4,-276,{kind:'mine'}),lane(1.8,-287,{kind:'wire',w:6.6,side:-1}),lane(-1.6,-300,{kind:'mine'}),lane(-1.8,-311,{kind:'wire',w:6.2,side:1}),lane(1.4,-323,{kind:'mine'})]},
  // Never both sides of the bridge at one place: there is always a way past.
  {name:'bridge',n:6,from:[4370,-385,130],spots:[deck(24,1.3,{kind:'wire',w:2.7,side:1}),deck(40,-1.2,{kind:'mine'}),deck(58,-1.3,{kind:'wire',w:2.7,side:-1}),deck(76,1.2,{kind:'mine'}),deck(92,1.3,{kind:'wire',w:2.7,side:1}),deck(112,-1.2,{kind:'mine'}),deck(130,-1.3,{kind:'wire',w:2.7,side:-1}),deck(150,1.2,{kind:'mine'}),deck(168,1.3,{kind:'wire',w:2.7,side:1})]},
  {name:'main',n:3,from:[4498,-300,45],spots:[inner(6.4,-6,{kind:'wire',w:5,side:-1}),inner(10.5,-1,{kind:'mine'}),inner(12.6,3,{kind:'wire',w:6,side:1}),inner(7,5,{kind:'mine'})]}
]

// The chief's safe, and its second lock some way off.
export const SAFE = castle(5,-10.4), LOCK = castle(-3.6,-6.4)

// How Khôi gets away (../quarry.js): out of the inner court, round the keep,
// through the gate and along the bridge, from whose end he goes over its rail.
const out = [[-22,-19.4],[-26.6,-20.6],[-31,-21.6]].map(([u,v]) => castle(u,v)), over = [[4438,-337.8],[4420,-352],[4401,-370],[4382,-388],[4360,-404],[4338,-420],[4316,-425.4]]
export const FLEES = [[[2,14],[2.6,10.4],[8,8],[8.4,-3],[3.4,-11.6],[-8,-17.6]],[[2,14],[2.4,10.2],[12.6,8.6],[13,-3],[5.4,-5.8],[5.6,-17.8],[-4,-21.2],[-10,-21.4]]].map(way => [...way.map(([u,v]) => castle(u,v)),...out,...over])

// The balcony of the keep over the southern court.
export const BALCONY = {x:X-4,y:STREET+4.4,z:Z+11,yaw:0,door:Z+9.3}
