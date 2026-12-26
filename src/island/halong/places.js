// The bay's built places, as pieces of the harbour (../water/index.js): the
// quay along the city's end with its boat pier, the beach and pavilion of
// Ti Top, and the lights and dripstone inside the cave. And the two small
// rocks everyone knows by shape, told as stacks (karst.js).
import {CanvasTexture,DoubleSide,Mesh,PlaneGeometry,SRGBColorSpace} from 'three'
import {Batch,Solids,Strokes,STREET,WATER} from '../water/kit.js'
import {rng} from '../../world/batch.js'
import {COAST,coastAt} from '../coast.js'
import {PIER,TITOP,CAVE,ROOSTERS,INCENSE} from './layout.js'

const paving = {color:0x9a9488,kind:'stone'}, granite = {color:0xa29c90,kind:'stone'}, wall = {color:0x77736b,kind:'stone'}
const iron = {color:0x2c3338,kind:'iron'}, plank = {color:0x8d6e4c,kind:'wood'}, pile = {color:0x4d3a2a,kind:'wood'}
const red = {color:0x9c2f22,kind:'paint'}, tile = {color:0xa4482c,kind:'ceramic'}, cream = {color:0xded2b8,kind:'paint'}
const sand = {color:0xe2cf9f,kind:'sand'}, thatch = {color:0xc79a4e,kind:'wood'}, lit = {color:0xffc978,kind:'light',glow:-1.7}

const piece = (name,centre,reach) => ({name,near:new Batch(),far:new Batch(),box:new Solids(),strokes:new Strokes(),centre,reach})
const done = ({box,strokes,...p},more = {}) => ({...p,solids:box.list,strokes:strokes.list,...more})
const drum = (p,x,y0,y1,z,r,o = {}) => p.box.list.push({x,y:(y0+y1)/2,z,w:2*r,h:y1-y0,d:2*r,yaw:0,r,slope:0,tag:'building',grip:true,roof:true,camera:true,...o})

// A roof of two hips with turned-up corners, over (0, y, 0).
function pagoda(b,y,w,d,h) {
  const e = [[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]], t = [[-w*.2,d*.12],[w*.2,d*.12],[w*.2,-d*.12],[-w*.2,-d*.12]]
  for (let k = 0; k < 4; k++) {
    const [a,c] = [e[k],e[(k+1)%4]], [p,q] = [t[k],t[(k+1)%4]], mid = (u,v,s) => [(u[0]*(1-s)+v[0]*s),(u[1]*(1-s)+v[1]*s)]
    const n = 6
    for (let i = 0; i < n; i++) {
      const lift = s => y+.55*(2*s-1)**4*Math.min(1,w/8), A = mid(a,c,i/n), B = mid(a,c,(i+1)/n), C = mid(p,q,(i+1)/n), D = mid(p,q,i/n)
      b.quad([A[0],lift(i/n),A[1]],[B[0],lift((i+1)/n),B[1]],[C[0],y+h,C[1]],[D[0],y+h,D[1]],tile)
      b.quad([B[0],lift((i+1)/n)-.14,B[1]],[A[0],lift(i/n)-.14,A[1]],[D[0],y+h-.2,D[1]],[C[0],y+h-.2,C[1]],red)
    }
  }
  b.box(0,y+h,0,w*.42,.35,d*.26,tile)
}

// The words over the pier's gate.
function words(ctx,text,w,h) {
  if (typeof document === 'undefined') return ctx.material({name:'Ha Long sign'})
  const c = document.createElement('canvas')
  c.width = 1024; c.height = Math.round(1024*h/w)
  const g = c.getContext('2d')
  g.fillStyle = '#7d1f18'; g.fillRect(0,0,c.width,c.height)
  g.strokeStyle = '#e3b651'; g.lineWidth = 10; g.strokeRect(14,14,c.width-28,c.height-28)
  g.fillStyle = '#f3cf72'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = '700 '+Math.round(c.height*.52)+'px Georgia, "Times New Roman", serif'
  g.fillText(text,c.width/2,c.height*.54,c.width-90)
  const map = new CanvasTexture(c)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return ctx.material({name:'Ha Long sign',map,side:DoubleSide,alphaTest:0})
}

