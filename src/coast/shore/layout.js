// Where the beaches and the harbour on the Hudson lie, as plain data: read
// by the page, by the tile workers (which leave the city's own sheds and
// river walk out of them) and by the maps.
//
// A beach is laid in a frame of its own: u along the shore, v out over the
// water, from a point on the old shoreline. x runs up the avenues and z
// across the island, the river on the low side.
import {STREET,WATER} from '../../island/water/kit.js'
import {inside} from '../../island/polygon.js'
import {saigon,bay} from '../../island/city.js'

// Manhattan alone has them.
export const here = !saigon && !bay

// L: how long; back: where the sand begins (v); flat, bow: how far out it
// stays level, at its ends and more in the middle; fall: its slope, metres
// a metre, down under the water to `deep` below the surface. spit: where
// (u) a point of the old shore runs out, how far more, and how broad.
const beach = o => ({bow:0,fall:.125,deep:1.02,...o,c:Math.cos(o.yaw),s:Math.sin(o.yaw)})
export const WEST = beach({name:'West Beach',x:-195,z:-1933,yaw:Math.PI,L:266,back:-14,flat:13,bow:6})
export const COVE = beach({name:'Pebble Cove',x:-2240,z:-1170,yaw:Math.atan2(-151,-320),L:120,back:-20,flat:10,bow:-7,fall:.16,spit:[-32,6.5,12],pebble:true})
export const SUNSET = beach({name:'Sunset Beach',x:2480,z:-1950.5,yaw:Math.PI,L:206,back:-22,flat:5,bow:4,fall:.115})
export const BEACHES = [WEST,COVE,SUNSET]

export const world = (b,u,v) => [b.x+u*b.c+v*b.s,b.z-u*b.s+v*b.c]
export const local = (b,x,z) => [(x-b.x)*b.c-(z-b.z)*b.s,(x-b.x)*b.s+(z-b.z)*b.c]
// Where the level sand ends, where the water stands, and where the bed is
// too deep to walk.
export const brink = (b,u) => b.flat+b.bow*Math.cos(Math.PI*u/b.L)+(b.spit ? b.spit[1]*Math.exp(-(((u-b.spit[0])/b.spit[2])**2)) : 0)
export const reach = b => (STREET-WATER+b.deep)/b.fall
export const waterline = (b,u) => brink(b,u)+(STREET-WATER-.04)/b.fall
// How high the sand is walked on, at a point of its frame.
export const level = (b,u,v) => STREET-Math.max(0,v-brink(b,u))*b.fall

// The level sand past the old shoreline is land, to stand on as a street is.
function shelf(b) {
  const out = [], n = 24
  for (const [u,v] of [[b.L/2,-3],[-b.L/2,-3]]) out.push(...world(b,u,v))
  for (let k = 0; k <= n; k++) { const u = b.L*(k/n-.5); out.push(...world(b,u,brink(b,u))) }
  return out
}

// The harbour beside the west beach: a stone quay at the foot of W 34 St,
// and a breakwater from it, out and round, to the lighthouse.
export const QUAY = {x0:-48,x1:172.6,z0:-1992,z1:-1899}
// The breakwater's middle line, and half its way's width.
export const MOLE = {path:[[-54,-1930],[-54,-2112],[30,-2134]],half:3}
export const LIGHT = {x:34,z:-2135}
// The river's edge as it was here, corner by corner: the quay fills it.
const quay = [QUAY.x0,-1930,QUAY.x0,QUAY.z0,QUAY.x1,QUAY.z0,QUAY.x1,-1911,54,-1911,54,-1930]
const mole = (() => {
  const [[ax,az],[bx,bz],[cx,cz]] = MOLE.path, h = MOLE.half, l = Math.hypot(cx-bx,cz-bz), dx = (cx-bx)/l, dz = (cz-bz)/l
  // How far the corner's two sides run past its middle, one out, one in.
  const t = (1+dz)/dx*h
  return [ax-h,az,bx-h,bz-t,cx+dz*h,cz-dx*h,cx-dz*h,cz+dx*h,bx+h,bz+t,ax+h,az]
})()
const round = Array.from({length:12},(_,k) => [LIGHT.x+6*Math.cos(k*Math.PI/6),LIGHT.z+6*Math.sin(k*Math.PI/6)]).flat()
// Land the island did not have (../../island/water/index.js, land).
export const SHELVES = {west:[shelf(WEST)],marina:[quay,mole,round],cove:[shelf(COVE)],sunset:[shelf(SUNSET)]}
export const lands = () => here ? Object.values(SHELVES).flat() : []

