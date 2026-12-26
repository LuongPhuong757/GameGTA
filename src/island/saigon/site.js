// A landmark's own ground: a frame at its middle with +v out of its front
// and +u along it, heights from the street, and the parts the sights are
// made of. Each part is drawn near, blocked in far, and made solid, so
// what is seen is what is stood on. Pure: the tile workers load it.
import {Layer,STREET,WATER,paint,rect,prism,walls,loft,lid,record,block,column,lofted,finish} from '../landmarks/kit.js'
import {Batch} from '../../world/batch.js'

export {paint}
export class Site {
  // front: the way the front looks on the map, [x, z].
  constructor(x,z,front = [0,1]) {
    this.x = x; this.z = z
    this.yaw = Math.atan2(front[0],front[1])
    this.c = Math.cos(this.yaw); this.s = Math.sin(this.yaw)
    this.W = new Layer(true); this.T = new Layer(); this.F = new Layer()
    this.D = new Batch()
    this.shapes = []
  }
  to(u,v) { return [this.x+u*this.c+v*this.s,this.z-u*this.s+v*this.c] }
  at(u,y,v) { const [x,z] = this.to(u,v); return [x,STREET+y,z] }
  ring(u,v,w,d) { return rect(...this.to(u,v),w/2,d/2,this.yaw) }
  // A block from y0 to y1, w along the front and d deep, centred at u, v.
  // face: a facade() for lit windows.
  mass(u,v,w,d,y0,y1,st,{face,top,solid = true,far = true} = {}) {
    const r = this.ring(u,v,w,d), low = y0 === 0 ? -.4 : y0
    if (face) { walls(this.W,r,STREET+low,STREET+y1,st,{face}); lid(this.T,[r],STREET+y1,top ?? st) }
    else prism(this.T,r,STREET+low,STREET+y1,st,{top})
    if (far) prism(this.F,r,STREET+low,STREET+y1,st,{top})
    if (solid) block(this.shapes,...this.to(u,v),w/2,d/2,y0 === 0 ? WATER : STREET+y0,STREET+y1,this.yaw)
    return this
  }
  // Fittings: drawn near only, nothing to stand on.
  trim(u,y,v,w,h,d,st) { return this.mass(u,v,w,d,y,y+h,st,{solid:false,far:false}) }
  // A hipped or gabled roof: from w by d at y0 to a ridge at y1 of ru by rv.
  roof(u,v,w,d,y0,y1,ru,rv,st,{step} = {}) {
    // Low steps on a gentle slope, so whoever stands on it stands in none of it.
    step ??= Math.max(.5,Math.min(2,1.6*(y1-y0)/Math.max(1,Math.min(w-ru,d-rv)/2)))
    const a = this.ring(u,v,w,d), b = this.ring(u,v,Math.max(.3,ru),Math.max(.3,rv))
    for (const L of [this.T,this.F]) loft(L,a,b,STREET+y0,STREET+y1,st)
    lofted(this.shapes,a,b,STREET+y0,STREET+y1,step)
    return this
  }
  // A round post or drum.
  drum(u,v,r,y0,y1,st,{sides = 10,top = r} = {}) {
    this.D.rod(this.at(u,y0,v),this.at(u,y1,v),r,st,sides,top)
    if (r > .5) column(this.shapes,...this.to(u,v),STREET+y0,STREET+y1,Math.max(.3,(r+top)/2))
    return this
  }
  // An opening with a round head, painted on a front that looks along
  // +v (side 0), +u (1), -v (2) or -u (3), its foot at u, y, v.
  arch(u,y,v,w,h,st,side = 0,round = true) {
    const a = side*Math.PI/2, cu = Math.cos(a), cv = -Math.sin(a), nu = Math.sin(a), nv = Math.cos(a)
    const P = (t,q) => this.at(u+cu*t+nu*.06,q,v+cv*t+nv*.06)
    const n0 = this.at(nu,0,nv), o = this.at(0,0,0), n = [n0[0]-o[0],0,n0[2]-o[2]]
    const spring = round ? h-w/2 : h
    this.T.quad(P(-w/2,y),P(w/2,y),P(w/2,y+spring),P(-w/2,y+spring),n,st)
    if (!round) return this
    for (let k = 0; k < 8; k++) {
      const p = Math.PI*k/8, q = Math.PI*(k+1)/8
      this.T.tri(P(0,y+spring),P(Math.cos(p)*w/2,y+spring+Math.sin(p)*w/2),P(Math.cos(q)*w/2,y+spring+Math.sin(q)*w/2),n,st)
    }
    return this
  }
  // A row of openings along a front, n of them over a width.
  arches(n,u,y,v,width,w,h,st,side = 0,round = true) {
    const a = side*Math.PI/2
    for (let k = 0; k < n; k++) {
      const t = -width/2+(k+.5)*width/n
      this.arch(u+Math.cos(a)*t,y,v-Math.sin(a)*t,w,h,st,side,round)
    }
    return this
  }
  // A clock on a front, lit after dark.
  clock(u,y,v,r,side = 0) {
    const a = side*Math.PI/2, nu = Math.sin(a), nv = Math.cos(a)
    const p = (d,o = 0) => this.at(u+nu*d,y+o,v+nv*d)
    this.D.rod(p(-.1),p(.16),r*1.16,{color:0x7a5a48,kind:'stone'},20)
    this.D.rod(p(.1),p(.24),r,{color:0xfff1d2,kind:'light',glow:-.9},20)
    const hand = (t,l,w) => this.D.beam(p(.3),this.at(u+nu*.3+Math.cos(a)*Math.sin(t)*l,y+Math.cos(t)*l,v+nv*.3-Math.sin(a)*Math.sin(t)*l),w,.08,{color:0x2c2430,kind:'iron'})
    hand(1.05,r*.55,.2); hand(-.9,r*.82,.13)
    return this
  }
  // Walls that lean from one ring to another, with windows in them.
  skin(lower,upper,y0,y1,st,face) {
    const n = lower.length/2, L = this.W
    for (let k = 0; k < n; k++) {
      const q = (k+1)%n
      const a = [lower[2*k],STREET+y0,lower[2*k+1]], b = [lower[2*q],STREET+y0,lower[2*q+1]]
      const c = [upper[2*q],STREET+y1,upper[2*q+1]], d = [upper[2*k],STREET+y1,upper[2*k+1]]
      const len = Math.hypot(b[0]-a[0],b[2]-a[2]) || 1
      const m = [(b[2]-a[2])/len,0,-(b[0]-a[0])/len]
      m[1] = -((d[0]+c[0]-a[0]-b[0])*m[0]+(d[2]+c[2]-a[2]-b[2])*m[2])/2/(y1-y0)
      L.quad(a,b,c,d,m,st,{face:face && record(face,len,y1-y0)})
    }
  }
  done() {
    const detail = this.D.indexCount ? this.D.geometry(true) : null
    detail?.computeBoundingBox(); detail?.computeBoundingSphere()
    return finish({walls:this.W.count ? this.W : null,trim:this.T,detail,far:this.F,shapes:this.shapes})
  }
}
