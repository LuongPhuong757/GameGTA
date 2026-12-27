// The enemy's posts as built, each larger than the last: from a corner held
// with sandbags to the headquarters behind its walls. All have a lamp and a
// flag that takes the colour of whoever holds the place.
import * as T from 'three'
import {things} from './tasks.js'

export const STREET = -19.2
// Each in an open lot by the street, the larger ones out over the pavement
// and the road before it. `yaw`: which way its front faces. `men`: how many
// it can send out before only its guards are left. `w`, `d`: how large it is,
// about its middle `mid`; `core`: what must be held to take it, and `r` how
// near that one must stand; `gate`: just outside the way in. All lengths
// below are on the post's own ground, x along its front and z out of it.
// About (0, 1.7) and by the crates at (4.2, -1.7) it is always clear.
//   bags      [x, z, length, 1 when along z]      sandbags, chest high
//   walls     [x, z, length, 1 when along z]      baskets of earth, higher
//   slabs     [x, z, length, 1 when along z]      concrete, higher than a man
//   barriers  [x, z]      tents [x, z, w, d, h]     boxes [x, z, turned]
//   towers    [x, z]      nets  [x, z, w, d]        lamps [x, z], eight at most
//   flag [x, z, height, size], if it has one; `stack: false`: without the
//             ammunition every post has at (4.2, -3)
//   held      the most guards in it, for a squad; drawn: from how near they are
//             there: both for posts near one another (else camps.js has them)
//   teams     its guards, never more than three together: where each stands,
//             [x, z, 1 when up on the tower there]. A team fights by itself
//             (camps.js), so those are the steps in which a post is taken.
//   tasks     what else has to be done there (tasks.js), `at` [x, z, turned]
export const SITES = [
  // A road-block on the avenue, a lane left open beside it: held by one team,
  // its commander among them.
  {id:'t',letter:'T',name:'Trạm gác',x:52,z:145.5,yaw:Math.PI,men:2,r:8,gate:[0,6.8],w:16,d:12,flag:[1.4,-3.3,5.4,.85],
    bags:[[-4.6,3.7,4.8],[4.8,3.7,4.8],[-7.5,.8,4.2,1],[7.6,1.2,4.2,1]],
    barriers:[[-6.2,5.4],[-3.6,5.4],[3.6,5.4],[6.2,5.4]],
    tents:[[-4.9,-3.6,4.8,3,2.3]],crates:[],lamps:[[6.8,-4.4]],
    teams:[[[-3.6,2.2],[3.8,2.2],[1.8,-.6]]],
    tasks:[{kind:'card',guard:2},{kind:'console',at:[[-1,-3.9]],time:3}]},
  {id:'a',letter:'A',name:'Chốt A',x:-20,z:112,yaw:-Math.PI/2,men:3,r:10,gate:[0,7.4],w:22,d:14,flag:[1.4,-3.3,6.4,1],
    bags:[[-6.5,4.2,8.4],[6.5,4.2,8.4],[-10.5,1.4,5,1],[10.7,1.4,5,1],[0,-.1,2.5],[-5.4,.6,2.4],[7.2,.4,2.4]],
    barriers:[[-8.4,6.2],[-5.8,6.2],[-3.2,6.2],[3.2,6.2],[5.8,6.2],[8.4,6.2]],
    tents:[[-5.6,-3.7,5.4,3.2,2.4]],crates:[[8.4,-3.6]],lamps:[[10,-4.6]],
    teams:[[[-6.4,2.7],[6.2,2.7],[-2.4,3]],[[-1.9,1.4],[2,-1.7]]],
    tasks:[{kind:'radio',at:[[-9.6,-3.2],[9.2,-1.2,-Math.PI/2]]}]},
  // Its front line stands out in the road, a second one at the old kerb.
  {id:'b',letter:'B',name:'Chốt B',x:-133.5,z:54,yaw:Math.PI/2,men:6,r:11,gate:[0,16.6],w:30,d:22.4,mid:[-.5,3.8],flag:[1.4,-3.3,7.4,1.15],
    walls:[[-9,14.2,11],[9,14.2,11],[-15,9.3,8.8,1],[-15,-3,7,1],[14,10.8,6,1]],
    bags:[[-8,4.2,8],[7.6,4.2,8],[0,-.1,2.5],[-5.2,.3,2.4],[7.4,.2,3],[-5.6,9.4,3.4],[4.6,8.4,2.6]],
    barriers:[[-11.6,7.6],[-9,7.6],[9,7.4],[11.6,7.4]],
    tents:[[-4.8,-4.4,5.2,3.2,2.4],[-11,-4.4,5.2,3.2,2.4],[-11,11.4,5.2,3.2,2.4]],boxes:[[9.8,-4.9],[10.3,11.6]],towers:[[-10.9,.6],[5.3,11.4]],crates:[[-3.4,12.4]],lamps:[[12.4,-2.6],[-7.9,-2.4],[-7.2,12]],
    teams:[[[-5.4,7.8],[4.4,7],[2.4,11.6]],[[-5.4,2.1],[5.4,2],[10.5,1.9]],[[-1.9,1.4],[2,-1.7],[-7.6,-.7]]],
    tasks:[{kind:'charge',at:[[10.4,-1.6]],time:4,fuse:12}]},
  // The whole of a square and half the avenue: a yard for lorries before the
  // old wall, a camp to the west and the stores behind.
  {id:'c',letter:'C',name:'Căn cứ C',x:104,z:-263,yaw:0,men:9,r:14,gate:[-8,24.6],w:59,d:38,mid:[-13,4.5],flag:[1.4,-3.3,8.8,1.4],
    walls:[[-27,22.4,28],[5.5,22.9,21],[-42,16,11.6,1],[-42,4,6,1],[15.7,16.6,11,1],[15.7,2,9,1],[15.7,-12,10,1],
      [-13.2,4.6,20.4],[8.6,4.6,11.4],[-23.6,1.2,6.2,1]],
    bags:[[0,-.1,2.5],[-5.6,1,3],[-13,.8,3],[7.4,1.2,3],[-9.4,-1.6,2.6,1],[-19.4,.2,2.4],
      [-14,13.6,4],[-20,10,4,1],[2,16.4,4],[-30,12,4],[-33.4,17.4,4,1],[-26,18,4],[12,13,3,1],[-3.4,10.4,3.4]],
    barriers:[[-10,6.6],[-7.4,6.6],[4.8,6.6],[7.4,6.6],[-15,6.6],[-17.6,6.6],[-24.8,8.4],[-38,18.8],[-2.4,19.8]],
    tents:[[-5.2,-5.2,5.8,3.4,2.5],[-13,-4.6,5.8,3.4,2.5],[4.4,-7,5.6,3.2,2.5],[3,-11.4,5.6,3.2,2.5],[-29.6,4,6.6,4,2.8],[-37.8,13.4,5.6,3.4,2.5]],
    boxes:[[11.2,-5.6],[10.9,-8.5],[10.9,-12],[-20.6,19.6],[2,19.8],[-36,8.4]],towers:[[12.1,1.7],[-21,1.8],[-14.4,17],[12.6,18]],
    crates:[[-17.6,-1.4],[8.6,-2.4],[-36,2.6],[2.4,9.4],[-28.6,15.4]],nets:[[4.8,-2.9,6.4,4.6],[-36,2.8,6.4,4.6]],lamps:[[13.9,-3.4],[-9.2,-3.6],[-19.6,-2.2],[-12,20.8],[-31.4,15.4],[13.4,9.4]],
    teams:[[[-4,15.8],[-11.6,12],[-14.4,17,1]],[[-27.4,10.2],[-31,10.4],[-23,13.6]],[[4.6,2.6],[9.4,2.6],[12.1,1.7,1]],[[-4.6,2.4],[-12.6,2.4],[2,-1.7]]],
    tasks:[{kind:'breaker',at:[[-39.6,17.2,Math.PI/2],[11.2,5.75],[-6.4,-9.4]],time:3}]},
  // Two lots and the avenue between them, shut off at both ends: four yards
  // one behind another, the ways between them never in line, and the
  // headquarters itself in the last.
  {id:'d',letter:'D',name:'Đại bản doanh D',x:-395,z:10,yaw:Math.PI/2,men:12,r:15,core:[0,3],gate:[0,113.8],w:41,d:141.5,mid:[5,44.7],flag:[1.4,-3.3,11,1.9],
    walls:[[-8.2,111.2,9.4],[14.2,111.2,21.4],[-5,79.4,15.6],[1.4,54.8,15],[-14.6,41.4,20.8,1],[12.7,43.9,19.2,1],[-5,29.6,16.8],[14,1.8,4.4,1],[-4.2,-25.2,18.2],
      [-8.6,6.4,9],[8,6.4,9]],
    bags:[[-4,101.6,4],[5.4,100,4],[12,96,4,1],[-3,93,3.6],[4.6,90,3.6],[11,104.4,3,1],
      [4.6,72.6,4],[-2.6,69.4,3.6],[5.8,65.6,3.6],[-2.4,61.4,3,1],[-1.6,43.8,3.6],[7.4,43.4,3],
      [0,-.1,2.5],[-5.4,1.4,2.4],[6.6,1.6,2.4],[-3.6,14.6,3.6],[4.4,12,3.6],[0,20.6,4],[5.8,18,3,1],[0,-20.6,4]],
    barriers:[[8,93.4],[-7,95.4],[18,96.2],[-4.4,84.4],[-10,45.6],[-7.4,45.6],[2,38.2],[4.6,38.2],[-8.4,10.6],[-5.8,10.6]],
    tents:[[19.4,91,8.4,4.6,3.2],[19.4,84.8,5.8,3.4,2.5],[-9,90.4,5.8,3.4,2.5],[10,84.2,5.8,3.4,2.5],[-9,60.2,5.8,3.4,2.5],[-8.4,67.4,5.2,3.2,2.4],
      [-7.6,-5.6,8.4,4.6,3.2],[-9.6,-12.4,5.8,3.4,2.5],[-9.6,-17.8,5.8,3.4,2.5],[4.6,-9.4,5.6,3.2,2.5]],
    boxes:[[18,107.8],[18,105],[21.4,98.6],[-9.4,98.8],[-8.6,75.4],[4.8,60.2],[-6,39.6],[5.2,47.4],[-9,23.6],[-9,26.4],[9,23],[5.6,-14.6],[5.6,-17.6]],
    towers:[[-10.4,107.4],[8.6,107.4],[10,14.6],[-10.4,18.4]],
    crates:[[14.8,101.2],[22,87.8],[-10.8,103.2],[7.4,69.2],[-10.4,36.6],[9.8,39.6],[-10.6,1.4],[7.6,-22],[11,9.6]],
    nets:[[4.8,-2.9,6.4,4.6],[14.6,101.2,6,4.6],[-10.2,36.6,5.6,4.4]],lamps:[[22.6,102.6],[-6.6,87],[7.9,76.6],[-4.6,57.6],[8,27.4],[8.6,-5.8],[-12.4,-1.6],[-6,-15.2]],mast:[-1.4,-13.4,17],
    teams:[[[-4.5,103.6],[5,102],[-10.4,107.4,1]],[[13.6,93.6],[5.6,88.2],[-4.2,91]],[[5,70.6],[-1.6,67.4],[6.8,63.6]],[[3.4,42.6],[-1.4,37.6],[-9,48]],[[-3.6,12.8],[4.4,10.2],[10,14.6,1]]],
    tasks:[{kind:'card',guard:13},{kind:'flag',time:30,rush:{waves:2,shooters:3,skill:1.05}}]}
]
// From a post's own ground to the city's.
export const out = (site, x, z) => {
  const c = Math.cos(site.yaw), s = Math.sin(site.yaw)
  return {x:site.x+x*c+z*s,z:site.z-x*s+z*c}
}
// Whether a place in the city is in one, or no more than `pad` from it.
export const within = (site, x, z, pad = 0) => {
  const c = Math.cos(site.yaw), s = Math.sin(site.yaw), [a,b] = site.mid ?? [0,0], u = x-site.x, v = z-site.z
  return Math.abs(u*c-v*s-a) < site.w/2+pad && Math.abs(u*s+v*c-b) < site.d/2+pad
}

