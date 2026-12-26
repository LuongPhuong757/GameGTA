#!/usr/bin/env node
// Clears the ground of src/island/sights/zones.js: takes the buildings,
// streets and parks inside each ring out of the data, and cuts Venice's
// lagoon and Kyoto's pond out of the land. It reads and rewrites the generated files, as trim.mjs
// does, and running it again changes nothing.
//
//   node tools/island/clear.mjs
//   node tools/island/corners.mjs && node tools/island/plan.mjs
//
// Rewritten: data/island (tiles, far, base, index, centreline) and park/data.
import {readFileSync,writeFileSync,rmSync} from 'node:fs'
import {gunzipSync,gzipSync,constants} from 'node:zlib'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {TILE,encodeTile,decodeTile,encodeFar,decodeFar,encodeBase,decodeBase} from '../../src/island/format.js'
import {inside,area,centroid} from '../../src/island/polygon.js'
import {ZONES,HOLES} from '../../src/island/sights/zones.js'

const root = fileURLToPath(new URL('../../',import.meta.url)), data = root+'data/island/'
const index = JSON.parse(readFileSync(data+'index.json','utf8'))
const open = file => { const b = gunzipSync(readFileSync(data+file)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length) }
function save(prefix,bytes,old) {
  const packed = gzipSync(bytes,{level:constants.Z_BEST_COMPRESSION}), file = prefix+'-'+createHash('sha256').update(packed).digest('hex').slice(0,10)+'.bin'
  if (old !== file) rmSync(data+old)
  writeFileSync(data+file,packed)
  return [file,packed.length]
}
const zones = Object.values(ZONES), taken = (x,z) => zones.some(r => inside([r],x,z))
const reach = 80, boxes = zones.map(r => {
  const x = r.filter((v,i) => i%2 === 0), z = r.filter((v,i) => i%2)
  return [Math.min(...x)-reach,Math.min(...z)-reach,Math.max(...x)+reach,Math.max(...z)+reach]
})
// The share of a line of points that lies in a zone.
function share(p) {
  let all = 0, hit = 0
  for (let k = 2; k < p.length; k += 2) {
    const l = Math.hypot(p[k]-p[k-2],p[k+1]-p[k-1]), n = Math.max(1,Math.ceil(l/2))
    for (let i = 0; i < n; i++) { const t = (i+.5)/n; all += l/n; if (taken(p[k-2]+(p[k]-p[k-2])*t,p[k-1]+(p[k+1]-p[k-1])*t)) hit += l/n }
  }
  return all ? hit/all : taken(p[0],p[1]) ? 1 : 0
}
// Which of a list of streets go: those inside a zone or ending in one, and
// the short stubs that led to them and now lead nowhere.
const near = (x,z) => boxes.some(([a,b,c,d]) => x > a && x < c && z > b && z < d)
function going(list) {
  const out = new Set(), key = (x,z) => Math.round(x/2)+','+Math.round(z/2), ends = p => [[p[0],p[1]],[p[p.length-2],p[p.length-1]]]
  const all = list.map((s,k) => ({k,p:s.points,w:s.width,e:ends(s.points)})).filter(s => s.e.some(e => near(...e)))
  for (const s of all) if (share(s.p) > .5 || s.w < 12 && s.e.some(e => taken(...e))) out.add(s.k)
  const cut = new Set(all.filter(s => out.has(s.k)).flatMap(s => s.e.map(e => key(...e))))
  for (let more = true; more;) {
    more = false
    const meet = new Map()
    for (const s of all) if (!out.has(s.k)) for (const e of s.e) meet.set(key(...e),(meet.get(key(...e)) ?? 0)+1)
    for (const s of all) if (!out.has(s.k) && s.w < 12 && length(s.p) < 30 && s.e.some(e => cut.has(key(...e)) && meet.get(key(...e)) === 1)) {
      out.add(s.k); more = true
      for (const e of s.e) cut.add(key(...e))
    }
  }
  return out
}
const length = p => { let l = 0; for (let k = 2; k < p.length; k += 2) l += Math.hypot(p[k]-p[k-2],p[k+1]-p[k-1]); return l }
// How far a street's fronts are, no further than the edge of a zone beside it.
function fronts(s,points) {
  const n = points.length, dx = points[n-2]-points[0], dz = points[n-1]-points[1], l = Math.hypot(dx,dz)
  if (l < 1) return s.faces
  const mx = points[0]+dx/2, mz = points[1]+dz/2
  return [...s.faces].map((f,k) => {
    const side = k ? 1 : -1
    for (let d = 1; d < 60; d += .25) if (taken(mx-dz/l*side*d,mz+dx/l*side*d)) return f ? Math.min(f,d) : d
    return f
  })
}

// A street that passes near several tiles is told in each: judged once.
const same = p => [p[0],p[1],p[p.length-2],p[p.length-1]].map(Math.round).join(), told = new Map()
for (const [i,j,file] of index.tiles) if (boxes.some(([a,b,c,d]) => (i+1)*TILE > a && i*TILE < c && (j+1)*TILE > b && j*TILE < d))
  for (const s of decodeTile(open(file)).streets) { const points = Array.from(s.points); told.set(same(points),{points,width:s.width}) }
