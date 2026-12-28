// Where everything on the coral island stands: a low bar of white sand in the
// mouth of the Hudson, a lagoon round it and a reef round that. Told in the
// island's own frame, u along the river and v across it toward Manhattan, in
// metres from its middle; `world` puts a point on the map. The shape of the
// ground is one function, `ground`: the drawn sand, the sea's colour and what
// is walked on are all read from it. Plain data: any thread.
import {rng} from '../../world/batch.js'

export const WATER = -22.2
export const PLACE = {name:'Đảo San Hô',x:-3890,z:-1575,yaw:.43}
const C = Math.cos(PLACE.yaw), S = Math.sin(PLACE.yaw)
export const world = (u,v) => [PLACE.x+u*C+v*S,PLACE.z-u*S+v*C]
export const local = (x,z) => { const a = x-PLACE.x, b = z-PLACE.z; return [a*C-b*S,a*S+b*C] }

const clamp = (x,a,b) => Math.min(Math.max(x,a),b)
export const smooth = (a,b,x) => { const t = clamp((x-a)/(b-a),0,1); return t*t*(3-2*t) }
// Soft noise, 0 to 1, about one bump to each unit.
const grain = (i,j) => { let h = Math.imul(i,374761393)+Math.imul(j,668265263)|0; h = Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/4294967296 }
export function noise(x,y) {
  const i = Math.floor(x), j = Math.floor(y), a = x-i, b = y-j, p = a*a*(3-2*a), q = b*b*(3-2*b)
  return (grain(i,j)*(1-p)+grain(i+1,j)*p)*(1-q)+(grain(i,j+1)*(1-p)+grain(i+1,j+1)*p)*q
}

// A smooth line through points, `step` metres between its own.
export function through(points,step,closed = false) {
  const n = points.length, at = k => points[closed ? (k+n)%n : clamp(k,0,n-1)], fine = []
  for (let k = 0; k < (closed ? n : n-1); k++) for (let i = 0; i < 24; i++) {
    const t = i/24, [a,b,c,d] = [at(k-1),at(k),at(k+1),at(k+2)]
    fine.push([0,1].map(m => .5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t*t+(3*b[m]-a[m]-3*c[m]+d[m])*t*t*t)))
  }
  fine.push(closed ? fine[0] : points[n-1])
  const run = [0]
  for (let k = 1; k < fine.length; k++) run.push(run[k-1]+Math.hypot(fine[k][0]-fine[k-1][0],fine[k][1]-fine[k-1][1]))
  const total = run.at(-1), count = Math.round(total/step), out = []
  for (let i = 0, k = 1; i < count+(closed ? 0 : 1); i++) {
    const s = Math.min(total,total*i/count)
    while (k < run.length-1 && run[k] < s) k++
    const t = (s-run[k-1])/(run[k]-run[k-1] || 1)
    out.push([fine[k-1][0]+(fine[k][0]-fine[k-1][0])*t,fine[k-1][1]+(fine[k][1]-fine[k-1][1])*t])
  }
  return out
}

// The waterline: the island, and the bar of sand that tails off it.
export const SHORE = through([
  [128,-8],[122,-30],[100,-47],[66,-58],[28,-62],[-12,-60],[-50,-55],[-84,-43],[-108,-25],[-130,-5],
  [-152,8],[-177,17],[-203,30],[-227,49],[-241,68],[-242,76],[-236,75],[-219,63],[-197,49],[-171,39],[-146,34],[-124,35],
  [-100,43],[-72,54],[-40,61],[-8,56],[22,49],[50,51],[78,50],[102,38],[120,15]
],3.4,true)

// Metres to the waterline, less than none in the water. Each square of the
// map keeps the few stretches of it that can be the nearest there.
const SQUARE = 12, squares = new Map()
const within = (u,v) => {
  let c = false
  for (let i = 0, j = SHORE.length-1; i < SHORE.length; j = i++) {
    const [ax,ay] = SHORE[j], [bx,by] = SHORE[i]
    if ((ay > v) !== (by > v) && u < (bx-ax)*(v-ay)/(by-ay)+ax) c = !c
  }
  return c
}
function toward(i,u,v) {
  const [ax,ay] = SHORE[i], [bx,by] = SHORE[(i+1)%SHORE.length], dx = bx-ax, dy = by-ay
  const t = clamp(((u-ax)*dx+(v-ay)*dy)/(dx*dx+dy*dy),0,1), p = ax+dx*t-u, q = ay+dy*t-v
  return p*p+q*q
}
function squareAt(u,v) {
  const i = Math.floor(u/SQUARE), j = Math.floor(v/SQUARE), key = (i+512)*1024+j+512
  let s = squares.get(key)
  if (!s) {
    const x = (i+.5)*SQUARE, y = (j+.5)*SQUARE, d = SHORE.map((p,k) => Math.sqrt(toward(k,x,y))), least = Math.min(...d), half = SQUARE*.7072
    s = {list:d.flatMap((e,k) => e <= least+2*half ? [k] : []),side:least > half ? within(x,y) ? 1 : -1 : 0}
    squares.set(key,s)
  }
  return s
}
export function inland(u,v) {
  const {list,side} = squareAt(u,v)
  let best = Infinity
  for (const k of list) best = Math.min(best,toward(k,u,v))
  return Math.sqrt(best)*(side || (within(u,v) ? 1 : -1))
}

