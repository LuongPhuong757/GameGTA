// The ground both maps draw (minimap.js, atlas.js): the land and the water,
// the parks, the city's blocks, its streets with their names, and its tall
// buildings, sorted into squares so either map draws only those in sight.
//
// The look is a street map's: calm grey blocks, pale streets that stand out
// of them, the wide ones brighter, green parks and blue water, so colour
// is left for what matters: you, the spot marked and the sights.
//
// The island's streets and blocks come from its traffic's own plan
// (island/plan.js), its land and parks from its land file; the old city,
// which has neither, shows its buildings and its river alone.

import { mapName } from '../../map.js'
import { tries } from '../../again.js'

// The city in squares this many metres wide.
export const CELL = 250

export const tone = {land:'#363b46',lot:'#4a505d',low:'#5b6270',tall:'#747c8b',water:'#2c73a8',park:'#477f55',
  minor:'#9aa2b0',main:'#d9dde4',fast:'#f0c46c'}

// Buildings this tall, in metres above the street, are the lighter ones.
const TALL = 80

// Which of three weights a street is drawn at: 0 a side street or an alley,
// 1 an avenue or any wide street, 2 a highway. A city off a grid has no
// avenues by its plan's class, which only says which way a street runs:
// there `main`, the names of the streets with lanes marked on them, tells.
export const weight = ({cls,width,name},main = null) => cls === 3 ? 2 :
  main ? main.has(name) || width >= 14 ? 1 : 0 : cls === 1 && width >= 9 || width >= 14 ? 1 : 0
export const laned = streets => new Set(streets.filter(s => s.name && s.dataLanes >= 2 && !/^Hẻm/.test(s.name)).map(s => s.name))

// A street's name as it is read: the city's records have New York's in
// capitals with bare numbers (W 34 ST), written here W 34th St. A name with
// small letters is left as it is, and one that is none is empty.
export function streetName(raw = '') {
  if (!raw || /^UNNAMED|^DRIVEWAY|^ALLEY$|^RAMP$/i.test(raw)) return ''
  if (/\p{Ll}/u.test(raw)) return raw
  return raw.split(/\s+/).map((w,i,all) => {
    if (/^\d+$/.test(w) && all.length > 1) {
      const n = Number(w), t = n%100
      return n+(t > 10 && t < 14 ? 'th' : ['th','st','nd','rd'][n%10] ?? 'th')
    }
    if (/^(FDR|II|III|NYC)$/.test(w)) return w
    return w[0]+w.slice(1).toLowerCase()
  }).join(' ')
}

const key = (i,j) => (i+2048)*4096+j+2048
const cellOf = v => Math.floor(v/CELL)

// The nearest point's distance from (x, z) to the segment (ax, az)-(bx, bz).
function off(x,z,ax,az,bx,bz) {
  const dx = bx-ax, dz = bz-az, l = dx*dx+dz*dz
  const t = l ? Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)) : 0
  return Math.hypot(ax+dx*t-x,az+dz*t-z)
}

function trace(path,r) {
  path.moveTo(r[0],r[1])
  for (let i = 2; i < r.length; i += 2) path.lineTo(r[i],r[i+1])
  path.closePath()
}

// A turned footprint: local +z turns toward +x with yaw.
function block(path,b,i) {
  const x = b[i], z = b[i+1], w = b[i+2], d = b[i+3], yaw = b[i+4]
  if (!yaw) return path.rect(x-w,z-d,2*w,2*d)
  const cos = Math.cos(yaw), sin = Math.sin(yaw)
  const at = (u,s) => [x+u*cos+s*sin,z-u*sin+s*cos]
  path.moveTo(...at(-w,-d))
  path.lineTo(...at(w,-d))
  path.lineTo(...at(w,d))
  path.lineTo(...at(-w,d))
  path.closePath()
}

