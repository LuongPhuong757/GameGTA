// The way across the city that chapter 7 takes (seven.js): down the avenue
// by the park, past two road-blocks and the enemy's post on the small square
// at its corner, to the wide street where the tank is. All of it is on the
// level of the street; the places are between the cars that stand there.
const FLOOR = -19.2
export const street = (x, z, y = FLOOR) => [x,z,y]

// The post on the square: a post of this chapter alone (../posts.js,
// `after`: how many of the city's are the squad's before it). From here the
// others are told where he is, so the radios come first, then the stores.
export const SQUARE = {id:'q',letter:'V',name:'Trạm Công Viên',after:4,x:2092,z:60,yaw:Math.PI/2,men:3,r:11,gate:[0,30],w:36,d:44,mid:[3,4],flag:[1.4,-3.3,7.4,1.15],
  walls:[[-9.5,19,9],[10,19,8],[-14.6,9,7,1]],
  bags:[[-6,12.6,4],[6.5,13,4.4],[0,-.1,2.5],[-5.6,4.4,3.6],[6.2,4.6,3.2],[-10.4,0,3.4,1],[12.4,-1,3.4,1]],
  barriers:[[-3,21.4],[3,21.4]],tents:[[-7,-6.4,5.4,3.2,2.4],[11.5,-6.6,5.2,3.2,2.4]],boxes:[[-12,-12.6]],crates:[[8.6,-1.6]],lamps:[[14.6,-4],[-12.6,13]],
  teams:[[[-6,11.2],[6.5,11.4],[-.6,7.6],[-11.6,9.6],[12.2,12]],[[-5.6,2.8],[6.2,3],[2,-1.7],[-2.4,-4.4],[-8.4,1]]],
  tasks:[{kind:'radio',at:[[-12.6,3.6,Math.PI/2],[.4,-11],[13.2,-10.4]]},{kind:'charge',at:[[15.4,4]],time:4,fuse:10}]}

const work = (id, x, z, more) => ({id,name:'Avenue '+id,x,z,yaw:0,watch:[],bags:[],barriers:[],tents:[],crates:[],lamps:[],stack:false,w:10,d:10,...more})
// What stands across the street at each block, a gap in the middle of it.
export const FIRST = {x:3150,z:87.8}, SECOND = {x:1514,z:88}
// The tank's lane, and how wide it is kept.
export const LANE = {z:-223.4,wide:4.6}
export const WORKS = [
  work('one',FIRST.x,FIRST.z,{w:60,d:32,walls:[[0,-9.2,10.6,1],[0,9,10.6,1]],bags:[[24,6.4,3.6,1],[-9,6.2,3.4,1],[-14,-5.6,3.4,1]],barriers:[[4.6,-12],[4.6,11.6]]}),
  work('two',SECOND.x,SECOND.z,{w:50,d:32,walls:[[0,-9.7,11.6,1],[0,8.6,9.6,1]],bags:[[16,6.4,3.6,1],[17,-7,3.4,1],[-16,-6.4,3.4,1]]}),
  // Along the wide street, first on one side of the lane, then on the other:
  // nowhere more than some ten metres to the next.
  work('wide',-190,-227,{w:320,d:34,
    walls:[-128,-113,-100,-84,-68,-44,-30,-18,-7,16,30,44,58,90,104,118,132].map(x => [x,-4,4.6,1]),
    bags:[-120,-106,-60,-38,-24,10,24,38,52,84,98,112,126].map(x => [x,7.1,2.2,1])})
]
// What gives to TNT alone, or is driven round (../breaks.js).
export const BREAKS = [
  {id:'chan-1',kind:'block',x:FIRST.x,z:FIRST.z,yaw:Math.PI/2,w:7.2,d:1.3,h:1.4,y:FLOOR,done:'Đường đã thông'},
  {id:'chan-2',kind:'block',x:SECOND.x,z:SECOND.z,yaw:Math.PI/2,w:7.4,d:1.3,h:1.4,y:FLOOR,done:'Đường đã thông'}
]
// The first tank there is (../tank.js).
export const TANK = {id:'xe-7',x:-236,z:LANE.z,y:FLOOR,yaw:Math.PI/2,path:[[-86,LANE.z],[-300,LANE.z]],beats:['xe-7']}
