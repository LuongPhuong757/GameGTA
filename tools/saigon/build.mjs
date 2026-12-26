// Turn OpenStreetMap's middle of Ho Chi Minh City into the game's tiles.
//
//   SAIGON_DATA=/path/to/raw node tools/saigon/build.mjs
//
// Reads what fetch.mjs saved. Writes data/saigon (tiles, far outlines, the
// land, the street plan, index.json) in the island's own formats
// (src/island/format.js, plan.js) and src/island/saigon/data.js (bridges,
// the metro's viaduct and the landmarks' outlines).
//
// The mapped buildings are kept as they are. Most houses are not mapped:
// the open land along every street and alley is filled with rows of tube
// houses, more behind them until the block is full. Heights nobody has
// recorded are drawn from the street a building stands on, and the houses
// of the wide streets a few storeys over the real ones, so a line always
// has something to hold; the alleys' stay low.
// Data © OpenStreetMap contributors, ODbL.
process.env.SWING_CITY = 'saigon'
import {readFileSync,writeFileSync,mkdirSync,rmSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {project,flat,rings,wound,Raster,outlines,ORIGIN} from './plane.mjs'
import {mapped,heights,bins,roads,open as bare,paved} from './places.mjs'
import {area,perimeter,centroid,simplify,clean,inside,reverse} from '../../src/island/polygon.js'
import {encodeTile,encodeFar,encodeBase,TILE,PARTY,VERSION,FACES} from '../../src/island/format.js'
import {FRONT} from '../../src/island/saigon/house.js'
import {families,hash,WALKUP,PREWAR,MODERN,SUPERTALL,LOFT,CIVIC,HOUSING,SMALL} from '../../src/island/classify.js'

const root = process.env.SAIGON_DATA
if (!root) { console.log('Usage: SAIGON_DATA=<folder> node tools/saigon/build.mjs'); process.exit(1) }
const repo = new URL('../../',import.meta.url).pathname, out = join(repo,'data/saigon')
const read = name => JSON.parse(readFileSync(join(root,name+'.json'),'utf8')).elements
const random = seed => () => { seed = seed+0x6d2b79f5|0; let t = Math.imul(seed^seed>>>15,seed|1); t ^= t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296 }

// 1. The ground covered. CORE: every street and house; WIDE: a mile of
// plain blocks past it, so the city has no edge to look over.
const nw = project(106.680,10.808), se = project(106.745,10.755)
const CORE = [Math.ceil(nw[0]),Math.ceil(nw[1]),Math.floor(se[0]),Math.floor(se[1])], PAST = 1500
const WIDE = [CORE[0]-PAST,CORE[1]-PAST,CORE[2]+PAST,CORE[3]+PAST]
const within = (x,z,[a,b,c,d],by = 0) => x > a+by && x < c-by && z > b+by && z < d-by
console.log('core',CORE)

// 2. Water, on a field of 3 m cells: the river, the canals, the ponds.
const ground = new Raster(WIDE,3)
const lie = read('water')
for (const e of lie) if (e.tags.natural === 'water') {
  const r = rings(e)
  if (r.reduce((s,q) => s+Math.abs(area(q)),0) > 900) ground.polygon(r,1)
}
// A canal past the mapped water's end runs on as a line.
for (const e of lie) if (e.tags.waterway === 'river') ground.line(flat(e.geometry),6,1)

// 3. Roads, cut where they meet. Service ways are the alleys.
const cars = e => roads[e.tags.highway] && !(e.tags.tunnel === 'yes') && !(e.tags.area === 'yes')
const ways = read('roads').filter(cars).map(e => {
  const t = e.tags, lanes = +t.lanes || 0, base = roads[t.highway]
  const width = Math.max(t.highway === 'service' ? base : 6,parseFloat(t.width) || (lanes ? lanes*3.3+(t.oneway === 'yes' ? .6 : 1.2) : t.oneway === 'yes' ? base*.75 : base))
  return {id:e.id,cls:t.highway,name:t.name || '',lanes,width:Math.min(width,30),way:t.highway === 'pedestrian' ? 2 : t.oneway === 'yes' ? 1 : t.oneway === '-1' ? -1 : 0,
    bridge:!!t.bridge && t.bridge !== 'no',geometry:e.geometry,points:flat(e.geometry)}
})
const wetAlong = p => {
  let run = 0, most = 0
  for (let k = 0; k+3 < p.length; k += 2) {
    const l = Math.hypot(p[k+2]-p[k],p[k+3]-p[k+1]), n = Math.max(1,Math.ceil(l/3))
    for (let q = 0; q < n; q++) {
      if (ground.at(p[k]+(p[k+2]-p[k])*q/n,p[k+1]+(p[k+3]-p[k+1])*q/n) === 1) most = Math.max(most,run += l/n)
      else run = 0
    }
  }
  return most
}
const length = p => { let l = 0; for (let k = 0; k+3 < p.length; k += 2) l += Math.hypot(p[k+2]-p[k],p[k+3]-p[k+1]); return l }
// A bridge over the river stands high on its own (src/island/saigon);
// over a canal it is the street, carried level across.
const HIGH = /Cầu (Ba Son|Sài Gòn|Thủ Thiêm|Tân Thuận)|Nhánh N[12]/
const high = [], decks = []
for (const w of ways) if (w.bridge) {
  w.high = HIGH.test(w.name)
  const part = {name:w.name,width:+w.width.toFixed(1),points:w.points.map(v => +v.toFixed(2))}
  if (w.high) high.push(part)
  else if (wetAlong(w.points) > 2) decks.push(part)
}
const used = new Map(), spot = p => p.lat.toFixed(7)+','+p.lon.toFixed(7)
const drives = ways.filter(w => !w.high)
for (const w of drives) if (w.cls !== 'service') for (const [k,p] of w.geometry.entries()) used.set(spot(p),(used.get(spot(p)) ?? 0)+(k && k < w.geometry.length-1 ? 1 : 1))
const lines = []
for (const w of drives) {
  let from = 0
  const g = w.geometry, last = g.length-1
  for (let k = 1; k <= last; k++) if (k === last || w.cls !== 'service' && used.get(spot(g[k])) > 1) {
    const points = w.points.slice(2*from,2*k+2)
    from = k
    const m = (points.length >> 2) << 1
    if (!within(points[0],points[1],CORE,4) || !within(points.at(-2),points.at(-1),CORE,4) || !within(points[m],points[m+1],CORE)) continue
    const s = clean(simplifyLine(points,.7),.4,0)
    if (s.length >= 4 && length(s) > 3) lines.push({...w,geometry:null,points:s,kind:w.cls === 'service' ? 3 : 1})
  }
}
function simplifyLine(p,tolerance) {
  const keep = new Set([0,p.length/2-1]), stack = [[0,p.length/2-1]]
  while (stack.length) {
    const [a,b] = stack.pop(), ax = p[2*a], az = p[2*a+1], dx = p[2*b]-ax, dz = p[2*b+1]-az, l2 = dx*dx+dz*dz || 1
    let worst = tolerance, at = -1
    for (let i = a+1; i < b; i++) {
      const t = Math.max(0,Math.min(1,((p[2*i]-ax)*dx+(p[2*i+1]-az)*dz)/l2)), d = Math.hypot(p[2*i]-ax-dx*t,p[2*i+1]-az-dz*t)
      if (d > worst) { worst = d; at = i }
    }
    if (at >= 0) { keep.add(at); stack.push([a,at],[at,b]) }
  }
  return [...keep].sort((a,b) => a-b).flatMap(i => [p[2*i],p[2*i+1]])
}
console.log('streets',lines.filter(l => l.kind === 1).length,'alleys',lines.filter(l => l.kind === 3).length,'high bridges',high.length,'decks',decks.length)

// 4. What the houses may not stand on, on 1 m cells: 1 water and its bank,
// 2 a roadway and its pavement, 3 green and open ground, 4 a building.
const field = new Raster(CORE,1), PAVE = {trunk:4,primary:4,secondary:4,tertiary:3.4,residential:2.4,unclassified:2.4,living_street:2,pedestrian:3,service:.5}
const pave = l => PAVE[l.cls.replace('_link','')] ?? 2.4
const open = new Set(['grass','cemetery','forest','flowerbed','recreation_ground','military','brownfield','greenfield','construction','meadow','orchard','farmland'])
const use = read('use'), parks = []
for (const e of [...use,...lie]) {
  const t = e.tags
  if (e.geometry && e.geometry.length < 4) continue
  if (open.has(t.landuse) || /wood|scrub|wetland|grassland/.test(t.natural || '') || /park|garden|pitch|golf_course|sports_centre|stadium/.test(t.leisure || '') ||
    /school|university|hospital|college|place_of_worship/.test(t.amenity || '') || t.place === 'square') {
    const r = rings(e)
    if (r.length) field.polygon(r,3)
    if (/^(grass|cemetery|forest|recreation_ground|flowerbed)$/.test(t.landuse || '') || /park|garden|pitch|golf/.test(t.leisure || '') || t.natural) parks.push(r)
  }
}
for (const [w,s,e,n] of mapped) { const a = project(w,n), b = project(e,s); field.polygon([[a[0],a[1],b[0],a[1],b[0],b[1],a[0],b[1]]],3) }
for (const l of lines) field.line(l.points,l.width/2+pave(l),2)
for (const b of [...high,...decks]) field.line(b.points,b.width/2+3,2)
for (let r = 0; r < field.rows; r++) for (let c = 0; c < field.cols; c++)
  if (ground.at(field.x0+c+.5,field.z0+r+.5) === 1) field.data[r*field.cols+c] = 1

// 5. The mapped buildings.
const buildings = [], drop = {}
const why = k => { drop[k] = (drop[k] ?? 0)+1 }
// The widest street within reach of a point: [its rank, how far its edge].
const RANK = {trunk:5,primary:5,secondary:4,tertiary:3,pedestrian:4,residential:2,unclassified:2,living_street:2,service:1}
const roadCells = new Map()
for (const l of lines) for (let k = 0; k+3 < l.points.length; k += 2) {
  const p = l.points, n = Math.ceil(Math.hypot(p[k+2]-p[k],p[k+3]-p[k+1])/20) || 1
  for (let q = 0; q <= n; q++) {
    const key = Math.floor((p[k]+(p[k+2]-p[k])*q/n)/40)+','+Math.floor((p[k+1]+(p[k+3]-p[k+1])*q/n)/40)
    if (!roadCells.has(key)) roadCells.set(key,new Set())
    roadCells.get(key).add(l)
  }
}
function fronting(x,z,reach) {
  let best = 0
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const l of roadCells.get((Math.floor(x/40)+i)+','+(Math.floor(z/40)+j)) ?? []) {
    const rank = RANK[l.cls.replace('_link','')] ?? 1
    if (rank <= best) continue
    const p = l.points
    for (let k = 0; k+3 < p.length; k += 2) {
      const dx = p[k+2]-p[k], dz = p[k+3]-p[k+1], t = Math.max(0,Math.min(1,((x-p[k])*dx+(z-p[k+1])*dz)/(dx*dx+dz*dz || 1)))
      if (Math.hypot(x-p[k]-dx*t,z-p[k+1]-dz*t) < l.width/2+reach) { best = rank; break }
    }
  }
  return best
}
// As built (the heights of the wide streets raised a little).
const RISE = [[8,12],[8,15],[13,22],[18,30],[22,40],[24,46]]
const seen = new Set()
for (const e of ['b1','b2','b3','b4'].flatMap(read)) {
  if (seen.has(e.type+e.id)) continue
  seen.add(e.type+e.id)
  const t = e.tags
  if (!t.building && !bins[e.id] || t.building === 'roof' || t.building === 'no' || t.building === 'construction' || t.location === 'underground') { why('kind'); continue }
  let r = rings(e).filter(q => q.length >= 6)
  if (!r.length) { why('empty'); continue }
  r.sort((a,b) => Math.abs(area(b))-Math.abs(area(a)))
  const size = Math.abs(area(r[0])), [cx,cz] = centroid(r[0])
  if (!within(cx,cz,CORE,2)) { why('outside'); continue }
  if (size < 14 || 2*size/perimeter(r[0]) < .9) { why('sliver'); continue }
  if (field.at(cx,cz) === 2 && size < 60) { why('on a road'); continue }
  r = r.map((q,k) => { let s; for (let tol = .4;; tol *= 2) { s = clean(simplify(q,tol),.3,.02); if (s.length <= 96 || tol > 8) break } return wound(s,k) })
  r = [r[0],...r.slice(1).filter(q => q.length >= 6 && Math.abs(area(q)) >= 60 && inside([r[0]],q[0],q[1]))]
  if (r[0].length < 6) { why('degenerate'); continue }
  const rnd = random(hash('osm'+e.id)), rank = fronting(cx,cz,Math.sqrt(size)/2+14)
  const levels = parseFloat(t['building:levels']) || 0, told = heights[e.id] ?? (parseFloat(t.height) || (levels ? levels*3.4+1.2 : 0))
  const civic = /school|university|hospital|church|temple|pagoda|cathedral|museum|government|train_station|civic|public/.test(t.building) || /place_of_worship|school|hospital|university|townhall/.test(t.amenity || '')
  let height = told
  if (!told) {
    const [a,b] = RISE[rank]
    height = civic ? 10+8*rnd() : size > 1800 && rank < 3 ? 9+7*rnd() : a+(b-a)*rnd()**1.4
    if (/apartments/.test(t.building)) height = Math.max(height,24+30*rnd())
  } else if (rank >= 3 && height < RISE[rank][0] && size < 900 && !civic && !heights[e.id]) height = RISE[rank][0]+4*rnd()
  if (t.building === 'shed' || t.building === 'kiosk' || t.building === 'garage') height = Math.min(height,5)
  height = Math.max(3.2,height)
  add({key:'osm'+e.id,rings:r,height,civic,mapped:true,bin:bins[e.id] ?? 0,floors:levels || Math.max(1,Math.round(height/3.5)),name:t.name})
  field.polygon(r,4)
}
function add({key,rings,height,civic = false,bin = 0,floors,home = false,name}) {
  const size = Math.abs(area(rings[0])), [cx,cz] = centroid(rings[0]), id = hash(key)
  const family = height < 4.5 || size < 24 ? SMALL : height >= 250 ? SUPERTALL : civic && height < 60 ? CIVIC : height >= 45 ? MODERN :
    home || size < 320 ? WALKUP : height < 14 && size > 900 ? LOFT : id%3 ? PREWAR : HOUSING
  buildings.push({id,bin,height,ground:0,floors,year:height >= 45 ? 1996+id%26 : 1975+id%40,cls:civic ? 'W' : home ? 'S' : height >= 45 ? id%2 ? 'D' : 'O' : 'S',
    landuse:4,area:size,rings,cx,cz,flags:bin === 1 ? 1 : 0,family,name})
}
const known = buildings.length
console.log('mapped buildings',known,drop)

