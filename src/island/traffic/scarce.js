// Cars are scarce in the emptied city: of all that would stand along its
// kerbs and in its roads (deserted.js, showroom.js) only a few are left, no
// two of them near each other, so that whoever wants one has some way to go.
// Every one that is left can be driven.
//
// Which ones stay is a matter of where each stands and nothing else, so it is
// the same on every machine and after every load, as those who play together
// need (a car is told by its place, soldier/wrecks.js).
import {RARE} from '../../soldier/garage.js'

// The least metres between any two, and between two of the rare ones: about
// eight within a hundred metres in an ordinary street, one of them rare here
// and there.
export const APART = 44, RARES = 170

// A car's turn to be asked, from its place to the decimetre.
export function turnOf({x, z}) {
  let h = Math.imul(Math.round(x*10),0x9e3779b1)^Math.imul(Math.round(z*10),0x85ebca77)
  h = Math.imul(h^h>>>15,0x2c1b3c6d)
  h = Math.imul(h^h>>>12,0x297a2d39)
  return (h^h>>>15)>>>0
}
// Those of `cars` that stay, in the order they had: the ones that always stand
// where they do (`show`) first, then each in its turn if none that stays is
// too near. Wherever cars could stand there is so one no more than `apart` off.
export function scarce(cars, apart = APART, rares = RARES) {
  const cells = new Map(), key = (x, z) => Math.floor(x/rares)*65536+Math.floor(z/rares), rare = car => RARE.includes(car.type)
  const order = cars.map((car,k) => ({car,k,turn:car.show ? -1 : turnOf(car),rare:rare(car)})).sort((a,b) => a.turn-b.turn || a.k-b.k), stay = []
  for (const one of order) {
    const {x,z} = one.car
    let free = true
    for (let i = -1; i <= 1 && free; i++) for (let j = -1; j <= 1 && free; j++)
      for (const o of cells.get(key(x+i*rares,z+j*rares)) ?? []) if (Math.hypot(o.car.x-x,o.car.z-z) < (one.rare && o.rare ? rares : apart)) { free = false; break }
    if (!free) continue
    const k = key(x,z)
    cells.has(k) ? cells.get(k).push(one) : cells.set(k,[one])
    stay.push(one)
  }
  return stay.sort((a,b) => a.k-b.k).map(o => o.car)
}