// The stack every post has, where ammunition is found, and a lesser one:
// [x, z, w, d, h, y].
const STACK = [[4.2,-3,1.25,.75,.6,0],[4.25,-3,1.1,.7,.55,.6],[5.6,-2.9,.95,.95,.8,0],[3.1,-3.1,.7,.5,.4,0],[3.1,-2.35,.8,.4,.35,0]]
const HEAP = [[0,0,1.2,.8,.62,0],[.1,0,1,.7,.5,.62],[-1.1,.1,.8,.8,.7,0]]
const BOX = [6.06,2.44,2.59], DECK = 4.3, SPAN = 1.25
const crates = site => [...site.stack === false ? [] : STACK,...site.crates.flatMap(([x,z]) => HEAP.map(([a,b,...rest]) => [x+a,z+b,...rest]))]
const SLAB = 3
const long = (list = [], thick, h) => list.map(([x,z,l,side]) => side ? [x,z,thick,l,h] : [x,z,l,thick,h])
const boxes = site => (site.boxes ?? []).map(([x,z]) => [x,z,...BOX])

// What stops a man or a round: [x, z, w, d, h, y]. What is worked at there
// may stand turned.
const worked = site => things(site).map(o => { const [w,d,h] = o.size, side = Math.abs(Math.sin(o.turn)) > .5; return [o.x,o.z,side ? d : w,side ? w : d,h] })
const blocks = site => [...worked(site),...long(site.bags,.52,1),...long(site.walls,1.1,1.38),...long(site.slabs,.5,SLAB),...site.barriers.map(([x,z]) => [x,z,2.1,.5,.86]),...site.tents,...boxes(site),...crates(site),
  ...(site.towers ?? []).flatMap(([x,z]) => [[x,z,2*SPAN+.6,2*SPAN+.6,.14,DECK-.07],...[-1,1].flatMap(a => [[x+a*(SPAN+.06),z,.4,2*SPAN+.5,.86,DECK+.07],[x,z+a*(SPAN+.06),2*SPAN+.5,.4,.86,DECK+.07]]),...[-1,1].flatMap(a => [-1,1].map(b => [x+a*SPAN,z+b*SPAN,.2,.2,DECK]))])]
