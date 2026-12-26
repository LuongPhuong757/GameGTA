// The rest of the old centre, each modelled on its own outline: the glass
// towers, the Independence Palace, the old hotels, the café block at 42
// Nguyễn Huệ, Nhà Rồng wharf, and what stands on the walking street and
// Bạch Đằng quay. The streets here run on two ways: A up to the canal
// (north-east) and B down to the river (south-east).
import {STREET,WATER,facade,ccw,prism,lid,footprint} from '../landmarks/kit.js'
import {SITES} from './data.js'
import {Site,paint} from './site.js'
import {WALK,onWalk} from './walk.js'
import {star} from './moto.js'

const A = [.68,-.733], B = [.733,.68], minus = v => [-v[0],-v[1]]
const cream = paint(0xf3e6c4,'paint'), white = paint(0xf5f1e8,'paint'), tile = paint(0xb4553c,'ceramic'), stone = paint(0xd9cdb8,'stone')
const dark = paint(0x352f40,'glass',-.2), lit = paint(0xffd08a,'light',-.75), tar = paint(0x6b6876,'tar'), steel = {color:0xd8e2ea,kind:'iron'}
const grass = paint(0x4f7f42,'leaf'), water = paint(0x3f8f9c,'glass',.1), flag = paint(0xda2a22,'cloth'), gold = {color:0xffd23c,kind:'paint',glow:.2}
const clear = (seed,coat,more = {}) => facade('glass',{pitch:2.4,floor:3.8,seed,coat,family:[2,3],...more})

// A block on a building's own outline.
function base(s,n,y0,y1,st,face,top = tar) {
  const ring = ccw(SITES[n].ring), low = y0 || -.4
  prism(face ? s.W : s.T,ring,STREET+low,STREET+y1,st,face ? {face} : {})
  lid(s.T,[ring],STREET+y1+.02,top)
  prism(s.F,ring,STREET+low,STREET+y1,st)
  footprint(s.shapes,[ring],y0 ? STREET+y0 : WATER,STREET+y1)
}
// An oval storey ring, and a tower of them.
function oval(s,u,v,a,b,e = .7,n = 20) {
  const out = []
  for (let k = 0; k < n; k++) { const t = k*2*Math.PI/n, c = Math.cos(t), q = Math.sin(t); out.push(...s.to(u+a*Math.sign(c)*Math.abs(c)**e,v+b*Math.sign(q)*Math.abs(q)**e)) }
  return ccw(out)
}
function shaft(s,ring,y0,y1,st,face) {
  s.skin(ring,ring,y0,y1,st,face)
  lid(s.T,[ring],STREET+y1,tar)
  prism(s.F,ring,STREET+y0,STREET+y1,st)
  footprint(s.shapes,[ring],STREET+y0,STREET+y1)
}
// Storey lines and fins on a front; the pale lines of a glass tower.
const bands = (s,u,v,w,d,y0,y1,step,st) => { for (let y = y0; y < y1; y += step) s.trim(u,y,v,w+.5,.35,d+.5,st) }
const fins = (s,u,v,w,d,y0,y1,n,st) => { for (const e of [-1,1]) for (let k = 0; k <= n; k++) s.trim(u-w/2+k*w/n,y0,v+e*(d/2+.2),.28,y1-y0,.5,st) }
// Letters as strokes on a grid two wide and four high, for the names the
// buildings wear on their roofs and doors.
const LETTERS = {C:'24040020',E:'24040020 0212',G:'240400202212',H:'0004 2024 0222',I:'1014',J:'24201001',
  K:'0004 2402 0220',L:'040020',M:'0004122420',N:'00042024',O:'0004242000',Q:'0004242000 1120',R:'0004242202 1220',S:'240402222000',T:'0424 1410',U:'04002024',V:'041024',W:'0400122024',X:'0024 0420',Y:'0412 2412 1210',Z:'04240020'}
Object.assign(LETTERS,{A:'001420 0222',B:'00042422 022220 0020',D:'000414232110 0010'})
function board(s,u,y,v,name,h,color,back) {
  const step = h*.72, l = name.length*step, st = {color,kind:'light',glow:-1.1}
  if (back != null) s.trim(u,y-h*.25,v,l+h*.7,h*1.5,.3,paint(back,'paint'))
  for (let k = 0; k < name.length; k++) for (const run of (LETTERS[name[k]] ?? '').split(' ')) {
    const p = i => s.at(u-l/2+(k+.18)*step+run[i]*h*.21,y+run[i+1]*h/4,v+.26)
    for (let i = 0; i+3 < run.length+0; i += 2) s.D.beam(p(i),p(i+2),h*.12,.12,st,[0,0,1])
  }
}
function pole(s,u,v,y0,y1,out = 1) {
  s.drum(u,v,.12,y0,y1,{color:0xe9e2d2,kind:'iron'})
  s.trim(u+out*1.75,y1-2.5,v,3.4,2.3,.06,flag)
star(s.D,(a,b,side) => s.at(u+out*1.75+a,y1-1.35+b,v+side*.05),.72,gold)
}

