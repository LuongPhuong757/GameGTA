// Many copies of a few models, each drawn fine or plain by how near it is.
// The lists are made again as the eye moves; nothing is made new for it.
import {DynamicDrawUsage,InstancedBufferAttribute,InstancedMesh,Vector3} from 'three'

// items: [{x, z, kind, matrix, tint: [r, g, b]}]; levels: [{until, geometry:
// kind => BufferGeometry}], the nearest first; the last reaches `until`, too.
export function stand(ctx,name,items,levels,material) {
  const kinds = [...new Set(items.map(i => i.kind))], meshes = levels.map((level,l) => new Map(kinds.map(kind => {
    const m = new InstancedMesh(level.geometry(kind),material,items.filter(i => i.kind === kind).length)
    m.instanceMatrix.setUsage(DynamicDrawUsage)
    m.instanceColor = new InstancedBufferAttribute(new Float32Array(3*m.count),3).setUsage(DynamicDrawUsage)
    m.name = name+' · '+kind+' · '+l
    m.count = 0; m.visible = false
    m.frustumCulled = false
    m.userData.dynamic = true
    m.receiveShadow = true
    ctx.scene.add(m)
    return [kind,m]
  })))
  const seen = new Vector3(Infinity,0,0), middle = items.reduce((s,i) => [s[0]+i.x/items.length,s[1]+i.z/items.length],[0,0])
  const wide = Math.max(...items.map(i => Math.hypot(i.x-middle[0],i.z-middle[1]))), last = levels.at(-1).until
  let empty = true
  function fill(eye) {
    for (const level of meshes) for (const m of level.values()) m.count = 0
    for (const i of items) {
      const d = Math.hypot(i.x-eye.x,i.z-eye.z,(eye.y+20)*.8), l = levels.findIndex(k => d < k.until)
      if (l < 0) continue
      const m = meshes[l].get(i.kind), n = m.count++
      i.matrix.toArray(m.instanceMatrix.array,16*n)
      m.instanceColor.array[3*n] = i.tint[0]; m.instanceColor.array[3*n+1] = i.tint[1]; m.instanceColor.array[3*n+2] = i.tint[2]
    }
    for (const level of meshes) for (const m of level.values()) {
      m.visible = m.count > 0
      if (m.visible) for (const a of [m.instanceMatrix,m.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0,a.itemSize*m.count); a.needsUpdate = true }
    }
  }
  ctx.tick((t,dt,camera) => {
    if (!camera) return
    const eye = camera.position, d = Math.hypot(eye.x-middle[0],eye.z-middle[1])-wide
    if (d > last) { if (!empty) { empty = true; for (const level of meshes) for (const m of level.values()) m.visible = false } return }
    // Less often from far off, where it changes nothing.
    const least = Math.max(6,d*.05)
    if (!empty && seen.distanceToSquared(eye) < least*least) return
    seen.copy(eye); empty = false
    fill(eye)
  })
  return meshes
}
