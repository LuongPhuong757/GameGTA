// Whether the enemy's traps lie where they are fair (src/soldier/story/
// trap-zones.js), worked out from the city's own solids, with no browser: each
// stands on the ground, with a way past it; the stretch can be come through
// with all of them laid; whoever comes the usual way, or any other way over
// open ground, sees the lamp from eight metres; and all keep off from what
// they are to keep off (keep-off.mjs).
//
//   node tools/soldier/traps.mjs            all chapters
//   node tools/soldier/traps.mjs 4 9        some of them
//   node tools/soldier/traps.mjs fix 4      and a better spot near each bad one
//   node tools/soldier/traps.mjs map 4 pond  the ground there, a metre a letter
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Vector3} from 'three'
import {decodeTile} from '../../src/island/format.js'
import {buildTile} from '../../src/island/build.js'
import {sights} from '../../src/island/sights/index.js'
import {brim} from '../../src/island/sights/zones.js'
import {shore} from '../../src/coast/shore/index.js'
import {BEACHES,brink,local} from '../../src/coast/shore/layout.js'
import {isle as island} from '../../src/coast/isle/index.js'
import {WATER as TIDE,shrubs,world} from '../../src/coast/isle/layout.js'
import {geometry} from '../../src/game/motion/geometry.js'
import {body} from '../../src/game/motion/body.js'
import {createGround} from '../../src/soldier/ground.js'
import {SITES,solids} from '../../src/soldier/posts.js'
import {lagoon,rooms,solids as walls} from '../../src/soldier/rooms/plans.js'
import {chapterOf} from '../../src/soldier/story/chapters.js'
import {HILLS} from '../../src/soldier/story/places.js'
import {ZONES} from '../../src/soldier/story/trap-zones.js'
import {charge,lastOf,placesOf,trips} from '../../src/soldier/story/traps.js'
import {COMES,FLOORS,LED,points} from './keep-off.mjs'

// ---- the city as it is built ----
const dir = new URL('../../data/island/',import.meta.url)
let names = null, bands = null
function tile(i, j) {
  names ??= readdirSync(dir); bands ??= JSON.parse(readFileSync(new URL('index.json',dir))).bands
  const n = names.find(n => n.startsWith(`t${i}_${j}-`))
  if (!n) return []
  const u = gunzipSync(readFileSync(new URL(n,dir))), {shapes:s} = buildTile(decodeTile(u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength)),bands,{detail:'base',low:true}), all = []
  for (let k = 0; k < s.length; k += 8) all.push({x:s[k],y:s[k+1],z:s[k+2],w:s[k+3],h:s[k+4],d:s[k+5],yaw:s[k+7],tag:'building'})
  return all
}
const tiles = new Map(), at = (i, j) => { const k = i+','+j; if (!tiles.has(k)) tiles.set(k,tile(i,j)); return tiles.get(k) }
let sites = null, far = null
function standing(chapter) {
  far ??= [...sights(true).flatMap(s => s.solids),...shore(true).flatMap(p => p.solids),...island(true).solids]
  const own = [...SITES,...chapter.base ? [chapter.base] : [],...chapter.outposts ?? [],...chapter.works ?? []]
  let built = []
  try { built = chapter.solids?.({}) ?? [] } catch { /* wants the city itself */ }
  return [...far,...solids(own),...walls([...rooms,...lagoon,...chapter.houses ?? []]),...built,...(chapter.breaks ?? []).filter(b => b.kind !== 'barge').map(b => ({...b,y:b.y+b.h/2,tag:'break'}))]
}
const PAD = 48
// The pond of the garden is no ground either, nor its very brink.
const RIM = brim(1), pond = (x, z) => { let inside = false; for (let i = 0, j = RIM.length-2; i < RIM.length; j = i, i += 2) if (RIM[i+1] > z !== RIM[j+1] > z && x < (RIM[j]-RIM[i])*(z-RIM[i+1])/(RIM[j+1]-RIM[i+1])+RIM[i]) inside = !inside; return inside }
export function field(chapter, box, extra = []) {
  const [x0,z0,x1,z1] = [box[0]-PAD,box[1]-PAD,box[2]+PAD,box[3]+PAD], all = [...extra], add = list => { for (const s of list) if (s.x+s.w/2+s.d/2 > x0 && s.x-s.w/2-s.d/2 < x1 && s.z+s.w/2+s.d/2 > z0 && s.z-s.w/2-s.d/2 < z1) all.push(s) }
  for (let i = Math.floor((x0-20)/256); i <= Math.floor((x1+20)/256); i++) for (let j = Math.floor((z0-20)/256); j <= Math.floor((z1+20)/256); j++) add(at(i,j))
  add(sites ??= standing(chapter))
  const geo = geometry({shapes:all},new Vector3()), sea = (x, z) => chapter.number === 5 || [[0,0],[2.5,0],[-2.5,0],[0,2.5],[0,-2.5]].some(([u,v]) => pond(x+u,z+v)) || BEACHES.some(b => { const [u,v] = local(b,x,z); return Math.abs(u) < b.L/2 && v > brink(b,u) && v < 60 }), feet = body(geo,sea), ground = createGround(geo,feet,HILLS)
  return {geo,feet,ground,look(x, y, z) { ground.reset(); for (let n = 0; n < 420; n++) ground.step(new Vector3(x,y,z)) }}
}

