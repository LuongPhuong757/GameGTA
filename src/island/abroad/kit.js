// What Hallstatt and Santorini are built with: a site that draws a thing
// near and far and makes it solid in one call, in a local frame whose +z is
// a building's front.
import {Batch,Far,Solids,Strokes} from '../water/kit.js'
import {dyed} from '../real/layers.js'

// Foliage: a dark heart, and round it a coat of leaves cut out of the
// photographed ones, in the colour asked for.
const shade = hex => [16,8,0].reduce((n,s) => n*256+Math.round((hex>>s&255)*.55),0)
export function leafy(b) {
  const plain = b.sphere.bind(b)
  b.sphere = (x,y,z,rx,ry,rz,style,m,n) => style?.kind !== 'leaf' ? plain(x,y,z,rx,ry,rz,style,m,n) : Math.max(rx,ry,rz) > 1.4 ? plain(x,y,z,rx,ry,rz,dyed('turf',style.color,{kind:'leaf'}),9,6) :
    (plain(x,y,z,rx*.84,ry*.84,rz*.84,{color:shade(style.color),kind:'leaf'},5,3),plain(x,y,z,rx*1.1,ry*1.1,rz*1.1,dyed('flora',style.color,{kind:'leaf'}),7,4))
  return b
}

// A site: near and far batches, bodies and lamps. plain: near left empty,
// for where it is made later by the worker (../water/late.js).
export class Site {
  constructor(plain) {
    this.near = new Batch(); this.far = new Far(); this.box = new Solids(); this.lamps = new Strokes(); this.plain = plain
    if (plain) this.near = mute; else leafy(this.near)
  }
  // Runs draw(site) with the frame moved to (x, y, z), turned by yaw.
  at(x,y,z,yaw,draw) {
    const c = Math.cos(yaw), s = Math.sin(yaw), old = this.frame
    this.frame = {x,y,z,yaw,c,s}
    this.near.push(x,y,z,yaw); this.far.push(x,y,z,yaw)
    draw(this)
    this.near.pop(); this.far.pop()
    this.frame = old
  }
  world(u,y,v) { const f = this.frame; return f ? [f.x+u*f.c+v*f.s,f.y+y,f.z-u*f.s+v*f.c] : [u,y,v] }
  // A solid block standing on y0; drawn near and far with a style, or bare.
  mass(u,y0,v,w,h,d,style,{far = true,solid = true,tag = 'building',yaw = 0} = {}) {
    if (style) { this.near.box(u,y0+h/2,v,w,h,d,style,yaw); if (far) this.far.box(u,y0+h/2,v,w,h,d,style,yaw) }
    if (solid) { const [x,y,z] = this.world(u,y0+h/2,v); this.box.plain(x,y,z,w,h,d,{tag,yaw:(this.frame?.yaw ?? 0)+yaw}) }
  }
  // An upright drum.
  drum(u,y0,v,h,r,style,{top = r,sides = 14,solid = true,far = true} = {}) {
    if (style) { this.near.rod([u,y0,v],[u,y0+h,v],r,style,sides,top); if (far) this.far.rod([u,y0,v],[u,y0+h,v],r,style,6,top) }
    if (!solid) return
    const [x,y,z] = this.world(u,y0+h/2,v), R = (r+top)/2
    this.box.list.push({x,y,z,w:2*R,h,d:2*R,yaw:0,r:R,slope:0,tag:'building',grip:true,roof:true,camera:true})
  }
  // A roof of two planes, its ridge along the depth, over eaves at y.
  gable(w,d,y,rise,style,end,{over = .7,v = 0} = {}) {
    const W = w/2+over, D = d/2+over, drop = rise*over/(w/2), t = .28
    const e = y-drop, r = y+rise
    for (const b of [this.near,this.far]) {
      b.quad([W,e,v+D],[W,e,v-D],[0,r,v-D],[0,r,v+D],style)
      b.quad([-W,e,v-D],[-W,e,v+D],[0,r,v+D],[0,r,v-D],style)
      b.tri([-w/2,y,v+d/2],[w/2,y,v+d/2],[0,r-.05,v+d/2],end)
      b.tri([w/2,y,v-d/2],[-w/2,y,v-d/2],[0,r-.05,v-d/2],end)
    }
    const n = this.near
    n.quad([W,e-t,v-D],[W,e-t,v+D],[0,r-t,v+D],[0,r-t,v-D],TRIM); n.quad([-W,e-t,v+D],[-W,e-t,v-D],[0,r-t,v-D],[0,r-t,v+D],TRIM)
    for (const s of [1,-1]) {
      const a = [-W,e-t,v+s*D], b = [0,r-t,v+s*D], c = [W,e-t,v+s*D], up = p => [p[0],p[1]+t+.12,p[2]]
      if (s > 0) { n.quad(a,b,up(b),up(a),TRIM); n.quad(b,c,up(c),up(b),TRIM) } else { n.quad(b,a,up(a),up(b),TRIM); n.quad(c,b,up(b),up(c),TRIM) }
    }
    n.quad([W,e-t,v+D],[W,e-t,v-D],[W,e+.05,v-D],[W,e+.05,v+D],TRIM); n.quad([-W,e-t,v-D],[-W,e-t,v+D],[-W,e+.05,v+D],[-W,e+.05,v-D],TRIM)
    const slope = rise/(w/2), run = W, yaw = (this.frame?.yaw ?? 0)+Math.PI/2
    for (const s of [1,-1]) {
      const [x,Y,z] = this.world(s*run/2,(e+r)/2-.3,v)
      this.box.list.push({x,y:Y,z,w:2*D,h:.6,d:run,yaw,slope:-s*slope,tag:'building',grip:true,roof:true,camera:true})
    }
  }
}
export const TRIM = dyed('beam',0x5a4130,{color:0x4b3524,kind:'wood'})

// Draws nothing, for the near model that comes later.
const mute = new Proxy({_count:0,indexCount:0,geometry:() => new Batch().geometry(),drop() {}},{get:(o,k) => k in o ? o[k] : () => mute})
