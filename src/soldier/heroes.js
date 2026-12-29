// Those the story is about, each with a body of their own (tools/soldier/
// heroes.py): Vy with her headset and red scarf, Lâm with his cap and round
// glasses, the engineers. They stand, sit, walk and run by the poses of the
// city's people (world/sidewalk/pose.js), whose sixteen joints they hang on.
// Khôi is a soldier and moves as one: he goes by cast.js.
import * as T from 'three'
import {castKit} from './cast.js'
import {soldierDepth,soldierPaint} from './paint.js'

// By the number by which the story knows them (story/friend.js, createPerson).
export const HEROES = {21:'lam',22:'vy',58:'ha',71:'tin',84:'nguyet'}
const JOINTS = 16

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
