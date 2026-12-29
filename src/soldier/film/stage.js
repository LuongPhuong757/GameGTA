// Where the films are set up: their things and people in the city, each picture
// put as it is wanted, and all of it gone again at the end. The camera is the
// game's own; so is the soldier, who plays himself.
import * as T from 'three'
import {createFigure} from '../figure.js'
import {soldierPaint} from '../paint.js'
import {createPerson} from '../story/friend.js'
import {dressGun} from '../../ordnance/armory.js'
import {THINGS,build,card,paints} from './props.js'

const VY = 22
export const still = () => ({speed:0,back:false,twist:0,mode:'ground',vy:0,yaw:0,pitch:0,ready:false,sights:false,kick:0,reload:-1,tuck:0,impact:0,push:0,point:null,glance:0,hold:null,seat:null,crouch:0,prone:0,side:0,wind:0,fling:-1,slash:-1})

/* `env`: {ctx, kit, plain: the paint of the plain guns, figure: the soldier's
   own, wrecks, drive, motor}. */
export function createStage(env) {
  const {ctx, kit, plain, figure, wrecks, drive, motor} = env, {scene, camera, u} = ctx
  const paint = paints(ctx), group = Object.assign(new T.Group(),{name:'Film'}), things = [], a = new T.Vector3()
  scene.add(group)
  const add = (geometry, material, name) => {
    const mesh = Object.assign(new T.Mesh(geometry,material),{name:'Film '+name,visible:false,frustumCulled:false})
    mesh.userData.dynamic = true
    group.add(mesh)
    things.push(mesh)
    return mesh
  }
  const thing = (name, n = 1) => { const g = build(THINGS[name]()); return n === 1 ? add(g,paint.solid,name) : Array.from({length:n},() => add(g,paint.solid,name)) }
  const picture = (tile, w, h, times) => add(card(tile,w,h,1,times),paint.picture,tile)
  const at = (mesh, x, y, z, yaw = 0, pitch = 0) => { mesh.visible = true; mesh.position.set(x,y,z); mesh.rotation.set(pitch,yaw,0,'YXZ'); return mesh }
  const floor = (x, z, from = -17) => motor.feet.below(x,from,z,60)?.y ?? -19.2

  // ---- people ------------------------------------------------------------
  // Two more of the squad and the old man, in one paint for the steel; their
  // badge lies on the bone of the back, as the soldier's own does.
  const steel = {steel:soldierPaint(ctx,kit,false),plain:soldierPaint(ctx,kit,false,false,true)}, own = []
  for (const m of Object.values(steel)) Object.assign(m.uniforms,{flash:{value:0},drench:{value:0}})
  const badge = card('falcon',.17,.17)
  function pin(of) {
    const mesh = Object.assign(new T.Mesh(badge,paint.picture),{name:'Film badge',matrixAutoUpdate:false,frustumCulled:false,visible:false}), rest = new T.Matrix4().makeRotationY(Math.PI).setPosition(0,1.36,-.176)
    mesh.userData.dynamic = true
    of.root.add(mesh)
    return {mesh,place(z = 0) { mesh.matrix.multiplyMatrices(of.rig.out.matrices[of.rig.id.spine_03],a4.copy(rest).setPosition(0,1.36,-.176-z)); mesh.matrixWorldNeedsUpdate = true; mesh.visible = true }}
  }
  const a4 = new T.Matrix4()
  const men = [0,1,2].map(k => {
    const body = soldierPaint(ctx,kit,true)
    Object.assign(body.uniforms,{flash:{value:0},drench:{value:0}})
    own.push(body)
    const one = createFigure(ctx,kit,{...steel,body},steel.plain), pose = still(), sign = pin(one)
    one.root.name = 'Film soldier'
    one.root.visible = false
    one.root.userData.dynamic = true
    group.add(one.root)
    let first = true
    return {figure:one,sign,
      look(look, vest = 0) { one.adorn({who:0,head:0,face:0,back:0,hue:'#3f5c4e',id:0,...look}); one.dress(vest,0) },
      // `gun`: the rifle is in his hands; else they are clasped before him.
      put(dt, x, y, z, yaw, {gun = false, badge:shown = true, ...more} = {}) {
        Object.assign(pose,still(),{hold:gun ? null : 'pistol'},more)
        one.root.visible = true
        one.root.position.set(x,y,z)
        one.root.rotation.y = yaw
        one.root.updateMatrixWorld(true)
        one.step(pose,dt,first)
        one.gun.visible = gun
        if (!gun) one.mag.visible = false
        sign.mesh.visible = false
        if (shown) sign.place(shown === true ? 0 : shown)
        one.root.updateMatrixWorld(true)
        first = false
      },
      hide() { one.root.visible = false; first = true }}
  })
  const vy = createPerson(ctx,VY,Math.PI), mine = pin(figure)

  // ---- things ------------------------------------------------------------
  const set = {mast:thing('mast'),bier:thing('bier'),beret:thing('beret'),posts:thing('post',5),leaves:thing('leaf',2),fence:thing('fence'),
    cases:thing('case',2),stands:thing('stand',2),shoe:thing('shoe'),room:thing('room'),cups:thing('cup',2),stool:thing('stool'),air:thing('air'),flash:thing('flash'),
    flag:add(card('falcon',1.9,1.25,22),paint.cloth,'flag'),pall:add(card('falcon',.9,.9),paint.picture,'pall'),page:picture('page',.215,.29),clock:picture('clock',.34,.34),
    flanks:[picture('sign',2.5,.62),picture('sign',2.5,.62)],plates:Array.from({length:5},() => picture('sign',.36,.09)),bands:[picture('band',5.4,1.05),picture('band',5.4,1.05)],
    foam:[picture('foam',1.1,2.7,[5,12]),picture('foam',1.1,2.7,[5,12]),picture('foam',4.8,2.7,[21,12]),picture('foam',4.8,2.7,[21,12])]}
  const caps = thing('beret',4), hand = new T.Vector3(), other = new T.Vector3()
  const pistol = Object.assign(new T.Mesh(figure.shapes.gun,figure.steel),{name:'Film pistol',visible:false,frustumCulled:false})
  pistol.userData.dynamic = true
  dressGun(pistol,'pistol',{gun:figure.shapes.gun,steel:figure.steel},plain)
  group.add(pistol)
  things.push(pistol)

  // ---- cars: of the city's own, lent for the film -------------------------
  const lent = new Map()
  function car(type, x, z, yaw, {lights = false, travel = 0, dip = 0, fresh = null, paint = null} = {}) {
    let c = lent.get(fresh ?? type)
    if (!c) {
      const taken = new Set(lent.values())
      c = (ctx.mapTraffic?.parked ?? []).filter(o => o.type === type && !o.loose && !o.gone && !o.burnt && !taken.has(o)).sort((p,q) => Math.hypot(q.x-x,q.z-z)-Math.hypot(p.x-x,p.z-z))[0]
      if (!c || !drive.free(c,true)) return null
      lent.set(fresh ?? type,c)
      c.paint0 = c.paint
    }
    const l = c.loose
    if (!l) return null
    if (paint !== null) c.paint = paint
    Object.assign(c,{x,z,dx:Math.sin(yaw),dz:Math.cos(yaw)})
    // Held by no one, told to no one.
    Object.assign(l,{y:-19.2,vx:0,vz:0,spin:0,f:0,driven:lights,elsewhere:true,far:null,pilot:() => null,kept:true,travel,pull:dip,brake:0})
    c.lift = 0
    ;(c.toss ??= new T.Matrix4()).makeRotationX(dip)
    return c
  }
  function giveBack() {
    for (const c of lent.values()) {
      if (c.paint0 !== undefined) { c.paint = c.paint0; delete c.paint0 }
      if (c.loose) Object.assign(c.loose,{pilot:null,driven:false,elsewhere:false})
      drive.back(c)
    }
    lent.clear()
  }

  // ---- light and eye --------------------------------------------------------
  const beacon = ctx.beacon ??= {value:new T.Vector4()}, before = beacon.value.clone()
  const stage = {set,men,vy,mine,pistol,figure,at,floor,car,paint,camera,
    // Unseen, all that stands about: before every picture.
    clear() {
      for (const t of things) t.visible = false
      for (const m of men) m.hide()
      vy.hide()
      mine.mesh.visible = false
      paint.shared.indoors.value = 0
      paint.shared.glow.value.setRGB(0,0,0)
      beacon.value.copy(before)
      giveBack()
    },
    // The soldier in the squad's own cloth, or, with null, in what he chose.
    dress(look) { const own = env.look(); figure.adorn(look ? {...own,...look} : own) },
    // His cap in his hands.
    cap(k, of) {
      const {spots} = of.rig.out, {id} = of.rig
      hand.copy(spots[id.hand_l]).add(other.copy(spots[id.hand_r])).multiplyScalar(.5)
      hand.z += .07; hand.y -= .04
      hand.applyAxisAngle(other.set(0,1,0),of.root.rotation.y).add(of.root.position)
      at(caps[k],hand.x,hand.y,hand.z,of.root.rotation.y,1.15)
    },
    light(night, dusk = night) { u.night.value = night; u.dusk.value = dusk },
    // A lamp of the picture's own: where, how far it reaches, its colour; `on`
    // how much of it falls on people (soldier/paint.js).
    lamp(x, y, z, reach, r, g, b, on = 0) { paint.shared.lamp.value.set(x,y,z,reach); paint.shared.glow.value.setRGB(r,g,b); beacon.value.set(x,y,z,on) },
    within(r, g, b) { paint.shared.indoors.value = 1; paint.shared.room.value.setRGB(r,g,b) },
    eye(x, y, z, tx, ty, tz, fov, roll = 0) {
      camera.position.set(x,y,z)
      camera.up.set(0,1,0)
      camera.lookAt(a.set(tx,ty,tz))
      if (roll) camera.rotateZ(roll)
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
      camera.updateMatrixWorld()
    },
    wind(t) { paint.shared.wind.value = t },
    // For good: nothing of it stays in the scene.
    strike() {
      stage.clear()
      stage.dress(null)
      scene.remove(group)
      figure.root.remove(mine.mesh)
      vy.shade.parent?.remove(vy.shade)
      vy.hero?.mesh.parent?.remove(vy.hero.mesh)
      for (const t of things) if (t !== pistol) t.geometry.dispose()
      badge.dispose()
      for (const m of men) { m.figure.undress(); m.figure.body.skeleton.dispose() }
      for (const m of [...own,...Object.values(steel)]) m.dispose()
      paint.dispose()
    }}
  return stage
}