// Vietcombank Tower: two glass leaves back to back, 206 m, over Mê Linh.
function vietcombank() {
  const s = new Site(130,-432,[.77,.64]), glass = paint(0x7fb0ae,'zinc'), green = paint(0x6fa79a,'zinc')
  base(s,8,0,22,paint(0xcfd5d3,'stone'),clear(81,[.9,1.1,1.1,.12],{floor:5.4}))
  const front = oval(s,0,6,21,11,.55), back = oval(s,0,-8,19,10,.55)
  shaft(s,front,22,206,glass,clear(82,[.72,1.22,1.2,.12]))
  shaft(s,back,22,190,green,clear(83,[.7,1.15,1.08,.12]))
  for (const u of [-20.4,20.4]) s.trim(u,22,6,.9,190,2.2,white)
  s.mass(0,6,24,8,206,211,white,{top:tar})
  board(s,0,207.2,14.1,'VIETCOMBANK',2.8,0xd8ffe4)
  for (const u of [-13,-6.5,0,6.5,13]) s.drum(u,28,.7,0,9,{color:0xe9ecec,kind:'stone'})
  s.trim(0,9,24.5,34,.9,9,white)
  s.drum(0,-8,.35,190,224,steel,{top:.1})
  return s.done()
}

// Saigon Centre: a ribbed slab over the department store.
function saigonCentre() {
  const s = new Site(-402,-134,[-.39,-.92]), glass = paint(0x8fa9bd,'zinc'), pale = paint(0xe7ebee,'paint')
  s.mass(0,0,49,34,38,193,glass,{face:clear(91,[.8,1.05,1.2,.12]),top:tar})
  fins(s,0,0,49,34,38,196,14,pale)
  for (const e of [-1,1]) { for (const q of [-17,-6,6,17]) s.trim(e*24.7,38,q,.8,162,1.2,pale); s.trim(e*12,193,0,20,8-3*e,30,pale) }
  bands(s,0,0,49,34,60,190,26,pale)
  s.drum(0,0,.4,193,214,steel,{top:.1})
  return s.done()
}
function store() {
  const s = new Site(-387,-165,minus(B)), wall = paint(0xe9e1d6,'stone')
  base(s,10,0,8,paint(0xb9c0c8,'stone'),clear(93,[1,1,1,.2],{floor:7.5,pitch:4}))
  base(s,10,8,38,wall,facade('suite',{pitch:5,floor:6.6,xFill:.35,yFill:.5,seed:94}))
  const ring = ccw(SITES[10].ring)
  // White louvres round the shop floors, and a canopy over the doors.
  for (let y = 9; y < 37; y += 2.2) for (let k = 0, n = ring.length/2; k < n; k++) {
    const q = (k+1)%n
    s.D.beam([ring[2*k],STREET+y,ring[2*k+1]],[ring[2*q],STREET+y,ring[2*q+1]],.5,.22,{color:0xf3efe8,kind:'paint'})
  }
  board(s,-8,30,40.5,'TAKASHIMAYA',4,0xc8283a)
  return s.done()
}

// Times Square: twin slabs in stone and glass between Nguyễn Huệ and Đồng Khởi.
function timesSquare() {
  const s = new Site(47,-242,minus(A)), buff = paint(0xd8c4a4,'stone'), glass = paint(0x7d93ad,'zinc')
  base(s,11,0,30,buff,facade('office',{pitch:3,floor:5,seed:111,coat:[1,.95,.85,.1]}))
  for (const e of [-1,1]) {
    s.mass(e*17,2,22,34,30,e > 0 ? 165 : 152,glass,{face:clear(112+e,[.78,.95,1.2,.12]),top:tar})
    for (const u of [-11.2,11.2]) for (const q of [-13,2,17]) s.trim(e*17+u,30,q,1.2,e > 0 ? 138 : 125,2.6,buff)
    s.mass(e*17,2,15,22,e > 0 ? 165 : 152,e > 0 ? 173 : 160,buff,{top:tar})
    s.roof(e*17,2,15,22,e > 0 ? 173 : 160,e > 0 ? 182 : 168,1,8,paint(0x9fb3c4,'zinc'))
  }
  s.mass(0,2,12,22,30,120,buff,{face:facade('office',{pitch:2.6,floor:3.8,seed:115}),top:tar})
  s.arches(4,-6.5,.2,36.1,42,6,9,lit); s.trim(-6.5,11,36.4,45,.8,1.6,white)
  board(s,-6.5,13,36.4,'TIMES SQUARE',2.4,0xfff1cc,0x3a3560)
  return s.done()
}

// Vincom Center on Đồng Khởi: a low glass front with the tower behind it.
function vincom() {
  const s = new Site(-268,-711,minus(A)), glass = paint(0x8aa3b8,'zinc')
  base(s,12,0,28,paint(0xd9dade,'stone'),clear(121,[.95,1.05,1.15,.16],{floor:6.5,pitch:3.6}))
  for (let k = 0; k <= 10; k++) s.trim(-39.5+k*7.9,0,33.2,.7,27,1,white)
  s.trim(0,26.6,33.3,80,1.6,1.4,white); s.trim(0,6.4,34,80,.5,3,white)
  board(s,-22,20,33.8,'VINCOM CENTER',3.2,0xfff6ea,0xb5232e)
  s.mass(8,-12,40,26,28,34,glass,{top:tar}); s.roof(8,-12,40,26,34,39,24,1,paint(0xa7bccb,'glass',.1))
  for (const u of [-26,-14,-2,10,22]) s.arch(u,.2,33.2,6,6,lit,0,false)
  return s.done()
}

// Sunwah: a grey granite shaft with a stepped crown.
function sunwah() {
  const s = new Site(-122,-216,A), gran = paint(0xb7a9a0,'stone')
  base(s,20,0,16,gran,facade('office',{pitch:3,floor:5,seed:131}))
  s.mass(0,0,27,42,16,84,gran,{face:clear(132,[.85,1,1.15,.1]),top:tar})
  for (const e of [-1,1]) for (const u of [-1,1]) s.trim(u*13.5,16,e*21,3,70,3,gran)
  s.mass(0,0,19,30,84,92,gran,{top:tar}); s.roof(0,0,19,30,92,99,1,10,paint(0x7c96a8,'zinc'))
  board(s,0,86.5,15.1,'SUNWAH',2.8,0xffe9c0,0x7a2030)
  return s.done()
}

