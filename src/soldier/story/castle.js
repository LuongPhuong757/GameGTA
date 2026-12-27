// The Swiss corner as the story uses it: the village, the roofed bridge and
// the castle on the water (../../island/sights/swiss.js). In the castle: its
// own measure, u east and v south of its middle, and `y` over the street.
const X = 4490, Z = -300, STREET = -19.2, FLOOR = .54
export const castle = (u, v, y = FLOOR) => [X+u,Z+v,STREET+y]
export const place = (x, z, y = 0) => [x,z,STREET+y]

// Where the ground goes up and down and no car comes (../ground.js).
export const HILLS = [[4078,-484,4166,-226],[4166,-478,X+46,-262]]

const work = (id, x, z, y, more) => ({id,name:'Thụy Sĩ '+id,x,z,y,yaw:0,watch:[],barriers:[],tents:[],crates:[],lamps:[],bags:[],stack:false,...more})
export const WORKS = [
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
// east side, where men stand (`bar`, ../patrol.js), and by the western yard,
// through a wall that gives to TNT.
export const BREAKS = [{id:'crack',kind:'wall',x:X-12.75,z:Z+8.75,yaw:0,w:3.6,d:.7,h:4.6,y:STREET+FLOOR,done:'Tường nứt đã đổ, lối vào sân trong mở'}]
export const PASS = {name:'pass',n:3,shields:1,at:castle(8,6),away:castle(9,-5)}
// Where marksmen stand on the castle's walls, over which court: `high` over
// the street, `yaw` the way they look. All in the city's measure.
export const WALLS = [
  {court:'north',x:X-10,z:Z-26,high:15.6,yaw:0},
  {court:'south',x:X-2,z:Z+25.9,high:13.1,yaw:Math.PI}
]
// The balcony of the keep over the southern court.
export const BALCONY = {x:X-4,y:STREET+4.4,z:Z+11,yaw:0,door:Z+9.3}
