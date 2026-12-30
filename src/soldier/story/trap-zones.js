// What the enemy has laid on the way in each chapter (traps.js), by the
// stretch it lies on. A wire runs from post to post, `w` metres across the way:
// `yaw` 0 from west to east, PI/2 from north to south; its box hangs at the
// end that `side` says. Four kinds: 'mine', 'wire', 'bell', 'flash'.
//
// Of `spots` the dice leave `n` for one player; for two to five the rest of
// them come too, and then `more`, `most` at the most (traps.js, `many`). `roll`: only when the
// dice have sent the squad that way; `till`: the place or the kind of the last
// beat it is minded in, for what would lie in the way of a chase or a flight.
// Both are said by name, never by a beat's number: beats come and go.
//
// None where the story sends people along that are led or freed, where the
// squad starts or comes back to, by a door or round a corner: what each spot
// must keep to is in tools/soldier/keep-off.mjs, and shown by
// tools/soldier/traps.mjs, which also finds a better spot for a bad one.
// None in chapter 1; the one at the mouth of Venice teaches them.
import {TRAPS as KEEP} from './castle.js'
import {venice} from './venice.js'
import {kyoto} from './kyoto.js'
import {isle} from './isle.js'
import {LEVEL,tower} from './eiffel.js'
import {PLACE} from '../../coast/isle/layout.js'

// The parks and pavements are drawn a hand higher than they are walked on: WALK.
const FLAG = -19.2, WALK = -19.1, SAND = -20.7, NS = Math.PI/2
const mine = ([x,z,y = WALK]) => ({kind:'mine',x,z,y,yaw:0})
const line = kind => ([x,z,y = WALK], yaw, w, side = 1) => ({kind,x,z,y,yaw,w,side})
const wire = line('wire'), bell = line('bell'), flash = line('flash')

// By the base's own middle, metres east and south (headquarters.js).
const from = (x, z) => (u, v) => [x+u,z+v,WALK]
const fuel = from(-783,636), radar = from(-704,484), barracks = from(-548,803), power = from(-952,990), hq = from(-706,870)
const foot = (u, v) => tower(u,v,WALK), sand = (u, v) => isle(u,v,SAND), I = PLACE.yaw

// Chapter 6 is where they come from: the same for one player as ever, and some
// besides for more, but on the bridge no more than leave it a way to go.
const more = {
  lane:[bell([4111.5,-269],0,6,-1),mine([4107.1,-294])],
  main:[mine([4497,-301.8,-18.7]),bell([4494.35,-299,-18.7],-Math.PI/4,2.7,1)]
}
const castle = KEEP.map(z => ({...z,more:more[z.name],till:{lane:'shore',bridge:'gate',main:'court'}[z.name],...z.name === 'bridge' && {most:8},...z.name === 'main' && {roll:['way',1]}}))

