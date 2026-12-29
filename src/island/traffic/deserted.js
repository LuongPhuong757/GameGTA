// The city once everyone has fled it (ctx.deserted, where the soldier
// fights): nothing drives. Some of the cars that would have been on the
// move stand where their drivers left them, and are parked cars from then
// on; most of all these are then taken away (scarce.js). What is left of the moving ones are a few places for the cars someone
// drives (soldier/drive.js), which have their lamps on.
import {rng} from '../../world/batch.js'
import {envelope} from '../../world/street/fleet.js'
import {rounds,inside} from '../../soldier/body.js'
import {SITES,within} from '../../soldier/posts.js'

export const LIT = 4
const APART = 13, CELL = 16, SHARE = .55

export function desert(ctx, made) {
  const {cars,parked,models = {}} = made, r = rng(4177), poses = new Float32Array(4*cars.length)
  const size = car => models[car.type]?.size ?? envelope[car.type]
  made.positions(poses,0,null,null,null)
  // Nothing is parked where a post stands now.
  for (let k = parked.length-1; k >= 0; k--) if (SITES.some(s => within(s,parked[k].x,parked[k].z,2.6))) parked.splice(k,1)
  const cells = new Map(), file = car => {
    const key = Math.floor(car.x/CELL)+','+Math.floor(car.z/CELL)
    if (!cells.has(key)) cells.set(key,[])
    cells.get(key).push(car)
  }
  const about = (x, z) => { const list = [], i = Math.floor(x/CELL), j = Math.floor(z/CELL); for (let a = i-1; a <= i+1; a++) for (let b = j-1; b <= j+1; b++) list.push(...cells.get(a+','+b) ?? []); return list }
  parked.forEach(file)
  const left = []
  for (const [i,car] of cars.entries()) {
    const chance = r(), aside = (r()-.5)*1.1, turn = (r()-.5)*(r() < .25 ? 1.1 : .3)
    if (chance > SHARE) continue
    const [x0,z0,dx0,dz0] = poses.subarray(4*i,4*i+4), yaw = Math.atan2(dx0,dz0)+turn
    if (!Number.isFinite(x0+z0) || !dx0 && !dz0) continue
    const x = x0+dz0*aside, z = z0-dx0*aside, one = {...car,x,z,dx:Math.sin(yaw),dz:Math.cos(yaw)}
    // The posts have their own things in the street.
    if (SITES.some(s => within(s,x,z,9))) continue
    const near = about(x,z)
    if (near.some(o => o.left && Math.hypot(o.x-x,o.z-z) < APART)) continue
    const free = list => list.every(([a,b,c]) => near.every(o => !inside(o,size(o),a,b,c)))
    if (!free(rounds(one,size(car)).map(([a,b,c]) => [a,b,c+.25]))) continue
    // Someone can still drive by, on one side or the other.
    const lane = side => [-3,0,3].map(v => [x0+dz0*side+dx0*v,z0-dx0*side+dz0*v,1.1])
    if (!free(lane(3.1)) && !free(lane(-3.1))) continue
    one.left = true
    file(one)
    left.push(one)
  }
  parked.push(...left)
  const none = () => ({type:'sedan',paint:0,gone:true})
  const slots = made.cars = Array.from({length:LIT},none)
  made.positions = (out, t, meters, speed, motion, around, radius, active) => {
    if (active) active.length = 0
    // Asked for solids: a driven car is not one of these (drive.js).
    if (!meters) return void out.fill(-1e5)
    let k = 0
    for (const car of ctx.loose ?? []) {
      const l = car.loose
      l.lit = false
      if (!l.driven || car.gone || car.burnt || k >= LIT) continue
      l.lit = true
      slots[k] = car
      out.set([car.x,car.z,car.dx,car.dz],4*k)
      meters[k] = l.travel
      if (speed) speed[k] = Math.abs(l.f)
      if (motion) { motion[2*k] = l.brake; motion[2*k+1] = 0 }
      active?.push(k++)
    }
    while (k < LIT) { if (!slots[k].gone || slots[k].loose || slots[k].x !== undefined) slots[k] = none(); k++ }
  }
  return made
}
