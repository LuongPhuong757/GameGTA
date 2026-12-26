// A limestone islet: a few stacks of rock grown together, each a pile of
// strata. A stratum is a many-sided block of stone; the next one up is the
// same block smaller (a ledge) or a little wider (an overhang), and the
// last few close over as a rounded top. The sea has cut a notch round the
// foot. The rock that is drawn is that shape with its faces roughened by
// less than a stride; the rock that is touched is the plain one, so feet
// and hands meet what is seen. Plain numbers: any thread.
import {rng} from '../../world/batch.js'
import {STREET,WATER,TITOP} from './layout.js'

// Value noise, -1 to 1, smooth over a metre-sized cell.
const hash = (i,j,k) => { let h = Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,2147483647) | 0; h = Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/2147483648-1 }
const ease = t => t*t*(3-2*t)
export function noise(x,y,z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x-i), v = ease(y-j), w = ease(z-k)
  const mix = (a,b,t) => a+(b-a)*t
  const face = c => mix(mix(hash(i,j,c),hash(i+1,j,c),u),mix(hash(i,j+1,c),hash(i+1,j+1,c),u),v)
  return mix(face(k),face(k+1),w)
}

// A many-sided outline round the origin: straight lines at a jittered
// angle and distance, cut to the space inside them all. Counter-clockwise
// in (x, z): [[x, z], ...].
function outline(rnd,R,sides) {
  let ring = [[-3*R,-3*R],[3*R,-3*R],[3*R,3*R],[-3*R,3*R]]
  for (let k = 0; k < sides; k++) {
    const a = 2*Math.PI*(k+(rnd()-.5)*.5)/sides, d = R*(.8+.34*rnd()), nx = Math.cos(a), nz = Math.sin(a), next = []
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i+1)%ring.length], s = p[0]*nx+p[1]*nz-d, t = q[0]*nx+q[1]*nz-d
      if (s <= 0) next.push(p)
      if ((s > 0) !== (t > 0)) next.push([p[0]+(q[0]-p[0])*s/(s-t),p[1]+(q[1]-p[1])*s/(s-t)])
    }
    ring = next
  }
  // No side shorter than a few metres.
  return ring.filter((p,i) => { const q = ring[(i+1)%ring.length]; return Math.hypot(q[0]-p[0],q[1]-p[1]) > R*.12 })
}

// A stack: {x, z, ring, base, strata: [{y0, y1, s, dx, dz}]}, s the ring's size there.
export function stack(rnd,x,z,R,top,{base = WATER-5,sides = 7+Math.floor(rnd()*3),lean = 1} = {}) {
  const strata = [], sea = base < WATER
  let y = sea ? WATER+2.3 : base, s = 1, dx = 0, dz = 0
  if (sea) strata.push({y0:base,y1:y,s:1-Math.min(.16,2.7/R),dx:0,dz:0,notch:true})
  const crown = Math.min(34,(top-y)*.42), body = top-crown
  while (y < body-1) {
    let h = 11+rnd()*20
    if (body-y-h < 9) h = body-y
    strata.push({y0:y,y1:y+h,s,dx,dz})
    y += h
    // Mostly a ledge; now and then the rock above leans out.
    s *= rnd() < .16 ? 1.03+rnd()*.03 : 1-(.04+rnd()*.15)*lean
    dx += (rnd()-.5)*R*.09; dz += (rnd()-.5)*R*.09
  }
  for (const [share,size] of [[.36,.9],[.28,.74],[.22,.54],[.14,.3]]) {
    strata.push({y0:y,y1:y+crown*share,s:s*size,dx,dz,cap:true})
    y += crown*share
  }
  return {x,z,R,ring:outline(rnd,R,sides),strata}
}