// Everything of the ground, sorted into squares.
// `blocks`: the buildings (minimap.js footprints), six numbers each.
// `plan`: the streets and blocks (island/plan.js), or null.
// `shapes`: the land file's shapes, kind 0 land, 1 a park and 2 water in it, or null.
export function ground({blocks = new Float32Array(),plan = null,shapes = null,water = null,grid = true}) {
  const cells = new Map()
  const cell = (i,j) => {
    const k = key(i,j)
    let c = cells.get(k)
    if (!c) cells.set(k,c = {lots:[],parks:[],waters:[],segs:[],built:[],paths:null})
    return c
  }
  const box = [Infinity,Infinity,-Infinity,-Infinity]
  const grow = (x,z,r = 0) => {
    box[0] = Math.min(box[0],x-r); box[1] = Math.min(box[1],z-r)
    box[2] = Math.max(box[2],x+r); box[3] = Math.max(box[3],z+r)
  }
  // Into every square its bounds reach, so a wide one shows wherever any of
  // it is in sight.
  const spread = (ring,list,item) => {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
    for (let i = 0; i < ring.length; i += 2) {
      x0 = Math.min(x0,ring[i]); x1 = Math.max(x1,ring[i])
      z0 = Math.min(z0,ring[i+1]); z1 = Math.max(z1,ring[i+1])
    }
    for (let i = cellOf(x0); i <= cellOf(x1); i++) for (let j = cellOf(z0); j <= cellOf(z1); j++) cell(i,j)[list].push(item)
  }
  const land = shapes?.filter(s => s.kind === 0).flatMap(s => s.rings) ?? []
  for (const r of land) for (let i = 0; i < r.length; i += 2) grow(r[i],r[i+1])
  for (const s of shapes ?? []) if (s.kind) spread(s.rings[0],s.kind === 1 ? 'parks' : 'waters',s.rings)
  for (const b of plan?.blocks ?? []) if (b.outline.length > 5) spread(b.outline,'lots',b.outline)
  // The streets in pieces no longer than a square, each in the square of its middle.
  const names = [], main = grid || !plan ? null : laned(plan.streets)
  for (const s of plan?.streets ?? []) {
    const p = s.points, w = weight(s,main), width = Math.max(w ? 9 : 4,s.width), name = streetName(s.name)
    let n = -1
    if (name) { n = names.length; names.push(name) }
    for (let i = 2; i < p.length; i += 2) {
      const ax = p[i-2], az = p[i-1], bx = p[i], bz = p[i+1]
      const cuts = Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/CELL))
      for (let k = 0; k < cuts; k++) {
        const x0 = ax+(bx-ax)*k/cuts, z0 = az+(bz-az)*k/cuts, x1 = ax+(bx-ax)*(k+1)/cuts, z1 = az+(bz-az)*(k+1)/cuts
        cell(cellOf((x0+x1)/2),cellOf((z0+z1)/2)).segs.push([x0,z0,x1,z1,width,w,n])
      }
    }
  }
  for (let i = 0; i < blocks.length; i += 6) {
    grow(blocks[i],blocks[i+1],Math.hypot(blocks[i+2],blocks[i+3]))
    cell(cellOf(blocks[i]),cellOf(blocks[i+1])).built.push(i)
  }
  let outline = null
  // The squares from (x0, z0) to (x1, z1) and one more each way, for what
  // reaches over a square's edge.
  function within(x0,z0,x1,z1) {
    const out = []
    for (let i = cellOf(x0)-1; i <= cellOf(x1)+1; i++) for (let j = cellOf(z0)-1; j <= cellOf(z1)+1; j++) {
      const c = cells.get(key(i,j))
      if (c) out.push(c)
    }
    return out
  }
  return {box:box[0] < box[2] ? box : [-1000,-1000,1000,1000],water,within,blocks,
    land:land.length > 0,
    get outline(){
      if (!outline) { outline = new Path2D(); for (const r of land) trace(outline,r) }
      return outline
    },
    all:() => [...cells.values()],
    // How much there is to draw in these squares.
    count:list => list.reduce((n,c) => n+c.built.length+c.segs.length+c.lots.length,0),
    paths:c => c.paths ??= pathsOf(c,blocks),
    // The name of the street at a point: the nearest named one within
    // `reach` metres of it, a wide one before an alley beside it, or ''.
    // `now`, the name last given, is kept until another is clearly nearer.
    street(x,z,now = '',reach = 70) {
      let best = Infinity, name = ''
      for (const c of within(x,z,x,z)) for (const s of c.segs) {
        if (s[6] < 0) continue
        const d = off(x,z,s[0],s[1],s[2],s[3])-s[4]/2
        if (d > reach) continue
        const score = d-(s[5] ? 10 : 0)-(names[s[6]] === now ? 8 : 0)
        if (score < best) { best = score; name = names[s[6]] }
      }
      return name
    }}
}