// The Independence Palace: a white modern front behind a curtain of stone
// bamboo, its lawn, round fountain, gate and the two tanks inside it.
function palace() {
  const s = new Site(-973,-592,[.67,-.742]), pale = paint(0xe9e4d8,'stone'), shade = paint(0x9b8f86,'stone')
  // The wings, the middle and the floors, each with its deep slab.
  s.mass(0,-8,80,26,0,15.5,shade,{face:facade('office',{pitch:3.4,floor:4.2,seed:141,coat:[.9,.85,.8,.1]}),top:tar})
  s.mass(0,-26,30,30,0,15,shade,{face:facade('office',{pitch:3.4,floor:4.2,seed:142}),top:tar})
  s.mass(0,-2,34,34,0,18,shade,{top:tar})
  for (const [y,w] of [[4.6,84],[10,86],[15.4,86]]) s.mass(0,-6,w,34,y,y+.8,pale,{far:false})
  for (let k = 0; k <= 20; k++) if (Math.abs(k-10) > 3) s.trim(-41+k*4.1,0,10.4,.7,15.6,1,pale)
  // The bamboo: jointed white shafts right across the main floor.
  for (let k = 0; k < 64; k++) { const u = -37.8+k*1.2; if (Math.abs(u) > 12.5) { s.trim(u,5.4,9.6,.34,4.6,.34,white); s.trim(u,7.5,9.6,.62,.5,.5,white) } }
  // The middle: porch, balcony, the great hall's glass, the roof pavilion.
  s.mass(0,14,26,9,4.4,5.3,pale,{far:false}); for (const u of [-11.5,-4,4,11.5]) s.drum(u,17.4,.55,0,4.4,{color:0xe9e4d8,kind:'stone'})
  for (let k = 0; k < 7; k++) s.trim(-9.6+k*3.2,5.4,15.1,.5,9.8,.5,white)
  s.arch(0,5.6,15.02,22,9.2,lit,0,false); s.mass(0,13.5,27,6,15.2,16.2,pale,{far:false})
  s.mass(0,-4,24,18,18,22.6,shade,{top:tar}); s.mass(0,-4,30,24,22.6,23.4,pale); for (const u of [-13,13]) for (const v of [-14,6]) s.drum(u,v,.4,18,22.6,{color:0xe9e4d8,kind:'stone'})
  pole(s,0,-2,23.4,34)
  s.D.rod(s.at(-26,16.3,-10),s.at(-26,16.5,-10),6.4,{color:0x7d7a86,kind:'stone'},28)
  s.D.rod(s.at(-26,16.5,-10),s.at(-26,16.56,-10),5.6,{color:0xeae4d4,kind:'paint'},28)
  // Broad steps, the drive, the lawn and its fountain.
  for (let k = 0; k < 5; k++) s.mass(0,20-k*.7,24,3,k*.3,(k+1)*.3,stone,{far:false})
  const disc = (r,y,st) => s.D.rod(s.at(0,y,79),s.at(0,y+.08,79),r,{color:st[0],kind:st[1],glow:st[2] ?? 0},40)
  disc(44,.02,[0xb8a99c,'stone']); disc(37,.06,[0x4f8a44,'leaf']); disc(12,.12,[0xd9cdb8,'stone']); disc(10.6,.2,[0x4aa0ac,'glass',.15])
  for (let k = 0; k < 16; k++) { const a = k*Math.PI/8, p = s.at(Math.sin(a)*8.4,.3,79+Math.cos(a)*8.4), q = s.at(Math.sin(a)*4,3.2,79+Math.cos(a)*4), r = s.at(Math.sin(a)*.8,.4,79+Math.cos(a)*.8); for (const [m,n] of [[p,q],[q,r]]) s.D.rod(m,n,.09,{color:0xe8f6ff,kind:'light',glow:-.7},4) }
  s.D.rod(s.at(0,.3,79),s.at(0,6.4,79),.3,{color:0xe8f6ff,kind:'light',glow:-.7},6,.06)
  // The gate and railings on the avenue.
  for (const u of [-9,9]) { s.mass(u,156,2.2,2.2,0,5.2,pale); s.trim(u,5.2,156,2.8,.5,2.8,white) }
  for (let k = 0; k < 118; k++) { const u = -70.8+k*1.2; if (Math.abs(u) > 9.8) s.trim(u,.6,156,.09,2.7,.09,{color:[.1,.16,.13],kind:'iron'}) }
  for (const e of [-1,1]) { s.trim(e*40.5,0,156,61,.6,.5,stone); s.trim(e*40.5,2.9,156,61,.1,.14,{color:[.1,.16,.13],kind:'iron'}) }
  for (const e of [-1,1]) tank(s,e*22+38,138)
  return s.done()
}
function tank(s,u,v) {
  const olive = {color:0x5c6a3e,kind:'paint'}, track = {color:0x34343a,kind:'iron'}
  s.D.push(...s.at(u,0,v),s.yaw)
  s.D.box(0,1.15,0,2.2,.7,5.8,olive); s.D.box(0,1.55,-.3,3.1,.25,5.6,olive)
  for (const x of [-1.35,1.35]) { s.D.box(x,.62,0,.55,1,6,track); for (let k = 0; k < 5; k++) s.D.rod([x*1.22,.5,-2.1+k*1.05],[x*1.25,.5,-2.1+k*1.05],.42,olive,10) }
  s.D.rod([0,1.6,.3],[0,2.4,.3],1.25,olive,14,.95); s.D.rod([0,2.05,1.2],[0,2.2,5.4],.1,olive,8)
  s.D.pop()
  s.shapes.push({x:s.to(u,v)[0],y:STREET+1.1,z:s.to(u,v)[1],w:3.2,h:2.2,d:6,yaw:s.yaw,tag:'building',grip:true})
}

