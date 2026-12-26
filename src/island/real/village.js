// The Swiss village as it is shown: every house, the church and the lane in
// full detail near the player (alpine.js, built by the island's workers),
// and the same ones plain from further off. The houses are copies of three.
import {BufferGeometry,BufferAttribute,InstancedMesh,Matrix4,Mesh,Vector3} from 'three'
import {STREET} from '../water/kit.js'
import {Real} from './build.js'
import {HOUSES,SLOPE,NAVE,TOWER,BASE,TALL,wallOf,chalet,plainChalet,station,STATION,church,bench,table,crate,barrel,lamp,bunting} from './alpine.js'

export const LANE = {x:4109.5,half:3.4,from:-478,to:-234}, CHURCH = [4090,-344], CENTRE = [4109,-352]
// [kind, x, z, yaw] of each house: both sides of the lane, but for the square.
export const STANDS = (() => {
  const out = [], turn = [.03,-.05,.02,.06,-.03,0,-.06,.04]
  ;[-468,-450.5,-433,-415.5,-398,-292,-274.5,-257].forEach((z,i) => { const k = [0,1,2,0,2,1,0,2][i], d = HOUSES[k].d; out.push([k,LANE.x-7.2-d/2,z,Math.PI/2+turn[i]]) })
  ;[-466,-448.5,-431,-413.5,-396,-290,-272.5,-255].forEach((z,i) => { const k = [2,0,1,2,0,2,1,0][i], d = HOUSES[k].d; out.push([k,LANE.x+7.2+d/2,z,-Math.PI/2+turn[7-i]]) })
  return out
})()
export const LAMPS = [-474,-457,-440,-423,-406,-388,-300,-283,-266,-248].map((z,i) => [LANE.x+(i%2 ? 4.5 : -4.5),z,i%2 ? Math.PI : 0]).map(([x,z,r]) => [x,z,r+Math.PI/2])
// The lamp's flame, for the light it gives: out over the lane from its foot.
export const flame = ([x,z,ry]) => [x+Math.sin(ry)*.5,STREET+2.78,z+Math.cos(ry)*.5]

// Lucerne's bridge, bend by bend, from the shore to the castle; the cable
// cars' station; the fountain.
export const WALK = [[4297,-430],[4338,-420],[4382,-388],[4420,-352],[4458,-322]], CARS = [4132,-338], FOUNTAIN = [4120,-344]

