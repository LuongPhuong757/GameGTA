// The city on the bay as the game's tiles: its towers, avenues and land,
// from the plan in src/island/bay/layout.js. Nothing of it is anywhere but
// here, so there is no data to fetch.
//
//   node tools/bay/build.mjs
//
// Writes data/bay (tiles, far outlines, the land, the street plan,
// index.json) in the island's own formats (src/island/format.js, plan.js)
// and src/island/bay/data.js (the blocks the water mirrors). The old town and
// the temples are models of their own (src/island/sights), not tiles.
process.env.SWING_CITY = 'bay'
import {readFileSync,writeFileSync,mkdirSync,rmSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
const {encodeTile,encodeFar,encodeBase,TILE,VERSION} = await import('../../src/island/format.js')
const {wound} = await import('../saigon/plane.mjs')
const {centroid} = await import('../../src/island/polygon.js')
const {families,hash,PREWAR,SETBACK,MODERN,SUPERTALL} = await import('../../src/island/classify.js')
const {at,reach,A,B,C,D,E,BELTS,AVENUE,LAND,green,isle,LAGOON,SPAN} = await import('../../src/island/bay/layout.js')
const {brim} = await import('../../src/island/sights/zones.js')

const repo = new URL('../../',import.meta.url).pathname, out = join(repo,'data/bay')
const BOUNDS = [-1700,-1600,1700,1600]
let seed = 4711
const rnd = () => { seed = seed+0x6d2b79f5|0; let t = Math.imul(seed^seed>>>15,seed|1); t ^= t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296 }
const turning = t => t > A && t < B || t > C && t < D
const pace = (t,d) => turning(t) ? d*Math.PI/600 : 1

// 1. The avenues out, more of them where the corners fan wide.
const spokes = [[A,178]]
for (const [t0,t1,to] of [[A,B,3],[C,D,4]]) for (let k = 1; k < 4; k++) spokes.push([t0+(t1-t0)*k/4,k === 2 ? 178 : 284])
for (const t of [B,B+111,B+222,B+333,C,D,D+94,D+188,D+282,D+376,D+470]) spokes.push([t,178])
spokes.push([0,178],[305,178])
spokes.sort((a,b) => a[0]-b[0])
const LAST = D+470
const end = t => t > C+75 ? 584 : t > A+150 ? 484 : t >= A ? 384 : t < 306 ? 284 : 178

// 2. Streets, cut where they meet: [name, way, lanes, width, points].
const lines = []
const NAMES = ['Đại lộ Vịnh','Phố Hải Đăng','Phố Cầu Đỏ','Phố Sương Mai','Phố Chân Mây']
const street = (name,lanes,width,ts,ds) => {
  const points = []
  ts.forEach((t,i) => { const [x,z] = at(t,ds[i]); points.push(Math.round(x*10)/10,Math.round(z*10)/10) })
  lines.push({kind:1,name,way:0,lanes,width,points})
}
BELTS.forEach(([d,wide],i) => {
  const stops = spokes.filter(([t,from]) => from <= d && end(t) >= d-1).map(s => s[0])
  for (let k = 0; k+1 < stops.length; k++) {
    const [a,b] = [stops[k],stops[k+1]], m = (a+b)/2
    if (end(m) < d-1 || d > 200 && m > 300 && m < A) continue
    // The bridge comes down along this one.
    if (d === SPAN.x-LAGOON.x1 && a >= D+281) continue
    const n = turning(m) ? 6 : 1, ts = Array.from({length:n+1},(_,q) => a+(b-a)*q/n)
    street(NAMES[i],i ? 2 : 4,wide-(i ? 8 : 11),ts,ts.map(() => d))
  }
})
spokes.forEach(([t,from],i) => {
  const ds = BELTS.map(b => b[0]).filter(d => d >= from && d <= end(t))
  // The bridge's foot: nothing meets it past there.
  for (let k = 0; k+1 < ds.length; k++) street('Đại lộ '+(i+1),2,AVENUE-8,[t,t],[ds[k],ds[k+1]])
})
for (const s of lines) { const half = (s.name === NAMES[0] ? 32 : AVENUE)/2+1; s.faces = [half,half] }

// 3. The buildings: each block cut into lots, the towers highest north-west of
// the middle and falling away to the water and the hills.
const buildings = []
const crest = (x,z) => 52+250*Math.exp(-(((x-520)/250)**2+((z+330)/270)**2))+70*Math.exp(-(((x-640)/120)**2+((z-40)/150)**2))
const add = b => {
  b.rings = [wound(b.ring,0)]
  ;[b.cx,b.cz] = centroid(b.rings[0])
  b.id = hash(b.key)
  buildings.push({bin:0,ground:0,landuse:0,flags:0,edges:[new Uint8Array(b.rings[0].length/2)],...b})
}
function lot(key,t0,t1,d0,d1,tall) {
  const m = (t0+t1)/2, [x,z] = at(m,(d0+d1)/2)
  let h = crest(x,z)*(.62+rnd()*.62)
  if (!tall) h = Math.min(h*.62,95)
  if (d0 < 200) h = Math.min(h,58+rnd()*46)
  h = Math.max(30+rnd()*14,Math.min(h,345))
  const family = h >= 250 ? SUPERTALL : h > 78 ? rnd() < .42 ? SETBACK : MODERN : rnd() < .55 ? PREWAR : MODERN
  const year = family === SETBACK || family === PREWAR ? 1928 : 1996, storey = family === MODERN || family === SUPERTALL ? 3.9 : 3.6
  const n = turning(m) ? Math.max(2,Math.round((t1-t0)/12)) : 1, ring = []
  for (let k = 0; k <= n; k++) ring.push(...at(t0+(t1-t0)*k/n,d0).slice(0,2))
  for (let k = n; k >= 0; k--) ring.push(...at(t0+(t1-t0)*k/n,d1).slice(0,2))
  add({key,ring,height:h,floors:Math.round(h/storey),family,year,cls:family === PREWAR ? 'H4' : 'O4'})
}
for (let i = 0; i+1 < BELTS.length; i++) {
  const d0 = BELTS[i][0]+BELTS[i][1]/2, d1 = BELTS[i+1][0]-BELTS[i+1][1]/2
  const stops = spokes.filter(([t,from]) => from <= BELTS[i][0] && end(t) >= BELTS[i+1][0]-1 && t >= A).map(s => s[0])
  for (let k = 0; k+1 < stops.length; k++) {
    const m = (stops[k]+stops[k+1])/2
    if (end(m) < BELTS[i+1][0]-1) continue
    const p = pace(m,d0), side = AVENUE/2/p, a = stops[k]+side, b = stops[k+1]-side, long = (b-a)*p, key = i+':'+k
    if (long < 16) continue
    // One great tower on its own square now and then, else a front row and a
    // back row with a lane between.
    const [x,z] = at(m,(d0+d1)/2), high = crest(x,z)
    if (high > 150 && rnd() < .55) {
      const w = Math.min(56,long-6), g = (long-w)/2/p
      lot(key+':t',a+g,b-g,d0+11,d1-11,true)
      continue
    }
    const rows = [[d0,d0+(d1-d0)*.46],[d0+(d1-d0)*.56,d1]]
    rows.forEach(([r0,r1],r) => {
      const q = pace(m,r0), s = AVENUE/2/q, from = stops[k]+s, to = stops[k+1]-s, n = Math.max(1,Math.round((to-from)*q/34)), gap = 5/q
      const w = (to-from-gap*(n-1))/n
      for (let j = 0; j < n; j++) lot(key+':'+r+j,from+j*(w+gap),from+j*(w+gap)+w,r0,r1,rnd() < .6)
    })
  }
}
// The highest, on the square the avenues meet at.
const origin = buildings.reduce((a,b) => b.height > a.height ? b : a)
origin.flags = 1

// 4. The land: the mainland with the temples' pond out of it, and the light's isle.
const base = [{kind:0,rings:[wound(LAND,0),wound(brim(1),1)]},{kind:0,rings:[wound(isle(),0)]},{kind:1,rings:[wound(green(),0)]},{kind:1,rings:[wound(isle().map((v,i) => { const c = i&1 ? SPAN.z+805 : SPAN.x; return c+(v-c)*.965 }),0)]}]

// 5. The files.
const i0 = Math.floor(BOUNDS[0]/TILE), j0 = Math.floor(BOUNDS[1]/TILE), cols = Math.floor(BOUNDS[2]/TILE)-i0+1, rows = Math.floor(BOUNDS[3]/TILE)-j0+1
const tiles = new Map()
const tile = (x,z) => { const i = Math.floor(x/TILE), j = Math.floor(z/TILE), k = i+','+j; if (!tiles.has(k)) tiles.set(k,{i,j,buildings:[],streets:[]}); return tiles.get(k) }
for (const b of buildings) tile(b.cx,b.cz).buildings.push(b)
const middle = p => p.length === 4 ? [(p[0]+p[2])/2,(p[1]+p[3])/2] : [p[p.length/2&~1],p[(p.length/2&~1)+1]]
for (const s of lines) tile(...middle(s.points))
for (const s of lines) {
  const own = tile(...middle(s.points)), p = s.points, xs = p.filter((_,i) => !(i&1)), zs = p.filter((_,i) => i&1)
  own.streets.push(s)
  for (let i = Math.floor((Math.min(...xs)-30)/TILE); i <= Math.floor((Math.max(...xs)+30)/TILE); i++) for (let j = Math.floor((Math.min(...zs)-30)/TILE); j <= Math.floor((Math.max(...zs)+30)/TILE); j++) {
    const t = tiles.get(i+','+j)
    if (t && t !== own) t.streets.push({...s,own:false})
  }
}
if (existsSync(out)) rmSync(out,{recursive:true})
mkdirSync(out,{recursive:true})
const zip = bytes => gzipSync(bytes,{level:9})
const save = (prefix,bytes) => { const name = prefix+'-'+createHash('sha256').update(bytes).digest('hex').slice(0,10)+'.bin'; writeFileSync(join(out,name),bytes); return name }
const entries = []
for (const t of [...tiles.values()].sort((a,b) => a.i-b.i || a.j-b.j)) {
  t.buildings.sort((a,b) => b.height-a.height)
  const packed = zip(encodeTile(t.i,t.j,t.buildings,t.streets))
  entries.push([t.i,t.j,save('t'+t.i+'_'+t.j,packed),packed.length,t.buildings.length,Math.round(Math.max(0,...t.buildings.map(b => b.height)))])
}
const far = buildings.map(b => ({id:b.id,bin:0,height:b.height,family:b.family,floors:b.floors,ring:b.rings[0],tile:Math.floor(b.cx/TILE)-i0+(Math.floor(b.cz/TILE)-j0)*cols})).sort((a,b) => b.height-a.height)
const files = {far:save('far',zip(encodeFar([0,0],far))),base:save('base',zip(encodeBase([0,0],base)))}
const index = {format:VERSION,tile:TILE,frame:{origin:[0,0],bearing:0,shift:[0,0],note:'x north, z east over the bay, metres; the origin is in the middle of the lagoon'},
  grid:{i0,j0,cols,rows},bounds:BOUNDS,origin:{height:origin.height,id:origin.id},
  // The island's part-of-town rules read a band by x: here the fifth, a town's middle, everywhere.
  bands:[0,1,2,3,4].map(k => ({name:'Vịnh Mây',from:k ? -1e6+k : null})),families,files,tiles:entries,
  sources:[{dataset:'Vịnh Mây',agency:'Made for this game',page:'tools/bay/build.mjs'}],terms:'',counts:{buildings:buildings.length,far:far.length,streets:lines.length,parks:2}}
writeFileSync(join(out,'index.json'),JSON.stringify(index))
writeFileSync(join(out,'centreline.json'),JSON.stringify({source:'tools/bay',fields:['name','way','lanes','width','points','kind'],unit:'points in decimetres',
  rows:lines.map(l => [l.name,l.way,l.lanes,l.width,l.points.map(v => Math.round(v*10)),l.kind])}))
const shore = []
for (const r of [LAND,isle()]) for (let k = 0; k < r.length; k += 2) { const n = (k+2)%r.length, a = [r[k],r[k+1],r[n],r[n+1]]; if (Math.min(a[1],a[3]) > 180 && Math.max(...a.map(Math.abs)) < 1300) shore.push(a) }
const {plan} = await import('../island/plan.mjs')
writeFileSync(join(out,'plan.json'),JSON.stringify(plan(out+'/',{shore,piers:[],parks:[]})))
// What the water mirrors: the fronts nearest it and the tall ones.
const blocks = far.filter(b => { const [x,z] = centroid(b.ring); return b.height > 130 || z > 40 }).flatMap(b => {
  const r = b.ring, xs = r.filter((_,i) => !(i&1)), zs = r.filter((_,i) => i&1), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs)
  return [(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,0,b.height].map(Math.round)
})
writeFileSync(join(repo,'src/island/bay/data.js'),'// Generated by tools/bay/build.mjs. The blocks the water mirrors, as\n// ../water/mirror.js reads them: x, z, width, depth, yaw, height.\nexport const BLOCKS = '+JSON.stringify(blocks)+'\n')
const p = JSON.parse(readFileSync(join(out,'plan.json'),'utf8'))
console.log({buildings:buildings.length,tall:buildings.filter(b => b.height > 150).length,highest:origin.height,at:[origin.cx,origin.cz].map(Math.round),tiles:entries.length,KB:Math.round(entries.reduce((s,e) => s+e[3],0)/1e3),
  streets:p.streets.rows.length,junctions:p.junctions.rows.length,blocks:p.blocks.rows.length,mirrored:blocks.length/6})
