// Places from elsewhere in the world, built on Manhattan's own ground
// (zones.js): pieces of the harbour (../water/index.js), as those past the
// bay are.
import {eiffel} from './eiffel.js'
import {venice,shores} from './venice.js'
import {kyoto} from './kyoto.js'
import {swiss} from './swiss.js'
import {ZONES,LAKE,ROCK,brim} from './zones.js'

export const sights = (plain = false) => [eiffel({plain}),venice({plain}),kyoto({plain}),swiss({plain})]
// Their ground as the maps draw it: green (1), and water (2) with what
// stands in it left out.
export const outlines = () => [{kind:1,rings:[ZONES.eiffel]},{kind:1,rings:[ZONES.kyoto]},
  {kind:2,rings:[ZONES.venice,...shores()]},{kind:2,rings:[brim(1)]},{kind:2,rings:[LAKE,ROCK]}]
