// The motorbikes on Saigon's streets. They run in the cars' own queues
// (world/street/fleet.js drive), beside them, behind and out in front at
// the lights, on the same clock; each keeps its place across the lane,
// drifts a little, and swings out round whoever stands in the road. They
// have no bodies: nothing is ever run into.
import {DoubleSide,DynamicDrawUsage,Frustum,InstancedBufferAttribute,InstancedMesh,Matrix4,Mesh,PlaneGeometry,InstancedBufferGeometry,ShaderMaterial,Sphere,Vector3} from 'three'
import {Batch,rng} from '../../world/batch.js'
import {drive,halfLength} from '../../world/street/fleet.js'
import {asphalt} from '../../world/street/map.js'
import {RIDES,rideModel} from './moto.js'
import {models} from './fleet.js'
import {parkedBikes} from './parked.js'
import {copies,personGeometry,riderPaint,sendCopies,vehicleGeometry,vehiclePaint} from '../../render/kit.js'

const long = type => models[type] ? models[type].size[2]/2 : halfLength(type)
const body = [0xc4202c,0x1f3f8a,0x23232b,0x23232b,0xf0eee6,0xf0eee6,0x9aa0a8,0x7d2430,0x2f6f8f,0xd8842c,0x3c6b52,0xe3c7b0]
const shirts = [0xf2efe6,0xbcd7ea,0x3f5f8f,0x8f2f3a,0x2f3340,0xe7c35a,0xd98aa0,0x5f8f6a,0x9a8fb8,0xc4673a,0xdfe3e8,0x4b4a56]
const helmets = [0xf4f2ea,0x2b2b33,0xc8303a,0x2f4f86,0xe9b83a,0xf0b7c6,0x5f8f8a,0x8a8d96], riders = [0x19a34a,0x19a34a,0xf26a2a,0x26bdb8]
const pick = (list,r) => list[Math.floor(r()*list.length)]

// The bikes of every queue. {bikes, paths}: paths for drive(), each bike
// with its place across the lane (side, metres to the right).
export function convoy(paths,{seed = 5021,busy = 1} = {}) {
  const r = rng(seed), bikes = [], out = []
  for (const p of paths) {
    const groups = []
    for (const g of p.groups) {
      const line = []
      const add = (offset,side) => {
        const k = r(), kind = k < .42 ? 0 : k < .7 ? 1 : k < .82 ? 2 : 3, own = pick(riders,r)
        const bike = {id:bikes.length,offset,side,kind,lag:.041*Math.max(0,offset)+.12*r(),drift:r()*6.28,
          paint:pick(body,r),shirt:kind === 2 ? own : pick(shirts,r),helmet:kind === 2 && r() < .8 ? own : pick(helmets,r)}
        bikes.push(bike); line.push(bike)
      }
      // Out in front at the lights, up to three abreast.
      const nose = Math.min(.6,...g.line.map(c => c.offset-long(c.type)))
      for (const side of [-.95,.05,1.05]) if (r() < .5*busy) add(nose-1.35-.5*r(),side)
      // Down the right of the cars.
      let tail = .6
      for (const car of g.line) {
        const half = long(car.type)
        tail = car.offset+half
        if (car.type === 'bus' || car.type === 'truck') continue
        for (let v = car.offset-half+.7; v < tail; v += 2.3) if (r() < .5*busy) add(v+.4*r(),1.36)
      }
      // And a loose pack behind.
      for (let v = tail+1.5; v < 29; v += 2.5+.7*r()) for (const side of [-.95,.02,1]) if (r() < .44*busy) add(v+.8*r(),side+.16*(r()-.5))
      if (line.length) groups.push({...g,line})
    }
    out.push({...p,groups})
  }
  return {bikes,paths:out}
}

// How far to the side a bike at rest `side` across its lane goes round
// someone at (along, across) from it, ahead positive, in metres.
export const ROOM = 1.55
export function dodge(along,across,side = 0) {
  if (along < -1.6 || along > 10) return 0
  const gap = across-side
  if (Math.abs(gap) >= ROOM) return 0
  // Round the nearer side.
  return gap >= 0 ? gap-ROOM : gap+ROOM
}

