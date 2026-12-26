// Hallstatt: pastel and timber houses packed gable by gable on a strip of
// shore between a dark lake and the Dachstein's walls; the slender spire of
// the lake church, the old church over it on its terrace, a market square,
// boathouses with their flat boats, a waterfall, and a lookout on the rock.
import {Batch,rng} from '../../world/batch.js'
import {Site,TRIM} from './kit.js'
import {real,dyed} from '../real/layers.js'
import {copse} from '../halong/scenery.js'
import {fir} from './firs.js'
import {STREET,WATER,LAKE,shore,FALLS,LEDGES} from './layout.js'

const cobble = real('cobble',{color:0x968e82,kind:'stone',glow:-.2},0x8a8782), quay = real('ashlar',{color:0x77736c,kind:'stone'},0x7c7c7c), coping = dyed('slabs',0xaaa396,{kind:'stone'}), rubble = real('stone',{color:0x837d73,kind:'stone'},0x9a9894)
const grass = real('turf',{color:0x4d6b30,kind:'leaf',glow:-.08},0x868c7c), white = dyed('plaster',0xf1ebdf,{kind:'plain'}), iron = {color:0x2b2f33,kind:'iron'}
const timber = [0x5e3f27,0x6e4a2c,0x7d5836,0x4d3524,0x8a6640].map(color => dyed('wood',color,{kind:'wood',glow:-.16}))
const pastel = [0xf0e2c0,0xe8c98e,0xe6b48e,0xd9d6c4,0xf3ecdc,0xc9d4b4,0xe9d27c,0xdca58c,0xcfd8da].map((color,i) => dyed(['stucco','plaster','worn'][i%3],color,{kind:'plain',glow:-.25}))
const slate = [0x5b534e,0x6b5848,0x554b48,0x765e4a,0x63605a].map(color => dyed('roof',color,{kind:'wood'}))
const shutters = [0x35573f,0x6d2f26,0x3b4f63,0x5b3d27,0x7b6a3a].map(color => dyed('green',color,{kind:'wood'}))
const blooms = [0xc92f3c,0xe2557a,0xf0a63a,0xd8d0e8].map(color => ({color,kind:'leaf'})), leaf = {color:0x3f6b30,kind:'leaf'}
const pane = k => ({color:k%5 ? 0xffc87c : 0x3a4650,kind:'glass',glow:k%5 ? -1.15-.2*(k%3) : 0})
const lamp = {color:0xffc57a,kind:'light',glow:-1.6}

// A window on the wall at depth v (+z out), or on a side wall.
function windowed(b,u,y,v,w,h,k,shut,box) {
  const plate = (x,Y,z,a,c,style) => b.quad([x-a/2,Y-c/2,z],[x+a/2,Y-c/2,z],[x+a/2,Y+c/2,z],[x-a/2,Y+c/2,z],style)
  plate(u,y,v+.05,w+.28,h+.28,white); plate(u,y,v+.07,w,h,pane(k))
  plate(u,y,v+.09,.08,h,white); plate(u,y+h*.14,v+.09,w,.08,white)
  if (shut) for (const s of [1,-1]) plate(u+s*(w*.78+.13),y,v+.08,w*.5,h+.12,shut)
  if (box) { b.box(u,y-h/2+.03,v+.28,w+.15,.36,.42,box); b.box(u,y-h/2-.16,v+.28,w+.2,.24,.4,TRIM) }
}