// The old hotels: storeys of shuttered windows, balconies and cornices.
function storeys(s,u,v,w,d,floors,h,wall,{sides = [0,1,2,3],arch = true,shut = paint(0x6a8f84,'wood'),y0 = 0} = {}) {
  const top = y0+floors*h
  s.mass(u,v,w,d,y0,top,wall,{top:tar})
  for (const side of sides) {
    const a = side*Math.PI/2, long = side%2 ? d : w, out = (side%2 ? w : d)/2, su = Math.sin(a), sv = Math.cos(a), n = Math.max(2,Math.round(long/3.9))
    const across = (t,o) => [u+Math.cos(a)*t+su*(out+o),v-Math.sin(a)*t+sv*(out+o)]
    for (let f = 0; f < floors; f++) {
      const y = y0+f*h
      if (!f && !y0) s.arches(n,u+su*out,.2,v+sv*out,long-1,2.8,h-.7,(n+f)%2 ? lit : dark,side,arch)
      else {
        s.arches(n,u+su*out,y+.5,v+sv*out,long-1,1.5,h-1.1,f%2 ? lit : dark,side,arch && f === floors-1)
        for (let k = 0; k < n; k++) {
          const t = -(long-1)/2+(k+.5)*(long-1)/n
          for (const e of [-1,1]) { const [p,q] = across(t+e*1.15,.09); s.trim(p,y+.55,q,side%2 ? .14 : .7,h-1.4,side%2 ? .7 : .14,shut) }
          const [p,q] = across(t,.45); s.trim(p,y+.05,q,side%2 ? .9 : 2.7,.16,side%2 ? 2.7 : .9,white); const [g,r] = across(t,.86); s.trim(g,y+.2,r,side%2 ? .08 : 2.7,.75,side%2 ? 2.7 : .08,{color:[.13,.14,.17],kind:'iron'})
        }
      }
    }
  }
  for (const y of [y0+h,top-.2]) s.trim(u,y-.2,v,w+1.1,.5,d+1.1,white)
  return top
}
function cupola(s,u,v,r,y,st) {
  s.drum(u,v,r,y,y+3.4,{color:0xf5f1e8,kind:'paint'},{sides:16})
  for (let k = 0; k < 6; k++) { const a = k/6*Math.PI/2, b = (k+1)/6*Math.PI/2; s.drum(u,v,r*1.08*Math.cos(a),y+3.4+r*Math.sin(a),y+3.4+r*Math.sin(b),st,{sides:16,top:Math.max(.12,r*1.08*Math.cos(b))}) }
  s.drum(u,v,.12,y+3.4+r,y+7+r,steel)
}

function majestic() {
  const s = new Site(179,-133,[.8,-.6])
  let top = storeys(s,0,4,58,38,6,4.1,cream)
  storeys(s,-43,-6,26,22,7,3.9,cream); storeys(s,40,2,20,32,5,4.1,cream)
  s.trim(0,top,22.6,40,2.2,.8,white); board(s,0,top+2.5,22.7,'HOTEL MAJESTIC',2,0xffd9a0)
  cupola(s,24,18,4.6,top,{color:0xc98b52,kind:'zinc'}); cupola(s,-24,18,3.4,top,{color:0xc98b52,kind:'zinc'})
  s.trim(0,4.2,25,50,.3,4.4,paint(0x8a2b34,'cloth'))
  // The roof bar, under its umbrellas.
  for (let k = 0; k < 8; k++) { s.drum(-16+k*4.4,8,.05,top,top+2.4,steel); s.D.rod(s.at(-16+k*4.4,top+2.2,8),s.at(-16+k*4.4,top+2.9,8),1.6,{color:k%2 ? 0xf0e4c8 : 0xc8443a,kind:'cloth'},8,.05) }
  return s.done()
}
function grand() {
  const s = new Site(194,-203,minus(A)), wall = paint(0xf2dfa8,'paint')
  const top = storeys(s,21,3,38,29,6,3.8,wall)
  storeys(s,-20,9.5,43,17,5,3.8,wall)
  s.mass(21,-2,24,16,top,58,white,{face:facade('home',{pitch:3,floor:3.6,seed:151}),top:tar})
  cupola(s,34,12,4.4,top,{color:0x8a5a48,kind:'ceramic'})
  board(s,16,top+.5,17.8,'GRAND HOTEL',1.9,0xffd9a0)
  return s.done()
}
function rex() {
  const s = new Site(-362,-416,B), wall = paint(0xefe0c0,'paint')
  base(s,14,0,5,stone,null)
  const top = storeys(s,22,38,57,37,5,3.9,wall,{y0:5,arch:false})
  storeys(s,-32,-14,32,54,5,3.8,wall,{y0:5,arch:false}); storeys(s,30,-16,36,50,4,3.9,wall,{y0:5,arch:false})
  // The roof garden: a pergola, palms in pots and the turning crown.
  for (let k = 0; k < 9; k++) s.trim(-2+k*5,top+3,38,.3,.3,20,{color:[.55,.3,.16],kind:'wood'})
  for (let k = 0; k < 5; k++) for (const v of [29,47]) s.drum(-2+k*10,v,.16,top,top+3,{color:0x9a6a44,kind:'wood'},{sides:6})
  for (let k = 0; k < 8; k++) { s.drum(-3+k*5.6,54.5,.55,top,top+.9,{color:0xb0603f,kind:'ceramic'}); s.D.sphere(...s.at(-3+k*5.6,top+2,54.5),1.1,1.3,1.1,{color:0x4f8c46,kind:'leaf'},7,5) }
  s.mass(44,44,8,8,top,top+4,white); const y = top+4
  for (let k = 0; k < 8; k++) { const a = k*Math.PI/4, p = s.at(44+Math.sin(a)*3,y,44+Math.cos(a)*3), q = s.at(44+Math.sin(a)*3.7,y+4,44+Math.cos(a)*3.7), c = s.at(44,y+6,44); s.D.beam(p,q,.4,.4,{color:0xffc948,kind:'light',glow:-.5}); s.D.beam(q,c,.35,.35,{color:0xffc948,kind:'light',glow:-.5}); s.D.sphere(...q,.5,.5,.5,{color:0xff6a4a,kind:'light',glow:-.4},6,4) }
  board(s,18,top+.6,56.7,'REX HOTEL',3.2,0xffd25a)
  return s.done()
}
function caravelle() {
  const s = new Site(-73,-496,[-.74,-.67]), wall = paint(0xe6ddcc,'paint')
  base(s,15,0,9,stone,facade('suite',{pitch:4,floor:4.5,seed:161}))
  storeys(s,-30,2,30,28,8,3.4,wall,{y0:9,arch:false})
  s.mass(16,-2,40,24,9,88,wall,{face:facade('home',{pitch:3.2,floor:3.4,seed:162,xFill:.6,yFill:.55}),top:tar})
  for (let y = 12.4; y < 87; y += 3.4) s.trim(16,y,10.4,40.8,.25,1.4,white)
  s.mass(16,-2,28,16,88,95,wall,{top:tar}); board(s,16,90,6.1,'CARAVELLE',3.2,0xeaf3ff,0x2b3f6a)
  s.trim(-30,36,2,31,1,29,white)
  return s.done()
}
function continental() {
  const s = new Site(-198,-574,minus(A)), wall = paint(0xf4ead2,'paint')
  const top = storeys(s,0,8,58,16,4,4.6,wall)
  storeys(s,-22,-14,14,28,4,4.6,wall); storeys(s,22,-14,14,28,4,4.6,wall)
  s.roof(0,8,59.5,17.5,top,top+4.6,50,1,tile); for (const e of [-1,1]) s.roof(e*22,-14,15.5,29.5,top,top+4.2,1,20,tile)
  s.mass(0,16.4,12,2.4,0,top+3,white,{top:tar}); s.arch(0,.2,17.65,7,8,lit); board(s,0,top+.9,17.7,'CONTINENTAL',1.3,0x35506a)
  s.trim(0,4.4,18.5,56,.25,3.4,paint(0x2f6a5a,'cloth'))
  return s.done()
}

