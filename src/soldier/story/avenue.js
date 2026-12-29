// The way across the city that chapter 7 takes (seven.js): from the lake down
// the avenue by the park, twice past streets that are shut, by the enemy's
// post on the small square at the park's corner, a bus on an empty lot, and to
// the wide street or the plaza by the studio where the tank is. All of it is
// on the level of the street; what few cars stand there are clear of the places.
const FLOOR = -19.2
export const street = (x, z, y = FLOOR) => [x,z,y]

// The post on the square: a post of this chapter alone (../posts.js,
// `after`: how many of the city's are the squad's before it). From here the
// others are told where he is: its three radios are all there is to it.
export const SQUARE = {id:'q',letter:'V',name:'Trạm Công Viên',after:4,x:2092,z:60,yaw:Math.PI/2,men:3,r:11,gate:[0,30],w:36,d:44,mid:[3,4],flag:[1.4,-3.3,7.4,1.15],
  walls:[[-9.5,19,9],[10,19,8],[-14.6,9,7,1]],
  bags:[[-6,12.6,4],[6.5,13,4.4],[0,-.1,2.5],[-5.6,4.4,3.6],[6.2,4.6,3.2],[-10.4,0,3.4,1],[12.4,-1,3.4,1]],
  barriers:[[-3,21.4],[3,21.4]],tents:[[-7,-6.4,5.4,3.2,2.4],[11.5,-6.6,5.2,3.2,2.4]],boxes:[[-12,-12.6]],crates:[[8.6,-1.6]],lamps:[[14.6,-4],[-12.6,13]],
  teams:[[[-6,11.2],[6.5,11.4],[-.6,7.6],[-11.6,9.6],[12.2,12]],[[-5.6,2.8],[6.2,3],[2,-1.7],[-2.4,-4.4],[-8.4,1]]],
  tasks:[{kind:'radio',at:[[-12.6,3.6,Math.PI/2],[.4,-11],[13.2,-10.4]]}]}

