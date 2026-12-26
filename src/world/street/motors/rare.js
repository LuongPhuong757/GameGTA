// The five rare cars (soldier/garage.js), in simple shapes: one function a
// type, (b, lod) => all of it drawn into the batch at its true size, on its
// wheels at y = 0 and facing +z. lod 0 is close by, 3 a street away. White
// enamel takes the car's own colour. No make's badge is on any of them.
// The detailed models take the place of lods 0 and 1 once they are made
// (island/manhattan/rare.js); these stay for the distance.
import {BufferAttribute,BufferGeometry} from 'three'
import {enamel,glass,lamp,chrome,rubber,ink,wheels} from './sheet.js'

const body = enamel(0xffffff), pane = glass(0x1d2433), dark = {color:0x17181d,ao:.8}, grey = {color:0x4a4c54,kind:'zinc'}
const white = lamp(0xfff2dc,1.1), red = lamp(0xff2b38,1.3), amber = lamp(0xff8c42,.8)
const {PI,sin,cos,min,max,abs} = Math

// Between stations [z, ...measures], front first: each measure's own smooth
// curve, that never swings past the stations on either side.
function between(rows, z) {
  let k = 0
  while (k < rows.length-2 && z < rows[k+1][0]) k++
  const a = rows[k], c = rows[k+1], h = c[0]-a[0], t = max(0,min(1,(z-a[0])/h))
  const slope = (i, j) => {
    if (i === 0 || i === rows.length-1) return (c[j]-a[j])/h
    const [p,q,r] = [rows[i-1],rows[i],rows[i+1]], u = (q[j]-p[j])/(q[0]-p[0]), v = (r[j]-q[j])/(r[0]-q[0])
    return u*v <= 0 ? 0 : 2*u*v/(u+v)
  }
  return a.map((y, j) => j ? y*(2*t**3-3*t*t+1)+c[j]*(3*t*t-2*t**3)+h*(slope(k,j)*(t**3-2*t*t+t)+slope(k+1,j)*(t**3-t*t)) : z)
}
// The cuts through it: its stations, and n-1 more between each two.
const cuts = (rows, n) => rows.flatMap(([z], k) => k ? Array.from({length:n},(_,i) => rows[k-1][0]+(z-rows[k-1][0])*(i+1)/n) : [z]).map(z => between(rows,z))

// A sheet over rows of points, its light smooth within it. The rows run
// front to back, the points of each from the car's side to its middle.
function sheet(b, rows, paint) {
  for (const side of [1,-1]) {
    const pos = [], faces = [], n = rows[0].length
    rows.forEach((row, k) => row.forEach(([x,y,z], i) => {
      pos.push(side*x,y,z)
      if (!k || !i) return
      const d = k*n+i, c = d-1, e = d-n, f = e-1
      side > 0 ? faces.push(f,c,d,f,d,e) : faces.push(f,d,c,f,e,d)
    }))
    const g = new BufferGeometry()
    g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3))
    g.setIndex(faces)
    b.mesh(g,paint)
  }
}
// Shuts the end of a hull with the outline [x, y] it ends in.
function shut(b, line, z, front, paint) {
  for (let i = 1; i < line.length; i++) {
    const [[x0,y0],[x1,y1]] = [line[i-1],line[i]], q = [[-x0,y0,z],[x0,y0,z],[x1,y1,z],[-x1,y1,z]]
    b.quad(...(front ? q : [q[1],q[0],q[3],q[2]]),paint)
  }
}

