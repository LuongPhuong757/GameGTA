// The beaches and the harbour on the Hudson, as pieces of the island's
// harbour (../../island/water/index.js): one main place at the foot of the
// west streets, and two small beaches along the river.
//
//   shore(plain)     its pieces, for the harbour's list
//   westBeach(...)   each by itself, for the worker that makes it (water/late.js)
//   entry            what the city leaves out here (landmarks/index.js)
//   outlines()       its land, for the maps (offshore.js)
//   kept(...)        the river walk's stretches left standing (water/walk.js)
import {here,MOORINGS,SHOWCARS,lands} from './layout.js'
import {west} from './west.js'
import {marina} from './marina.js'
import {cove} from './cove.js'
import {sunset} from './sunset.js'

export {kept} from './layout.js'
// (Functions, so that late.js may name them however the modules load.)
function whole(make,o) { const {bodies,...p} = make(o); p.solids.push(...bodies); return p }
export function westBeach(o) { return whole(west,o) }
export function harbourside(o) { return whole(marina,o) }
export function pebbleCove(o) { return whole(cove,o) }
export function sunsetBeach(o) { return whole(sunset,o) }

export function shore(plain = false) {
  if (!here) return []
  const list = [westBeach,harbourside,pebbleCove,sunsetBeach].map(p => p({plain})), first = list[0].meshes
  // Where boats and cars lie ready, told before the soldier is made.
  list[0].meshes = (ctx,o) => {
    ;(ctx.moorings ??= []).push(...MOORINGS.map(m => ({...m})))
    ;(ctx.showcars ??= []).push(...SHOWCARS.map(m => ({...m})))
    return first(ctx,o)
  }
  return list
}
export const outlines = () => lands().map(ring => ({kind:0,rings:[ring]}))
