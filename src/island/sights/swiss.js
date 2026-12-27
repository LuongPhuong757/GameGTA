// The Swiss corner of Central Park: a village of chalets at the
// Matterhorn's foot (alps.js), red cabins up to a terrace on its shoulder
// and out over the reservoir, and on the water Lucerne's roofed bridge
// with its tower, and the castle of Chillon.
import {Batch,rng} from '../../world/batch.js'
import {real} from '../real/layers.js'
import {LANE,WALK,CARS,bodies,show} from '../real/village.js'
import {LAKE,ROCK} from './zones.js'
import {Far,Site,STREET,WATER,piece,pad,ground,iron,plant,SPRING} from './kit.js'

const wood = (color,tint) => real('wood',{color,kind:'wood',glow:-.14},tint)
const logs = [wood(0x6b432a,0x8c847c),wood(0x7d5233,0x9a9088),wood(0x553522,0x746c66)], white = real('plaster',{color:0xf3ede0,kind:'ceramic',glow:-.35},0x8c8c8a), white2 = {color:0xe9e4d8,kind:'paint'}
const stone = real('ashlar',{color:0xa79c8a,kind:'stone',glow:-.22},0xa4a29c), rough = real('stone',{color:0x877d70,kind:'stone',glow:-.12},0xaaa8a4), roofs = real('roof',{color:0x8a4a34,kind:'tar'},0xb47560), slate = real('roof',{color:0x5a5652,kind:'tar'}), dark = real('beam',{color:0x3b2a1f,kind:'wood'},0x807a74)
const cabin = {color:0xc4202a,kind:'paint'}, lawn = real('turf',{color:0x5d8f3a,kind:'leaf'},0x9a9a90), cobble = real('cobble',{color:0x968e82,kind:'stone'},0x8c8a88)
const pane = k => ({color:k%4 ? 0xffc87c : 0x33424a,kind:'glass',glow:k%4 ? -1.25 : 0})

// Pointed windows all round a tower of radius r, and a cone on it.
function tower(S,u,v,r,h,cone,style = stone,roof = roofs,sides = 16) {
  S.drum(u,-5,v,h+5,r,style,{sides}); S.near.rod([u,h-1.6,v],[u,h,v],r*1.12,style,sides); for (let i = 0; i < sides; i++) { const a = i*2*Math.PI/sides; if (i%2) S.near.box(u+Math.sin(a)*r*1.12,h-1.9,v+Math.cos(a)*r*1.12,.5,.8,.5,rough,a) }
  S.both(b => b.rod([u,h,v],[u,h+cone,v],r*1.24,roof,sides,.05)); for (let i = 0; i < 3; i++) S.drum(u,h+cone*i/3,v,cone/3,r*(1.05-.36*i),null)
  for (let i = 0; i < 6; i++) { const a = i*1.05+.4, y = h*(.35+.2*(i%3)); S.near.box(u+Math.sin(a)*r,y,v+Math.cos(a)*r,.5,1.7,.24,pane(i),a) }
  S.near.rod([u,h+cone-.2,v],[u,h+cone+1.8,v],.08,iron,5); S.near.box(u+.5,h+cone+1.4,v,.95,.6,.04,cabin)
}

const A = CARS, TOP = [3985,-350], KEEP = [4490,-300]
export {WALK}

