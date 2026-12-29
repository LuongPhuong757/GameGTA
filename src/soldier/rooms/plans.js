// The buildings one can walk into, each as a plan: its openings, what stands
// about in it, its lamps, who holds it and what is found there. All in the
// room's own measure: x east from its west side, z south from its north one,
// y up from its floor. Plain data and sums.
import {LAGOON_ROOMS,ROOMS} from '../../island/rooms.js'
import {LAGOON} from '../../island/sights/zones.js'

export const STREET = -19.2, FLOOR = .13, HIGH = 4.9, THICK = .4
const UP = HIGH-FLOOR
// Stuffs: 0 stone outside, plaster inside; 1 dark wood; 2 marble; 3 steel;
// 4 cloth; 5 paper and card; 6 a lamp; 7 frames of the windows; 10 not drawn:
// what stands there has a shape of its own.
const win = (a, b, sill = .95) => [a,b,sill,3.6], door = (a, b) => [a,b,0,3.1]

// Furniture, each a few boxes [x, z, w, d, h, y, stuff]; `t`: 1 when it runs
// along z.
const box = (x, z, w, d, h, y = 0, stuff = 1) => [x,z,w,d,h,y,stuff]
const along = (x, z, long, deep, t, h, y, stuff) => box(x,z,t ? deep : long,t ? long : deep,h,y,stuff)
const counter = (x, z, long, t = 0) => [along(x,z,long,.7,t,1.12,0,1),along(x,z,long+.2,.9,t,.07,1.12,2)]
const shelf = (x, z, long, t = 0) => [along(x,z,long,.5,t,2.05,0,1),...[.35,.95,1.5].map(y => along(x,z,long-.2,.56,t,.3,y,5))]
const table = (x, z, w = 1.4, d = .9, h = .74, stuff = 1) => [box(x,z,w,d,.07,h-.07,stuff),box(x,z,w*.62,d*.5,h-.07,0,3)]
const booth = (x, z) => [...table(x,z),box(x,z-.95,1.5,.45,.46,0,4),box(x,z-1.12,1.5,.1,.5,.46,4),box(x,z+.95,1.5,.45,.46,0,4),box(x,z+1.12,1.5,.1,.5,.46,4)]
const sofa = (x, z, t = 0) => [along(x,z,2.4,.8,t,.46,0,4),t ? box(x-.34,z,.14,2.4,.5,.46,4) : box(x,z-.34,2.4,.14,.5,.46,4)]
const tipped = (x, z, t = 0) => [along(x,z,1.9,.12,t,1.05,0,1)]
const cabinet = (x, z, t = 0) => [along(x,z,.95,.6,t,1.5,0,3)]
const crates = (x, z) => [box(x,z,1,1,1,0,5),box(x+1.05,z+.1,.85,.85,.7,0,5),box(x+.1,z-.05,.7,.7,.55,1,5)]
const pillars = (xs, zs, wide = .9, stuff = 2) => xs.flatMap(x => zs.map(z => box(x,z,wide,wide,UP,0,stuff)))
const wall = (x, z, long, t = 0) => [along(x,z,long,.26,t,UP,0,0)]

