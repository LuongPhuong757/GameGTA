// The island's traffic: the city's own fleet (world/street/fleet.js), its
// cars, lights and timing, driven round the island's circuits
// (./routes.js) in place of the city's grid, and its parked cars along
// the island's kerbs. Cars on the move are bodies the player can land on,
// as in the city; a parked car's body comes and goes with its tile.
import {fleet,kerbBody} from '../../world/street/fleet.js'
import {optics} from '../../world/street/light.js'
import {traffic} from './routes.js'
import {onPhone} from '../plan.js'
import {TILE} from '../format.js'
import {saigon} from '../city.js'
import {localise} from '../saigon/fleet.js'
import {repaint} from '../manhattan/fleet.js'
import {motorbikes} from '../saigon/bikes.js'
import {desert} from './deserted.js'
import {showroom} from './showroom.js'
import {scarce} from './scarce.js'

// The parked cars' bodies by the tile under each, for a map that brings its
// tiles as the player nears. A car's hood and its cabin are a body each, and
// may lie in two tiles. keys: the tiles that have any, in the order the cars
// reach them. at(key): that tile's bodies, [x,y,z,w,h,d,yaw] with a tag and
// grip, in the cars' order: made when asked, the same every time. All that
// is kept is a number a body: twice its car's, and one more for a cabin.
// models: the map's own makes, as the fleet takes them.
export function kerbBodies(cars,models = {}) {
  const own = k => { const o = Object.fromEntries(Object.entries(models).map(([type,m]) => [type,m[k]])); return Object.keys(o).length ? o : null }
  const sizes = own('size'), profiles = own('cabin')
  const bodies = (to,car) => sizes?.[car.type] ? kerbBody(to,car,sizes,profiles) : kerbBody(to,car)
  const tiles = new Map()
  let n = 0
  const file = {solid(x,y,z) {
    const key = Math.floor(x/TILE)+','+Math.floor(z/TILE)
    let list = tiles.get(key)
    if (!list) tiles.set(key,list = [])
    list.push(n++)
  }}
  for (let i = 0; i < cars.length; i++) {
    n = 2*i
    bodies(file,cars[i])
  }
  for (const [key,list] of tiles) tiles.set(key,Uint32Array.from(list))
  const made = []
  const take = {solid(x,y,z,w,h,d,options = {}) {
    made.push(Object.assign([x,y,z,w,h,d,options.yaw ?? 0],{tag:'parked',grip:options.grip ?? false}))
  }}
  return {keys:[...tiles.keys()],at(key) {
    const out = []
    let car = -1
    for (const n of tiles.get(key) ?? []) {
      // A car's two bodies are made together, once for both if both are here.
      if (n >> 1 !== car) {
        made.length = 0
        bodies(take,cars[car = n >> 1])
      }
      out.push(made[n & 1])
    }
    return out
  }}
}

// What the emptied city has of cars, once they have fled it.
export function emptied(ctx, made) {
  desert(ctx,made)
  showroom(ctx,made)
  made.parked = scarce(made.parked)
  return made
}

export function islandTraffic(ctx,plan) {
  const lights = optics()
  ctx.mapTraffic = traffic(ctx.low ? onPhone(plan) : plan)
  if (saigon) localise(ctx.mapTraffic)
  else repaint(ctx.mapTraffic)
  if (ctx.deserted) emptied(ctx,ctx.mapTraffic)
  // A parked car's bodies join the streamed tiles' colliders rather than
  // the fixed ones: the fleet makes none of them (lent), and each tile's
  // are made as the tile comes (kerbBodies), not kept for the whole island.
  ctx.mapTraffic.lent = !!ctx.streamed
  const query = fleet(ctx,[],lights)
  if (ctx.streamed) {
    const {keys,at} = kerbBodies(ctx.mapTraffic.parked,ctx.mapTraffic.models)
    ctx.streamed.lend(keys,at)
  }
  lights.build(ctx)
  if (saigon) ctx.motorbikes = motorbikes(ctx,ctx.mapTraffic)
  ctx.movers = (t,p) => query(t,p,100)
  return ctx.mapTraffic
}
