// The marina on the river as the story uses it (../../coast/shore/marina.js):
// a post of the enemy's own in its yard, what they have put up on the quay,
// and what is to be blown up there. All of it is on the level of the street.
import {furnish} from '../rooms/plans.js'

const FLOOR = -19.2
export const quay = (x, z, y = FLOOR) => [x,z,y]

// The stores of the port, on the open yard before the tall house, its front to
// the west, where the road comes in: a
// post of this chapter alone, taken like the first (../posts.js, `after`:
// how many of the city's are the squad's before it).
export const PORT = {id:'m',letter:'K',name:'Kho cảng',after:2,x:118,z:-1922,yaw:-Math.PI/2,men:4,r:11,gate:[0,15],w:30,d:26,mid:[0,1],flag:[1.4,-3.3,7.4,1.15],
  walls:[[-9,11,9],[9,11,9]],
  bags:[[-6.4,4.4,5],[6.6,4.4,5],[0,-.1,2.5],[-12,.6,4.2,1],[12.4,1,4.2,1]],
  barriers:[[-3.4,8],[3.4,8]],tents:[[-6.4,-5.4,5.4,3.2,2.4],[10,-6.6,5.2,3.2,2.4]],boxes:[[-12.4,-6.4]],crates:[[8.6,-1.6]],lamps:[[13.4,-3.6],[-13.4,8.6]],
  teams:[[[-6.2,7],[5.8,6.8],[-1.8,2.6]],[[3,1.4],[-4.4,-.4],[2,-1.7]]],
  tasks:[{kind:'card',guard:5},{kind:'console',at:[[-1,-4.4]],time:3}]}

// The boathouse, on the open flags west of the way in, between the road and
// the palms: a house to be walked into like the city's (../rooms/plans.js).
// The two boatmen are held in it.
export const BOATHOUSE = furnish({plan:'boathouse',box:[-39,-1933,-13,-1914]})

const work = (id, x, z, more) => ({id,name:'Port '+id,x,z,yaw:0,watch:[],bags:[],barriers:[],tents:[],crates:[],lamps:[],stack:false,...more})
export const WORKS = [
  // On the empty side of the quay, before the boathouse.
  work('west',0,-1950,{w:40,d:34,bags:[[-6,7,4.2],[7,-7,4.2],[17,2,4.2,1]],crates:[[-7,-6]]}),
  // Before the ship, with ammunition: where he waits for the fuse.
  // About the open ground before the jetty, to duck behind.
  work('jetty',78,-1964,{w:40,d:34,bags:[[-9,1,4.2],[8,3,4.2],[0,9,4.2],[-3,-8,4.2],[12,-7,4.2,1],[-15,-6,4.2,1]]}),
  work('edge',46,-1974,{w:30,d:16,stack:true,bags:[[0,-3,4.2],[-9,1,4.2,1],[10,2,4.2,1]]})
]
// What gives to TNT alone (../breaks.js).
export const BREAKS = [
  {id:'ammo',kind:'store',x:147,z:-1984,yaw:0,w:5.6,d:2.6,h:2.6,y:FLOOR,done:'Kho đạn đã nổ'},
  {id:'oil',kind:'fuel',x:20,z:-1926,yaw:0,w:6,d:3.6,h:2.6,y:FLOOR,done:'Bồn xăng đã nổ'},
  {id:'aerial',kind:'jammer',x:74,z:-1948,yaw:0,w:5.4,d:2.4,h:4.2,y:FLOOR,done:'Xe liên lạc đã hỏng'},
  {id:'ship',kind:'ship',x:38,z:-1997,yaw:0,w:26,d:7,h:7,y:-22,done:'Tàu tiếp tế đang chìm'},
  {id:'pier',kind:'gate',x:78,z:-1990.6,yaw:0,w:4.4,d:.3,h:2.7,y:FLOOR,done:'Cổng cầu tàu đã mở'}
]

// Where he waits for the squad there, and his boxes of rounds (ken.js); and the
// way he leaves by, along the water.
export const KEN = {first:quay(78,-1974),yaw:Math.PI,exit:[128,-1968],boxes:[[70,-1973.5],[87,-1972],[80,-1959],[66,-1962]]}

// The ways an enemy speedboat takes out of the harbour (../quarry.js), its
// moorings' mouth first: down along the west shore and its piers and back by
// the middle of the river; out and round to the west beach and round again;
// and over the river to the far side. For the first three fifths of each no one
// catches her, some eighty seconds; all of them end in sight of the west beach
// or the harbour, where the story goes on.
export const RUNS = [
  [[118,-2080],[112,-2130],[96,-2200],[-40,-2290],[-300,-2230],[-540,-2130],[-760,-2170],[-990,-2150],[-1190,-2230],[-1290,-2390],[-1230,-2560],[-1040,-2640],[-800,-2600],[-590,-2480],[-400,-2360],[-190,-2330],[0,-2420],[130,-2560],[60,-2700],[-140,-2740],[-340,-2660]],
  [[118,-2080],[112,-2130],[90,-2220],[-60,-2410],[-320,-2480],[-540,-2380],[-690,-2220],[-890,-2170],[-1080,-2260],[-1150,-2440],[-1060,-2620],[-860,-2720],[-620,-2730],[-390,-2690],[-180,-2600],[20,-2480],[220,-2420],[330,-2540],[250,-2690],[60,-2770],[-150,-2770]],
  [[118,-2080],[112,-2130],[100,-2210],[40,-2430],[-110,-2650],[-360,-2770],[-640,-2790],[-900,-2720],[-1090,-2570],[-1140,-2380],[-1010,-2230],[-800,-2210],[-590,-2290],[-410,-2420],[-210,-2510],[10,-2520],[210,-2450],[340,-2320],[480,-2400],[470,-2580],[300,-2680]]
]