const NEAR = [26,72,235]
// Detailed bikes, each with someone who fits it: [bike, riders, passengers].
const RIGS = [['vino',['vino-f17','vino-f05','vino-m20']],['cub',['cub-m09','cub-b06','cub-m08']],['cubbox',['cub-m09','cub-m08','cub-b06']],['vespa',['vespa-m06','vespa-f13'],['back-f01','back-m02']]]
// How near each of the two drawings of them is used, and how many at most.
const CLOSE = [13,46], ROOMS = [26,150], wheels = ['coat','travel','movement']
function detailed(ctx,kit) {
  const paint = kit.vehiclePaint ??= vehiclePaint(ctx,kit), cloth = riderPaint(ctx,kit), draws = {}, all = []
  const add = (name,make) => { draws[name] = [0,1].map(lod => { const m = make(lod); all.push(m); return m }) }
  for (const name of ['vino','cub','vespa']) add(name,lod => copies(ctx,'Detailed · '+name+' · '+lod,vehicleGeometry(kit,name,lod),paint,ROOMS[lod],wheels))
  add('cubbox',lod => copies(ctx,'Detailed · delivery · '+lod,vehicleGeometry(kit,'cub',lod,[[0,1.06,-.76,.46,.46,.44,3,0,true],[0,1.3,-.76,.48,.03,.46,5]]),paint,ROOMS[lod],wheels))
  for (const [,riders,pillions = []] of RIGS) for (const name of [...riders,...pillions]) draws[name] ?? add(name,lod => copies(ctx,'Detailed · '+name+' · '+lod,personGeometry(kit,name,lod),cloth,ROOMS[lod]))
  // The half helmet everybody wears.
  const hat = lod => { const b = new Batch(), n = lod ? 10 : 20
    const shell = {color:0xffffff,kind:'ceramic'}, rows = lod ? 3 : 6
    for (let i = 0; i < rows; i++) for (let k = 0; k < n; k++) {
      const at = (u,v) => { const a = u/n*Math.PI*2, e = v/rows*Math.PI/2; return [Math.sin(a)*Math.cos(e)*.117,Math.sin(e)*.138,Math.cos(a)*Math.cos(e)*.142] }
      b.quad(at(k,i),at(k+1,i),at(k+1,i+1),at(k,i+1),shell)
    }
    b.box(0,.012,.155,.15,.014,.075,{color:0x2b2b33,kind:'iron'})
    return b.geometry() }
  const shell = ctx.material({name:'Helmets',dynamic:true,bendDecl:'attribute vec4 coat;',bend:'if(surface.x==14.)pigment*=coat.rgb;'})
  add('hat',lod => copies(ctx,'Detailed · helmet · '+lod,hat(lod),shell,2*ROOMS[lod]))
  const m4 = new Matrix4(), lift = new Matrix4()
  const put = (m,at,c,w = 1) => {
    if (m.count === m.instanceMatrix.count) return -1
    const k = m.count++
    m.setMatrixAt(k,at); m.geometry.attributes.coat.setXYZW(k,(c >> 16)/255,(c >> 8 & 255)/255,(c & 255)/255,w)
    return k
  }
  const seat = (name,lod,at,shirt,helmet) => {
    const {skull} = kit.meshes[name]
    if (put(draws[name][lod],at,shirt) < 0) return
    put(draws.hat[lod],m4.multiplyMatrices(at,lift.makeTranslation(skull[0],skull[1]+.012,skull[2]-.004)),helmet)
  }
  return {
    // The far drawing of a rider wears what the near one does.
    match(bikes) { for (const b of bikes) {
      const own = kit.meshes[RIGS[b.kind][1][b.id%RIGS[b.kind][1].length]].shirt
      if (own && b.kind !== 2) b.shirt = own[0] << 16|own[1] << 8|own[2]
    } },
    begin() { for (const m of all) m.count = 0 },
    // False when it is too far, or there is no room: the light one is drawn.
    add(b,d,at,travel) {
      if (d > CLOSE[1]**2) return false
      const [bike,riders,pillions] = RIGS[b.kind]
      let lod = d < CLOSE[0]**2 ? 0 : 1
      if (!lod && draws[bike][0].count === ROOMS[0]) lod = 1
      const m = draws[bike][lod], k = put(m,at,b.kind === 2 ? b.shirt : b.paint)
      if (k < 0) return false
      m.geometry.attributes.travel.setX(k,travel); m.geometry.attributes.movement.setXYZ(k,0,0,0)
      seat(riders[b.id%riders.length],lod,at,b.shirt,b.helmet)
      if (pillions) seat(pillions[b.id%pillions.length],lod,at,b.shirt,helmets[b.id%helmets.length])
      return true
    },
    end() { for (const m of all) sendCopies(m,m.geometry.attributes.travel ? wheels : ['coat']) }
  }
}
export function motorbikes(ctx,made) {
  const {bikes,paths} = convoy(made.paths,{busy:ctx.low ? .4 : .62})
  const positions = drive(paths), n = bikes.length
  const poses = new Float32Array(4*n), speed = new Float32Array(n), swerve = new Float32Array(n), active = [], stirred = new Set()
  const material = ctx.material({name:'Motorbikes',dynamic:true,side:DoubleSide,
    bendDecl:'attribute vec3 coat, shirt, helm;',
    bend:`if (all(greaterThan(color.rgb,vec3(.999)))) {
      if (surface.x==3.) pigment*=coat;
      else if (surface.x==9.) pigment*=shirt;
      else if (surface.x==14.) pigment*=helm;
    }`})
  const caps = ctx.low ? [40,90,200] : [90,220,640]
  const meshes = RIDES.map(kind => [0,1,2].map(lod => {
    const m = new InstancedMesh(rideModel(kind,lod).geometry(),material,caps[lod])
    for (const name of ['coat','shirt','helm']) m.geometry.setAttribute(name,new InstancedBufferAttribute(new Float32Array(3*caps[lod]),3).setUsage(DynamicDrawUsage))
    m.instanceMatrix.setUsage(DynamicDrawUsage)
    m.name = 'Motorbike · '+kind+' · '+lod
    m.frustumCulled = false; m.userData.dynamic = true; m.count = 0
    ctx.scene.add(m)
    return m
  }))
  const shade = shadows(ctx,320)
  const clip = new Matrix4(), frustum = new Frustum(), ball = new Sphere(new Vector3(),1.4)
  const near = positions.narrow?.()
  const rolled = new Float32Array(n)
  let kit = null
  ctx.parkedRows = ctx.kit ? new Map() : null
  ctx.kit?.then(k => { if (k) { kit = detailed(ctx,k); kit.match(bikes); parkedBikes(ctx,k,k.vehiclePaint) } else ctx.parkedRows = null })
  const state = {bikes,active,poses,speed,swerve,drawn:0,near:0}
  const tint = (attribute,k,c) => attribute.setXYZ(k,(c >> 16)/255,(c >> 8 & 255)/255,(c & 255)/255)
  ctx.tick((t,dt,camera,player) => {
    const eye = camera.position, reach = NEAR[2]*(ctx.quality?.crowd ?? 1)
    positions(poses,t,null,speed,null,eye,reach,active,near)
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(clip)
    for (const list of meshes) for (const m of list) m.count = 0
    kit?.begin()
    const ground = player && player.y < asphalt+2.6, ease = 1-Math.exp(-5*Math.min(.1,Math.max(0,dt || 0)))
    let dark = 0, close = 0
    state.drawn = 0
    for (const id of active) {
      const b = bikes[id], j = 4*id, dx = poses[j+2], dz = poses[j+3], v = speed[id]
      let x = poses[j], z = poses[j+1]
      if (Math.abs(x-eye.x) < 150 && Math.abs(z-eye.z) < 150) close++
      let want = 0
      if (ground) {
        const px = player.x-x, pz = player.z-z
        if (px*px+pz*pz < 144) want = dodge(px*dx+pz*dz,-px*dz+pz*dx,b.side)
      }
      if (want || swerve[id]) {
        const before = swerve[id]
        swerve[id] += (want-before)*ease
        if (!want && Math.abs(swerve[id]) < .01) swerve[id] = 0
      }
      const weave = .13*Math.min(1,v/4)*Math.sin(t*.7+b.drift), side = b.side+swerve[id]+weave
      x += -dz*side; z += dx*side
      ball.center.set(x,asphalt+.9,z)
      const d = (x-eye.x)**2+(eye.y-asphalt)**2+(z-eye.z)**2
      if (d > reach*reach || !frustum.intersectsSphere(ball)) continue
      state.drawn++
      // Turned a little into the way it is going across, and leant with it.
      const turn = (want-swerve[id])*.16+.05*Math.min(1,v/4)*Math.cos(t*.7+b.drift), lean = -turn*.7
      const c = Math.cos(turn), s = Math.sin(turn), fx = dx*c-dz*s, fz = dz*c+dx*s, cl = Math.cos(lean), sl = Math.sin(lean)
      // Columns: the model's x (its left: up x forward), y and z.
      clip.set(fz*cl,-fz*sl,fx,x, sl,cl,0,asphalt, -fx*cl,fx*sl,fz,z, 0,0,0,1)
      if (dark < 320 && d < 70*70) shade.pose.setXYZW(dark++,x,z,fx,fz)
      rolled[id] = (rolled[id]+v*Math.min(.1,Math.max(0,dt || 0)))%1000
      if (kit?.add(b,d,clip,rolled[id])) continue
      const lod = d < NEAR[0]**2 ? 0 : d < NEAR[1]**2 ? 1 : 2, m = meshes[b.kind][lod]
      if (m.count === caps[lod]) continue
      const k = m.count++
      m.setMatrixAt(k,clip)
      const g = m.geometry.attributes
      tint(g.coat,k,b.paint); tint(g.shirt,k,b.shirt); tint(g.helm,k,b.helmet)
    }
    state.near = close
    kit?.end()
    shade.geometry.instanceCount = dark
    if (dark) send(shade.pose,dark)
    for (const list of meshes) for (const m of list) {
      m.visible = m.count > 0
      if (!m.visible) continue
      send(m.instanceMatrix,m.count)
      for (const name of ['coat','shirt','helm']) send(m.geometry.attributes[name],m.count)
    }
  })
  return state
}
function send(a,count) {
  a.clearUpdateRanges(); a.addUpdateRange(0,a.itemSize*count); a.needsUpdate = true
}
// A soft dark patch under each bike.
function shadows(ctx,capacity) {
  const quad = new PlaneGeometry(1,1), geometry = new InstancedBufferGeometry()
  geometry.setAttribute('position',quad.attributes.position); geometry.setIndex(quad.index)
  const pose = new InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(DynamicDrawUsage)
  geometry.setAttribute('pose',pose); geometry.instanceCount = 0
  const mesh = new Mesh(geometry,new ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 pose; varying vec2 at;
      void main(){ at=position.xy*2.; vec2 p=vec2(position.x*1.1,position.y*2.4);
        vec2 q=pose.xy+vec2(pose.w,-pose.z)*p.x-pose.zw*p.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(q.x,${(asphalt+.036).toFixed(3)},q.y,1.); }`,
    fragmentShader:'varying vec2 at; void main(){ gl_FragColor=vec4(.042,.027,.098,.62*(1.-smoothstep(.25,1.,length(at)))); }'}))
  mesh.name = 'Motorbike shadows'; mesh.frustumCulled = false; mesh.userData.dynamic = true; mesh.renderOrder = -1
  ctx.scene.add(mesh)
  return {geometry,pose}
}