// Where its guards stand: [x, z, how high, which team].
export const stations = site => site.teams.flatMap((team,k) => team.map(([x,z,up]) => [x,z,up ? DECK+.07 : 0,k]))
// The solids, for the city's list before anyone's march reads it.
export const solids = (sites = SITES) => sites.flatMap(site => blocks(site).map(([x,z,w,d,h,y = 0]) => {
  const p = out(site,x,z), low = y ? 0 : .1
  return {x:p.x,z:p.z,y:STREET+(site.y ?? 0)+y-low+(h+low)/2,w,d,h:h+low,yaw:site.yaw,tag:'post'}
}))

function build(site) {
  const pos = [], nor = [], part = [], own = [], index = []
  const add = (g,k,matrix,seed = Math.random()) => {
    if (matrix) g.applyMatrix4(matrix)
    const at = pos.length/3
    pos.push(...g.attributes.position.array)
    nor.push(...g.attributes.normal.array)
    for (let i = 0; i < g.attributes.position.count; i++) { part.push(k); own.push(seed) }
    if (g.index) for (const i of g.index.array) index.push(at+i)
    else for (let i = 0; i < g.attributes.position.count; i++) index.push(at+i)
    g.dispose()
  }
  let n = 7
  const luck = () => { n = (n*16807)%2147483647; return n/2147483647 }
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), one = new T.Vector3(1,1,1)
  const place = (x,y,z,ry = 0,rx = 0,rz = 0) => m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),one).clone()
  const box = (w,h,d) => new T.BoxGeometry(w,h,d)
  // A bag: a ball pushed towards a box, sagging a little over the one below.
  const bag = () => {
    const g = new T.SphereGeometry(1,8,5), a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      const f = (v,k) => Math.sign(v)*Math.abs(v)**k
      a.setXYZ(i,f(a.getX(i),.6)*.305,f(a.getY(i),.7)*.112,f(a.getZ(i),.6)*.215)
    }
    g.computeVertexNormals()
    return g
  }
  for (const [x,z,w,d] of long(site.bags,.52)) {
    const along = Math.max(w,d), side = d > w, count = Math.round(along/.6)
    for (let row = 0; row < 5; row++) for (let k = 0; k < count-(row%2); k++) {
      const s = -along/2+(k+.5+(row%2)*.5)*along/count, off = (luck()-.5)*.05
      add(bag(),0,place(x+(side ? off : s),.1+row*.196,z+(side ? s : off),(side ? Math.PI/2 : 0)+(luck()-.5)*.16,(luck()-.5)*.08,(luck()-.5)*.07),luck())
    }
  }
  // A barrier's section, foot wide and top narrow.
  for (const [x,z] of site.barriers) {
    const w = 2.1, s = new T.Shape([[-.3,0],[.3,0],[.3,.1],[.16,.32],[.11,.86],[-.11,.86],[-.16,.32],[-.3,.1]].map(([a,b]) => new T.Vector2(a,b)))
    add(new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:false}).translate(0,0,-w/2).rotateY(Math.PI/2),1,place(x,0,z,(luck()-.5)*.08),luck())
  }
  // A tent: a ridge along x, one end open.
  for (const [x,z,w,d,h] of site.tents) {
    const low = h*.62, a = w/2, b = d/2
    const face = (...c) => { const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(c.flat(),3)); g.setIndex(c.length === 4 ? [0,1,2,0,2,3,2,1,0,3,2,0] : [0,1,2,2,1,0]); return g }
    const wall = (...c) => { for (const list of [c,[...c].reverse()]) { const g = face(...list); g.setIndex(list.length === 4 ? [0,1,2,0,2,3] : [0,1,2]); g.computeVertexNormals(); add(g,2,place(x,0,z),.4) } }
    wall([-a,low,b],[a,low,b],[a,h,0],[-a,h,0])
    wall([a,low,-b],[-a,low,-b],[-a,h,0],[a,h,0])
    wall([-a,0,b+.12],[a,0,b+.12],[a,low,b],[-a,low,b])
    wall([a,0,-b],[-a,0,-b],[-a,low,-b],[a,low,-b])
    wall([-a,0,-b],[-a,0,b+.12],[-a,low,b],[-a,low,-b])
    wall([-a,low,-b],[-a,low,b],[-a,h,0])
    wall([a,low,b],[a,low,-b],[a,h,0])
    wall([a,0,b+.12],[a,0,.55],[a,low,.45],[a,low,b])
    wall([a,0,-.55],[a,0,-b],[a,low,-b],[a,low,-.45])
    wall([a-.25,0,.6],[a-.25,0,-.6],[a-.25,low,-.6],[a-.25,low,.6])
    for (const [u,v,l] of [[a,0,h],[-a,0,h],[a,b,low],[a,-b,low],[-a,b,low],[-a,-b,low]]) add(new T.CylinderGeometry(.03,.03,l+.05,6),4,place(x+u,l/2,z+v))
  }
  for (const [x,z,w,d,h,y] of crates(site)) {
    const turn = place(0,0,0,(luck()-.5)*.12), seed = luck(), at = (g,k) => add(g.applyMatrix4(turn).translate(x,y,z),k,null,seed)
    at(box(w,h-.02,d).translate(0,h/2,0),3)
    for (const u of [-w/2+.07,w/2-.07]) at(box(.09,h+.01,d+.05).translate(u,h/2,0),3)
    at(box(.16,.07,.03).translate(0,h*.62,d/2+.02),4)
  }
  // Baskets of earth, a wall of them.
  for (const [x,z,w,d,h] of long(site.walls,1.1,1.38)) {
    const l = Math.max(w,d), side = d > w, n = Math.round(l/1.15), g = l/n
    for (let k = 0; k < n; k++) {
      const s = -l/2+(k+.5)*g
      // Each bulges between the wires of its cage.
      const cell = new T.BoxGeometry(g-.1,h,1.02,4,4,4), a = cell.attributes.position
      for (let i = 0; i < a.count; i++) {
        const u = a.getX(i)/(g-.1)*2, v = a.getY(i)/h*2, w = a.getZ(i)/.51
        a.setXYZ(i,a.getX(i)+u*.05*(1-v*v)*(1-w*w),a.getY(i)+(v > .9 ? .07*(1-u*u)*(1-w*w) : 0),a.getZ(i)+w*.09*(1-u*u)*(1-v*v))
      }
      cell.computeVertexNormals()
      add(cell,7,place(x+(side ? 0 : s),h/2,z+(side ? s : 0),(side ? Math.PI/2 : 0)+(luck()-.5)*.03,0,(luck()-.5)*.02),luck())
    }
  }
  // A wall of slabs, each on a foot of its own.
  for (const [x,z,w,d,h] of long(site.slabs,.5,SLAB)) {
    const l = Math.max(w,d), side = d > w, n = Math.round(l/1.6), g = l/n
    for (let k = 0; k < n; k++) {
      const s = -l/2+(k+.5)*g, seed = luck(), at = place(x+(side ? 0 : s),0,z+(side ? s : 0),side ? Math.PI/2 : 0)
      for (const [t,low,high] of [[.5,0,.34],[.3,.34,h]]) add(box(g-.05,high-low,t).translate(0,(low+high)/2,0),1,at,seed)
    }
  }
  for (const [x,z,w,d,h] of boxes(site)) {
    const seed = luck()
    add(box(w-.08,h-.08,d-.08),8,place(x,h/2,z),seed)
    for (const a of [-1,1]) for (const b of [-1,1]) {
      add(box(.16,h,.16),4,place(x+a*(w/2-.08),h/2,z+b*(d/2-.08)),seed)
      add(box(w,.13,.13),4,place(x,a > 0 ? h-.065 : .1,z+b*(d/2-.065)),seed)
      add(box(.13,.13,d),4,place(x+a*(w/2-.065),b > 0 ? h-.065 : .1,z),seed)
    }
  }
  // A tower to be seen from streets away: legs, a deck behind bags, a roof.
  for (const [x,z] of site.towers ?? []) {
    const e = SPAN, roof = DECK+2.5
    for (const a of [-1,1]) for (const b of [-1,1]) {
      add(box(.17,roof,.17),3,place(x+a*e,roof/2,z+b*e),.8)
      add(box(.08,Math.hypot(DECK-.5,2*e),.08),3,place(x+a*e,DECK/2,z,0,b*Math.atan2(2*e,DECK-.5)),.3)
      add(box(.08,Math.hypot(DECK-.5,2*e),.08),3,place(x,DECK/2,z+a*e,0,0,b*Math.atan2(2*e,DECK-.5)),.3)
    }
    add(box(2*e+.6,.14,2*e+.6),3,place(x,DECK,z),.5)
    for (let side = 0; side < 4; side++) for (let row = 0; row < 4; row++) for (let k = 0; k < 5-(row%2); k++) {
      const t = (k-2+(row%2)*.5)*.58, a = side*Math.PI/2
      add(bag(),0,place(x+Math.cos(a)*t+Math.sin(a)*(e+.06),DECK+.18+row*.196,z-Math.sin(a)*t+Math.cos(a)*(e+.06),a+(luck()-.5)*.14),luck())
    }
    for (const b of [-1,1]) add(box(2*e+1,.06,e+.75),2,place(x,roof+.24,z+b*(e/2+.24),0,b*.3),.4)
    for (let k = 0; k < 12; k++) add(box(.5,.05,.05),4,place(x,.35+k*.35,z-e-.12))
    for (const a of [-.25,.25]) add(box(.05,DECK+.9,.05),4,place(x+a,(DECK+.9)/2,z-e-.12))
  }
  // A net on poles, sagging between them.
  for (const [x,z,w,d] of site.nets ?? []) {
    const g = new T.PlaneGeometry(w,d,12,8).rotateX(-Math.PI/2), a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i)/w*2, v = a.getZ(i)/d*2
      a.setY(i,3.25-.42*(1-u*u)*(1-v*v)-.5*Math.max(0,Math.abs(u)+Math.abs(v)-1.55)+(luck()-.5)*.05)
    }
    g.computeVertexNormals()
    add(g,9,place(x,0,z),.5)
    for (const u of [-1,1]) for (const v of [-1,1]) add(new T.CylinderGeometry(.035,.035,3.1,6),4,place(x+u*w*.46,1.55,z+v*d*.46))
  }
  for (const [x,z] of site.lamps) {
    add(new T.CylinderGeometry(.048,.06,3.7,8),4,place(x,1.85,z))
    add(box(1.5,.08,.08),4,place(x,3.6,z))
    for (const u of [-.55,.55]) { add(box(.42,.3,.16),4,place(x+u,3.45,z+.1,0,.45)); add(box(.36,.24,.02),6,place(x+u,3.41,z+.2,0,.45)) }
    add(box(.6,.1,.6),4,place(x,.05,z))
  }
  if (site.mast) {
    // The headquarters' aerial, three-legged, in red and white lengths.
    const [x,z,h] = site.mast
    for (let k = 0; k < 3; k++) {
      const a = k*2.0944
      add(new T.CylinderGeometry(.035,.045,h,6),10,place(x+Math.cos(a)*.3,h/2,z+Math.sin(a)*.3))
    }
    for (let y = .5; y < h; y += .62) for (let k = 0; k < 3; k++) {
      const a = k*2.0944+1.0472
      add(box(.025,.025,.52),10,place(x+Math.cos(a)*.15,y,z+Math.sin(a)*.15,-a))
    }
    for (const [y,l] of [[h-.6,1.9],[h-1.6,1.4],[h-2.4,1.9]]) add(box(l,.04,.04),4,place(x,y,z))
    add(new T.CylinderGeometry(.55,.1,.22,14),4,place(x+.45,h-4.4,z,0,0,-1.3))
    add(new T.SphereGeometry(.11,8,6),6,place(x,h+.08,z))
  }
  if (site.flag) {
    const [x,z,h,k] = site.flag
    add(new T.CylinderGeometry(.045,.06,h,8),4,place(x,h/2,z))
    add(new T.PlaneGeometry(1.7*k,k,14,6).translate(.85*k,0,0),5,place(x+.04,h-.6*k,z)) }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('part',new T.Float32BufferAttribute(part,1))
  g.setAttribute('own',new T.Float32BufferAttribute(own,1))
  g.setIndex(index)
  g.boundingSphere = new T.Sphere(new T.Vector3(site.mid?.[0] ?? 0,4,site.mid?.[1] ?? 0),Math.hypot(site.w,site.d)/2+9)
  return g
}

