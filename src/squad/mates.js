// A teammate as drawn: the soldier's own body in its lighter shapes, moved
// by what his machine tells of him.
import * as T from 'three'
import {createFigure} from '../soldier/figure.js'
import {createFall} from '../soldier/fall.js'
import {soldierPaint} from '../soldier/paint.js'
import {bottle,can,grenade,launcher,stunner,paint as steelPaint} from '../ordnance/models.js'
import {dagger,inHand,LET} from '../ordnance/knife.js'
import {GUNS} from '../ordnance/guns.js'
import {createClock,createTrack} from './track.js'
import {newLow} from '../soldier/stance.js'

export const MODES = ['ground','land','air','jump','swim']
// What is told of him, as bits.
export const F = {ready:1,sights:2,back:4,down:8,out:16,within:32,rocket:64,car:128,torch:256,away:512}
// Those of the numbers sent that turn: which way he faces, and looks.
const TURNS = [3,4], wrap = a => Math.atan2(Math.sin(a),Math.cos(a))

export function createMates(ctx, kit, {marks, say, floor, stowed = () => false}) {
  let paint = null, tubePaint = null, shapes = null
  const seat = new T.Matrix4(), shift = new T.Matrix4()
  const muzzle = new T.Vector3(), point = new T.Vector3(), turn = new T.Quaternion(), hit = new T.Vector3(), way = new T.Vector3()
  function recruit(id) {
    if (!paint) {
      paint = {steel:soldierPaint(ctx,kit,false),plain:soldierPaint(ctx,kit,false,false,true)}
      // The player's own flash and wet are not theirs.
      for (const m of Object.values(paint)) Object.assign(m.uniforms,{flash:{value:0},drench:{value:0}})
      tubePaint = steelPaint(ctx)
    }
    // Each has his own cloth: they do not all wear the same armour.
    const body = soldierPaint(ctx,kit,true)
    Object.assign(body.uniforms,{flash:{value:0},drench:{value:0}})
    const figure = createFigure(ctx,kit,{...paint,body},paint.plain), {root,rig} = figure, fall = createFall(rig)
    shapes ??= [null,grenade(),bottle(),can(),stunner(),dagger()]
    const tube = Object.assign(new T.Mesh(launcher(),tubePaint),{matrixAutoUpdate:false,frustumCulled:false,visible:false})
    const blade = Object.assign(new T.Mesh(shapes[5],tubePaint),{matrixAutoUpdate:false,frustumCulled:false,visible:false})
    tube.userData.dynamic = blade.userData.dynamic = true
    root.add(tube,blade)
    root.name = 'Teammate'
    root.visible = false
    ctx.scene.add(root)
    const mate = {id,name:'',hue:'#fff',me:false,position:new T.Vector3(),velocity:new T.Vector3(),down:false,out:false,away:true,watching:false,bleed:0,car:false,shots:0,share:1,low:newLow(),
      seat:null,help:null,aid:0,root,figure,clock:createClock(),track:createTrack(TURNS),flags:0,rests:false,heard:-9,known:false,rounds:[]}
    const flash = marks.flare(), pose = {speed:0,back:false,twist:0,mode:'ground',vy:0,yaw:0,pitch:0,ready:false,sights:false,kick:0,reload:-1,tuck:0,impact:0,push:0,point:null,glance:0,wind:0,fling:-1}
    let first = true, fallen = false, begin = false, lay = 0, base = 0

    // Who he is (looks.js).
    mate.adorn = look => { mate.name = look.name; mate.hue = look.hue; figure.adorn(look) }
    mate.tell = (s, now) => {
      const fresh = !mate.known
      mate.clock.hear(s.t,now)
      mate.track.push(s.t,s.p)
      mate.heard = now
      mate.known = true
      mate.away = mate.watching = !!(s.f&F.away)
      mate.flags = s.f
      mate.last = s
      mate.share = s.h
      mate.bleed = s.b ?? 0
      mate.help = s.a?.[0] ?? null
      mate.aid = s.a?.[1] ?? 0
      mate.seat = s.s ?? null
      mate.shots = s.n
      mate.down = !!(s.f&F.down)
      mate.out = !!(s.f&F.out)
      mate.car = !!(s.f&F.car)
      mate.torch = !!(s.f&F.torch)
      if (s.r) mate.rounds.push(...s.r)
      // The first word of him: he is there at once.
      if (fresh) mate.position.fromArray(s.p)
    }
    // The same while this page stands still: where he is, and no more.
    mate.seen = s => { mate.position.fromArray(s.p); mate.low.yaw = s.p[4]; mate.down = !!(s.f&F.down); mate.out = !!(s.f&F.out); mate.known = true }
    function drop() {
      fallen = begin = true
      lay = 0
      root.updateMatrixWorld(true)
      base = root.position.y
      const y = floor(root.position)
      fall.start(point.copy(mate.velocity).applyQuaternion(turn.copy(root.quaternion).invert()),way.set(0,0,-1.6),hit.copy(rig.out.spots[rig.id.spine_03]),() => y-base)
      figure.mag.visible = false
    }
    mate.step = (dt, now) => {
      const v = mate.known && mate.track.at(mate.clock.at(now))
      if (!v) return
      const s = mate.last, f = mate.flags
      mate.position.set(v[0],v[1],v[2])
      mate.velocity.set(v[6],v[7],v[8])
      root.visible = !(f&F.out)
      flash.step(dt)
      if (mate.down) {
        if (!fallen) drop()
        lay += dt
        if (lay < 6) {
          fall.step(dt)
          for (const [i,bone] of figure.body.skeleton.bones.entries()) bone.matrixWorld.copy(rig.out.matrices[i])
          fall.drop(figure.gun.matrix,dt,begin)
          begin = false
          figure.gun.matrixWorldNeedsUpdate = true
        }
        tube.visible = blade.visible = false
        root.updateMatrixWorld(true)
        return
      }
      if (fallen) { fallen = false; first = true }
      root.position.copy(mate.position)
      const {low} = mate, [stance = 0,lean = 0] = Array.isArray(s.k) ? s.k : [], near = first ? 1 : 1-Math.exp(-9*dt)
      low.stance = stance
      low.yaw = v[4]
      for (const [key,to] of [['crouch',stance ? 1 : 0],['prone',stance === 2 ? 1 : 0],['lean',Math.max(-1,Math.min(1,+lean || 0))],['slope',stance === 2 ? +s.k[2] || 0 : 0]]) low[key] += (to-low[key])*near
      root.rotation.set(-low.slope,v[3],0,'YXZ')
      const none = stowed(), up = !!(f&F.rocket) && !none, gun = GUNS[Object.hasOwn(GUNS,s.q ?? '') ? s.q : 'rifle']
      figure.wear(gun.id)
      figure.dress((s.v ?? 0) >> 2,(s.v ?? 0)&3)
      const has = shapes[s.i] && !none ? s.i : 0
      pose.hold = up ? 'rifle' : has || none ? 'one' : gun.hold
      Object.assign(pose,{speed:v[9],twist:v[10],push:v[11],back:!!(f&F.back),mode:MODES[s.m] ?? 'ground',vy:v[7],yaw:T.MathUtils.clamp(wrap(v[4]+Math.PI-v[3]),-1.9,1.9),pitch:v[5],
        ready:!!(f&F.ready),sights:!!(f&F.sights),reload:s.l ?? -1,kick:pose.kick*Math.exp(-15*dt),wind:s.w ?? 0,fling:s.g ?? -1,slash:s.x >= 0 && s.x <= 1 ? s.x : -1,crouch:low.crouch,prone:low.prone,side:low.lean})
      pose.glance = Math.abs(pose.yaw) < 1.7 ? T.MathUtils.clamp(pose.yaw,-.75,.75)*.6 : 0
      root.updateMatrixWorld(true)
      pose.point = pose.ready && s.o ? root.worldToLocal(point.fromArray(s.o)) : null
      if (mate.rounds.length) pose.kick = 1
      const out = figure.step(pose,dt,first), seen = !(f&F.within)
      first = false
      figure.body.visible = seen
      figure.gun.visible = seen && !up && !has && !none
      if (!seen || up || has || none) figure.mag.visible = false
      tube.visible = seen && up
      blade.visible = seen && has > 0 && !(s.g > LET)
      if (blade.visible) { blade.geometry = shapes[has]; inHand(blade,out) }
      if (up) { tube.matrix.copy(out.gun); tube.matrixWorldNeedsUpdate = true }
      root.updateMatrixWorld(true)
      // His rounds since the last word of him.
      if (mate.rounds.length) {
        muzzle.fromArray(gun.muzzle).applyMatrix4(figure.gun.matrixWorld)
        for (const r of mate.rounds.splice(0)) marks.trace(muzzle,point.fromArray(r))
        flash.show(seat.copy(figure.gun.matrixWorld).multiply(shift.makeTranslation(0,gun.muzzle[1]-.057,gun.muzzle[2]-.46)))
        say('distant',muzzle,Math.max(4,muzzle.distanceTo(ctx.camera.position)))
      }
    }
    mate.leave = () => {
      flash.off()
      ctx.scene.remove(root)
      figure.body.skeleton.dispose()
      figure.undress()
      body.dispose()
    }
    return mate
  }
  return {recruit}
}
