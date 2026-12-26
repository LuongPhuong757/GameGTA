// Saigon's frame and its rasters. x runs east, z south, metres, y up; the
// origin is the middle of the Bitexco tower.
import {frame} from '../island/project.mjs'
import {simplify,clean,area,reverse,inside} from '../../src/island/polygon.js'

export const ORIGIN = [106.704345,10.771730]
export const project = frame(ORIGIN[0],ORIGIN[1],Math.PI/2)
export const flat = g => g.flatMap(p => project(p.lon,p.lat))
export const closed = r => r.length > 8 && Math.hypot(r[0]-r.at(-2),r[1]-r.at(-1)) < .5 ? r.slice(0,-2) : r
export const wound = (r,k) => (area(r) > 0) === (k === 0) ? r : reverse(r)

// The rings of an element: a closed way's one, or a relation's outer and
// inner ones joined end to end from its members.
export function rings(e) {
  if (e.geometry) return [closed(flat(e.geometry))]
  const out = []
  for (const role of ['outer','inner']) {
    const left = (e.members ?? []).filter(m => m.geometry && (m.role || 'outer') === role).map(m => flat(m.geometry))
    while (left.length) {
      let r = left.pop()
      for (let k = 0; k < left.length;) {
        const p = left[k], end = [r.at(-2),r.at(-1)], near = (a,b) => Math.hypot(a-end[0],b-end[1]) < .5
        if (near(p[0],p[1])) r = r.concat(p.slice(2))
        else if (near(p.at(-2),p.at(-1))) { const q = []; for (let i = p.length-2; i >= 0; i -= 2) q.push(p[i],p[i+1]); r = r.concat(q.slice(2)) }
        else { k++; continue }
        left.splice(k,1); k = 0
      }
      out.push(closed(r))
    }
  }
  return out
}

// A field of bytes over a box, painted with polygons and wide lines.
export class Raster {
  constructor([x0,z0,x1,z1],cell) {
    this.x0 = x0; this.z0 = z0; this.cell = cell
    this.cols = Math.ceil((x1-x0)/cell); this.rows = Math.ceil((z1-z0)/cell)
    this.data = new Uint8Array(this.cols*this.rows)
  }
  at(x,z) {
    const c = Math.floor((x-this.x0)/this.cell), r = Math.floor((z-this.z0)/this.cell)
    return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? 255 : this.data[r*this.cols+c]
  }
  // Even-odd over several rings, a row of cells at a time.
  polygon(list,value) {
    let lo = Infinity, hi = -Infinity
    for (const r of list) for (let i = 1; i < r.length; i += 2) { lo = Math.min(lo,r[i]); hi = Math.max(hi,r[i]) }
    const a = Math.max(0,Math.floor((lo-this.z0)/this.cell)), b = Math.min(this.rows-1,Math.floor((hi-this.z0)/this.cell))
    for (let row = a; row <= b; row++) {
      const z = this.z0+(row+.5)*this.cell, cut = []
      for (const r of list) for (let i = 0, j = r.length-2; i < r.length; j = i, i += 2)
        if ((r[j+1] > z) !== (r[i+1] > z)) cut.push(r[j]+(z-r[j+1])/(r[i+1]-r[j+1])*(r[i]-r[j]))
      cut.sort((p,q) => p-q)
      for (let k = 0; k+1 < cut.length; k += 2) {
        const c0 = Math.max(0,Math.ceil((cut[k]-this.x0)/this.cell-.5)), c1 = Math.min(this.cols-1,Math.floor((cut[k+1]-this.x0)/this.cell-.5))
        if (c1 >= c0) this.data.fill(value,row*this.cols+c0,row*this.cols+c1+1)
      }
    }
  }
  // A line `half` metres to each side.
  line(p,half,value) {
    for (let k = 0; k+3 < p.length; k += 2) {
      const ax = p[k], az = p[k+1], dx = p[k+2]-ax, dz = p[k+3]-az, l2 = dx*dx+dz*dz || 1
      const c0 = Math.max(0,Math.floor((Math.min(ax,ax+dx)-half-this.x0)/this.cell)), c1 = Math.min(this.cols-1,Math.ceil((Math.max(ax,ax+dx)+half-this.x0)/this.cell))
      const r0 = Math.max(0,Math.floor((Math.min(az,az+dz)-half-this.z0)/this.cell)), r1 = Math.min(this.rows-1,Math.ceil((Math.max(az,az+dz)+half-this.z0)/this.cell))
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const x = this.x0+(c+.5)*this.cell-ax, z = this.z0+(r+.5)*this.cell-az, t = Math.max(0,Math.min(1,(x*dx+z*dz)/l2))
        if ((x-dx*t)**2+(z-dz*t)**2 <= half*half) this.data[r*this.cols+c] = value
      }
    }
  }
}

// The outlines of the cells holding `value`, as polygons (an outline and
// its holes): the cells' edges chained into rings, their stairs smoothed.
export function outlines(raster,value,{smooth = 3,least = 400} = {}) {
  const {cols,rows,data,cell,x0,z0} = raster, on = (c,r) => c >= 0 && r >= 0 && c < cols && r < rows && data[r*cols+c] === value
  // Each edge runs with its filled cell on one side, always the same.
  const next = new Map(), key = (c,r) => r*(cols+1)+c
  const add = (a,b) => { const l = next.get(a); if (l) l.push(b); else next.set(a,[b]) }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (on(c,r)) {
    if (!on(c,r-1)) add(key(c+1,r),key(c,r))
    if (!on(c-1,r)) add(key(c,r),key(c,r+1))
    if (!on(c,r+1)) add(key(c,r+1),key(c+1,r+1))
    if (!on(c+1,r)) add(key(c+1,r+1),key(c+1,r))
  }
  const made = []
  for (const start of next.keys()) while (next.get(start)?.length) {
    const path = [start]
    let from = null, at = start
    for (;;) {
      const list = next.get(at)
      // Where two cells meet at a corner only, turn so each keeps its own ring.
      let k = 0
      if (list.length > 1 && from !== null) {
        const d = at-from, turn = {[-1]:cols+1,[cols+1]:1,[1]:-(cols+1),[-(cols+1)]:-1}[d]
        k = Math.max(0,list.indexOf(at+turn))
      }
      const to = list.splice(k,1)[0]
      if (to === start) break
      path.push(to)
      from = at; at = to
    }
    // The middles of the stair's edges: a straight bank at any angle.
    const p = path.map(n => [x0+(n%(cols+1))*cell,z0+Math.floor(n/(cols+1))*cell]), r = []
    for (let i = 0; i < p.length; i++) { const q = p[(i+1)%p.length]; r.push((p[i][0]+q[0])/2,(p[i][1]+q[1])/2) }
    if (Math.abs(area(r)) < least) continue
    const s = clean(simplify(r,smooth),1,.01)
    if (s.length >= 6 && Math.abs(area(s)) >= least) made.push(s)
  }
  // Wound as the island's outlines are: land one way round, holes the other.
  for (let k = 0; k < made.length; k++) made[k] = reverse(made[k])
  const outer = made.filter(r => area(r) > 0).sort((a,b) => area(b)-area(a)).map(r => [r])
  for (const hole of made.filter(r => area(r) < 0)) {
    const home = outer.filter(o => inside([o[0]],hole[0],hole[1])).at(-1)
    if (home) home.push(hole)
  }
  return outer
}
