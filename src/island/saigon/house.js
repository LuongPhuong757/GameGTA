// Nhà ống: Saigon's narrow houses, side by side along every street and
// alley. A lot of the data is one to four of them, each with its own paint,
// shopfront and signboard, balconies, a parapet and what stands on the
// roof: a tin shed and a steel water tank. Worker-safe; drawn into the
// tile's own layers (../build.js), in three depths: base (seen from afar),
// mid (balconies, units, hanging signs) and near (rails, slats, pots).
import {PARTY} from '../format.js'
import {CIVIC,WALKUP,PREWAR,LOFT,HOUSING} from '../classify.js'
import {CELLS} from './signs.js'
import {FRONTS,roomFor,frontUV} from './fronts.js'

// An edge of the data that looks on a street or an alley.
export const FRONT = 2
export const tube = b => b.height < 45 && b.height >= 4.5 && [WALKUP,PREWAR,LOFT,HOUSING,CIVIC].includes(b.family)

const rgb = c => [(c >> 16)/255,(c >> 8 & 255)/255,(c & 255)/255]
// The paint of the streets: cream, ochre, mint, sky, rose and white, a few strong.
export const paints = [0xf4e2b0,0xf1cf7c,0xeab95c,0xf6ecd6,0xbfe0c8,0x8fcab5,0xa9d3e6,0x77b1d4,0xf0b9a8,0xe79a86,0xe9e6df,0xd8d3cb,
  0xf3d9c0,0xc9d79a,0xcfc3e0,0xf7f2e8,0xe8705a,0x5fa9a0].map(rgb)
const cement = [0xd2c6b8,0xc4b9ae,0xdccdb4,0xc9bfc4].map(rgb), roofs = [0x8b858c,0x9a9290,0x7d7a86].map(rgb)
const tin = [0xb4533f,0x3f74a0,0x4c8a68,0xa9adb4,0x8c4a3c].map(rgb)
const shut = [0x5b7f95,0x6d9079,0x9aa0a8,0x4d6a86,0xa88f6a].map(rgb)
const white = rgb(0xf4f0e6), iron = rgb(0x3f4450), steel = rgb(0xd5dde4), glass = rgb(0x2f3f52), warm = rgb(0xffd590)
const pots = [0x4f8c46,0x3f7a3e,0x6aa052].map(rgb), clay = rgb(0xb0603f)

// What a building's far block and roof wear (../style.js).
export function painted(st,b,rnd) {
  const civic = b.family === CIVIC
  return Object.assign(st,{type:'suite',atlas:civic ? 2 : 5,wall:civic ? paints[(b.id >>> 4)%3] : paints[(b.id >>> 4)%paints.length],kind:'paint',
    // Side walls: the house's own paint, sun-bleached, or bare render.
    party:{color:(b.id >>> 9)%5 < 3 ? paints[(b.id >>> 4)%paints.length].map(c => .3*.86+.7*c) : cement[b.id%cement.length],kind:'paint'},trim:white,roof:roofs[b.id%roofs.length],roofKind:'stone',skin:null,coat:[1,1,1,0],
    pitch:2.3+.5*rnd(),floor:3.45,xFill:.62,yFill:.66,cornice:false,parapet:false,penthouse:false,setback:false,spire:false})
}

