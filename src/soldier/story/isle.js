// The coral island as the story uses it (../../coast/isle/layout.js): in the
// island's own measure, u along the river and v across it toward Manhattan;
// the prison in the middle and a guardhouse at either end, all of them rooms
// behind concrete, and what the enemy has put up on the beach. Its sand lies
// a metre and a half under the street.
import {JETTY,PLACE,SHORE,WALK,WATER,TOP,DECK,world} from '../../coast/isle/layout.js'

const STREET = -19.2, SAND = WATER+TOP-STREET, BOARDS = WATER+DECK-STREET
// [x, z, y] of a point of the island's, on its level middle.
export const isle = (u, v, y = STREET+SAND) => [...world(u,v),y]

// The ground there: the sand and the boards over it, none higher than this.
export const HILLS = (() => {
  const all = [...SHORE,...WALK,[JETTY.u-JETTY.head[0]/2,JETTY.to+6],[JETTY.u+JETTY.head[0]/2,JETTY.to+6]].map(([u,v]) => world(u,v)), xs = all.map(p => p[0]), zs = all.map(p => p[1])
  return [[Math.min(...xs)-16,Math.min(...zs)-16,Math.max(...xs)+16,Math.max(...zs)+16,WATER+DECK+.15]]
})()

// ---- the houses ----------------------------------------------------------------
// Walls higher than a man and no roof over them: the sun, and what is thrown,
// come in from above. A doorway is wide enough for the men to find.
const DOOR = 2.8
// A wall along x at z, or along z at x, from here to there, a doorway about
// each of `gaps`: slabs as posts.js has them.
function wall(side, on, from, to, ...gaps) {
  const out = []
  for (const g of [...gaps.sort((a,b) => a-b),Infinity]) {
    const end = Math.min(to,g-DOOR/2)
    if (end > from) out.push(side === 'x' ? [(from+end)/2,on,end-from] : [on,(from+end)/2,end-from,1])
    from = g+DOOR/2
  }
  return out
}
// Its measure from the middle, on its own ground, x along its front, z out of
// it; `rooms`: [id, x0, z0, x1, z1], and in `men` where they stand in each,
// the first two for one player alone; `ways`:
// the doors from outside, [x, z, 1 along z] (locks.js); `mirror`: the other way round.
const PRISON = {
  id:'prison',name:'Nhà giam',u:4,v:-17,X:16,Z:10.5,
  slabs:[...wall('x',10.5,-16.25,16.25,0),...wall('x',-10.5,-16.25,16.25,12),...wall('z',-16,-10.25,10.25,6.6),...wall('z',16,-10.25,10.25,3.4),
    ...wall('x',0,-15.75,15.75,-13.4,2.8,10.6),...wall('z',-5.4,-10.25,-.25,-7.4),...wall('z',-5.4,.25,10.25,3.2),...wall('z',5.4,-10.25,-.25,-3.2),...wall('z',5.4,.25,10.25,7.6)],
  walls:[[0,5,3.4],[10.8,4.8,3.2],[.2,-5.6,3.2],[-10.6,4.6,3]],bags:[[11,-5.4,2.8,1],[-14.2,9.2,2.6],[2.2,8.6,2.4,1]],crates:[[14,8.8],[-3.8,-1.8],[14.2,-1.8]],
  lamps:[[-15,1.2],[4.6,.9],[15.2,9.6],[-6.2,-9.7],[4.6,-9.7],[6.2,-.9]],nets:[[-10.7,2.6,6.4,4.6],[10.7,-7.6,6.4,4.6]],
  ways:[[0,10.5],[-16,6.6,1],[16,3.4,1],[12,-10.5]],
  rooms:[['r1',-16,0,-5.4,10.5],['r2',-5.4,0,5.4,10.5],['r3',5.4,0,16,10.5],['r4',-16,-10.5,-5.4,0],['r5',-5.4,-10.5,5.4,0],['r6',5.4,-10.5,16,0]],
  men:{r1:[[-14.4,2],[-7,8.6],[-10.6,6.4]],r2:[[-4,1.6],[3.8,1.8],[-3.6,8.8]],r3:[[14.4,1.4],[7,1.6],[7.2,4.6]],r4:[[-7,-2]],r5:[[-3.8,-4.2],[3.8,-8.8],[3.6,-1.6]],r6:[[7,-9],[14.4,-5],[7.2,-1.6]]}
}
const GUARDHOUSE = {X:11,Z:8,
  slabs:[...wall('x',8,-11.25,11.25,-6.4),...wall('x',-8,-11.25,11.25,-7),...wall('z',-11,-7.75,7.75),...wall('z',11,-7.75,7.75,5),
    ...wall('x',0,-10.75,10.75,-3,8.4),...wall('z',0,-7.75,-.25,-5.6),...wall('z',0,.25,7.75,5.8)],
  walls:[[-6.6,3.4,3],[5.8,3,3]],bags:[[-4.6,-4.4,2.6,1],[3.6,6.8,2.2]],crates:[[-9.4,-2],[9.4,.98]],
  lamps:[[-10.2,.8],[10.2,7.2],[-10.2,-7.2],[10.2,-7.2]],nets:[[-7.4,-5,5,4.4]],
  ways:[[-6.4,8],[11,5,1],[-7,-8]],
  rooms:[['1',-11,0,0,8],['2',0,0,11,8],['3',-11,-8,0,0],['4',0,-8,11,0]],
  men:{1:[[-9.6,1.4],[-1.6,1.6],[-9.4,6.4]],2:[[9.4,2.8],[1.6,1.4],[2,4.8]],3:[[-9.6,-4.6],[-1.6,-1.6],[-2.4,-6]],4:[[1.8,-1.8]]}
}
const turned = (h, id, more) => {
  const s = more.mirror ? -1 : 1, flip = list => list.map(([x,...rest]) => [x*s,...rest])
  return {...h,id,...more,slabs:flip(h.slabs),walls:flip(h.walls),bags:flip(h.bags),crates:flip(h.crates),lamps:flip(h.lamps),nets:flip(h.nets),ways:flip(h.ways),
    rooms:h.rooms.map(([k,a,b,c,d]) => [id+k,Math.min(a*s,c*s),b,Math.max(a*s,c*s),d]),men:Object.fromEntries(Object.entries(h.men).map(([k,m]) => [id+k,flip(m)]))}
}
// Told on the map: x, z and yaw as a post has them, so that `out` (posts.js)
// finds a point of theirs.
export const HOUSES = [PRISON,turned(GUARDHOUSE,'w',{name:'Nhà phía tây',u:-70,v:-6}),turned(GUARDHOUSE,'e',{name:'Nhà phía đông',u:76,v:-8,mirror:true})]
  .map(h => { const [x,z] = world(h.u,h.v); return {...h,x,z,yaw:PLACE.yaw,y:SAND} })
