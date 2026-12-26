// Boulders: a few shapes, each a ball cut by a handful of planes and worn at
// the corners, laid by the hundred on the breakwater and at the beaches'
// ends. They wear the bay's photographed rock (../../island/halong/
// scenery.js), and are made as the player nears them, a stretch a frame.
import * as T from 'three'
import {rng} from '../../world/batch.js'
import {stone} from '../../island/halong/scenery.js'

// A ball of triangles with shared corners, cut `fine` times.
function ball(fine) {
  const p = new T.IcosahedronGeometry(1,fine).attributes.position, seen = new Map(), points = [], index = []
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i),p.getY(i),p.getZ(i)], key = v.map(q => Math.round(q*1e4)).join()
    if (!seen.has(key)) { seen.set(key,points.length); points.push(v) }
    index.push(seen.get(key))
  }
  return {points,index}
}
function shape(seed,{points,index}) {
  const rnd = rng(seed), planes = Array.from({length:13},() => {
    const y = rnd()*2-1, a = rnd()*6.283, r = Math.sqrt(1-y*y)
    return [r*Math.cos(a),y,r*Math.sin(a),.56+.34*rnd()]
  })
  const position = new Float32Array(points.length*3)
  points.forEach((v,i) => {
    // As far out this way as the nearest plane lets it, the edges rounded.
    let s = 1
    for (const [a,b,c,d] of planes) { const q = v[0]*a+v[1]*b+v[2]*c; if (q > .05) s += (q/d)**20 }
    const r = s**(-1/20)*(1+.035*Math.sin(v[0]*7+seed)*Math.sin(v[1]*6)+.02*Math.sin(v[2]*15+v[0]*11))
    position.set([v[0]*r,v[1]*r*.86,v[2]*r],3*i)
  })
  const g = new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(position,3)).setIndex(index)
  g.computeVertexNormals()
  return {position,normal:g.attributes.normal.array,index}
}
const kept = new Map()
function shapes(fine) {
  if (!kept.has(fine)) { const b = ball(fine); kept.set(fine,[3,17,29,41,58].map(s => shape(s,b))) }
  return kept.get(fine)
}

// list: [x, y, z, r, seed], a rock's middle and its size.
export function heap(list,fine) {
  const all = shapes(fine), one = all[0], n = one.position.length/3, m = one.index.length, k = list.length
  const position = new Float32Array(n*k*3), normal = new Float32Array(n*k*3), color = new Float32Array(n*k*3), surface = new Float32Array(n*k*3), index = new Uint32Array(m*k)
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), N = new T.Matrix3(), V = new T.Vector3()
  list.forEach(([x,y,z,r,seed],i) => {
    const rnd = rng(seed), s = all[Math.floor(rnd()*all.length)]
    M.compose(P.set(x,y,z),Q.setFromEuler(E.set((rnd()-.5)*.7,rnd()*6.283,(rnd()-.5)*.7)),S.set(r*(.9+.5*rnd()),r*(.66+.3*rnd()),r*(.85+.3*rnd())))
    N.getNormalMatrix(M)
    const tone = .46+.13*rnd(), warm = .004+.012*rnd()
    for (let j = 0; j < n; j++) {
      const o = 3*(i*n+j)
      V.fromArray(s.position,3*j).applyMatrix4(M).toArray(position,o)
      V.fromArray(s.normal,3*j).applyNormalMatrix(N).toArray(normal,o)
      color[o] = tone+warm; color[o+1] = tone; color[o+2] = tone-warm
      surface[o] = 2; surface[o+2] = 1
    }
    for (let j = 0; j < m; j++) index[i*m+j] = s.index[j]+i*n
  })
  const g = new T.BufferGeometry()
  for (const [name,a] of Object.entries({position,normal,color,surface})) g.setAttribute(name,new T.BufferAttribute(a,3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*k*2),2))
  g.setIndex(new T.BufferAttribute(index,1))
  return g
}

// Rocks big enough to stop someone, as bodies: upright drums.
export const bodies = (list,least = .8) => list.filter(r => r[3] >= least).map(([x,y,z,r]) => ({x,y:y-.1*r,z,w:1.7*r,h:1.35*r,d:1.7*r,yaw:0,r:.85*r,slope:0,tag:'building',grip:true,roof:true,camera:false}))

// The rocks of a place on the page. near: how close the camera comes before
// they are made; they are let go again a way past it.
let paint = null
// The bay's rock without its jungle: salt keeps these bare. Nor have they
// the coloured lights its cruises shine on it by night.
const BARE = [
  ['base=mix(base,jungle,moss);','base=mix(base,base*vec3(.80,.86,.66),moss*.55);'],
  ['if(moss>.5)k=10;',''],
  ['dim+=flood*.42*','dim+=flood*.0*'],
  ['dim=dim*3.+vec3(.075,.105,.150)','dim=dim*1.6+vec3(.040,.056,.080)']
]
function bare(ctx) {
  const material = stone(ctx)
  if (ctx.photo) for (const [from,to] of BARE) {
    if (!material.fragmentShader.includes(from)) throw Error('Shore rocks: the bay\'s rock has changed: '+from)
    material.fragmentShader = material.fragmentShader.replace(from,() => to)
  }
  material.name = 'Shore rock'
  return material
}
export function rocky(ctx,name,list,near = 620) {
  const groups = []
  for (let i = 0; i < list.length; i += 90) {
    const some = list.slice(i,i+90), x = some.reduce((s,r) => s+r[0],0)/some.length, z = some.reduce((s,r) => s+r[2],0)/some.length
    groups.push({x,z,list:some,mesh:null})
  }
  const root = new T.Group()
  root.name = name+' · rocks'
  const reach = ctx.low ? near*.6 : near
  ctx.tick?.((t,dt,camera) => {
    if (!camera) return
    let made = false
    for (const g of groups) {
      const d = Math.hypot(camera.position.x-g.x,camera.position.z-g.z)
      if (g.mesh && d > reach+120) { root.remove(g.mesh); g.mesh.geometry.dispose(); g.mesh = null }
      if (g.mesh || made || d > reach) continue
      made = true
      paint ??= bare(ctx)
      g.mesh = new T.Mesh(heap(g.list,ctx.low ? 1 : 2),paint)
      g.mesh.name = root.name
      g.mesh.castShadow = g.mesh.receiveShadow = true
      g.mesh.userData.dynamic = true
      g.mesh.matrixAutoUpdate = false
      root.add(g.mesh)
    }
  })
  return root
}
