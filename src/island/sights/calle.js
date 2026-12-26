// Venice as a place to fight in: the straight way through its eastern
// islands, cut between the houses (lagoon.js, LANES) and hung with lanterns
// and red banners; doors across the alleys that lead nowhere; stone stairs
// out of the water; and on the squares the stalls, planters, kiosks and
// statues to stand behind, never more than a dozen metres apart. All in
// (u, v) metres from the lagoon's corner. Worker-safe.
import {real,dyed} from '../real/layers.js'
import {STREET,WATER} from '../water/kit.js'
import {X0,Z0,BROAD,WAY,CROSSINGS,bend,plan} from './lagoon.js'
import {iron} from './kit.js'

const stone = dyed('marble',0xeee5d2,{glow:-.3}), worn = dyed('marble',0xcfc4ae,{glow:-.2}), wet = real('ashlar',{color:0x5d6a55,kind:'stone'},0x6a7a60)
const wood = real('beam',{color:0x5a3a24,kind:'wood'},0x8a7660), plank = real('wood',{color:0x7a5334,kind:'wood'},0x8c7258), hedge = {color:0x3f6a34,kind:'leaf'}, green = dyed('green',0x2f5a48,{kind:'wood'}), bronze = {color:0x4f7a68,kind:'zinc'}
const red = {color:0xb52a30,kind:'paint'}, cream = {color:0xf0e6d0,kind:'paint'}, gold = {color:0xe2b040,kind:'iron',glow:-.8}, warm = {color:0xffc27a,kind:'light',glow:-1.5}
const fruit = [0xd8622c,0xc8342c,0xe0b23a,0x6f9a3c].map(color => ({color,kind:'ceramic'}))

// What stands on the squares: [kind, u, v, 1 when it lies along v].
const SQUARES = [
  // The first square, by its well.
  ['kiosk',340.6,45],['planter',363,46.4],['stall',363.6,55.4,1],['planter',341,54,1],['stall',341,64.4],['planter',364.6,63],
  // The Rialto's market, on both banks.
  ['stall',330.5,150.6],['planter',337.5,158,1],['stall',331.5,166.4],['stall',344.6,152.4,1],['planter',346,163,1],['kiosk',352.4,147.4],['planter',358,141.4],['stall',363.4,137.6],['planter',384,140,1],['statue',383.4,160],['planter',362,167.4],
  ['stall',255.6,150.4],['planter',248,157.6,1],['stall',252.8,162.2],['kiosk',240.6,150.4],['planter',235,156.4,1],
  // The square between.
  ['planter',352.8,228,1],['stall',364.6,226],['kiosk',382.6,229],['planter',365.6,235.4,1],['stall',381.6,241.6,1],['planter',357.6,242],
  // St Mark's: a row of cover across it at each third, the ways through
  // the two rows never in line.
  ['planter',340,378.6,1],['kiosk',340,386.4],['stall',340,394.6,1],['statue',340,405.4],['planter',340,412.4,1],['stall',340,420.6,1],
  ['planter',290,376.4,1],['stall',290,383.4,1],['kiosk',290,394],['statue',290,401.4],['stall',290,412,1],['planter',290,419,1],
  ['planter',356.6,379.4],['statue',352,389],['stall',351,399.6,1],['planter',361,407.6],['stall',350.6,415.4],['planter',362.6,419.4,1],
  ['planter',278.6,380.4],['statue',274.6,391.6],['stall',279.4,402.6,1],['planter',270,409.4],['kiosk',276,418.4],['stall',262,383.4,1],['planter',259,396.4],['stall',255,408.6,1],['planter',248,388,1],['planter',246.6,416.4],['stall',244.4,402.4,1],
  // The quay north of it, the canal's bank west, and the south quay with the
  // small square: the ways round.
  ['planter',357,344.6],['stall',345,350.6],['planter',331,343.4],['kiosk',318,350],['planter',305,343.6],['stall',292,350.4],['planter',281,343],['stall',265,350.4],['planter',252,344],['kiosk',238.4,350],
  ['planter',222,362,1],['stall',214.6,376,1],['planter',212,390,1],['statue',213,403],['stall',213.6,416,1],['planter',218,430,1],['kiosk',226,443],
  ['stall',242,450.6],['planter',256,458],['stall',270,449.6],['planter',283,460],['stall',242,467],['planter',269,470],['stall',296,470],['planter',324,471],['statue',297,452],['planter',310,461],['stall',324,450.6],['planter',338,459],['planter',350.6,451,1],['planter',368.6,451,1],['stall',353.4,462.6],['planter',369,463,1],
  // Before the church where Lâm hides.
  ['planter',320.4,512,1],['stall',322,521,1],['statue',357.6,517.4],['planter',352.6,527],['stall',327.4,533]
]
// How large each is: [across, deep, high].
const SIZE = {planter:[3.4,1,1.12],stall:[3.4,1.3,1.1],kiosk:[2.5,2.5,2.7],statue:[2.1,2.1,1.75]}