// What the ground is cleared of. The west beach and the quay are one strip
// from the highway to the river.
const STRIP = [-329,-1900,-329,-1965,QUAY.x1,-1965,QUAY.x1,-1900]
const plot = (b,more = 0) => [[-b.L/2-more,b.back-6],[-b.L/2-more,40],[b.L/2+more,40],[b.L/2+more,b.back-6]].flatMap(([u,v]) => world(b,u,v))
const PLOTS = here ? [STRIP,plot(COVE),plot(SUNSET)] : []
export const cleared = (x,z) => PLOTS.some(r => inside([r],x,z))
// The river walk's run from a to b, as the stretches of it left standing:
// [from, to] in metres along it.
export function kept(ax,az,bx,bz) {
  const len = Math.hypot(bx-ax,bz-az)
  if (!PLOTS.length || Math.min(az,bz) > -1000) return [[0,len]]
  const n = Math.ceil(len), out = []
  let from = null, any = false
  for (let k = 0; k <= n; k++) {
    const t = Math.min(1,k/n), gone = cleared(ax+(bx-ax)*t,az+(bz-az)*t)
    any ||= gone
    if (!gone && from === null) from = k ? t*len : 0
    if (from !== null && (gone || k === n)) { const to = gone ? Math.max(from,(k-1)/n*len) : len; if (to-from >= 4) out.push([from,to]); from = null }
  }
  return any ? out : [[0,len]]
}

// The pontoons: decks afloat, their tops this far over the water.
export const AFLOAT = .55
// Two walkways out from the quay, x and how far; their fingers' rows; and
// the head across the end of the second, where the water scooters lie.
export const PIERS = [
  {x:16,z0:-2006,z1:-2094,rows:[-2022,-2038,-2054,-2070,-2086]},
  {x:78,z0:-2006,z1:-2072,rows:[-2022,-2040,-2058]}
]
export const FINGER = 12.5
export const HEAD = {x:78,z:-2073.5,w:30,d:3}
// The walk out over the sunset beach.
export const JETTY = {u:0,from:-6,to:84,half:2.6,head:8.5}

// What lies ready to be driven, for whoever builds it: the bow points along
// (sin yaw, cos yaw). Each lies along its pontoon (the scooters, their sterns to it), near enough to step into
// from it: a boat's middle under two metres off the edge, a scooter's 1.3;
// the two at the beach where one can still stand beside them.
export const MOORINGS = [
  ...[-2024.5,-2042.5].flatMap(z => [{x:88.5,z,yaw:Math.PI/2,kind:'boat'},{x:67.5,z,yaw:-Math.PI/2,kind:'boat'}]),
  {x:2487.1,z:-2009,yaw:Math.PI,kind:'boat'},
  ...[68,72.5,77].map(x => ({x,z:-2076.9,yaw:Math.PI,kind:'ski'})),
  {x:-92,z:-1977.8,yaw:Math.PI,kind:'ski'},{x:-99,z:-1978.3,yaw:Math.PI,kind:'ski'}
]
export const SHOWCARS = ['g','nine','bull','grand'].map((kind,i) => ({x:68+i*4.4,z:-1920,yaw:0,kind}))
// The harbour's yard, kept open: [x0, z0, x1, z1].
export const YARD = [124,-1988,166,-1956]
