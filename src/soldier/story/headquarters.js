// The general headquarters of chapter 9 and the four small bases round it,
// in blocks of the city whose houses are gone (../../island/clearings.js):
// each a post like the others (../posts.js), and nothing of theirs stands in
// the street. Said here in metres east and south of a base's own middle;
// `lay` turns that into the post's measure, whose front is z.
export const FLOOR = -19.2

const LISTS = ['bags','walls','slabs','barriers','tents','boxes','towers','crates','nets','lamps'], POINTS = ['mid','gate','core','flag','mast']
// `front`: 1 when it faces south, -1 north.
function lay({front = 1, x, z, ...site}) {
  const turn = ([u,v,...rest]) => [front*u || 0,front*v || 0,...rest], out = {x,z,yaw:front > 0 ? 0 : Math.PI,men:0,after:5,bags:[],barriers:[],tents:[],crates:[],lamps:[],...site}
  for (const k of LISTS) if (out[k]) out[k] = out[k].map(turn)
  for (const k of POINTS) if (out[k]) out[k] = turn(out[k])
  out.teams = out.teams.map(t => t.map(turn))
  out.tasks = (out.tasks ?? []).map(t => t.at ? {...t,at:t.at.map(turn)} : t)
  return out
}

/* The headquarters, over the whole of a square with a fountain: a yard open
   to the streets in the north and one behind concrete in
   the south, where the general's tent is. Into the second: the gate in the
   middle, opened at the console by it; a side gate in the west, which stands
   open once the power is gone; and TNT, at either of them or in the south.
   A team of six holds each yard, and one the fountain between them; each has
   a marksman on a tower while the radar runs. */
const [X,Z] = [-706,870]
export const hq = (u, v, y = FLOOR) => [X+u,Z+v,y]
export const HQ = lay({id:'h',letter:'H',name:'Tổng hành dinh',x:X,z:Z,front:-1,w:58,d:174,mid:[0,-55.5],r:16,gate:[0,-146],flag:[1.4,3.3,11,1.9],patch:11,mast:[8.4,19,17],
  slabs:[[-15.3,-44,25.4],[15.3,-44,25.4],[-28,-27.2,33.2,1],[-28,11.2,33.2,1],[28,-8,71.6,1],[-15.3,28,25.4],[15.3,28,25.4]],
  walls:[[-20,-136,12],[21,-136,12],[-27.6,-112,14,1],[27.6,-116,14,1],[-27.6,-66,10,1],[27.6,-74,10,1]],
  bags:[
    // The outer yard: a lane down the middle, and
    // cover on either side of it.
    [-7.6,-122,4],[7.6,-116,4],[-7.8,-104.6,3.6],[7.6,-100,4],[-7.6,-90,4],[7.6,-84,4],[-7.6,-74,4],[7.6,-69,4],
    [-21,-124,4],[-21.4,-100,4],[-21,-85,4],[-22,-73,3],[-21.4,-56,4],[21,-126,4],[22,-108,4],[21,-90,4],[21,-76,4],[22,-58,4],
    [-11.6,-58,4,1],[11.6,-54,4,1],
    // The inner one.
    [-6,-36,4],[6,-31,4],[0,-24.6,4],[-7,-16,4],[7,-12,4],[-7.4,-5.6,3.6],[7,-3,4],[-19.6,-38,4],[-21,-5,4],[-19.4,3.6,4,1],[20.6,-26,4],[21,3.6,4],[-8.6,9,3],[8.4,7.6,3],[-7,20.6,4],[0,23,3.6]],
  barriers:[[-4,-138],[4,-138],[-11.4,-133.4],[12,-132],[-5.4,-47.4],[5.4,-47.4]],
  boxes:[[-21.6,-115.4],[21.4,-82],[-22.6,-79.4],[21.6,-120.6],[-20.6,-14.6],[21.6,-10.8]],
  tents:[[0,13.4,8.4,4.6,3.2],[-20.6,-26,5.8,3.4,2.5],[-20.8,11.6,5.8,3.4,2.5],[21.4,-32,5.8,3.4,2.5],[21.4,11.8,5.8,3.4,2.5]],
  crates:[[21.6,-65],[-21.6,-91.6],[-22,20.4],[18.6,-37]],nets:[[-4.8,2.9,6.4,4.6]],
  towers:[[-8.4,-111],[22.4,-54.4],[-8.2,-21.6]],
  lamps:[[9.6,-128],[-9.6,-96],[9.6,-77],[-9.8,-49],[9.4,-39.6],[-9.6,-11],[9.4,2],[-9.4,15]],
  teams:[[[-7,-119.6],[7,-113.6],[-7.2,-102.2],[-21,-121.8],[21.4,-123.8],[-8.4,-111,1]],
    [[-7,-71.6],[7,-66.6],[-9.8,-58.4],[9.8,-53],[4.6,-46],[22.4,-54.4,1]],
    [[-7,-13.6],[7,-.8],[0,-22.2],[-21,-2.8],[2.4,8.2],[-8.2,-21.6,1]]],
  // The first is passed over once there is another way in (nine-scene.js).
  tasks:[{kind:'console',at:[[9.6,-45]],time:3,ask:'Mở cổng trong ở bảng điều khiển'},{kind:'card',guard:16}]})
