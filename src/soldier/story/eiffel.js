// The Eiffel Tower as the story uses it: its own measure, u east and v south
// of the tower's middle (../../island/sights/eiffel.js); what the enemy has
// put up on its lawn and between its feet, on the pattern of the posts
// (../posts.js); and the way up. In the shaft under the first platform hang
// two floors of the enemy's, with stairs from one to the next; from the
// first platform a goods lift goes up the east side to the second, and
// stairs the west side. All of that is counted here, plain boxes; what it
// looks like is in climb.js.
import {ZONES} from '../../island/sights/zones.js'

// The tower's middle, as in sights/eiffel.js: said again, not to load the
// drawing of it with the soldier. How high its floors are: the street, the
// two hung in the shaft, the first platform, the roofs of its halls, and
// the second platform.
const S = -19.2
export const TOWER = {x:-556,z:1277}
export const LEVEL = {street:S,a:S+24.8,b:S+50.4,one:S+76,roof:S+82,two:S+148.625}
export const tower = (u, v, y = S) => [TOWER.x+u,TOWER.z+v,y]

// The whole of its ground: where men may walk at any height, and on which
// floors (../ground.js).
const ring = ZONES.eiffel, along = k => ring.filter((_,i) => i%2 === k)
export const HILLS = [[Math.min(...along(0))+1,Math.min(...along(1))+1,Math.max(...along(0))-1,Math.max(...along(1))-1,[LEVEL.a,LEVEL.b,LEVEL.one,LEVEL.two]]]

// ---- the way up -----------------------------------------------------------
// Everything of it, {x, y: its middle, z, w, h, d, slope, tag, look}: `look`
// is what climb.js draws there: 'floor', 'stair', 'post', 'bar', 'fence', or
// nothing. A rail holds a man back, but no round and no look.
const RUN = 12, LAND = 2.4, LANE = 2.6, WIDE = 2*LANE+.4, EDGE = 1.05
const box = (u, v, y, w, d, h, more) => ({x:TOWER.x+u,y:y+h/2,z:TOWER.z+v,w,h,d,yaw:0,tag:'post',...more})
const floor = (u0, v0, u1, v1, y, h = .3) => box((u0+u1)/2,(v0+v1)/2,y-h,u1-u0,v1-v0,h,{look:'floor'})
const rail = (u0, v0, u1, v1, y, look = 'bar') => box((u0+u1)/2,(v0+v1)/2,y-.05,Math.max(.1,Math.abs(u1-u0)),Math.max(.1,Math.abs(v1-v0)),EDGE+.05,{tag:'rail',camera:false,look})
/* Stairs in two lanes from `u`, the first flight in the one `first` (0 the
   western), from the end `from` (1 south, -1 north) at y0 up to y1. Each
   landing reaches over both lanes. */