// A mountain: cliffs with steep slopes between them (a stratum with its top
// size told apart, s1, is a slope), drawn up to a point off its middle.
export function peak(rnd,x,z,R,top,{base = WATER-5,sides = 7+Math.floor(rnd()*3)} = {}) {
  const strata = [], sea = base < WATER, ring = outline(rnd,R,sides), lx = (rnd()-.5)*.5, lz = (rnd()-.5)*.5
  let y = sea ? WATER+2.3 : base, s = 1
  if (sea) strata.push({y0:base,y1:y,s:1-2.7/R,dx:0,dz:0,notch:true})
  const at = s => ({dx:lx*R*(1-s),dz:lz*R*(1-s)})
  // How steep the slopes are for the cliffs to be three tenths of its height.
  const fall = (top-y)*.7/R, n = 6+Math.floor(rnd()*3), cut = [], step = []
  for (let k = 0; k < n; k++) { cut.push(.3+rnd()*(k ? 1.3 : .5)); step.push(.6+rnd()*.8) }
  const sum = a => a.reduce((p,v) => p+v,0), C = sum(cut), S = sum(step), high = (top-y)*.3
  for (let k = 0; k < n; k++) {
    const h = high*cut[k]/C, next = k === n-1 ? .03 : s-.97*step[k]/S
    strata.push({y0:y,y1:y+h,s,...at(s)}); y += h
    const e = (s-next)*R*fall
    strata.push({y0:y,y1:y+e,s,s1:next,...at(s),to:at(next)}); y += e; s = next
  }
  return {x,z,R,ring,strata}
}
// The size and place of a stratum, f of the way up it.
export const along = (t,f) => t.s1 == null || !f ? t : {...t,s:t.s+(t.s1-t.s)*f,dx:t.dx+(t.to.dx-t.dx)*f,dz:t.dz+(t.to.dz-t.dz)*f}

// Rain wears a ledge down to a shoulder: each block's brow slopes in to the
// foot of the next one up, so an islet is bluffs and domes, not a staircase.
export function worn(s) {
  const out = []
  s.strata.forEach((t,j) => {
    const next = s.strata[j+1], in1 = next ? (t.s-next.s)*s.R : 0, h = t.y1-t.y0
    if (t.notch || t.s1 != null || in1 < .8) { out.push(t); return }
    const e = Math.min(h*.72,in1*(t.cap ? .85 : 1.5))
    out.push({...t,y1:t.y1-e},{y0:t.y1-e,y1:t.y1,s:t.s,s1:next.s,dx:t.dx,dz:t.dz,to:{dx:next.dx,dz:next.dz},cap:t.cap,brow:true})
  })
  s.strata = out
  return s
}
// The stacks of an islet.
export const stacksOf = k => grown(k).map(worn)
function grown({x,z,r,h,seed,kind}) {
  const rnd = rng(seed*7919), top = STREET+h, out = []
  const at = (a,d,R,t,o) => out.push(stack(rnd,x+Math.sin(a)*d,z+Math.cos(a)*d,R,t,o))
  if (kind === 'arch') {
    // Two towers and the rock that joins them, high over a sea gate that
    // looks along x, from the quay into the bay.
    at(0,r*.66,r*.40,top,{lean:.5})
    at(Math.PI,r*.64,r*.36,top-18,{lean:.5})
    out.push(stack(rnd,x,z,r*.40,top-6,{base:STREET+46,lean:.6}))
    at(.5,r*.98,r*.2,top-62)
    return out
  }
  if (kind === 'cave') {
    // A ring of stacks round a hall, one gate left open toward the city,
    // and a roof over them.
    const n = 9
    for (let k = 1; k < n; k++) {
      const a = -Math.PI/2+2*Math.PI*k/n
      at(a,r*.68,r*(.29+.04*rnd()),top-14-rnd()*34,{lean:.45})
    }
    out.push(stack(rnd,x,z,r*.66,top,{base:STREET+52,lean:.8,sides:10}))
    return out
  }
  at(rnd()*6.3,r*.1,r*.6,top)
  const n = r > 70 ? 5 : r > 45 ? 3 : 2, first = rnd()*6.3
  for (let k = 0; k < n; k++) at(first+2*Math.PI*(k+rnd()*.5)/n,r*(.42+rnd()*.14),r*(.26+rnd()*.17),STREET+h*(.36+rnd()*.5))
  // Ti Top's beach side is left low, and its summit flat for the pavilion.
  if (kind === 'beach') {
    out[0].strata.splice(-2)
    for (const s of out.splice(1)) if (s.x > TITOP.x-10) out.push(s)
  }
  return out
}

