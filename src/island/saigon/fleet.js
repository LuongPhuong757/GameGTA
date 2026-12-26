// Saigon's cars, over the city's own fleet: hatchbacks, seven-seaters and
// SUVs for its sedans and wagons, white, green and teal taxis, and the
// green city buses. Queues are a little shorter, for the motorbikes to
// fill (bikes.js).
import {rng} from '../../world/batch.js'
import {onWalk} from './walk.js'
import {motor} from '../../world/street/motors.js'
import {refitter} from '../traffic/refit.js'

const shapes = {
  suv:['wagon',{base:0,roofY:1.76,waist:1.1,radius:.385}],
  mpv:['wagon',{base:1,roofY:1.72,waist:1.0,wind:1.66,reach:.5}],
  hatch:['wagon',{base:1,length:1.92,axle:1.24,roofY:1.5,wind:1.2,back:1.76,reach:.28,trail:1.44,waist:.93}],
  cab:['sedan',{base:1,roofY:1.5}],
  cabxl:['wagon',{base:1,roofY:1.7,waist:1.0,wind:1.6,reach:.48}]
}
// The lamp on a cab's roof, and the band along its doors.
function sign(b,y,lod) {
  b.box(0,y+.09,-.25,.62,.17,.2,{color:0xfff4d2,kind:'light',glow:lod > 1 ? .5 : .9})
  if (lod > 1) return
  b.box(0,y+.09,-.25,.66,.05,.22,{color:0x2a3a4c,kind:'paint'})
}
const spec = (size,cabin,axle,type,shape,roof) => ({size,cabin,axle,lamp:[.7,.7],draw(b,lod) {
  motor(b,type,0xffffff,lod,false,shape)
  if (roof) sign(b,roof,lod)
}})
export const models = {
  suv:spec([1.9,1.8,4.6],[1.1,1.54,2.63,-.595],1.41,...shapes.suv),
  mpv:spec([1.88,1.76,4.6],[1.0,1.52,2.75,-.5],1.41,...shapes.mpv),
  hatch:spec([1.84,1.54,3.84],[.93,1.5,2.4,-.45],1.24,...shapes.hatch),
  cab:spec([1.88,1.52,4.6],[.946,1.53,2.19,-.283],1.41,...shapes.cab,1.47),
  cabxl:spec([1.88,1.74,4.6],[1.0,1.52,2.75,-.5],1.41,...shapes.cabxl,1.67)
}
// The colours cars are sold in here: mostly white, silver, black, grey; some red and blue.
const paints = [0xf3f1ea,0xf3f1ea,0xe9e8e4,0xc9ccd1,0xb4b8c0,0x35343f,0x2b2c38,0x6d707b,0x8d9099,0x9c2632,0xb23a32,0x2f4f86,0x71523f,0xd8cdb6]
const cabs = [0xf6f5ee,0xf6f5ee,0x178a4c,0x178a4c,0x25c1bd,0x25c1bd,0xf3c22c], buses = [0x2f9a5c,0x2f9a5c,0x3f8f86,0xefece2,0x2f74b4]
const vans = [0xf1eee4,0xe2e0d8,0xc7cbd0,0x35506e]
const pick = (list,r) => list[Math.floor(r()*list.length)]

export function retype(car,r) {
  const roll = r()
  if (car.type === 'taxi') { car.type = roll < .6 ? 'cab' : 'cabxl'; car.paint = pick(cabs,r) }
  else if (car.type === 'sedan') { car.type = roll < .34 ? 'sedan' : roll < .68 ? 'hatch' : 'suv'; car.paint = pick(paints,r) }
  else if (car.type === 'wagon') { car.type = roll < .5 ? 'mpv' : 'suv'; car.paint = pick(paints,r) }
  else if (car.type === 'bus') car.paint = pick(buses,r)
  else if (car.type === 'van') car.paint = pick(vans,r)
}
// The laid-out traffic, in place: {cars, paths, parked}.
export function localise(made) {
  const r = rng(1975), cars = []
  for (const p of made.paths) for (const g of p.groups) {
    if (g.line.length > 2 && r() < .6) g.line.pop()
    if (g.line.length > 1 && r() < .3) g.line.pop()
    for (const car of g.line) { retype(car,r); car.id = cars.length; cars.push(car) }
  }
  made.cars = cars
  // Few keep a car at the kerb: the pavements are for the bikes.
  made.parked = made.parked.filter(c => r() < .5 && !onWalk(c.x,c.z,1.6))
  for (const car of made.parked) retype(car,r)
  made.models = models
  made.refit = refit
  return made
}
// The detailed make for each, and the lamp on a cab's roof.
const lampOn = y => [[0,y+.07,-.2,.62,.15,.2,15,1],[0,y+.01,-.2,.68,.05,.24,5]]
const refit = refitter({sedan:['sedan'],hatch:['hatch'],suv:['suv'],mpv:['mpv'],cab:['sedan',lampOn(1.43)],cabxl:['mpv',lampOn(1.76)]})