export const ZONES = {
  2:[
    // The long straight lane from the bridge: seen from its other end.
    {name:'mouth',n:1,spots:[wire(venice(398,41.9),NS,2.7,1)]},
    {name:'market',n:2,spots:[bell([-1167.4,1245,FLAG],0,2.7,-1),wire(venice(354.4,116),0,2.7,-1),mine(venice(357.4,126))],more:[mine(venice(354.6,86))]}
  ],
  3:[
    {name:'yard',n:1,spots:[mine([99,-1933,FLAG]),wire([103,-1911,FLAG],0,4,1),bell([110,-1942,FLAG],NS,4,1)],more:[mine([124,-1943,FLAG])]},
    {name:'stores',n:2,spots:[mine([131,-1960,FLAG]),wire([138,-1967,FLAG],0,4,-1),bell([127,-1974,FLAG],NS,4,1)],more:[mine([134,-1977,FLAG]),wire([119,-1965,FLAG],NS,4,1)]},
    {name:'beach',n:2,spots:[mine([-178,-1950,FLAG]),wire([-180,-1942,FLAG],NS,4,1),mine([-204,-1949,FLAG]),bell([-214,-1941,FLAG],NS,4,-1)],more:[mine([-187.75,-1947,FLAG]),wire([-196,-1938,FLAG],NS,4,1)]}
  ],
  // By stealth: what matters here is the bell.
  4:[
    {name:'west',n:1,roll:['set',0],spots:[bell(kyoto(205,110.4),0,2.4,1),bell([-595.31,-865.71,FLAG],0,4,1)],more:[flash(kyoto(223,134),0,4,1)]},
    {name:'east',n:1,roll:['set',1],spots:[bell(kyoto(247,110.4),0,2.4,-1),bell([-582.47,-865.47,FLAG],0,4,-1)],more:[flash(kyoto(228,134),0,4,-1)]},
    {name:'pond',n:2,roll:['hide',0],spots:[bell(kyoto(176,72),NS,4,1),flash(kyoto(146,60),NS,4,-1),bell(kyoto(124,66),NS,4,1)],more:[mine(kyoto(136,44)),wire(kyoto(158,44),NS,4,1)]},
    {name:'sand',n:2,roll:['hide',1],spots:[bell(kyoto(158,142),NS,4,1),flash(kyoto(132,166),NS,4,-1),bell(kyoto(116,176),NS,4,1)],more:[mine(kyoto(144,176)),wire(kyoto(170,124),NS,4,1)]},
    {name:'dance',n:2,roll:['hide',2],spots:[bell(kyoto(274,132),NS,4,1),flash(kyoto(292,150),NS,4,-1),bell(kyoto(308,140),0,4,1)],more:[mine(kyoto(296,166)),wire(kyoto(284,118),NS,4,1)]},
    {name:'stair',n:2,roll:['out',0],spots:[wire(kyoto(306,212),NS,4,1),mine(kyoto(338,208)),wire([-449,-823,FLAG],NS,4,1)],more:[mine(kyoto(386,206)),flash(kyoto(322,216),NS,4,1)]},
    {name:'bamboo',n:2,roll:['out',1],spots:[wire(kyoto(276.6,94),0,3.6,-1),mine(kyoto(280,70)),wire(kyoto(279.4,46),0,3.6,1)],more:[mine(kyoto(276,58)),flash(kyoto(276.6,30),0,3.6,-1)]}
  ],
  5:[
    {name:'landing',n:2,roll:['land',0],spots:[mine([-3852.12,-1567.22,-20.76]),wire([-3848.1,-1576.01,SAND],I+NS,4,1),mine([-3869.63,-1573,SAND])],more:[flash([-3863.66,-1581.03,SAND],-0.355,4,-1),mine([-3847.12,-1568.57,-20.76])]},
    {name:'west-beach',n:2,roll:['land',1],spots:[mine([-3959.77,-1525.59,SAND]),wire(sand(-74,20),I+NS,4,1),mine(sand(-60,14))],more:[bell([-3927.94,-1538.55,SAND],I+NS,4,1),mine([-3974.39,-1515.87,-20.82])]},
    {name:'east-beach',n:2,roll:['land',2],spots:[mine(sand(84,16)),wire([-3817.28,-1586,SAND],1.215,4,1),mine([-3833.55,-1584.93,SAND])],more:[bell([-3841.21,-1578.35,SAND],I+NS,4,1),mine([-3795.09,-1603.13,-20.88])]},
    // The ways round the prison, to its other doors.
    {name:'round',n:2,spots:[bell([-3920.69,-1587.93,SAND],-0.355,4,-1),wire([-3869.82,-1605.96,SAND],3.572,2.7,1),mine([-3904.24,-1612.48,-20.82]),flash([-3889.23,-1615.23,-20.76],1.215,4,1)],more:[mine(sand(-12,-36)),wire([-3860.74,-1596.71,SAND],2.786,2.7,-1)]},
    {name:'ends',n:2,spots:[wire([-3934.7,-1554.16,SAND],3.572,2.7,-1),mine([-3978.33,-1556.49,-20.99]),wire(sand(54,-2),I+NS,4,1),mine([-3817.19,-1632.75,-20.76])],more:[flash([-3945.74,-1563.99,SAND],I+NS,4,-1),bell([-3847.98,-1613.77,SAND],3.572,4,-1)]},
    {name:'spit',n:2,roll:['off',0],spots:[mine([-4001.8,-1497.32,-21.38]),wire([-4017.47,-1483.53,-21.76],I+NS,4,-1),bell([-4034.97,-1468.91,-21.82],I+NS,4,-1),mine([-4048.98,-1451.48,-22])],more:[mine([-4008.84,-1486.19,-21.96]),flash([-4042.8,-1458.33,-22],I+NS,4,1)]}
  ],
  6:castle,
  7:[
    {name:'square',n:2,spots:[wire([2120,44],NS,4,1),mine([2090,36]),bell([2064,56],0,4,1)],more:[mine([2100,84]),flash([2068,72],0,4,1)]},
    {name:'lot',n:2,spots:[wire([1072,30],0,4,1),mine([1030,30]),bell([1050,16],NS,4,1)],more:[mine([1066,18]),wire([1032,18],NS,4,-1)]},
    {name:'studio',n:3,till:'bang',spots:[mine([-190.5,-166]),wire([-190.5,-140],0,2.8,1),bell([-190.5,-78],0,2.8,-1),mine([-190,-52])],more:[flash([-190.5,-120,WALK],NS,2.8,1),mine([-190.5,-186])]}
  ],
  8:[
    {name:'doors',n:2,spots:[wire([-191,-112],0,2.6,-1),mine([-189,-74]),bell([-191,-45],0,2.6,-1)],more:[flash([-191,-20],0,2.6,-1)]},
    {name:'park',n:3,spots:[wire([-210,-14,WALK],NS,2.7,1),mine([-215,12]),bell([-242.16,-26.28,WALK],NS,4,1),flash([-257,8],NS,4,-1),mine([-252,-22])],more:[mine([-222,-34]),wire([-214,28],NS,4,1),bell([-256,26],0,4,1)]},
    {name:'avenue',n:2,till:'truoc-tram',spots:[wire([-244,-102],NS,3,-1),mine([-262,-112]),flash([-272,-104],NS,3,1)],more:[bell([-254,-112],NS,3,-1),mine([-279,-113])]},
    {name:'camp',n:2,spots:[mine([-265,2]),wire([-276,16],NS,4,1),bell([-270,-6],NS,4,1)],more:[mine([-266,14]),flash([-262,-8],NS,4,-1)]}
  ],
  9:[
    // By the gaps in the sides of each base; its gate is left clear.
    {name:'fuel',n:2,spots:[wire(fuel(-23,-6),NS,4.5,1),mine(fuel(22.5,-8)),bell(fuel(1,-38),0,4.5,1)],more:[mine(fuel(-22,0)),flash([-760,633,WALK],NS,2.7,1)]},
    {name:'radar',n:2,spots:[wire(radar(-22,-8),NS,4.5,-1),mine(radar(22,-10)),bell(radar(1.4,-44),0,4,1)],more:[mine(radar(-21.6,-2)),flash([-681.4,479,WALK],0,4,-1)]},
    {name:'barracks',n:2,spots:[wire(barracks(-27,-8),NS,4.5,1),mine(barracks(26,-8)),bell(barracks(-9,26),0,4.5,1)],more:[mine(barracks(8,26)),flash([-522,790,WALK],NS,2.7,1)]},
    {name:'power',n:1,spots:[wire(power(-24,-8),NS,4.5,1),mine(power(24,-6))],more:[bell(power(1,-38),0,4,1)]},
    // Down the paved middle of the yards: their sides are raised lawns.
    {name:'yard',n:3,spots:[wire([-711.5,763],0,5,1),mine([-701,770.75]),bell(hq(14.4,-70),0,5,-1),mine(hq(-15,-66)),wire(hq(1.6,-79),0,4,1)],more:[flash([-702,755],0,5,-1),mine(hq(-1.8,-95)),wire([-712,739],0,5,1)]},
    {name:'inner',n:1,till:'desk',spots:[flash([-701,849],0,4.5,1),mine([-711.5,843])],more:[wire([-711,861],0,5,-1)]}
  ],
  10:[
    // The lawn, on both sides of the lane from cover to cover.
    {name:'lawn',n:4,spots:[mine(foot(168,-11)),wire(foot(158,12),NS,5,1),bell(foot(146,-13),NS,5,-1),mine(foot(133,11)),wire(foot(122,-12),NS,5,1),mine(foot(112,13))],more:[flash(foot(148,9),NS,4,1),mine(foot(130,-8)),wire(foot(172,14),NS,5,1),mine(foot(140,18))]},
    {name:'feet',n:2,spots:[mine(foot(70,-14)),wire(foot(58,-12),NS,4,1),flash(foot(66,24),NS,4,1),mine(foot(54,31))],more:[bell(foot(48,-20),NS,4,-1),mine(foot(62,12))]},
    {name:'camp',n:2,spots:[wire(foot(2,-40),NS,4.5,1),mine(foot(18,34)),bell(foot(-22,24),0,4.5,1)],more:[mine(foot(-18,-24)),wire(foot(0,42),NS,4.5,-1)]},
    // Round the first platform, on the side where Vy is not yet to be seen.
    {name:'north-ring',n:2,roll:['cell',0],spots:[wire([-545,1252,LEVEL.one],NS,2.6,1),mine([-537,1247,LEVEL.one]),flash([-537.5,1252.4,LEVEL.one],0,2.6,-1)],more:[mine([-532.46,1264.56,LEVEL.one]),bell([-527,1257,LEVEL.one],NS,4,-1)]},
    {name:'south-ring',n:2,roll:['cell',1],spots:[wire([-545,1301.4,LEVEL.one],NS,2.6,1),mine([-537,1307,LEVEL.one]),flash([-523,1297,LEVEL.one],0,4,1)],more:[mine([-529.29,1290.69,LEVEL.one]),bell([-532,1299,LEVEL.one],0,3,1)]}
  ]
}