// The quay, in lengths so only the near ones are drawn: paving, a granite
// coping, a rail, lamps, benches; where trees stand comes back as `trees`.
const Z0 = -1950, Z1 = 1405, LENGTH = 480
export function quay() {
  const out = [], trees = [], rnd = rng(77), front = 6363.5
  for (let from = Z0; from < Z1; from += LENGTH) {
    const to = Math.min(Z1,from+LENGTH), mid = (from+to)/2, p = piece('Ha Long quay '+out.length,[coastAt(mid),0,mid],420), b = p.near
    const marks = [from,...COAST.map(c => c[0]).filter(z => z > from && z < to),to]
    for (let k = 0; k+1 < marks.length; k++) {
      const [a,c] = [marks[k],marks[k+1]], [xa,xc] = [coastAt(a),coastAt(c)], y = STREET+.03, along = Math.hypot(xc-xa,c-a)
      // Paved in strips, so the stones lie true.
      b.quad([front,y,a],[front,y,c],[xc-.6,y,c],[xa-.6,y,a],paving)
      b.quad([xa-.7,STREET+.45,a],[xc-.7,STREET+.45,c],[xc+.25,STREET+.45,c],[xa+.25,STREET+.45,a],granite)
      b.quad([xa-.7,STREET,a],[xc-.7,STREET,c],[xc-.7,STREET+.45,c],[xa-.7,STREET+.45,a],granite)
      b.quad([xc+.25,WATER-2,c],[xa+.25,WATER-2,a],[xa+.25,STREET+.45,a],[xc+.25,STREET+.45,c],wall)
      p.far.quad([xc+.25,WATER-2,c],[xa+.25,WATER-2,a],[xa+.25,STREET+.45,a],[xc+.25,STREET+.45,c],wall)
      p.far.quad([front,y,a],[front,y,c],[xc,y,c],[xa,y,a],paving)
      // The rail, open at the pier.
      const n = Math.round(along/2)
      for (let i = 0; i < n; i++) {
        const z = a+(c-a)*(i+.5)/n, x = coastAt(z)-.25
        if (Math.abs(z-PIER.z) < PIER.width/2) continue
        b.box(x,STREET+.95,z,.09,1,.09,iron)
        b.box(x,STREET+1.45,z,.1,.08,along/n+.1,iron,Math.atan2(xc-xa,c-a))
        b.box(x,STREET+1,z,.05,.05,along/n+.1,iron,Math.atan2(xc-xa,c-a))
      }
    }
    for (let z = from+14; z < to; z += 28) {
      const x = coastAt(z)-3.2
      if (Math.abs(z-PIER.z) > 14) {
        b.rod([x,STREET,z],[x,STREET+5.6,z],.1,iron,6,.07)
        b.box(x,STREET+.3,z,.45,.6,.45,granite)
        for (const s of [1,-1]) {
          b.rod([x,STREET+5.2,z],[x,STREET+5.5,z+s*.8],.04,iron,4)
          b.sphere(x,STREET+5.5,z+s*.85,.26,.32,.26,lit,8,6)
          p.strokes.bulb([x,STREET+5.5,z+s*.85],.32,0xffc67a,.9)
        }
        drum(p,x,STREET,STREET+5.6,z,.16)
      }
      if (rnd() < .8 && Math.abs(z+9-PIER.z) > 12) {
        const q = z+9, X = coastAt(q)-5.4
        for (let i = 0; i < 4; i++) b.box(X-.2+i*.16,STREET+.47,q,.12,.05,1.9,plank)
        for (let i = 0; i < 3; i++) b.box(X-.38,STREET+.6+i*.15,q,.05,.1,1.9,plank)
        for (const s of [-.75,.75]) b.box(X,STREET+.23,q+s,.55,.46,.08,iron)
      }
      // Two rows of trees: the kerb's, and one by the water.
      for (const [X,j] of [[front+3.5,0],[coastAt(z+14)-9,14]]) if (Math.abs(z+j-PIER.z) > 18)
        trees.push([X,STREET,z+j,rnd()*6.28,.8+rnd()*.3,11+rnd()*4,.8+rnd()*.3,[2,14,12,15][Math.floor(rnd()*4)],Math.floor(rnd()*7),.9+rnd()*.15])
    }
    out.push(done(p))
  }
  return {pieces:out,trees}
}