// `back`: the side on the yard behind, without a name over its door.
// `look`: colours of the plaster, the panels, the cloth and the stone out of
// doors, and the floor: 0 squares of marble, 1 boards, 2 carpet, 3 concrete,
// 4 small tiles. `watch`: its men, team by team, never more than three.
// `stash`: where its box of supplies stands, and what is in it.
// `cells`: its rooms, for whoever is held in there and those who hold them
// (../story/houses.js): [x0, z0, x1, z1]; `walk`: points in turn that a guard
// of that room goes to; `hold`: where they may sit bound, [x, z, yaw], a yaw of
// 0 looking south: by a wall, never in a way through, room for three abreast.
const cell = (box, walk, hold = null) => ({box,walk,hold})
// `skin` 1: boards outside instead of stone, and a pitched roof over them.
export const PLANS = {
  bank:{name:'Ngân hàng',sign:'HUDSON TRUST CO.',look:{wall:[.50,.46,.38],panel:[.17,.095,.05],cloth:[.17,.045,.04],front:[.60,.53,.43],floor:0},
    S:[win(1.6,4.4),door(6.2,9),win(10.8,13.6),win(15.2,18),win(19.6,22.4),door(24.2,27),win(28.8,33.4)],
    E:[win(1.8,5.2),win(7.4,10.2),door(12.6,15.4),win(17.6,20.8),win(23,26.2)],
    things:[...[[THICK,4.2],[6.8,15.6],[18.2,28],[30.6,34.73]].flatMap(([a,b]) => wall((a+b)/2,9.6,b-a)),...[11.4,23.4].flatMap(x => wall(x,3.4,6,1)),
      ...pillars([6.4,13.9,21.4,28.9],[15.2,22.8]),...counter(10.2,13,7.6),...counter(24.9,13,7.6),
      ...sofa(4.2,18.9,1),...sofa(17.6,19),...sofa(31.2,19,1),...sofa(10.2,26.3),...sofa(25,26.2),
      ...tipped(14.4,24.9),...tipped(21.5,17.7,1),...tipped(7.6,5.2,1),...tipped(19.8,4.6),...tipped(28.6,5.4,1),
      ...cabinet(1,2.4),...cabinet(1,3.6),...cabinet(13,.9),...cabinet(14.2,.9),...cabinet(33.9,4),...cabinet(22.4,1.2),...crates(29.8,25.4),...crates(17.6,14.8)],
    cells:[cell([0,0,11.4,9.6],[[9.4,2.2],[9.4,7.4],[4,7.6]],[3,3.6,1.2]),cell([11.4,0,23.4,9.6],[[13.6,3.4],[17.4,7.6],[21.6,7.4]],[17.6,1.5,0]),cell([23.4,0,35.1,9.6],[[25.4,7.6],[31.6,7.6],[26,1.8]],[30.6,2.2,-.4]),
      cell([0,9.6,17.5,30.6],[[3,12],[12,20.6],[3,24.6],[11.4,28.6]]),cell([17.5,9.6,35.1,30.6],[[31.6,12.2],[24.6,20.6],[33,24],[20.6,28.6]])],
    lamps:[[10,17.5],[17.6,19],[25.2,17.5],[10,26.5],[25.2,26.5],[6,5],[17.4,5],[29.6,5]],
    watch:[[[8,20.5],[27,20.6],[17,16.6]],[[8.6,11.3],[17,6.4]]],stash:[27,3.4],holds:{grenade:3,rocket:1}},
  chemist:{name:'Hiệu thuốc',sign:'MURRAY HILL PHARMACY',back:'E',look:{wall:[.47,.52,.50],panel:[.30,.36,.35],cloth:[.10,.22,.20],front:[.30,.36,.33],floor:4},
    W:[win(1.2,4.6),door(6.2,8.9),win(10.4,13.8)],E:[win(1.2,4.6),door(6.2,8.9),win(10.4,13.8)],
    things:[...[6.5,13.4,20.3].flatMap(x => [...shelf(x,4.9,4.4),...shelf(x,10.3,4.4)]),...counter(12.6,2.2,6),...wall(17.2,3.3,5.8,1),...wall(17.2,11.75,5.9,1),...cabinet(8,.8),...cabinet(19,.8),...tipped(4,12.9,1),...crates(23.4,13.4)],
    lamps:[[6.6,7.5],[13.4,3.4],[20.2,7.5],[13.4,12.6]],
    watch:[[[19,2.6],[10,12.2],[15.6,7.5]]],stash:[13.4,13],holds:{grenade:2},
    cells:[cell([0,0,17.2,7.6],[[2.8,3],[10,7.4],[15.6,7.4]]),cell([0,7.6,17.2,15.1],[[3,8.6],[10,12.4],[15.6,12.6]],[8.6,13.4,Math.PI]),cell([17.2,0,26.9,7.6],[[19,7.4],[24.6,6.2],[24.4,2]],[21.6,2,0]),cell([17.2,7.6,26.9,15.1],[[24.4,8.6],[24.4,11.6],[19.4,12.6]],[20.4,13.4,Math.PI])]},
  diner:{name:'Quán ăn',sign:'THE COPPER KETTLE',look:{wall:[.52,.45,.34],panel:[.28,.10,.07],cloth:[.36,.07,.05],front:[.36,.13,.10],floor:0},
    W:[win(2,5),win(6.6,9.6),door(12,14.7),win(16.4,19.4),win(20.6,23.4),door(25,27.6)],
    N:[win(1.8,4.8),win(6.4,9.4),door(13.4,16.1),win(17.8,21)],
    things:[...[[4.4,9.6],[4.4,18.4],[4.4,22.4],[11,5.6],[11,12],[11,17.6],[11,23.6],[19.8,6.4]].flatMap(p => booth(...p)),...pillars([7.7,14.7],[9.2,20.4],.7),
      ...counter(17.8,13.9,5,1),...counter(17.8,23.4,5,1),...wall(18.7,13.7,6.6,1),...wall(18.7,24.25,8.9,1),...wall(19.25,10.4,1.1),...wall(23.25,10.4,1.3),...[13,16,19.2,22.4,25.4].map(z => box(23.2,z,1,1.5,.95,0,3)),...tipped(14.4,26.6)],
    lamps:[[4.4,14],[11,8.6],[20.6,14],[11,20.6],[20.6,22],[4.4,24],[19.8,6]],
    watch:[[[20.6,14.6],[20.6,22],[8,14.6]]],stash:[19.7,25.2],holds:{grenade:2,rocket:1},
    cells:[cell([0,0,14,14.6],[[2,3],[7.6,7],[7.6,13]]),cell([14,0,24.3,10.4],[[15.4,3.4],[21,9],[16.6,8.6]],[21.4,2.2,-.5]),cell([0,14.6,17,29.1],[[8,16],[14.4,17.6],[7.8,24.6],[2.4,26.6]],[8,27.6,Math.PI]),cell([18.7,10.4,24.3,20],[[20.6,12.4],[20.6,18]]),cell([18.7,20,24.3,29.1],[[20.8,21],[21.2,24]],[22,27.6,Math.PI])]},
  books:{name:'Hiệu sách',sign:'PARK ROW BOOKS',back:'W',look:{wall:[.46,.42,.33],panel:[.14,.10,.06],cloth:[.10,.16,.10],front:[.13,.20,.16],floor:1},
    W:[win(1.4,4.8),door(6.6,9.3),win(11,14.2)],E:[win(1.4,4.8),door(6.6,9.3),win(11,14.2)],
    S:[win(1.6,4.8),win(6.4,9.6),win(11.2,14.4),win(16,19.2),door(20.8,23.5)],
    things:[...[6,10,14,18].flatMap(x => shelf(x,4.6,4.6,1)),...table(5.4,11.6,2.2,1.2),...table(11.6,11.6,2.2,1.2),...counter(17,12.2,3.2,1),...wall(20.2,3.3,5.8,1),...wall(20.2,12.15,6.3,1),box(5.4,11.6,1.3,.8,.3,.74,5),box(11.8,11.5,1,.7,.4,.74,5),...tipped(8.6,13.3),...crates(24.4,12.2).slice(0,1)],
    lamps:[[8,4.6],[16,4.6],[8.4,10.6],[20.6,10.6],[22.4,4]],
    watch:[[[8,4.6],[16,4.6],[12,8.8]]],stash:[24.6,2.2],holds:{grenade:2,rocket:1},
    cells:[cell([0,0,10,8.8],[[3.8,1.4],[3.8,8],[8,8]],[2.6,4,Math.PI/2]),cell([10,0,20.2,8.8],[[12,8],[16,4],[16,8]]),cell([0,8.8,20.2,15.7],[[2.4,9.6],[9,9.4],[14.6,13.8],[14.6,9.6]],[2.6,13.4,2.2]),cell([20.2,0,27.1,7.6],[[22,6.8],[25,5],[22.4,3]],[22.2,1.7,0]),cell([20.2,7.6,27.1,15.7],[[21.8,9.4],[23.4,13.4],[22,12]])]},
  hotel:{name:'Khách sạn',sign:'HOTEL ALDEN',look:{wall:[.50,.42,.31],panel:[.20,.11,.055],cloth:[.09,.12,.22],front:[.50,.42,.33],floor:2},
    E:[win(1.2,3.4),door(4.4,7.1),win(8.2,10.8),door(11.9,14.6),win(15.4,17.2)],
    things:[...pillars([14.2,20.4],[5.4,12.8],.8),...wall(8,2.8,4.8,1),...wall(8,8.9,1.8,1),...wall(8,15.05,5.3,1),...wall(1.9,9.1,3),...wall(7,9.1,1.8),...counter(14.2,3,6),...sofa(5,14),...sofa(11,15.6),...sofa(17.6,10.2,1),...sofa(23.6,9.4,1),...table(11,13.6,1.2,.8,.45),...table(5,15.8,1.2,.8,.45),
      ...tipped(11.2,8.2,1),...cabinet(10.2,.9),...cabinet(18.2,.9),...crates(24,3)],
    lamps:[[4,4.6],[14.2,3.4],[20.4,9],[14.2,15],[4.4,13]],
    watch:[[[11.2,4.8],[17.4,6.6],[20.4,15.2]]],stash:[14.2,1.5],holds:{grenade:2,rocket:1},
    cells:[cell([0,0,8,9.1],[[6.4,6.8],[2,6.6],[5.4,2]],[2.4,2.6,.9]),cell([0,9.1,8,18.1],[[6.4,11],[2,12]],[2.8,16.4,2.4]),cell([8,0,18.5,9.1],[[10,6.8],[18.4,1.8],[17.4,8]]),cell([8,9.1,18.5,18.1],[[10,11.4],[15.6,10.4],[16.4,16]],[13.2,16.4,Math.PI]),cell([18.5,0,28.4,9.1],[[22.4,6.8],[22.4,2],[26,7]]),cell([18.5,9.1,28.4,18.1],[[21.4,10.8],[25.6,12.6],[21,16.2]])]},
  loft:{name:'Xưởng may',sign:'KESSLER GARMENTS',back:'W',look:{wall:[.44,.42,.38],panel:[.25,.27,.25],cloth:[.30,.24,.13],front:[.42,.34,.26],floor:1},
    W:[win(1.4,4.6),win(5.8,8.4),door(9.6,12.3),win(13.4,16),win(17.2,19.8)],E:[win(1.4,4.6),win(5.8,8.4),door(9.6,12.3),win(13.4,16),win(17.2,19.8)],
    things:[...pillars([7,13,19],[6.4,15.2],.45,3),...wall(4.4,6.4,8),...wall(16.1,6.4,9.4),...wall(24.7,6.4,2),...wall(1.7,15.2,2.6),...wall(12.1,15.2,12.2),...wall(23.35,15.2,4.7),...[5,13,21].flatMap(x => [...table(x,3.6,3.6,1.3,.92),box(x+.5,3.6,1.6,.9,.22,.92,4),...table(x,17.6,3.6,1.3,.92),box(x-.6,17.6,1.4,.9,.3,.92,4)]),
      ...[10,16].flatMap(x => [...table(x,8.3,3,.7,.8),box(x-.8,8.3,.5,.25,.35,.8,3),box(x+.7,8.3,.5,.25,.35,.8,3),...table(x,13.4,3,.7,.8),box(x,13.4,.5,.25,.35,.8,3)]),
      box(1.4,1,1.3,1,1.35,0,4),box(24.8,1.1,1.2,1.2,1.6,0,4),...crates(22.6,13.2)],
    lamps:[[5,10.8],[13,3.8],[21,10.8],[13,10.8],[13,17.4],[5,17.4]],
    watch:[[[13,11],[19.6,11.6],[9.8,5.6]]],stash:[2.4,19.4],holds:{grenade:3},
    cells:[cell([0,0,13,6.4],[[9.8,5.4],[2,5.4],[9,1.6]],[5.6,1.7,0]),cell([13,0,26.1,6.4],[[22.2,5.4],[17,5.4],[17,1.8]],[21,1.7,0]),cell([0,6.4,13,15.2],[[3,8],[12.8,11],[5,13.4]]),cell([13,6.4,26.1,15.2],[[21,8],[14.6,11],[19.4,13.4]]),cell([0,15.2,13,21.1],[[4.4,16.3],[8.4,17.4],[9,20]],[5,19.7,Math.PI]),cell([13,15.2,26.1,21.1],[[19.6,16.3],[16.8,17.4],[17,20]],[21.4,19.7,Math.PI])]},
  office:{name:'Toà văn phòng',sign:'MERIDIAN BUILDING',look:{wall:[.42,.44,.46],panel:[.24,.25,.27],cloth:[.08,.09,.12],front:[.52,.47,.40],floor:3},
    N:[win(1.4,5),door(8,10.7),win(12.6,16),win(17.6,21),win(22.4,25.6)],E:[win(1.4,4.6),door(6.4,9.1),win(10.8,13.8)],
    things:[...pillars([9.3],[6.6],.7,2),...table(13.4,8,3.2,1.6,.9),box(13.4,8,2,1.2,.03,.9,5),...wall(18.4,3.4,6,1),...wall(18.4,12.1,5.6,1),...wall(2.4,10.4,4),...wall(11,10.4,7.2),...wall(17.85,10.4,.9),...crates(3.6,4),...crates(21.6,3.4),...tipped(10.4,12.4,1),...tipped(22.6,10.8,1),
      ...cabinet(1,6.6,1),...cabinet(1,7.8,1),...cabinet(12,14.4),...cabinet(13.2,14.4),...cabinet(14.4,14.4),...table(24.6,12.6,.8,1.8),...table(20.6,13.6,1.8,.8)],
    lamps:[[5,7],[13.4,5],[22.4,7],[9,12.6],[22.4,12.6]],
    watch:[[[15.8,11.4],[6.6,7.2],[22,7.6]]],stash:[8.4,13.6],holds:{grenade:3,rocket:2},
    cells:[cell([0,0,9.3,10.4],[[6.6,8.6],[3,8.6],[7,2.4]],[2.6,2,.5]),cell([9.3,0,18.4,10.4],[[11,3],[16.8,4],[16.6,8]]),cell([0,10.4,9.4,15.3],[[6,11.6],[2,12.6]],[4.4,13.6,Math.PI]),cell([9.4,10.4,18.4,15.3],[[16.2,11.6],[12.4,12.4],[16.6,13.6]]),cell([18.4,0,27.1,7.8],[[20,7.4],[24.8,4.4],[20,2]],[24.4,1.8,-.4]),cell([18.4,7.8,27.1,15.3],[[20.2,9.2],[25,9.6],[23,13.4]])]},
  // Three houses of Venice, all on the market's square: a glassmaker's with his
  // furnace, a wine house, a printer's with two presses. No men of their own.
  vetreria:{name:'Xưởng thuỷ tinh',sign:'VETRERIA MORETTI',back:'N',look:{wall:[.50,.43,.35],panel:[.20,.13,.09],cloth:[.12,.30,.34],front:[.62,.55,.45],floor:3},
    S:[door(5.2,7.8),win(8.8,10.6),win(12.2,14.8),door(16.2,18.8),win(19.8,22)],N:[door(10.2,12.8),win(17.2,19.6)],E:[win(6.4,9.4)],W:[],
    things:[...[[THICK,4.6],[6.8,12.4],[14.6,18.6],[20.8,22.7]].flatMap(([a,b]) => wall((a+b)/2,4.7,b-a)),...wall(8.6,2.5,4.2,1),...wall(15.8,1.3,1.8,1),...wall(11.2,5.7,1.8,1),...wall(11.2,9.94,1.86,1),
      box(2.1,9.2,2.4,2,1.6,0,0),box(2.1,9.2,1.6,1.4,1.3,1.6,0),box(2.1,9.2,.7,.7,1.87,2.9,3),[3.32,9.2,.05,.7,.5,.55,6],...tipped(3.4,6.5),...shelf(9.2,5.18,2.6),...crates(1.1,5.8).slice(0,1),
      ...counter(15,7.6,3.2),...shelf(16.6,5.18,2.8),...table(20.8,8.2,2.2,1.1,.9),box(20.4,8.2,.7,.7,.34,.9,4),...tipped(13.4,9.8),...cabinet(22.3,5.6,1),
      ...crates(9.6,3.6).slice(0,1),...shelf(14.6,.75,1.8),...cabinet(7.8,.9),...tipped(5.4,2.4),...cabinet(16.7,.9),...crates(21.8,3.6).slice(0,1)],
    lamps:[[3.6,2.6],[12,2.6],[19.4,2.4],[9.6,8.6],[5.4,7.6],[14.6,6.4],[20,6.4]],watch:[],stash:[10.4,1.3],holds:{},
    cells:[cell([0,0,8.6,4.7],[[5.6,4],[7.4,2.8],[3.4,3.6]],[2.6,1.5,.5]),cell([8.6,0,15.8,4.7],[[11.4,2.2],[13.6,2.6],[13.4,3.9]]),cell([15.8,0,23.1,4.7],[[17.4,3.4],[19.6,3.8],[17.6,2]],[20.6,1.5,-.4]),
      cell([0,4.7,11.2,11.27],[[5.8,6],[9.4,8.4],[6.4,9.6],[4.8,8]]),cell([11.2,4.7,23.1,11.27],[[13.4,6.1],[18.6,9.8],[12.4,8],[19.4,6.4]])]},
  osteria:{name:'Quán rượu',sign:'OSTERIA DEL POZZO',back:'S',look:{wall:[.52,.40,.27],panel:[.19,.09,.05],cloth:[.33,.05,.05],front:[.55,.45,.36],floor:1},
    W:[win(1,3.2),door(4.4,7),win(8.2,10.4)],S:[win(2,5),door(6.8,9.4),win(13,15.4)],
    things:[...wall(11.4,1.2,1.6,1),...wall(11.4,5.8,3.2,1),...wall(11.4,10.24,1.27,1),...wall(13.57,5.6,4.07),...wall(18.27,5.6,.93),
      ...counter(9.1,3.2,3.6,1),...booth(3.2,2.3),...booth(3.2,9),...table(6.2,2.6,1.1,1.1),...tipped(6.2,8.4,1),
      box(13.3,4.9,3,.9,.95,0,3),...cabinet(12.4,.9),...cabinet(18.2,3.4,1),...tipped(15,3.4),...crates(12.4,6.5),...shelf(18.4,8,2,1),box(12.3,10.2,.9,.9,1.1,0,1)],
    lamps:[[15.4,3],[5,3.4],[15,8.4],[9.6,7],[5,8.4],[13,3]],watch:[],stash:[10.5,10.2],holds:{},
    cells:[cell([0,0,11.4,5.6],[[5,4.6],[7.8,1.5],[10.3,3]]),cell([0,5.6,11.4,11.27],[[7.4,6.8],[10.2,8.6],[4.9,9.7]]),cell([11.4,0,19.13,5.6],[[12.7,3],[16.9,3.9],[17,2.4]],[15.2,1.5,.15]),cell([11.4,5.6,19.13,11.27],[[13.2,8.4],[16.6,7],[14.2,10]],[16.3,9.8,Math.PI])]},
  tipografia:{name:'Nhà in',sign:'TIPOGRAFIA SAN POLO',back:'S',look:{wall:[.46,.45,.38],panel:[.13,.17,.15],cloth:[.12,.14,.22],front:[.58,.50,.40],floor:3},
    N:[win(1.2,3.6),door(5,7.6),win(9,11.4),door(14,16.6),win(18,20.8)],S:[door(9.2,11.8),win(16,18.6)],E:[win(1.6,4.8)],W:[win(1.8,4.6)],
    things:[...[[THICK,2.6],[4.8,9.2],[11.4,16],[18.2,21.66]].flatMap(([a,b]) => wall((a+b)/2,6.7,b-a)),...wall(12.6,1.3,1.8,1),...wall(12.6,5.6,1.95,1),...wall(7.2,8.85,4.04,1),...wall(14.4,7.6,1.55,1),
      box(3.5,3.2,2.6,1.3,1.15,0,3),box(3.5,3.2,1.2,1.5,.7,1.15,3),box(9.4,3.2,1.6,2.2,1.2,0,3),box(9.4,3.2,1.8,.9,.7,1.2,3),...shelf(7,6.22,3),...crates(1.1,5.6).slice(0,1),
      ...table(16.8,3.3,3,1.2,.92),box(16.2,3.3,1.1,.9,.3,.92,5),...cabinet(21.3,5.8,1),...crates(20,5.8).slice(0,1),...shelf(13.9,6.22,2),
      ...tipped(5.2,9.7,1),...tipped(12.9,8.1,1),...table(21,7.8,1.1,.8),...tipped(17.3,9.9,1)],
    lamps:[[3.6,8.8],[6.4,3.4],[18.6,8.8],[11,5.2],[10.4,9],[16.8,3.2]],watch:[],stash:[13.2,10.2],holds:{},
    cells:[cell([0,0,12.6,6.7],[[6.4,2],[11.2,5.2],[6.4,4.8],[1.6,1.5]]),cell([12.6,0,22.06,6.7],[[14,3.4],[18.2,5.2],[19.4,1.7]]),cell([0,6.7,7.2,11.27],[[3.7,8.1],[5.9,8.2]],[2.4,9.9,Math.PI-.2]),cell([7.2,6.7,14.4,11.27],[[10.3,8],[8.6,9.6],[11.6,10.2]]),cell([14.4,6.7,22.06,11.27],[[16,9.6],[17,7.6],[19.4,7.9]],[19.6,9.9,Math.PI+.2])]},
  // On the quay of the marina, for a chapter alone (../story/marina.js): a
  // hall with a launch on trestles, the nets, the sails, and an office.
  boathouse:{name:'Nhà thuyền',sign:'NHÀ THUYỀN',skin:1,look:{wall:[.47,.47,.43],panel:[.10,.20,.27],cloth:[.50,.47,.38],front:[.74,.74,.69],floor:1},
    N:[win(2,4.8),win(6,8.4),door(10.2,14),win(18.8,22.4)],E:[win(1.4,3.6),door(5.2,7.9),win(11.4,14.4),win(15.6,17.6)],S:[win(1.2,3.8),door(5.4,8.1),win(10,13.4),win(18.8,21.6),win(22.6,25)],W:[win(2.4,5.6),win(7,10.2),win(13.4,16.6)],
    hulls:[[7.4,5.6,5.6,2]],
    things:[...wall(17,2,3.2,1),...wall(17,9.6,6.4,1),...wall(17,17.1,3,1),...wall(3,11.8,5.2),...wall(12.6,11.8,8.6),...wall(18.6,9.8,3),...wall(24.25,9.8,2.7),
      box(7.4,5.6,5.6,2,1.25,0,10),box(7.4-1.7,5.6,.16,1.7,.5,0,1),box(7.4+1.7,5.6,.16,1.7,.5,0,1),...table(3.2,10.6,3,.8,.92),...crates(14.8,10.4),...tipped(14.8,5.4,1),...cabinet(1,1),
      ...shelf(20.2,8.9,2.6),box(24.6,3.4,1.2,1.6,.9,0,4),box(18.2,1.2,1.4,1,.7,0,4),box(18.3,1.1,1,.7,.5,.7,4),...crates(24.4,8.4).slice(0,1),
      ...table(21,12.4,2,.9),...cabinet(18,11,1),...cabinet(25,10.6),...tipped(19.4,15.6,1),box(11.6,13.4,3.4,1,.8,0,4),box(11.2,13.4,2,.8,.5,.8,4),...tipped(10,16.6),...crates(15.4,17.4).slice(0,1)],
    lamps:[[4,5.6],[12.4,5.6],[21.4,4.6],[5,15.2],[13,15.4],[21.4,14]],watch:[],stash:[15.6,13],holds:{},
    cells:[cell([0,0,17,11.8],[[12.2,8.8],[12.2,2.4],[3,2.4],[3,8.6]]),cell([17,0,26,9.8],[[18.8,5],[23,6.6],[21.4,2.2]],[22.2,1.7,0]),cell([0,11.8,17,19],[[6.8,14],[2.6,13.6],[8,17.4],[14,15.6]],[2.6,16.8,1.9]),cell([17,9.8,26,19],[[21.8,14.4],[18.6,13],[23.6,14.6]],[22.6,17.2,Math.PI])]}
}