export const PRISON_ROOMS = HOUSES[0].rooms.map(r => r[0]), WEST = HOUSES[1].rooms.map(r => r[0]), EAST = HOUSES[2].rooms.map(r => r[0])
const inHouse = (h, x, z) => isle(h.u+x,h.v+z)
// Before the prison's side door; the bomb in its cell, and those shut in with
// it; the other bomb by the measuring station; who is held at either end.
export const GATE = inHouse(HOUSES[0],0,15), CELL = inHouse(HOUSES[0],-10.6,-5.6), CAPTIVES = inHouse(HOUSES[0],-13.6,-8.6), STATION = isle(-22,17.6)
// The one of them who holds the door for the rest: where he sits with them, and
// beside that door, on the side of the measuring station; and where the others run to.
export const MAN = [CAPTIVES[0]+1.3,CAPTIVES[1]+.5,CAPTIVES[2]], DOORWAY = inHouse(HOUSES[0],-17.4,4.2), BEACH = isle(3,28)
// The flood sirens, each on its post with a crank: on the beach by the landing,
// to the west past the measuring station, and behind the prison. All three are
// heard from the prison; RUNOFF is the way of those who believe them: down to
// the jetty, and out to its head.
export const SIRENS = [['coi-1',46,26,-20.76],['coi-2',-48,30,-20.7],['coi-3',9,-42,-20.85]].map(([id,u,v,y]) => ({id,on:isle(u,v,y)}))
// Before the front door of either guardhouse, where their guards stand.
export const PORCH = {w:inHouse(HOUSES[1],-6.4,12.6),e:inHouse(HOUSES[2],6.4,12.6)}
export const HELD = {w:inHouse(HOUSES[1],7.4,-5.6),e:inHouse(HOUSES[2],-7.4,-5.6)}