// The boat pier at the end of Fifth Avenue: the gate, planks on piles, a
// waiting hall, and two junks alongside.
export function pier() {
  const {x0,x1,z,width:w} = PIER, p = piece('Ha Long pier',[(x0+x1)/2,0,z],700), b = p.near, y = STREET, mid = (x0+x1)/2
  b.box(mid,y-.1,z,x1-x0,.24,w,plank)
  for (let x = x0+1; x < x1; x += 1.15) b.box(x,y+.03,z,.06,.03,w,pile)
  for (let x = x0+6; x < x1; x += 9) for (const s of [1,-1]) {
    b.rod([x,WATER-3,z+s*(w/2-.4)],[x,y+1.05,z+s*(w/2-.4)],.24,pile,7)
    b.rod([x,y+.9,z+s*(w/2-.4)],[x+9,y+.9,z+s*(w/2-.4)],.05,{color:0xb99a62,kind:'cloth'},4)
  }
  for (let x = x0+15; x < x1; x += 18) for (const s of [1,-1]) {
    b.rod([x,y,z+s*(w/2-.9)],[x,y+4,z+s*(w/2-.9)],.08,red,6)
    b.sphere(x,y+4.2,z+s*(w/2-.9),.34,.44,.34,{color:0xff8a4a,kind:'light',glow:-1.5},8,6)
    p.strokes.bulb([x,y+4.2,z+s*(w/2-.9)],.4,0xffa45c,1)
  }
  p.box.plain(mid,y-.25,z,x1-x0,.5,w,{tag:'pier'})
  p.far.box(mid,y-.2,z,x1-x0,.4,w,plank)
  // The gate.
  const g = x0-2
  b.push(g,0,z,Math.PI/2)
  for (const [u,h] of [[-6.6,8.2],[6.6,8.2],[-11.4,5.6],[11.4,5.6]]) {
    b.box(u,y+h/2,0,1.2,h,1.2,cream)
    b.box(u,y+.5,0,1.7,1,1.7,granite)
    b.box(u,y+h-.4,0,1.5,.5,1.5,red)
  }
  b.box(0,y+7.2,0,14.4,1.9,.7,red)
  for (const s of [1,-1]) { b.box(s*9,y+5,0,5,.9,.6,red); b.push(s*9.2,0,0); pagoda(b,y+5.7,7,3.4,1.5); b.pop() }
  pagoda(b,y+8.4,18,4.6,2.4)
  b.pop()
  for (const [u,h] of [[-6.6,8.2],[6.6,8.2],[-11.4,5.6],[11.4,5.6]]) p.box.plain(g,y+h/2,z-u,1.2,h,1.2)
  p.box.plain(g,y+8.9,z,4,1.4,17)
  p.box.plain(g,y+7.2,z,.7,1.9,14.4)
  p.far.box(g,y+8,z,2,3,16,tile)
  // The waiting hall at its end.
  const e = x1-16
  b.push(e,0,z,0)
  for (const u of [-9,-3,3,9]) for (const v of [-5,5]) b.box(u,y+2.1,v,.36,4.2,.36,red)
  pagoda(b,y+4.2,23,14,3)
  for (const v of [-3,3]) for (const u of [-6,0,6]) b.box(u,y+.45,v,4,.12,.7,plank)
  b.pop()
  p.box.plain(e,y+5.2,z,20,2,11)
  for (const u of [-9,-3,3,9]) for (const v of [-5,5]) p.box.plain(e+u,y+2.1,z+v,.36,4.2,.36)
  p.far.box(e,y+5.4,z,20,2.4,12,tile)
  p.strokes.bulb([e,y+3.8,z],.7,0xffb86a,1)
  return done(p,{meshes:ctx => {
    const face = words(ctx,'VỊNH HẠ LONG',11,1.6), out = []
    for (const s of [1,-1]) {
      const quad = new PlaneGeometry(11,1.6), n = quad.attributes.position.count
      quad.setAttribute('color',quad.attributes.normal.clone())
      quad.attributes.color.array.fill(1)
      const surface = quad.attributes.normal.clone()
      for (let k = 0; k < n; k++) surface.setXYZ(k,3,-.7,1)
      quad.setAttribute('surface',surface)
      const mesh = new Mesh(quad,face)
      mesh.name = 'Ha Long sign'
      mesh.position.set(g+s*.4,y+7.2,z)
      mesh.rotation.y = s*Math.PI/2
      out.push(mesh)
    }
    return out
  }})
}