// L: {walls, solid, mid, near, signs}, any of them null where the pass
// does not draw it; quad drawing as ../build.js Layer does.
export function house(L,b,st,top,street,random) {
  const ring = b.rings[0], edges = b.edges?.[0], n = ring.length/2, rnd = random(b.id ^ 0x5a16)
  const civic = b.family === CIVIC, large = b.area > 420
  const F = {x:0,z:0,ux:1,uz:0,nx:0,nz:1}
  // A point: u along the edge, y up, v out from the wall.
  const P = (u,y,v) => [F.x+F.ux*u+F.nx*v,y,F.z+F.uz*u+F.nz*v]
  // A quad turned to face along n whichever way its corners were listed.
  const quad = (layer,a,b,c,d,m,style,extra,uv = [0,0,1,0,1,1,0,1]) => {
    const x = c[0]-a[0], y = c[1]-a[1], z = c[2]-a[2], p = b[0]-a[0], q = b[1]-a[1], r = b[2]-a[2]
    if ((y*r-z*q)*m[0]+(z*p-x*r)*m[1]+(x*q-y*p)*m[2] >= 0) layer.quad(a,b,c,d,m,style,extra,uv)
    else layer.quad(b,a,d,c,m,style,extra,[uv[2],uv[3],uv[0],uv[1],uv[6],uv[7],uv[4],uv[5]])
  }
  const face = (layer,u0,u1,y0,y1,v,style,extra,uv) => layer && quad(layer,P(u0,y0,v),P(u1,y0,v),P(u1,y1,v),P(u0,y1,v),[F.nx,0,F.nz],style,extra,uv)
  // A block standing out of the wall: front, ends, top and underside.
  const block = (layer,u0,u1,y0,y1,v0,v1,style,under = true) => {
    if (!layer) return
    face(layer,u0,u1,y0,y1,v1,style)
    quad(layer,P(u1,y0,v1),P(u1,y0,v0),P(u1,y1,v0),P(u1,y1,v1),[F.ux,0,F.uz],style)
    quad(layer,P(u0,y0,v0),P(u0,y0,v1),P(u0,y1,v1),P(u0,y1,v0),[-F.ux,0,-F.uz],style)
    quad(layer,P(u0,y1,v1),P(u1,y1,v1),P(u1,y1,v0),P(u0,y1,v0),[0,1,0],style)
    if (under) quad(layer,P(u0,y0,v0),P(u1,y0,v0),P(u1,y0,v1),P(u0,y0,v1),[0,-1,0],{...style,ao:.7})
  }
  const wall = (u0,u1,y0,y1,color,cols,blank) => {
    if (!L.walls) return
    const rows = Math.max(1,Math.round((y1-y0)/3.45))
    face(L.walls,u0,u1,y0,y1,0,{color,kind:'paint'},{bay:[Math.max(1,cols),rows,st.xFill,st.yFill],house:[blank ? -1 : st.atlas,st.seed+Math.round(u0*3),u1-u0,y1-y0],coat:st.coat,family:st.key},[0,0,1,0,1,1,0,1])
  }
  const bottom = street-.35
  let front = 0
  for (let k = 0; k < n; k++) {
    const q = (k+1)%n, len = Math.hypot(ring[2*q]-ring[2*k],ring[2*q+1]-ring[2*k+1])
    if (len < .05) continue
    // Seen from outside an edge runs right to left; turned to run left to right.
    F.ux = (ring[2*k]-ring[2*q])/len; F.uz = (ring[2*k+1]-ring[2*q+1])/len
    F.x = ring[2*q]; F.z = ring[2*q+1]
    F.nx = -F.uz; F.nz = F.ux
    const flag = edges?.[k] ?? 0
    if (flag & PARTY) { wall(0,len,bottom,top,st.party.color,1,true); side_(len,.6); continue }
    if (!(flag & FRONT) || len < 2.6) {
      const blank = len < 2.4 || rnd() < .45 && !civic
      wall(0,len,bottom,top,civic ? st.wall : st.party.color,Math.round(len/4),blank)
      if (blank) side_(len,.1)
      continue
    }
    if (civic) { public_(len); continue }
    const count = large && rnd() < .5 ? 1 : Math.max(1,Math.round(len/(3.9+rnd()*1.3)))
    for (let i = 0; i < count; i++) one(len*i/count,len*(i+1)/count,front++,count > 1 || !large)
  }

  // A side wall, seen over a lower neighbour or across an open lot: little
  // barred windows, air conditioners and their drips, a drain, tin sheets
  // against the rain, now and then a painted advertisement. from: how far
  // up it starts, as a share of the height. Draws of its own, so the
  // fronts stay as they are.
  function side_(len,from) {
    if (len < 4 || top-street < 6) return
    const r = random(b.id*31+Math.round(F.x*7)^Math.round(F.z*13)), y0 = street+(top-street)*from
    const tone = {color:st.party.color.map(c => c*.72),kind:'paint'}, frame = {color:white,kind:'paint'}, dark = {color:glass,kind:'glass'}, lit = {color:warm,kind:'light',glow:-.7}
    const what = r()
    if (what < .16 && len > 5) {
      const u0 = len*(.04+.1*r()), u1 = len*(.75+.2*r()), a = top-(top-y0)*(.7+.25*r()), t = {color:tin[Math.floor(r()*tin.length)].map(c => .35+.6*c),kind:'zinc'}
      block(L.solid,u0,u1,a,top-.15,0,.05,t,false)
      if (L.near) for (let u = u0+.4; u < u1; u += .8) face(L.near,u,u+.05,a,top-.15,.07,{color:t.color.map(c => c*.7),kind:'zinc'})
    } else if (what < .36 && len > 7 && top-y0 > 3.6) {
      const h = Math.min(top-y0-.6,len*.26), w = Math.min(len-1.6,h*3.9), u = (len-w)/2, y = top-.7-h, uv = CELLS.uv(Math.floor(r()*CELLS.count))
      block(L.solid,u-.12,u+w+.12,y-.12,y+h+.12,0,.1,{color:iron,kind:'iron'},false)
      face(L.signs,u,u+w,y,y+h,.115,{color:[1,1,1],kind:'paint',glow:-.3},null,uv)
    } else if (L.mid) for (let y = top-2.5; y > y0; y -= 3.45) for (let u = 1.4+r()*1.5; u < len-1.5; u += 2.6+3.2*r()) {
      if (r() < .3) continue
      const w = .7+.5*r(), h = .8+.5*r()
      face(L.mid,u-.07,u+w+.07,y-.07,y+h+.07,.03,frame); face(L.mid,u,u+w,y,y+h,.045,r() < .4 ? lit : dark)
      if (L.near) for (let q = u+.14; q < u+w; q += .16) face(L.near,q,q+.02,y,y+h,.07,{color:iron,kind:'iron'})
      block(L.near,u-.15,u+w+.15,y+h+.1,y+h+.17,0,.4,frame)
      if (r() < .4) { block(L.mid,u+w+.35,u+w+1.15,y-.1,y+.46,.05,.4,{color:white,kind:'zinc'}); face(L.near,u+w+.7,u+w+.78,Math.max(y0,y-2.4),y-.1,.02,tone) }
    }
    if (len > 5 && r() < .55) { const u = r() < .5 ? .5 : len-.6; block(L.mid,u,u+.11,street+(top-street)*from*.6,top,.02,.13,{color:r() < .5 ? steel : [.62,.66,.7],kind:'paint'},false) }
  }

  // A school, a hospital, an office of the ward: cream, regular, with piers.
  function public_(len) {
    wall(0,len,bottom,top,st.wall,Math.round(len/3.2),false)
    block(L.solid,0,len,top-.5,top+.5,-.2,.35,{color:white,kind:'paint'})
    const m = Math.max(1,Math.round(len/6.4))
    for (let i = 0; i <= m; i++) block(L.mid,len*i/m-.2,len*i/m+.2,street,top-.5,0,.28,{color:white,kind:'paint'},false)
  }

  function one(u0,u1,index,narrow) {
    const w = u1-u0, a = rnd(), color = index ? paints[Math.floor(rnd()*paints.length)] : st.wall
    const gf = Math.min(3.7,(top-street)*.62), g = street+gf, floors = Math.max(0,Math.round((top-g)/3.45)), rise = floors ? (top-g)/floors : 0
    const accent = paints[Math.floor(rnd()*paints.length)], pale = {color:white,kind:'paint'}
    // Upstairs: the lit windows of the city's walls.
    if (floors) wall(u0,u1,g,top,color,narrow ? (w > 4.6 ? 2 : 1+(rnd() < .5)) : Math.round(w/2.6),false)
    // The street floor: open and lit, or its shutter down.
    const open = rnd() < .62
    wall(u0,u1,bottom,g,color,1,true)
    const parts = narrow ? 1 : Math.max(1,Math.round(w/4.4))
    for (let i = 0; i < parts; i++) {
      const s0 = u0+w*i/parts+.28, s1 = u0+w*(i+1)/parts-.28, lit = parts > 1 ? rnd() < .62 : open, slat = shut[Math.floor(rnd()*shut.length)]
      if (lit) {
        // (what it sells is drawn after its board is chosen, below)
        rnd()
      } else {
        face(L.signs,s0,s1,street+.02,g-1.12,.04,{color:slat.map(c => .45+.6*c),kind:'zinc'},null,frontUV((i+index)%3 ? FRONTS.shutter : FRONTS.gate))
      }
      // The signboard.
      const cell = Math.floor(rnd()*CELLS.count), uv = CELLS.uv(cell)
      // The room behind the open front, what its board says it is; posts at
      // its sides, the shutter's box over it and a step before it.
      if (lit) face(L.signs,s0,s1,street+.02,g-1.12,.03,{color:[1,1,1],kind:'light',glow:-.6},null,frontUV(roomFor(cell)))
      const post = {color:lit ? steel : slat,kind:'zinc'}
      for (const u of [s0-.07,s1]) block(L.mid,u,u+.07,street,g-1.12,0,.13,post,false)
      block(L.mid,s0-.07,s1+.07,g-1.3,g-1.12,0,.2,post)
      block(L.mid,s0-.1,s1+.1,street-.05,street+.05,0,.38,{color:cement[index%cement.length],kind:'stone'},false)
      if (rnd() < .86) {
        block(L.solid,s0-.12,s1+.12,g-1.12,g-.02,0,.26,{color:accent,kind:'paint'})
        face(L.signs,s0-.08,s1+.08,g-1.08,g-.06,.275,{color:[1,1,1],kind:'paint',glow:-.35},null,uv)
      }
      // An awning of canvas or tin out over the pavement.
      if (rnd() < .5 && L.solid) {
        const c = {color:tin[Math.floor(rnd()*tin.length)],kind:rnd() < .5 ? 'cloth' : 'zinc'}, y = g-1.2, d = 1.3+rnd()*.7
        quad(L.solid,P(s0,y-.45,d),P(s1,y-.45,d),P(s1,y,.05),P(s0,y,.05),[F.nx*.3,.95,F.nz*.3],c)
        // Its underside, the valance along its edge and the stays it hangs on.
        if (L.mid) {
          quad(L.mid,P(s0,y-.47,d),P(s1,y-.47,d),P(s1,y-.02,.05),P(s0,y-.02,.05),[-F.nx*.3,-.95,-F.nz*.3],{color:c.color.map(q => q*.7),kind:c.kind})
          const teeth = Math.max(3,Math.round((s1-s0)/.32)), bite = (s1-s0)/teeth
          for (let j = 0; j < teeth; j++) face(L.mid,s0+j*bite,s0+(j+1)*bite,y-.45-(j%2 ? .2 : .26),y-.44,d,{color:j%2 ? white : c.color,kind:'cloth'})
          for (const u of [s0+.03,s1-.06]) quad(L.mid,P(u,y-.5,d),P(u+.03,y-.5,d),P(u+.03,y-.95,.05),P(u,y-.95,.05),[-F.nx*.4,.9,-F.nz*.4],{color:iron,kind:'iron'})
        }
      } else rnd(),rnd(),rnd()
    }
    // A board hung out over the street, read from along it.
    if (rnd() < .34 && floors) {
      const y0 = g+.5, y1 = y0+Math.min(3.4,(top-g)*.8), at = u0+w*.12, uv = CELLS.uv(Math.floor(rnd()*CELLS.count)), t = [uv[2],uv[3],uv[4],uv[5],uv[6],uv[7],uv[0],uv[1]]
      block(L.solid,at-.09,at+.09,y0,y1,.25,1.15,{color:accent,kind:'paint'})
      for (const side of [1,-1]) {
        const u = at+side*.1, v0 = side > 0 ? 1.13 : .27, v1 = side > 0 ? .27 : 1.13
        if (L.signs) quad(L.signs,P(u,y0,v0),P(u,y0,v1),P(u,y1,v1),P(u,y1,v0),[F.ux*side,0,F.uz*side],{color:[1,1,1],kind:'paint',glow:-.45},null,t)
      }
    }
    // Balconies, storey by storey.
    const style = Math.floor(rnd()*4), deep = .55+.3*rnd()
    for (let f = 0; f < floors; f++) {
      const y = g+f*rise, m0 = u0+.12, m1 = u1-.12, cool = rnd(), plant = rnd()
      if (style < 3) {
        block(L.solid,m0,m1,y-.02,y+.14,0,deep,pale)
        if (style === 0) block(L.mid,m0,m1,y+.14,y+.95,deep-.1,deep,{color:accent,kind:'paint'},false)
        else {
          block(L.mid,m0,m1,y+.92,y+.99,deep-.07,deep,{color:style === 1 ? steel : iron,kind:'iron'})
          for (let u = m0+.05; u < m1; u += .24) face(L.near,u,u+.045,y+.14,y+.94,deep-.03,{color:style === 1 ? steel : iron,kind:'iron'})
        }
        if (plant < .5 && L.near) for (let j = 0; j < 3; j++) {
          const u = m0+.3+j*(m1-m0-.6)/2.4
          block(L.near,u-.14,u+.14,y+.14,y+.42,deep-.45,deep-.17,{color:clay,kind:'ceramic'},false)
          block(L.mid ?? L.near,u-.26,u+.26,y+.42,y+.9+.3*plant,deep-.52,deep-.1,{color:pots[(j+f)%3],kind:'leaf'},false)
        }
      } else block(L.mid,m0,m1,y+rise-.42,y+rise-.3,0,.42,pale)
      if (cool < .55) {
        // An air conditioner on its brackets, and its pipe down the wall.
        const q0 = cool < .28 ? u0+.25 : u1-1.11, q1 = q0+.86, a = y+rise-1
        block(L.mid,q0,q1,a,a+.56,.05,.36,{color:white,kind:'zinc'})
        face(L.signs,q0,q1,a,a+.56,.365,{color:[.95,.95,.93],kind:'zinc'},null,frontUV(FRONTS.cooler))
        for (const u of [q0+.1,q1-.14]) block(L.near,u,u+.04,a-.05,a,0,.38,{color:iron,kind:'iron'})
        block(L.near,q1+.02,q1+.07,Math.max(y+.15,a-1.4),a+.3,.01,.06,{color:white,kind:'paint'},false)
      }
    }
    // Between neighbours, a line of the wall's own; at the top a parapet.
    block(L.mid,u0,u0+.14,street,top,0,.12,{color:color.map(c => c*.8),kind:'paint'},false)
    const cap = .7+a*1.7
    block(L.solid,u0+.02,u1-.02,top,top+cap,-.22,.06,{color:a < .5 ? color : white,kind:'paint'},false)
    if (a > .62) block(L.solid,u0+w*.28,u1-w*.28,top+cap,top+cap+.7,-.2,.04,{color,kind:'paint'},false)
    // The back of the roof: a tin shed over the stair, and the tank.
    if (!L.solid || !(flagged(u0+w/2,-6))) return
    const shed = rnd(), t = {color:tin[Math.floor(rnd()*tin.length)],kind:'zinc'}
    if (shed < .6) {
      const v0 = -2.6-rnd()*1.5, v1 = v0-3.2, y = top+2.5
      block(L.solid,u0+.3,u1-.3,top,y-.25,v1,v0,{color:cement[index%cement.length],kind:'paint'},false)
      quad(L.solid,P(u0+.05,y-.4,v0+.7),P(u1-.05,y-.4,v0+.7),P(u1-.05,y+.25,v1-.4),P(u0+.05,y+.25,v1-.4),[F.nx*.2,.97,F.nz*.2],t)
    }
    if (rnd() < .7) tank(u0+w*(.3+.4*rnd()),top+(shed < .6 ? 2.35 : 1.1),shed < .6 ? -4.2 : -2.2,.52+.12*rnd())
  }

  // Whether the roof reaches back that far from this front.
  function flagged(u,v) {
    const [x,,z] = P(u,0,v)
    let inside = false
    for (let i = 0, j = n-1; i < n; j = i++) {
      const zi = ring[2*i+1], zj = ring[2*j+1]
      if ((zi > z) !== (zj > z) && x < (ring[2*j]-ring[2*i])*(z-zi)/(zj-zi)+ring[2*i]) inside = !inside
    }
    return inside
  }
  // A steel drum lying on its stand.
  function tank(u,y,v,r) {
    const l = 1.7, S = 8, st = {color:steel,kind:'zinc'}, c = y+r
    for (let k = 0; k < S; k++) {
      const p = 2*Math.PI*k/S, q = 2*Math.PI*(k+1)/S, m = (p+q)/2
      const at = (t,e) => P(u+e*l/2,c+Math.sin(t)*r,v+Math.cos(t)*r)
      quad(L.solid,at(p,-1),at(p,1),at(q,1),at(q,-1),[F.nx*Math.cos(m),Math.sin(m),F.nz*Math.cos(m)],st)
      for (const e of [-1,1]) if (k < S/2) quad(L.solid,P(u+e*l/2,c-Math.sin(p)*r,v+Math.cos(p)*r),P(u+e*l/2,c-Math.sin(q)*r,v+Math.cos(q)*r),P(u+e*l/2,c+Math.sin(q)*r,v+Math.cos(q)*r),P(u+e*l/2,c+Math.sin(p)*r,v+Math.cos(p)*r),[F.ux*e,0,F.uz*e],st)
    }
    for (const e of [-.6,.6]) block(L.mid,u+e-.05,u+e+.05,y-1.1,y+.1,v-r*.7,v+r*.7,{color:iron,kind:'iron'},false)
  }
}
export {glass}