// The reef's edge: an oval that wanders; metres inside it.
export const REEF = {u:22,a:326,b:204}
export function lagoon(u,v) {
  const x = (u-REEF.u)/REEF.a, y = v/REEF.b, r = Math.hypot(x,y) || 1e-6, a = Math.atan2(y,x)
  const edge = 1+.035*Math.sin(3*a+.6)+.026*Math.sin(5*a+2.1)+.016*Math.sin(11*a)+.010*Math.sin(23*a+1)
  // How long a step outward is, in metres.
  return (edge-r)*Math.hypot(x/r*REEF.a,y/r*REEF.b)
}
// Past this oval the sea is the river's own (sea.js cuts it out of that).
export const SHEET = {u:22,a:404,b:282}

// The way in for boats: straight out from the jetty through the reef.
export const JETTY = {u:20,from:36,to:112,width:3.4,head:[30,8]}
export const CHANNEL = {u:20,width:34,from:92,to:300,depth:3.6}
export const channel = (u,v) => (1-smooth(CHANNEL.width/2,CHANNEL.width/2+13,Math.abs(u-CHANNEL.u)))*smooth(CHANNEL.from-22,CHANNEL.from,v)

// Heights of the sand over the water by metres inland, and under it. What is
// walked on follows these straight stretches; past the last there is only
// swimming.
export const BEACH = [[-17,-.95],[-9,-.60],[-4,-.30],[0,0],[5,.44],[12,1.00],[20,1.36],[30,1.5]]
export const TOP = BEACH.at(-1)[1]
export function slope(d) {
  if (d >= 30) return TOP
  for (let k = 1; k < BEACH.length; k++) if (d <= BEACH[k][0]) {
    const [a,h] = BEACH[k-1], [b,g] = BEACH[k]
    return h+(g-h)*(d-a)/(b-a)
  }
  return TOP
}
// The height of sand, reef or sea bed over the water.
export function ground(u,v,d = inland(u,v)) {
  if (d > -17) return slope(d)-(d < -4 ? .9*channel(u,v)*smooth(-8,-17,d) : 0)
  const q = lagoon(u,v)
  // The lagoon's floor: broad banks and hollows, shallower by the bar.
  const banks = noise(u*.017+40,v*.021+9)*.65+noise(u*.047,v*.052+30)*.35
  let deep = .95+(.45+2.1*banks)*smooth(-17,-58,d)
  // The reef's crest stands up almost to the surface, and then falls away.
  const crest = smooth(46,18,q)*(.62+.38*noise(u*.09+7,v*.09))
  deep += (.75-deep)*crest*.9
  deep += 15*smooth(3,-46,q)
  const way = channel(u,v)
  if (way > 0) deep = Math.max(deep,deep+(CHANNEL.depth-deep)*way)
  return -deep
}
// How much coral grows at a point, 0 to 1.
export function coral(u,v,d = inland(u,v)) {
  const q = lagoon(u,v)
  if (d > -20 || q < -22) return 0
  const belt = smooth(58,24,q)*smooth(-22,0,q), heads = smooth(.63,.75,noise(u*.036+3,v*.041+60))*smooth(-26,-48,d)
  return clamp(Math.max(belt*(.35+.9*noise(u*.06,v*.06+5)),heads*.9)*(1-channel(u,v)*1.4),0,1)
}

// The boardwalk out over the lagoon, and the villas along it: [u, v, yaw]
// where each stands (its deck and steps toward its own +z, the open water).
export const DECK = 1.95
export const WALK = through([[104,-27],[124,-46],[156,-66],[196,-75],[234,-62],[260,-32],[271,8],[262,48],[236,78]],2)
export function villas() {
  const out = []
  const put = (s,side,off = 14.5) => {
    const k = Math.round(s/2), [a,b] = [WALK[k-1],WALK[k+1]], l = Math.hypot(b[0]-a[0],b[1]-a[1])
    const nu = (b[1]-a[1])/l*side, nv = -(b[0]-a[0])/l*side
    out.push({u:WALK[k][0]+nu*off,v:WALK[k][1]+nv*off,yaw:Math.atan2(nu,nv),walk:WALK[k],off})
  }
  for (const s of [66,92,118,144,170,196,222,248]) put(s,1)
  for (const s of [131,183]) put(s,-1)
  const k = WALK.length-1, [a,b] = [WALK[k-1],WALK[k]], l = Math.hypot(b[0]-a[0],b[1]-a[1])
  out.push({u:b[0]+(b[0]-a[0])/l*11.5,v:b[1]+(b[1]-a[1])/l*11.5,yaw:Math.atan2((b[0]-a[0])/l,(b[1]-a[1])/l),walk:b,off:11.5})
  return out
}
// Thatched huts on the sand, facing the water: [u, v, yaw].
export const HUTS = [[-52,-37,Math.PI],[-14,-41,Math.PI-.05],[25,-42,Math.PI-.05],[63,-38,Math.PI-.2],[-64,32,.15],[-34,37,0]]
export const BAR = [58,29,0]

