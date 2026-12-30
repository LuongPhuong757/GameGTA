// What the enemy's traps (src/soldier/story/trap-zones.js) must leave alone,
// and the ways the squad usually comes: for tools/soldier/traps.mjs and
// test/soldier-traps.test.mjs. No part of the game.
import {chapterOf} from '../../src/soldier/story/chapters.js'
import {doors,lagoon,rooms} from '../../src/soldier/rooms/plans.js'
import {KEN,FOLK,BOATHOUSE} from '../../src/soldier/story/marina.js'
import {venice} from '../../src/soldier/story/venice.js'
import {HIDES,SETS,WAYS as OUT,kyoto} from '../../src/soldier/story/kyoto.js'
import {BEACH,DOORWAY,GATE,HOUSES,LANDINGS,PORCH,STATION,isle} from '../../src/soldier/story/isle.js'
import {CORNER,DEAL,FRONT,HIDDEN,NHAN,RINGS} from '../../src/soldier/story/dark.js'
import {CORNER as BEND,DRAIN,HORNS,MEET,WEST,hq} from '../../src/soldier/story/headquarters.js'
import {CELLS,LEVEL,tower} from '../../src/soldier/story/eiffel.js'

const flat = ([x,z]) => [x,z]
// Who is led, freed or let go, along which points: [{name, roll, way}].
export const LED = {
  2:[{name:'Lâm',way:[[356,146],[356,168],[356,209],[356,231],[367,246],[367,325],[367,340],[360,384]].map(p => flat(venice(...p)))}],
  3:[{name:'the six',way:FOLK.way}],
  4:HIDES.map((h,k) => ({name:'her brother',roll:['hide',k],way:[h.brother.from,...h.brother.by,flat(h.brother.stand),...h.brother.away]})),
  5:[{name:'the islanders',way:[flat(DOORWAY),flat(BEACH)]}]
}
// Where they may come back to, stand by, or go through a door: [x, z, how near].
const near = (r, ...list) => list.map(([x,z]) => [x,z,r])
const doorsOf = list => list.flatMap(r => doors(r).map(o => [r.box[0]+o.x,r.box[1]+o.z,4.5]))
const POINTS = {
  2:doorsOf(lagoon),
  3:[...doorsOf([BOATHOUSE]),...near(7,KEN.first),...near(6,...KEN.boxes)],
  4:[...near(5,...SETS.flatMap(s => [s.lane,s.on,s.sheet])),...near(6,...HIDES.map(h => h.ledger)),...near(6,...OUT.flatMap(w => [w.foot,w.bar]))],
  5:[...near(6,GATE,STATION,...LANDINGS,PORCH.w,PORCH.e),...HOUSES.flatMap(h => h.ways.map(([x,z]) => [...flat(isle(h.u+x,h.v+z)),4.2]))],
  8:[...near(5,CORNER,...RINGS.map(r => r.on)),...near(6,HIDDEN,DEAL),...near(5,FRONT),[...NHAN.centre.slice(0,2),NHAN.centre[2]]],
  9:[...near(6,...Object.values(MEET),BEND,WEST,HORNS,DRAIN.hole,DRAIN.out,hq(-14,-46.8)),...near(5,hq(9.6,-45))],
  10:near(6,...CELLS)
}
// All of that of one chapter, with the places of its beats: a squad that has
// fallen starts again where it stood when one of them began.
export function points(number) {
  const {beats,start} = chapterOf(number), on = beats.filter(b => b.on).map(b => [b.on[0],b.on[1],['use','solve'].includes(b.kind) ? 5 : 6.5]), back = beats.filter(b => b.back).map(b => [b.back.position[0],b.back.position[2],7])
  return [...on,...back,...start ? [[start[0],start[2],16]] : [],...POINTS[number] ?? []]
}

// How the squad usually comes through each stretch, where that is not simply
// from the one end of it to the other.
const V = (...list) => list.map(p => flat(venice(...p))), K = (...list) => list.map(p => flat(kyoto(...p))), I = (...list) => list.map(p => flat(isle(...p))), H = (x, z) => (...list) => list.map(([u,v]) => [x+u,z+v]), E = (...list) => list.map(([u,v]) => flat(tower(u,v)))
const fuel = H(-783,636), radar = H(-704,484), barracks = H(-548,803), power = H(-952,990), yard = H(-706,870)
export const COMES = {
  2:{mouth:V([430,40.3],[370,40.3]),market:V([356,66],[356,132])},
  3:{yard:[[92,-1905],[96,-1948]],stores:[[112,-1950],[143,-1975]],beach:[[-168,-1950],[-222,-1946]]},
  4:{west:K([204.5,200],[204.5,108]),east:K([247.5,200],[247.5,108]),pond:K([198,96],[104,62]),sand:K([198,106],[112,184]),dance:K([254,106],[320,158]),stair:K([262,214],[330,210],[394,208]),bamboo:K([278.4,118],[278.4,12])},
  5:{landing:I([20,38],[14,4]),'west-beach':I([-94,24],[-30,10]),'east-beach':I([90,24],[34,8]),round:I([-26,-2],[36,-2]),ends:I([-46,6],[62,2]),spit:I([-120,24],[-212,56])},
  6:{lane:[[4109.5,-250],[4109.5,-332]]},
  7:{square:[[2130,62],[2062,64]],lot:[[1080,20],[1030,20]],studio:[[-190.5,-200],[-190.5,-40]]},
  8:{doors:[[-190.5,-136],[-190.5,-72],[-190.5,-10]],park:[[-200,-30],[-236,30]],avenue:[[-232,-90],[-286,-108]],camp:[[-258,4],[-280,10]]},
  9:{fuel:fuel([-32,-6],[32,-8]),radar:radar([-30,-8],[30,-8]),barracks:barracks([-34,-8],[34,-8]),power:power([-32,-7],[32,-7]),yard:yard([0,-142],[0,-66]),inner:yard([0,-40],[4,0])},
  10:{lawn:E([190,0],[96,0]),feet:E([82,0],[42,8]),camp:E([44,-30],[-24,30]),'north-ring':[[-531,1284],[-531,1262],[-545,1252],[-566,1252]],'south-ring':[[-531,1284],[-531,1294],[-545,1301],[-566,1301]]}
}
// Which height the floor is they come by there, if not the street's.
export const FLOORS = {10:{'north-ring':LEVEL.one,'south-ring':LEVEL.one}}