const work = (id, u, v, more) => { const [x,z] = world(u,v); return {id,name:'Đảo '+id,x,z,y:SAND,yaw:PLACE.yaw,bare:true,watch:[],bags:[],barriers:[],tents:[],crates:[],lamps:[],stack:false,...more} }
// Where they set out from: steel boxes sunk to their lids in the river, a
// dozen boat lengths off the reef.
const RAFT = [20,306], TOPS = -21.05
export const WORKS = [
  ...HOUSES.map(({id,u,v,X,Z,slabs,walls,bags,crates,lamps,nets}) => work(id,u,v,{bare:false,w:2*X+2,d:2*Z+2,slabs,walls,bags,crates,lamps,nets})),
  work('raft',...RAFT,{y:TOPS-2.59-STREET,w:7,d:11,boxes:[[0,-3.7],[0,-1.23],[0,1.24],[0,3.71]]}),
  // Down the jetty, on one side and the other, to come up it from box to box.
  work('jetty',JETTY.u,76,{y:BOARDS,w:5,d:70,bags:[[-1.05,24,1.2],[1.05,14,1.2],[-1.05,4,1.2],[1.05,-6,1.2],[-1.05,-16,1.2],[1.05,-26,1.2]]}),
  // Where it meets the sand; and a way round by the beach on either side.
  work('landing',JETTY.u,20,{w:60,d:28,stack:true,bags:[[-7,5,4.2],[7,5,4.2],[-16,3,4.2,1],[17,2,4.2,1],[0,-5,4.2],[-24,6,4.2],[26,-2,4.2],[-9.6,12.4,4.2],[6.4,12.4,4.2]],crates:[[-10,-5.6],[12,-4],[-20,-3]]}),
  // Round the measuring station.
  work('station',-22,14,{w:24,d:18,bags:[[-7,-4,4.2,1],[6,-5,4.2],[2,7.6,4.2]],crates:[[8,3]]}),
  // Up the beach at either end, and along the bar to where a boat is hidden.
  work('west',-92,22,{w:26,d:20,bags:[[-4,-3,4.2],[6,-6,4.2,1],[4,3,3.4]],crates:[[9,-1]]}),
  work('east',92,18,{w:26,d:20,bags:[[-7,-3,4.2],[3,-6,4.2,1],[-2,4,3.4]],crates:[[-10,1]]}),
  work('bar',-160,28,{w:60,d:50,bags:[[18,-8,3.4,1],[2,0,3.4,1],[-14,12,3.4,1],[-34,24,3.4,1]]})
]
// The hut from which the false readings go out: it goes up if its bomb does.
export const BREAKS = [{id:'station',kind:'store',...(([x,z]) => ({x,z}))(world(-22,14)),yaw:PLACE.yaw,w:5.2,d:2.8,h:2.7,y:STREET+SAND,done:'Trạm đo đã nổ'}]