// Ti Top: a crescent of sand on the side toward the city, parasols and
// boats drawn up on it, and a pavilion on the summit.
export function beach(summit) {
  const p = piece('Ti Top',[TITOP.x-60,0,TITOP.z],650), b = p.near, rnd = rng(50), cx = TITOP.x-34, cz = TITOP.z
  const n = 40, rim = [], shelf = []
  for (let k = 0; k <= n; k++) {
    const a = Math.PI*(k/n), r = 72+7*Math.sin(a*5)
    rim.push([cx-Math.sin(a)*r,cz-Math.cos(a)*r*1.22]); shelf.push([cx-Math.sin(a)*(r+24),cz-Math.cos(a)*(r+24)*1.2])
  }
  for (let k = 0; k < n; k++) for (const t of [b,p.far]) {
    t.tri([cx,STREET+.02,cz],[rim[k+1][0],STREET+.02,rim[k+1][1]],[rim[k][0],STREET+.02,rim[k][1]],sand)
    t.quad([rim[k][0],STREET+.02,rim[k][1]],[rim[k+1][0],STREET+.02,rim[k+1][1]],[shelf[k+1][0],WATER-1.2,shelf[k+1][1]],[shelf[k][0],WATER-1.2,shelf[k][1]],sand)
  }
  // The slope into the water, to walk up out of it.
  for (let k = 0; k < n; k += 2) {
    const m = (q,i) => (q[k][i]+q[k+2][i])/2, ax = m(rim,0), az = m(rim,1), bx = m(shelf,0), bz = m(shelf,1), run = Math.hypot(bx-ax,bz-az), rise = STREET-WATER+1.2
    p.box.list.push({x:(ax+bx)/2,y:(STREET+WATER-1.2)/2-.5,z:(az+bz)/2,w:Math.hypot(shelf[k+2][0]-shelf[k][0],shelf[k+2][1]-shelf[k][1])+1,h:1,d:run+.4,
      yaw:Math.atan2(ax-bx,az-bz),slope:rise/run,r:0,tag:'pier',grip:false,roof:true,camera:true})
  }
  for (let k = 0; k < 22; k++) {
    const a = .25+2.6*rnd(), r = 50+rnd()*19, x = cx-Math.sin(a)*r, z = cz-Math.cos(a)*r*1.18
    b.rod([x,STREET,z],[x,STREET+2.5,z],.06,pile,5)
    b.rod([x,STREET+2.1,z],[x,STREET+3,z],1.6,thatch,9,.05)
    for (const s of [1,-1]) {
      b.box(x-.3,STREET+.32,z+s*1.1,1.8,.1,.65,{color:0xe9e4d8,kind:'cloth'})
      b.box(x+.75,STREET+.62,z+s*1.1,.1,.6,.65,{color:[0x3f8fb0,0xd06a4a,0xe0b04a][k%3],kind:'ceramic'})
    }
    drum(p,x,STREET+2.2,STREET+2.8,z,1.3)
  }
  const {x,y,z} = summit
  b.push(x,0,z,.3)
  p.far.push(x,0,z,.3)
  b.box(0,y+.15,0,9.5,.5,9.5,granite)
  for (const [u,v] of [[-3.4,-3.4],[3.4,-3.4],[3.4,3.4],[-3.4,3.4],[0,-3.4],[0,3.4]]) b.box(u,y+2.3,v,.34,3.9,.34,red)
  pagoda(b,y+4.2,10.6,10.6,2)
  b.box(0,y+6.6,0,4.4,1.4,4.4,red)
  pagoda(b,y+7.3,6.8,6.8,2.6)
  b.rod([0,y+9.8,0],[0,y+19,0],.09,iron,6,.05)
  b.box(1.6,y+17.8,0,3.1,2,.06,{color:0xd8281e,kind:'ceramic'})
  b.sphere(1.6,y+17.8,0,.42,.42,.06,{color:0xf4d03a,kind:'ceramic'},5,3)
  p.far.box(0,y+3.4,0,8,6,8,red)
  p.far.box(0,y+8,0,6,2.4,6,tile)
  b.pop()
  p.far.pop()
  p.box.plain(x,y+.15,z,9.5,.5,9.5,{yaw:.3})
  p.box.plain(x,y+5.2,z,9.4,1.8,9.4,{yaw:.3})
  p.box.plain(x,y+8.4,z,5.4,2.6,5.4,{yaw:.3})
  drum(p,x,y+9.8,y+19,z,.2)
  p.strokes.bulb([x,y+3.8,z],.8,0xffb86a,1)
  p.strokes.bulb([x,y+19.1,z],.3,0xff5a3a,1,1.7)
  const ring = [...rim.flat(),cx+14,cz+40,cx+14,cz-40], trees = []
  for (let k = 0; k < 26; k++) {
    const a = .12+2.9*rnd(), r = 34+rnd()*16
    trees.push([cx-Math.sin(a)*r,STREET,cz-Math.cos(a)*r*1.2,rnd()*6.28,.55+rnd()*.3,7+rnd()*5,.55+rnd()*.3,Math.floor(rnd()*16),Math.floor(rnd()*7),.9+rnd()*.2])
  }
  return {piece:done(p,{land:[[ring]]}),trees}
}