// 6. The tube houses. Along both sides of every street, the widest first,
// lots of one to three houses' width are set side by side wherever the
// ground is free; then rows behind them, and behind those.
const rnd = random(1975)
function lot(x,z,ux,uz,nx,nz,w,d) {
  // Free over the whole lot, a little in from its edges?
  const e = .45, a = Math.max(2,Math.ceil((w-2*e)/1)), b = Math.max(2,Math.ceil((d-2*e)/1))
  for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) {
    const u = e+(w-2*e)*i/a, v = e+(d-2*e)*j/b
    if (field.at(x+ux*u+nx*v,z+uz*u+nz*v) !== 0) return null
  }
  return wound([x,z,x+ux*w,z+uz*w,x+ux*w+nx*d,z+uz*w+nz*d,x+nx*d,z+nz*d],0)
}
const order = lines.slice().sort((a,b) => (RANK[b.cls.replace('_link','')] ?? 1)-(RANK[a.cls.replace('_link','')] ?? 1) || b.points[0]-a.points[0])
const rows = []
let serial = 0
const house = (ring,rank,deep) => {
  const [a,b] = RISE[deep ? Math.min(rank,1) : rank], t = rnd()
  // Now and then a corner stands well over its row: a small hotel.
  const height = !deep && rank >= 3 && rnd() < .1 ? b+4+rnd()*16 : a+(b-a)*t**1.5
  add({key:'lot'+serial++,rings:[ring],height,floors:Math.max(2,Math.round(height/3.45)),home:true})
  field.polygon([ring],4)
}
for (const l of order) {
  const rank = RANK[l.cls.replace('_link','')] ?? 1, off = l.width/2+pave(l)+.3, p = l.points
  for (const side of [1,-1]) for (let k = 0; k+3 < p.length; k += 2) {
    const len = Math.hypot(p[k+2]-p[k],p[k+3]-p[k+1])
    if (len < 6) continue
    const ux = (p[k+2]-p[k])/len, uz = (p[k+3]-p[k+1])/len, nx = -uz*side, nz = ux*side
    for (let s = .5; s < len-4;) {
      const w = Math.min(len-s,rank >= 3 ? 9+rnd()*9 : 10+rnd()*9), depth = rank >= 3 ? 16+rnd()*6 : 13+rnd()*5
      if (w < 4.5) break
      const x = p[k]+ux*s+nx*off, z = p[k+1]+uz*s+nz*off
      let made = null
      for (const [ww,d] of [[w,depth],[w,depth*.65],[Math.min(w,5),depth*.65]]) if (d >= 7 && (made = lot(x,z,ux,uz,nx,nz,ww,d))) {
        house(made,rank,false)
        rows.push([x+nx*(d+.8),z+nz*(d+.8),ux,uz,nx,nz,ww,1])
        s += ww+.02
        break
      }
      if (!made) s += 1.5
    }
  }
}
// The rows behind.
for (let q = 0; q < rows.length; q++) {
  const [x,z,ux,uz,nx,nz,w,deep] = rows[q]
  if (deep > 5) continue
  const d = 14+rnd()*5
  for (const dd of [d,9]) {
    const made = lot(x,z,ux,uz,nx,nz,w,dd)
    if (!made) continue
    house(made,1,true)
    const gap = deep%2 ? 2.4 : .8
    rows.push([x+nx*(dd+gap),z+nz*(dd+gap),ux,uz,nx,nz,w,deep+1])
    break
  }
}
console.log('tube houses',buildings.length-known)