// ---- what is asked of a spot ----
const SEEN = 8.5, a = new Vector3(), b = new Vector3()
// The island's low green stops nobody, but hides what lies in or behind it.
let green = null
const bushes = () => green ??= shrubs().map(([u,v,y,,size]) => { const [x,z] = world(u,v); return {x,z,r:size*1.25,top:TIDE+y+size*1.1} })
const leafy = (a, b) => bushes().some(s => {
  const dx = b.x-a.x, dz = b.z-a.z, k = Math.max(0,Math.min(1,((s.x-a.x)*dx+(s.z-a.z)*dz)/(dx*dx+dz*dz)))
  return Math.hypot(a.x+dx*k-s.x,a.z+dz*k-s.z) < s.r && a.y+(b.y-a.y)*k < s.top
})
const free = (f, x, y, z) => { const q = f.feet.below(x,y+1.2,z,3)?.y; return q !== undefined && Math.abs(q-y) < .3 && f.feet.clear(x,y+.4,z) && f.ground.open(Math.floor(x),Math.floor(z)) }
const sees = (f, x, z, t) => { const c = charge(t); a.set(x,(f.feet.below(x,t.y+1.6,z,4)?.y ?? t.y)+1.45,z); b.set(c.x,c.y+(t.kind === 'mine' ? .03 : .1),c.z); return f.geo.cast(a,b,.06,false) > a.distanceTo(b)-.4 && !leafy(a,b) }
// And from where the player himself looks, behind the shoulder: a low wall or a
// bush right before the man hides more from there. In a narrow place the
// picture is drawn in to him, and his own eyes are all there is to go by.
const BACK = 2.6, UP = 1.15
function shown(f, x, z, t) {
  if (!sees(f,x,z,t)) return false
  const c = charge(t), l = Math.hypot(x-c.x,z-c.z), y = f.feet.below(x,t.y+1.6,z,4)?.y ?? t.y
  a.set(x,y+1.6,z); b.set(x+(x-c.x)/l*BACK,y+UP,z+(z-c.z)/l*BACK)
  if (f.geo.cast(a,b,.1,false) < BACK) return true
  a.copy(b); b.set(c.x,c.y+(t.kind === 'mine' ? .03 : .1),c.z)
  return f.geo.cast(a,b,.06,false) > a.distanceTo(b)-.4 && !leafy(a,b)
}
const gap = (x, z, [x0,z0], [x1,z1]) => { const u = x1-x0, v = z1-z0, l = u*u+v*v, k = l ? Math.max(0,Math.min(1,((x-x0)*u+(z-z0)*v)/l)) : 0; return Math.hypot(x0+u*k-x,z0+v*k-z) }
export function keeps(number, zone, t, off = points(number)) {
  const bad = []
  for (const [x,z,r] of off) { const d = gap(x,z,...ends(t)); if (d < r) bad.push(`${d.toFixed(1)} m from (${x.toFixed(0)}, ${z.toFixed(0)}), wants ${r}`) }
  for (const {name,way,roll} of LED[number] ?? []) {
    if (roll && zone.roll?.[0] === roll[0] && zone.roll[1] !== roll[1]) continue
    for (let k = 1; k < way.length; k++) if (Math.min(gap(t.x,t.z,way[k-1],way[k]),...ends(t).map(([x,z]) => gap(x,z,way[k-1],way[k]))) < 3) { bad.push('on the way of '+name); break }
  }
  return bad
}
export const ends = t => { const u = Math.cos(t.yaw ?? 0)*(t.w ?? 0)/2, v = -Math.sin(t.yaw ?? 0)*(t.w ?? 0)/2; return [[t.x-u,t.z-v],[t.x+u,t.z+v]] }
function faults(f, number, zone, t, route) {
  const bad = keeps(number,zone,t), c = charge(t), floor = f.feet.below(t.x,t.y+1.2,t.z,3)?.y
  if (floor === undefined || Math.abs(floor-t.y) > .15) return [...bad,'no ground at '+t.y+': '+floor?.toFixed(2)]
  for (const [x,z] of ends(t)) { const y = f.feet.below(x,t.y+1.2,z,3)?.y; if (y === undefined || Math.abs(y-t.y) > .25) bad.push('one of its posts hangs in the air') }
  if (!f.feet.clear(c.x,t.y+.3,c.z)) bad.push('its charge is in a wall')
  // Past it on one side or the other, wide enough for a man.
  const u = Math.cos(t.yaw), v = -Math.sin(t.yaw)
  let run = 0, best = 0
  for (let n = -28; n <= 28; n++) { const x = t.x+u*n*.25, z = t.z+v*n*.25; run = !trips(t,{x,y:t.y,z}) && free(f,x,t.y,z) ? run+1 : 0; best = Math.max(best,run) }
  if (best < 3) bad.push('no way past')
  // From wherever one can walk straight at it.
  let all = 0, seen = 0
  for (let k = 0; k < 24; k++) {
    const x = t.x+Math.cos(k*Math.PI/12)*SEEN, z = t.z+Math.sin(k*Math.PI/12)*SEEN
    if (!free(f,x,t.y,z) || !f.ground.straight(x,z,t.x,t.z)) continue
    all++; if (shown(f,x,z,t)) seen++
  }
  if (!all) bad.push('nobody comes straight at it: round a corner')
  else if (seen < all*.85) bad.push(`seen from ${seen} of ${all} sides`)
  // And along the usual way.
  if (route) {
    let l = 0, x = route[0], z = route[1]; const line = [[x,z,0]]
    for (let k = 2; k < route.length; k += 2) { const d = Math.hypot(route[k]-x,route[k+1]-z); for (let s = .5; s < d; s += .5) line.push([x+(route[k]-x)*s/d,z+(route[k+1]-z)*s/d,l+s]); l += d; x = route[k]; z = route[k+1]; line.push([x,z,l]) }
    const by = line.reduce((p,q) => Math.hypot(q[0]-t.x,q[1]-t.z) < Math.hypot(p[0]-t.x,p[1]-t.z) ? q : p)
    if (Math.hypot(by[0]-t.x,by[1]-t.z) < (t.w ?? 0)/2+6) { if ([SEEN,7,5.5].some(d => { const from = line.findLast(p => p[2] <= by[2]-d); return from && !shown(f,from[0],from[1],t) })) bad.push('not seen along the usual way') }
    // Off the way: from the side one would turn to it from.
    else for (const turn of [0,-.26,.26]) { const k = Math.atan2(by[1]-t.z,by[0]-t.x)+turn, x = t.x+Math.cos(k)*SEEN, z = t.z+Math.sin(k)*SEEN; if (free(f,x,t.y,z) && !shown(f,x,z,t)) { bad.push('not seen from the side of the usual way'); break } }
  }
  return bad
}