// A plan with the building it is in.
export const furnish = r => {
  const plan = PLANS[r.plan], [x0,z0,x1,z1] = r.box
  return {top:STREET+HIGH,...r,...plan,w:x1-x0,d:z1-z0,middle:{x:(x0+x1)/2,z:(z0+z1)/2},at:([x,z]) => ({x:x0+x,z:z0+z})}
}
export const rooms = ROOMS.map(furnish)
// Those of Venice, on the lagoon's own corner: nobody's till a chapter puts
// someone there (../story/two.js).
export const lagoon = LAGOON_ROOMS.map(({plan,box:[a,b,c,d]}) => furnish({plan,box:[LAGOON[0]+a,LAGOON[1]+b,LAGOON[0]+c,LAGOON[1]+d]}))
const SIDES = {S:r => u => [u,r.d],N:() => u => [u,0],E:r => u => [r.w,u],W:() => u => [0,u]}
export const openings = r => Object.keys(SIDES).flatMap(side => (r[side] ?? []).map(o => {
  const [x,z] = SIDES[side](r)((o[0]+o[1])/2)
  return {side,x,z,wide:o[1]-o[0],sill:o[2],head:o[3],door:!o[2]}
}))
export const doors = r => openings(r).filter(o => o.door)
export const inside = (r, x, z, pad = 0) => x > r.box[0]-pad && x < r.box[2]+pad && z > r.box[1]-pad && z < r.box[3]+pad