// 42 Nguyễn Huệ: nine floors of old flats, a café behind every balcony.
function cafes() {
  const s = new Site(-13,-266,minus(A)), wall = paint(0xd9cfba,'paint'), colours = [0xe8705a,0x5fb0a0,0xf1c04c,0x6f93cf,0xe79ac0,0x8bbf5a,0xf4efe2,0x3e4a66,0xc96a3a]
  base(s,16,0,33,wall,null)
  const n = 7, w = 27/n, left = -13.2, front = 16.1
  for (let f = 0; f < 9; f++) {
    const y = f*3.66
    s.trim(.3,y+3.4,front+.7,27.6,.26,1.8,wall)
    for (let k = 0; k < n; k++) {
      const u = left+(k+.5)*w, i = (f*5+k*3+(f*k)%4)%9, c = paint(colours[i],'paint'), open = (f*7+k*5)%6
      // Each bay its own: lit glass, a signboard, plants, awning or lamps.
      s.arch(u,y+.35,front,w-.7,2.6,open < 5 ? lit : dark,0,false)
      s.trim(u,y+.3,front+1.5,w-.3,.9,.08,(i+k)%3 ? {color:[.16,.17,.2],kind:'iron'} : c)
      if (open < 5) { s.trim(u,y+2.72,front+1.62,w-.5,.62,.14,c); for (let q = 0; q < 5; q++) s.trim(u-w*.3+q*w*.15,y+2.86,front+1.7,w*.085,.32,.06,paint(i === 6 ? 0x403a46 : 0xfff6e0,'light',-.8)) }
      if (open%2) for (let q = 0; q < 3; q++) s.D.sphere(...s.at(u-w*.28+q*w*.28,y+1.35,front+1.35),.38,.34,.34,{color:q%2 ? 0x4f8c46 : 0x6aa052,kind:'leaf'},6,4)
      if (open === 2 || open === 4) for (let q = 0; q < 6; q++) s.D.sphere(...s.at(u-w*.4+q*w*.16,y+3.1-.12*Math.sin(q/5*Math.PI),front+1.5),.07,.07,.07,{color:0xffd98a,kind:'light',glow:.6},5,3)
      if (open === 3) for (const e of [-.7,.7]) { s.trim(u+e,y+.35,front+.9,.5,.75,.5,{color:[.45,.28,.16],kind:'wood'}) }
      if (open === 0) s.trim(u+.9,y+2,front+.35,.85,.6,.5,white)
    }
    for (let k = 0; k <= n; k++) s.trim(left+k*w,y,front+.8,.22,3.66,1.7,wall)
  }
  s.trim(.3,33,front,27.4,1.2,.3,wall)
  return s.done()
}

