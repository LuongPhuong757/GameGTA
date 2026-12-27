// The shields some of the enemy come behind: a plate held out before the
// man, from his shins to over his head, a window in it. Rounds stop in it
// till it gives; he is had from behind, by the feet, or by a blast.
import * as T from 'three'
import {join} from '../ordnance/models.js'

// The plate's middle over his feet and ahead of him, a little to his left;
// its size; and what it takes.
export const PLATE = {w:.66,h:1.42,y:1.09,ahead:.60,left:.10,hp:480}
const MOST = 8
const box = (x,y,z,w,h,d) => new T.BoxGeometry(w,h,d).translate(x,y,z)
const {w:W,h:H} = PLATE
const shape = () => join([[box(0,-.16,0,W,H-.32,.035),0],[box(-W/2+.09,H/2-.16,0,.18,.32,.035),0],[box(W/2-.09,H/2-.16,0,.18,.32,.035),0],[box(0,H/2-.03,0,W,.06,.035),0],
  [box(0,H/2-.18,0,W-.34,.25,.012),9],[box(0,-H/2+.02,0,W,.04,.05),3],[box(-W/2+.012,0,0,.024,H,.05),3],[box(W/2-.012,0,0,.024,H,.05),3],[box(0,.08,-.024,.40,.09,.012),10],[box(0,-.28,-.024,.40,.03,.012),10]])

// Where a ray from `o` along `d` meets the plate of a man at `p` who faces
// `yaw`, along (-sin, -cos), within `most` metres; or Infinity.
export function shielded(o, d, most, p, yaw) {
  const s = Math.sin(yaw), c = Math.cos(yaw), den = -d.x*s-d.z*c
  if (Math.abs(den) < 1e-6) return Infinity
  const x = p.x-s*PLATE.ahead-c*PLATE.left, z = p.z-c*PLATE.ahead+s*PLATE.left
  const t = (-(x-o.x)*s-(z-o.z)*c)/den
  if (t < 0 || t > most) return Infinity
  const u = (o.x+d.x*t-x)*c-(o.z+d.z*t-z)*s
  return Math.abs(u) < W/2 && Math.abs(o.y+d.y*t-p.y-PLATE.y) < H/2 ? t : Infinity
}

export function createPlates(ctx, material) {
  const mesh = new T.InstancedMesh(shape(),material,MOST), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0,0,0,'YXZ'), p = new T.Vector3(), one = new T.Vector3(1,1,1)
  Object.assign(mesh,{name:'Riot shields',frustumCulled:false,visible:false,count:0})
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  return {mesh,
    // `men`: foes.js's; `plate` is what is left of a man's, 0 none.
    draw(men) {
      let n = 0
      for (const man of men) {
        if (!man.on || !(man.plate > 0) || n === MOST) continue
        const at = man.march.position, s = Math.sin(man.yaw), c = Math.cos(man.yaw)
        // Fallen, it lies where it dropped; stunned, he lets it sink.
        const down = man.dead ? Math.min(1,man.gone*2.2) : 0, slack = man.dead ? 0 : Math.min(1,Math.max(0,man.daze ?? 0)*2), high = PLATE.y*(1-down)+.05*down-.42*slack
        p.set(at.x-s*(PLATE.ahead+.5*down)-c*PLATE.left,(man.dead ? man.floor : at.y)+high-(man.gone > 9 ? (man.gone-9)*.28 : 0),at.z-c*(PLATE.ahead+.5*down)+s*PLATE.left)
        mesh.setMatrixAt(n++,m.compose(p,q.setFromEuler(e.set(-1.5*down+.45*slack,man.yaw,0)),one))
      }
      mesh.count = n
      mesh.visible = n > 0
      if (n) mesh.instanceMatrix.needsUpdate = true
    }}
}
