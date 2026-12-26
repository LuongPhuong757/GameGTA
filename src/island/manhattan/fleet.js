// Manhattan's cars in plain light: the island's own traffic, unchanged in
// place and timing, in the colours cars are sold in there, its cabs all
// yellow, and the detailed models near the player (render/kit.js).
import {rng} from '../../world/batch.js'
import {motor} from '../../world/street/motors.js'
import {refitter} from '../traffic/refit.js'

// Its own types beside the city's, drawn from afar as the city's makes are.
const spec = (size,cabin,axle,type,shape,lamp = [.7,.7]) => ({size,cabin,axle,lamp,draw(b,lod) { motor(b,type,0xffffff,lod,false,shape) }})
const models = {
  hatch:spec([1.84,1.54,3.84],[.93,1.5,2.4,-.45],1.24,'wagon',{base:1,length:1.92,axle:1.24,roofY:1.5,wind:1.2,back:1.76,reach:.28,trail:1.44,waist:.93}),
  mpv:spec([1.88,1.76,4.6],[1.0,1.52,2.75,-.5],1.41,'wagon',{base:1,roofY:1.72,waist:1.0,wind:1.66,reach:.5}),
  police:spec([1.88,1.5,4.6],[.946,1.53,2.19,-.283],1.41,'sedan',{base:1,roofY:1.46}),
  ambulance:spec([2.12,2.37,5.4],[1.046,1.805,4.18,-.376],1.75,'van',2,[.79,.74])
}

const paints = [0xf0efea,0xe4e4e0,0xc4c8cd,0xa9adb4,0x7b7f87,0x5a5e66,0x2b2d33,0x232429,0x1d1f24,0x33363d,0x7e2027,0x27406b,0x3c4a44,0xb9ae98]
const cab = 0xf7b500
const vans = [0xf2f1ec,0xf2f1ec,0xe3e3df,0x2f4a3a,0x6b4a2f,0x26334d], boxes = [0xf4f3ee,0xf4f3ee,0xe8e4d8,0xd9b23a,0x3c5a86]

export const refit = refitter({sedan:['sedan'],hatch:['hatch'],mpv:['mpv'],wagon:['suv'],taxi:['taxi'],police:['police'],bus:['bus'],van:['van'],ambulance:['ambulance'],truck:['truck']})
export function repaint(made) {
  const r = rng(212)
  for (const car of [...made.cars,...made.parked]) {
    const roll = r(), pick = list => list[Math.floor(r()*list.length)]
    if (car.type === 'taxi') car.paint = cab
    else if (car.type === 'sedan') {
      car.type = roll < .05 ? 'police' : roll < .22 ? 'hatch' : 'sedan'
      car.paint = car.type === 'police' ? 0xf4f4f2 : pick(paints)
    }
    else if (car.type === 'wagon') { car.type = roll < .25 ? 'mpv' : 'wagon'; car.paint = pick(paints) }
    else if (car.type === 'van') { car.type = roll < .06 ? 'ambulance' : 'van'; car.paint = car.type === 'van' ? pick(vans) : 0xf4f4f2 }
    else if (car.type === 'truck') car.paint = pick(boxes)
    else if (car.type === 'bus') car.paint = 0xe9ecf0
  }
  made.models = models
  made.refit = refit
  return made
}