// From point to point of a way, or null.
function along(f, ways) {
  const all = []
  for (let k = 1; k < ways.length; k++) { const part = f.ground.route(...ways[k-1],...ways[k],30000); if (!part) return null; all.push(...part) }
  return all
}
export function prove(number, {fix = false, names:only = null} = {}) {
  const chapter = chapterOf(number), out = [], laid = []
  sites = null
  for (const zone of ZONES[number] ?? []) {
    if (only && !only.includes(zone.name)) continue
    const all = placesOf(zone).map(t => ({yaw:0,...t})), ways = COMES[number]?.[zone.name], y = FLOORS[number]?.[zone.name] ?? all[0].y
    const pts = [...all.map(t => [t.x,t.z]),...ways ?? []], box = [Math.min(...pts.map(p => p[0])),Math.min(...pts.map(p => p[1])),Math.max(...pts.map(p => p[0])),Math.max(...pts.map(p => p[1]))]
    const f = field(chapter,box), mx = (box[0]+box[2])/2, mz = (box[1]+box[3])/2
    const wide = Math.max(box[2]-box[0],box[3]-box[1]) > 140
    if (!wide) f.look(mx,y,mz)
    const route = ways && !wide ? along(f,ways) : null, first = route && [...ways[0],...route]
    const row = {zone:zone.name,n:zone.n,spots:[],faults:[],way:first}
    if (ways && !wide && !route) row.faults.push('the usual way is shut as it stands')
    for (const [k,t] of all.entries()) {
      if (wide) f.look(t.x,t.y,t.z)
      const apart = t => laid.some(o => (!o.roll || !zone.roll || o.roll[0] !== zone.roll[0] || o.roll[1] === zone.roll[1]) && gap(o.t.x,o.t.z,...ends(t)) < 3.4) ? ['too close to another'] : []
      let bad = [...faults(f,number,zone,t,first && route ? first : null),...apart(t)], best = t
      if (bad.length && fix) {
        search:for (let r = 0; r <= 12; r += .75) for (let q = 0; q < (r ? 16 : 1); q++) for (const turn of t.kind === 'mine' ? [0] : [0,Math.PI/2,Math.PI/4,-Math.PI/4]) for (const w of t.w > 2.7 ? [t.w,2.7] : [t.w]) for (const side of t.kind === 'mine' ? [1] : [t.side,-t.side]) {
          const x = t.x+Math.cos(q*Math.PI/8)*r, z = t.z+Math.sin(q*Math.PI/8)*r, floor = f.feet.below(x,t.y+1.6,z,4)?.y
          if (floor === undefined) continue
          const o = {...t,x:+x.toFixed(2),z:+z.toFixed(2),y:+floor.toFixed(2),...t.kind !== 'mine' && {yaw:+(t.yaw+turn).toFixed(3),w,side}}
          if (faults(f,number,zone,o,first && route ? first : null).length || apart(o).length) continue
          best = o; break search
        }
      }
      laid.push({t:best,roll:zone.roll})
      row.spots.push({k,t:best,was:bad,moved:best !== t})
    }
    // With every one of them there: a way through all the same.
    if (route) {
      const g = field(chapter,box,row.spots.map(({t}) => ({x:t.x,y:t.y+1,z:t.z,w:t.kind === 'mine' ? 1 : t.w,h:2,d:t.kind === 'mine' ? 1 : .3,yaw:t.yaw,tag:'x'})))
      g.look(mx,y,mz)
      if (!along(g,ways)) row.faults.push('no way through with all of them laid')
    }
    if (zone.till && lastOf(chapter.beats,zone.till) < 0) row.faults.push('no beat '+zone.till)
    out.push(row)
  }
  return out
}