// A stratum's sides, in the world: {x, z the side's middle; nx, nz out of it;
// a from the stack's middle to it; length}.
function* sides(s,t) {
  const {ring} = s
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i+1)%ring.length], ex = q[0]-p[0], ez = q[1]-p[1], l = Math.hypot(ex,ez)
    const nx = ez/l, nz = -ex/l, a = (p[0]*nx+p[1]*nz)*t.s, m = ((p[0]+q[0])*ex+(p[1]+q[1])*ez)/2/l*t.s
    yield {nx,nz,a,length:l*t.s,cx:s.x+t.dx+ex/l*m,cz:s.z+t.dz+ez/l*m}
  }
}
// What is touched: a block a side, [x, y, z, w, h, d, yaw, r]. A small cap is a drum.
export function bodies(stacks) {
  const out = []
  for (const s of stacks) for (let j = 0; j < s.strata.length; j++) {
    const t = s.strata[j]
    if (t.notch) continue
    if (t.s1 != null) {
      // A slope: a block a side, its top the slope itself, [.., .., slope].
      const up = [...sides(s,along(t,1))]
      let i = 0
      for (const e of sides(s,t)) {
        const o = up[i++], run = (e.cx-o.cx)*e.nx+(e.cz-o.cz)*e.nz
        if (run < .3) continue
        const mx = (e.cx+o.cx)/2, mz = (e.cz+o.cz)/2, my = (t.y0+t.y1)/2
        out.push([mx,my-6,mz,(e.length+o.length)/2,12,run,Math.atan2(e.nx,e.nz),0,-(t.y1-t.y0)/run])
      }
      continue
    }
    // The notch is left out: the block over it reaches down to the sea bed.
    const y0 = s.strata[j-1]?.notch ? s.strata[j-1].y0 : s.strata[j-1]?.s1 != null ? s.strata[j-1].y0 : t.y0, y = (y0+t.y1)/2, h = t.y1-y0
    if (s.R*t.s < 13) {
      let r = 0, n = 0
      for (const e of sides(s,t)) { r += e.a; n++ }
      out.push([s.x+t.dx,y,s.z+t.dz,0,h,0,0,r/n*1.04])
      continue
    }
    for (const e of sides(s,t)) out.push([e.cx+e.nx*e.a/2,y,e.cz+e.nz*e.a/2,e.length,h,e.a,Math.atan2(e.nx,e.nz),0])
  }
  return out
}
// The outline at the sea, for the map and for what is land: flat rings.
export const feet = stacks => stacks.filter(s => s.strata[0].notch).map(s => s.ring.flatMap(([x,z]) => [s.x+x,s.z+z]))

// What is drawn. step: metres between the points of a face (0: the corners
// alone, and no roughness). {position, normal, color, surface, index}.
export function rock(stacks,step = 0) {
  const P = [], C = [], S = [], I = []
  for (const s of stacks) {
    const n = s.ring.length, cuts = s.ring.map((p,i) => {
      const q = s.ring[(i+1)%n]
      return step ? Math.max(1,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/step)) : 1
    })
    // The points round the outline, and the way out at each.
    const round = []
    s.ring.forEach((p,i) => {
      const q = s.ring[(i+1)%n]
      for (let k = 0; k < cuts[i]; k++) { const t = k/cuts[i], x = p[0]+(q[0]-p[0])*t, z = p[1]+(q[1]-p[1])*t, l = Math.hypot(x,z); round.push([x,z,x/l,z/l]) }
    })
    const m = round.length, first = P.length/3
    let rows = 0
    const tone = .5+.5*noise(s.x*.013,3.1,s.z*.013)
    const row = (y,t,ao,rough) => {
      for (const [x,z,ox,oz] of round) {
        let X = s.x+t.dx+x*t.s, Y = y, Z = s.z+t.dz+z*t.s, g = 0
        if (step && rough) {
          // Flutes run down the face; lumps cross them.
          g = noise(X*.15,Y*.028,Z*.15)*.95+noise(X*.055,Y*.05,Z*.055)*.75+noise(X*.34,Y*.22,Z*.34)*.42
          g = Math.max(-.7,Math.min(1.5,g+.25))*rough
          X += ox*g; Z += oz*g
          Y += noise(X*.12,Y*.1+9,Z*.12)*.55*rough
        }
        const l = .56+.14*tone+.07*noise(X*.03,Y*.02,Z*.03)+(g < 0 ? g*.05 : 0)
        P.push(X,Y,Z); C.push(l,l*.985,l*.93); S.push(2,0,ao)
      }
      if (rows++) {
        const a = first+(rows-2)*m, b = a+m
        for (let k = 0; k < m; k++) { const j = (k+1)%m; I.push(a+k,b+j,a+j,a+k,b+k,b+j) }
      }
    }
    const under = s.strata[0].y0 > WATER
    s.strata.forEach((t,j) => {
      const next = s.strata[j+1], h = t.y1-t.y0
      const between = step ? Math.max(1,Math.round(h/(step*1.15))) : 1
      const foot = t.notch ? .55 : j && s.strata[j-1].s > t.s*1.02 ? .8 : 1
      for (let k = 0; k <= between; k++) {
        // The brow of a ledge is worn round: its last row draws in a little.
        const y = t.y0+h*k/between, last = k === between && !t.notch
        row(last ? y-.12 : y,t.s1 != null ? along(t,k/between) : last && step ? {...t,s:t.s*(1-.5/s.R)} : t,k === 0 ? foot : t.notch ? .62 : 1,t.notch ? .5 : t.cap ? .8 : 1)
      }
      if (step && next && t.s1 == null && t.s-next.s > .1) row(t.y1+.05,{...t,s:(t.s+next.s)/2,dx:(t.dx+next.dx)/2,dz:(t.dz+next.dz)/2},.94,.35)
    })
    // The top closes on its middle, and so does an underside in the air.
    const tip = s.strata.at(-1), last = {...along(tip,1),y1:tip.y1}, end = first+(rows-1)*m, c = P.length/3
    P.push(s.x+last.dx,last.y1+(step ? .4 : 0),s.z+last.dz); C.push(.6,.59,.55); S.push(2,0,1)
    for (let k = 0; k < m; k++) I.push(end+k,c,end+(k+1)%m)
    if (under) {
      const d = P.length/3
      P.push(s.x,s.strata[0].y0+(step ? 3 : 0),s.z); C.push(.42,.41,.38); S.push(2,0,.7)
      for (let k = 0; k < m; k++) I.push(first+(k+1)%m,d,first+k)
    }
  }
  const position = Float32Array.from(P), index = Uint32Array.from(I), N = new Float32Array(position.length)
  for (let k = 0; k < index.length; k += 3) {
    const [a,b,c] = [3*index[k],3*index[k+1],3*index[k+2]]
    const ux = position[b]-position[a], uy = position[b+1]-position[a+1], uz = position[b+2]-position[a+2]
    const vx = position[c]-position[a], vy = position[c+1]-position[a+1], vz = position[c+2]-position[a+2]
    const x = uy*vz-uz*vy, y = uz*vx-ux*vz, z = ux*vy-uy*vx
    for (const v of [a,b,c]) { N[v] += x; N[v+1] += y; N[v+2] += z }
  }
  const normal = new Int8Array(position.length/3*4)
  for (let v = 0, o = 0; v < N.length; v += 3, o += 4) {
    const l = Math.hypot(N[v],N[v+1],N[v+2]) || 1
    for (let c = 0; c < 3; c++) normal[o+c] = Math.round(N[v+c]/l*127)
  }
  return {position,normal,color:Uint8Array.from(C,v => Math.max(0,Math.min(255,Math.round(v*255)))),surface:Float32Array.from(S),index}
}

