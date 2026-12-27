// The coral island as the story uses it (../../coast/isle/layout.js): in the
// island's own measure, u along the river and v across it toward Manhattan;
// the enemy's two small camps, the prison between them, and what they have
// put up on the beach. Its sand lies a metre and a half under the street.
import {JETTY,PLACE,SHORE,WALK,WATER,TOP,DECK,world} from '../../coast/isle/layout.js'
import {COVE,brink,world as shore} from '../../coast/shore/layout.js'

const STREET = -19.2, SAND = WATER+TOP-STREET, BOARDS = WATER+DECK-STREET
// [x, z, y] of a point of the island's, on its level middle.
export const isle = (u, v, y = STREET+SAND) => [...world(u,v),y]

// The ground there: the sand and the boards over it, none higher than this.
export const HILLS = (() => {
  const all = [...SHORE,...WALK,[JETTY.u-JETTY.head[0]/2,JETTY.to+6],[JETTY.u+JETTY.head[0]/2,JETTY.to+6]].map(([u,v]) => world(u,v)), xs = all.map(p => p[0]), zs = all.map(p => p[1])
  return [[Math.min(...xs)-16,Math.min(...zs)-16,Math.max(...xs)+16,Math.max(...zs)+16,WATER+DECK+.15]]
})()

const at = (u, v) => { const [x,z] = world(u,v); return {x,z} }
// Two camps, taken in either order: the first has the card that opens the
// prison, the second the radios by which help is called.
export const CAMPS = [
  {id:'n',letter:'D',name:'Trại Dừa',after:3,...at(-70,-6),y:SAND,yaw:PLACE.yaw+Math.PI/2,men:0,held:10,drawn:90,r:9,gate:[0,8],w:20,d:17,mid:[0,-.4],flag:[1.4,-3.3,5.4,.85],
    walls:[[-9.4,-2,6,1],[9.6,-3,5,1]],
    bags:[[-5.6,4.8,4.8],[5.6,4.8,4.8],[-9.4,3.6,3,1],[9.6,2.8,3.6,1],[0,-.1,2.5],[-4.6,.4,2.4]],
    barriers:[[-3.2,7],[3.2,7]],tents:[[-5.6,-5.2,5,3.2,2.4]],crates:[[7.2,-6.4]],lamps:[[8.4,-.6]],
    teams:[[[-4.6,3.2],[4.8,3.2],[-1.8,2.6]],[[2,-1.7],[-2.2,-2.4]]],
    tasks:[{kind:'card',guard:3},{kind:'console',at:[[-1,-4.6]],time:3}]},
  {id:'s',letter:'S',name:'Trại Sóng',after:3,...at(76,-8),y:SAND,yaw:PLACE.yaw-Math.PI/2,men:0,held:10,drawn:90,r:9,gate:[0,8],w:20,d:17,mid:[0,-.4],flag:[1.4,-3.3,5.4,.85],
    walls:[[-9.6,-3,5,1],[0,-8,8]],
    bags:[[-5.4,4.6,4.8],[5.6,4.8,4.8],[9.4,1.4,4.2,1],[-9.6,3,3.6,1],[0,-.1,2.5],[7.2,.4,2.4]],
    barriers:[[-3.2,7],[3.2,7]],tents:[[-5.4,-4.6,5,3.2,2.4]],crates:[[-7.6,.6]],lamps:[[-8.2,-6.6]],
    teams:[[[-4.4,3],[4.8,3.2],[1.8,2.6]],[[2,-1.7],[-2.2,-1.6]]],
    tasks:[{kind:'radio',at:[[8.2,-4.6,-Math.PI/2],[-.8,-5.6]]}]}
]

