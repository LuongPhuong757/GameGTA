// What stands along Saigon's kerbs in place of Manhattan's hydrants and
// newsstands: motorbikes parked in rows with their noses to the street,
// tea and noodle stalls with their plastic stools, bread carts, green
// bins, power cabinets, bus stops and, on some posts, the flag.
import {STREET,walkSide,widthOf} from '../dress/streets.js'
import {onWalk} from './walk.js'
import {contains} from '../park/shapes.js'

export const STREETLIFE = ['moto','wave','trada','hutieu','banhmi','thungrac','tudien','tramxe','covu']
const solids = {trada:[.9,.75,.9],hutieu:[1.7,1.5,.9],banhmi:[1.5,1.4,.75],thungrac:[.62,1.05,.72],tudien:[.95,1.35,.45]}

export function furnishSaigon(streets,footprints,y,rnd,out,shapes) {
  for (const s of streets) {
    if (s.kind !== STREET) continue
    const wide = widthOf(s)
    if (wide < 5) continue
    for (const side of [1,-1]) {
      // Slots along the pavement: a row of bikes, a stall, or nothing.
      const spots = []
      walkSide(s,side,1.18,5,() => .66,(x,z,ux,uz,along,nx,nz) => spots.push([x,z,ux,uz,nx,nz]))
      const free = k => {
        const q = spots[k]
        return q && !onWalk(q[0],q[1],1) && !contains(q[0],q[1]) && footprints.clear(q[0],q[1],.85)
      }
      const put = (kind,k,tone = rnd(),turn = 0,scale = 1) => {
        const [x,z,,,nx,nz] = spots[k], yaw = Math.atan2(-nx,-nz)+turn
        out[kind].push(x,y,z,yaw,1,scale,1,tone)
        const box = solids[kind]
        if (box) shapes.push(x,y+box[1]/2,z,box[0],box[1],box[2],yaw,0)
      }
      let k = Math.floor(rnd()*6)
      while (k < spots.length) {
        const roll = rnd()
        if (roll < .56) {
          // A row, shoulder to shoulder, one gone here and there.
          const n = 3+Math.floor(rnd()**1.5*13), lean = (rnd()-.5)*.5
          let first = -1, last = -1
          for (let q = 0; q < n && k < spots.length; q++, k++) {
            if (!free(k)) break
            if (rnd() < .1) continue
            put(rnd() < .6 ? 'moto' : 'wave',k,rnd(),lean+(rnd()-.5)*.09)
            if (first < 0) first = k
            last = k
          }
          if (last > first) {
            const a = spots[first], b = spots[last]
            shapes.push((a[0]+b[0])/2,y+.42,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])+.5,.84,1.5,Math.atan2(-a[3],a[2]),0)
          }
          k += 2+Math.floor(rnd()*7)
        } else if (roll < .74) {
          k += 2
          if (free(k) && free(k+2) && free(k-2)) put(['trada','trada','hutieu','banhmi'][Math.floor(rnd()*4)],k)
          k += 5+Math.floor(rnd()*5)
        } else if (roll < .84) { if (free(k)) put(rnd() < .6 ? 'thungrac' : 'tudien',k); k += 4 }
        else if (roll < .9) { if (free(k)) put('covu',k); k += 5 }
        else k += 4+Math.floor(rnd()*10)
      }
      if (wide > 10 && spots.length > 60 && rnd() < .4) {
        const at = Math.floor(spots.length*.55)
        if (free(at)) put('tramxe',at)
      }
    }
  }
}
