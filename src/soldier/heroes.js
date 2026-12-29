// Those the story is about, each with a body of their own (tools/soldier/
// heroes.py): Vy with her headset and red scarf, Lâm with his cap and round
// glasses, the engineers. They stand, sit, walk and run by the poses of the
// city's people (world/sidewalk/pose.js), whose sixteen joints they hang on.
// Khôi is a soldier and moves as one: he goes by cast.js; and so does Vy's
// brother for as long as he is one (createPart).
import * as T from 'three'
import {castKit} from './cast.js'
import {soldierDepth,soldierPaint} from './paint.js'

// By the number by which the story knows them (story/friend.js, createPerson).
export const HEROES = {21:'lam',22:'vy',41:'ut',58:'ha',71:'tin',84:'nguyet'}
const JOINTS = 16
// The old squad (tools/soldier/flock.py) hang on the soldier's bones: createPart,
// or createCast's play(id). How much larger than he each is drawn, by the root:
// 1.86 m, 1.95 m and 1.60 m. Nhạn's mask is the last of her triangles
// (createPart's `bare`).
export const STATURE = {vac:1.02,ken:1.07,nhan:.88}

/* `data`: how they stand, as company.js, paletteRow, writes it: sixteen times
   three rows of four, from the pose they are bound in to the world. */
export async function createHero(ctx, id, data) {
  const one = await castKit(id), paint = soldierPaint(ctx,one,true,false,false,{colour:one.colour,detail:one.detail,hero:true})
  // The player's own flash and wet are not theirs, nor anything he wears.
  Object.assign(paint.uniforms,{flash:{value:0},drench:{value:0}})
  paint.uniforms.worn.value.set(0,0)
  paint.name = 'Hero · '+id
  const bones = Array.from({length:JOINTS},() => Object.assign(new T.Bone(),{matrixAutoUpdate:false,matrixWorldAutoUpdate:false}))
  const mesh = Object.assign(new T.SkinnedMesh(one.body,paint),{name:'Hero · '+id,castShadow:true,frustumCulled:false,visible:false,customDepthMaterial:soldierDepth(),matrixAutoUpdate:false})
  mesh.bindMode = T.DetachedBindMode
  mesh.bind(new T.Skeleton(bones,bones.map(() => new T.Matrix4())),new T.Matrix4())
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  return {id,mesh,
    hide() { mesh.visible = false },
    draw() {
      for (let j = 0, k = 0; j < JOINTS; j++, k += 12) bones[j].matrixWorld.set(data[k],data[k+1],data[k+2],data[k+3],data[k+4],data[k+5],data[k+6],data[k+7],data[k+8],data[k+9],data[k+10],data[k+11],0,0,0,1)
      mesh.visible = true
    }}
}

/* One of the men (foes.js) as someone the story knows, his face bare: his own
   body hangs on that man's bones, and the man's is not drawn. `id`: the body on
   the soldier's bones; `sheets`: whose sheets it has. `step(man)`: he who has the
   part now, or null; who had it keeps it for as long as he is there, on his feet
   or not. `bare(on)`: without the mask, if there is one. */
export function createPart(ctx, id, sheets) {
  let mesh = null, one = null, gen = 0, open = false
  const show = () => mesh?.geometry.userData.mask && mesh.geometry.setDrawRange(0,open ? mesh.geometry.userData.mask : Infinity)
  castKit(id,sheets).then(kit => {
    const paint = soldierPaint(ctx,kit,true,false,false,{colour:kit.colour,detail:kit.detail,hero:true})
    Object.assign(paint.uniforms,{flash:{value:0},drench:{value:0}})
    paint.uniforms.worn.value.set(0,0)
    paint.name = 'Hero · '+id
    mesh = Object.assign(new T.SkinnedMesh(kit.body,paint),{name:'Hero · '+id,frustumCulled:false,visible:false})
    mesh.bindMode = T.DetachedBindMode
    mesh.userData.dynamic = true
    show()
    // Made ready now, so that nothing waits for it as he comes round the corner.
    ctx.scene.add(mesh)
    ctx.prime?.()
    for (const map of [kit.colour,kit.detail]) ctx.renderer?.initTexture?.(map)
  }).catch(error => console.warn('hero',error))
  function free() {
    if (!one) return
    one.figure.body.visible = true
    mesh.visible = false
    one = null
  }
  return {get man() { return one },bare(on) { open = on; show() },
    step(man) {
      if (one && (!one.on || one.gen !== gen)) free()
      if (!mesh || one || !man) return
      one = man
      gen = man.gen
      const {body,root} = man.figure
      mesh.bind(body.skeleton,body.bindMatrix)
      root.add(mesh)
      mesh.visible = true
      body.visible = false
    }}
}