// 7. Past the core, plain blocks to the horizon.
const farRnd = random(81), STEP = 62
const before = buildings.length
for (let x = WIDE[0]+30; x < WIDE[2]-30; x += STEP) for (let z = WIDE[1]+30; z < WIDE[3]-30; z += STEP) {
  if (within(x,z,CORE,-34)) continue
  const w = 34+farRnd()*16, d = 30+farRnd()*18, edge = Math.max(CORE[0]-x,x-CORE[2],CORE[1]-z,z-CORE[3])/PAST
  let dry = farRnd() > edge*.35
  for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]) if (ground.at(x+a*(w/2+14),z+b*(d/2+14)) !== 0) dry = false
  if (!dry) continue
  const yaw = .3*Math.sin(x/900)+.3*Math.cos(z/700), c = Math.cos(yaw), s = Math.sin(yaw)
  const ring = wound([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].flatMap(([u,v]) => [x+u*c+v*s,z-u*s+v*c]),0)
  const height = farRnd() < .05 ? 45+farRnd()*60 : 11+farRnd()*14
  add({key:'past'+Math.round(x)+':'+Math.round(z),rings:[ring],height,floors:Math.round(height/3.5)})
}
console.log('past the core',buildings.length-before)

// 8. The land: all that is not water, the river and the canals cut out.
const land = outlines(ground,0,{smooth:2.4,least:900})
console.log('land pieces',land.length,'points',land.flat().reduce((n,r) => n+r.length/2,0))
const base = land.map(r => ({kind:0,rings:r})), lawns = []
const dry = (x,z) => ground.at(x,z) === 0
let parkCount = 0
for (const list of parks) for (const one of list) {
  const r = clean(simplify(one,1),.5,.01)
  if (r.length < 6 || Math.abs(area(r)) < 350) continue
  const [mx,mz] = centroid(r)
  if (!within(mx,mz,CORE) || !dry(mx,mz)) continue
  if (paved.some(([x,z]) => inside([r],x,z))) continue
  base.push({kind:1,rings:[wound(r,0)]})
  if (Math.abs(area(r)) > 900 && !bare.some(([x,z]) => inside([r],x,z))) lawns.push(['Park',wound(r,0).map(v => +v.toFixed(1))])
  parkCount++
}