const work = (id, x, z, more) => ({id,name:'Avenue '+id,x,z,yaw:0,watch:[],bags:[],barriers:[],tents:[],crates:[],lamps:[],stack:false,w:10,d:10,...more})
// Where the streets are shut, a gap in the middle of each. The first time the
// avenue, the street a block south of it and the gate of the park are three
// ways round one another; the second time the avenue, that same street, and
// the wide one in the north, which is far but always open.
export const FIRST = {x:3053.4,z:87.8}, SOUTH = {x:3059.5,z:243}, PARK = {x:3098,z:72}, SECOND = {x:1514,z:88}, LOWER = {x:1550.6,z:243}
// The tank's lane, and how wide it is kept; and its round of the plaza.
export const LANE = {z:-223.4,wide:4.6}
export const ROUND = [[-260,-12],[-260,-45],[-214,-45],[-214,-12],[-260,-12]]
export const WORKS = [
  work('one',FIRST.x,FIRST.z,{w:60,d:32,walls:[[0,-9.2,10.6,1],[0,9,10.6,1]],bags:[[-9,6.2,3.4,1]]}),
  work('south',SOUTH.x,SOUTH.z,{w:40,d:24,walls:[[0,-7.6,7,1],[0,7.4,6.6,1]],bags:[[-9,-3.8,3,1]]}),
  work('park',PARK.x,PARK.z,{w:24,d:20,walls:[[-6,0,3.6],[6,0,3.6]]}),
  work('two',SECOND.x,SECOND.z,{w:50,d:32,walls:[[0,-9.7,11.6,1],[0,8.6,9.6,1]],bags:[[16,6.4,3.6,1],[17,-7,3.4,1],[-16,-6.4,3.4,1]]}),
  work('lower',LOWER.x,LOWER.z,{w:40,d:24,walls:[[0,-7.6,7,1],[0,7.4,6.6,1]],bags:[[-13,-3.2,3,1]]}),
  // Along the wide street, first on one side of the lane, then on the other:
  // nowhere more than some ten metres to the next.
  work('wide',-190,-227,{w:320,d:34,
    walls:[-128,-113,-100,-84,-68,-44,-30,-18,-7,16,30,44,58,90,104,118,132].map(x => [x,-4,4.6,1]),
    bags:[-120,-106,-60,-38,-24,10,24,38,52,84,98,112,126].map(x => [x,7.1,2.2,1])}),
  // Round the tank's round, and in the middle of it.
  work('plaza',-237,-28,{w:90,d:130,
    walls:[[0,-27,4.6],[-6,-46,4.6],[5,-60,4.6],[0,28,4.6],[-6,46,4.6],[5,60,4.6],[32,-34,4.6,1],[32,-16,4.6,1],[32,2,4.6,1],[32,20,4.6,1],[-11,-1,4.6,1],[11,1,4.6,1]],
    bags:[[-15,-36,3],[14,-37,3],[-15,37,3],[14,38,3]]})
]
// What the dice have put across them (../breaks.js): concrete, that gives to
// TNT or a rocket, or trestles, that a car goes through. A friend among the
// hired soldiers leaves the avenue open. `way`, `cross`: seven.js.
const block = (id, at, w, more) => ({id,kind:'block',x:at.x,z:at.z,yaw:Math.PI/2,w,d:1.3,h:1.4,y:FLOOR,least:.95,shuts:true,done:'Đường đã thông',...more})
const bar = (id, at, w, more) => ({id,kind:'bar',x:at.x,z:at.z,yaw:Math.PI/2,w,d:.9,h:1.15,y:FLOOR,least:.7,ram:7,shuts:true,done:'Húc đổ rào rồi',...more})
const foe = {brother:['bound','dead',null]}
export const BREAKS = [
  block('chan-1',FIRST,7.2,{roll:['way',0,2],when:foe}),bar('rao-1',FIRST,7.2,{roll:['way',1],when:foe}),
  block('chan-nam',SOUTH,8,{roll:['way',1,2]}),bar('rao-nam',SOUTH,8,{roll:['way',0]}),
  block('chan-vuon',PARK,8.2,{yaw:0,roll:['way',0,1]}),bar('rao-vuon',PARK,8.2,{yaw:0,roll:['way',2]}),
  block('chan-2',SECOND,7.4,{when:{khoi:'hurt'}}),
  bar('rao-duoi',LOWER,8,{roll:['cross',0]}),block('chan-duoi',LOWER,8,{roll:['cross',1]}),
  // The bus on the empty lot, people shut in it: opened, not broken.
  {id:'xe-buyt',kind:'bus',x:1050,z:29,yaw:0,w:10.6,d:2.6,h:3.05,y:FLOOR,least:Infinity}
]
// The tanks, of which there is only ever one about (../tank.js): on the
// avenue, if the colonel leads it himself; then in its lane or on the plaza,
// by the dice, unless it has been destroyed before.
export const TANKS = [
  {id:'xe-a',x:1478,z:88,y:FLOOR,yaw:Math.PI/2,path:[[1478,88],[1444,88]],beats:['qua2']},
  {id:'xe-7',x:-236,z:LANE.z,y:FLOOR,yaw:Math.PI/2,path:[[-86,LANE.z],[-300,LANE.z]],beats:['xe-7'],unless:'xe-a'},
  {id:'xe-b',x:-260,z:-12,y:FLOOR,yaw:Math.PI,path:ROUND,beats:['xe-b'],unless:'xe-a'}
]
// How the courier gets away: down a side street before the post, or after it,
// and along the street south of the avenue (../hounds.js).
const LOW = [[2055,240],[2051,244],[1964,240],[1941,241],[1911,241],[1902,239],[1812,239],[1799,241],[1741,243],[1735,237],[1726,238],[1720,243],[1691,244]]
export const COURIER = [
  [[2560,88],[2534,87],[2451,89],[2449,96],[2453,101],[2453,230],[2450,243],[2401,244],[2372,246],[2357,246],[2267,244],[2239,240],[2207,243],[2149,240],[2129,243],...LOW],
  [[2560,88],[2534,87],[2444,88],[2376,88],[2363,77],[2305,78],[2299,88],[2241,87],[2145,88],[2135,98],[2134,104],[2137,124],[2136,172],[2139,177],[2136,188],[2135,238],[2130,243],...LOW]
]
