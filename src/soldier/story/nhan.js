// Nhạn, small and quick, before the power station (chapter 8). She is gone in
// a puff of smoke and somewhere else again; there is a red strip along the
// ground, and she comes along it, blade first. Who steps out of it has her:
// she stumbles, and stands there open. From the second step on she comes twice.
// Then she throws as well: three strips, with room between them, or behind what
// stands about; and comes after that.
import * as T from 'three'
import {dagger} from '../../ordnance/knife.js'
import {inside} from '../danger.js'

// Seconds: not to be seen, warning of a rush and of a throw, how long she
// stands open once she has missed, and once she has not.
export const AWAY = 1.15, RUSH = .92, THROW = 1.0, OPEN = 2.3, BRIEF = 1.0
// Metres a second, of hers and of a blade; how wide what she sweeps is, half of it.
export const SPEED = 17, FLY = 34, WIDE = .85, THIN = .42, SPLAY = .23
export const HARM = 58, CUT = 30
// What goes through while she is not open.
export const QUICK = .4
const DEEP = 40, MOST = 5

/* `first`: [x, z, y]; `centre`: [x, z, r] what she does not leave. */
export function nhanSpec(ctx, {first, yaw = 0, exit, centre, y = -19.2}) {
  const a = new T.Vector3(), b = new T.Vector3(), m = new T.Matrix4(), q = new T.Quaternion(), one = new T.Vector3(1,1,1)
  const mesh = new T.InstancedMesh(dagger(),new T.ShaderMaterial({name:'Blades',uniforms:{night:ctx.u.night,sun:ctx.u.sun},
    vertexShader:'varying vec3 n_; varying float y_; void main(){ y_=position.y; n_=mat3(modelMatrix)*mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader:'uniform float night; uniform vec3 sun; varying vec3 n_; varying float y_; void main(){ vec3 n=normalize(n_); vec3 c=y_<.066?vec3(.045):vec3(.62,.65,.70); gl_FragColor=vec4(c*(.45+.25*n.y+.7*max(0.,dot(n,sun))*(1.-night))*mix(1.2,.62,night),1.); }'}),2+MOST)
  Object.assign(mesh,{name:'Blades',frustumCulled:false,visible:false,count:0})
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  const forth = new T.Matrix4().makeRotationX(Math.PI/2)
  // In the air: {x, y, z, yaw, left, hit: whom it has met}.
  let flying = []
  const ground = (r, x, z) => (r.env.ground.height?.(x,z) ?? y)

  // How far it is free from there that way, at so much over the ground.
  function free(r, x, z, yaw, long, high) {
    a.set(x,ground(r,x,z)+high,z); b.set(x-Math.sin(yaw)*long,a.y,z-Math.cos(yaw)*long)
    return Math.min(long,r.env.motor.geo.cast(a,b,.18,false))
  }
  function put(r, x, z) {
    const {march} = r.man
    march.position.set(x,ground(r,x,z)+.02,z)
    march.velocity.set(0,0,0)
  }
  // She is where `data.p` says, and nowhere while she is `gone`.
  function hold(r) {
    const {man, data:d} = r, {march} = man
    if (!d.p) return
    put(r,d.p[0],d.p[1])
    if (d.gone) march.position.y -= DEEP
    march.runSpeed = r.mode === 'dash' ? 8.5 : 0
    Object.assign(march.action,{mode:'ground',back:false,twist:0,push:0})
    march.yaw = r.yaw+Math.PI
    man.low = r.mode === 'poise' ? .55 : 0
  }
  function vanish(r) {
    const {man, data:d} = r
    d.p = [man.march.position.x,man.march.position.z]
    r.smoke({x:d.p[0],y:ground(r,...d.p),z:d.p[1]},26)
    d.gone = true
    man.daze = 0
    man.aim = false
    r.danger.off()
    man.aboard = () => hold(r)
    hold(r)
    r.turn('away')
  }
  // Someone of the squad, by turns; and a place some way from him that has him in sight.
  function appear(r, near = 11) {
    const {data:d} = r, up = r.crew.up(), c = d.prey = up.length ? up[Math.floor(Math.random()*up.length)] : r.at(), {x, z} = c.position
    let best = null
    for (let k = 0; k < 9; k++) {
      const turn = Math.random()*Math.PI*2, l = near+Math.random()*3, s = r.env.ground.settle(x+Math.sin(turn)*l,z+Math.cos(turn)*l)
      if (!s) continue
      const sx = s[0]+.5, sz = s[1]+.5, gap = Math.hypot(sx-x,sz-z), way = Math.atan2(sx-x,sz-z)
      const cost = (free(r,sx,sz,way,gap,.95) < gap-.6 ? 20 : 0)+Math.max(0,7-gap)*4+Math.max(0,Math.hypot(sx-centre[0],sz-centre[1])-centre[2])*2
      if (!best || cost < best.cost) best = {cost,p:[sx,sz]}
    }
    if (best) d.p = best.p
    d.gone = false
    r.man.prey = c
    r.yaw = r.man.yaw = Math.atan2(d.p[0]-x,d.p[1]-z)
    hold(r)
    r.smoke({x:d.p[0],y:ground(r,...d.p),z:d.p[1]},16)
  }
  const strip = (r, k, yaw, long, wide, near) => { const [x,z] = r.data.p; r.danger.put(k,{kind:'strip',x,y:ground(r,x,z),z,yaw,long,wide,near}) }
  function poise(r) {
    const {data:d} = r, {x, z} = d.prey.position, gap = Math.hypot(x-d.p[0],z-d.p[1])
    r.yaw = Math.atan2(d.p[0]-x,d.p[1]-z)
    d.long = free(r,...d.p,r.yaw,gap+5.5,.7)
    d.met = new Set()
    strip(r,0,r.yaw,d.long,WIDE,0)
    r.env.far('pin',r.man.march.position,8)
    r.turn('poise')
  }
  function dash(r, dt) {
    const {man, data:d} = r, s = [-Math.sin(r.yaw),-Math.cos(r.yaw)], by = Math.min(SPEED*dt,d.long-d.gone_)
    d.gone_ += by
    d.p = [d.p[0]+s[0]*by,d.p[1]+s[1]*by]
    for (const c of r.crew.up()) if (!d.met.has(c) && Math.hypot(c.position.x-d.p[0],c.position.z-d.p[1]) < WIDE+.35 && Math.abs(c.position.y-man.march.position.y) < 1.6) { d.met.add(c); r.hurt(c,HARM); r.env.far('stab',c.position,4) }
    if (d.gone_ < d.long-.05) return
    r.danger.off()
    d.rush--
    if (d.rush > 0) return poise(r)
    r.open(d.met.size ? BRIEF : OPEN)
    r.turn('open')
  }
  const rushes = r => r.boss.step > 1 ? 2 : 1
  function first_(r, dt) {
    const {data:d} = r
    // Reeling from a flash of the squad's: open, wherever she is.
    if (r.opened && r.mode !== 'open' && !d.gone) { r.danger.off(); r.turn('open') }
    if (r.mode === 'away') { if (r.t > AWAY) { appear(r); d.rush = rushes(r); poise(r) } }
    else if (r.mode === 'poise') { strip(r,0,r.yaw,d.long,WIDE,r.t/RUSH); if (r.t >= RUSH) { d.gone_ = 0; r.env.far('slash',r.man.march.position,6); r.turn('dash') } }
    else if (r.mode === 'dash') dash(r,dt)
    else if (!r.opened) vanish(r)
  }
  function second(r, dt) {
    const {data:d} = r
    if (r.mode !== 'cast' && (r.mode !== 'away' || (d.casts ?? 0) >= 2)) { if (r.mode === 'dash' && r.t < dt*1.5) d.casts = 0; return first_(r,dt) }
    if (r.opened && r.mode === 'cast') { r.danger.off(); r.turn('open'); return }
    if (r.mode === 'away') {
      if (r.t < AWAY*.7) return
      appear(r,13)
      d.rows = [-1,0,1].map(k => { const yaw = r.yaw+(k+(d.casts ? .5 : 0))*SPLAY; return {yaw,long:free(r,...d.p,yaw,24,.95)} })
      r.env.far('pin',r.man.march.position,8)
      r.turn('cast')
    }
    for (const [k,row] of d.rows.entries()) strip(r,k,row.yaw,row.long,THIN,r.t/THROW)
    if (r.t < THROW) return
    for (const row of d.rows) flying.push({x:d.p[0],y:ground(r,...d.p)+1.1,z:d.p[1],yaw:row.yaw,left:row.long,hit:false})
    flying = flying.slice(-MOST)
    r.env.far('slash',r.man.march.position,6)
    r.danger.off()
    d.casts = (d.casts ?? 0)+1
    vanish(r)
  }
  function fly(r, dt) {
    for (const f of flying) {
      const by = Math.min(FLY*dt,f.left), was = {kind:'strip',x:f.x,z:f.z,yaw:f.yaw,long:by,wide:THIN}
      if (!f.hit) for (const c of r.crew.up()) if (inside(was,c.position.x,c.position.z,.2) && Math.abs(c.position.y+.9-f.y) < 1.4) { f.hit = true; r.hurt(c,CUT) }
      f.x -= Math.sin(f.yaw)*by; f.z -= Math.cos(f.yaw)*by; f.left -= by
      if (f.left < .01 && !f.hit) r.env.marks?.hit?.(a.set(f.x,f.y,f.z).clone(),b.set(Math.sin(f.yaw),0,Math.cos(f.yaw)).clone(),{small:true})
    }
    flying = flying.filter(f => f.left > .01 && !f.hit)
  }
  // From the smoke on, wherever she stands.
  function begin(r) { r.data = {casts:0}; flying = []; vanish(r) }
  const leave = r => { const {data:d, man} = r; if (d.gone && d.p) { d.gone = false; put(r,...d.p) } man.aboard = null; flying = [] }
  return {id:'nhan',name:'Nhạn',about:'Đồng đội cũ, giờ làm việc cho Hoàn Cầu',gun:'pistol',hold:'one',worth:2,first,yaw,exit,skill:2,range:9,
    parts:[
      {whole:1500,steps:5,hint:['Vệt đỏ là lối Nhạn sẽ lao tới','Bước ra khỏi vệt: lao hụt là cô ấy loạng choạng, bắn ngay'],begin,step:first_,turned:vanish},
      {whole:1500,steps:5,hint:['Nhạn ném dao rồi mới lao tới','Đứng giữa hai vệt, hoặc sau bao cát, chờ cô ấy lao hụt'],begin,step:second,turned:vanish}],
    mail:r => r.data.gone ? 0 : r.opened ? 1 : QUICK,
    show(r, dt) {
      const {man, boss} = r, {gun} = man.figure, there = man.on
      if (!r.env.foes.following) fly(r,dt)
      gun.visible = !there
      let n = 0
      if (there) { gun.updateWorldMatrix(true,false); mesh.setMatrixAt(n++,m.multiplyMatrices(gun.matrixWorld,forth)) }
      for (const f of flying) mesh.setMatrixAt(n++,m.compose(a.set(f.x,f.y,f.z),q.setFromEuler(new T.Euler(-Math.PI/2,f.yaw,0,'YXZ')),one))
      mesh.count = n
      mesh.visible = n > 0
      if (n) mesh.instanceMatrix.needsUpdate = true
    },
    off(r) { leave(r) },
    pack:() => flying.map(f => [f.x,f.y,f.z,f.yaw].map(v => Math.round(v*100)/100)),
    watch(r, more) { flying = Array.isArray(more) ? more.filter(f => Array.isArray(f) && f.length === 4 && f.every(Number.isFinite)).slice(0,MOST).map(([x,y,z,yaw]) => ({x,y,z,yaw,left:1,hit:false})) : [] }}
}
