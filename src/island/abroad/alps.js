// The Alps behind Hallstatt: one ground of cliffs, ridges and valleys, from
// the village's top terrace to past the horizon, in the rock's own material
// (../halong/scenery.js: spruce low, bare stone, then snow), as the range
// behind the city on the bay is (../bay/range.js). Its slopes inside the
// world's edge are stood on, and its near woods come as the player does.
import * as T from 'three'
import {Batch,rng} from '../../world/batch.js'
import {Real} from '../real/build.js'
import {noise} from '../halong/karst.js'
import {STREET,FALLS} from './layout.js'
import {fir} from './firs.js'

export const EDGES = [10980,-1960,11920,-120]
const smooth = (a,b,v) => { const t = Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t) }
// Where they rise from: behind the village's strip, and down to the lake
// either side of it.
const front = z => 11136-150*(1-smooth(-1500,-1425,z)*smooth(-478,-552,z))+7*noise(z/38,1.7,4.2)
function ridged(x,z) {
  let sum = 0, amp = .5, weight = 1, f = 1/620
  for (let k = 0; k < 7; k++) {
    let n = 1-Math.abs(noise(x*f+17.3*k,k*7.7+.5,z*f-9.1*k))
    n = n*n*n
    sum += n*amp*weight
    weight = Math.min(1,n*1.9); amp *= .52; f *= 2.05
  }
  return sum
}
// The ground's height over the street there; under 0 where there is none.
export function height(x,z) {
  const u = x-front(z), deep = Math.max(0,x-11000)
  if (u < -60) return -8
  const side = smooth(-1800-deep*.85,-1540-deep*.6,z)*smooth(-190+Math.min(220,deep*.12),-430,z)
  const bend = 60*noise(x/300,3.3,z/300), r = ridged(x+bend,z-bend)
  const near = smooth(-4,95,u)*88*(.78+.5*noise(x/60,2.2,z/60)*.6+.35*r), far = smooth(60,340,u)*300+smooth(300,1500,u)*430
  let h = 18*smooth(-8,12,u)+near+far*(.16+1.30*r)
  // The rock the fall comes down over, and the one the lookout is let into.
  h = Math.max(h,(97+7*noise(x/14,5.5,z/14))*Math.exp(-(((z-FALLS[1])/40)**2))*smooth(11100,11136,x),88*Math.exp(-(((z+930)/34)**2))*smooth(11150,11192,x))
  return (h+5)*side-5
}

// Lines of the mesh: fine where the player goes, wider and wider past it.
const line = (from,to,step,out0,out1) => {
  const a = []
  for (let v = from; v <= to; v += step) a.push(v)
  for (let v = a.at(-1), s = step; v < out1;) { s *= 1.09; v += s; a.push(v) }
  const low = []
  for (let v = from, s = step; v > out0;) { s *= 1.09; v -= s; low.unshift(v) }
  return [...low,...a]
}
export function geometry(low = false) {
  const step = low ? 13 : 6.5, X = line(10980,11620,step,10980,15800), Z = line(-1880,-150,step,-6200,60), m = X.length, n = Z.length
  const P = new Float32Array(3*m*n), N = new Int8Array(4*m*n), C = new Uint8Array(3*m*n), S = new Float32Array(3*m*n), H = new Float32Array(m*n)
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) H[j*m+i] = height(X[i],Z[j])
  const I = []
  for (let j = 0, v = 0; j < n; j++) for (let i = 0; i < m; i++, v++) {
    const i0 = Math.max(0,i-1), i1 = Math.min(m-1,i+1), j0 = Math.max(0,j-1), j1 = Math.min(n-1,j+1)
    const gx = (H[j*m+i1]-H[j*m+i0])/(X[i1]-X[i0]), gz = (H[j1*m+i]-H[j0*m+i])/(Z[j1]-Z[j0]), l = Math.hypot(gx,1,gz), h = H[v]
    P.set([X[i],STREET+h,Z[j]],3*v); N.set([-gx/l*127,127/l,-gz/l*127,0],4*v)
    // Hollows see less of the sky than ridges do.
    const mean = (H[j*m+i0]+H[j*m+i1]+H[j0*m+i]+H[j1*m+i])/4, c = 150+20*noise(X[i]*.02,h*.02,Z[j]*.02)
    C.set([c,c*.985,c*.93],3*v); S.set([2,0,Math.min(1,Math.max(.62,1-(mean-h)*.05))],3*v)
    if (i+1 < m && j+1 < n && Math.max(h,H[v+1],H[v+m],H[v+m+1]) > -4) I.push(v,v+m,v+1,v+1,v+m,v+m+1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(P,3)); g.setAttribute('normal',new T.BufferAttribute(N,4,true)); g.setAttribute('color',new T.BufferAttribute(C,3,true)); g.setAttribute('surface',new T.BufferAttribute(S,3))
  g.setAttribute('uv',new T.BufferAttribute(new Uint8Array(2*m*n),2)); g.setIndex(new T.BufferAttribute(Uint32Array.from(I),1))
  return g
}