// The street the tank goes up and down while the bases round about are fought for.
export const PATROL = [[-672,708],[-748,708]]
// The table in the general's tent with his orders on it, and their key (nine.js).
export const DESK = hq(-2.6,8.2), KEYS = hq(15.5,-2)
// The side of the tent towards it: what hangs there (nine-scene.js), so many in a row.
export const WALL = {x:X,y:FLOOR,z:Z+13.4-2.5,rows:4,row:10}
// What he has kept of that night: the names beside the caps, and by two tents
// across the yard, on a little table each, the sheet about the lamp and the
// book of what is sent to their widows. All on the paving between the two lawns:
// one does not walk up on those. `on`: where one stands to look; `at` and
// `yaw`: the thing (traces.js).
const kept = (id, kind, u, v, yaw, [du,dv]) => ({id,kind,at:hq(u,v),yaw,on:(p => [p[0],p[1],FLOOR])(hq(u+du,v+dv))})
export const KEPSAKES = [kept('mu-ten','names',-4.9,10.6,0,[0,-1.3]),kept('mu-den','lamp',9.7,-29,Math.PI/2,[-1.3,0]),kept('mu-tien','book',-10,-11.5,-Math.PI/2,[1.3,0])]
// By the corner of the tent, its face to the yard: what all they broadcast runs through (nine.js).
export const MIC = hq(5.2,9.2)
// The drain that comes up inside the inner yard, behind the general's tent;
// where those who come along wait, by who they are; where all gather before
// the north gate; the street west of it, by the side gate; and the avenue where
// the horns are, to draw off who hears them.
export const DRAIN = {hole:[X-37,Z+6],out:hq(-14.5,24.4)}
// All on the pavement at a corner, never on the crossing.
export const MEET = {brother:[-601,560.8],boatmen:[-735,564],folk:[-655,563.4],alone:[-601,560.8]}
export const CORNER = [-636,705], WEST = [X-35,Z-8], HORNS = [-668,624]

// The fuel store: broken once its tanks are blown up, or all its men are down.
const fuel = lay({id:'fuel',letter:'X',name:'Kho xăng',ask:'Đặt TNT ở bồn xăng hoặc hạ hết lính',x:-783,z:636,w:42,d:58,mid:[0,-6],r:11,gate:[0,24.5],flag:[1.4,-3.3,7.4,1.15],patch:8,
  walls:[[-12,20,14],[12,20,14],[-19,8,12,1],[-19,-20,14,1],[19,4,12,1],[19,-21,14,1],[-11,-33.4,13],[11.6,-33.4,12]],
  bags:[[0,-.1,2.5],[-8,12,4],[8,11,4],[-8.6,2.6,4],[12.4,3,4],[-13,-8,4],[12.6,-9,4],[0,-9,3],[-7,-25,4],[8,-26,4]],
  barriers:[[-3.4,16],[3.4,16]],tents:[[-14,-14.4,5.2,3.2,2.4]],boxes:[[14,-15.4],[-13.6,-28.6]],crates:[[14.4,-2.4],[-14.6,7]],towers:[],nets:[[14,-20,6,4.6]],
  lamps:[[16.6,14],[-16.6,14],[6.6,-10.6],[-6.6,-10.6],[14.4,-28],[-6.6,-30]],
  teams:[[[-8,9.8],[8,8.8],[-8.6,.4],[12.4,.8]],[[-9.4,-10.2],[9.4,-11.2],[-7,-22.8],[8,-23.8]]]})
// The radio: its three sets stand apart, each behind something, and are to be
// shot or blown up. Whoever is still about then no longer matters.
const radar = lay({id:'radar',letter:'R',name:'Đài liên lạc',x:-704,z:484,w:38,d:62,mid:[0,-9],r:11,gate:[0,23.5],flag:[1.4,-3.3,7.4,1.15],patch:8,
  walls:[[-11,18.6,12],[11,18.6,12],[-18.4,6,12,1],[18.4,4,12,1],[-18.4,-22,14,1],[18.4,-24,14,1],[-9,-39,14],[10.6,-39,12]],
  bags:[[0,-.1,2.5],[-7.4,11.4,4],[7.4,10,4],[-8.6,1.4,4],[11.6,1.6,4],[-10,-9.4,4],[9.4,-9,4],[-8,-24,4],[8,-25,4],[0,-32,4]],
  barriers:[[-3.4,15],[3.4,15]],tents:[[-13,-31.4,5.2,3.2,2.4]],boxes:[[0,-17],[-13.4,-14.4],[13.6,-14],[13,-33.6]],crates:[[14,7],[-14.4,6.4]],
  towers:[[-13.4,-4.6],[13.4,-20.4]],lamps:[[15.4,13.6],[-15.4,13.6],[5,-13],[-5,-13],[5.6,-36],[-6,-28]],
  teams:[[[-7.4,9],[7.4,7.6],[-8.6,-1],[-13.4,-4.6,1]],[[9.4,-11.4],[-8,-21.6],[8,-22.6],[13.4,-20.4,1]]],
  tasks:[{kind:'radio',at:[[-13.4,-17.2,Math.PI],[14,-10.8],[4.4,-34.4,Math.PI]],ask:'Bắn phá máy liên lạc'}]})
