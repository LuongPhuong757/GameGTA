// The Eiffel Tower as the story uses it: its own measure, u east and v south
// of the tower's middle (../../island/sights/eiffel.js); and what the enemy
// has put up on its lawn and between its feet, on the pattern of the posts
// (../posts.js). The camp between its feet is a post like the others, taken
// by cutting the four jammers at the feet, all in one round (../tasks.js). All of it is fought at the foot:
// no stair leads up, and the legs are for climbing hands only.
import {ZONES} from '../../island/sights/zones.js'

// The tower's middle, as in sights/eiffel.js: said again, not to load the
// drawing of it with the soldier.
export const TOWER = {x:-556,z:1277}
export const tower = (u, v, y = -19.2) => [TOWER.x+u,TOWER.z+v,y]

// The whole of its ground: where men may walk at any height (../ground.js).
const ring = ZONES.eiffel, along = k => ring.filter((_,i) => i%2 === k)
export const HILLS = [[Math.min(...along(0))+1,Math.min(...along(1))+1,Math.max(...along(0))-1,Math.max(...along(1))-1]]

const work = (id, u, v, more) => ({id,name:'Eiffel '+id,x:TOWER.x+u,z:TOWER.z+v,yaw:0,watch:[],bags:[],barriers:[],tents:[],crates:[],lamps:[],stack:false,...more})
// Containers end to end from north to south, none quite in line.
const row = (id, u, v, at) => work(id,u,v,{yaw:Math.PI/2,w:36,d:4,boxes:at.map((a,k) => [-a,k%2 ? .14 : -.06])})
export const WORKS = [
  // Half way along the lawn, where he comes in from the avenue.
  work('lawn',196,0,{w:44,d:44,stack:true,
    bags:[[10,-9,4.2,1],[11,9.5,4.2,1],[-3,1.8,4.2,1],[-12,-10,4.2,1],[-13,11,4.2,1]],barriers:[[18,-3],[18,3.4],[3,-15],[3,16]],
    crates:[[-6,-14]],lamps:[[-8,3],[6,-13]]}),
  // Cover all the way: from the avenue to there, and on to the feet; some of
  // it aside, for letting a patrol go by.
  work('avenue',238,0,{w:36,d:30,bags:[[12,-5,4.2,1],[2,5,4.2,1],[-9,-4,4.2,1],[4,-13,4.2]],barriers:[[-4,11]]}),
  work('mid',142,0,{w:80,d:50,
    bags:[[32,-5,4.2,1],[23,6,4.2,1],[14,-5,4.2,1],[4,6,4.2,1],[-6,-5,4.2,1],[-15,6,4.2,1],[-24,-5,4.2,1],[-34,5,4.2,1],[19,-19,4.2],[8,20,4.2],[-10,-20,4.2],[-21,19,4.2]],
    barriers:[[28,18],[-1,-18]],lamps:[[18,0],[-10,0]]}),
  // From foot to foot on this side stands a row of containers, open in the
  // middle, and shut by a gate (BREAKS) towards the southern foot.
  row('north',80,-25.5,[0,1,2,3,4,5].map(k => -14.5+5.8*k)),
  row('south',80,25.6,[-14.55,-8.6,-2.55,8.35,14.4]),
  // Behind each of the two ways in, from cover to cover as far as the camp.
  work('inner',62,0,{w:36,d:24,bags:[[10,-5,4.2,1],[2,5,4.2,1],[-6,-4,4.2,1],[-14,5,4.2,1]],boxes:[[5,14],[-8,16.4]]}),
  work('flank',62,30,{w:36,d:20,bags:[[11,-1,4.2,1],[3,4,4.2,1],[-5,-2,4.2,1],[-13,3.4,3.6,1]],crates:[[8,6]],lamps:[[13,3.6]]}),
  // The way in between the eastern feet.
  work('gate',94,0,{w:26,d:46,
    walls:[[0,-15,14,1],[0,15,14,1]],bags:[[-3,-3.4,4.2,1],[-6,5.4,4.2,1]],barriers:[[7,-6.4],[7,6.6]],crates:[[-4,-19]],lamps:[[2,-9],[2,9],[-9.4,24.4]]}),
  // Ammunition, by the basin.
  work('stores',25,3,{w:12,d:10,stack:true})
]
// What gives to TNT alone (../breaks.js): the other way in, for who wants it.
export const BREAKS = [{id:'side',kind:'gate',x:TOWER.x+80,z:TOWER.z+28.5,yaw:Math.PI/2,w:4.4,d:.3,h:2.7,y:-19.2,done:'Cổng phụ đã mở'}]
// Between the feet: cover all round the basin, and the three towers from
// which a marksman sees over it. No one is made well by standing in it.
export const CAMP = work('e',0,0,{letter:'E',name:'Trại dưới tháp',w:88,d:88,r:36,men:0,gate:[50,0],core:[16,2],flag:[37,2,8.8,1.4],
    bags:[[17,-2,4.2,1],[17,7,3.6,1],[-17,-5,4.2,1],[-17,9,4.2,1],[-3,-17,4.2],[8,-18,3.6],[-8,18,4.2],[7,17,4.2],[27,-16,4.2],[27,19,4.2,1],[-29,-13,4.2],[-14,29,4.2],[12,31,4.2],[-31,6,3.6,1],[2,-32,4.2]],
    walls:[[22,-25,6.4],[-25,-31,6.4,1],[23,29,6.4,1],[-29,14,5.2]],barriers:[[31,-6],[31,6.4],[-34,-2],[-6,-27],[6,38],[-6,38]],
    boxes:[[14,-37],[-14,-38],[14,24.4],[-37,10]],tents:[[-33,-32.6,5.8,3.4,2.5],[-33,-26.4,5.8,3.4,2.5]],
    towers:[[36,-35],[36,35],[-36,35]],crates:[[32,-28],[-20,33],[-27,-24]],
    lamps:[[21,-11],[21,13],[-21,-12],[-19.6,17],[0,-24],[2,26],[-28,-28.6],[34,-1]],mast:[-26,22,17],
  teams:[[[24.5,-13],[20,-20],[36,-35,1]],[[24,14],[29,26],[36,35,1]],[[-18,27],[-23,18],[-36,35,1]],[[-20,-15],[-31,-9],[-15,-25]]],
  tasks:[{kind:'jammer',at:[[40.6,-40.6],[40.6,40.6],[-40.6,40.6],[-40.6,-40.6]],time:2.5,limit:75,rush:{waves:1,size:6,shields:1,shooters:3,skill:1.1}}]})
// Khôi's places: where he is first seen, the towers he shoots from (how high
// their floor is: ../posts.js), and where he comes down at the last.
export const STANDS = {first:tower(-31,-7),perches:[tower(36,-35),tower(-36,35),tower(36,35)],high:4.37,last:tower(0,-28)}
