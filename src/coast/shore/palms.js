// The few palms of the beaches: the island's own (../palm.js), told by
// {x, y, z, yaw, size}: y the ground, size a multiple of the usual eight
// metres. They come by themselves once their files have.
import {islandAir} from '../../island/water/index.js'
import {grow,trunks as posts} from '../palm.js'

const spots = list => list.map(({x,y,z,yaw = 0,size = 1},i) => ({x,y:y-.1,z,yaw,kind:(i*3)%4,tall:8.6*size,tint:[.92+.16*((i*7)%10)/10,.95,.92]}))
export function palms(ctx,name,list) {
  grow(ctx,spots(list),{name:name+' · palms',aerial:islandAir,far:900})
  return []
}
// Their trunks, to walk into.
export const trunks = list => posts(spots(list))
