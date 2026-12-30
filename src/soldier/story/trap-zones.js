// What the enemy has laid on the way in each chapter (traps.js), by the
// stretch it lies on. A wire runs from post to post, `w` metres across the way:
// `yaw` 0 from west to east, PI/2 from north to south; its box hangs at the
// end that `side` says. Four kinds: 'mine', 'wire', 'bell', 'flash'.
//
// Of `spots` the dice leave `n` for one player; for two to five the rest of
// them come too, and then `more` (traps.js, `many`). `roll`: only when the
// dice have sent the squad that way; `till`: the place or the kind of the last
// beat it is minded in, for what would lie in the way of a chase or a flight.
// Both are said by name, never by a beat's number: beats come and go.
//
// None where the story sends people along that are led or freed, where the
// squad starts or comes back to, by a door or round a corner: what each spot
// must keep to is in tools/soldier/keep-off.mjs, and shown by
// tools/soldier/traps.mjs, which also finds a better spot for a bad one.
// None in chapter 1; the one at the mouth of Venice teaches them.
import {TRAPS as KEEP,castle as court} from './castle.js'
import {venice} from './venice.js'
import {kyoto} from './kyoto.js'
import {isle} from './isle.js'
import {LEVEL,tower} from './eiffel.js'
import {PLACE} from '../../coast/isle/layout.js'

const FLAG = -19.2, WALK = -19.07, SAND = -20.7, NS = Math.PI/2
const mine = ([x,z,y = WALK]) => ({kind:'mine',x,z,y,yaw:0})
const line = kind => ([x,z,y = WALK], yaw, w, side = 1) => ({kind,x,z,y,yaw,w,side})
const wire = line('wire'), bell = line('bell'), flash = line('flash')

// By the base's own middle, metres east and south (headquarters.js).
const from = (x, z) => (u, v) => [x+u,z+v,FLAG]
const fuel = from(-783,636), radar = from(-704,484), barracks = from(-548,803), power = from(-952,990), hq = from(-706,870)
const one = (u, v) => tower(u,v,LEVEL.one), sand = (u, v) => isle(u,v,SAND), I = PLACE.yaw

// Chapter 6 is where they come from: the same for one player as ever, and some
// besides for more; on the bridge each between two on one side, on the other.
const [,B1,B2,B3,B4,B5,B6,B7,B8] = KEEP.find(z => z.name === 'bridge').spots
const across = (a, b, s, make, ...rest) => make([(a.x+b.x)/2-Math.cos(a.yaw)*2.5*s,(a.z+b.z)/2+Math.sin(a.yaw)*2.5*s,a.y],a.yaw,...rest)
const lane = (dx, z) => [4109.5+dx,z,WALK], inner = (u, v) => court(u,v)
const more = {
  lane:[bell(lane(2,-269),0,6,-1),mine(lane(-2.4,-294)),flash(lane(1.8,-317),0,6,1)],
  bridge:[across(B1,B2,1,mine),across(B3,B4,-1,bell,2.7,1),across(B5,B6,1,mine),across(B7,B8,-1,flash,2.7,-1)],
  main:[mine(inner(8.6,-3.4)),bell(inner(9.6,1),0,4,1),mine(inner(11.4,5.4))]
}
const castle = KEEP.map(z => ({...z,more:more[z.name],till:{lane:'shore',bridge:'gate',main:'court'}[z.name],...z.name === 'main' && {roll:['way',1]}}))