// A house: w across its gable, d deep, `floors` storeys.
function house(S,rnd,w,d,floors,{base = 4,boat = false} = {}) {
  const pick = a => a[Math.floor(rnd()*a.length)], storey = 2.95, h = floors*storey+.4, rise = w*(.44+rnd()*.14)
  const wall = pick(pastel), wood = pick(timber), roof = pick(slate), shut = pick(shutters), bloom = pick(blooms), b = S.near
  const split = rnd() < .62 ? Math.max(1,floors-1-Math.floor(rnd()*2)) : floors, low = split*storey+.2
  S.mass(0,-base,0,w,base+h,d,null)
  S.mass(0,-base,0,w+.2,base+.55,d+.2,rubble,{solid:false})
  S.mass(0,.5,0,w,low-.5,d,wall,{solid:false})
  if (split < floors) S.mass(0,low,0,w+.24,h-low,d+.24,wood,{solid:false})
  S.gable(w,d,h,rise,roof,split < floors ? wood : wall)
  const n = Math.max(2,Math.round(w/3)), m = Math.max(2,Math.round(d/3.4))
  let k = Math.floor(rnd()*40)
  for (let f = 0; f < floors; f++) {
    const y = f*storey+1.85, out = f >= split ? .12 : 0
    for (let i = 0; i < n; i++) {
      const u = ((i+.5)/n-.5)*w
      if (f === 0 && i === (n>>1)) {
        b.box(u,1.3,d/2+.05,1.35,2.5,.14,TRIM); b.box(u,1.25,d/2+.1,1.1,2.3,.12,shut); b.box(u,.25,d/2+.7,1.9,.5,1.3,rubble)
        b.box(u,2.9,d/2+.55,1.9,.12,1.2,roof)
      } else windowed(b,u,y,d/2+out,1,1.35,k++,shut,f && rnd() < .7 ? bloom : null)
    }
    for (const s of [1,-1]) {
      b.push(s*(w/2+out),0,0,s*Math.PI/2)
      for (let i = 0; i < m; i++) windowed(b,((i+.5)/m-.5)*d,y,0,.95,1.3,k++,shut,null)
      b.pop()
    }
  }
  // In the gable: a window or two, and under them a carved balcony.
  windowed(b,0,h+rise*.28,d/2+(split < floors ? .02 : 0),1.1,1.3,k++,null,null)
  if (rnd() < .72 && floors > 2) {
    const y = (floors-1)*storey+.45
    S.mass(0,y,d/2+.75,w*.92,.16,1.5,wood,{far:false})
    b.box(0,y+1.05,d/2+1.45,w*.92,.12,.12,TRIM); b.box(0,y+.6,d/2+1.45,w*.92,.6,.06,wood)
    for (let i = 0; i <= 6; i++) b.box((i/6-.5)*w*.9,y+.6,d/2+1.45,.1,.95,.1,TRIM)
    b.box(0,y+1.1,d/2+1.62,w*.88,.32,.3,bloom); b.box(0,y+.92,d/2+1.64,w*.88,.18,.26,leaf)
  }
  // A chimney, through the side of the roof.
  const s = rnd() < .5 ? 1 : -1, cy = h+rise*.42
  S.mass(s*w*.24,cy,-d*.2,.9,rise*.58+1,.9,white,{far:false}); b.box(s*w*.24,cy+rise*.58+1.1,-d*.2,1.15,.2,1.15,rubble)
  if (rnd() < .4 && w > 8) {
    // A dormer each side.
    for (const q of [1,-1]) { b.push(q*w*.27,h+rise*.4,d*.12,q*Math.PI/2); b.box(0,.5,.2,1.6,1.7,2.2,wood); windowed(b,0,.55,1.3,.8,1,k++,null,null); b.quad([-1.1,1.25,1.6],[1.1,1.25,1.6],[1.1,1.9,-1.4],[-1.1,1.9,-1.4],roof); b.pop() }
  }
  const [x,y,z] = S.world(0,3.1,d/2+.5)
  S.lamps.bulb([x,y,z],.24,0xffb866,.9)
}