function lane(R,{low}) {
  R.at(CARS[0],STREET,CARS[1],0,() => station(R,{low}))
  for (let i = 0; i+1 < WALK.length; i++) {
    const [ax,az] = WALK[i], [cx,cz] = WALK[i+1], l = Math.hypot(cx-ax,cz-az)+2
    R.at((ax+cx)/2,STREET+2.45,(az+cz)/2,Math.atan2(cx-ax,cz-az),() => { for (const s of [1,-1]) for (let v = -l/2+1; v < l/2-.5; v += 2) for (const k of [0,1]) R.card(k,s*(3.12+k*.14),-.06*k,v+k*.5,2.1,.6-k*.06,{ry:s*Math.PI/2,lean:.06+k*.1}) })
  }
  R.at(FOUNTAIN[0],STREET,FOUNTAIN[1],0,() => { for (let i = 0; i < 9; i++) { const a = i*2*Math.PI/9; R.card(i%2,Math.sin(a)*2.95,.86,Math.cos(a)*2.95,1.9,.55,{ry:a,lean:.12}) } })
  const S = STREET+.13, o = {low}
  R.at(0,S,0,0,() => {
    // The gutters' long stones, and doorsteps' worth of things.
    for (const s of [1,-1]) for (let z = LANE.from; z < LANE.to; z += low ? 2.6 : .92) if (Math.abs(z+344) > 27) R.box('stone',.26,.18,(low ? 2.5 : .86)+R.rnd()*.05,{x:LANE.x+s*LANE.half+(R.rnd()-.5)*.03,y:.04+R.rnd()*.02,z,ry:(R.rnd()-.5)*.03,skip:'d',tone:1.5})
    R.shade()
    for (const [x,z,r] of LAMPS) lamp(R,x,z,r)
    STANDS.forEach(([k,x,z],i) => {
      const s = x < LANE.x ? -1 : 1, X = LANE.x+s*4.9, face = -s*Math.PI/2
      if (i%3 === 0) { bench(R,X+s*.3,z+5.2,face); barrel(R,X+s*.2,0,z+6.8) }
      if (i%3 === 1) { crate(R,X+s*.4,0,z-5.4,.3); crate(R,X+s*.4,.45,z-5.4,.9,.5); crate(R,X+s*.2,0,z-6.3,1.2,.5); R.card(0,X+s*.4,.8,z-5.4,.7,.42) }
      if (i%3 === 2) table(R,X+s*.1,z+5.8,Math.PI/2+.1)
      // A little grass at the foot of the walls, no more.
      if (!low) for (const e of [1,-1]) R.card(2,X+s*2.35,-.02,z+e*3.4,3,.34,{tall:.42,ry:face,tone:1.5})
      R.card(3,X+s*2.3,-.03,z+(i%2 ? 6.9 : -6.9),2,.95,{ry:face,tone:1.35}); R.card(3,X+s*2.7,-.03,z+(i%2 ? 7.2 : -7.2),2,1.1,{ry:face+.6,tone:1.2})
    })
    for (let i = 0; i < 20; i++) { const x = i%2 ? 4079+R.rnd()*4 : 4141+R.rnd()*16, z = -484+i*12.8; if (Math.abs(z+344) > 30) R.spruce(x,-.2,z,11+R.rnd()*8,i) }
    // Tables in the square.
    for (const [x,z,r] of [[4128,-362,.2],[4133,-366,1.1],[4108,-326,.4],[4112,-321,1.4]]) table(R,x,z,r)
    R.shade()
    for (const z of [-459,-424,-300,-266]) bunting(R,[LANE.x-8,7.6,z],[LANE.x+8,7.4,z-1.4],.9)
  })
}
function plainChurch(R) {
  const {w,d,wall} = NAVE, half = TOWER.w/2, H = TOWER.h, rise = w/2*.95, run = w/2+.8, ridge = wall+rise+.2, D = d/2+.7
  R.at(0,0,-9,0,() => {
    R.box('plaster',w,wall,d,{y:wall/2,skip:'ud'}); R.box('stone',w+.24,1.1,d+.24,{y:.55})
    for (const s of [1,-1]) { const z = s*d/2, g = [[-w/2,wall,z],[w/2,wall,z],[0,wall+rise,z]], q = [[s*run,ridge-run*.95,D],[s*run,ridge-run*.95,-D],[0,ridge,-D],[0,ridge,D]]; R.face('plaster',s > 0 ? g : [g[1],g[0],g[2]]); R.face('roof',s > 0 ? q : q.reverse()); for (let i = 0; i < 4; i++) R.at(0,0,0,s*Math.PI/2,() => R.box('lit',1.3,5,.1,{x:-7.2+i*4.8,y:5.4,z:w/2+.02})) }
  })
  R.at(0,0,4,0,() => {
    R.box('plaster',TOWER.w,H,TOWER.w,{y:H/2,skip:'ud'}); for (const y of [.75,10.4,19.6,H]) R.box('stone',TOWER.w+.5,y < 1 ? 1.5 : .36,TOWER.w+.5,{y})
    for (let q = 0; q < 4; q++) R.at(0,0,0,q*Math.PI/2,() => { R.at(0,16,half+.06,-Math.PI/2,() => R.bar('white',.1,1.75,{sides:16})); for (const s of [1,-1]) R.box('beam',1.4,3.4,.1,{x:s*1.35,y:24.6,z:half+.03}); const a = half+.8, b = a*.42, m = H+7; R.face('roof',[[-a,H,a],[a,H,a],[b,m,b],[-b,m,b]]); R.face('roof',[[-b,m,b],[b,m,b],[0,H+TOWER.spire,0]]) })
  })
  R.shade(.6)
}
function plainStation(R) {
  const {w,d,wall} = STATION, run = w/2+1.15, ridge = wall+w/2*SLOPE+.2, D = d/2+1.6
  R.box('stone',w+.2,1.5,d+.2,{y:.75}); R.box('wood',w+.2,wall-1.5,d+.2,{y:wall/2+.75,skip:'ud'})
  for (const s of [1,-1]) {
    const z = s*(d/2+.05), g = [[-w/2,wall,z],[w/2,wall,z],[0,ridge-.2,z]], q = [[s*run,ridge-run*SLOPE,D],[s*run,ridge-run*SLOPE,-D],[0,ridge,-D],[0,ridge,D]]
    R.face('wood',s > 0 ? g : [g[1],g[0],g[2]],{tone:.85}); R.face('roof',s > 0 ? q : q.reverse())
  }
  for (const i of [-2,-1,1,2]) R.box('lit',2,3,.1,{x:i*2.75,y:3.6,z:d/2+.12})
  R.shade(.6)
}
// What a worker is asked for: a house, the church, or the lane.
export function detail({what,low = false}) {
  const R = new Real(77+what.length)
  if (what === 'lane') lane(R,{low})
  else if (what === 'church') R.at(CHURCH[0],STREET,CHURCH[1],Math.PI/2,() => church(R,{low}))
  else chalet(R,HOUSES[+what.at(-1)],{low})
  return R.geometry()
}