export function parts(r) {
  const out = [...r.things], {w:W,d:D} = r
  const run = (list, from, long, put) => {
    let at = from
    for (const [a,b,sill,head] of [...list,[long,long,0,0]]) {
      if (a > at) put((at+a)/2,a-at,0,UP,0)
      if (b > a) {
        if (sill) { put((a+b)/2,b-a,0,sill,0); put((a+b)/2,.07,sill,head-sill,7) }
        put((a+b)/2,b-a,head,UP-head,0)
      }
      at = b
    }
  }
  const deep = k => k ? .12 : THICK
  run(r.S ?? [],0,W,(u,w,y,h,k) => out.push([u,D-THICK/2,w,deep(k),h,y,k]))
  run(r.N ?? [],0,W,(u,w,y,h,k) => out.push([u,THICK/2,w,deep(k),h,y,k]))
  run(r.E ?? [],THICK,D-THICK,(u,w,y,h,k) => out.push([W-THICK/2,u,deep(k),w,h,y,k]))
  run(r.W ?? [],THICK,D-THICK,(u,w,y,h,k) => out.push([THICK/2,u,deep(k),w,h,y,k]))
  for (const [x,z] of r.lamps) out.push([x,z,1.5,.32,.09,UP-.6,6])
  // A lamp over every way in, so that an open house is known from afar.
  for (const o of doors(r)) {
    const n = o.side === 'S' || o.side === 'E' ? 1 : -1, flat = o.side === 'S' || o.side === 'N'
    out.push(flat ? [o.x,o.z+n*.12,o.wide*.7,.2,.1,o.head+.12,6] : [o.x+n*.12,o.z,.2,o.wide*.7,.1,o.head+.12,6])
  }
  return out
}
export const place = (r, [x,z,w,d,h,y]) => ({x:r.box[0]+x,z:r.box[1]+z,y:STREET+FLOOR+y+h/2,w,d,h})
// For the city's list, before anyone's march reads it.
export const solids = (list = rooms) => list.flatMap(r => [
  ...parts(r).filter(p => p[6] !== 6).map(p => ({...place(r,p),yaw:0,tag:'post'})),
  {x:r.middle.x,z:r.middle.z,y:STREET+FLOOR/2-.3,w:r.w,d:r.d,h:FLOOR+.6,yaw:0,tag:'post'},
  {x:r.middle.x,z:r.middle.z,y:r.top-.06,w:r.w,d:r.d,h:.12,yaw:0,tag:'post'}
])
