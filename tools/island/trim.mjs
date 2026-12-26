#!/usr/bin/env node
// Ends the island at the quay of src/island/coast.js: drops everything the
// data holds north of it, so the bay can lie there. It reads and rewrites
// the generated files themselves (the raw data is not kept in the
// repository), and running it again changes nothing.
//
//   node tools/island/trim.mjs
//   node tools/island/corners.mjs && node tools/island/plan.mjs
//
// Rewritten: data/island (tiles, far, base, index, centreline) and the data
// modules shore-data, piers-data, mirror-data, shores-data (src/island/water),
// lines-data (src/island/anchors) and park/data. To have the whole island
// back, take those files from the repository's history or build them again
// (build.mjs and its neighbours).
import {readFileSync,writeFileSync,rmSync} from 'node:fs'
import {gunzipSync,gzipSync,constants} from 'node:zlib'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {TILE,encodeTile,decodeTile,encodeFar,decodeFar,encodeBase,decodeBase} from '../../src/island/format.js'
import {COAST,LAST,FRONT,END,coastAt} from '../../src/island/coast.js'

const root = fileURLToPath(new URL('../../',import.meta.url)), data = root+'data/island/'
const CATHEDRAL = 1082706                      // its transept passes the front
const index = JSON.parse(readFileSync(data+'index.json','utf8'))
const open = file => { const b = gunzipSync(readFileSync(data+file)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length) }
const zip = bytes => gzipSync(bytes,{level:constants.Z_BEST_COMPRESSION})
function save(prefix,bytes,old) {
  const packed = zip(bytes), file = prefix+'-'+createHash('sha256').update(packed).digest('hex').slice(0,10)+'.bin'
  if (old !== file) rmSync(data+old)
  writeFileSync(data+file,packed)
  return [file,packed.length]
}

// A ring cut by a line: side(x, z) above nought is dropped (Sutherland and
// Hodgman). Null when nothing is left.
function clip(ring,side) {
  const out = []
  for (let k = 0, j = ring.length-2; k < ring.length; j = k, k += 2) {
    const a = side(ring[j],ring[j+1]), b = side(ring[k],ring[k+1])
    if ((a > 0) !== (b > 0)) { const t = a/(a-b); out.push(ring[j]+(ring[k]-ring[j])*t,ring[j+1]+(ring[k+1]-ring[j+1])*t) }
    if (b <= 0) out.push(ring[k],ring[k+1])
  }
  return out.length >= 6 ? out : null
}
// The land's own ring: cut at the coast's plain line, with the coast's
// points along the cut.
function shoreline(ring) {
  if (farthest(ring) <= END) return ring
  const base = COAST[0][1], cut = clip(ring,x => x-base)
  for (let k = 0; k < cut.length; k += 2) {
    const j = (k+2)%cut.length
    if (Math.abs(cut[k]-base) > .01 || Math.abs(cut[j]-base) > .01) continue
    const z0 = cut[k+1], z1 = cut[j+1], mid = COAST.filter(([z]) => z > Math.min(z0,z1) && z < Math.max(z0,z1))
    if (Math.abs(z1-z0) < 1000) continue
    if (z0 > z1) mid.reverse()
    cut.splice(k+2,0,...mid.flatMap(([z,x]) => [x,z]))
    return cut
  }
  throw new Error('The shore does not cross the coast')
}
// A line of points, cut where it passes the last street: null when it lies past it.
function line(p) {
  let least = Infinity, most = -Infinity
  for (let k = 0; k < p.length; k += 2) { least = Math.min(least,p[k]); most = Math.max(most,p[k]) }
  if (most <= LAST+12) return p
  if (least >= LAST-12) return null
  const out = []
  for (let k = 0; k < p.length; k += 2) {
    if (p[k] <= LAST) { out.push(p[k],p[k+1]); continue }
    if (!out.length) return line(reversed(p))
    const x = p[k-2], z = p[k-1], t = (LAST-x)/(p[k]-x)
    if (t > .001) out.push(LAST,z+(p[k+1]-z)*t)
    break
  }
  return out.length >= 4 ? out : null
}
const reversed = p => { const out = []; for (let k = p.length-2; k >= 0; k -= 2) out.push(p[k],p[k+1]); return out }
const farthest = ring => { let x = -Infinity; for (let k = 0; k < ring.length; k += 2) x = Math.max(x,ring[k]); return x }

