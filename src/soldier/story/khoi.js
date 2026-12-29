// Colonel Khôi: a long coat in charcoal, the shirt and the band on the arm in
// the same dark red as those he trained, the falcon still on his beret. In chapter 6 he only stands out of reach, speaks and goes in.
import * as T from 'three'
import {createFigure} from '../figure.js'
import {soldierPaint} from '../paint.js'
import {createCast} from '../cast.js'

// [cloth, armour, rest]: how light each is; and his lenses.
export const LOOK = {cloth:'vec3(.150,.152,.160)',armour:'vec3(.085,.086,.092)',lens:'vec3(.40,.36,.30)'}
export function khoiPaint(ctx, kit, body) {
  const m = soldierPaint(ctx,kit,body), put = (a, b) => {
    if (!m.fragmentShader.includes(a)) throw Error('Khôi: the soldier’s paint has changed')
    m.fragmentShader = m.fragmentShader.replace(a,() => b)
  }
  m.name = 'Khôi '+(body ? 'body' : 'rifle')
  // The player's own flash and wet are not his.
  Object.assign(m.uniforms,{flash:{value:0},drench:{value:0}})
  if (body) {
    m.defines.VETERAN = 1
    put('  // His own mark: dark red',`  vec2 on=uv_*vec2(4096.,2048.);
  float worn=dot(paint1.rgb,vec3(.3,.59,.11));
  if(on.x>3072.&&on.y>1536.)worn=.20;
  // Bleached where it has rubbed for years.
  float rub=smoothstep(.30,.62,worn);
  if(k==0||k==6)base=${LOOK.cloth}*(.45+2.1*worn)*mix(1.,1.35,rub);
  else if(k==1||k==8||k==9)base=${LOOK.armour}*(.45+2.1*worn)*mix(1.,1.5,rub);
  // His own mark: dark red`)
    put('paint1.rgb*mix(1.9,2.2,night)+vec3(.22,.01,.01)',LOOK.lens+'*mix(.5,1.2,night)')
  }
  return m
}

// His own body over the soldier's, in his long coat and beret and with the scar
// (tools/soldier/heroes.py); till it is here he is in the soldier's.
export function himself(ctx, kit, body) {
  body.material.uniforms.worn.value.set(0,0)
  const cast = createCast(ctx,kit,body,true)
  cast.play('khoi')?.catch(() => {})
  return cast
}

const STILL = () => ({speed:0,back:false,twist:0,mode:'ground',vy:0,yaw:0,pitch:0,ready:false,sights:false,kick:0,reload:-1,tuck:0,impact:0,push:0,point:null,glance:0})
function dressed(ctx, kit) {
  const figure = createFigure(ctx,kit), old = [figure.body.material,figure.gun.material], paint = [khoiPaint(ctx,kit,true),khoiPaint(ctx,kit,false)]
  figure.body.material = paint[0]
  for (const o of [figure.gun,figure.mag,figure.shade]) o.material = paint[1]
  for (const m of old) m.dispose()
  himself(ctx,kit,figure.body)
  figure.root.visible = false
  ctx.scene.add(figure.root)
  return figure
}

// Khôi on the run (../chase.js), told how he stands as one of the city's
// people is (friend.js, createPerson); `speed`, `vy` and `air` besides.
export function createRunner(ctx, kit) {
  const figure = dressed(ctx,kit), {root} = figure, pose = STILL(), actor = {x:0,y:0,z:0,yaw:0,phase:0,speed:0,air:false,vy:0,dt:0,glance:0}
  root.name = 'Khôi · on the run'
  let first = true
  return {actor,ready:true,
    hide() { root.visible = false; first = true },
    draw() {
      root.position.set(actor.x,actor.y,actor.z)
      root.rotation.y = actor.yaw
      root.visible = true
      root.updateMatrixWorld(true)
      Object.assign(pose,{speed:actor.speed,mode:actor.air ? 'air' : 'ground',vy:actor.vy,glance:T.MathUtils.clamp(actor.glance,-.9,.9)})
      figure.step(pose,actor.dt,first)
      first = false
      root.updateMatrixWorld(true)
    }}
}

// `at`: {x, y, z, yaw, door}: where he stands, facing +z turned by yaw, and
// the z of the door he leaves by.
export function createKhoi(ctx, kit, at) {
  const figure = dressed(ctx,kit), {root} = figure, pose = STILL()
  root.name = 'Khôi'
  const khoi = {root,state:'away',step,show,leave}
  let first = true, z = at.z, turn = at.yaw, clock = 0
  function show() {
    if (khoi.state === 'here') return
    khoi.state = 'here'
    first = true; z = at.z; turn = at.yaw; clock = 0
  }
  function leave(now = false) { if (now) { khoi.state = 'away'; root.visible = false } else if (khoi.state === 'here') khoi.state = 'going' }
  function step(dt, eye) {
    if (khoi.state === 'away') return
    clock += dt
    pose.speed = 0
    const going = khoi.state === 'going', want = going ? at.yaw+Math.PI : at.yaw+T.MathUtils.clamp(wrap(Math.atan2(eye.x-at.x,eye.z-at.z)-at.yaw),-.5,.5)*(clock > .1 ? 1 : 0)
    turn += T.MathUtils.clamp(wrap(want-turn),-2.6*dt,2.6*dt)
    if (going && Math.abs(wrap(want-turn)) < .5) {
      pose.speed = 1.5
      z = Math.max(at.door,z-1.5*dt)
      if (z <= at.door) return leave(true)
    }
    pose.glance = going ? 0 : T.MathUtils.clamp(wrap(Math.atan2(eye.x-at.x,eye.z-at.z)-turn),-.6,.6)
    pose.pitch = going ? 0 : -.2
    root.position.set(at.x,at.y,z)
    root.rotation.y = turn
    root.visible = true
    root.updateMatrixWorld(true)
    figure.step(pose,dt,first)
    first = false
    root.updateMatrixWorld(true)
  }
  return khoi
}
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