// One square's shapes as paths, made when it is first drawn.
function pathsOf(c,blocks) {
  const fill = (list,add) => {
    if (!list.length) return null
    const path = new Path2D()
    for (const item of list) add(path,item)
    return path
  }
  const roads = [new Map(),new Map(),new Map()]
  for (const [x0,z0,x1,z1,width,w] of c.segs) {
    const wide = Math.round(width/2)*2
    let path = roads[w].get(wide)
    if (!path) roads[w].set(wide,path = new Path2D())
    path.moveTo(x0,z0)
    path.lineTo(x1,z1)
  }
  return {lots:fill(c.lots,trace),
    parks:c.parks.map(rings => fill(rings,trace)),
    waters:c.waters.map(rings => fill(rings,trace)),
    roads,
    low:fill(c.built.filter(i => blocks[i+5] < TALL),(p,i) => block(p,blocks,i)),
    tall:fill(c.built.filter(i => blocks[i+5] >= TALL),(p,i) => block(p,blocks,i))}
}

// Paint squares of the ground onto a canvas whose transform is in metres.
// `scale`: its pixels to a metre; a street never thins past a hair of them.
const thinnest = [.8,1.7,2]
export function paint(g,paths,scale) {
  g.fillStyle = tone.lot
  for (const p of paths) if (p.lots) g.fill(p.lots)
  g.fillStyle = tone.park
  for (const p of paths) for (const park of p.parks) g.fill(park,'evenodd')
  g.fillStyle = tone.water
  for (const p of paths) for (const pond of p.waters) g.fill(pond,'evenodd')
  g.fillStyle = tone.low
  for (const p of paths) if (p.low) g.fill(p.low)
  g.fillStyle = tone.tall
  for (const p of paths) if (p.tall) g.fill(p.tall)
  g.lineCap = 'round'
  for (let w = 0; w < 3; w++) {
    g.strokeStyle = [tone.minor,tone.main,tone.fast][w]
    for (const p of paths) for (const [width,path] of p.roads[w]) {
      g.lineWidth = Math.max(width*(w ? 1 : .8),thinnest[w]/scale)
      g.stroke(path)
    }
  }
}

// The ground of a city, made once for both maps, when the first asks.
//   ctx.towers, or `blocks` for a city kept whole; ctx.streetMap, a promise
//   of the plan; ctx.basemap, of the land file.
export async function survey(ctx,blocks) {
  const [plan,shapes] = await Promise.all([
    ctx.streetMap ? ctx.streetMap().catch(() => null) : null,
    ctx.basemap ? ctx.basemap().catch(() => null) : null
  ])
  return ground({blocks:blocks(),plan,shapes,water:ctx.waterAt ?? null,grid:mapName !== 'saigon' && mapName !== 'bay'})
}

// The place names of a city, one module each, fetched when a map first wants them.
// `told`: the soldier's story is told there, which has names of its own.
const lists = {manhattan:() => import('./places/manhattan.js'),sunset:() => import('./places/sunset.js'),saigon:() => import('./places/saigon.js'),bay:() => import('./places/bay.js')}
const story = () => import('./places/chim-cat.js')
export const placesOf = async (city, told = false) => {
  const list = told && city === 'manhattan' ? story : lists[city]
  return (list && await tries(list).catch(() => null)) ?? {places:[],ways:[]}
}