// The lake church: a nave, and a tower drawn out to a needle.
function lakeChurch(S) {
  const pale = dyed('stucco',0xf0e4c8,{kind:'plain',glow:-.5}), roof = dyed('roof',0x56565a,{kind:'wood'}), copper = {color:0x4a5750,kind:'zinc'}, trim = dyed('ashlar',0xb8a27e,{kind:'stone'}), b = S.near
  S.mass(0,-4,-11,12.5,14,25,pale); S.gable(12.5,25,10,8.4,roof,pale,{v:-11})
  for (const s of [1,-1]) for (let i = 0; i < 5; i++) {
    b.push(s*6.25,0,-11+(i-2)*4.6,s*Math.PI/2)
    b.box(0,5.4,.04,1.7,5.4,.12,trim); b.box(0,5.3,.1,1.25,4.9,.1,{color:0xffb45e,kind:'glass',glow:-1.3}); b.tri([-.85,8,.12],[.85,8,.12],[0,9.1,.12],trim)
    b.box(2.3,4,.45,.7,8,.9,pale)
    b.pop()
  }
  S.mass(0,-4,4,6.4,29,6.4,pale)
  for (const y of [8,16,24.6]) b.box(0,y,4,6.9,.4,6.9,trim)
  for (let k = 0; k < 4; k++) {
    b.push(0,0,4,k*Math.PI/2)
    b.rod([0,21.4,3.2],[0,21.4,3.34],1.35,white,18); b.box(.02,21.8,3.4,.12,.95,.05,iron); b.box(.3,21.4,3.4,.7,.12,.05,iron)
    b.box(0,17.9,3.22,1.3,2.3,.1,{color:0x2a2420,kind:'wood'}); b.box(0,12,3.22,.8,1.8,.1,pane(1))
    // A steep little gable on every side, under the spire.
    b.tri([-3.3,25,3.3],[3.3,25,3.3],[0,30.4,3.3],pale); b.quad([3.45,24.8,3.5],[0,30.8,3.5],[0,30.8,0],[3.45,26.6,0],copper); b.quad([0,30.8,3.5],[-3.45,24.8,3.5],[-3.45,26.6,0],[0,30.8,0],copper)
    b.pop()
  }
  S.drum(0,25,4,12,2.7,copper,{top:1.45,sides:8}); S.drum(0,37,4,20,1.45,copper,{top:.1,sides:8})
  b.sphere(0,57.3,4,.35,.35,.35,{color:0xe0b34a,kind:'iron',glow:-.4},8,5); b.box(0,58.7,4,.12,2.2,.12,iron); b.box(0,59,4,1,.12,.12,iron)
  b.box(0,1.7,7.24,2.2,3.4,.16,{color:0x5a3a22,kind:'wood'}); b.tri([-1.4,3.4,7.3],[1.4,3.4,7.3],[0,5,7.3],trim)
  for (const y of [18,33,45]) { const [x,Y,z] = S.world(0,y,7.8); S.lamps.bulb([x,Y,z],.5,0xffd08a,.8) }
}
// The old church on the terrace: broad, with a hipped tower.
function hillChurch(S) {
  const pale = dyed('plaster',0xf2ebdb,{kind:'plain',glow:-.4}), roof = dyed('roof',0x6a5240,{kind:'wood'}), b = S.near
  S.mass(0,-6,-9,13,15,24,pale); S.gable(13,24,9,9,roof,pale,{v:-9})
  S.mass(-4,-6,7,7.4,26,7.4,pale)
  for (const B of [S.near,S.far]) for (const [y0,y1,r0,r1] of [[20,23,5.6,4.2],[23,31,4.2,.3]]) B.rod([-4,y0,7],[-4,y1,7],r0,roof,8,r1)
  S.drum(-4,20,7,10,2.6,null)
  for (let k = 0; k < 4; k++) { b.push(-4,0,7,k*Math.PI/2); b.box(0,16,3.75,1.5,2.6,.12,{color:0x2a2420,kind:'wood'}); b.rod([0,12,3.7],[0,12,3.84],1.1,white,16); b.box(0,12.3,3.9,.1,.8,.05,iron); b.pop() }
  for (const s of [1,-1]) for (let i = 0; i < 4; i++) { b.push(s*6.5,0,-9+(i-1.5)*5,s*Math.PI/2); b.box(0,4.6,.08,1.3,4,.12,{color:0xffbe6c,kind:'glass',glow:-1.2}); b.pop() }
}

