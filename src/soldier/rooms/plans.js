// The buildings one can walk into, each as a plan: its openings, what stands
// about in it, its lamps, who holds it and what is found there. All in the
// room's own measure: x east from its west side, z south from its north one,
// y up from its floor. Plain data and sums.
import {ROOMS} from '../../island/rooms.js'

export const STREET = -19.2, FLOOR = .13, HIGH = 4.9, THICK = .4
const UP = HIGH-FLOOR
// Stuffs: 0 stone outside, plaster inside; 1 dark wood; 2 marble; 3 steel;
// 4 cloth; 5 paper and card; 6 a lamp; 7 frames of the windows.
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
export const PLANS = {
  bank:{name:'Ngân hàng',sign:'HUDSON TRUST CO.',look:{wall:[.50,.46,.38],panel:[.17,.095,.05],cloth:[.17,.045,.04],front:[.60,.53,.43],floor:0},
    S:[win(1.6,4.4),door(6.2,9),win(10.8,13.6),win(15.2,18),win(19.6,22.4),door(24.2,27),win(28.8,33.4)],
    E:[win(1.8,5.2),win(7.4,10.2),door(12.6,15.4),win(17.6,20.8),win(23,26.2)],
    things:[...[[THICK,4.2],[6.8,15.6],[18.2,28],[30.6,34.73]].flatMap(([a,b]) => wall((a+b)/2,9.6,b-a)),...[11.4,23.4].flatMap(x => wall(x,3.4,6,1)),
      ...pillars([6.4,13.9,21.4,28.9],[15.2,22.8]),...counter(10.2,13,7.6),...counter(24.9,13,7.6),
      ...sofa(4.2,18.9,1),...sofa(17.6,19),...sofa(31.2,19,1),...sofa(10.2,26.3),...sofa(25,26.2),
      ...tipped(14.4,24.9),...tipped(21.5,17.7,1),...tipped(7.6,5.2,1),...tipped(19.8,4.6),...tipped(28.6,5.4,1),
      ...cabinet(1,2.4),...cabinet(1,3.6),...cabinet(13,.9),...cabinet(14.2,.9),...cabinet(33.9,4),...cabinet(22.4,1.2),...crates(29.8,25.4),...crates(17.6,14.8)],
    lamps:[[10,17.5],[17.6,19],[25.2,17.5],[10,26.5],[25.2,26.5],[6,5],[17.4,5],[29.6,5]],
    watch:[[[8,20.5],[27,20.6],[17,16.6]],[[8.6,11.3],[17,6.4]]],stash:[27,3.4],holds:{grenade:3,rocket:1}},
  chemist:{name:'Hiệu thuốc',sign:'MURRAY HILL PHARMACY',back:'E',look:{wall:[.47,.52,.50],panel:[.30,.36,.35],cloth:[.10,.22,.20],front:[.30,.36,.33],floor:4},
    W:[win(1.2,4.6),door(6.2,8.9),win(10.4,13.8)],E:[win(1.2,4.6),door(6.2,8.9),win(10.4,13.8)],
    things:[...[6.5,13.4,20.3].flatMap(x => [...shelf(x,4.9,4.4),...shelf(x,10.3,4.4)]),...counter(13.4,2.2,6),...cabinet(8,.8),...cabinet(19,.8),...tipped(4,12.9,1),...crates(23.4,13.4)],
    lamps:[[6.6,7.5],[13.4,3.4],[20.2,7.5],[13.4,12.6]],
    watch:[[[17,3.5],[10,12.2],[17,7.5]]],stash:[13.4,13],holds:{grenade:2}},
  diner:{name:'Quán ăn',sign:'THE COPPER KETTLE',look:{wall:[.52,.45,.34],panel:[.28,.10,.07],cloth:[.36,.07,.05],front:[.36,.13,.10],floor:0},
    W:[win(2,5),win(6.6,9.6),door(12,14.7),win(16.4,19.4),win(20.6,23.4),door(25,27.6)],
    N:[win(1.8,4.8),win(6.4,9.4),door(13.4,16.1),win(17.8,21)],
    things:[...[[4.4,9.6],[4.4,18.4],[4.4,22.4],[11,5.6],[11,12],[11,17.6],[11,23.6],[19.8,6.4]].flatMap(p => booth(...p)),...pillars([7.7,14.7],[9.2,20.4],.7),
      ...counter(17.8,14.2,5,1),...counter(17.8,22.6,5,1),...[13,16,19.2,22.4,25.4].map(z => box(23.2,z,1,1.5,.95,0,3)),...tipped(14.4,26.6)],
    lamps:[[4.4,14],[11,8.6],[20.6,14],[11,20.6],[20.6,22],[4.4,24],[19.8,6]],
    watch:[[[20.4,14.6],[20.4,22],[8,14.6]]],stash:[20.4,27.2],holds:{grenade:2,rocket:1}},
  books:{name:'Hiệu sách',sign:'PARK ROW BOOKS',back:'W',look:{wall:[.46,.42,.33],panel:[.14,.10,.06],cloth:[.10,.16,.10],front:[.13,.20,.16],floor:1},
    W:[win(1.4,4.8),door(6.6,9.3),win(11,14.2)],E:[win(1.4,4.8),door(6.6,9.3),win(11,14.2)],
    S:[win(1.6,4.8),win(6.4,9.6),win(11.2,14.4),win(16,19.2),door(20.8,23.5)],
    things:[...[6,10,14,18].flatMap(x => shelf(x,4.6,4.6,1)),...table(5.4,11.6,2.2,1.2),...table(11.6,11.6,2.2,1.2),...counter(17,11.8,3.2,1),box(5.4,11.6,1.3,.8,.3,.74,5),box(11.8,11.5,1,.7,.4,.74,5),...tipped(8.6,13.3),...crates(24.4,12.2).slice(0,1)],
    lamps:[[8,4.6],[16,4.6],[8.4,10.6],[20.6,10.6],[22.4,4]],
    watch:[[[8,4.6],[16,4.6],[12,8.8]]],stash:[24.6,2.2],holds:{grenade:2,rocket:1}},
  hotel:{name:'Khách sạn',sign:'HOTEL ALDEN',look:{wall:[.50,.42,.31],panel:[.20,.11,.055],cloth:[.09,.12,.22],front:[.50,.42,.33],floor:2},
    E:[win(1.2,3.4),door(4.4,7.1),win(8.2,10.8),door(11.9,14.6),win(15.4,17.2)],
    things:[...pillars([8,14.2,20.4],[5.4,12.8],.8),...counter(14.2,3,6),...sofa(5,14),...sofa(11,15.6),...sofa(17.6,10.2,1),...sofa(23.6,9.4,1),...table(11,13.6,1.2,.8,.45),...table(5,15.8,1.2,.8,.45),
      ...tipped(11.2,8.2,1),...cabinet(10.2,.9),...cabinet(18.2,.9),...crates(24,3)],
    lamps:[[8,9],[14.2,3.4],[20.4,9],[14.2,15],[5,14]],
    watch:[[[11.2,4.8],[17.4,6.6],[20.4,15.2]]],stash:[14.2,1.5],holds:{grenade:2,rocket:1}},
  loft:{name:'Xưởng may',sign:'KESSLER GARMENTS',back:'W',look:{wall:[.44,.42,.38],panel:[.25,.27,.25],cloth:[.30,.24,.13],front:[.42,.34,.26],floor:1},
    W:[win(1.4,4.6),win(5.8,8.4),door(9.6,12.3),win(13.4,16),win(17.2,19.8)],E:[win(1.4,4.6),win(5.8,8.4),door(9.6,12.3),win(13.4,16),win(17.2,19.8)],
    things:[...pillars([7,13,19],[6.4,14.6],.45,3),...[5,13,21].flatMap(x => [...table(x,3.6,3.6,1.3,.92),box(x+.5,3.6,1.6,.9,.22,.92,4),...table(x,17.6,3.6,1.3,.92),box(x-.6,17.6,1.4,.9,.3,.92,4)]),
      ...[10,16].flatMap(x => [...table(x,8.3,3,.7,.8),box(x-.8,8.3,.5,.25,.35,.8,3),box(x+.7,8.3,.5,.25,.35,.8,3),...table(x,13.4,3,.7,.8),box(x,13.4,.5,.25,.35,.8,3)]),
      box(1.4,1,1.3,1,1.35,0,4),box(24.8,1.1,1.2,1.2,1.6,0,4),...crates(22.6,14.4)],
    lamps:[[5,10.8],[13,3.8],[21,10.8],[13,10.8],[13,17.4],[5,17.4]],
    watch:[[[13,11],[16.8,15.4],[9,5.8]]],stash:[2.4,19.4],holds:{grenade:3}},
  office:{name:'Toà văn phòng',sign:'MERIDIAN BUILDING',look:{wall:[.42,.44,.46],panel:[.24,.25,.27],cloth:[.08,.09,.12],front:[.52,.47,.40],floor:3},
    N:[win(1.4,5),door(8,10.7),win(12.6,16),win(17.6,21),win(22.4,25.6)],E:[win(1.4,4.6),door(6.4,9.1),win(10.8,13.8)],
    things:[...pillars([9.3,17.7],[6.6],.7,2),...table(13.4,8,3.2,1.6,.9),box(13.4,8,2,1.2,.03,.9,5),...wall(18.4,12.5,4.8,1),...crates(3.6,4),...crates(4.6,10),...crates(21.6,3.4),...tipped(8,10.6),...tipped(22.6,10.8,1),
      ...cabinet(1,6.6,1),...cabinet(1,7.8,1),...cabinet(12,14.4),...cabinet(13.2,14.4),...cabinet(14.4,14.4),...table(24.6,12.6,.8,1.8),...table(20.6,13.6,1.8,.8)],
    lamps:[[5,7],[13.4,5],[22.4,7],[9,12.6],[22.4,12.6]],
    watch:[[[15.8,11],[6.6,7.2],[22,7.6]]],stash:[8.4,13.2],holds:{grenade:3,rocket:2}}
}

// A plan with the building it is in.
export const rooms = ROOMS.map(r => {
  const plan = PLANS[r.plan], [x0,z0,x1,z1] = r.box
  return {...r,...plan,w:x1-x0,d:z1-z0,middle:{x:(x0+x1)/2,z:(z0+z1)/2},at:([x,z]) => ({x:x0+x,z:z0+z})}
})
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
export const solids = () => rooms.flatMap(r => [
  ...parts(r).filter(p => p[6] !== 6).map(p => ({...place(r,p),yaw:0,tag:'post'})),
  {x:r.middle.x,z:r.middle.z,y:STREET+FLOOR/2-.3,w:r.w,d:r.d,h:FLOOR+.6,yaw:0,tag:'post'},
  {x:r.middle.x,z:r.middle.z,y:r.top-.06,w:r.w,d:r.d,h:.12,yaw:0,tag:'post'}
])