// Their bodies, as they are drawn: walls, roofs to land on, balconies.
function roofBody(S,w,d,wall,{over,out,slope,v = 0}) {
  const run = w/2+over, ridge = wall+w/2*slope+.24, yaw = S.frame.yaw+Math.PI/2
  for (const s of [1,-1]) { const [x,y,z] = S.world(s*run/2,ridge-run*slope/2-.3,v); S.box.list.push({x,y,z,w:d+2*out,h:.6,d:run,yaw,slope:-s*slope,tag:'building',grip:true,roof:true,camera:true}) }
}
export function bodies(S) {
  for (const [k,x,z,yaw] of STANDS) S.at(x,STREET,z,yaw,() => {
    const {w,d,floors} = HOUSES[k], wall = wallOf(HOUSES[k])
    S.mass(0,-.5,0,w+.2,wall+.5,d+.2,null); roofBody(S,w,d,wall,{over:1.15,out:1.7,slope:SLOPE}); S.mass(-w*.2,wall,-d*.12,.95,w/2*SLOPE+1.1,.95,null)
    for (let i = 0; i < floors; i++) S.mass(0,BASE+TALL*i,d/2+.65,i ? w*.74 : w+.5,.18,1.3,null)
    S.bulb(1.1,2.5,d/2+.5,.13,0xffb866,1)
  })
  S.at(CHURCH[0],STREET,CHURCH[1],Math.PI/2,() => {
    S.mass(0,-1,-9,NAVE.w,NAVE.wall+1,NAVE.d,null); roofBody(S,NAVE.w,NAVE.d,NAVE.wall,{over:.8,out:.7,slope:.95,v:-9}); S.mass(0,-1,4,TOWER.w,TOWER.h+1,TOWER.w,null)
    for (let i = 0; i < 4; i++) S.drum(0,TOWER.h+i*6,4,6,[3.1,1.9,1.3,.7][i],null)
    S.bulb(0,28.2,7.8,.3,0xffd898,1)
  })
  for (const l of LAMPS) { S.lamps.bulb(flame(l),.17,0xffb866,1,null) }
}