function stairs({u, from, first = 0, y0, y1, flights}) {
  const list = [], rise = (y1-y0)/flights
  for (let k = 0; k < flights; k++) {
    const dir = k%2 ? from : -from, lane = (k+first)%2, a = u+lane*(LANE+.4), low = y0+k*rise, mid = low+rise/2
    list.push({x:TOWER.x+a+LANE/2,y:mid-.125,z:TOWER.z,w:LANE,h:.25,d:RUN,yaw:0,slope:dir*rise/RUN,tag:'building',look:'stair'})
    // Its two sides, in lengths, each as high as the flight is there.
    for (let n = 0; n < 6; n++) for (const x of [a+.05,a+LANE-.05]) {
      const v = dir*(-RUN/2+(n+.5)*RUN/6), at = low+n*rise/6
      list.push(box(x,v,at,.1,RUN/6,rise/6+EDGE,{tag:'rail',camera:false,look:null}))
    }
    list.push({...box(a+LANE/2,0,low,LANE,RUN,rise,{tag:'none',look:'hand',slope:dir*rise/RUN}),y:mid+EDGE})
    // The landing it comes to, and the rails about it; the last is open to
    // the side (by whoever adds the floor there).
    const y = low+rise, v0 = dir > 0 ? RUN/2 : -RUN/2-LAND, v1 = v0+LAND, end = dir > 0 ? v1-.05 : v0+.05
    list.push(floor(u,v0,u+WIDE,v1,y,.25),rail(u,end,u+WIDE,end,y))
    if (k < flights-1) list.push(rail(u+.05,v0,u+.05,v1,y),rail(u+WIDE-.05,v0,u+WIDE-.05,v1,y))
  }
  return list
}
const E = 14.4, W = -14.9-WIDE
const SHAFT = [
  // From the ground to the first floor, by the east; its foot is to the south.
  ...stairs({u:E,from:1,first:1,y0:S,y1:LEVEL.a,flights:3}),
  rail(E+WIDE-.05,-8.4,E+WIDE-.05,-6,LEVEL.a),
  // The first floor, all across; and up from it by the west.
  floor(-14.9,-15,E,15,LEVEL.a,.4),
  rail(-14.9,-14.95,E,-14.95,LEVEL.a),rail(-14.9,14.95,E,14.95,LEVEL.a),rail(E-.05,-15,E-.05,-8.4,LEVEL.a),rail(E-.05,-6,E-.05,15,LEVEL.a),rail(-14.85,-15,-14.85,6,LEVEL.a),rail(-14.85,8.4,-14.85,15,LEVEL.a),
  floor(W,6,-14.9,8.4,LEVEL.a,.25),rail(W+.05,6,W+.05,8.4,LEVEL.a),rail(W,8.35,-14.9,8.35,LEVEL.a),
  ...stairs({u:W,from:1,y0:LEVEL.a,y1:LEVEL.b,flights:3}),
  rail(W+.05,-8.4,W+.05,-6,LEVEL.b),
  // The second, over its northern half: whoever stands at its edge looks
  // down on the rest of the first.
  floor(-14.9,-17,E,-2,LEVEL.b,.4),
  rail(-14.9,-16.95,E,-16.95,LEVEL.b),rail(-14.9,-2.05,E,-2.05,LEVEL.b),rail(E-.05,-17,E-.05,-8.4,LEVEL.b),rail(E-.05,-6,E-.05,-2,LEVEL.b),rail(-14.85,-17,-14.85,-8.4,LEVEL.b),rail(-14.85,-6,-14.85,-2,LEVEL.b),
  floor(E,-8.4,E+WIDE,-6,LEVEL.b,.25),rail(E+WIDE-.05,-8.4,E+WIDE-.05,-6,LEVEL.b),rail(E,-8.35,E+WIDE,-8.35,LEVEL.b),
  // And by the east again to the first platform.
  ...stairs({u:E,from:-1,y0:LEVEL.b,y1:LEVEL.one,flights:3}),
  floor(E+WIDE,6,21.6,8.4,LEVEL.one,.25),rail(E+.05,6,E+.05,8.4,LEVEL.one),rail(E+WIDE,8.35,21.4,8.35,LEVEL.one),rail(E+WIDE,6.05,21.4,6.05,LEVEL.one),
  // What it all hangs from and stands on.
  ...[E,W].flatMap(u => [-8.5,8.5].flatMap(v => [0,WIDE].map(k => box(u+k,v,S,.3,.3,LEVEL.one-S,{look:'post'})))),
  // Fences at the foot of the stairs, with the gate between (BREAKS).
  box(E+2.7,3.4,S,.12,5.2,2.8,{look:'fence'}),box(E+WIDE+.02,3.4,S,.12,5.2,2.8,{look:'fence'})
]
// The first platform: rails round it and round the shaft, which is open to
// the last stairs; and stairs up to the roofs of its halls, east and west.
const R1 = 45.35, R0 = 21.35, ROOF = LEVEL.roof
const FIRST = [
  ...[-R1,R1].flatMap(k => [rail(-R1,k,R1,k,LEVEL.one,null),rail(k,-R1,k,R1,LEVEL.one,null)]),
  rail(-R0,-R0,R0,-R0,LEVEL.one),rail(-R0,R0,R0,R0,LEVEL.one),rail(-R0,-R0,-R0,R0,LEVEL.one),rail(R0,-R0,R0,6,LEVEL.one),rail(R0,8.4,R0,R0,LEVEL.one),
  ...[1,-1].flatMap(s => [
    {x:TOWER.x+s*25.3,y:LEVEL.one+3-.125,z:TOWER.z-s*9.8,w:2.2,h:.25,d:8.4,yaw:0,slope:s*6/8.4,tag:'building',look:'stair'},
    floor(Math.min(s*24.2,s*26.6),Math.min(-s*5.6,-s*3.2),Math.max(s*24.2,s*26.6),Math.max(-s*5.6,-s*3.2),ROOF,.25),
    rail(s*24.25,-s*5.6,s*24.25,-s*3.2,ROOF),rail(s*24.2,-s*3.25,s*26.4,-s*3.25,ROOF)])
]
// The stairs up the west side, from the roof of the hall there, with a
// balcony half way where men can stand.
export const WEST = {u:-32.2,flights:8,balcony:LEVEL.roof+(LEVEL.two-LEVEL.roof)/2}
const CLIMB = [
  ...stairs({u:WEST.u,from:1,y0:ROOF,y1:LEVEL.two,flights:WEST.flights}).filter(o => !(o.tag === 'rail' && o.d < .2 && Math.abs(o.y-o.h/2+.05-WEST.balcony) < .1 && o.z > TOWER.z)),
  floor(WEST.u-1,8.4,-26,14,WEST.balcony,.3),rail(WEST.u-1,13.95,-26,13.95,WEST.balcony),rail(WEST.u-.95,8.4,WEST.u-.95,14,WEST.balcony),rail(-26.05,8.4,-26.05,14,WEST.balcony),
  floor(-26.6,6,-25.8,8.4,LEVEL.two,.25),rail(WEST.u+.05,6,WEST.u+.05,8.4,LEVEL.two),
  ...[0,WIDE].flatMap(k => [-8.5,8.5].map(v => box(WEST.u+k,v,ROOF,.26,.26,LEVEL.two-ROOF+1,{look:'post'})))
]
// The lift: where it goes up and down, and its four posts.
export const LIFT = {w:4.8,low:ROOF+.16,high:LEVEL.two,pace:3.3,x:TOWER.x+29,z:TOWER.z}
const HOIST = [-1,1].flatMap(a => [-1,1].map(b => box(29+a*2.55,b*2.6,ROOF,.26,.26,LEVEL.two-ROOF+5,{look:'post'})))
const R2 = 25.75
const SECOND = [
  rail(-R2,-R2,R2,-R2,LEVEL.two,null),rail(-R2,R2,R2,R2,LEVEL.two,null),
  floor(R2-.2,-2.3,26.6,2.3,LEVEL.two,.25),
  rail(R2,-R2,R2,-8.4,LEVEL.two,null),rail(R2,-5,R2,-2.3,LEVEL.two,null),rail(R2,2.3,R2,5,LEVEL.two,null),rail(R2,8.4,R2,R2,LEVEL.two,null),
  // A basket out over the edge at each side of the lift, its floor a grating:
  // whoever stands there sees and shoots down through it, and is seen.
  ...[-6.7,6.7].flatMap(v => [{...floor(25.8,v-1.7,28.7,v+1.7,LEVEL.two,.12),camera:false,look:'grate'},rail(28.65,v-1.7,28.65,v+1.7,LEVEL.two),rail(25.8,v-1.65,28.7,v-1.65,LEVEL.two),rail(25.8,v+1.65,28.7,v+1.65,LEVEL.two)]),rail(-R2,-R2,-R2,6,LEVEL.two,null),rail(-R2,8.4,-R2,R2,LEVEL.two,null)
]
export const FRAME = [...SHAFT,...FIRST,...CLIMB,...HOIST,...SECOND]
// For the city's list (../index.js).
export const SOLIDS = FRAME.filter(o => o.tag !== 'none').map(({look, ...o}) => o)