// Inside the cave: dripstone under the roof and up from the water, lit in
// colours, and a landing stage of planks.
export function cave() {
  const p = piece('Sung Sot cave',[CAVE.x,0,CAVE.z],320), b = p.near, rnd = rng(904), roof = STREET+53
  const stone = [{color:0xb9ab8c,kind:'stone'},{color:0xa89c86,kind:'stone'},{color:0xc6b48e,kind:'stone'}]
  for (let k = 0; k < 190; k++) {
    const a = rnd()*6.283, r = 70*Math.sqrt(rnd()), x = CAVE.x+Math.sin(a)*r, z = CAVE.z+Math.cos(a)*r
    const long = 3+rnd()*rnd()*(16+r*.22), w = .5+long*.075
    b.rod([x,roof+2,z],[x+rnd()*.6,roof-long,z],w,stone[k%3],7,.07)
    for (let i = 0; i < 2; i++) if (long > 8) b.rod([x+(rnd()-.5)*3,roof+2,z+(rnd()-.5)*3],[x+(rnd()-.5)*2,roof-long*.55,z+(rnd()-.5)*2],w*.6,stone[(k+1)%3],6,.05)
    if (long > 11) drum(p,x,roof-long,roof,z,w*.6)
  }
  // Four pillars from the water to the roof.
  for (const [a,r,w] of [[.6,44,3.4],[2.4,48,2.8],[3.7,40,3.8],[5.3,50,3]]) {
    const x = CAVE.x+Math.sin(a)*r, z = CAVE.z+Math.cos(a)*r
    b.rod([x,WATER-3,z],[x,STREET+18,z],w*1.5,stone[0],11,w*.62)
    b.rod([x,STREET+18,z],[x,roof+3,z],w*.62,stone[2],11,w*1.4)
    for (let k = 0; k < 9; k++) { const t = 2*Math.PI*k/9; b.rod([x+Math.sin(t)*w*.9,roof+2,z+Math.cos(t)*w*.9],[x+Math.sin(t)*w*.62,STREET+16+rnd()*14,z+Math.cos(t)*w*.62],w*.28,stone[1],5,.08) }
    drum(p,x,WATER-3,roof,z,w*.85)
  }
  b.box(CAVE.x+6,WATER+.9,CAVE.z,46,.24,7,plank)
  p.box.plain(CAVE.x+6,WATER+.7,CAVE.z,46,.6,7,{tag:'pier'})
  const lights = []
  for (let k = 0; k < 9; k++) {
    const x = CAVE.x-15+k*5.2, z = CAVE.z+(k%2 ? 3.2 : -3.2)
    b.rod([x,WATER+.9,z],[x,WATER+2.4,z],.05,iron,4)
    b.sphere(x,WATER+2.5,z,.22,.28,.22,lit,7,5)
    p.strokes.bulb([x,WATER+2.5,z],.3,0xffc67a,1)
  }
  for (const [a,r,h,color] of [[.6,38,5,0x35d08a],[2.4,41,9,0xb45cff],[3.7,33,6,0xffa23c],[5.3,43,8,0x3c9cff],[1.5,46,20,0xff5c8a],[3.05,46,24,0x4ad0c0]]) {
    const x = CAVE.x+Math.sin(a)*r, z = CAVE.z+Math.cos(a)*r, y = WATER+h
    lights.push([x,y,z,color])
    p.strokes.bulb([x,y,z],.8,color,1)
  }
  return done(p,{lights})
}