// The lower body. Its stations: [z, half its width, floor, hip, half the
// deck's width, the deck's height at that edge, and in the middle]. sharp:
// pressed edges rather than round ones. Hands back how far out its side is
// at (y, z).
const outline = ([,w,lo,hip,e,ye,yc]) => [[w*.9,lo],[w*.98,lo+(hip-lo)*.28],[w,lo+(hip-lo)*.7],[w*.99,hip],[e,ye],[e*.55,yc+(ye-yc)*.35],[0,yc]]
function hull(b, rows, n, sharp) {
  const all = cuts(rows,n), lines = all.map(outline), at = (i, j) => all.map((r, k) => lines[k].slice(i,j+1).map(([x,y]) => [x,y,r[0]]))
  for (const [i,j] of sharp ? [[0,1],[1,3],[3,4],[4,6]] : [[0,4],[4,6]]) sheet(b,at(i,j),body)
  sheet(b,all.map(([z,w,lo]) => [[0,lo,z],[w*.9,lo,z]]),dark)
  shut(b,lines[0],all[0][0],true,body)
  shut(b,lines.at(-1),all.at(-1)[0],false,body)
  return (y, z) => {
    const line = outline(between(rows,z))
    for (let i = 1; i < 5; i++) if (y <= line[i][1]) { const [p,q] = [line[i-1],line[i]]; return p[0]+(q[0]-p[0])*max(0,(y-p[1])/((q[1]-p[1]) || 1)) }
    return line[4][0]
  }
}
// How high its deck is at (x, z).
function above(rows, x, z) {
  const line = outline(between(rows,z))
  for (let i = 4; i < 7; i++) if (x >= line[i][0]) { const [p,q] = [line[i-1],line[i]]; return p[1]+(q[1]-p[1])*min(1,(p[0]-x)/(p[0]-q[0])) }
}
// The cabin on it. Stations: [z, half its width and its height at the foot,
// half the roof's width, its height]; tops: what lies between each two.
function cabin(b, rows, tops, n) {
  const curve = cuts(rows,n), rail = ([z,w,y,r,h]) => [[r+(w-r)*.14,y+(h-y)*.86,z],[r*.94,h-.012,z]]
  sheet(b,curve.map(r => [[r[1],r[2],r[0]],rail(r)[0]]),pane)
  sheet(b,curve.map(rail),body)
  tops.forEach((paint, k) => sheet(b,curve.slice(k*n,k*n+n+1).map(r => [rail(r)[1],[r[3]*.5,r[4],r[0]],[0,r[4]+.008,r[0]]]),paint))
}
// A post between two side windows, at z, leaning by d.
function post(b, rows, z, w, d = 0, paint = body) {
  const lo = between(rows,z), hi = between(rows,z+d)
  for (const s of [1,-1]) {
    const x0 = s*(lo[1]+.006), x1 = s*(hi[3]+(hi[1]-hi[3])*.14+.006), y1 = hi[2]+(hi[4]-hi[2])*.87
    const q = [[x0,lo[2],z+w/2],[x0,lo[2],z-w/2],[x1,y1,z+d-w/2],[x1,y1,z+d+w/2]]
    b.quad(...(s > 0 ? q : [q[1],q[0],q[3],q[2]]),paint)
  }
}
// The wheels in their dark openings, with a lip over each if `flare`. The
// fleet's wheel print is for a radius under .4 (./paint.js).
function stand(b, side, axles, r, lod, flare = null) {
  const n = lod ? 8 : 18, R = r*1.13
  for (const z0 of axles) {
    const w = side(r*1.2,z0)
    for (const s of [1,-1]) {
      const ring = (k, d, a) => { const y = max(r*.42,r+d*sin(a)), z = z0+d*cos(a); return [s*(side(y,z)+k),y,z] }
      // The opening follows the bulge of the wing, in steps out from the hub.
      const steps = lod > 1 ? [0,1] : [0,.45,.75,1]
      for (let k = 0; k < n; k++) {
        const a = -.35+(PI+.7)*k/n, c = -.35+(PI+.7)*(k+1)/n
        for (let i = 1; i < steps.length; i++) {
          const q = [ring(.012,R*steps[i-1],a),ring(.012,R*steps[i-1],c),ring(.012,R*steps[i],c),ring(.012,R*steps[i],a)]
          b.quad(...(s > 0 ? q : [q[1],q[0],q[3],q[2]]),rubber)
        }
        if (!flare || lod > 1) continue
        const q = [ring(.05,R*.98,a),ring(.05,R*.98,c),ring(.045,R*1.13,c),ring(.045,R*1.13,a)], o = [q[3],q[2],ring(0,R*1.17,c),ring(0,R*1.17,a)]
        for (const f of [q,o]) b.quad(...(s > 0 ? [f[1],f[0],f[3],f[2]] : f),flare)
      }
    }
    wheels(b,w+(flare ? .012 : 0),z0,r,lod === 0,'rare')
  }
}
const both = draw => { draw(1); draw(-1) }
const mirrors = (b, x, y, z, paint = body) => both(s => { b.box(s*(x-.07),y-.05,z,.16,.03,.05,dark); b.box(s*x,y,z,.17,.12,.11,paint); b.box(s*x,y,z-.057,.14,.09,.005,grey) })
// A round lamp in the bodywork, facing along z.
const round = (b, x, y, z, r, depth, paint, lod) => b.rod([x,y,z],[x,y,z+depth],r,paint,lod ? 8 : 18)

