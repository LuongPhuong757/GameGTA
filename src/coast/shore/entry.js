// The city's own sheds on the ground the beaches and the quay take: left
// out, near and far (../../island/landmarks/index.js). Read by the tile
// workers too: plain data only.
import {here,cleared,WEST} from './layout.js'

export const entry = {id:'shore',name:'Bãi biển Phía Tây',at:[WEST.x,WEST.z],contains:cleared,suppress:here,build() { return {} }}
