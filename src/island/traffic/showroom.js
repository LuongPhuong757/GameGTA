// The rare cars in the city the soldier has to himself: here and there one
// in place of an ordinary one at the kerb, and a few that always stand in
// the same spot. The same ones every time. Before the fleet is made
// (./index.js), which then draws and files them as it does all others.
import {rng} from '../../world/batch.js'
import {envelope} from '../../world/street/fleet.js'
import {rounds,inside} from '../../soldier/body.js'
import {RARE} from '../../soldier/garage.js'
import {SPECS,PAINTS,refitRare} from '../manhattan/rare.js'

// One in so many; how far apart two of a kind stand, and any two.
export const ONE_IN = 15, KIND = 100, ANY = 14
// Where one always stands: {x, z, yaw, kind, and its paint or by lot}. All are kerbside places about
// the street he starts in: one down that street, the others some two hundred
// metres off, each another way, so that they are to be come upon and not
// had by asking. The map's own come with it (ctx.showcars).
export const SPOTS = [{x:56.3,z:47.5,yaw:Math.PI,kind:'bull',paint:0xe8b400},{x:-112.64,z:-113.31,yaw:0,kind:'g'},{x:204.7,z:164.09,yaw:0,kind:'grand'},{x:-120.88,z:138.64,yaw:0,kind:'nine'},{x:213.6,z:-78.04,yaw:0,kind:'saloon'}]
const PLAIN = ['sedan','hatch','mpv','wagon','taxi'], CELL = 128

export function showroom(ctx, made) {
  const models = made.models = {...made.models,...SPECS}, size = car => models[car.type]?.size ?? envelope[car.type]
  const r = rng(9119), {parked} = made, cells = new Map(), rares = new Map()
  const key = (x, z, c) => Math.floor(x/c)*65536+Math.floor(z/c)
  const file = (map, c, car) => { const k = key(car.x,car.z,c); map.has(k) ? map.get(k).push(car) : map.set(k,[car]) }
  const about = (map, c, x, z, act) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of map.get(key(x+i*c,z+j*c,c)) ?? []) act(o) }
  // Clear of all that stands by it, with a hand's breadth to spare.
  const fits = car => {
    const own = rounds(car,size(car))
    let clear = true
    about(cells,16,car.x,car.z,o => { if (o !== car && !o.away && own.some(([x,z,w]) => inside(o,size(o),x,z,w+.12))) clear = false })
    return clear
  }
  const paint = kind => PAINTS[kind][Math.floor(r()*PAINTS[kind].length)]
  for (const car of parked) file(cells,16,car)

  const always = [...SPOTS,...ctx.showcars ?? []].filter(s => SPECS[s.kind]).map(({x,z,yaw = 0,kind,paint:own}) => ({x,z,dx:Math.sin(yaw),dz:Math.cos(yaw),type:kind,paint:own ?? paint(kind),show:true}))
  for (const car of always) {
    // Whatever was parked there has gone.
    const own = rounds(car,size(car))
    about(cells,16,car.x,car.z,o => { if (!o.show && own.some(([x,z,w]) => inside(o,size(o),x,z,w+.12))) o.away = true })
    file(cells,16,car)
    file(rares,CELL,car)
  }
  let due = 0
  const gap = {}
  for (const car of parked) {
    if (car.away || car.type === 'bus' || car.type === 'truck') continue
    due = Math.min(3,due+1/ONE_IN)
    // Cars left in the road stay as they are: others are to get by them.
    if (r() > due*.35 || car.left || !PLAIN.includes(car.type)) continue
    for (const kind of RARE) gap[kind] = Infinity
    let any = Infinity
    about(rares,CELL,car.x,car.z,o => { const d = Math.hypot(o.x-car.x,o.z-car.z); gap[o.type] = Math.min(gap[o.type],d); any = Math.min(any,d) })
    if (any < ANY) continue
    // Any kind that has none near, by lot.
    const free = RARE.filter(kind => gap[kind] >= KIND)
    if (!free.length) continue
    const was = car.type
    car.type = free[Math.floor(r()*free.length)]
    if (!fits(car)) { car.type = was; continue }
    car.paint = paint(car.type)
    file(rares,CELL,car)
    due--
  }
  let n = 0
  for (const car of parked) if (!car.away) parked[n++] = car
  parked.length = n
  parked.push(...always)
  const {refit} = made
  made.refit = (...fleet) => { refit?.(...fleet); refitRare(...fleet) }
  return made
}
