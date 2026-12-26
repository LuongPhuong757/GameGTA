// What lies on the bay's water: the junks and sampans at anchor, and the
// fishing village, drawn as instances (a few of each kind, in full near the
// player and as plain shapes beyond), with the blocks they are touched by.
import * as T from 'three'
import {Batch} from '../water/kit.js'
import {rng} from '../../world/batch.js'
import {crossingAir} from '../water/index.js'
import {junk,junkFar,junkBodies,sampan,raft,raftBodies} from './craft.js'
import {VILLAGE,WATER} from './layout.js'

// kind: {near, far draws, within: metres shown in full, past: shown at all}
const KINDS = {
  junk0:{near:b => junk(b,1),far:b => junkFar(b,1)},junk1:{near:b => junk(b,2),far:b => junkFar(b,2)},junk2:{near:b => junk(b,5),far:b => junkFar(b,5)},
  sampan0:{near:b => sampan(b,1),small:true},sampan1:{near:b => sampan(b,4),small:true},
  raft0:{near:b => raft(b,1),mid:true},raft1:{near:b => raft(b,2),mid:true},raft2:{near:b => raft(b,3),mid:true},raft3:{near:b => raft(b,6),mid:true},raft4:{near:b => raft(b,8),mid:true},
  school:{near:b => raft(b,12,{school:true}),mid:true}
}
const SEED = {raft0:1,raft1:2,raft2:3,raft3:6,raft4:8,school:12}

// The village: rows of rafts round a pool, the school at its middle, boats
// tied up between them, and planks from house to house.
export function village() {
  const out = [], rnd = rng(411), {x,z} = VILLAGE
  out.push({kind:'school',x:x-6,z:z+4,yaw:.2})
  for (const [r,n,turn] of [[44,8,.1],[74,13,.32],[102,14,.05]]) for (let k = 0; k < n; k++) {
    const a = 2*Math.PI*(k+turn)/n
    // A way in from the west and out to the east.
    if (Math.abs(Math.sin(a)) > .955 && r > 50) continue
    out.push({kind:'raft'+Math.floor(rnd()*5),x:x+Math.sin(a)*r+(rnd()-.5)*5,z:z+Math.cos(a)*r+(rnd()-.5)*5,yaw:a+(rnd()-.5)*.35})
  }
  for (let k = 0; k < 26; k++) {
    const a = rnd()*6.28, r = [22,59,88,118][k%4]+(rnd()-.5)*3
    out.push({kind:'sampan'+k%2,x:x+Math.sin(a)*r,z:z+Math.cos(a)*r,yaw:a+Math.PI/2+(rnd()-.5)*.6})
  }
  return out
}

const turned = (p,[x,y,z,w,h,d,yaw,r]) => {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw)
  return {x:p.x+x*c+z*s,y:WATER+y,z:p.z-x*s+z*c,w:r ? 2*r : w,h,d:r ? 2*r : d,yaw:p.yaw+yaw,r,slope:0,tag:'pier',grip:true,roof:true,camera:h > 3}
}
export const bodiesOf = p => (p.kind.startsWith('junk') ? junkBodies : p.kind.startsWith('sampan') ? [[0,.1,0,5.6,.7,1.5,0,0]] :
  raftBodies(SEED[p.kind],{school:p.kind === 'school'})).map(b => turned(p,b))

export function afloat(ctx,list) {
  const material = ctx.material({name:'Ha Long boats',aerial:crossingAir})
  const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), one = new T.Vector3(1,1,1), up = new T.Vector3(0,1,0)
  const sets = []
  for (const [kind,spec] of Object.entries(KINDS)) {
    const own = list.filter(p => p.kind === kind).map(p => ({...p,matrix:M.clone().compose(P.set(p.x,WATER,p.z),Q.setFromAxisAngle(up,p.yaw),one)}))
    if (!own.length) continue
    const reach = ctx.low ? .55 : 1, full = (spec.small ? 260 : spec.mid ? 420 : 520)*reach, most = (spec.small ? 260 : spec.mid ? 1500 : 6000)*(spec.small ? reach : 1)
    const layer = (draw,name) => {
      const b = new Batch()
      draw(b)
      const mesh = new T.InstancedMesh(b.geometry(),material,own.length)
      mesh.name = 'Ha Long '+kind+name
      mesh.count = 0
      mesh.frustumCulled = false
      mesh.userData.dynamic = true
      ctx.scene.add(mesh)
      return mesh
    }
    const near = layer(spec.near,'')
    near.castShadow = !spec.small
    // A raft from afar is its platform, walls and roof.
    const far = spec.small ? null : layer(spec.far ?? (b => {
      b.box(0,.45,0,15,.5,11,{color:0x7a6044,kind:'wood'})
      b.box(-2.4,2.1,-2.2,7.4,2.8,5.4,{color:0x5f8a92,kind:'wood'})
      b.box(-2.4,3.7,-1.6,8.6,.7,7,{color:0x757c80,kind:'zinc'})
    }),' · far')
    sets.push({own,near,far,full,most})
  }
  const seen = new T.Vector3(Infinity,0,0)
  ctx.tick((t,dt,camera) => {
    const p = camera?.position
    if (!p || seen.distanceToSquared(p) < 100) return
    seen.copy(p)
    for (const {own,near,far,full,most} of sets) {
      near.count = 0
      if (far) far.count = 0
      for (const o of own) {
        const d = Math.hypot(o.x-p.x,o.z-p.z)
        if (d < full) near.setMatrixAt(near.count++,o.matrix)
        else if (far && d < most) far.setMatrixAt(far.count++,o.matrix)
      }
      for (const m of [near,far]) if (m) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true }
    }
  })
}
