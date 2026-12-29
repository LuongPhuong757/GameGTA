// The soldier as drawn: the body on its bones, the rifle and its magazine,
// under one root that the game places and turns.
import * as T from 'three'
import {createRig} from './rig.js'
import {soldierPaint,soldierDepth} from './paint.js'
import {dressGun} from '../ordnance/armory.js'
import {GUNS} from '../ordnance/guns.js'
import {createOutfit} from './outfit.js'
import {createCast} from './cast.js'

// `foe`: the paint all enemies share, {body, steel}, for one of them, who has
// the lighter shapes and casts no shadow of his own.
// `arsenal`: the paint for the guns without a sheet of their own, if this one
// may be given any of them: wear(id) then does it.
export function createFigure(ctx, kit, foe = null, arsenal = null) {
  const shapes = foe ? kit.light : kit
  const root = new T.Group(), rig = createRig(kit)
  root.name = 'Soldier'
  const bones = kit.bones.map(b => Object.assign(new T.Bone(),{name:b.name,matrixAutoUpdate:false,matrixWorldAutoUpdate:false}))
  const body = new T.SkinnedMesh(shapes.body,foe?.body ?? soldierPaint(ctx,kit,true))
  // The rig gives each bone's whole move from rest, in the root's frame.
  body.bindMode = T.DetachedBindMode
  body.bind(new T.Skeleton(bones,bones.map(() => new T.Matrix4())),new T.Matrix4())
  body.name = 'Soldier body'
  body.castShadow = !foe
  body.frustumCulled = false
  body.boundingSphere = new T.Sphere(new T.Vector3(0,.95,0),2)
  body.customDepthMaterial = soldierDepth(body.material)
  const steel = foe?.steel ?? soldierPaint(ctx,kit,false)
  const hard = (geometry,name) => {
    const mesh = new T.Mesh(geometry,steel)
    mesh.name = name
    mesh.matrixAutoUpdate = false
    mesh.frustumCulled = false
    mesh.userData.dynamic = true
    return mesh
  }
  const gun = hard(shapes.gun,'Rifle'), mag = hard(shapes.mag,'Magazine')
  // The rifle's shadow is a few boxes', on a layer no eye sees.
  const shade = new T.Mesh(blocks([[0,.045,-.35,.05,.09,.2],[0,.04,-.1,.05,.11,.3],[0,.06,.18,.055,.08,.34],[0,.057,.4,.024,.024,.12],[0,-.07,-.18,.04,.09,.05],[0,-.08,-.02,.03,.15,.07]]),steel)
  shade.name = 'Rifle shade'
  shade.castShadow = !foe
  shade.visible = !foe
  shade.matrixAutoUpdate = false
  shade.layers.set(1)
  const long = shade.geometry, short = arsenal && blocks([[0,.057,-.09,.03,.035,.22],[0,-.02,-.185,.03,.12,.05]])
  let worn = 'rifle'
  function wear(id) {
    if (!arsenal || worn === id) return
    worn = id
    dressGun(gun,id,{gun:shapes.gun,steel},arsenal)
    shade.geometry = GUNS[id].hold === 'pistol' ? short : long
  }
  // Which levels of vest and helmet are seen on him, 0 none (ordnance/armour.js).
  const dress = (vest, helmet) => { body.material.uniforms.worn?.value.set(vest,helmet); outfit?.fit(vest,helmet); cover() }
  // His own colour and what he wears besides (../squad/looks.js), on the body,
  // so that they are hidden where it is.
  let outfit = null, look = null
  // Another than the soldier himself, if he has chosen so.
  const cast = !foe || foe.body.uniforms.bare ? createCast(ctx,kit,body) : null
  const cover = () => cast?.cover(!!look?.head || body.material.uniforms.worn?.value.y > 0)
  const adorn = l => {
    look = l
    outfit ??= createOutfit(ctx,kit,body,rig)
    const {worn} = body.material.uniforms
    outfit.wear(look)
    outfit.fit(worn.value.x,worn.value.y)
    cover()
    return cast?.play(look.who)
  }
  body.userData.dynamic = shade.userData.dynamic = true
  root.add(body,gun,mag,shade)
  function step(s, dt, first) {
    const out = rig.step(s,dt,first)
    for (let i = 0; i < bones.length; i++) bones[i].matrixWorld.copy(out.matrices[i])
    gun.matrix.copy(out.gun)
    shade.matrix.copy(out.gun)
    mag.matrix.copy(out.mag)
    mag.visible = out.magazine && worn === 'rifle'
    gun.matrixWorldNeedsUpdate = shade.matrixWorldNeedsUpdate = mag.matrixWorldNeedsUpdate = true
    return out
  }
  return {root,body,gun,mag,shade,rig,step,wear,dress,adorn,over:matrix => outfit?.over(matrix),undress:() => { outfit?.dispose(); cast?.dispose() },steel,shapes,get worn() { return worn }}
}

function blocks(list) {
  const pos = [], index = []
  for (const [x,y,z,w,h,d] of list) {
    const box = new T.BoxGeometry(w,h,d).translate(x,y,z), at = pos.length/3
    pos.push(...box.attributes.position.array)
    for (const i of box.index.array) index.push(at+i)
    box.dispose()
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(index)
  return g
}