// 9. Party walls, as tools/island/build.mjs finds them.
{
  const CELL = 16, grid = new Map(), key = (i,j) => i*100003+j
  const cells = (ax,az,bx,bz,fn) => { for (let i = Math.floor(Math.min(ax,bx)/CELL); i <= Math.floor(Math.max(ax,bx)/CELL); i++) for (let j = Math.floor(Math.min(az,bz)/CELL); j <= Math.floor(Math.max(az,bz)/CELL); j++) fn(key(i,j)) }
  const edge = (r,k) => { const n = (2*k+2)%r.length; return [r[2*k],r[2*k+1],r[n],r[n+1]] }
  buildings.forEach((b,index) => { b.edges = b.rings.map(r => new Uint8Array(r.length/2)); b.rings.forEach((r,ri) => { for (let k = 0; k < r.length/2; k++) {
    const e = edge(r,k); cells(...e,q => { if (!grid.has(q)) grid.set(q,[]); grid.get(q).push([index,ri,k,...e]) }) } }) })
  let party = 0
  buildings.forEach((b,index) => b.rings.forEach((r,ri) => { for (let k = 0; k < r.length/2; k++) {
    const [ax,az,bx,bz] = edge(r,k), len = Math.hypot(bx-ax,bz-az)
    if (len < .5) continue
    const ux = (bx-ax)/len, uz = (bz-az)/len, seen = new Set(), spans = []
    cells(ax,az,bx,bz,q => { for (const e of grid.get(q) ?? []) {
      if (e[0] === index || seen.has(e)) continue
      seen.add(e)
      const [,,,px,pz,qx,qz] = e, l2 = Math.hypot(qx-px,qz-pz)
      if (l2 < .3 || ((qx-px)*ux+(qz-pz)*uz)/l2 > -.97) continue
      if (Math.abs((px-ax)*uz-(pz-az)*ux) > .9 || Math.abs((qx-ax)*uz-(qz-az)*ux) > .9) continue
      const s = Math.max(0,Math.min((px-ax)*ux+(pz-az)*uz,(qx-ax)*ux+(qz-az)*uz)), t = Math.min(len,Math.max((px-ax)*ux+(pz-az)*uz,(qx-ax)*ux+(qz-az)*uz))
      if (t > s) spans.push([s,t])
    } })
    let covered = 0, end = 0
    for (const [s,t] of spans.sort((p,q) => p[0]-q[0])) if (t > end) { covered += t-Math.max(s,end); end = t }
    if (covered > .6*len) { b.edges[ri][k] |= PARTY; party++ }
    // A front: a road or an alley a few metres out from its middle.
    else if (!ri && len > 2.5) for (let d = .8; d < 5; d += .7) {
      const at = field.at((ax+bx)/2+uz*d,(az+bz)/2-ux*d)
      if (at === 2) { b.edges[ri][k] |= FRONT; break }
      if (at === 4) break
    }
  } }))
  console.log('party walls',party)
}