// From floor to floor: where each way up begins, by where it is held to be
// (`on`: within these, u0, v0, u1, v1), and where it ends. For the arrow
// (climb.js); of the two from the first platform the chapter takes one.
const way = (from, to, foot, end, on, more) => ({from,to,foot:tower(...foot),end:tower(...end),on,...more})
export const WAYS = [
  way(LEVEL.street,LEVEL.a,[18.7,8.6,S],[12,-7.2,LEVEL.a],[E-.5,-9,E+WIDE+.5,8.4]),
  way(LEVEL.a,LEVEL.b,[-17.7,7.2,LEVEL.a],[-12.6,-7.2,LEVEL.b],[W-.5,-9,-14.4,9]),
  way(LEVEL.b,LEVEL.one,[17.2,-7.2,LEVEL.b],[23.4,7.2,LEVEL.one],[E-.1,-9,21.6,9]),
  way(LEVEL.one,LEVEL.roof,[25.3,-15.2,LEVEL.one],[28,-4.4,LEVEL.roof],[24,-14.4,26.8,-3],{by:'lift'}),
  way(LEVEL.roof,LEVEL.two,[29,0,LEVEL.roof],[23,0,LEVEL.two],[26.6,-2.4,31.4,2.4],{by:'lift'}),
  way(LEVEL.one,LEVEL.roof,[-25.3,15.2,LEVEL.one],[-28,4.4,LEVEL.roof],[-26.8,3,-24,14.4],{by:'stairs'}),
  way(LEVEL.roof,LEVEL.two,[-30.9,7.6,LEVEL.roof],[-23.4,7.2,LEVEL.two],[WEST.u-1,-9,-25.8,14],{by:'stairs'})
]

