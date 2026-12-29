// The other characters a player may be (../squad/looks.js, WHO), each a body of
// his own on the soldier's bones (tools/soldier/cast.py), so that he moves,
// aims and falls as the soldier does. Fetched when first chosen, once for all.
// The vest and the helmet are still the soldier's: of him nothing else is drawn.
import * as T from 'three'
import {streetFile} from '../render/kit.js'
import {readCast,sheet} from './asset.js'
import {soldierDepth,soldierPaint} from './paint.js'

// By number, as sent to the others; the first is the soldier himself.
export const CAST = [null,'en','yen','ung','bang']

const had = new Map()
// `sheets`: whose sheets he has, if not his own.
export function castKit(id, sheets = id) {
  if (!had.has(id)) {
    const all = (async () => Promise.all([fetch(streetFile('cast-'+id+'.bin')).then(r => { if (!r.ok) throw Error('cast-'+id); return r.arrayBuffer() }),sheet('cast-'+sheets+'.webp'),sheet('cast-'+sheets+'-n.webp')]))()
      .then(([buffer,colour,detail]) => ({body:readCast(buffer),colour,detail}))
    // Not to be had now: asked for again the next time.
    all.catch(() => had.delete(id))
    had.set(id,all)
  }
  return had.get(id)
}
// Nothing yet, with all the lists the paint asks for.
function blank() {
  const g = new T.BufferGeometry()
  for (const [name,wide] of [['position',3],['normal',3],['uv',2],['skinIndex',4],['skinWeight',4],['kind',1]]) g.setAttribute(name,new T.BufferAttribute(name === 'skinIndex' ? new Uint8Array(wide*3) : new Float32Array(wide*3),wide))
  g.setIndex([0,1,2])
  return g
}

/* For one figure: `body`, the soldier's mesh, over whose skeleton the other is
   hung. The mesh and its geometry stay the same ones, for the shadows' sake
   (render/shadows.js keeps hold of them); what is in it changes. */
export function createCast(ctx, kit, body, hero = false) {
  const {uniforms} = body.material, geometry = blank(), empty = {...geometry.attributes}, none = geometry.index
  const paint = soldierPaint(ctx,kit,true,false,false,{colour:null,detail:null,hero})
  for (const name of ['flash','drench','team','worn']) if (uniforms[name]) paint.uniforms[name] = uniforms[name]
  paint.name = 'Character'
  const mesh = Object.assign(new T.SkinnedMesh(geometry,paint),{name:'Character',castShadow:body.castShadow,frustumCulled:false,boundingSphere:body.boundingSphere,customDepthMaterial:soldierDepth(paint)})
  mesh.bindMode = T.DetachedBindMode
  mesh.bind(body.skeleton,new T.Matrix4())
  mesh.userData.dynamic = true
  // Drawn only once there is something in it, but known to the shadows before.
  paint.visible = false
  body.add(mesh)
  let who = 0, open = false
  // The mask, if he has one, is the last of him.
  const masked = () => geometry.setDrawRange(0,open && geometry.userData.mask || Infinity)
  function fill(from, index) {
    for (const [name,attribute] of Object.entries(from)) geometry.setAttribute(name,attribute)
    geometry.setIndex(index)
  }
  function wear(one) {
    if (one) { fill(one.body.attributes,one.body.index); paint.uniforms.colour.value = one.colour; paint.uniforms.detail.value = one.detail }
    else fill(empty,none)
    geometry.userData.mask = one?.body.userData.mask
    masked()
    paint.visible = !!one
    uniforms.bare.value = one ? 1 : 0
  }
  return {mesh,get who() { return who },
    // Till he is here, or if he cannot be had, the soldier stands for him.
    // Gives a promise if he has to be waited for. `k`: his number, or the
    // name of one of the story's own (story/khoi.js).
    play(k) {
      const id = typeof k === 'string' ? k : CAST[k]
      if (!id) k = 0
      if (k === who) return null
      who = k
      if (!k) { wear(null); return null }
      return castKit(id).then(one => { if (who === k) wear(one) },error => { console.warn('character',error); if (who === k) { who = 0; wear(null) } })
    },
    // `on`: without the mask.
    bare(on) { if (open !== !!on) { open = !!on; masked() } },
    cover(on) { paint.uniforms.cover.value = on ? 1 : 0 },
    dispose() { geometry.dispose(); paint.dispose(); mesh.customDepthMaterial.dispose() }}
}