// 10. How far each street's fronts stand from its middle, on each side.
const EDGE = 32, edgeGrid = new Map()
for (const b of buildings) for (const r of b.rings) for (let k = 0; k < r.length; k += 2) {
  const n = (k+2)%r.length, [ax,az,bx,bz] = [r[k],r[k+1],r[n],r[n+1]]
  for (let i = Math.floor(Math.min(ax,bx)/EDGE); i <= Math.floor(Math.max(ax,bx)/EDGE); i++) for (let j = Math.floor(Math.min(az,bz)/EDGE); j <= Math.floor(Math.max(az,bz)/EDGE); j++) {
    const key = i+','+j
    if (!edgeGrid.has(key)) edgeGrid.set(key,[])
    edgeGrid.get(key).push(ax,az,bx,bz)
  }
}
function cast(x,z,dx,dz) {
  let best = Infinity
  const ex = x+dx*FACES, ez = z+dz*FACES
  for (let i = Math.floor(Math.min(x,ex)/EDGE); i <= Math.floor(Math.max(x,ex)/EDGE); i++) for (let j = Math.floor(Math.min(z,ez)/EDGE); j <= Math.floor(Math.max(z,ez)/EDGE); j++) {
    const list = edgeGrid.get(i+','+j) ?? []
    for (let k = 0; k < list.length; k += 4) {
      const sx = list[k+2]-list[k], sz = list[k+3]-list[k+1], den = dx*sz-dz*sx
      if (Math.abs(den) < 1e-9) continue
      const t = ((list[k]-x)*sz-(list[k+1]-z)*sx)/den, u = ((list[k]-x)*dz-(list[k+1]-z)*dx)/den
      if (t > 0 && t < best && u >= 0 && u <= 1) best = t
    }
  }
  return best <= FACES ? best : 0
}
const median = l => l.length ? l.sort((a,b) => a-b)[l.length >> 1] : 0
for (const s of lines) {
  const sides = [[],[]], p = s.points
  let samples = 0
  for (let k = 0; k+3 < p.length; k += 2) {
    const l = Math.hypot(p[k+2]-p[k],p[k+3]-p[k+1])
    if (l < 1) continue
    const dx = (p[k+2]-p[k])/l, dz = (p[k+3]-p[k+1])/l
    for (let d = Math.min(8,l/2); d < l-4 || d === l/2; d += 15) {
      const x = p[k]+dx*d, z = p[k+1]+dz*d, a = cast(x,z,dz,-dx), b = cast(x,z,-dz,dx)
      samples++
      if (a) sides[0].push(a)
      if (b) sides[1].push(b)
      if (d === l/2) break
    }
  }
  // Another road between a street and the fronts leaves the side open.
  s.faces = sides.map(l => l.length*3 >= samples ? Math.min(median(l),s.width/2+9) : 0)
}

