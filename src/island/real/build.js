// Builds the detailed places: planks, logs, shingles, window frames, each a
// piece of its own, mapped in metres onto the photographed surfaces
// (layers.js), with the shade that gathers under eaves and balconies worked
// out for every corner. Vertices are small (28 bytes). Worker-safe.
import {BufferAttribute,BufferGeometry} from 'three'
import {LAYERS,layerOf,toward,UV,KIND} from './layers.js'

const kinds = {plain:0,brick:1,stone:2,paint:3,iron:5,zinc:5,metal:4,leather:7,glass:8,cloth:9,leaf:10,light:15}
// Surfaces with no picture: what the shared paint makes of a plain colour.
export const PLAIN = {
  paint:{kind:3,color:[1,1,1]},gold:{kind:4,color:[.88,.66,.22],glow:-.35},copper:{kind:5,color:[.40,.62,.52]},lead:{kind:5,color:[.55,.60,.64]},dark:{kind:8,color:[.10,.085,.075],glow:0},
  white:{kind:3,color:[.90,.87,.80]},iron:{kind:4,color:[.13,.135,.14]},cloth:{kind:9,color:[.93,.90,.83]},red:{kind:9,color:[.72,.10,.11]},
  glass:{kind:8,color:[.20,.25,.28],glow:0},lit:{kind:8,color:[1,.60,.24],glow:-1.35},lamp:{kind:15,color:[1,.80,.52],glow:-1.6},water:{kind:8,color:[.22,.42,.48],glow:0}
}
// A tone given as light, as the picture's own scale has it.
const tone = v => Math.min(1,.5*v**(1/2.2))
// Fourteen ways out from a surface, more of them straight up from it.
const WAYS = Array.from({length:14},(_,i) => { const u = (i+.5)/14, r = Math.sqrt(u), a = i*2.39996; return [r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-u)] })
const REACH = 3.2