if (process.argv[1]?.endsWith('soldier/traps.mjs')) {
  const args = process.argv.slice(2), fix = args[0] === 'fix', wanted = args.map(Number).filter(Boolean), only = args.filter(a => a !== 'fix' && !Number(a))
  let bad = 0
  if (args[0] === 'map') {
    const n = wanted[0], zone = ZONES[n].find(z => z.name === args[2]), all = placesOf(zone), y = FLOORS[n]?.[zone.name] ?? all[0].y, pts = [...all.map(t => [t.x,t.z]),...COMES[n]?.[zone.name] ?? []]
    const x0 = Math.floor(Math.min(...pts.map(p => p[0])))-10, x1 = Math.ceil(Math.max(...pts.map(p => p[0])))+10, z0 = Math.floor(Math.min(...pts.map(p => p[1])))-10, z1 = Math.ceil(Math.max(...pts.map(p => p[1])))+10, f = field(chapterOf(n),[x0,z0,x1,z1]), here = new Map(all.map((t,k) => [Math.floor(t.x)+','+Math.floor(t.z),k]))
    f.look((x0+x1)/2,y,(z0+z1)/2)
    const off = points(n)
    console.log('from '+x0+' '+z0)
    for (let z = z0; z <= z1; z++) { let l = String(z).padStart(6)+' '; for (let x = x0; x <= x1; x++) l += here.get(x+','+z) ?? (COMES[n]?.[zone.name]?.some(p => Math.floor(p[0]) === x && Math.floor(p[1]) === z) ? '@' : f.ground.open(x,z) ? off.some(p => Math.hypot(p[0]-x-.5,p[1]-z-.5) < p[2]) ? 'o' : '.' : '#'); console.log(l) }
    process.exit(0)
  }
  for (const n of wanted.length ? wanted : Object.keys(ZONES).map(Number)) {
    console.log('chapter '+n)
    for (const {zone,n:count,spots,faults} of prove(n,{fix,names:only.length ? only : null})) {
      // Chapter 6 keeps those it has always had, as the player knows them.
      const first = ZONES[n].find(z => z.name === zone).spots.length, old = k => n === 6 && k < first
      const wrong = spots.filter(s => s.was.length && !s.moved && !old(s.k))
      bad += wrong.length+faults.length
      console.log(`  ${zone} (${count} of ${spots.length})${faults.length ? ' BAD '+faults.join('; ') : ''}`)
      for (const {k,t,was,moved} of spots) if (was.length) console.log(`    ${moved ? 'moved' : old(k) ? 'as ever' : 'BAD  '} ${k} ${t.kind}: ${was.join('; ')}${moved ? `\n          ${t.kind}([${t.x},${t.z},${t.y}]${t.kind === 'mine' ? '' : `,${t.yaw},${t.w},${t.side}`})` : ''}`)
    }
  }
  console.log(bad ? bad+' to look at' : 'all of them fair')
  process.exit(bad ? 1 : 0)
}
