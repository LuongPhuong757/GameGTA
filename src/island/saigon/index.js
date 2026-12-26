// What stands in Saigon beside the tiles built from its data
// (tools/saigon): the river and its bridges, metro line 1 and the sights.
import {el} from '../../world/el.js'
import {paint} from '../../world/rail/paint.js'
import {METRO} from './data.js'
import {crossings} from './river.js'
import {towers} from './towers.js'
import {sights} from './colonial.js'
import {centre} from './centre.js'

const entry = e => ({id:e.id,name:e.name,at:e.at,bins:e.bins,...e.contains && {contains:e.contains},suppress:true,build() {
  const r = e.build()
  return {
    near:[{geometry:r.near.walls,material:'walls'},{geometry:r.near.trim,material:'trim'},{geometry:r.near.detail,material:'trim'}].filter(i => i.geometry),
    far:[{geometry:r.far,material:'trim',shadow:false}],
    colliders:r.shapes.map(s => [s.x,s.y,s.z,s.w,s.h,s.d,s.yaw || 0,s.r || 0]),
    ...e.start ? {start:e.start()} : {}
  }
}})

// Metro line 1 runs over the streets as the city's elevated line does.
const metro = {id:'metro-1',name:'Metro số 1',at:[1000,-2300],suppress:false,build({ctx}) {
  ;(ctx.islandMovers ??= []).push(t => ctx.inlandTrains(t))
  ctx.carriagePaint ??= paint(ctx.low)
  el(ctx,[METRO[0]])
  return {}
}}

export const entries = [crossings,metro,...towers.map(entry),...sights.map(entry),...centre.map(entry)]