const work = (id, u, v, more) => ({id,name:'Đảo '+id,...at(u,v),y:SAND,yaw:PLACE.yaw,bare:true,watch:[],bags:[],barriers:[],tents:[],crates:[],lamps:[],stack:false,...more})
export const WORKS = [
  // Down the jetty, on one side and the other, to come up it from box to box.
  work('jetty',JETTY.u,76,{y:BOARDS,w:5,d:70,bags:[[-.75,24,1.7],[.75,14,1.7],[-.75,4,1.7],[.75,-6,1.7],[-.75,-16,1.7],[.75,-26,1.7]]}),
  // Where it meets the sand; and a way round by the beach on either side.
  work('landing',JETTY.u,20,{w:60,d:28,stack:true,bags:[[-7,5,4.2],[7,5,4.2],[-16,3,4.2,1],[17,2,4.2,1],[0,-5,4.2],[-24,6,4.2],[26,-2,4.2],[-9.6,12.4,4.2],[6.4,12.4,4.2]],crates:[[-10,-5.6],[12,-4],[-20,-3]]}),
  // The prison: three containers about a yard, its front all bars.
  work('left',-.3,-18.4,{yaw:PLACE.yaw+Math.PI/2,w:7,d:3,boxes:[[0,0]]}),work('right',8.3,-18.4,{yaw:PLACE.yaw+Math.PI/2,w:7,d:3,boxes:[[0,0]]}),
  work('cells',4,-16,{bare:false,w:26,d:22,boxes:[[0,-6.7]],bags:[[-10,2,4.2,1],[10,1,4.2,1],[-5.4,7.4,4.2],[5.6,7.6,4.2],[-10.4,-7,4.2]],crates:[[9.6,-6.4]],lamps:[[-7.8,2.6],[7.8,2.6]]}),
  // Round the measuring station.
  work('station',-22,14,{w:24,d:18,bags:[[-7,-4,4.2,1],[6,-5,4.2],[2,7,4.2]],crates:[[8,3]]})
]
// The yard's front, which the card opens; and what gives to TNT.
export const BREAKS = [
  {id:'cage',kind:'door',...at(4,-15.6),yaw:PLACE.yaw,w:6.1,d:.14,h:2.4,y:STREET+SAND,done:'Cổng nhà giam đã mở'},
  {id:'station',kind:'store',...at(-22,14),yaw:PLACE.yaw,w:5.2,d:2.8,h:2.7,y:STREET+SAND,done:'Trạm đo giả đã nổ'}
]

// Pebble Cove, from which he crosses: where he stands, and the two boats that
// lie there, bows to the river. Two, so that a whole squad has room.
const out = brink(COVE,14)+(STREET-WATER)/COVE.fall
const cove = (u, v) => shore(COVE,u,v)
export const START = {position:[...(([x,z]) => [x,STREET+.05,z])(cove(14,2))],yaw:COVE.yaw+Math.PI,pitch:.04}
export const BOATMAN = [...cove(8,6),STREET]
export const BOATS = [10,18].map(u => { const [x,z] = cove(u,out+7); return {x,z,yaw:COVE.yaw,kind:'boat'} })
// Off the end of the long quay between there and the island.
export const POINT = [-2612,-1326,-22]
// The jetty's head, where boats always lie: those who fall on the beach come
// back to it, never out on the water with no boat.
export const HEAD = {position:[...(([x,z]) => [x,STREET+BOARDS+.03,z])(world(JETTY.u,JETTY.to))],yaw:PLACE.yaw,pitch:.04}

// Who watches the beach (stealth.js), by teams: two up at the jetty's foot
// and one who walks before them; two more along the sand to the west.
export const WATCH = [
  {men:[{beat:[[11,30],[30,30]]},{beat:[[20,14]],yaw:0},{beat:[[31,18],[38,30]]}]},
  {men:[{beat:[[-30,44],[-8,41]]},{beat:[[-26,24],[-12,22]]}]}
].map(t => ({men:t.men.map(m => ({...m,yaw:PLACE.yaw+Math.PI+(m.yaw ?? 0),beat:m.beat.map(([u,v]) => world(u,v))}))}))