// Nhà Rồng: the shipping office of 1863, two dragons on its ridge.
function nhaRong() {
  const s = new Site(269,385,[-.42,-.907]), wall = paint(0xe9b9a0,'paint')
  s.mass(0,0,30,20,0,10,wall,{top:tile})
  for (const y of [0,5]) for (const side of [0,1,2,3]) { const n = side%2 ? 6 : 9, out = side%2 ? 15 : 10, a = side*Math.PI/2; s.arches(n,Math.sin(a)*out,y+.3,Math.cos(a)*out,side%2 ? 19 : 29,2.2,4,y ? lit : dark,side) }
  // The gallery all round.
  s.mass(0,0,37,27,4.8,5.2,white,{far:false})
  for (const v of [-13,13]) for (let k = 0; k < 10; k++) s.drum(-18+k*4,v,.26,0,9.6,{color:0xf5f1e8,kind:'paint'},{sides:8})
  for (const u of [-18,18]) for (let k = 1; k < 6; k++) s.drum(u,-13+k*4.33,.26,0,9.6,{color:0xf5f1e8,kind:'paint'},{sides:8})
  for (const v of [-13,13]) s.trim(0,6.1,v,36,.12,.12,white); for (const u of [-18,18]) s.trim(u,6.1,0,.12,.12,26,white)
  s.roof(0,0,39,29,9.6,12.6,30,20,tile); s.roof(0,0,30,20,12.6,17.6,16,.6,tile)
  s.trim(0,17.4,0,17,.7,.8,white)
  const jade = {color:0x3f9a78,kind:'ceramic'}
  s.D.sphere(...s.at(0,19.4,0),.8,.8,.8,{color:0xffc64a,kind:'light',glow:-.2},10,7)
  for (const e of [-1,1]) {
    let q = null
    for (let k = 0; k <= 10; k++) { const t = k/10, p = s.at(e*(1.8+6.4*t),18.5+.75*Math.sin(t*9)+(1-t)*.6,0); if (q) s.D.rod(q,p,.38-.24*t,jade,7,.36-.24*t); q = p }
    s.D.sphere(...s.at(e*1.7,19.5,0),.55,.45,.4,jade,7,5)
  }
  pole(s,0,-7,14,24)
  for (const e of [-1,1]) { s.trim(e*17,0,32,22,.12,26,grass); for (let k = 0; k < 9; k++) s.D.sphere(...s.at(e*17+((k*7)%19)-9,.7,21+k*2.7),.9,.75,.9,{color:k%2 ? 0x4f8c46 : 0x6aa052,kind:'leaf'},7,4) }
  s.trim(0,0,32,9,.1,34,stone)
  return s.done()
}

// The walking street, from Lê Lợi down to the river: paved in bands of
// granite, with its fountains, lily pond, planters, screens and the kiosks.
function walkway() {
  const {from,way,t0,t1,half,d} = WALK, mid = (t0+t1)/2, l = t1-t0
  const s = new Site(from[0]+way[0]*mid+way[1]*d,from[1]+way[1]*mid-way[0]*d,way)
  const pale = paint(0xcdc3b8,'stone'), rose = paint(0xa98f8a,'stone'), grey = paint(0x8a8590,'stone')
  s.mass(0,0,2*half,l,0,.2,pale)
  for (let v = -l/2+4; v < l/2-2; v += 8) s.trim(0,.2,v,2*half-1.6,.015,2.2,Math.round(v)%3 ? rose : grey)
  for (const e of [-1,1]) {
    s.trim(e*(half-.25),.2,0,.5,.06,l,grey)
    for (let k = 0; k < 34; k++) {
      const v = -l/2+10+k*(l-20)/33, u = e*(half-2)
      // Planters with seats round them, and lamp posts between.
      if (k%2) { s.mass(u,v,2,4.6,.2,.75,stone,{far:false}); s.D.sphere(...s.at(u,1.25,v),.95,.8,2.1,{color:k%4 === 1 ? 0x4f8c46 : 0x3f7a3e,kind:'leaf'},8,5); for (let q = 0; q < 6; q++) s.D.sphere(...s.at(u+(q%2-.5)*.9,1.85,v-1.5+q*.6),.2,.16,.2,{color:[0xf2c230,0xe85a6a,0xf4f0e6][k%3],kind:'cloth',glow:.05},5,3) }
      else { s.drum(u,v,.1,.2,7,{color:0x3a4250,kind:'iron'},{sides:6}); for (const q of [-.8,.8]) s.trim(u+q,6.8,v,1.3,.14,.4,paint(0xffedc8,'light',-1.1)) }
    }
  }
  // Water: two rows of jets out of the paving, lit from below.
  for (const c of [-150,60]) {
    s.trim(0,.2,c,13,.03,34,water)
    for (const u of [-4,4]) for (let k = 0; k < 12; k++) { const h = 1.6+1.7*Math.abs(Math.sin(k*1.1+u)); s.D.rod(s.at(u,.2,c-15+k*2.7),s.at(u,.2+h,c-15+k*2.7),.11,{color:[0xbfe9ff,0xffb7dc,0xc9ffd2][k%3],kind:'light',glow:-.5},5,.03) }
  }
  // The lily pond.
  s.mass(0,150,15,30,.2,.7,stone,{far:false}); s.trim(0,.68,150,14,.06,29,water)
  for (let k = 0; k < 40; k++) { const u = ((k*37)%13)-6, v = 137+((k*53)%27); s.D.rod(s.at(u,.74,v),s.at(u,.77,v),.55+.2*(k%3),{color:k%2 ? 0x4f9a5a : 0x3f8450,kind:'leaf'},9); if (k%4 === 0) s.D.sphere(...s.at(u+.2,1,v),.24,.22,.24,{color:0xf29ac0,kind:'cloth',glow:.1},6,4) }
  // Two big screens and a row of flower-stall kiosks.
  for (const [v,c] of [[-60,0xff7a5a],[205,0x5ab0ff]]) { s.mass(0,v,9,.8,3,8.4,paint(0x23222e,'iron')); s.mass(0,v,.9,.6,.2,3,paint(0x3a3944,'iron'),{far:false}); for (const e of [-1,1]) for (let k = 0; k < 6; k++) s.trim(-3.6+k*1.44,3.4,v+e*.44,1.4,4.6,.04,paint([c,0xffd36a,0xf6f0e2][(k+(e > 0 ? 0 : 1))%3],'light',-.7)) }
  for (let k = 0; k < 6; k++) { const v = -230+k*88, u = k%2 ? 6 : -6, c = paint([0xd9483b,0x2f7f9e,0xe9b23c][k%3],'cloth'); s.mass(u,v,2.6,2.6,.2,2.6,white,{top:c,far:false}); s.roof(u,v,3.8,3.8,2.6,3.7,.3,.3,c,{step:1}); s.trim(u,1,v+1.35,2.1,1.1,.1,lit) }
  return s.done()
}

