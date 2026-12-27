// What stands in the streets of chapter 8 (eight.js) besides the enemy's
// headquarters: the lorry in the park that drowns the squad's radio, and on
// the slanting avenue the station the headquarters has its power from.
import {STREET,out} from '../posts.js'

const work = (id, x, z, more) => ({id,name:'Night '+id,x,z,yaw:0,watch:[],bags:[],barriers:[],tents:[],crates:[],lamps:[],stack:false,w:10,d:10,...more})
// In the park, on open ground between its trees, bags on every side of it.
export const JAMMER = {id:'pha-song',kind:'jammer',x:-236,z:4,y:STREET,yaw:Math.PI/2,w:5,h:5.2,d:2.2,done:'Sóng đã thông'}
const PARK = work('park',-236,4,{w:46,d:46,bags:[[-7,-6,3.6],[6.4,-7,3.6],[-8.6,4.6,3.4,1],[8.4,3.6,3.4,1],[-1.6,9.6,4],[-14.6,-12.6,3.6],[13.6,-13.4,3.6],[1,-15.6,3.4]],crates:[[3.6,8.8]]})
// Along the avenue: `u` the way it runs, `v` across it.
export const STATION = work('station',-322,-95.4,{yaw:.343,w:46,d:20,boxes:[[-1.6,-3.7]],bags:[[-7.4,1.6,3.4,1],[8.2,-1.4,3.4,1],[2.4,4.6,4],[-15,-2.4,3.4,1],[15.6,2.2,3.4,1],[-3.6,5.6,3]],barriers:[[12,-5],[-12,4.6]],crates:[[5.4,-4.2]]})
export const WORKS = [PARK,STATION]
export const BREAKS = [JAMMER]
// Where the levers are, by the hut's long side.
export const LEVERS = (p => [p.x,p.z,STREET])(out(STATION,-1.6,-1.75))

// The headquarters in this chapter alone: four yards, a team of five in each,
// two of the men up on its towers. In the dark they are not drawn from as far
// off (`drawn`), so that not all twenty are there at once.
export const MANNED = {d:{drawn:74,
  teams:[[[-4.5,103.6],[5,102],[-10.4,107.4,1],[13.6,93.6],[-4.2,91]],[[5,70.6],[-1.6,67.4],[6.8,63.6],[1.4,75.4],[-5.6,72.4]],[[3.4,42.6],[-1.4,37.6],[-9,48],[2.4,50.4],[3.4,33.6]],[[-3.6,12.8],[4.4,10.2],[10,14.6,1],[-1.4,17.6],[2.6,3.4]]],
  // The commander is the second man of the last yard.
  tasks:[{kind:'card',guard:16},{kind:'flag',time:30,rush:{waves:2,shooters:3,skill:1.02,size:5,shields:1}}]}}