// ---- what the enemy has put up --------------------------------------------
const work = (id, u, v, more) => ({id,name:'Eiffel '+id,x:TOWER.x+u,z:TOWER.z+v,yaw:0,watch:[],bags:[],barriers:[],tents:[],crates:[],lamps:[],stack:false,...more})
const aloft = (id, y, more) => work(id,0,0,{y:y-S,bare:true,w:54,d:y === LEVEL.one ? 92 : 54,...more})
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
  // Ammunition, by the stairs.
  work('stores',25,3,{w:12,d:10,stack:true}),
  // On the two floors in the shaft: cover for those who hold them, and for
  // whoever comes up the stairs.
  aloft('a',LEVEL.a,{bags:[[8.4,-9.4,3.2,1],[3,-2.6,3.6],[-5,-8.6,3.6,1],[-3.6,4,3.6],[5.6,7.6,3.2,1],[-9.6,9.6,3.2],[-9.8,-1.4,3,1]],crates:[[10.4,11.6],[-11,-12]],lamps:[[-12.6,-4.6],[11.8,2.4]]}),
  aloft('b',LEVEL.b,{bags:[[-8.6,-8.4,3.2,1],[-3,-12.6,3.4],[-2.4,-5.4,3.2],[5.4,-10,3.4,1],[9,-4.4,3]],crates:[[-10.4,-14.4]],lamps:[[2,-15.6]]}),
  // Round the first platform.
  aloft('one-e',LEVEL.one,{bags:[[23.4,19.2,2.6],[18,-26,3.6],[19.6,-38.6,3.4],[17.6,27,3.6],[19.6,39,3.4]],crates:[[21,-33.6],[20.6,34.6]],lamps:[[16.4,-24.4],[16.4,24.4],[23.6,-19.4]]}),
  aloft('one-w',LEVEL.one,{bags:[[-18,-26,3.6],[-18,27,3.6],[-10,-23.8,2.4,1],[8,-23.8,2.4,1],[-8,23.8,2.4,1],[10,23.8,2.4,1],[-23.6,9,2.6],[-23.6,-14,2.6],[-6,-42.6,2.6,1],[7,42.8,2.6,1]],crates:[[-22,-39.4],[-22,39.4]],lamps:[[-16.4,-24.4],[-16.4,24.4],[-23.4,-19.4]]}),
  // And the second, where he comes at the last: a bay on each side of the
  // hall in the middle, and a tower in three of them.
  aloft('two-e',LEVEL.two,{bags:[[19.4,-5.4,3.4,1],[19.4,5.6,3.4,1],[13.4,0,3.2,1]],crates:[[23.4,-8.2]],lamps:[[12.4,-8.4],[12.4,8.4]]}),
  aloft('two-n',LEVEL.two,{bags:[[-5.4,-13.8,3.4],[4.6,-17.6,3.4],[-7,-20,2.8,1]],towers:[[7,-22.2]],crates:[[-8.6,-24]],lamps:[[-9,-11.4]]}),
  aloft('two-s',LEVEL.two,{bags:[[5.4,13.8,3.4],[-4.6,17.6,3.4],[7.4,20,2.8,1]],towers:[[-7,22.2]],crates:[[8.6,24]],lamps:[[9,11.4]]}),
  aloft('two-w',LEVEL.two,{bags:[[-13.4,-3.4,3.2,1],[-16.4,3.6,3.4],[-20,-.6,3,1]],towers:[[-22.4,-6.8]],crates:[[-12,8.6]],lamps:[[-12.4,-8.6]]})
]
// What gives to TNT alone (../breaks.js): the other way in, for who wants it;
// and the gate of the stairs, which the card opens (climb.js).
export const BREAKS = [
  {id:'side',kind:'gate',x:TOWER.x+80,z:TOWER.z+28.5,yaw:Math.PI/2,w:4.4,d:.3,h:2.7,y:S,done:'Cổng phụ đã mở'},
  {id:'stairs',kind:'door',x:TOWER.x+E+WIDE-LANE/2,z:TOWER.z+5.9,yaw:0,w:2.7,d:.3,h:2.7,y:S,done:'Cầu thang đã mở'}
]
// Between the feet: two teams, the second with the commander who has the
// card for the stairs. No one is made well by standing in it.
export const CAMP = work('e',0,0,{letter:'E',name:'Trại dưới tháp',w:88,d:88,r:36,men:0,gate:[50,0],core:[25,12],flag:[37,2,8.8,1.4],
    bags:[[24,-6.4,4.2,1],[24.4,7.6,3.6,1],[-17,-14,4.2,1],[-17,14,4.2,1],[-3,-17,4.2],[8,-18,3.6],[-8,18,4.2],[7,17,4.2],[27,-16,4.2],[27,19,4.2,1],[-29,-13,4.2],[-14,29,4.2],[12,31,4.2],[-31,6,3.6,1],[2,-32,4.2]],
    walls:[[22,-25,6.4],[-25,-31,6.4,1],[23,29,6.4,1],[-29,14,5.2]],barriers:[[31,-6],[31,6.4],[-34,-2],[-6,-27],[6,38],[-6,38]],
    boxes:[[14,-37],[-14,-38],[14,24.4],[-37,10]],tents:[[-33,-32.6,5.8,3.4,2.5],[-33,-26.4,5.8,3.4,2.5]],
    towers:[[36,-35],[36,35]],crates:[[32,-28],[-20,33],[-27,-24]],
    lamps:[[22.6,-11],[22.6,15],[-23,-12],[-19.6,17],[0,-24],[2,26],[-28,-28.6],[34,-1]],mast:[-26,22,17],
  teams:[[[27,-12],[20,-20],[36,-35,1]],[[26,14],[29,26],[36,35,1]]],
  tasks:[{kind:'card',guard:3},{kind:'jammer',at:[[40.6,40.6],[40.6,-40.6]],time:2.5,limit:60,rush:{waves:1,size:4,shooters:2,skill:1.05}}]})