function boathouse(S,rnd) {
  const wood = timber[Math.floor(rnd()*3)], b = S.near
  S.mass(0,-3.6,0,6,7.4,9,wood); S.gable(6,9,3.8,2.9,slate[Math.floor(rnd()*5)],wood)
  b.box(0,-.4,4.55,4.4,4.6,.1,{color:0x17130f,kind:'wood'})
  for (const s of [1,-1]) b.box(s*2.6,.5,4.7,.3,6,.3,TRIM)
}
// A Plätte: the lake's flat boat, its bow lifted.
function flatboat(b,c) {
  const hull = dyed('wood',c,{kind:'wood'})
  for (const s of [1,-1]) b.beam([s*.75,.35,-3],[s*.7,.38,2.4],.1,.55,hull)
  b.box(0,.14,-.3,1.5,.12,5.6,hull); b.quad([-.75,.12,2.4],[.75,.12,2.4],[.5,1,4.2],[-.5,1,4.2],hull); b.quad([.75,.1,2.4],[-.75,.1,2.4],[-.5,.96,4.2],[.5,.96,4.2],hull)
  b.box(0,.5,-1.6,1.4,.08,.4,TRIM); b.box(0,.5,.6,1.4,.08,.4,TRIM)
}
const swan = b => { const w = {color:0xfbfaf6,kind:'ceramic'}; b.sphere(0,.25,0,.36,.3,.62,w,8,5); b.rod([0,.35,.5],[0,1,.72],.09,w,5,.07); b.sphere(0,1.05,.8,.1,.1,.17,w,6,4); b.rod([0,1.03,.93],[0,1,1.1],.04,{color:0xe07a22,kind:'paint'},4,.01) }