// The boxy off-roader: flat glass, square wings, a spare wheel at its back.
export function g(b, lod) {
  const rows = [[2.36,.9,.44,1.02,.87,1.12,1.14],[2.24,.915,.42,1.04,.88,1.15,1.17],[1,.92,.42,1.08,.88,1.18,1.2],[-2.1,.92,.42,1.08,.88,1.18,1.2],[-2.2,.91,.46,1.06,.87,1.16,1.18]]
  const top = [[.98,.86,1.17,.82,1.19],[.72,.86,1.17,.77,1.9],[.5,.86,1.17,.765,1.945],[-2,.86,1.17,.765,1.945],[-2.17,.86,1.17,.77,1.9],[-2.19,.86,1.17,.82,1.19]]
  const side = hull(b,rows,1,true)
  cabin(b,top,[pane,body,body,body,pane],1)
  stand(b,side,[1.45,-1.4],.398,lod,dark)
  // Its spare, in a drum on the rear door.
  b.rod([0,1.06,-2.19],[0,1.06,-2.425],.39,body,lod ? 10 : 24)
  // Lamps: round ones ahead, the turn signals on top of the wings.
  both(s => {
    round(b,s*.66,.9,2.33,.135,.065,white,lod)
    b.box(s*.76,.74,-2.21,.2,.13,.03,red)
  })
  b.box(0,.9,2.375,1,.34,.03,dark)
  b.box(0,.56,2.35,1.88,.2,.17,lod > 1 ? dark : body)
  if (lod > 2) return
  b.box(0,.56,-2.2,1.86,.17,.13,body)
  for (const z of [.02,-1,-1.9]) post(b,top,z,.11)
  if (lod > 1) return
  both(s => {
    b.box(s*.66,1.2,2.02,.15,.07,.22,amber)
    b.box(s*.94,.52,.02,.16,.05,1.75,grey)
    // The rubbing strip along its flank and the outer hinges.
    b.box(s*.93,.88,-.02,.03,.06,1.9,dark)
    for (const z of [.9,-.12]) b.box(s*.925,1.02,z,.03,.09,.05,body)
    b.rod([s*.5,1.965,.35],[s*.5,1.965,-1.95],.015,dark,5)
    if (!lod) for (const z of [.22,-.8]) b.box(s*.935,1.02,z,.035,.03,.16,chrome)
  })
  mirrors(b,1.02,1.3,.78)
  b.rod([0,1.06,-2.425],[0,1.06,-2.43],.33,dark,lod ? 10 : 24)
  if (lod) return
  for (const y of [.82,.9,.98]) b.box(0,y,2.392,.96,.03,.012,chrome)
  b.box(0,.5,2.44,.9,.06,.01,dark)
}

// The rear-engined one: round wings and eyes, a back that falls in one
// line, a wing over it.
export function nine(b, lod) {
  const n = lod > 1 ? 1 : lod ? 2 : 4
  const rows = [[2.27,.56,.2,.42,.46,.48,.5],[2.17,.72,.14,.52,.58,.58,.58],[1.95,.83,.12,.62,.66,.7,.64],[1.6,.875,.12,.7,.74,.79,.7],[1.2,.895,.12,.73,.78,.83,.77],[.7,.88,.12,.74,.8,.84,.84],[0,.875,.12,.75,.82,.86,.87],[-.65,.9,.12,.78,.84,.88,.9],[-1.2,.92,.12,.8,.8,.92,.94],[-1.75,.9,.15,.78,.74,.87,.89],[-2.08,.84,.2,.7,.66,.75,.77],[-2.25,.74,.28,.6,.58,.64,.65]]
  const top = [[1,.68,.8,.6,.83],[.35,.75,.83,.56,1.17],[-.1,.77,.85,.55,1.255],[-.55,.77,.86,.54,1.225],[-1.15,.74,.88,.5,1.06],[-1.8,.64,.84,.44,.87]]
  const side = hull(b,rows,n,false)
  cabin(b,top,[pane,body,body,pane,body],n)
  stand(b,side,[1.24,-1.21],.345,lod)
  // Round eyes set back in the wings, one red line across the tail.
  both(s => b.sphere(s*.66,.63,1.93,.13,.135,.15,white,lod ? 8 : 16,lod ? 5 : 10))
  b.box(0,.7,-2.13,1.36,.05,.08,red)
  b.box(0,.3,-2.2,1.36,.16,.1,dark)
  if (lod > 2) return
  // The wing on its two arms.
  b.box(0,1.215,-2.02,1.7,.03,.3,dark)
  both(s => { b.box(s*.86,1.2,-2.02,.02,.12,.34,body); b.box(s*.45,1.04,-1.96,.03,.34,.12,dark) })
  post(b,top,-.42,.07,-.05,dark)
  if (lod > 1) return
  b.box(0,.26,2.2,1.1,.14,.16,dark)
  b.box(0,.13,2.16,1.5,.025,.3,dark)
  both(s => {
    b.box(s*.72,.3,2.02,.26,.13,.2,dark)
    b.box(s*.87,.17,0,.1,.06,1.5,dark)
    round(b,s*.1,.33,-2.24,.055,-.05,chrome,lod)
  })
  mirrors(b,.93,.94,.62)
  if (lod) return
  for (let k = 0; k < 5; k++) b.box(0,.99-.035*k,-1.3-.1*k,.72,.014,.035,dark)
  for (const s of [.26,-.26]) b.box(s,.74,1.55,.17,.012,.3,dark)
  both(s => b.box(s*.888,.66,-.22,.02,.022,.17,dark))
}