// What of them is stood on: sloping blocks, one to a square.
export function slopes(cell = 27) {
  const [x0,z0,x1,z1] = EDGES, out = []
  for (let x = x0; x <= x1-cell/2; x += cell) for (let z = z0; z <= z1; z += cell) {
    const e = cell/2, h = height(x,z), gx = (height(x+e,z)-height(x-e,z))/cell, gz = (height(x,z+e)-height(x,z-e))/cell, steep = Math.hypot(gx,gz)
    if (h+steep*e < -1) continue
    const yaw = Math.atan2(gx,gz), wide = cell*(Math.abs(Math.cos(yaw))+Math.abs(Math.sin(yaw))), thick = Math.max(24,steep*cell)
    out.push({x,y:STREET+h-thick/2,z,w:wide,h:thick,d:wide,yaw,r:0,slope:steep,tag:'building',grip:true,roof:true,camera:true})
  }
  return out
}
// The line where they meet the water and the village, as the maps have it.
export function shoreline(step = 30) {
  const ring = []
  for (let z = EDGES[1]; z <= EDGES[3]; z += step) {
    let x = EDGES[0]
    while (x < EDGES[2] && height(x,z) < -2) x += 6
    if (x < EDGES[2]) ring.push(x,z)
  }
  return [...ring,EDGES[2],ring.at(-1),EDGES[2],ring[1]]
}

// Their spruces, by squares: [x, y, z, how tall, which].
export const SQUARE = 150
export function grove(i,j) {
  const rnd = rng(9001+i*131+j*7), out = []
  for (let k = 0; k < 760; k++) {
    const x = EDGES[0]+(i+rnd())*SQUARE, z = EDGES[1]+(j+rnd())*SQUARE, h = height(x,z), size = rnd(), kind = Math.floor(rnd()*30)
    if (x-front(z) < 17 || h < 3 || h > 205+60*noise(x/90,7.1,z/90)) continue
    if (Math.abs(z-FALLS[1]) < 17 && x < 11150 || Math.abs(z+930) < 7 && x < 11210) continue
    if (Math.hypot(height(x+4,z)-h,height(x,z+4)-h)/4 > 1.5 || noise(x/55,1.1,z/55) < -.38) continue
    out.push([x,STREET+h-.7,z,8+size*size*14,kind])
  }
  return out
}
export const squares = () => { const out = []; for (let i = 0; i*SQUARE < 760; i++) for (let j = 0; j*SQUARE < EDGES[3]-EDGES[1]; j++) out.push([i,j]); return out }

// The meshes: the ground at once, its woods a square at a time.
export function alps(ctx,material,boughs) {
  const ground = new T.Mesh(geometry(!!ctx.low),material)
  ground.name = 'The Alps'
  ground.matrixAutoUpdate = false
  ground.userData.dynamic = true
  ground.castShadow = false
  ground.receiveShadow = true
  const reach = ctx.low ? 420 : 900, list = squares().map(([i,j]) => ({i,j,x:EDGES[0]+(i+.5)*SQUARE,z:EDGES[1]+(j+.5)*SQUARE,mesh:null}))
  ctx.tick((t,dt,camera) => {
    const c = camera?.position
    if (!c || c.x < EDGES[0]-reach-300 && !list.some(k => k.mesh)) return
    let best = null, least = reach
    for (const k of list) {
      const d = Math.hypot(k.x-c.x,k.z-c.z)
      if (k.mesh && d > reach+160) { ctx.scene.remove(k.mesh); k.mesh.geometry.dispose(); k.mesh = null }
      if (!k.mesh && !k.bare && d < least) { least = d; best = k }
    }
    if (!best) return
    const trees = grove(best.i,best.j)
    if (!trees.length) { best.bare = true; return }
    const real = !!ctx.detailPaint, b = real ? new Real(best.i*31+best.j+3) : new Batch()
    trees.forEach(([x,y,z,tall,k],i) => { if (ctx.low && i%2) return; real ? b.spruce(x,y,z,tall*1.1,k) : fir(b,x,y,z,tall,k,3,6) })
    const mesh = best.mesh = new T.Mesh(b.geometry(true),real ? ctx.detailPaint : boughs)
    mesh.name = 'Spruces of the Alps'
    mesh.matrixAutoUpdate = false
    mesh.userData.dynamic = true
    mesh.castShadow = mesh.receiveShadow = true
    ctx.scene.add(mesh)
  })
  return ground
}