// Where its trees stand, on the ledges and over the tops: [x, y, z, yaw,
// spread, height, study, colour, light] each.
export function wood(stacks,seed) {
  const rnd = rng(seed*31+5), out = [], solid = bodies(stacks)
  // The highest rock over a point, to keep a tree from standing inside the next stack.
  const buried = (x,y,z) => solid.some(b => {
    if (y+2 < b[1]-b[4]/2 || y > b[1]+b[4]/2-1) return false
    const dx = x-b[0], dz = z-b[2]
    if (b[7]) return Math.hypot(dx,dz) < b[7]
    const c = Math.cos(b[6]), s = Math.sin(b[6])
    return Math.abs(dx*c-dz*s) < b[3]/2 && Math.abs(dx*s+dz*c) < b[5]/2
  })
  const plant = (x,y,z,tall) => {
    if (buried(x,y,z)) return
    const w = tall/15
    out.push([x,y-.35,z,rnd()*6.28,w*(.95+rnd()*.5),tall,w*(.95+rnd()*.5),Math.floor(rnd()*16),Math.floor(rnd()*7),.78+rnd()*.3])
  }
  for (const s of stacks) s.strata.forEach((t,j) => {
    const next = t.brow ? {s:t.s1} : s.strata[j+1]
    if (t.notch) return
    const area = Math.PI*(s.R*t.s)**2, inner = next ? next.s/t.s : 0
    if (next && t.s-next.s < .035) return
    const n = Math.min(60,Math.round(area*(1-inner*inner)/(t.cap ? 26 : 24)))
    for (let k = 0; k < n; k++) {
      const a = Math.floor(rnd()*s.ring.length), p = s.ring[a], q = s.ring[(a+1)%s.ring.length], u = rnd()
      const size = Math.sqrt(inner*inner+(1-inner*inner)*rnd()), f = t.s*size*.97, g = t.brow ? (1-size)/(1-inner) : 1, dx = t.brow ? t.dx+(t.to.dx-t.dx)*g : t.dx, dz = t.brow ? t.dz+(t.to.dz-t.dz)*g : t.dz
      plant(s.x+dx+(p[0]+(q[0]-p[0])*u)*f,t.y0+(t.y1-t.y0)*g,s.z+dz+(p[1]+(q[1]-p[1])*u)*f,(t.cap ? 4.5 : 3.5)+rnd()*6)
    }
  })
  return out
}
