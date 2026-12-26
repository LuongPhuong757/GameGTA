// The detailed motorbikes among those parked along the pavements. The
// tiles' own light ones stand everywhere; within RING metres of the eye
// they fold away and a detailed one stands in each one's place.
import {Matrix4,Vector4} from 'three'
import {copies,sendCopies,vehicleGeometry} from '../../render/kit.js'

export const RING = 32
const close = 8, fields = ['coat','travel','movement']
// x, z and radius of the ring in use; a radius of 0 folds none away.
export const ring = {value:new Vector4(0,0,0,0)}
export function parkedMaterial(ctx,{aerial}) {
  return ctx.material({name:'Parked motorbikes',aerial,bendDecl:'uniform vec4 kitRing;',uniforms:{kitRing:ring},
    bend:`
    #ifdef USE_INSTANCING
    if(distance(instanceMatrix[3].xz,kitRing.xy)<kitRing.z)wp=instanceMatrix[3].xyz;
    #endif
    `})
}
const kinds = {moto:['vino','vespa'],wave:['cub','cub']}
const paints = [0xc4202c,0x1f3f8a,0x26262e,0x26262e,0xf0eee6,0xf0eee6,0x9aa0a8,0x7d2430,0x2f6f8f,0x3c6b52,0xe3c7b0]
export function parkedBikes(ctx,kit,material) {
  const meshes = Object.fromEntries(['vino','vespa','cub'].map(name => [name,[0,1].map(lod =>
    copies(ctx,'Parked · '+name+' · '+lod,vehicleGeometry(kit,name,lod),material,lod ? 160 : 40,fields))]))
  const all = Object.values(meshes).flat(), m4 = new Matrix4()
  let x = Infinity, z = Infinity, last = -1
  ctx.tick((t,dt,camera) => {
    const eye = camera.position
    // High over the street none is near enough to need it.
    if ((eye.x-x)**2+(eye.z-z)**2 < 4 && Math.abs(t-last) < .5) return
    x = eye.x; z = eye.z; last = t
    for (const m of all) m.count = 0
    const high = eye.y > 25
    ring.value.set(x,z,high ? 0 : RING,0)
    if (!high) for (const [key,{kind,matrices,colors}] of ctx.parkedRows) {
      const n = matrices.length/16
      if (n && Math.hypot(matrices[12]-x,matrices[14]-z) > 700) { ctx.parkedRows.delete(key); continue }
      for (let k = 0; k < n; k++) {
        const o = 16*k, d = Math.hypot(matrices[o+12]-x,matrices[o+14]-z)
        if (d >= RING) continue
        const seed = Math.floor(Math.abs(matrices[o+12]*37.7+matrices[o+14]*91.3)), name = kinds[kind][seed%2]
        const lod = d < close ? 0 : 1, m = meshes[name][lod].count < meshes[name][lod].instanceMatrix.count ? meshes[name][lod] : meshes[name][1]
        if (m.count === m.instanceMatrix.count) continue
        const paint = paints[(seed >> 1)%paints.length], q = m.count++
        m.setMatrixAt(q,m4.fromArray(matrices,o))
        m.geometry.attributes.coat.setXYZW(q,(paint >> 16)/255,(paint >> 8 & 255)/255,(paint & 255)/255,.1)
      }
    }
    for (const m of all) sendCopies(m,fields)
  })
}