// Uncle Ho's bronze before the City Hall, on its square of flowers.
function uncleHo() {
  const s = new Site(-309,-479,[.731,.683]), bronze = {color:0xa87a4a,kind:'iron'}
  s.mass(0,0,24,46,0,.2,paint(0xcdc3b8,'stone'))
  s.mass(0,-6,5,5,.2,1.2,stone); s.mass(0,-6,3.2,3.2,1.2,4,paint(0xa4523f,'stone'))
  s.drum(0,-6,.95,4,7.2,bronze,{top:.72}); s.drum(0,-6,.72,7.2,9.3,bronze,{top:.85}); s.D.sphere(...s.at(0,10.1,-6),.52,.66,.55,bronze,10,8)
  s.D.rod(s.at(.8,9,-6),s.at(1.3,7.9,-5.4),.24,bronze,7,.2); s.D.rod(s.at(1.3,7.9,-5.4),s.at(1.7,9.2,-4.7),.2,bronze,7,.14)
  s.D.rod(s.at(-.8,9,-6),s.at(-1.1,7,-5.9),.24,bronze,7,.18)
  for (const r of [4.6,6]) for (let k = 0; k < 26; k++) { const a = k*Math.PI/13; s.D.sphere(...s.at(Math.sin(a)*r,.5,-6+Math.cos(a)*r),.5,.36,.5,{color:r < 5 ? 0xf2c230 : 0xd9404a,kind:'cloth',glow:.05},5,3) }
  for (const e of [-1,1]) { s.trim(e*9,.2,4,3.4,.5,26,grass); for (let k = 0; k < 9; k++) s.D.sphere(...s.at(e*9,1,-8+k*3),.8,.7,.8,{color:0x4f8c46,kind:'leaf'},6,4) }
  return s.done()
}

// Trần Hưng Đạo over the Mê Linh roundabout, his hand to the river.
function general() {
  const s = new Site(232,-394,[.87,.49]), bronze = {color:0x6f7f72,kind:'iron'}
  s.D.rod(s.at(0,0,0),s.at(0,.3,0),19,{color:0x5a8a48,kind:'leaf'},32); s.D.rod(s.at(0,.3,0),s.at(0,.42,0),11,{color:0xd9cdb8,kind:'stone'},28); s.D.rod(s.at(0,.42,0),s.at(0,.5,0),9.6,{color:0x4aa0ac,kind:'glass',glow:.1},28)
  s.mass(0,0,5,5,0,2,stone); s.roof(0,0,4,4,2,11,2.4,2.4,stone,{step:1.5}); s.mass(0,0,3.2,3.2,11,11.7,stone)
  s.drum(0,0,1.05,11.7,14.6,bronze,{top:.7}); s.drum(0,0,.72,14.6,16.6,bronze,{top:.9}); s.D.sphere(...s.at(0,17.4,0),.5,.62,.52,bronze,9,7)
  s.D.rod(s.at(0,17.7,0),s.at(0,18.7,0),.5,bronze,8,.1)
  s.D.rod(s.at(.9,16.2,0),s.at(1.7,15.6,2.4),.24,bronze,7,.16); s.D.rod(s.at(-.9,16.2,0),s.at(-1.3,14.4,.3),.26,bronze,7,.2); s.D.rod(s.at(-1.3,14.5,.7),s.at(-1.2,12,-1.1),.09,bronze,5)
  return s.done()
}