const boat = (u, v, yaw = 0) => { const [x,z] = world(u,v); return {x,z,yaw:PLACE.yaw+yaw,kind:'boat'} }
export const START = {position:(([x,z,y]) => [x,y+.05,z])(isle(RAFT[0]-1.6,RAFT[1]+2.6,TOPS)),yaw:PLACE.yaw,pitch:.04}
// Somebody's small boat, adrift a little way off, with nobody in it.
export const ADRIFT = (([x,z]) => ({x,z,y:-22.2,yaw:PLACE.yaw+.7}))(world(RAFT[0]+15,RAFT[1]-17))
export const BOATMAN = isle(RAFT[0]+1.6,RAFT[1]-1.4,TOPS)
// Two by the raft, so that a whole squad has room; and two behind the bar.
export const HIDDEN = isle(-229,64,-21.7)
export const BOATS = [boat(RAFT[0]-5.8,RAFT[1]-1,Math.PI),boat(RAFT[0]+5.8,RAFT[1]-1,Math.PI),boat(-217,75,-Math.PI/2),boat(-238,79,-Math.PI/2)]
// The jetty's head, where boats always lie: whoever falls on the way in comes
// back to it, never out on the water with no boat.
export const HEAD = {position:(([x,z,y]) => [x,y+.03,z])(isle(JETTY.u,JETTY.to,STREET+BOARDS)),yaw:PLACE.yaw,pitch:.04}
// The three ways in, by the dice.
export const LANDINGS = [isle(20,33),isle(-94,29,-21.05),isle(92,28,-21.1)]
export const SEA = isle(-330,140,-22), PIER = isle(JETTY.u,JETTY.to-4,STREET+BOARDS)
export const RUNOFF = [isle(20,33),PIER]

// Who watches each of them (stealth.js), by teams, `at`: which landing; one
// more where the boat full of people went up in chapter 3. Two are about on
// either side of the prison, from wherever he comes, if the ledger of chapter 4
// burnt: they know that it was looked for.
export const WATCH = [
  {at:0,men:[{beat:[[11,30],[30,30]]},{beat:[[20,14]],yaw:0},{beat:[[31,18],[38,30]]}]},
  {at:0,spare:true,men:[{beat:[[-30,44],[-8,41]]},{beat:[[-26,24],[-12,22]]}]},
  {at:0,when:{barge:'lost'},men:[{beat:[[48,20],[60,20]]},{beat:[[54,14]],yaw:-.4}]},
  {at:1,men:[{beat:[[-88,18],[-104,16]]},{beat:[[-80,14]],yaw:-.8}]},
  {at:1,spare:true,men:[{beat:[[-46,24],[-32,26]]},{beat:[[-40,6],[-28,4]]}]},
  {at:1,when:{barge:'lost'},men:[{beat:[[-70,22],[-58,22]]},{beat:[[-64,14]],yaw:-.4}]},
  {at:2,men:[{beat:[[87,18],[101,18]]},{beat:[[78,16]],yaw:.8}]},
  {at:2,spare:true,men:[{beat:[[52,14],[40,10]]},{beat:[[44,-4],[34,-8]]}]},
  {at:2,when:{barge:'lost'},men:[{beat:[[62,26],[72,26]]},{beat:[[64,18]],yaw:.4}]},
  {when:{book:'lost'},men:[{beat:[[-26,8],[-26,-10]]},{beat:[[-34,-6],[-26,-6]]}]},
  {when:{book:'lost'},men:[{beat:[[28,10],[28,-6]]},{beat:[[28,2],[38,2]]}]}
].map(t => ({...t,men:t.men.map(m => ({...m,yaw:PLACE.yaw+Math.PI+(m.yaw ?? 0),beat:m.beat.map(([u,v]) => world(u,v))}))}))

// The ways the island's captain takes in his boat (../quarry.js), from the
// lee of the east end: once round the whole of the island and off to the
// north, or down along its back, round and off again. For the first three
// fifths of each no one catches him.
export const RUNS = [
  [[96,150],[60,215],[-40,290],[-190,340],[-370,320],[-500,210],[-530,50],[-460,-110],[-310,-230],[-120,-290],[90,-290],[290,-230],[410,-100],[430,70],[350,220],[200,330],[10,410],[-190,460],[-400,460],[-600,400],[-780,300]],
  [[96,150],[124,225],[110,320],[20,420],[-140,480],[-330,480],[-500,400],[-600,250],[-590,70],[-480,-90],[-320,-220],[-120,-300],[100,-310],[310,-240],[460,-110],[520,70],[480,250],[350,390],[170,480],[-30,560],[-240,600]]
].map(way => way.map(([u,v]) => world(u,v).map(Math.round)))