// 11. The tiles.
const i0 = Math.floor(WIDE[0]/TILE), j0 = Math.floor(WIDE[1]/TILE), cols = Math.floor(WIDE[2]/TILE)-i0+1, rowsN = Math.floor(WIDE[3]/TILE)-j0+1
const tiles = new Map()
const tileFor = (x,z) => { const i = Math.floor(x/TILE), j = Math.floor(z/TILE), k = i+','+j; if (!tiles.has(k)) tiles.set(k,{i,j,buildings:[],streets:[]}); return tiles.get(k) }
for (const b of buildings) tileFor(b.cx,b.cz).buildings.push(b)
const mids = lines.map(s => { const m = (s.points.length >> 2) << 1; return [s.points[m],s.points[m+1]] })
lines.forEach((s,k) => tileFor(...mids[k]))
function pieces(points,i,j,reach) {
  const X0 = i*TILE-reach, X1 = i*TILE+TILE+reach, Z0 = j*TILE-reach, Z1 = j*TILE+TILE+reach, dense = [], corner = []
  for (let k = 0; k+3 < points.length; k += 2) {
    const steps = Math.max(1,Math.ceil(Math.hypot(points[k+2]-points[k],points[k+3]-points[k+1])/8))
    for (let q = k ? 1 : 0; q <= steps; q++) { dense.push([points[k]+(points[k+2]-points[k])*q/steps,points[k+1]+(points[k+3]-points[k+1])*q/steps]); corner.push(q === 0 || q === steps) }
  }
  const box = dense.map(([x,z]) => x >= X0 && x <= X1 && z >= Z0 && z <= Z1), out = []
  let run = null
  dense.forEach((p,k) => {
    if (!(box[k] || box[k-1] || box[k+1])) { run = null; return }
    if (!run) out.push(run = [])
    if (corner[k] || !box[k-1] || !box[k+1] || !box[k]) run.push(...p)
  })
  return out.filter(r => r.length >= 4)
}
lines.forEach((s,k) => {
  const own = tileFor(...mids[k]), p = s.points
  own.streets.push(s)
  const xs = p.filter((_,i) => !(i&1)), zs = p.filter((_,i) => i&1)
  for (let i = Math.floor((Math.min(...xs)-30)/TILE); i <= Math.floor((Math.max(...xs)+30)/TILE); i++) for (let j = Math.floor((Math.min(...zs)-30)/TILE); j <= Math.floor((Math.max(...zs)+30)/TILE); j++) {
    const t = tiles.get(i+','+j)
    if (t && t !== own && pieces(p,i,j,30).length) t.streets.push({...s,own:false})
  }
})
if (existsSync(out)) rmSync(out,{recursive:true})
mkdirSync(out,{recursive:true})
const zip = bytes => gzipSync(bytes,{level:9})
const save = (prefix,bytes) => { const name = prefix+'-'+createHash('sha256').update(bytes).digest('hex').slice(0,10)+'.bin'; writeFileSync(join(out,name),bytes); return name }
const entries = []
for (const t of [...tiles.values()].sort((a,b) => a.i-b.i || a.j-b.j)) {
  t.buildings.sort((a,b) => b.height-a.height)
  const packed = zip(encodeTile(t.i,t.j,t.buildings,t.streets.flatMap(s => pieces(s.points,t.i,t.j,60).map(points => ({...s,points})))))
  entries.push([t.i,t.j,save('t'+t.i+'_'+t.j,packed),packed.length,t.buildings.length,Math.round(Math.max(0,...t.buildings.map(b => b.height)))])
}
const middle = [Math.round((WIDE[0]+WIDE[2])/2),Math.round((WIDE[1]+WIDE[3])/2)], far = []
for (const b of buildings) {
  if (b.height < 5) continue
  let r = b.rings[0]
  for (let tol = 1.5; r.length > 24; tol *= 1.6) r = clean(simplify(b.rings[0],tol),1,.05)
  if (r.length < 6) continue
  far.push({id:b.id,bin:b.bin,height:b.height,family:b.family,floors:b.floors,ring:wound(r,0),tile:Math.floor(b.cx/TILE)-i0+(Math.floor(b.cz/TILE)-j0)*cols})
}
far.sort((a,b) => b.height-a.height)
const files = {far:save('far',zip(encodeFar(middle,far))),base:save('base',zip(encodeBase(middle,base)))}
const origin = buildings.find(b => b.flags & 1)
writeFileSync(join(out,'index.json'),JSON.stringify({format:VERSION,tile:TILE,
  frame:{origin:ORIGIN,bearing:90,shift:[0,0],note:'x east, z south, metres; the origin is the middle of the Bitexco Financial Tower'},
  grid:{i0,j0,cols,rows:rowsN},bounds:WIDE,core:CORE,origin:{height:origin.height,id:origin.id},
  // The island's part-of-town rules read a band by x: here one, the third (low streets, small shops), everywhere.
  bands:[['Sài Gòn',-1e6],['Sài Gòn',-1e6+1],['Sài Gòn',-1e6+2]].map(([name,from]) => ({name,from})),families,files,tiles:entries,
  sources:[{dataset:'OpenStreetMap',agency:'OpenStreetMap contributors',page:'https://www.openstreetmap.org/copyright'}],
  terms:'https://opendatacommons.org/licenses/odbl/',counts:{buildings:buildings.length,far:far.length,streets:lines.length,parks:parkCount}}))