function planter(b,k) {
  b.box(0,.34,0,3.4,.68,1,worn); b.box(0,.7,0,3.56,.1,1.16,stone); b.box(0,.05,0,3.56,.1,1.16,stone)
  b.box(0,.86,0,3.1,.34,.72,hedge); for (let i = 0; i < 3; i++) b.sphere(-1.05+i*1.05,1+(i*k)%3*.04,(i%2-.5)*.1,.6,.3,.4,hedge,7,4)
  for (let i = 0; i < 4; i++) b.sphere(-1.3+i*.85,1.2+(i*(k+1))%3*.05,((i+k)%3-1)*.22,.1,.1,.1,fruit[(i+k)%3],4,3)
}
function stall(b,k) {
  b.box(0,.5,0,3.3,1,1.16,plank); b.box(0,1.04,0,3.5,.09,1.36,wood); b.box(0,.84,0,3.36,.08,1.22,wood)
  for (const x of [-1.62,1.62]) for (const z of [-.6,.6]) b.box(x,1.25,z,.09,2.5,.09,wood)
  // Its awning, striped, and what it sells.
  for (let i = 0; i < 6; i++) { const x0 = -1.9+i*.6333, x1 = x0+.6333, s = i%2 ? cream : [red,{color:0x2f5a8a,kind:'paint'},{color:0x3a6b4a,kind:'paint'}][k%3]
    for (const q of [1,-1]) { const A = [x0,2.45,q*1.05], B = [x1,2.45,q*1.05], C = [x1,2.85,0], D = [x0,2.85,0], E = [x0,2.24,q*1.06], F = [x1,2.24,q*1.06]; for (const f of [[A,B,C,D],[E,F,B,A]]) { b.quad(...f,s); b.quad(...f.slice().reverse(),s) } } }
  for (let i = 0; i < 3; i++) { const x = -1.1+i*1.1; b.box(x,1.14,0,.9,.14,.86,plank); for (let j = 0; j < 3; j++) b.sphere(x+(j%3-1)*.2,1.24,(j%2-.5)*.36+(j%3-1)*.1,.17,.14,.19,fruit[(i+k)%4],4,3) }
}
function kiosk(b,k) {
  b.rod([0,0,0],[0,.24,0],1.42,worn,8); b.rod([0,.24,0],[0,2.5,0],1.22,green,8); b.rod([0,2.5,0],[0,2.66,0],1.6,wood,8); b.rod([0,2.66,0],[0,3.5,0],1.5,bronze,8,.16); b.sphere(0,3.62,0,.16,.22,.16,gold,6,5)
  for (let i = 0; i < 4; i++) { const a = Math.PI/8+i*Math.PI/2+(k%2)*Math.PI/4; b.push(Math.sin(a)*1.13,0,Math.cos(a)*1.13,a); b.box(0,1.72,.02,.72,.8,.06,warm); b.box(0,1.26,.12,.84,.07,.3,wood); for (let j = 0; j < 3; j++) b.box(-.24+j*.24,.78,.03,.2,.66,.04,[cream,red,cream][j]); b.pop() }
}
function statue(b,k) {
  b.box(0,.14,0,2.3,.28,2.3,worn); b.box(0,.92,0,1.7,1.3,1.7,stone); b.box(0,1.64,0,2,.18,2,worn); b.box(0,.95,.87,1.1,.7,.05,bronze)
  // A man in a long cloak, his arm out or on his book.
  b.rod([0,1.72,0],[0,2.9,0],.52,bronze,9,.3); b.rod([0,2.85,0],[0,3.55,0],.36,bronze,9,.27); b.sphere(0,3.86,0,.19,.25,.2,bronze,8,6); b.box(0,4.04,0,.52,.06,.52,bronze); b.box(0,4.12,0,.3,.14,.3,bronze)
  b.rod([.3,3.42,0],k%2 ? [.95,3.3,.45] : [.42,2.85,.42],.1,bronze,6); b.rod([-.3,3.42,0],[-.42,2.85,.3],.1,bronze,6); if (k%2 === 0) b.box(.2,2.86,.5,.42,.3,.1,bronze)
}
const DRAW = {planter,stall,kiosk,statue}