export const ZONES = {
  2:[
    // The long straight lane from the bridge: seen from its other end.
    {name:'mouth',n:1,spots:[wire(venice(398,41.9),NS,2.7,1)]},
    {name:'market',n:2,spots:[bell(venice(357.6,78),0,2.7,1),wire(venice(354.4,116),0,2.7,-1),mine(venice(357.4,126))],more:[mine(venice(354.6,86))]}
  ],
  3:[
    {name:'yard',n:1,spots:[mine([99,-1933,FLAG]),wire([103,-1911,FLAG],0,4,1),bell([110,-1942,FLAG],NS,4,1)],more:[mine([124,-1943,FLAG])]},
    {name:'stores',n:2,spots:[mine([131,-1960,FLAG]),wire([138,-1967,FLAG],0,4,-1),bell([127,-1974,FLAG],NS,4,1)],more:[mine([134,-1977,FLAG]),wire([119,-1965,FLAG],NS,4,1)]},
    {name:'beach',n:2,spots:[mine([-178,-1957,FLAG]),wire([-180,-1942,FLAG],NS,4,1),mine([-206,-1968,FLAG]),bell([-214,-1941,FLAG],NS,4,-1)],more:[mine([-187,-1970,FLAG]),wire([-212,-1957,FLAG],NS,4,1)]}
  ],
  // By stealth: what matters here is the bell.
  4:[
    {name:'west',n:1,roll:['set',0],spots:[bell(kyoto(203.4,176),0,2.4,-1),bell(kyoto(205.6,130),0,2.4,1)],more:[flash(kyoto(203.4,118),0,2.4,-1)]},
    {name:'east',n:1,roll:['set',1],spots:[bell(kyoto(248.6,176),0,2.4,1),bell(kyoto(246.4,130),0,2.4,-1)],more:[flash(kyoto(248.6,118),0,2.4,1)]},
    {name:'pond',n:2,roll:['hide',0],spots:[bell(kyoto(176,72),NS,4,1),flash(kyoto(146,60),NS,4,-1),bell(kyoto(124,66),NS,4,1)],more:[mine(kyoto(136,44)),wire(kyoto(158,44),NS,4,1)]},
    {name:'sand',n:2,roll:['hide',1],spots:[bell(kyoto(158,142),NS,4,1),flash(kyoto(132,166),NS,4,-1),bell(kyoto(116,176),NS,4,1)],more:[mine(kyoto(144,176)),wire(kyoto(170,124),NS,4,1)]},
    {name:'dance',n:2,roll:['hide',2],spots:[bell(kyoto(274,132),NS,4,1),flash(kyoto(292,150),NS,4,-1),bell(kyoto(308,140),0,4,1)],more:[mine(kyoto(296,166)),wire(kyoto(284,118),NS,4,1)]},
    {name:'stair',n:2,roll:['out',0],spots:[wire(kyoto(306,212),NS,4,1),mine(kyoto(338,208)),wire(kyoto(366,211),NS,4,-1)],more:[mine(kyoto(386,206)),flash(kyoto(322,216),NS,4,1)]},
    {name:'bamboo',n:2,roll:['out',1],spots:[wire(kyoto(276.6,94),0,3.6,-1),mine(kyoto(280,70)),wire(kyoto(279.4,46),0,3.6,1)],more:[mine(kyoto(276,58)),flash(kyoto(276.6,30),0,3.6,-1)]}
  ],
  5:[
    {name:'landing',n:2,roll:['land',0],spots:[mine(sand(30,22)),wire(sand(38,16),I,4,1),mine(sand(17,10))],more:[flash(sand(28,8),I,4,-1),mine(sand(42,24))]},
    {name:'west-beach',n:2,roll:['land',1],spots:[mine(sand(-86,16)),wire(sand(-74,20),I+NS,4,1),mine(sand(-60,14))],more:[bell(sand(-50,18),I+NS,4,1),mine(sand(-98,14))]},
    {name:'east-beach',n:2,roll:['land',2],spots:[mine(sand(84,16)),wire(sand(70,20),I+NS,4,1),mine(sand(56,14))],more:[bell(sand(46,18),I+NS,4,1),mine(sand(98,14))]},
    // The ways round the prison, to its other doors.
    {name:'round',n:2,spots:[bell(sand(-22,-24),I,4,1),wire(sand(30,-17),I+NS,4,-1),mine(sand(6,-36)),flash(sand(22,-34),I,4,1)],more:[mine(sand(-12,-36)),wire(sand(34,-6),I,4,1)]},
    {name:'ends',n:2,spots:[wire(sand(-50,0),I+NS,4,1),mine(sand(-88,-20)),wire(sand(54,-2),I+NS,4,1),mine(sand(94,-22))],more:[flash(sand(-54,-14),I+NS,4,1),bell(sand(58,-16),I+NS,4,1)]},
    {name:'spit',n:2,roll:['off',0],spots:[mine(sand(-134,24)),wire(sand(-154,30),I+NS,4,1),bell(sand(-176,36),I+NS,4,-1),mine(sand(-196,46))],more:[mine(sand(-144,34)),flash(sand(-186,44),I+NS,4,1)]}
  ],
  6:castle,
  7:[
    {name:'square',n:2,spots:[wire([2120,44],NS,4,1),mine([2090,36]),bell([2064,56],0,4,1)],more:[mine([2100,84]),flash([2068,72],0,4,1)]},
    {name:'lot',n:2,spots:[wire([1072,30],0,4,1),mine([1030,30]),bell([1050,16],NS,4,1)],more:[mine([1066,18]),wire([1032,18],NS,4,-1)]},
    {name:'studio',n:3,till:'bang',spots:[mine([-190.5,-166]),wire([-190.5,-140],0,2.8,1),bell([-190.5,-78],0,2.8,-1),mine([-190,-52])],more:[flash([-190.5,-120],0,2.8,1),wire([-160,-24],NS,2.6,1)]}
  ],
  8:[
    {name:'doors',n:2,spots:[wire([-191,-112],0,2.6,-1),mine([-189,-74]),bell([-191,-45],0,2.6,-1)],more:[flash([-191,-20],0,2.6,-1)]},
    {name:'park',n:3,spots:[wire([-210,-14],NS,4,1),mine([-215,12]),bell([-238,-28],0,4,1),flash([-257,8],NS,4,-1),mine([-252,-22])],more:[mine([-222,-34]),wire([-214,28],NS,4,1),bell([-256,26],0,4,1)]},
    {name:'avenue',n:2,till:'truoc-tram',spots:[wire([-244,-103],NS,3,1),mine([-262,-112]),flash([-272,-104],NS,3,1)],more:[bell([-254,-112],NS,3,-1),mine([-279,-113])]},
    {name:'camp',n:2,spots:[mine([-272,6]),wire([-276,16],NS,4,1),bell([-270,-6],NS,4,1)],more:[mine([-266,14]),flash([-262,-8],NS,4,-1)]}
  ],
  9:[
    // By the gaps in the sides of each base; its gate is left clear.
    {name:'fuel',n:2,spots:[wire(fuel(-23,-6),NS,4.5,1),mine(fuel(22.5,-8)),bell(fuel(1,-38),0,4.5,1)],more:[mine(fuel(-22,0)),flash(fuel(23,-3),NS,4,1)]},
    {name:'radar',n:2,spots:[wire(radar(-22,-8),NS,4.5,-1),mine(radar(22,-10)),bell(radar(1.4,-44),0,4,1)],more:[mine(radar(-21.6,-2)),flash(radar(22.6,-5),NS,4,-1)]},
    {name:'barracks',n:2,spots:[wire(barracks(-27,-8),NS,4.5,1),mine(barracks(26,-8)),bell(barracks(-9,26),0,4.5,1)],more:[mine(barracks(8,26)),flash(barracks(26,-13),NS,4,1)]},
    {name:'power',n:1,spots:[wire(power(-24,-8),NS,4.5,1),mine(power(24,-6))],more:[bell(power(1,-38),0,4,1)]},
    // On either side of the outer yard; the lane down its middle has one.
    {name:'yard',n:3,spots:[wire(hq(-14.4,-93),0,5,1),mine(hq(14.6,-98)),bell(hq(14.4,-70),0,5,-1),mine(hq(-15,-66)),wire(hq(1.6,-79),0,4,1)],more:[flash(hq(-14.6,-108),0,5,-1),mine(hq(-1.8,-95)),wire(hq(15,-114),0,5,1)]},
    {name:'inner',n:1,till:'desk',spots:[flash(hq(14.6,-20),0,5,1),mine(hq(-14,-20))],more:[wire(hq(13.6,-7),0,5,-1)]}
  ],
  10:[
    // The lawn, on both sides of the lane from cover to cover.
    {name:'lawn',n:4,spots:[mine(tower(168,-11)),wire(tower(158,12),NS,5,1),bell(tower(146,-13),NS,5,-1),mine(tower(133,11)),wire(tower(122,-12),NS,5,1),mine(tower(112,13))],more:[flash(tower(150,2),NS,4,1),mine(tower(128,-2)),wire(tower(172,14),NS,5,1),mine(tower(140,18))]},
    {name:'feet',n:2,spots:[mine(tower(70,-14)),wire(tower(58,-12),NS,4,1),flash(tower(66,24),NS,4,1),mine(tower(54,31))],more:[bell(tower(48,-20),NS,4,-1),mine(tower(62,12))]},
    {name:'camp',n:2,spots:[wire(tower(2,-40),NS,4.5,1),mine(tower(18,34)),bell(tower(-22,24),0,4.5,1)],more:[mine(tower(-18,-24)),wire(tower(0,42),NS,4.5,-1)]},
    // Round the first platform, on the side where Vy is not yet to be seen.
    {name:'north-ring',n:2,roll:['cell',0],spots:[flash(one(33,-16),0,4,1),mine(one(27,-34)),wire(one(8,-36),NS,4,-1)],more:[mine(one(16,-32)),bell(one(34,-28),0,4,-1)]},
    {name:'south-ring',n:2,roll:['cell',1],spots:[flash(one(33,20),0,4,1),mine(one(27,34)),wire(one(8,36),NS,4,-1)],more:[mine(one(16,32)),bell(one(34,28),0,4,-1)]}
  ]
}