// The power house: three breakers, one by each transformer.
const power = lay({id:'power',letter:'Đ',name:'Trạm điện',x:-952,z:990,w:42,d:58,mid:[0,-6],r:11,gate:[0,24.5],flag:[1.4,-3.3,7.4,1.15],patch:8,
  walls:[[-12,20,14],[12,20,14],[-20,6,12,1],[-20,-22,14,1],[20,8,12,1],[20,-18,14,1],[-11.6,-33.4,12],[11,-33.4,13]],
  bags:[[0,-.1,2.5],[-7.6,12.4,4],[8.4,12,4],[-8,3.6,4],[11.6,4.4,4],[-9,-7.4,4],[9,-8.4,4],[-9.4,-19.4,4],[7.6,-20.4,4],[0,-27,4]],
  barriers:[[-3.4,16],[3.4,16]],tents:[[13.6,-27.6,5.2,3.2,2.4]],boxes:[[-14,-12],[13.6,-13],[0,-14.6],[-13.6,-27]],crates:[[-14.4,8]],towers:[[14.4,-3.4]],
  lamps:[[16.4,14],[-16.4,14],[6,-11.4],[-6,-17.6],[7.6,-30],[-7.6,-30.4]],mast:[-15.6,1.4,15],
  teams:[[[-7.6,10],[8.4,9.6],[-8,1.2],[14.4,-3.4,1]],[[-9,-9.8],[9,-10.8],[-9.4,-21.8],[7.6,-22.8]]],
  tasks:[{kind:'breaker',at:[[-17.6,-14.6,Math.PI/2],[16.4,-15.6],[2,-17]],time:3}]})
// The barracks, under the trees of a park: the most men of the four, and
// their arms are what is to go: a charge set at the store, and away from it.
const barracks = lay({id:'barracks',letter:'L',name:'Doanh trại',x:-548,z:803,front:-1,w:48,d:62,mid:[0,-10],r:11,gate:[0,-43],flag:[1.4,3.3,8.4,1.3],patch:8,men:12,
  walls:[[-13,-37,13],[12.4,-37,12],[-23,-24,14,1],[22,-24,14,1],[-23,7,10,1],[22,6,12,1]],
  bags:[[0,.1,2.5],[-7,-30,4],[8.5,-30,4],[-12,-20,4],[12.4,-19,4],[0,-21,4],[-9.5,-8,4],[9.4,-7.4,4],[-12,4,4],[11,4.4,4],[0,17.4,4]],
  barriers:[[-3.4,-34],[3.4,-35]],tents:[[-16.6,-14.4,5.2,3.2,2.4],[17,-30.4,5.2,3.2,2.4],[-17,-2.4,5.2,3.2,2.4],[17.4,-4,5.2,3.2,2.4]],boxes:[[-14,14.4],[12.6,13.6]],crates:[[-18.6,-31]],towers:[],
  lamps:[[6,-37],[-6,-37],[-10.4,-24.6],[9.6,-13],[-8.2,-14],[7.4,-1.6],[-9,8],[17,9]],
  teams:[[[-7,-27.6],[8.5,-27.6],[-12,-17.6],[0,-18.7]],[[12.4,-16.6],[-9.5,-5.6],[9.4,-5],[5.4,-3]],[[-12,6.4],[11,6.8],[-7,2.4],[1.6,3.6]]],
  tasks:[{kind:'charge',at:[[-17,9.4]],time:4,fuse:10}]})
export const OUTPOSTS = [fuel,radar,barracks,power]

// What gives to TNT (../breaks.js). `depot` is the fuel store's; the gates
// are the headquarters', and stand open once their names are in `broken`.
export const BREAKS = [
  {id:'depot',kind:'fuel',x:-783,z:618,yaw:0,w:9,d:6,h:3.4,y:FLOOR,done:'Kho xăng đã nổ'},
  {id:'inner',kind:'gate',x:X,z:Z-44,yaw:0,w:5.2,d:.3,h:3,y:FLOOR,done:'Cổng trong đã mở'},
  {id:'side',kind:'gate',x:X-28,z:Z-8,yaw:Math.PI/2,w:5.2,d:.3,h:3,y:FLOOR,done:'Cổng bên đã mở'},
  {id:'south',kind:'gate',x:X,z:Z+28,yaw:0,w:5.2,d:.3,h:3,y:FLOOR,done:'Cổng nam đã mở'}
]