const list = [...told.values()], leaving = new Set([...going(list)].map(k => same(list[k].points)))

const gone = new Set(), entries = []
let kept = 0, dropped = 0
for (const e of index.tiles) {
  const [i,j,file] = e
  if (!boxes.some(([a,b,c,d]) => (i+1)*TILE > a && i*TILE < c && (j+1)*TILE > b && j*TILE < d)) { entries.push(e); kept += e[4]; continue }
  const t = decodeTile(open(file)), buildings = [], lines = []
  for (let b = 0; b < t.count; b++) {
    if (taken(...centroid(t.rings[b][0]))) { gone.add(t.id[b]); continue }
    buildings.push({id:t.id[b],bin:t.bin[b],height:t.height[b]/10,ground:t.ground[b]/10,floors:t.floors[b],year:t.year[b],family:t.family[b],
      landuse:t.landuse[b],cls:t.cls[b],flags:t.flags[b],rings:t.rings[b],edges:t.edges[b]})
  }
  for (const s of t.streets) {
    const points = Array.from(s.points)
    if (leaving.has(same(points))) { dropped++; continue }
    lines.push({...s,points,faces:fronts(s,points)})
  }
  kept += buildings.length
  const [name,bytes] = save('t'+i+'_'+j,encodeTile(i,j,buildings,lines),file)
  entries.push([i,j,name,bytes,buildings.length,Math.round(Math.max(0,...buildings.map(b => b.height)))])
}

const farRaw = open(index.files.far), middle = Array.from(new Float32Array(farRaw,16,2)), f = decodeFar(farRaw), far = []
for (let b = 0; b < f.count; b++) if (!gone.has(f.id[b])) far.push({id:f.id[b],bin:f.bin[b],height:f.height[b]/10,family:f.family[b],floors:f.floors[b],ring:Array.from(f.ring(b)),tile:f.tile[b]})
const [farFile] = save('far',encodeFar(middle,far),index.files.far)

const shapes = []
for (const s of decodeBase(open(index.files.base))) {
  const rings = s.rings.map(r => Array.from(r))
  if (s.kind === 0) {
    // Each hole, once, wound against the land's outline.
    for (const ring of HOLES) {
      if (rings.slice(1).some(r => Math.hypot(r[0]-ring[0],r[1]-ring[1]) < 2) || !inside([rings[0]],...centroid(ring))) continue
      const turned = []
      for (let k = ring.length-2; k >= 0; k -= 2) turned.push(ring[k],ring[k+1])
      const hole = Math.sign(area(ring)) === Math.sign(area(rings[0])) ? turned : [...ring]
      // (starting at the ring's first corner, so it is known again)
      while (hole[0] !== ring[0] || hole[1] !== ring[1]) hole.push(...hole.splice(0,2))
      rings.push(hole)
    }
  } else if (taken(...centroid(rings[0]))) continue
  shapes.push({kind:s.kind,rings})
}
const [baseFile] = save('base',encodeBase(middle,shapes),index.files.base)
index.files = {far:farFile,base:baseFile}
index.tiles = entries
index.counts = {...index.counts,buildings:kept,far:far.length,parks:shapes.filter(s => s.kind === 1).length}
writeFileSync(data+'index.json',JSON.stringify(index))

const centre = JSON.parse(readFileSync(data+'centreline.json','utf8')), before = centre.rows.length
const lost = going(centre.rows.map(r => ({points:r[4].map(v => v/10),width:r[3]})))
centre.rows = centre.rows.filter((r,k) => !lost.has(k))
writeFileSync(data+'centreline.json',JSON.stringify(centre))

// The parks' own module, in delta coded fifths of a metre.
const path = root+'src/island/park/data.js', text = readFileSync(path,'utf8'), {Q,data:d} = await import(path)
const read = list => { let x = 0, z = 0; return list.map((v,i) => (i%2 ? z += v : x += v)/Q) }
const place = new Map(), parks = []
d.parks.forEach((p,k) => { if (!taken(...centroid(read(p.rings[0])))) { place.set(k,parks.length); parks.push(p) } })
const water = d.water.filter(w => place.has(w.park)).map(w => ({...w,park:place.get(w.park)}))
const paths = d.paths.filter(p => place.has(p[0])).map(p => [place.get(p[0]),...p.slice(1)])
const built = (d.built ?? []).filter(p => place.has(p[0])).map(p => [place.get(p[0]),...p.slice(1)])
writeFileSync(path,text.slice(0,text.search(/^export /m))+'export const Q = '+Q+'\nexport const data = '+JSON.stringify({...d,parks,water,paths,built})+'\n')
console.log(JSON.stringify({buildings:kept,taken:gone.size,streets:dropped,rows:before-centre.rows.length,parks:d.parks.length-parks.length}))