// Two boats lie at the ends of the jetty's head, three water scooters along
// its front, near enough to step into (soldier/afloat). The bow points
// to (sin yaw, cos yaw).
export function moorings() {
  const [w,d] = JETTY.head
  return [[-w/2-1.8,0,'boat'],[w/2+1.8,0,'boat'],[-9,d/2+1.25,'ski'],[0,d/2+1.25,'ski'],[9,d/2+1.25,'ski']].map(([a,b,kind]) => {
    const [x,z] = world(JETTY.u+a,JETTY.to+b)
    return {x,z,yaw:PLACE.yaw+(kind === 'ski' ? Math.PI/2 : 0),kind}
  })
}

// What stands on the sand, so that nothing grows through it.
const taken = [...HUTS.map(([u,v]) => [u,v,6.2]),[BAR[0],BAR[1],8],[JETTY.u,JETTY.from,5],[JETTY.u,JETTY.from+9,4],[WALK[0][0],WALK[0][1],4]]
export const free = (u,v,r = 0) => taken.every(([a,b,c]) => Math.hypot(u-a,v-b) > c+r)
// Where the soldier's enemy has made room for himself (soldier/story/isle.js):
// [u, v, r]. What grew there is left out at the last, so that all the rest
// stands as it did.
export const FELLED = [[-6,-17,13.6],[14,-17,13.6],[-76,-6,11],[-64,-6,11],[70,-8,11],[82,-8,11],[-22,14,6]]
const felled = (u,v,r = 0) => FELLED.some(([a,b,c]) => Math.hypot(u-a,v-b) < c+r)
// The palms: thick in the middle, thin toward the beach, and a few that lean
// out over it. {u, v, y, yaw: which way it leans, lean, tall, kind}
export function palms() {
  const rnd = rng(4021), out = []
  const add = (u,v,d,o) => out.push({u,v,y:slope(d),yaw:rnd()*6.283,lean:.10+rnd()*.24,tall:8.2+rnd()*4.6,kind:Math.floor(rnd()*4),turn:rnd()*6.283,...o})
  for (let k = 0; k < 9000 && out.length < 118; k++) {
    const u = -125+rnd()*245, v = -60+rnd()*118, d = inland(u,v)
    if (d < 15 || rnd() > .15+.85*smooth(15,33,d) || !free(u,v,.6)) continue
    if (out.some(p => Math.hypot(p.u-u,p.v-v) < 4.1-1.2*smooth(24,40,d))) continue
    add(u,v,d)
  }
  // Over the beach, each toward the nearest water.
  const lone = SHORE.map((p,i) => [i,p]).filter(([i,p]) => p[0] > -116)
  for (let i = 4, n = 0; i < lone.length && n < 26; i += 3+Math.floor(rnd()*5)) {
    const [k,[a,b]] = lone[i], q = SHORE[(k+1)%SHORE.length], l = Math.hypot(q[0]-a,q[1]-b), nu = (q[1]-b)/l, nv = -(q[0]-a)/l
    const s = inland(a+nu*4,b+nv*4) > 0 ? 1 : -1, off = 8.5+rnd()*5, u = a+nu*off*s, v = b+nv*off*s
    if (!free(u,v,1) || out.some(p => Math.hypot(p.u-u,p.v-v) < 3.4)) continue
    add(u,v,inland(u,v),{yaw:Math.atan2(-nu*s,-nv*s)+(rnd()-.5)*.9,lean:.50+rnd()*.38,tall:8+rnd()*3.2})
    n++
  }
  return out.filter(p => !felled(p.u,p.v))
}
// Low green under the palms: [u, v, y, yaw, size, hue].
export function shrubs() {
  const rnd = rng(77), out = []
  for (let k = 0; k < 9000 && out.length < 330; k++) {
    const u = -122+rnd()*242, v = -58+rnd()*114, d = inland(u,v), size = .65+rnd()*.75
    if (d < 16.5 || noise(u*.085+11,v*.085) < .53-.22*smooth(20,36,d) || !free(u,v,size*.9)) continue
    if (out.some(p => Math.hypot(p[0]-u,p[1]-v) < 1.25)) continue
    out.push([u,v,slope(d),rnd()*6.283,size,rnd()])
  }
  return out.filter(p => !felled(p[0],p[1],p[4]*.5))
}