// Bạch Đằng quay: the sail roofs of the waterbus pier, flags, and boats.
function quay() {
  const s = new Site(270,-247,[.99,-.05]), sail = {color:0xf6f1e6,kind:'cloth'}, deck = paint(0xa9a0a0,'stone')
  s.mass(0,0,150,24,0,.18,deck)
  for (let k = 0; k < 19; k++) { const u = -72+k*8; s.trim(u,.18,0,.4,.015,23,paint(0x877e86,'stone')); s.trim(u,.18,11.6,.12,1.05,.12,steel) }
  s.trim(0,1.2,11.6,148,.1,.12,steel); s.trim(0,.7,11.6,148,.06,.08,steel)
  for (const u of [-48,-24]) {
    for (const [a,b] of [[-9,-7],[9,-7],[-9,7],[9,7]]) s.drum(u+a,b,.16,.18,4.6,steel)
    s.drum(u,0,.2,.18,9.4,steel)
    const top = s.at(u,9.2,0), c = [[-10,4.4,-8],[10,4.4,-8],[10,4.4,8],[-10,4.4,8]].map(([a,y,b]) => s.at(u+a,y,b))
    for (let k = 0; k < 4; k++) { const p = c[k], q = c[(k+1)%4], m = [(p[0]+q[0])/2,STREET+5.6,(p[2]+q[2])/2]; s.D.tri(p,m,top,sail); s.D.tri(m,q,top,sail); s.D.tri(m,p,top,sail); s.D.tri(q,m,top,sail) }
  }
  s.mass(20,-4,26,8,.18,4.2,white,{top:paint(0xd9e2e6,'zinc')}); s.arches(6,20,.3,.02,24,3.2,3.3,lit,0,false); s.trim(20,4.2,-1,29,.3,13,white); board(s,20,4.9,4.4,'WATERBUS',1.5,0xffc648)
  for (let k = 0; k < 8; k++) { const u = 42+k*4; pole(s,u,9,.18,9.5) }
  for (let k = 0; k < 9; k++) { s.trim(-66+k*16,.2,-9,5,.55,1.8,stone); s.D.sphere(...s.at(-66+k*16,1.1,-9),2.2,.6,.8,{color:0x4f8c46,kind:'leaf'},7,4) }
  return s.done()
}
// Waterbuses and a dinner boat, moored in the stream.
function boats() {
  const s = new Site(306,-250,[1,0]), low = WATER-STREET, hull = paint(0xf2c02e,'paint'), pale = paint(0xf4f0e6,'paint')
  s.mass(0,-4,34,5,low-.6,low+1.1,paint(0x5b6470,'iron')); s.trim(-14,low+1.1,-9.5,3,.3,9,paint(0x8d949c,'iron'))
  for (const [u,v] of [[-8,3],[13,3.4]]) { s.mass(u,v,18,4.4,low-.5,low+1.4,hull); s.mass(u-.5,v,13,3.6,low+1.4,low+3.4,pale); s.trim(u-.5,low+1.9,v,13.1,1,3.7,dark); s.trim(u,low+3.4,v,15,.18,4.4,hull) }
  const u = 46, v = 14
  s.mass(u,v,44,9,low-.5,low+2.2,paint(0x8a3a30,'wood')); for (const [w,y] of [[38,2.2],[34,5.4]]) { s.mass(u-1,v,w,7.6,low+y,low+y+3,pale); s.trim(u-1,low+y+.7,v,w+.1,1.4,7.7,lit); s.trim(u-1,low+y+3,v,w+2,.24,9,tile) }
  s.roof(u-1,v,30,7,low+8.6,low+11,20,1,tile,{step:1})
  for (let k = 0; k < 24; k++) s.D.sphere(...s.at(u-18+k*1.5,low+8.9,v-4.6),.16,.16,.16,{color:k%2 ? 0xffd070 : 0xff6a5a,kind:'light',glow:.7},5,3)
  return s.done()
}

const around = (ring) => (x,z) => { let inside = false; for (let i = 0, n = ring.length/2, j = n-1; i < n; j = i++) if ((ring[2*i+1] > z) !== (ring[2*j+1] > z) && x < (ring[2*j]-ring[2*i])*(z-ring[2*i+1])/(ring[2*j+1]-ring[2*i+1])+ring[2*i]) inside = !inside; return inside }
const plot = (x,z,front,w,d) => around(new Site(x,z,front).ring(0,0,w,d))
// at: on a tile that has buildings, since the close model comes with it; the
// quay's own stretch of river has none.
export const centre = [
  {id:'vietcombank',name:'Vietcombank Tower',at:[130,-432],bins:[8],build:vietcombank},
  {id:'saigoncentre',name:'Saigon Centre',at:[-402,-134],bins:[9],build:saigonCentre},
  {id:'takashimaya',name:'Saigon Centre – khu mua sắm',at:[-387,-165],bins:[10],build:store},
  {id:'timessquare',name:'Times Square',at:[47,-242],bins:[11],build:timesSquare},
  {id:'vincom',name:'Vincom Đồng Khởi',at:[-268,-711],bins:[12],build:vincom},
  {id:'dinhdoclap',name:'Dinh Độc Lập',at:[-973,-592],bins:[13],build:palace},
  {id:'rex',name:'Khách sạn Rex',at:[-362,-416],bins:[14],build:rex},
  {id:'caravelle',name:'Khách sạn Caravelle',at:[-73,-496],bins:[15],build:caravelle},
  {id:'cafe42',name:'Chung cư 42 Nguyễn Huệ',at:[-13,-266],bins:[16],build:cafes},
  {id:'majestic',name:'Khách sạn Majestic',at:[179,-133],bins:[17],build:majestic},
  {id:'grand',name:'Grand Hotel',at:[194,-203],bins:[18],build:grand},
  {id:'nharong',name:'Bến Nhà Rồng',at:[269,385],bins:[19],contains:plot(262,365,[-.42,-.907],62,92),build:nhaRong},
  {id:'melinh',name:'Tượng đài Trần Hưng Đạo',at:[232,-394],bins:[],contains:plot(232,-394,[0,1],44,44),build:general},
  {id:'sunwah',name:'Sunwah Tower',at:[-122,-216],bins:[20],build:sunwah},
  {id:'continental',name:'Khách sạn Continental',at:[-198,-574],bins:[],contains:plot(-198,-574,minus(A),66,56),build:continental},
  {id:'nguyenhue',name:'Phố đi bộ Nguyễn Huệ',at:[-25,-216],bins:[],contains:(x,z) => onWalk(x,z,1),build:walkway},
  {id:'bacho',name:'Tượng đài Bác Hồ',at:[-309,-479],bins:[],contains:plot(-309,-479,[.731,.683],28,50),build:uncleHo},
  {id:'bachdang',name:'Bến Bạch Đằng',at:[250,-247],bins:[],contains:plot(270,-247,[.99,-.05],152,26),build:quay},
  {id:'tau',name:'Bến tàu thuỷ',at:[250,-250],bins:[],contains:() => false,build:boats}
]
