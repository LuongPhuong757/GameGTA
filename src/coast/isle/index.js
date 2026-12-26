// The coral island in the Hudson's mouth, as a piece of the harbour
// (island/water/index.js): what is built there, and beside it the ground, the
// corals and the green, which are always at hand. The water over the lagoon
// is the rivers' own (sea.js).
import {Mesh} from 'three'
import {houses} from './houses.js'
import {bedPaint,bed,corals} from './sand.js'
import {grow} from '../palm.js'
import {islandAir} from '../../island/water/index.js'
import {grove,leafPaint,trunks} from './palms.js'
import {undergrowth} from './green.js'
import {PLACE,WATER,BEACH,TOP,SHORE,JETTY,DECK,WALK,world,local,inland,slope,moorings,villas} from './layout.js'

// What is walked on: the beach in slabs that slope to the water and on under
// it as far as a man can stand, side by side along the waterline, and the
// flat middle in blocks. Beyond the last slab one swims.
export function sands() {
  const out = [], THICK = 3, n = SHORE.length
  for (let i = 0; i < n; i++) {
    const a = SHORE[i], b = SHORE[(i+1)%n], l = Math.hypot(b[0]-a[0],b[1]-a[1]), mu = (a[0]+b[0])/2, mv = (a[1]+b[1])/2
    let nu = (b[1]-a[1])/l, nv = -(b[0]-a[0])/l
    if (inland(mu+nu,mv+nv) < 0) { nu = -nu; nv = -nv }
    for (let k = 1; k < BEACH.length && BEACH[k-1][0] < 20; k++) {
      let [d0,h0] = BEACH[k-1], [d1,h1] = BEACH[k]
      // Not past the middle of the narrow bar, where the other side begins.
      const true1 = inland(mu+nu*d1,mv+nv*d1)
      if (d1 > 0 && true1 < d1-.6) {
        let t = d0
        while (t < d1 && inland(mu+nu*(t+.4),mv+nv*(t+.4)) > t) t += .4
        if (t-d0 < .3) break
        h1 = h0+(h1-h0)*(t-d0)/(d1-d0); d1 = t
      }
      const m = (d0+d1)/2, [x,z] = world(mu+nu*m,mv+nv*m), run = d1-d0
      out.push({x,y:WATER+(h0+h1)/2-THICK/2,z,w:l*(d0 < 0 ? 1.55 : 1.25)+.25,h:THICK,d:run+.04,yaw:Math.atan2(nu,nv)+PLACE.yaw,slope:(h1-h0)/run,r:0,tag:'pier',grip:false,roof:true,camera:true})
    }
  }
  // The middle, nearly flat, in strips; each as high as the sand on it.
  for (let u = -160; u < 140; u += 3) {
    let from = 0, top = null
    for (let v = -70; v <= 82; v += 2) {
      const on = [-1.5,0,1.5].every(e => inland(u+e,v) > 16), y = on ? Math.round(slope(inland(u,v))/.06)*.06 : null
      if (y === top) continue
      if (top !== null) { const [x,z] = world(u,(from+v)/2-1); out.push({x,y:WATER+top-THICK/2,z,w:3.1,h:THICK,d:v-from+.1,yaw:PLACE.yaw,slope:0,r:0,tag:'pier',grip:false,roof:true,camera:true}) }
      from = v; top = y
    }
  }
  // Where the slabs of two shores do not quite meet, small blocks.
  const near = new Map(), cell = (x,z) => Math.floor(x/8)*4096+Math.floor(z/8)
  for (const s of out) { const r = Math.hypot(s.w,s.d)/2; for (let i = Math.floor((s.x-r)/8); i <= Math.floor((s.x+r)/8); i++) for (let j = Math.floor((s.z-r)/8); j <= Math.floor((s.z+r)/8); j++) { const k = i*4096+j; near.has(k) ? near.get(k).push(s) : near.set(k,[s]) } }
  for (let u = -160; u < 140; u += 1.5) for (let v = -70; v < 80; v += 1.5) {
    const d = inland(u,v)
    if (d < 6 || d > 26) continue
    const [x,z] = world(u,v), y = WATER+slope(d)
    if (!near.get(cell(x,z))?.some(s => { const a = x-s.x, b = z-s.z, c = Math.cos(s.yaw), k = Math.sin(s.yaw), w = a*k+b*c; return Math.abs(a*c-b*k) <= s.w/2-.04 && Math.abs(w) <= s.d/2-.04 && s.y+s.h/2+s.slope*w > y-.3 }))
      out.push({x,y:y-THICK/2,z,w:3,h:THICK,d:3,yaw:PLACE.yaw,slope:0,r:0,tag:'pier',grip:false,roof:true,camera:true})
  }
  return out
}

// Dry ground there, though the map has water: the sand, the jetty, the walk.
export function onIsle(x,z) {
  if (Math.abs(x-PLACE.x) > 340 || Math.abs(z-PLACE.z) > 340) return false
  const [u,v] = local(x,z)
  return inland(u,v) > 1 || Math.abs(u-JETTY.u) < 1.6 && v > 30 && v < JETTY.to || WALK.some(([a,b]) => Math.hypot(a-u,b-v) < 1.2) || villas().some(q => Math.hypot(q.u-u,q.v-v) < 6)
}

export function isle(plain = false) {
  const piece = houses({plain})
  piece.isle = true
  piece.solids = [...piece.solids,...sands(),...trunks()]
  piece.meshes = ctx => {
    // Where a boat and a scooter lie, for whoever makes them.
    ;(ctx.moorings ??= []).push(...moorings())
    // Where one can be set down from the map.
    const elsewhere = ctx.perch
    ctx.perch = (x,z) => !!elsewhere?.(x,z) || onIsle(x,z)
    const paint = bedPaint(ctx), sand = new Mesh(bed(),paint), reef = new Mesh(corals(),paint), leaves = leafPaint(ctx)
    sand.name = 'Coral island · sand'
    sand.position.set(PLACE.x,0,PLACE.z)
    reef.name = 'Coral island · corals'
    for (const m of [sand,reef]) { m.updateMatrix(); m.matrixAutoUpdate = false; m.userData.dynamic = true; m.receiveShadow = true }
    ctx.tick((t,dt,camera) => { if (camera) reef.visible = Math.hypot(camera.position.x-PLACE.x,camera.position.z-PLACE.z) < 1500 })
    undergrowth(ctx,leaves)
    for (const {u,v,yaw} of villas()) {
      const a = yaw, [x,z] = world(u+Math.sin(a)*3.4,v+Math.cos(a)*3.4)
      ctx.light?.(x,WATER+DECK+2.2,z,13,0xffb768,1.15)
    }
    grow(ctx,grove(),{name:'Coral island palms',aerial:islandAir})
    return [sand,reef]
  }
  return piece
}