// ---- who stands where on the way up (climb.js) ----------------------------
// By the place they hold, and about which point they keep, [u, v, r]: [u, v,
// floor, what he looks at, kind], a kind being
// one of ../roles.js, 'plate' for one behind a shield, or 'high' for a
// marksman. The first `least` of them stand there for one player, all for four.
export const GUARDS = {
  a:{about:[0,0,8],least:5,men:[[7,-3,'a',[12,-7]],[-6.4,-10,'a',[12,-7]],[-3.4,2.4,'a',[12,-7],'plate'],[-8,13,'a',[12,-7]],[9.4,-3.4,'b',[10,8],'high'],[4.6,11,'a',[12,-7]],[-11.6,3,'a',[12,-7],'rush'],[-11,-3.4,'b',[-10,10],'high'],[-1,10,'a',[12,-7],'rush']]},
  b:{about:[0,-9.5,6],least:5,men:[[-5,-14.6,'b',[-14,-7]],[1,-4,'b',[-14,-7],'plate'],[7.4,-13,'b',[-14,-7]],[11,-10.4,'b',[-14,-7],'rush'],[-22.6,-2,'one',[-10,-8],'high'],[11.6,-4,'b',[-14,-7]],[3,-15,'b',[-14,-7]],[4,22.4,'one',[4,-6],'high']]},
  lift:{about:[20,0,7],least:8,men:[[27.4,6.7,'two',[29,0],'high'],[27.4,-6.7,'two',[29,0],'high'],[16.6,6.4,'two',[26,0],'plate'],[16.6,-6,'two',[26,0]],[22.6,9.4,'two',[26,0],'rush'],[11,-8,'two',[26,0]],[11,8,'two',[26,0]],[22.6,-9.4,'two',[26,0]],[12,-4,'two',[26,0]]]},
  west:{about:[-19,3,6],least:8,men:[[-28.4,12.6,'balcony',[-29,6],'plate'],[-31.6,12.8,'balcony',[-29,6]],[-17.6,6.6,'two',[-26,7]],[-15.4,-1,'two',[-26,7],'rush'],[-22,1.6,'two',[-26,7]],[-14,2.6,'two',[-26,7]],[-21,9.4,'two',[-26,7]],[-12,-4,'two',[-26,7]],[-24,-3,'two',[-26,7]]]}
}
// Khôi's places on the second platform: where he is first seen, the towers he
// shoots from (how high their floor is: ../posts.js), and the last of it.
export const STANDS = {first:tower(-13,-6.4,LEVEL.two),perches:[tower(7,-22.2,LEVEL.two),tower(-7,22.2,LEVEL.two),tower(-22.4,-6.8,LEVEL.two)],high:4.37,last:tower(0,-14,LEVEL.two),away:tower(-23.6,7.2,LEVEL.two)}
// Where the bomb may be, and its sheet, one way or the other; where Vy is
// held; and what sends out the news, on the roof of the hall.
export const BOMBS = [{at:tower(1.6,20.6,LEVEL.two),sheet:tower(-16.4,-8,LEVEL.two)},{at:tower(-1.6,-21,LEVEL.two),sheet:tower(16.4,8.4,LEVEL.two)}]
export const CELLS = [tower(-19.6,-33.6,LEVEL.one),tower(-19.6,33.6,LEVEL.one)]
export const SENDER = tower(0,0,LEVEL.two+6.7)
// Where Vy is once she has come up, and who else may be there at the end;
// and the grating beyond the rail, from which one sees down to the lawn.
export const UP = tower(10.4,1.5,LEVEL.two), MET = tower(10.4,3.6,LEVEL.two), RAIL = tower(27.3,-6.7,LEVEL.two)