// Two cocks squaring up, and the incense burner of the banknote.
const octagon = R => Array.from({length:9},(_,k) => { const a = 2*Math.PI*(8-k)/9; return [Math.sin(a)*R*(k%2 ? 1.06 : .94),Math.cos(a)*R*(k%3 ? 1 : .9)] })
const shape = (x,z,R,rows) => ({x,z,R,ring:octagon(R),strata:rows.map(([y0,y1,s,dx = 0,dz = 0],k) => ({y0:WATER+y0,y1:WATER+y1,s,dx,dz,notch:k === 0,cap:k > 0}))})
export const figures = () => [
  ...[1,-1].map(s => ({x:ROOSTERS.x,z:ROOSTERS.z+s*11,r:9,h:17,seed:s > 0 ? 41 : 43,stacks:[
    shape(ROOSTERS.x,ROOSTERS.z+s*11,6.4,[[-4,2.2,.5],[2.2,5,.62,0,s*.4],[5,9,1,0,s*.8],[9,12,.92,0,0],[12,14.6,.62,0,-s*1.6],[14.6,17.4,.42,0,-s*2.8],[17.4,19.4,.5,0,-s*3.6],[19.4,20.6,.24,0,-s*3.2]]),
    shape(ROOSTERS.x,ROOSTERS.z+s*17.4,2.6,[[9,12,.7],[12,15,.95,0,s*.8],[15,17.4,.6,0,s*1.7]])]})),
  {x:INCENSE.x,z:INCENSE.z,r:11,h:20,seed:47,stacks:[
    shape(INCENSE.x,INCENSE.z,9,[[-4,2.4,.42],[2.4,5.4,.5],[5.4,8.4,.86],[8.4,12.6,1],[12.6,14.2,.74],[14.2,17.8,.84],[17.8,20,.56],[20,22.4,.3]]),
    ...[0,2.1,4.2].map(a => shape(INCENSE.x+Math.sin(a)*5.6,INCENSE.z+Math.cos(a)*5.6,2.2,[[-4,2.4,.8],[2.4,6.6,1]]))]}
]