// 12. The whole street lines, for the plan (tools/island/plan.mjs).
writeFileSync(join(out,'centreline.json'),JSON.stringify({source:'OpenStreetMap highways',fields:['name','way','lanes','width','points','kind'],unit:'points in decimetres',
  rows:lines.filter(l => l.kind === 1).map(l => [l.name,l.way,l.lanes,+l.width.toFixed(1),l.points.map(v => Math.round(v*10)),1])}))

// 13. The shore in the core, for the river walk: the banks of the river
// itself, in runs, and never the outline's own outer edge.
const shore = []
for (const piece of land) for (const r of piece) for (let k = 0; k < r.length; k += 2) {
  const n = (k+2)%r.length, a = [r[k],r[k+1],r[n],r[n+1]]
  if (within(a[0],a[1],CORE,10) && within(a[2],a[3],CORE,10)) shore.push(a.map(v => +v.toFixed(2)))
}

// 14. What stands by itself.
const outline = {}
for (const b of buildings) if (b.bin) outline[b.bin] = {name:b.name,height:b.height,ring:b.rings[0].map(v => +v.toFixed(2))}
const metro = use.filter(e => e.tags.railway === 'subway' && e.tags.bridge === 'yes' && e.geometry.length > 60)
  .map(e => flat(e.geometry)).map(p => { const q = []; for (let k = 0; k < p.length; k += 2) if (within(p[k],p[k+1],WIDE,20)) q.push(+p[k].toFixed(1),+p[k+1].toFixed(1)); return q })
