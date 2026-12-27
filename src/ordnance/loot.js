// What lies about to be picked up: what men shot down leave, for a while,
// guns put down for others, and boxes, till they are emptied.
import * as T from 'three'
import {BOX} from './supply.js'
import {bandage,bottle,can,crate,grenade,helmet,medkit,rocket,rounds,stunner,tnt,vest,BORE,MUZZLE} from './models.js'
import {folded} from './cover.js'
import {dressGun} from './armory.js'
import {WORN,piece} from './armour.js'

const MOST = 10, LIFE = 45, KEPT = 150, REACH = 1.4, CRATE = 1.7, GUNS = 14
const lasts = l => l.kind === 'gun' || l.kind === 'ammo' || WORN.includes(l.kind) ? KEPT : LIFE
// The shape a thing is drawn in: armour has one for each level.
const shapeOf = l => WORN.includes(l.kind) ? l.kind+l.item.level : l.kind

// `first`, `plain`: the shapes and paints of guns (armory.js).
export function createLoot(ctx, material, {first, plain} = {}) {
  const shapes = {grenade:grenade().scale(4.2,4.2,4.2),fire:bottle().scale(2.4,2.4,2.4),smoke:can().scale(2.8,2.8,2.8),flash:stunner().scale(3.2,3.2,3.2),rocket:rocket().translate(-BORE[0],-BORE[1],-MUZZLE-.12).scale(1.5,1.5,1.5),
    ammo:rounds().scale(1.35,1.35,1.35),bandage:bandage().scale(1.7,1.7,1.7),medkit:medkit().scale(1.1,1.1,1.1),tnt:tnt().scale(1.7,1.7,1.7),cover:folded().scale(1.05,1.05,1.05),box:crate(),
    ...Object.fromEntries([1,2,3].flatMap(n => [['vest'+n,vest(n).scale(1.15,1.15,1.15)],['helmet'+n,helmet(n).scale(1.5,1.5,1.5)]]))}
  const meshes = Object.fromEntries(Object.entries(shapes).map(([name,g]) => {
    const mesh = new T.InstancedMesh(g,material,MOST)
    Object.assign(mesh,{name:'Loot '+name,frustumCulled:false,visible:false,count:0})
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
    return [name,mesh]
  }))
  const guns = first ? Array.from({length:GUNS},() => {
    const mesh = new T.Mesh(first.gun,first.steel)
    Object.assign(mesh,{name:'Loot gun',frustumCulled:false,visible:false,matrixAutoUpdate:false})
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
    return mesh
  }) : []
  // {kind, p, holds: {grenade, ...}, item: a gun's own count, or a piece of
  // armour; gun, armour: what a box has besides, t, id}
  const list = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3()
  function add(kind, at, id = null) {
    const same = list.filter(l => l.kind === kind)
    if (same.length >= (kind === 'gun' ? GUNS : MOST)) list.splice(list.indexOf(same[0]),1)
    const thing = {kind,p:at.clone(),holds:kind === 'box' ? {...BOX.grenade} : kind === 'gun' ? {} : {[kind]:1},item:null,gun:null,armour:null,t:0,id,turn:Math.random()*3}
    list.push(thing)
    return thing
  }
  const leave = (item, at) => Object.assign(add('gun',at),{item})
  const lay = (kind, level, at) => Object.assign(add(kind,at),{item:piece(kind,level)})
  // `take(kind, n, thing)`: how many of them he had room for. `open(box)`: he is at
  // a box for the first time. Hands back what was picked up this tick,
  // {grenade, rocket, ...}, or null. Guns are taken otherwise (index.js).
  function step(dt, body, take, open = () => {}) {
    let got = null
    for (let k = list.length-1; k >= 0; k--) {
      const l = list[k], box = l.kind === 'box'
      l.t += dt
      if (l.kind !== 'gun') {
        if (take && Math.hypot(l.p.x-body.x,l.p.z-body.z) < (box ? CRATE : REACH) && Math.abs(l.p.y-body.y) < 2) {
          if (box && (l.gun || l.armour)) { open(l); l.gun = l.armour = null }
          for (const kind of Object.keys(l.holds)) {
            const n = take(kind,l.holds[kind],l)
            if (n) { got ??= {}; got[kind] = (got[kind] ?? 0)+n; l.holds[kind] -= n }
          }
        }
        if (Object.values(l.holds).every(n => n < 1) && !l.gun && !l.armour) { list.splice(list.indexOf(l),1); continue }
      }
      if (!box && l.t > lasts(l) && !l.kept) list.splice(list.indexOf(l),1)
    }
    draw()
    return got
  }
  function place(l) {
    const life = l.kept ? Infinity : lasts(l), grow = Math.min(1,l.t*5)*Math.min(1,(life-l.t)*2), seen = life-l.t > 6 || Math.sin(l.t*14) > -.3
    return m.compose(p.copy(l.p).setY(l.p.y+.5+.06*Math.sin(l.t*2.4)),q.setFromEuler(e.set(l.kind === 'rocket' ? -.5 : l.kind === 'gun' ? -.25 : 0,l.t*1.5,0,'YXZ')),s.setScalar(seen ? grow*(l.kind === 'gun' ? 1.15 : 1) : 0))
  }
  function draw() {
    for (const [name,mesh] of Object.entries(meshes)) {
      let n = 0
      for (const l of list) {
        if (shapeOf(l) !== name) continue
        if (name === 'box') m.compose(l.p,q.setFromAxisAngle(p.set(0,1,0),l.turn),s.setScalar(1))
        else place(l)
        mesh.setMatrixAt(n++,m)
      }
      mesh.count = n
      mesh.visible = n > 0
      if (n) mesh.instanceMatrix.needsUpdate = true
    }
    let n = 0
    for (const l of list) {
      if (l.kind !== 'gun' || n === guns.length) continue
      const mesh = dressGun(guns[n++],l.item.id,first,plain)
      mesh.matrix.copy(place(l))
      mesh.matrixWorldNeedsUpdate = true
      mesh.visible = true
    }
    while (n < guns.length) guns[n++].visible = false
  }
  return {list,add,leave,lay,step,clear() { list.length = 0; for (const mesh of [...Object.values(meshes),...guns]) mesh.visible = false; for (const mesh of Object.values(meshes)) mesh.count = 0 }}
}
