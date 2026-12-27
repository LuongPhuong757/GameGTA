// The little trench he carries: a folded steel shield, set down before him
// in a moment. It stops every round, the enemy's and his own, till it has
// taken too many; crouched behind it he cannot be hit from the front, on his
// feet he fires over it.
import * as T from 'three'
import {join} from './models.js'
import {createSlots,gap} from '../soldier/slots.js'

export const SIZE = {w:1.9,h:1.16,d:.2}, HP = 420
// Every machine has a place for so many; one player's own, no more than
// this at a time: the oldest folds up.
export const MOST = 12, OWN = 3
const AHEAD = 1.05, UNFOLD = .3
// What a round and a blast take from it.
export const ROUND = 10, MARKSMAN = 60

const box = (x,y,z,w,h,d) => new T.BoxGeometry(w,h,d).translate(x,y,z)
const {w:W,h:H} = SIZE
export const plate = () => join([
  [box(0,H/2+.03,0,.86,H-.06,.07),1],[box(-.66,H/2+.02,.05,.50,H-.10,.06).rotateY(.12),1],[box(.66,H/2+.02,.05,.50,H-.10,.06).rotateY(-.12),1],
  [box(0,H-.02,0,.9,.05,.11),0],[box(0,.05,0,W-.1,.10,.18),0],[box(-.43,H/2,.02,.05,H-.1,.10),3],[box(.43,H/2,.02,.05,H-.1,.10),3],
  [box(0,H*.66,-.045,.52,.10,.02),4],[box(-.5,.28,.30,.05,.05,.62).rotateX(.7),0],[box(.5,.28,.30,.05,.05,.62).rotateX(.7),0],
  // Sandbags along its foot, on his side.
  ...[-.62,0,.62].map(x => [new T.SphereGeometry(.3,12,8).scale(1,.42,.62).translate(x,.12,.24),2])])
export const folded = () => join([[box(0,.04,0,.62,.5,.09),1],[box(0,.04,.07,.5,.42,.05),1],[box(0,.33,0,.2,.05,.05),0],[box(0,.04,-.05,.3,.07,.02),4]])

export const coverSolids = ctx => createSlots(ctx,MOST,'cover')

/* `slots`: from coverSolids; `below(x, y, z)`: the floor there, or null;
   `free(x, y, z, yaw)`: whether it can stand there. */
export function createCovers({ctx, material, slots, below, free, burst = () => {}}) {
  const list = [], mesh = new T.InstancedMesh(plate(),material,MOST), m = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), up = new T.Vector3(0,1,0)
  Object.assign(mesh,{name:'Set-down shields',frustumCulled:false,visible:false,count:0})
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  let n = 0
  const file = () => { for (let k = 0; k < MOST; k++) slots.put(k,list[k] ? {...list[k],...SIZE} : null) }
  function drop(c, loud = true) {
    const k = list.indexOf(c)
    if (k < 0) return
    list.splice(k,1)
    file()
    if (loud) burst(c)
  }
  // Where it would stand for one at `at` who looks along `yaw`, or null.
  function spot(at, yaw) {
    for (const far of [AHEAD,.85,1.35]) {
      const x = at.x-Math.sin(yaw)*far, z = at.z-Math.cos(yaw)*far, y = below(x,at.y+.7,z)
      if (y !== null && Math.abs(y-at.y) < .65 && free(x,y,z,yaw)) return {x,y,z,yaw}
    }
    return null
  }
  function add(o, by = 0) {
    const own = list.filter(c => c.by === by)
    if (own.length >= OWN) drop(own[0],false)
    if (list.length >= MOST) drop(list[0],false)
    const c = {id:o.id ?? by+'-'+ ++n,x:o.x,y:o.y,z:o.z,yaw:o.yaw,by,hp:HP,t:0,shook:0}
    list.push(c)
    file()
    return c
  }
  const covers = {list,spot,add,drop,
    // A round that came to rest at `at`. Whether it was in one of them.
    struck(at, damage = ROUND) {
      const c = list.find(c => at.y > c.y-.1 && at.y < c.y+SIZE.h+.15 && gap({...c,...SIZE},at.x,at.z) < .14)
      if (!c) return false
      wear(c,damage)
      return true
    },
    blast(at, harm) { for (const c of [...list]) { const h = harm(p.set(c.x,c.y+.6,c.z).distanceTo(at)); if (h > 4) wear(c,h*2.4) } },
    step(dt) {
      for (const [k,c] of list.entries()) {
        c.t += dt
        c.shook = Math.max(0,c.shook-dt*5)
        const open = Math.min(1,c.t/UNFOLD), worn = 1-c.hp/HP
        q.setFromAxisAngle(up,c.yaw)
        q.multiply(new T.Quaternion().setFromAxisAngle(s.set(1,0,0),-.06*c.shook-.16*Math.max(0,worn-.5)))
        mesh.setMatrixAt(k,m.compose(p.set(c.x,c.y,c.z),q,s.set(.35+.65*open,.2+.8*open,1)))
      }
      mesh.count = list.length
      mesh.visible = list.length > 0
      if (list.length) mesh.instanceMatrix.needsUpdate = true
    },
    clear() { list.length = 0; mesh.visible = false; file() }, broke:null}
  function wear(c, damage) {
    c.hp -= damage
    c.shook = 1
    if (c.hp > 0) return
    drop(c)
    covers.broke?.(c)
  }
  return covers
}