// The alleys that end behind a house, told by the houses themselves: gaps
// between two of the same row. [u, v of the mouth, which way it opens].
export function blind() {
  const rows = new Map(), out = []
  for (const h of plan().houses) if (h.u > 300 && h.u < 434 && h.v > 0 && h.v < 640) { const key = Math.round(h.v); rows.has(key) ? rows.get(key).push(h) : rows.set(key,[h]) }
  for (const row of rows.values()) {
    row.sort((a,b) => a.u-b.u)
    for (let i = 0; i+1 < row.length; i++) { const a = row[i], b = row[i+1], u0 = a.u+a.w/2, u1 = b.u-b.w/2; if (u1-u0 > 2 && u1-u0 < 3.6 && Math.abs(a.d-b.d) < .1) out.push({u:(u0+u1)/2,w:u1-u0,v:a.v+(a.yaw ? -1 : 1)*(a.d/2-.5),yaw:a.yaw}) }
  }
  return out
}

// Where the stairs go down: along each side canal some 25 m apart on both
// banks, clear of the bridges; on the Grand Canal between two palaces.
// [u, v of the bank, the way the bank runs, which side the water is].
export function stairs(cells, bridges) {
  const {palaces} = plan(), inPalace = (u,v,r = .5) => palaces.some(p => { const c = Math.cos(p.yaw), q = Math.sin(p.yaw), x = (u-p.u)*c-(v-p.v)*q, z = (u-p.u)*q+(v-p.v)*c; return Math.abs(x) < p.w/2+r && Math.abs(z) < p.d/2+r })
  const out = [], free = (u,v) => ![-4,0,4].some(o => inPalace(u+o,v,1.2)) && !bridges.some(([a,c,w]) => { const n = Math.max(1,Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/2)); for (let i = 0; i <= n; i++) if (Math.hypot(a[0]+(c[0]-a[0])*i/n-u,(a[1]+(c[1]-a[1])*i/n-v)*2) < w/2+4.4) return true; return false })
  for (const c of cells) for (const [v,s] of [[c.v0,-1],[c.v1,1]]) {
    const a = c.left(v)+7, z = c.right(v)-7, n = Math.max(1,Math.round((z-a)/25))
    for (let i = 0; i < n; i++) for (const o of [0,5,-5,9,-9]) { const u = a+(z-a)*(i+.5)/n+o; if (u > a && u < z && free(u,v)) { out.push({u,v,yaw:Math.PI/2,side:s}); break } }
  }
  // On the Grand Canal wherever the palaces leave a way in between them,
  // told by walking along the bank.
  for (const s of [-1,1]) {
    const shut = v => { for (const o of [1,3,6]) if (inPalace(bend(v)+s*(BROAD+o),v)) return true; return !cells.some(c => v > c.v0+4.4 && v < c.v1-4.4 && Math.abs(c[s < 0 ? 'right' : 'left'](v)-bend(v)-s*BROAD) < .1) }
    let last = -99
    for (let v = 12; v < 620; v += .5) if (v-last > 14 && !shut(v-.7) && !shut(v) && !shut(v+.7)) {
      // Its head at the opening, going down whichever way is clear.
      const u = bend(v)+s*BROAD
      if (!bridges.some(([a,c,w]) => Math.abs((a[1]+c[1])/2-v) < w/2+7 && u > Math.min(a[0],c[0])-2 && u < Math.max(a[0],c[0])+2)) { const a = Math.atan2(bend(v+6)-bend(v),6); out.push({u:u+2.6*Math.sin(a),v:v+2.6*Math.cos(a),yaw:a,side:-s,canal:true}); last = v }
    }
  }
  return out
}