export function hallstatt({plain = false} = {}) {
  const S = new Site(plain), rnd = rng(1846), {near,far} = S, step = 10, {z0,z1,back} = LAKE
  // Its limes are the city's own trees (../dress/grove.js).
  const trees = [], lime = (x,z,tall) => trees.push([x,STREET,z,rnd()*6.28,tall/12,tall,tall/12,Math.floor(rnd()*16),23,.95+rnd()*.12])
  // The strip itself, its quay wall and rail, and the terraces behind.
  for (let z = z0; z < z1; z += step) {
    const a = shore(z), c = shore(z+step), m = (a+c)/2
    S.box.plain((m+back)/2,(STREET+WATER-3)/2,z+step/2,back-m,STREET-WATER+3,step+.1,{tag:'pier'})
    for (const b of [near,far]) {
      b.quad([a,STREET,z],[a,STREET,z+step],[back,STREET,z+step],[back,STREET,z],cobble)
      b.quad([a,WATER-3,z],[c,WATER-3,z+step],[c,STREET,z+step],[a,STREET,z],quay)
      b.quad([a,STREET,z],[c,STREET,z+step],[c+.01,STREET,z+step],[a+.01,STREET,z],coping)
    }
    near.beam([a+.3,STREET+.15,z],[c+.3,STREET+.15,z+step],.7,.3,coping,[0,1,0])
    near.beam([a+.3,STREET+1.2,z],[c+.3,STREET+1.2,z+step],.07,.07,iron); near.beam([a+.3,STREET+.75,z],[c+.3,STREET+.75,z+step],.04,.04,iron)
    for (const t of [0,.5]) near.rod([a+(c-a)*t+.3,STREET,z+step*t],[a+(c-a)*t+.3,STREET+1.25,z+step*t],.04,iron,4)
    if ((z-z0)%30 === 0) {
      const x = a+1.6
      near.rod([x,STREET,z],[x,STREET+3.6,z],.09,iron,6,.06); near.box(x,STREET+3.9,z,.42,.6,.42,lamp); near.rod([x,STREET+4.2,z],[x,STREET+4.6,z],.36,iron,4,.04)
      S.lamps.bulb([x,STREET+3.9,z],.42,0xffb866,1)
    }
  }
  // The strip's two ends.
  for (const b of [near,far]) for (const [z,s] of [[z0,-1],[z1,1]]) {
    const A = [shore(z),WATER-3,z], B = [back,WATER-3,z], C = [back,STREET,z], D = [shore(z),STREET,z]
    s > 0 ? b.quad(A,B,C,D,quay) : b.quad(B,A,D,C,quay)
  }
  // Two terraces up the slope, walled and green.
  const banks = [[11012,8.5,11050],[11050,17,11150]]
  for (const [x0,h,x1] of banks) for (let z = z0+30; z < z1-20; z += 40) S.mass((x0+x1)/2,STREET-1,z+20,x1-x0,h+1,40,rubble)
  for (const [x0,h,x1] of banks) for (const b of [near,far]) b.quad([x0+.5,STREET+h+.03,z0+30],[x0+.5,STREET+h+.03,z1-10],[x1,STREET+h+.03,z1-10],[x1,STREET+h+.03,z0+30],grass)
  // The rows of houses, fronts to the lake; the square and churches kept clear.
  const SQUARE = [-1035,-985], CHURCH = [-968,-938], HILL = [-1140,-1096]
  const clear = (z,w,list) => list.every(([a,b]) => z+w/2 < a || z-w/2 > b)
  const face = z => -Math.PI/2-Math.atan2(shore(z+8)-shore(z-8),16)
  const rows = [
    {x:z => shore(z)+15,y:STREET,floors:[3,4],skip:[SQUARE,CHURCH],gap:1.2,turn:1},
    {x:z => shore(z)+44,y:STREET,floors:[3,5],skip:[[-1035,-985],[-960,-944]],gap:1.6,turn:1},
    {x:z => Math.min(11000,shore(z)+71),y:STREET,floors:[3,5],skip:[[-1024,-996],[-1100,-1080]],gap:2.2,turn:1},
    {x:z => 11027,y:STREET+8.5,floors:[2,4],skip:[HILL,[-1094,-1080]],gap:3.4,turn:0},
    {x:z => 11072,y:STREET+17,floors:[2,3],skip:[[-1165,-1060]],gap:9,turn:0}
  ]
  for (const row of rows) for (let z = z0+26; z < z1-22;) {
    const w = 7.6+rnd()*3.6, d = row.gap > 3 ? 10+rnd()*2 : 11+rnd()*4, m = z+w/2
    if (clear(m,w,row.skip) && rnd() > (row.gap > 8 ? .3 : .04)) S.at(row.x(m)+(rnd()-.5)*2,row.y,m,row.turn ? face(m) : -Math.PI/2,() => house(S,rnd,w,d,row.floors[0]+Math.floor(rnd()*(row.floors[1]-row.floors[0]+1)),{base:3}))
    z += w+row.gap*(.7+rnd()*.7)
  }
  S.at(shore(-953)+13,STREET,-953,-Math.PI/2,lakeChurch)
  S.at(11034,STREET+8.5,-1118,-Math.PI/2,hillChurch)
  // The market square: the column in its fountain, tables under parasols.
  const sx = shore(-1010)+32, b = near
  S.drum(sx,STREET,-1010,.9,3.4,rubble,{sides:16}); b.rod([sx,STREET+.92,-1010],[sx,STREET+.94,-1010],3,{color:0x4f8a93,kind:'glass'},16)
  S.drum(sx,STREET,-1010,6.4,.42,coping,{sides:10}); b.sphere(sx,STREET+7,-1010,.42,.9,.42,{color:0xd6b25a,kind:'iron'},8,6)
  for (let k = 0; k < 9; k++) {
    const x = sx-19+(k%3)*4.6, z = -1028+Math.floor(k/3)*5.2+(k%3)*.6
    b.rod([x,STREET,z],[x,STREET+2.7,z],.05,iron,5); b.rod([x,STREET+2.35,z],[x,STREET+3,z],1.7,[{color:0xb53a30,kind:'cloth'},{color:0xeee3cc,kind:'cloth'}][k%2],8,.06)
    b.rod([x,STREET+.72,z],[x,STREET+.78,z],.6,timber[2],10)
    for (const s of [1,-1]) b.box(x+s*.95,STREET+.45,z,.45,.08,.45,timber[1])
  }
  // Limes round it, and market stalls.
  for (const [dx,z] of [[-24,-1031],[-12,-1032],[4,-1032],[14,-1026],[15,-992],[2,-988],[-10,-987.5],[-24,-990]]) {
    const x = sx+dx, big = 2.6+rnd()
    b.rod([x,STREET,z],[x,STREET+.4,z],1.1,rubble,12); lime(x,z,5.4+big)
    S.lamps.bulb([x,STREET+3,z],.3,0xffc070,1)
  }
  for (let k = 0; k < 5; k++) {
    const x = sx-20+k*5.4, z = -998, stripe = [0xb53a30,0x3f6f4a,0x35608a][k%3]
    S.mass(x,STREET,z,3.4,1,1.6,timber[4]); for (const u of [-1.6,1.6]) for (const v of [-.9,.9]) b.rod([x+u,STREET,z+v],[x+u,STREET+2.5,z+v],.05,TRIM,4)
    for (let i = 0; i < 6; i++) { const q = [[x-1.8+i*.6,STREET+2.3,z+1.3],[x-1.2+i*.6,STREET+2.3,z+1.3],[x-1.2+i*.6,STREET+3.1,z-.9],[x-1.8+i*.6,STREET+3.1,z-.9]], cloth = {color:i%2 ? stripe : 0xf3ead6,kind:'cloth'}; b.quad(...q,cloth); b.quad(...q.reverse(),cloth) }
    for (let i = 0; i < 9; i++) b.sphere(x-1.4+(i%5)*.7,STREET+1.12,z-.4+(i>4)*.7,.26,.2,.24,[...blooms,{color:0xe7b23a,kind:'leaf'}][(i+k)%5],6,4)
    S.lamps.bulb([x,STREET+2.2,z],.3,0xffc070,1)
  }
  // Creeper and roses on the terrace wall, limes and beds of flowers before it.
  for (let z = z0+34, k = 0; z < z1-24; z += 2.6, k++) {
    const tall = 2+5.5*rnd()
    b.sphere(11011.9,STREET+tall*.5,z,.45,tall*.55,1.7+rnd(),{color:[0x4a7033,0x3b5f2c,0x5b7d3a][k%3],kind:'leaf'},7,5)
    if (k%4 === 0) for (let i = 0; i < 4; i++) b.sphere(11011.5,STREET+1+rnd()*tall*.8,z+(rnd()-.5)*2.4,.25,.32,.36,blooms[(k+i)%4],5,4)
    if (k%5 === 2) {
      b.box(11008.6,STREET+.25,z,2,.5,5,rubble); for (let i = 0; i < 8; i++) b.sphere(11008.6+(rnd()-.5)*1.3,STREET+.7,z-2.1+i*.6,.4,.38,.4,i%3 ? blooms[(k+i)%4] : leaf,5,4)
    }
    if (k%10 === 7) {
      lime(11007.4,z,7+rnd()*2)
      S.lamps.bulb([11007.4,STREET+3.1,z],.32,0xffc070,1)
    }
  }
  // Boathouses, piers and the boats at them.
  for (const z of [-1375,-1361,-1290,-1190,-1176,-880,-866,-770,-640,-626]) S.at(shore(z)-3.6,STREET,z,-Math.PI/2,() => boathouse(S,rnd))
  for (const [z,l] of [[-1240,26],[-1010,38],[-905,22],[-700,28]]) {
    const x = shore(z)
    S.mass(x-l/2,STREET-.7,z,l,.35,3,timber[4],{tag:'pier'})
    for (let u = 4; u < l; u += 6) for (const s of [1,-1]) { b.rod([x-u,WATER-3,z+s*1.4],[x-u,STREET+.6,z+s*1.4],.16,timber[3],6) }
    S.lamps.bulb([x-l+1,STREET+1.6,z],.36,0xffc67a,1)
    for (let k = 0; k < 4; k++) { b.push(x-5-k*(l-8)/4,WATER,z+(k%2 ? 3.4 : -3.4),.1*k); flatboat(b,[0x6a4a2c,0x7c5b37,0x54402c][k%3]); b.pop() }
  }
  for (let k = 0; k < 14; k++) { b.push(10862-rnd()*40,WATER+.05,-1080+rnd()*220,rnd()*6.3); swan(b); b.pop() }
  // The fall behind the village, ledge by ledge into its pool.
  const foam = {color:0xeef6f8,kind:'ceramic',glow:-.25}, wet = {color:0xc7dfe6,kind:'ceramic',glow:-.15}
  const [fx,fz] = FALLS
  LEDGES.forEach(([dx,h,R],k) => {
    const x = fx+dx-R*.93, y = STREET+h, to = LEDGES[k+1]?.[1] ?? 17.4, w = 3+k*1.3
    near.box(x+R*.5,y+.35,fz,R,.3,w,wet)
    for (let i = 0; i < 9; i++) { const u = (i/8-.5)*w; near.beam([x-.4+Math.sin(i*2.1)*.3,y+.4,fz+u],[x-2.2+Math.sin(i*1.3)*.4,STREET+to,fz+u*1.4],w/7,.35,i%2 ? foam : wet) }
    far.beam([x-.4,y+.4,fz],[x-2.2,STREET+to,fz],w,.6,foam)
    for (let i = 0; i < 9; i++) near.sphere(x-3+(i%3)*.9,STREET+to+.5,fz+(i/8-.5)*w*1.8,1.1,.7,1,foam,7,4)
  })
  near.box(fx-34,STREET+17.15,fz,17,.2,6,{color:0x5f97a0,kind:'glass'})
  // The lookout: a pointed deck run out from the rock, high over the roofs.
  const ly = STREET+78
  for (const B of [near,far]) { B.beam([11200,ly,-930],[11095,ly,-930],7,.7,timber[4],[0,1,0]); B.tri([11095,ly+.36,-926.5],[11095,ly+.36,-933.5],[11080,ly+.36,-930],timber[4]) }
  S.box.plain(11147,ly-.35,-930,106,1.4,7); S.box.plain(11088,ly-.35,-930,14,1.4,4)
  for (const s of [1,-1]) {
    b.beam([11200,ly+1.4,-930+s*3.4],[11095,ly+1.4,-930+s*3.4],.08,.08,iron); b.beam([11095,ly+1.4,-930+s*3.4],[11080,ly+1.4,-930],.08,.08,iron)
    for (let x = 11095; x < 11180; x += 4) b.rod([x,ly,-930+s*3.4],[x,ly+1.4,-930+s*3.4],.05,iron,4)
    b.beam([11098,ly-.4,-930+s*2.6],[11160,ly-34,-930+s*2.6],.5,.5,iron)
  }
  S.lamps.bulb([11081,ly+1.9,-930],.5,0xfff0d0,1,.3)
  // Spruces and round garden trees between the houses.
  for (let k = 0; k < 230; k++) {
    const z = z0+20+rnd()*(z1-z0-40), up = rnd() < .75, x = up ? 11052+rnd()*62 : 11013+rnd()*4
    if (Math.abs(z+1090) < 14 && up) continue
    fir(near,x,STREET+(up ? 17 : 8.5),z,up ? 9+rnd()*9 : 6+rnd()*3,k)
    if (k%2) fir(far,x,STREET+(up ? 17 : 8.5),z,12,k,1)
  }
  return {name:'Hallstatt',near:plain ? new Batch() : near,far,solids:S.box.list,strokes:S.lamps.list,centre:[10960,0,-990],reach:420,mirrored:false,photo:true,trees,meshes:() => [copse('Hallstatt',trees)]}
}