// 1. Tiles.
const {grid} = index, cols = Math.floor(END/TILE)-grid.i0+1
const entries = [], gone = new Set()
let kept = 0, streets = 0
for (const e of index.tiles) {
  const [i,j,file] = e
  if (i*TILE >= Math.max(...[0,.25,.5,.75,1].map(k => coastAt((j+k)*TILE)))) {
    for (const id of decodeTile(open(file)).id) gone.add(id)
    rmSync(data+file)
    continue
  }
  if ((i+1)*TILE < LAST-200) { entries.push(e); kept += e[4]; streets += decodeTile(open(file)).streets.length; continue }
  const t = decodeTile(open(file)), buildings = [], lines = []
  for (let b = 0; b < t.count; b++) {
    if (farthest(t.rings[b][0]) > FRONT && t.bin[b] !== CATHEDRAL) { gone.add(t.id[b]); continue }
    buildings.push({id:t.id[b],bin:t.bin[b],height:t.height[b]/10,ground:t.ground[b]/10,floors:t.floors[b],year:t.year[b],family:t.family[b],
      landuse:t.landuse[b],cls:t.cls[b],flags:t.flags[b],rings:t.rings[b],edges:t.edges[b]})
  }
  for (const s of t.streets) { const points = line(Array.from(s.points)); if (points) lines.push({...s,points}) }
  kept += buildings.length
  streets += lines.length
  const [name,bytes] = save('t'+i+'_'+j,encodeTile(i,j,buildings,lines),file)
  entries.push([i,j,name,bytes,buildings.length,Math.round(Math.max(0,...buildings.map(b => b.height)))])
}

// 2. Far outlines, on the narrower grid.
const farRaw = open(index.files.far), middle = Array.from(new Float32Array(farRaw,16,2)), f = decodeFar(farRaw), far = []
for (let b = 0; b < f.count; b++) {
  if (gone.has(f.id[b])) continue
  const i = f.tile[b]%grid.cols, j = Math.floor(f.tile[b]/grid.cols)
  if (i >= cols) continue
  far.push({id:f.id[b],bin:f.bin[b],height:f.height[b]/10,family:f.family[b],floors:f.floors[b],ring:Array.from(f.ring(b)),tile:i+j*cols})
}
const [farFile] = save('far',encodeFar(middle,far),index.files.far)

// 3. The land and the parks.
const past = x => x-LAST
const shapes = []
for (const s of decodeBase(open(index.files.base))) {
  if (s.kind === 0) { shapes.push({kind:0,rings:s.rings.map(r => shoreline(Array.from(r)))}); continue }
  const rings = s.rings.map(r => clip(Array.from(r),past)).filter(Boolean)
  if (rings.length) shapes.push({kind:s.kind,rings})
}
const [baseFile] = save('base',encodeBase(middle,shapes),index.files.base)

// 4. The index.
index.grid = {...grid,cols}
index.bounds[2] = END
index.files = {far:farFile,base:baseFile}
index.tiles = entries
index.counts = {...index.counts,buildings:kept,far:far.length,parks:shapes.filter(s => s.kind === 1).length}
writeFileSync(data+'index.json',JSON.stringify(index))

// 5. The street lines (decimetres).
const centre = JSON.parse(readFileSync(data+'centreline.json','utf8'))
centre.rows = centre.rows.flatMap(r => {
  const p = line(r[4].map(v => v/10))
  if (!p) return []
  // A line cut from its far end was turned to do it: turn it back.
  const same = Math.abs(p[0]*10-r[4][0]) < 1 && Math.abs(p[1]*10-r[4][1]) < 1
  return [[...r.slice(0,4),(same ? p : reversed(p)).map(v => Math.round(v*10)),r[5]]]
})
writeFileSync(data+'centreline.json',JSON.stringify(centre))