const none = () => new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array(0),3)).setIndex(new BufferAttribute(new Uint16Array(0),1))
// The meshes: [plain and full] of each kind of house, the church, the lane.
export function show(ctx,paint) {
  const low = !!ctx.low, NEAR = low ? 80 : 150, WHOLE = low ? 220 : 420, M = new Matrix4(), up = new Vector3(0,1,0), out = [], houses = [], singles = []
  const settle = (mesh,name,shadow = true) => { mesh.name = name; mesh.matrixAutoUpdate = false; mesh.userData.dynamic = false; mesh.castShadow = shadow; mesh.frustumCulled = false; out.push(mesh); return mesh }
  const part = (mesh,what,show) => {
    const make = {maker:'detail',what,low}
    if (!ctx.approach) { mesh.geometry = detail(make); return {up:true} }
    const p = ctx.approach({name:mesh.name,at:CENTRE,show,make})
    p.hold(mesh)
    return p
  }
  const plainly = (draw,seed) => { const R = new Real(seed); draw(R); return R.geometry() }
  HOUSES.forEach((o,k) => {
    const at = STANDS.filter(s => s[0] === k), full = settle(new InstancedMesh(none(),paint,at.length),'Village · house '+k), plain = settle(new InstancedMesh(plainly(R => plainChalet(R,o),31+k),paint,at.length),'Village · house '+k+' · plain')
    full.count = 0
    houses.push({full,plain,part:part(full,'house'+k,WHOLE),at:at.map(([,x,z,yaw]) => ({x,z,m:new Matrix4().makeRotationAxis(up,yaw).setPosition(x,STREET,z)})),told:''})
  })
  { const full = settle(new Mesh(none(),paint),'Village · church'), plain = settle(new Mesh(plainly(R => R.at(CHURCH[0],STREET,CHURCH[1],Math.PI/2,() => plainChurch(R)),41),paint),'Village · church · plain'); singles.push({full,plain,part:part(full,'church',WHOLE)}) }
  { const full = settle(new Mesh(none(),paint),'Village · lane'); const plain = settle(new Mesh(plainly(R => R.at(CARS[0],STREET,CARS[1],0,() => plainStation(R)),43),paint),'Village · station · plain'); singles.push({full,plain,part:part(full,'lane',WHOLE)}) }
  // The lamps light what is near them at night.
  for (const l of LAMPS) { const [x,y,z] = flame(l); ctx.light?.(x,y,z,13,0xffa552,1.15) }
  // The square, the bridge and the castle's foot.
  for (const [x,y,z,r] of [[4126,4.5,-329,17],[4120,3,-349,12],[4104,4,-344,15],...WALK.map(([x,z]) => [x,4.6,z,17]),[4456,3,-276,24],[4478,3,-266,24],[4500,3,-268,24]]) ctx.light?.(x,STREET+y,z,r,0xffa552,1.1)
  function step(p) {
    const d = Math.hypot(p.x-CENTRE[0],p.z-CENTRE[1])
    let changed = false
    for (const h of houses) {
      const near = h.part.up ? h.at.map(a => Math.hypot(p.x-a.x,p.z-a.z) < NEAR+(h.told[h.at.indexOf(a)] === '1' ? 20 : 0)) : h.at.map(() => false), told = near.map(Number).join('')
      if (told === h.told) continue
      h.told = told; changed = true
      let a = 0, b = 0
      h.at.forEach((s,i) => near[i] ? h.full.setMatrixAt(a++,s.m) : h.plain.setMatrixAt(b++,s.m))
      h.full.count = a; h.plain.count = b; h.full.visible = a > 0; h.plain.visible = b > 0
      h.full.instanceMatrix.needsUpdate = h.plain.instanceMatrix.needsUpdate = true
    }
    for (const s of singles) {
      const on = s.part.up && d < WHOLE
      if (s.full.visible === on && (!s.plain || s.plain.visible === !on)) continue
      s.full.visible = on; if (s.plain) s.plain.visible = !on
      changed = true
    }
    if (changed && d < 500) ctx.relight?.()
  }
  step({x:1e6,z:0})
  ctx.tick((t,dt,camera) => { if (camera) step(camera.position) })
  return out
}