export class Real {
  constructor(seed = 7) {
    this.seed = seed; this.n = 0; this.size = 0
    this.room(4096); this.index = new Uint32Array(12288)
    this.m = [1,0,0,0,1,0,0,0,1,0,0,0]; this.occ = []; this.from = 0; this.hue = null; this.lodger = null
  }
  room(cap) {
    const grow = (Type,k,old) => { const a = new Type(cap*k); if (old) a.set(old); return a }
    this.pos = grow(Float32Array,3,this.pos); this.nor = grow(Int8Array,4,this.nor); this.uv = grow(Int16Array,2,this.uv)
    this.col = grow(Uint8Array,4,this.col); this.shine = grow(Int16Array,2,this.shine); this.cap = cap
  }
  rnd() { return (this.seed = this.seed*16807%2147483647)/2147483647 }
  // Runs draw with the frame moved and turned: about y, then x, then z.
  at(x,y,z,ry,draw,rx = 0,rz = 0) { const old = this.m; this.m = this.turned({x,y,z,rx,ry,rz}); draw(this); this.m = old }
  turned({x = 0,y = 0,z = 0,rx = 0,ry = 0,rz = 0}) {
    const [a,b] = [Math.cos(rx),Math.sin(rx)], [c,d] = [Math.cos(ry),Math.sin(ry)], [e,f] = [Math.cos(rz),Math.sin(rz)], p = this.m
    // Columns: where x, y and z go.
    const q = [c*e+d*b*f,a*f,-d*e+c*b*f,-c*f+d*b*e,a*e,d*f+c*b*e,d*a,-b,c*a], o = []
    for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) o.push(p[i]*q[3*k]+p[3+i]*q[3*k+1]+p[6+i]*q[3*k+2])
    for (let i = 0; i < 3; i++) o.push(p[i]*x+p[3+i]*y+p[6+i]*z+p[9+i])
    return o
  }
  // Runs draw with everything in it coloured toward 0xrrggbb.
  dye(hex,draw) { const old = this.hue; this.hue = hex; draw(this); this.hue = old }
  ink(mat,t) {
    const l = layerOf[mat]
    if (l != null && this.hue != null) { const k = t**(1/2.2); this.i = [...toward(mat,this.hue).map(v => Math.min(255,Math.round(127.5*v*k))),UV+l]; this.g = 0; this.scale = LAYERS[l].size } else if (l != null) { const v = Math.round(255*tone(t)); this.i = [v,v,v,UV+l]; this.g = 0; this.scale = LAYERS[l].size } else {
      const p = PLAIN[mat], k = t**(1/2.2)
      this.i = [...p.color.map((c,i) => Math.min(255,Math.round((this.hue == null ? 255*c : c*(this.hue>>16-8*i&255))*k))),KIND+p.kind]; if (mat === 'lit') { const q = Math.floor((this.lodger ?? this.rnd())*600); this.i[1] += q%28-14; this.i[2] += Math.floor(q/28)-10 } this.g = Math.round((p.glow ?? 0)/4*32767); this.scale = 1
    }
  }
  // One corner: its place and facing in the matrix m, u and v in metres.
  corner(m,x,y,z,nx,ny,nz,u,v) {
    if (this.n === this.cap) this.room(this.cap*2)
    const k = this.n++, {pos,nor,uv,col,shine,i} = this
    pos[3*k] = m[0]*x+m[3]*y+m[6]*z+m[9]; pos[3*k+1] = m[1]*x+m[4]*y+m[7]*z+m[10]; pos[3*k+2] = m[2]*x+m[5]*y+m[8]*z+m[11]
    nor[4*k] = Math.round(127*(m[0]*nx+m[3]*ny+m[6]*nz)); nor[4*k+1] = Math.round(127*(m[1]*nx+m[4]*ny+m[7]*nz)); nor[4*k+2] = Math.round(127*(m[2]*nx+m[5]*ny+m[8]*nz))
    uv[2*k] = Math.max(-32767,Math.min(32767,u/16*32767)); uv[2*k+1] = Math.max(-32767,Math.min(32767,v/16*32767))
    col[4*k] = i[0]; col[4*k+1] = i[1]; col[4*k+2] = i[2]; col[4*k+3] = i[3]
    shine[2*k] = this.g; shine[2*k+1] = 8192
  }
  link(...list) {
    if (this.size+list.length > this.index.length) { const a = new Uint32Array(this.index.length*2); a.set(this.index); this.index = a }
    for (const k of list) this.index[this.size++] = k
  }
  // A flat face of three or four corners, seen from where they run round
  // against the clock. uvs: metres; without them, off the axes it lies by.
  face(mat,points,{tone:t = 1,uvs = null,grain = 'x'} = {}) {
    this.ink(mat,t)
    const [a,b,c] = points, d = points[3] ?? a, p = [c[0]-a[0],c[1]-a[1],c[2]-a[2]], q = points[3] ? [d[0]-b[0],d[1]-b[1],d[2]-b[2]] : [b[0]-c[0],b[1]-c[1],b[2]-c[2]]
    const n = [p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]], l = Math.hypot(...n) || 1, first = this.n, s = this.scale, o = this.rnd(), w = Math.floor(this.rnd()*12)/12
    n[0] /= l; n[1] /= l; n[2] /= l
    const flat = Math.abs(n[1]) > .8 ? 1 : Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2
    points.forEach((e,i) => { let u, v; if (uvs) [u,v] = uvs[i]; else { u = (flat === 0 ? e[2] : e[0])/s+o; v = (flat === 1 ? e[2] : -e[1])/s+w; if (grain === 'y') [u,v] = [v,u] } this.corner(this.m,...e,...n,u,v) })
    points.length > 3 ? this.link(first,first+1,first+2,first,first+2,first+3) : this.link(first,first+1,first+2)
  }
  // A block. grain: the axis its boards run along; skip: faces never seen,
  // of 'l r d u b f' (x, y, z, low side and high).
  box(mat,w,h,d,o = {}) {
    const m = this.turned(o), {grain = 'x',skip = '',tone:t = 1} = o, H = [w/2,h/2,d/2], g = 'xyz'.indexOf(grain)
    this.ink(mat,t*(.9+this.rnd()*.2))
    const s = this.scale, ou = this.rnd()*2, ov = Math.floor(this.rnd()*12)/12
    for (let a = 0; a < 3; a++) for (const e of [-1,1]) {
      if (skip.includes('lrdubf'[2*a+(e > 0 ? 1 : 0)])) continue
      // Its two directions, the first along the grain if it can be.
      let b = a === 0 ? 2 : 0, c = a === 1 ? 2 : 1
      if (c === g) [b,c] = [c,b]
      const n = [0,0,0], first = this.n; n[a] = e
      const right = ((b-a+3)%3 === 1) === (e > 0)
      for (const [i,j] of right ? [[-1,-1],[1,-1],[1,1],[-1,1]] : [[-1,-1],[-1,1],[1,1],[1,-1]]) {
        const p = [0,0,0]; p[a] = e*H[a]; p[b] = i*H[b]; p[c] = j*H[c]
        this.corner(m,...p,...n,p[b]/s+ou,(c === 1 ? -1 : 1)*p[c]/s+ov)
      }
      this.link(first,first+1,first+2,first,first+2,first+3)
    }
  }
  // A round bar along x (or y, z) of the frame. arc: how much of it, from
  // angle a0, is there. r2: its other end.
  bar(mat,l,r,o = {}) {
    const {axis = 'x',sides = 8,arc = 2*Math.PI,a0 = 0,r2 = r,caps = true,tone:t = 1,cuts = 1} = o, m = this.turned(o)
    this.ink(mat,t*(.9+this.rnd()*.2))
    const s = this.scale, ou = this.rnd()*2, ov = Math.floor(this.rnd()*12)/12, whole = arc > 6.28, slope = (r-r2)/l
    // Along x: round through y and z.
    const place = (u,p,q) => axis === 'x' ? [u,p,q] : axis === 'y' ? [q,u,p] : [p,q,u]
    const first = this.n, row = sides+1
    for (let c = 0; c <= cuts; c++) for (let i = 0; i <= sides; i++) {
      const a = a0+arc*i/sides, p = Math.cos(a), q = Math.sin(a), k = r+(r2-r)*c/cuts, u = l*(c/cuts-.5)
      this.corner(m,...place(u,p*k,q*k),...place(slope,p,q),axis === 'y' && mat !== 'wood' && mat !== 'beam' ? a*r/s+ou : u/s+ou,axis === 'y' && mat !== 'wood' && mat !== 'beam' ? -u/s+ov : a*r/s+ov)
    }
    for (let c = 0; c < cuts; c++) for (let i = 0; i < sides; i++) { const a = first+c*row+i, b = a+1, e = a+row, f = e+1; this.link(a,b,f,a,f,e) }
    if (caps) for (const e of [-1,1]) {
      const k = e < 0 ? r : r2
      if (k < .02) continue
      const base = this.n, n = whole ? sides : sides+1
      for (let i = 0; i < n; i++) { const a = a0+arc*i/sides, p = Math.cos(a)*k, q = Math.sin(a)*k; this.corner(m,...place(e*l/2,p,q),...place(e,0,0),p/s+ou,q/s+ov) }
      for (let i = 2; i < n; i++) e > 0 ? this.link(base,base+i-1,base+i) : this.link(base,base+i,base+i-1)
    }
  }
  ball(mat,r,o = {}) {
    const m = this.turned(o), {sides = 10,rows = 6,tone:t = 1,ry2 = r} = o, first = this.n
    this.ink(mat,t)
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= sides; i++) { const b = Math.PI*(j/rows-.5), a = 2*Math.PI*i/sides, c = Math.cos(b), n = [c*Math.sin(a),Math.sin(b),c*Math.cos(a)]; this.corner(m,n[0]*r,n[1]*ry2,n[2]*r,...n,i/sides,-j/rows) }
    for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) { const a = first+j*(sides+1)+i, e = a+sides+1; this.link(a,a+1,e+1,a,e+1,e) }
  }
  // A cut-out card standing at (x, y, z), l metres long and h high, of one of
  // the four rows of the flora sheet; seen from both sides. lean: its top
  // tipped forward. tall: how much of the row it takes, from the foot.
  card(row,x,y,z,l,h,{lean = 0,tall = 1,ry = 0,tone:t = 1} = {}) {
    this.at(x,y,z,ry,() => {
      const u0 = this.rnd(), u1 = u0+l/2, v1 = (row+.985)/4, v0 = v1-.245*tall, q = [[-l/2,0,0],[l/2,0,0],[l/2,h,lean],[-l/2,h,lean]], w = [[u0,v1],[u1,v1],[u1,v0],[u0,v0]]
      const from = this.n
      this.face('flora',q,{tone:t,uvs:w}); this.face('flora',q.slice().reverse(),{tone:t,uvs:w.slice().reverse()})
      // Leaves take the light from above, whichever way the card looks.
      const m = this.m; for (let k = from; k < this.n; k++) { const s = k < from+4 ? .45 : -.45; for (let i = 0; i < 3; i++) this.nor[4*k+i] = Math.round(127*(.89*m[3+i]+s*m[6+i])) }
    })
  }
  // A spruce: the picture of a real one on three crossed cards.
  spruce(x,y,z,tall,which = 0) {
    const w = tall*.5, u0 = (which%3)/3+.004, u1 = u0+.325
    for (let i = 0; i < 3; i++) this.at(x,y,z,i*Math.PI/3+which,() => {
      const q = [[-w/2,0,0],[w/2,0,0],[w/2,tall,0],[-w/2,tall,0]], uvs = [[u0,.99],[u1,.99],[u1,.005],[u0,.005]], from = this.n, tone = .85+this.rnd()*.4
      this.face('firs',q,{uvs,tone}); this.face('firs',q.slice().reverse(),{uvs:uvs.slice().reverse(),tone})
      const m = this.m; for (let k = from; k < this.n; k++) { const s = k < from+4 ? .7 : -.7; for (let i = 0; i < 3; i++) this.nor[4*k+i] = Math.round(127*(.71*m[3+i]+s*m[6+i])) }
    })
  }
  // What stands between a corner and the sky: a block in the frame as it is.
  shadeBy(w,h,d,o = {}) { this.occ.push({m:this.turned(o),h:[w/2,h/2,d/2]}) }
  // The shade of all that was drawn since the last call, and its blocks gone.
  shade(depth = 1) {
    const {pos,nor,shine,occ} = this, seen = new Map()
    for (let k = this.from; k < this.n; k++) {
      const n = [nor[4*k]/127,nor[4*k+1]/127,nor[4*k+2]/127], p = [pos[3*k]+n[0]*.05,pos[3*k+1]+n[1]*.05,pos[3*k+2]+n[2]*.05]
      const key = `${Math.round(p[0]*20)},${Math.round(p[1]*20)},${Math.round(p[2]*20)},${nor[4*k]>>3},${nor[4*k+1]>>3},${nor[4*k+2]>>3}`
      let v = seen.get(key)
      if (v === undefined) {
        const near = occ.filter(({m,h}) => Math.hypot(p[0]-m[9],p[1]-m[10],p[2]-m[11]) < Math.hypot(...h)+REACH)
        const a = Math.abs(n[1]) < .9 ? [n[2],0,-n[0]] : [0,-n[2],n[1]], l = Math.hypot(...a) || 1; a[0] /= l; a[1] /= l; a[2] /= l
        const b = [n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]]
        let sum = 0
        for (const w of WAYS) {
          const r = [0,1,2].map(i => a[i]*w[0]+b[i]*w[1]+n[i]*w[2])
          let t = REACH
          for (const {m,h} of near) {
            let lo = 0, hi = t
            for (let i = 0; i < 3 && lo < hi; i++) {
              const o = m[3*i]*(p[0]-m[9])+m[3*i+1]*(p[1]-m[10])+m[3*i+2]*(p[2]-m[11]), s = m[3*i]*r[0]+m[3*i+1]*r[1]+m[3*i+2]*r[2]
              if (Math.abs(s) < 1e-6) { if (Math.abs(o) > h[i]) hi = -1; continue }
              const x = (-h[i]-o)/s, y = (h[i]-o)/s
              lo = Math.max(lo,Math.min(x,y)); hi = Math.min(hi,Math.max(x,y))
            }
            if (lo < hi && lo > .0005) t = lo
          }
          sum += t/REACH
        }
        seen.set(key,v = 1-depth*(1-(sum/WAYS.length)**.8))
      }
      shine[2*k+1] = Math.round(8192*Math.max(.12,v))
    }
    this.from = this.n; this.occ = []
  }
  geometry() {
    const g = new BufferGeometry(), n = this.n, put = (name,a,k,unit) => g.setAttribute(name,new BufferAttribute(a.slice(0,k*n),k,unit))
    put('position',this.pos,3,false); put('normal',this.nor,4,true); put('uv',this.uv,2,true); put('color',this.col,4,true); put('shine',this.shine,2,true)
    const index = this.index.subarray(0,this.size)
    g.setIndex(new BufferAttribute(n <= 65535 ? Uint16Array.from(index) : index.slice(),1))
    return g
  }
}