// 6. The data modules.
const module = async (file,change) => {
  const path = root+'src/island/'+file, text = readFileSync(path,'utf8'), m = await import(path)
  const head = text.slice(0,text.search(/^export /m))
  writeFileSync(path,head+change(m))
}
const rows = (a,per) => { const out = []; for (let i = 0; i < a.length; i += per) out.push(a.slice(i,i+per).join(',')); return out.join(',\n') }
const groups = (a,n,keep) => { const out = []; for (let i = 0; i < a.length; i += n) { const g = a.slice(i,i+n); if (keep(g)) out.push(...g) } return out }
await module('water/shore-data.js',m => `export const SHORE = [\n${rows(shoreline(m.SHORE).map(Math.round),24)}\n]\n`)
await module('water/piers-data.js',m => `export const PIERS = [\n${m.PIERS.filter(p => p[0] < LAST).map(p => '  ['+p.join(',')+']').join(',\n')}\n]\n`)
await module('water/mirror-data.js',m => `export const MIRROR = [\n${rows(groups(m.MIRROR,6,g => g[0]+Math.max(g[2],g[3])/2 < FRONT+8),6)}\n]\n`)
await module('anchors/lines-data.js',m => 'export const LINES = '+JSON.stringify(m.LINES.flatMap(l => {
  const points = line(l.points)
  return points ? [{...l,points:points.map(v => Math.round(v*10)/10)}] : []
}))+'\n')
// The far shores: Queens ends in a slanting bank, the Bronx is not there,
// and the Jersey cliffs run down into the sea across from the quay.
await module('water/shores-data.js',m => {
  const bank = (x,z) => x+.25*(z-3100)-6380
  const land = m.LAND.filter(r => Math.min(...r.filter((v,i) => i%2 === 0)) < 6000).map(r => (clip(r,bank) ?? r).map(Math.round))
  const jersey = groups(m.JERSEY,2,g => g[0] < 6000), rim = groups(m.RIM,3,g => g[0] < 5000)
  jersey.push(6240,-3130,6700,-3420,6900,-3900)
  rim.push(5900,-3540,72,6500,-3800,22)
  const line = (name,a,per) => `export const ${name} = [\n${rows(a,per)}\n]\n`
  return `export const LAND = [\n${land.map(r => '  ['+r.join(',')+']').join(',\n')}\n]\n\n`+
    '// Buildings: [x, z, width, depth, yaw in centiradians, height], six a row.\n'+line('SITES',groups(m.SITES,6,g => bank(g[0]+60,g[1]) < 0),36)+
    '// The Hudson\'s west waterline, [x, z] pairs from the harbour north.\n'+line('JERSEY',jersey,24)+
    '// The Palisades\' rim: [x, z, cliff height].\n'+line('RIM',rim,24)+
    '// Jersey towers: [x, z, height, plan].\n'+line('TOWERS',groups(m.TOWERS,4,g => g[0] < 6200),24)
})
// The parks, in delta coded fifths of a metre.
await module('park/data.js',({Q,data:d}) => {
  const read = list => { let x = 0, z = 0; return list.map((v,i) => (i%2 ? z += v : x += v)/Q) }
  const write = p => { let x = 0, z = 0; return p.map((v,i) => { const q = Math.round(v*Q), o = i%2 ? q-z : q-x; if (i%2) z = q; else x = q; return o }) }
  const place = new Map(), parks = []
  const cut = rings => rings.map(r => { const full = read(r); return farthest(full) <= LAST ? r : (c => c && write(c))(clip(full,past)) }).filter(Boolean)
  d.parks.forEach((p,k) => {
    const rings = cut(p.rings)
    if (!rings.length) return
    place.set(k,parks.length)
    parks.push({...p,rings})
  })
  const water = d.water.flatMap(w => { const rings = cut(w.rings); return place.has(w.park) && rings.length ? [{...w,park:place.get(w.park),rings}] : [] })
  const paths = d.paths.flatMap(([k,kind,width,points]) => {
    const p = place.has(k) && farthest(read(points)) <= LAST-4
    return p ? [[place.get(k),kind,width,points]] : []
  })
  const built = (d.built ?? []).flatMap(([k,ring]) => place.has(k) && farthest(read(ring)) <= LAST-4 ? [[place.get(k),ring]] : [])
  return 'export const Q = '+Q+'\nexport const data = '+JSON.stringify({parks,water,paths,built,arch:d.arch})+'\n'
})
console.log(JSON.stringify({tiles:entries.length,buildings:kept,far:far.length,cols,streets:centre.rows.length}))