const vertexShader = /* glsl */`
attribute float part,own;
uniform float time;
uniform vec4 flag;
varying vec3 n_,p_,w_,m_;
varying float part_,own_;
void main(){
  vec3 p=position,n=normal;
  if(part>4.5&&part<5.5){
    float u=(p.x-flag.x-.04)/flag.w,s=sin(u*4.6-time*5.2)*.16*u;
    p.z+=s*flag.w;
    p.y-=u*u*.07*flag.w;
    n=normalize(vec3(-cos(u*4.6-time*5.2)*.55*u,0.,1.));
  }
  part_=part;own_=own;p_=p;m_=normal;
  n_=normalize(mat3(modelMatrix)*n);
  vec4 w=modelMatrix*vec4(p,1.);
  w_=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragmentShader = /* glsl */`
uniform float night,mine,lit;
uniform vec3 sun;
uniform vec4 flag;
uniform vec3 lamps[8];
varying vec3 n_,p_,w_,m_;
varying float part_,own_;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float rough(vec2 p){return noise(p)*.5+noise(p*2.3+7.)*.3+noise(p*5.1+3.)*.2;}
void main(){
  vec3 n=normalize(gl_FrontFacing?n_:-n_),v=normalize(cameraPosition-w_),base;
  vec2 q=abs(m_.y)>.7?p_.xz:abs(m_.x)>abs(m_.z)?p_.zy:p_.xy;
  float near=1.-smoothstep(8.,26.,length(cameraPosition-w_)),shine=0.,wear=rough(q*3.+own_*9.);
  if(part_<.5){
    // Coarse cloth, each bag a little lighter or dirtier than the next.
    float weave=(sin(q.x*430.)*sin(q.y*430.))*.09*near;
    base=mix(vec3(.40,.33,.22),vec3(.50,.43,.31),own_)*(.72+.5*wear+weave)*mix(.62,1.,smoothstep(-.9,.35,m_.y));
  }else if(part_<1.5){
    float stain=smoothstep(.45,.8,rough(vec2(q.x*2.,q.y*.6)+own_*20.));
    base=vec3(.44,.43,.41)*(.72+.45*wear)*mix(1.,.72,stain);
    // Red and white bands along the top.
    if(p_.y>.62&&p_.y<.80&&abs(m_.y)<.6){
      float band=step(.5,fract((p_.x+p_.y)*1.7));
      base=mix(base,mix(vec3(.55,.52,.48),vec3(.46,.05,.04),band),.86*smoothstep(.22,.42,wear));
    }
  }else if(part_<2.5){
    float fold=noise(vec2(q.x*5.,q.y*1.2))*.5+noise(vec2(q.x*13.,q.y*2.))*.25;
    base=vec3(.20,.215,.135)*(.72+.55*fold+.15*wear);
    base*=1.-.35*smoothstep(.02,.0,abs(fract(q.x*.7)-.5)*.6);
  }else if(part_<3.5){
    float plank=fract(q.y*7.),gap=smoothstep(.0,.07,plank)*smoothstep(1.,.93,plank);
    float grain=noise(vec2(q.x*4.,q.y*70.+own_*30.));
    base=mix(vec3(.17,.20,.11),vec3(.27,.25,.14),own_)*(.68+.4*grain+.2*wear)*mix(.45,1.,gap);
  }else if(part_<4.5){
    base=vec3(.085,.09,.095)*(.8+.4*wear);
    shine=.35;
  }else if(part_<5.5){
    // Two pale chevrons on the colour of who holds it, a dark band at the pole.
    float f=(p_.x-flag.x-.04)/flag.w,u=f/1.7,v=abs((p_.y-flag.z)/flag.w+f*f*.07+.6),k=u-.62+v*.62;
    base=mix(vec3(.50,.035,.03),vec3(.05,.36,.17),mine)*(.9+.1*wear);
    if(v<.36&&(abs(k)<.045||abs(k+.16)<.045))base=vec3(.72,.70,.64);
    if(u<.16)base=vec3(.035);
  }else if(part_>6.5&&part_<7.5){
    // Pale cloth bulging in a cage of wire, earth on top.
    float bulge=noise(vec2(q.x*2.2+own_*9.,q.y*2.4)),lines=max(smoothstep(.46,.5,abs(fract(q.x*7.)-.5)),smoothstep(.46,.5,abs(fract(q.y*7.)-.5)));
    base=vec3(.55,.475,.33)*(.66+.42*bulge+.2*wear);
    base=mix(base,vec3(.16,.155,.14),lines*.55*near);
    if(m_.y>.7)base=vec3(.21,.165,.11)*(.6+.8*rough(q*6.+own_*5.));
  }else if(part_>7.5&&part_<8.5){
    // Pressed steel, ribbed, rusting from the seams.
    float rib=sin(q.x*22.),rust=smoothstep(.56,.8,rough(vec2(q.x*1.6+own_*9.,q.y*.7)));
    base=own_<.33?vec3(.15,.19,.11):own_<.66?vec3(.27,.13,.08):vec3(.12,.17,.21);
    base*=(.8+.3*wear)*(abs(m_.y)<.7?.86+.22*smoothstep(-.4,.4,rib):1.);
    base=mix(base,vec3(.20,.095,.045),rust*.7);
    shine=.18;
  }else if(part_>8.5&&part_<9.5){
    float hole=noise(p_.xz*7.),leaf=noise(p_.xz*2.6+4.);
    if(hole<.36)discard;
    base=mix(vec3(.13,.17,.075),vec3(.27,.23,.13),smoothstep(.42,.56,leaf))*(.7+.6*hole);
  }else if(part_>9.5){
    base=mix(vec3(.5,.06,.045),vec3(.6,.59,.55),step(.5,fract(p_.y*.22)));
  }else{
    gl_FragColor=vec4(mix(vec3(.62,.63,.60),mix(vec3(.09,.10,.12),vec3(1.7,1.55,1.2),lit),night),1.);
    return;
  }
  // Dirt off the ground, and the dark where things meet it.
  base=mix(base*vec3(.62,.58,.52),base,smoothstep(.0,.5,p_.y));
  float day=1.-night,light=.40+.20*n.y+.95*max(0.,dot(n,sun))*day;
  // The post's own lamp at night.
  float lamp=0.;
  for(int i=0;i<8;i++){vec3 l=lamps[i]-p_;lamp+=lit*night*4.5/(1.+dot(l,l)*.10);}
  float hot=pow(max(0.,dot(n,normalize(v+sun))),30.)*shine*day;
  vec3 c=base*light*mix(1.2,.42,night)+base*vec3(1.,.86,.6)*lamp*.30+hot;
  gl_FragColor=vec4(c,1.);
}`
// The dark on the ground under it all, near each thing, softly: worked out
// once for each post.
const CELL = .14
function shade(site) {
  const [mx,mz] = site.mid ?? [0,0], nx = Math.ceil((site.w+4)/CELL), nz = Math.ceil((site.d+6)/CELL), data = new Uint8Array(nx*nz)
  for (const [x0,z0,w,d,,y] of [...blocks(site),...site.lamps.map(([x,z]) => [x,z,.6,.6,1])]) {
    if (y) continue
    const x = x0-mx, z = z0-mz
    const i0 = Math.max(0,Math.floor((x-w/2-1.1)/CELL+nx/2)), i1 = Math.min(nx-1,Math.ceil((x+w/2+1.1)/CELL+nx/2))
    const k0 = Math.max(0,Math.floor((z-d/2-1.1)/CELL+nz/2)), k1 = Math.min(nz-1,Math.ceil((z+d/2+1.1)/CELL+nz/2))
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const u = Math.max(0,Math.abs((i+.5-nx/2)*CELL-x)-w/2), v = Math.max(0,Math.abs((k+.5-nz/2)*CELL-z)-d/2)
      data[k*nx+i] = Math.max(data[k*nx+i],158*Math.exp(-4.2*Math.hypot(u,v)))
    }
  }
  const map = new T.DataTexture(data,nx,nz,T.RedFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.unpackAlignment = 1
  map.needsUpdate = true
  return {map,w:nx*CELL,d:nz*CELL,mx,mz}
}
const groundFragment = /* glsl */`
uniform float night;
uniform sampler2D dark;
uniform vec2 size;
varying vec2 at_;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
  float d=texture2D(dark,at_/size+.5).r;
  vec2 rim=size*.5-abs(at_);
  float mud=smoothstep(.42,.75,noise(at_*.7)*.6+noise(at_*2.6)*.4)*.30*smoothstep(1.5,4.5,min(rim.x,rim.y));
  float a=max(d,mud);
  gl_FragColor=vec4(mix(vec3(.17,.14,.10),vec3(.02),d/max(.001,a))*mix(1.,.35,night),a);
}`

export function createPosts(ctx, sites = SITES) {
  const time = {value:0}
  const mark = ctx.mark ?? (m => Object.assign(m,{transparent:true,depthWrite:false}))
  return sites.map(site => {
    const mine = {value:0}, lit = {value:1}, [fx,,fh,fk] = site.flag ?? [0,0,1,1], flag = {value:new T.Vector4(fx,0,fh,fk)}, {map,w,d,mx,mz} = shade(site)
    const lamps = {value:[0,1,2,3,4,5,6,7].map(k => site.lamps[k] ? new T.Vector3(site.lamps[k][0],3.4,site.lamps[k][1]+.2) : new T.Vector3(0,-900,0))}
    // `y`: how far over the street its ground is; `bare`: no dirt is trodden there.
    const floor = STREET+(site.y ?? 0)+.012
    const mesh = new T.Mesh(build(site),new T.ShaderMaterial({name:'Enemy post',side:T.DoubleSide,vertexShader,fragmentShader,uniforms:{night:ctx.u.night,sun:ctx.u.sun,time,mine,lit,flag,lamps}}))
    const dirt = new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(mx,0,mz),mark(new T.ShaderMaterial({name:'Post ground',uniforms:{night:ctx.u.night,dark:{value:map},size:{value:new T.Vector2(w,d)},mid:{value:new T.Vector2(mx,mz)}},
      vertexShader:'uniform vec2 mid; varying vec2 at_; void main(){ at_=position.xz-mid; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:groundFragment})))
    Object.assign(dirt.material,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3})
    mesh.name = site.name
    dirt.name = site.name+' ground'
    for (const o of [mesh,dirt]) {
      o.position.set(site.x,floor,site.z)
      o.rotation.y = site.yaw
      o.userData.dynamic = true
      ctx.scene.add(o)
    }
    dirt.visible = !site.bare
    return {site,light(v) { lit.value = v },hold(ours, dt) { mine.value += (+ours-mine.value)*(1-Math.exp(-2.5*dt)) },time,off(v) { mesh.visible = !v; dirt.visible = !v && !site.bare }}
  })
}