const LONG = 5.2, WIDE = 1.9, DEEP = STREET-WATER+1.15
function stair(S, {u,v,yaw,side,canal}) {
  // Down along the bank: `across` out over the water, whichever way it is.
  const c = Math.cos(yaw), s = Math.sin(yaw), way = canal ? side : side*Math.sign(Math.round(-s) || 1)
  S.at(X0+u,STREET,Z0+v,yaw,S => {
    // The great canal's bank bends: the flight stands off it there.
    const b = S.near, off = canal ? .6 : 0, x = way*(WIDE/2+off), n = 9, z0 = -2.95
    S.mass(x-way*off/2,-1,z0+.4,WIDE+off,1.02,1.4,stone,{tag:'pier'})
    S.ramp(S.world(x,.02,z0+1),S.world(x,-DEEP,z0+1+LONG),WIDE,.5)
    // Tread and riser by turns, and one side wall under them all.
    const l = x-WIDE/2, r = x+WIDE/2, top = i => -DEEP*(i+.5)/n+.05, at = i => z0+1+LONG*i/n
    for (let i = 0; i < n; i++) {
      const y = top(i), z = at(i), q = at(i+1), style = y < WATER-STREET+.5 ? wet : i%2 ? stone : worn, up = i ? top(i-1) : .02
      b.quad([l,y,z],[l,y,q],[r,y,q],[r,y,z],style); b.quad([l,y,z],[r,y,z],[r,up,z],[l,up,z],style)
      const o = way > 0 ? r : l; way > 0 ? b.quad([o,-DEEP-.6,q],[o,-DEEP-.6,z],[o,y,z],[o,y,q],style) : b.quad([o,-DEEP-.6,z],[o,-DEEP-.6,q],[o,y,q],[o,y,z],style)
    }
    // A ring post at its head, to know it by from the water.
    b.rod([x+way*(WIDE/2-.16),0,z0],[x+way*(WIDE/2-.16),1.5,z0],.09,iron,5); b.box(x+way*(WIDE/2-.16),1.66,z0,.22,.32,.22,warm); S.bulb(x+way*(WIDE/2-.16),1.66,z0,.16,0xffc07a,.8)
  })
}

// Lanterns and red banners in turn on both sides of the way, a pole each.
export function poles() {
  const out = []
  let k = 0
  for (const {from:[u0,v0],to:[u1,v1],half} of WAY) {
    const l = Math.hypot(u1-u0,v1-v0), n = Math.max(1,Math.round(l/11)), du = (u1-u0)/l, dv = (v1-v0)/l
    for (let i = 0; i < n; i++) { const t = l*(i+.5)/n, s = k++%2 ? 1 : -1; out.push({u:u0+du*t-dv*s*half,v:v0+dv*t+du*s*half,yaw:Math.atan2(dv*s,-du*s),k}) }
  }
  return out
}

export function calle(S, cells) {
  const b = S.near
  SQUARES.forEach(([kind,u,v,along],k) => S.at(X0+u,STREET,Z0+v,along ? Math.PI/2 : 0,S => {
    const [w,d,h] = SIZE[kind]
    DRAW[kind](S.near,k); S.mass(0,0,0,w,h,d,null)
    if (kind === 'statue') S.mass(0,h,0,.9,2.3,.9,null)
    if (kind === 'kiosk') S.bulb(0,1.8,1.4,.3,0xffc07a,.8)
  }))
  for (const g of blind()) S.at(X0+g.u,STREET,Z0+g.v,g.yaw,S => {
    S.mass(0,0,0,g.w+.1,3.1,.3,wood); S.near.box(0,3.2,0,g.w+.1,.24,.5,worn)
    for (const s of [1,-1]) { S.near.box(s*g.w*.24,1.45,.17,g.w*.42,2.7,.06,green); for (const y of [.7,2.2]) S.near.box(s*g.w*.24,y,.22,g.w*.4,.1,.04,iron) }
  })
  for (const s of stairs(cells,CROSSINGS)) stair(S,s)
  // A pole: an arm over the way with its banner, and a lantern at its end.
  for (const p of poles()) S.at(X0+p.u,STREET,Z0+p.v,p.yaw,S => {
    b.rod([0,0,0],[0,.4,0],.16,iron,8,.1); b.rod([0,.4,0],[0,3.9,0],.055,iron,6); b.sphere(0,3.98,0,.1,.12,.1,gold,6,4); b.box(0,3.7,.5,.05,.05,1.05,iron)
    for (const s of [1,-1]) { const A = [s*.012,3.66,.1], B = [s*.012,3.66,.8], C = [s*.012,1.95,.8], D = [s*.012,1.95,.1], E = [s*.012,1.6,.45]; for (const q of s > 0 ? [[D,C,B,A]] : [[A,B,C,D]]) { b.quad(...q,red); b.quad(...q.slice().reverse(),red) } b.tri(D,E,C,red); b.tri(C,E,D,red) }
    b.box(0,2.85,.45,.05,.42,.42,gold); b.box(0,3.42,1,.24,.36,.24,warm); b.box(0,3.63,1,.32,.06,.32,iron); b.box(0,3.22,1,.28,.05,.28,iron)
    S.bulb(0,3.42,1,.22,0xffb066,1)
  })
}