export function swiss({plain = false} = {}) {
  const S = new Site(plain)
  S.far = new Far()
  const trees = [], rnd = rng(1291), {near,far} = S, put = (x,y,z,yaw,draw) => S.at(x,STREET+y,z,yaw,draw)
  // The village: a cobbled lane, chalets on both sides, the church.
  S.both(b => { pad(b,4078,-486,4160,-226,STREET+.1,lawn); pad(b,LANE.x-7,LANE.from,LANE.x+7,LANE.to,STREET+.13,cobble); pad(b,4096,-370,4146,-318,STREET+.14,cobble) })
  // Its houses, the church and the lane are the detailed ones (real/).
  bodies(S)
  // The fountain before it, flags, and the horn blower's bench.
  put(4120,0,-344,0,() => { S.near.rod([0,0,0],[0,.9,0],3,rough,10); S.near.rod([0,.9,0],[0,.95,0],2.6,{color:0x4a93a5,kind:'ceramic',glow:-.2},10); S.box.plain(...S.world(0,.45,0),4.6,.9,4.6); S.drum(0,.9,0,3.6,.4,stone,{far:false}); })
  for (const z of [-360,-328]) for (const x of [4102,4140]) put(x,0,z,0,() => { S.near.rod([0,0,0],[0,12,0],.12,white,7,.07); for (const s of [1,-1]) { const y = 9.6, q = [[.1,y,0],[2.3,y,.3],[2.3,y+2.2,.3],[.1,y+2.2,0]]; near.quad(...(s > 0 ? q : q.slice().reverse()),cabin); near.box(1.2,y+1.1,.15,1.3,.42,.08,white2); near.box(1.2,y+1.1,.15,.42,1.3,.08,white2) } })

  // The cabins: a station in the village, a terrace on the mountain's
  // shoulder; and the long line on pylons out to the castle.
  const wire = (p,q,n,sag) => {
    const at = t => [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t-sag*4*t*(1-t),p[2]+(q[2]-p[2])*t], l = Math.hypot(q[0]-p[0],q[2]-p[2]), ox = -(q[2]-p[2])/l*2.2, oz = (q[0]-p[0])/l*2.2, yaw = Math.atan2(q[0]-p[0],q[2]-p[2])
    for (const s of [1,-1]) for (let i = 0; i < 10; i++) { const a = at(i/10), c = at((i+1)/10), o = v => [v[0]+s*ox,v[1],v[2]+s*oz]; S.lamps.line(o(a),o(c),.14,0x23262a,1); S.box.list.push({x:(a[0]+c[0])/2+s*ox,y:(a[1]+c[1])/2,z:(a[2]+c[2])/2+s*oz,w:.5,h:.5,d:l/10,yaw,slope:(c[1]-a[1])/(l/10),tag:'building',grip:true,roof:true,camera:true}) }
    for (let i = 0; i < n; i++) { const s = i%2 ? 1 : -1, c = at((i+.7)/(n+.4)); S.at(c[0]+s*ox,c[1]-4.6,c[2]+s*oz,yaw,() => { S.mass(0,0,0,3,3.2,4.2,cabin); near.box(0,2,0,3.06,1.3,3.7,pane(1)); near.box(0,2,0,2.5,1.3,4.26,pane(2)); near.box(0,3.3,0,3.2,.24,4.4,white); near.rod([0,3.3,0],[0,4.7,0],.1,iron,6); near.box(0,.8,2.13,.9,.3,.04,white2); near.box(0,.8,2.13,.3,.9,.05,white2); S.bulb(0,2,0,.5,0xffd8a0,.8) }) }
  }
  put(A[0],0,A[1],0,() => {
    S.mass(0,-.5,0,17,9.5,13,null); far.box(0,4.5,0,17,9,13,logs[1])
    { const n = S.near; S.near = new Batch(); S.gable(17,13,9,17/2*.58,dark,logs[1],{over:1.3}); S.near = n }
    S.mass(0,11,0,2.4,12,2.4,stone); near.box(0,23.1,0,3,.3,3,dark); S.bulb(0,5,7.6,.16,0xffb866,1)
  })
  const mast = [A[0],STREET+22,A[1]], ledge = [TOP[0],STREET+139,TOP[1]]
  wire(mast,ledge,4,3)
  put(TOP[0]-8,132,TOP[1],0,() => { S.mass(0,-8,0,30,8.6,20,rough); S.mass(-5,.6,0,14,5,14,logs[0]); S.gable(14,14,5.6,3.6,dark,logs[0],{v:0}); S.mass(8,.6,0,1.4,7,1.4,stone); for (const s of [1,-1]) near.box(4,1.6,s*9.8,22,.12,.12,dark); near.box(15,1.6,0,.12,.12,19.6,dark); near.box(-5,3,7.05,10,2.4,.1,pane(1)); S.bulb(12,3,0,.9,0xffd8a0,1) })
  const posts = [[4205,-329],[4290,-319],[4378,-309]], stops = [mast,...posts.map(([x,z]) => [x,STREET+44,z]),[KEEP[0]-26,STREET+31,KEEP[1]]]
  for (const [x,z] of posts) put(x,0,z,0,() => { S.drum(0,-5,0,47,1.3,white,{top:.8,sides:10}); S.mass(0,42,0,1.2,1.2,7,iron); near.rod([0,-5,0],[0,.6,0],2.6,stone,10); S.bulb(0,44,0,.5,0xff4a32,1,1.3) })
  stops.slice(1).forEach((q,i) => wire(stops[i],q,2,3.5))

  // The lake's bank: a kerb, and stones laid down into the water.
  {
    const n = LAKE.length/2, at = k => [LAKE[2*((k+n)%n)],LAKE[2*((k+n)%n)+1]], turn = LAKE.reduce((a,_,i) => i%2 ? a : a+LAKE[i]*at(i/2+1)[1]-at(i/2+1)[0]*LAKE[i+1],0) > 0 ? 1 : -1
    // Which way is out over the water at each corner, and the ring drawn in.
    const inward = k => { const [a,c] = [at(k-1),at(k+1)], l = Math.hypot(c[0]-a[0],c[1]-a[1]) || 1; return [-(c[1]-a[1])/l*turn,(c[0]-a[0])/l*turn] }
    const P = (k,d,y) => { const p = at(k), m = inward(k); return [p[0]+m[0]*d,y,p[1]+m[1]*d] }
    for (let k = 0; k < n; k++) {
      const strip = (d0,y0,d1,y1,style) => S.both(b => { const q = [P(k,d0,y0),P(k+1,d0,y0),P(k+1,d1,y1),P(k,d1,y1)]; b.quad(...(turn > 0 ? q : q.reverse()),style) })
      strip(-.9,STREET+.24,.3,STREET+.24,stone); strip(.3,STREET+.24,5.5,WATER-1.2,rough)
      const a = at(k), c = at(k+1), l = Math.hypot(c[0]-a[0],c[1]-a[1])
      if (l < 1.5) continue
      const i0 = P(k,5.5,0), i1 = P(k+1,5.5,0)
      S.ramp([(i0[0]+i1[0])/2,WATER-1.2,(i0[2]+i1[2])/2],[(a[0]+c[0])/2,STREET+.24,(a[1]+c[1])/2],l+1.5,1)
    }
  }

  // The roofed bridge: posts, a flowered rail, a ridge the whole way.
  for (let i = 0; i+1 < WALK.length; i++) {
    const [ax,az] = WALK[i], [cx,cz] = WALK[i+1], l = Math.hypot(cx-ax,cz-az)+2, yaw = Math.atan2(cx-ax,cz-az)
    put((ax+cx)/2,0,(az+cz)/2,yaw,() => {
      const b = S.near, y = 1.3
      S.mass(0,y-.5,0,6,.5,l,logs[1]); S.gable(6,l,y+3.9,2.5,roofs,logs[2],{over:.9})
      for (const s of [1,-1]) {
        S.both(b => b.box(s*2.9,y+.5,0,.16,1,l,logs[0])); S.mass(s*2.9,y,0,.3,1.1,l,null); b.box(s*3.15,y+1.05,0,.4,.3,l,dark)
        for (let v = -l/2+1; v < l/2; v += 3.4) { b.box(s*2.9,y+2,v,.24,4,.24,dark); b.beam([s*2.9,y+3,v],[s*2.9,y+3.9,v+1],.16,.16,dark); b.rod([s*2.4,-5,v],[s*2.5,y-.4,v],.26,dark,6) }
      }
      for (let v = -l/2+2.7; v < l/2; v += 6.8) { b.tri([-2.7,y+3.9,v],[2.7,y+3.9,v],[0,y+6,v],{color:0xd8b06a,kind:'ceramic',glow:-.7}); b.tri([2.7,y+3.9,v-.02],[-2.7,y+3.9,v-.02],[0,y+6,v-.02],{color:0xc98a5a,kind:'ceramic',glow:-.7}); S.bulb(0,y+3.6,v,.34,0xffbf74,1) }
    })
  }
  { const [x,z] = WALK[0]; S.ramp([x-9,STREET+.1,z-2],[x+1,STREET+1.35,z],6,.6); near.beam([x-9,STREET-.2,z-2],[x+1,STREET+1.05,z],6,.6,logs[1],[0,1,0]) }
  // And down from its end into the castle.
  { const [x,z] = WALK.at(-1), a = [x+.6,STREET+1.3,z+.48], c = [x+5.2,STREET+.5,z+4.1]; S.ramp(a,c,5.6,.6); near.beam([a[0],a[1]-.29,a[2]],[c[0],c[1]-.29,c[2]],5.6,.6,logs[1],[0,1,0]) }
  put(4374,0,-414,0,() => tower(S,0,0,8.4,30,17,stone,roofs,8))

  // Chillon: walls to the water, round towers, and the square keep.
  const later = []
  put(KEEP[0],0,KEEP[1],0,() => {
    const b = S.near
    for (let i = 0; i < 40; i++) { const a = i*.157, r = 1+rnd()*.07; b.sphere(Math.cos(a)*44*r,-2.6,Math.sin(a)*30*r,3.6+rnd()*3,2+rnd()*2.2,3.6+rnd()*2,rough,6,4) }
    S.both(b => b.rod([0,-5,0],[0,.5,0],29,rough,20)); S.mass(0,-5,0,80,5.5,48,rough)
    const ring = [[-39,-12],[-26,-25],[2,-28],[30,-24],[40,-6],[37,17],[14,27],[-16,26],[-37,13]]
    ring.forEach(([u,v],i) => {
      const [p,q] = ring[(i+1)%ring.length], l = Math.hypot(p-u,q-v), yaw = Math.atan2(p-u,q-v), h = 13+(i%3)*2.5, gate = i === 8, port = i === 0
      later.push([...S.world((u+p)/2,0,(v+q)/2),yaw,() => { if (gate) { S.mass(0,0,-l*.34,2.4,h,l*.32,stone); S.mass(0,0,l*.34,2.4,h,l*.32,stone); S.mass(0,6.5,0,2.4,h-6.5,l*.4,stone) }
        // Where the roofed bridge comes in: a gate as wide as it.
        else if (port) { S.mass(0,0,(1-l/2)/2-.1,2.4,h,1+l/2-.2,stone); S.mass(0,0,(6.2+l/2)/2,2.4,h,l/2-6.2,stone); S.mass(0,5.4,3.5,2.4,h-5.4,5.6,stone); for (const z of [.55,6.45]) near.box(-1.3,2.7,z,.5,5.4,.7,rough); near.box(-1.3,5.7,3.5,.5,.7,6.6,rough); for (let z = 1.3; z < 6; z += .8) near.box(-.2,4.9,z,.12,1.1,.12,iron) }
        else S.mass(0,0,0,2.4,h,l,stone); for (let z = -l/2+.8; z < l/2; z += 1.9) near.box(.9,h+.55,z,.6,1.1,1.1,stone); for (let z = -l/2+4; z < l/2-2; z += 5) if (!port || z < -1) near.box(-1.24,h*.6,z,.08,1.9,.7,pane(Math.round(z)&3)) }])
    })
    for (const [u,v,r,h,c] of [[-39,-12,5.4,20,11],[2,-28,6,23,13],[40,-6,5.6,21,12],[14,27,6,22,12]]) tower(S,u,v,r,h,c)
    // The keep, and the halls round their courts.
    S.mass(-4,0,2,14,33,14,stone); for (let q = 0; q < 4; q++) { S.both(b => { b.push(-4,0,2,q*Math.PI/2); b.tri([-8.2,33,8.2],[8.2,33,8.2],[0,46,0],roofs); b.pop() }); b.push(-4,0,2,q*Math.PI/2); for (let i = 0; i < 7; i++) b.box((i-3)*2.2,31.6,7.3,.6,1.6,.8,rough); for (const y of [9,17,25]) for (const s of [1,-1]) b.box(s*3,y,7.05,1,2.2,.12,pane(y+s)); b.pop() }
    for (let i = 0; i < 3; i++) { const s = 13-i*4; S.mass(-4,33+i*4.2,2,s,4.2,s,null) }
    // (Between the last hall and the keep a lane leads from the western yard
    // to the southern court; the soldier's game walls it up, story/castle.js.)
    for (const [u,v,w,d,h,yaw] of [[20,-14,13,26,14,Math.PI/2],[24,9,12,22,16,0],[-20,-10,12,16,12,Math.PI/2],[-21.25,14,11,13.5,13,Math.PI/2]]) later.push([...S.world(u,0,v),yaw,() => { S.mass(0,0,0,w,h,d,white); S.gable(w,d,h,w*.62,roofs,white,{over:.6}); near.box(0,.45,0,w+.3,1.1,d+.3,rough); for (const s of [1,-1]) for (let i = 0; i < 4; i++) for (const y of [3.4,8.6]) { const v = (i-1.5)*d/4.4, u = s*(w/2+.05); near.box(u,y,v,.12,1.9,1,pane(i+y)); near.box(u,y-1.1,v,.34,.22,1.6,rough); near.box(u,y+1.1,v,.26,.34,1.6,rough); for (const e of [1,-1]) near.box(u,y,v+e*.66,.24,2,.3,rough); near.box(u,y,v,.2,1.9,.09,dark); near.box(u,y+.25,v,.2,.09,1,dark) } }])
    // The courts' paving, and the balcony over the southern one.
    S.both(b => ground(b,ring.flat(),.54,cobble))
    S.mass(-4,4,10.4,6.4,.4,2.8,stone); for (const s of [1,-1]) near.box(-4+s*2.3,3.3,9.9,.5,1.5,1.7,rough)
    // Its rail is iron, to be seen through.
    { const rail = (u,v,w,d) => { for (const y of [4.5,5.38]) near.box(u,y,v,w,.08,d,iron); const n = Math.round(Math.max(w,d)/.32); for (let i = 0; i <= n; i++) near.box(u+(w > d ? (i/n-.5)*w : 0),4.92,v+(d > w ? (i/n-.5)*d : 0),.04,.92,.04,iron); S.mass(u,4.4,v,Math.max(w,.12),1,Math.max(d,.12),null) }; rail(-4,11.7,6.2,.06); rail(-7.1,10.4,.06,2.6); rail(-.9,10.4,.06,2.6) }
    near.box(-4,5.85,9.04,2,2.9,.14,{color:0x9a6c3c,kind:'wood'}); near.box(-4,7.5,9.1,2.8,.45,.34,rough); for (const s of [1,-1]) { near.box(-4+s*1.2,5.85,9.08,.4,2.9,.26,rough); near.box(-4+s*2.35,6.1,9.1,1,3.2,.06,cabin); near.box(-4+s*2.35,6.4,9.14,.62,.2,.05,white2); near.box(-4+s*2.35,6.4,9.14,.2,.62,.05,white2); S.bulb(-4+s*1.62,6.6,9.5,.13,0xffb866,1) }
    for (let i = 0; i < 12; i++) S.bulb(Math.cos(i*.52)*45,.1,Math.sin(i*.52)*31,.9,0xffb860,1)
    near.rod([-4,45.6,2],[-4,52,2],.14,iron,6); near.box(-2.5,50.6,2,3,2,.06,cabin); near.box(-2.5,50.6,2,1.2,.4,.1,white); near.box(-2.5,50.6,2,.4,1.2,.1,white)
  })
  for (const a of later) S.at(...a)
  // Sails out on the lake.
  for (const [x,z,yaw] of [[4390,-240,.4],[4600,-380,1.9],[4680,-200,2.6],[4570,-150,.9],[4760,-330,4],[4440,-520,5.1]]) put(x,WATER-STREET+.05,z,yaw,() => {
    S.near.sphere(0,.3,0,1.1,.7,3.6,white,10,5); S.mass(0,0,0,1.8,1,6,null,{tag:'pier'}); near.rod([0,.6,.3],[0,10.4,.3],.08,logs[1],6); S.mass(0,1,.3,.4,9.4,.4,null)
    for (const s of [1,-1]) { const q = [[.05,1.5,.1],[1,1.5,-3.1],[.05,10,.2]], j = [[0,1.3,.6],[.5,1.3,3.4],[0,8.4,.4]]; near.tri(...(s > 0 ? q : q.slice().reverse()),white); near.tri(...(s > 0 ? j : j.slice().reverse()),x%20 ? cabin : white) }
  })
  for (let i = 0; i < 6; i++) plant(trees,rnd,4148+rnd()*6,STREET,-396-i*14,10+rnd()*4,SPRING)
  return piece('Switzerland',S,trees,{plain,empty:new Batch(),centre:[4260,0,-340],reach:480,land:[[ROCK]],photo:true,extra:(ctx,{paint}) => show(ctx,paint)})
}