mkdirSync(join(repo,'src/island/saigon'),{recursive:true})
writeFileSync(join(repo,'src/island/saigon/data.js'),'// Generated by tools/saigon/build.mjs from OpenStreetMap (© OpenStreetMap\n// contributors, ODbL). x east, z south, metres from the Bitexco tower.\n'+
  'export const CORE = '+JSON.stringify(CORE)+', WIDE = '+JSON.stringify(WIDE)+'\n// The landmarks\' outlines, by the number their buildings carry.\nexport const SITES = '+JSON.stringify(outline)+
  '\n// The bridges over the river, and the streets carried level over a canal.\nexport const HIGH = '+JSON.stringify(high)+'\nexport const DECKS = '+JSON.stringify(decks)+
  '\n// The parks that are planted.\nexport const PARKS = '+JSON.stringify(lawns)+
  '\n// Metro line 1 on its viaduct.\nexport const METRO = '+JSON.stringify(metro)+'\n')
writeFileSync(join(out,'shore.json'),JSON.stringify(shore))

// A plan of it all, to look at (draw.py).
if (process.env.SAIGON_DUMP) writeFileSync(process.env.SAIGON_DUMP,JSON.stringify({box:WIDE,land:land.map(r => r[0]),holes:land.flatMap(r => r.slice(1)),parks:base.filter(b => b.kind).map(b => b.rings[0]),
  streets:lines.map(l => [l.width,l.points]),buildings:buildings.map(b => [b.height,b.rings[0]]),lines:[...high,...metro.map(points => ({points}))].map(b => b.points)}))

const {plan} = await import('../island/plan.mjs')
const made = JSON.stringify(plan(out+'/',{shore,piers:[],parks:[]}))
writeFileSync(join(out,'plan.json'),made)
const p = JSON.parse(made), hist = {}
for (const b of buildings) { const k = [10,20,30,45,80,150,1000].find(h => b.height < h); hist['<'+k] = (hist['<'+k] ?? 0)+1 }
console.log({buildings:buildings.length,tiles:entries.length,MB:(entries.reduce((s,e) => s+e[3],0)/1e6).toFixed(1),densest:entries.map(e => e[4]).sort((a,b) => b-a).slice(0,5),largest:Math.max(...entries.map(e => e[3])),
  streets:p.streets.rows.length,junctions:p.junctions.rows.length,blocks:p.blocks.rows.length,plan:made.length,shore:shore.length,parkCount,hist})