// The wedge: a low sharp nose, the glass far forward, a broad cut tail.
export function bull(b, lod) {
  const n = lod > 1 ? 1 : 2
  const rows = [[2.45,.62,.15,.27,.56,.3,.31],[2.28,.9,.12,.38,.72,.44,.41],[1.86,.97,.12,.6,.84,.67,.52],[1.45,.99,.12,.7,.87,.78,.6],[.95,.98,.12,.68,.85,.75,.7],[0,.97,.12,.7,.86,.77,.79],[-.6,1.01,.12,.75,.92,.83,.85],[-1.25,1.045,.13,.8,.96,.88,.9],[-1.95,1.03,.17,.82,.94,.9,.92],[-2.32,.99,.26,.8,.9,.88,.89],[-2.45,.94,.36,.74,.86,.83,.84]]
  const top = [[1.3,.7,.62,.62,.65],[.12,.8,.77,.54,1.085],[-.3,.82,.8,.53,1.128],[-.75,.82,.84,.5,1.1],[-2,.62,.9,.42,.93]]
  const side = hull(b,rows,n,true)
  cabin(b,top,[pane,body,body,dark],n)
  stand(b,side,[1.45,-1.25],.355,lod)
  both(s => {
    // Slanted lamps, and arrows of red behind.
    const q = [[.5,2.3],[.72,2.22],[.8,1.93],[.62,2.08]].map(([x,z]) => [s*x,above(rows,x,z)+.02,z])
    b.quad(...(s > 0 ? q : [q[1],q[0],q[3],q[2]]),white)
    b.box(s*.66,.7,-2.455,.36,.045,.03,red)
  })
  b.box(0,.46,-2.42,1.6,.26,.09,dark)
  if (lod > 2) return
  // Its back corners run forward to the doors as flying posts, over dark
  // openings that feed the engine.
  post(b,top,-.95,.34,.12)
  both(s => {
    const q = [[s*1.025,.42,-.42],[s*1.03,.42,-.86],[s*1.0,.8,-.98],[s*.965,.74,-.6]]
    b.quad(...(s > 0 ? q : [q[1],q[0],q[3],q[2]]),dark)
  })
  if (lod > 1) return
  both(s => {
    b.quad(...(s > 0 ? [[.32,.17,2.462],[.72,.17,2.42],[.74,.31,2.4],[.42,.27,2.455]] : [[-.72,.17,2.42],[-.32,.17,2.462],[-.42,.27,2.455],[-.74,.31,2.4]]),dark)
    b.box(s*.96,.15,0,.1,.06,1.7,dark)
    b.box(s*.26,.31,-2.47,.16,.1,.05,grey)
    b.box(s*.66,.6,-2.455,.03,.16,.028,red)
  })
  b.box(0,.12,2.3,1.3,.025,.28,dark)
  b.box(0,.94,-2.3,1.66,.022,.22,body)
  mirrors(b,1,.86,.72)
  if (lod) return
  for (let k = 0; k < 4; k++) b.box(0,1.105-.043*k,-.98-.23*k,.8,.022,.1,body)
  for (const x of [-.45,0,.45]) b.box(x,.26,-2.4,.018,.2,.2,dark)
}

// The very large one: a tall shining grille, upright lamps, three rows.
export function grand(b, lod) {
  const n = lod > 1 ? 1 : 2
  const rows = [[2.66,.88,.34,.98,.8,1.08,1.1],[2.52,.96,.3,1.08,.86,1.16,1.18],[1.6,1,.3,1.12,.9,1.21,1.25],[.9,1,.3,1.14,.92,1.22,1.27],[-2.35,1,.3,1.14,.92,1.22,1.25],[-2.64,.96,.36,1.1,.9,1.18,1.2]]
  const top = [[1.2,.9,1.21,.84,1.24],[.4,.92,1.21,.79,1.82],[-.1,.92,1.21,.775,1.9],[-1.7,.92,1.21,.775,1.895],[-2.4,.9,1.21,.78,1.83],[-2.6,.89,1.2,.83,1.22]]
  const side = hull(b,rows,n,true)
  cabin(b,top,[pane,body,body,body,pane],n)
  stand(b,side,[1.62,-1.45],.398,lod)
  b.box(0,.84,2.655,1.16,.52,.04,dark)
  both(s => {
    b.box(s*.76,.8,2.64,.09,.56,.05,white)
    b.box(s*.88,1.3,-2.56,.07,.82,.1,red)
  })
  if (lod > 2) return
  b.box(0,.42,2.62,1.6,.14,.12,grey)
  b.box(0,.46,-2.64,1.8,.16,.08,dark)
  for (const z of [.12,-.95,-1.85]) post(b,top,z,.1,0,z < -1 ? body : dark)
  if (lod > 1) return
  // The grille's bright frame and bars.
  for (const y of [.57,1.11]) b.box(0,y,2.67,1.2,.035,.04,chrome)
  both(s => {
    b.box(s*.59,.84,2.67,.035,.56,.04,chrome)
    b.box(s*.98,.36,.05,.14,.05,2.1,grey)
    b.rod([s*.66,1.935,.1],[s*.66,1.935,-2.1],.018,chrome,5)
    b.box(s*.935,1.2,-.7,.02,.025,3.2,chrome)
  })
  mirrors(b,1.02,1.36,.86)
  if (lod) return
  for (let k = 0; k < 6; k++) b.box(0,.65+.075*k,2.68,1.13,.016,.02,chrome)
  both(s => { for (const z of [.3,-.8]) b.box(s*1.004,1.05,z,.02,.03,.2,chrome) })
}

// The long saloon: a tall grille of upright bars, a roof in one low curve,
// bright lines from end to end.
export function saloon(b, lod) {
  const n = lod > 1 ? 1 : lod ? 2 : 3
  const rows = [[2.72,.66,.24,.6,.55,.72,.74],[2.55,.84,.18,.72,.72,.84,.87],[2,.93,.17,.84,.78,.95,.98],[1.1,.95,.17,.88,.8,1.0,1.04],[-1.6,.95,.17,.92,.82,1.02,1.05],[-2.35,.92,.2,.9,.78,.98,1.02],[-2.65,.84,.26,.86,.72,.95,.98],[-2.72,.8,.36,.8,.7,.88,.9]]
  const top = [[1.15,.78,.99,.72,1.03],[.35,.82,1,.6,1.42],[-.25,.83,1.01,.59,1.505],[-1,.82,1.01,.58,1.46],[-2.05,.72,1.01,.62,1.06]]
  const side = hull(b,rows,n,false)
  cabin(b,top,[pane,dark,body,pane],n)
  stand(b,side,[1.84,-1.51],.353,lod)
  b.box(0,.62,2.68,.98,.4,.09,dark)
  both(s => { b.box(s*.68,.72,2.52,.28,.12,.14,white); b.box(s*.62,.82,-2.68,.36,.09,.09,red) })
  if (lod > 2) return
  b.box(0,.87,-2.7,1.5,.03,.05,chrome)
  b.box(0,.28,-2.7,1.5,.14,.08,dark)
  for (const z of [-.3,-1.45]) post(b,top,z,.07,0,z < -1 ? body : chrome)
  if (lod > 1) return
  // The grille's bright frame, and the line along its sills.
  for (const y of [.42,.82]) b.box(0,y,2.73,1,.03,.02,chrome)
  both(s => {
    b.box(s*.49,.62,2.73,.03,.42,.02,chrome)
    b.box(s*.955,.3,.15,.02,.025,2.3,chrome)
    b.box(s*.62,.3,2.62,.4,.16,.1,dark)
  })
  mirrors(b,.98,1.08,.88)
  if (lod) return
  for (let k = -8; k <= 8; k++) b.box(.054*k,.62,2.735,.012,.38,.012,chrome)
  both(s => { for (const z of [.35,-.95]) b.box(s*.962,.86,z,.02,.025,.22,chrome) })
}

export const rare = {g,nine,bull,saloon,grand}
