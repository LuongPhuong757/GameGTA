// The Matterhorn, on Central Park's great lawn: a four-ridged pyramid with
// a crooked top, and lesser ridges leaning on it; told as the bay's rocks
// and the Alps are (../halong/karst.js) and drawn with them
// (../halong/scenery.js).
import {STREET,WATER} from '../water/kit.js'

export const HORN = {x:3935,z:-357,r:130,h:268}
// Four sharp ridges, the faces between them drawn in. Round it once, as [x, z].
const star = (turn,arms,waist) => arms.flatMap((r,k) => [[r,k],[waist*(k%2 ? .94 : 1.04),k+.5]]).map(([r,k]) => { const a = turn+k*Math.PI/2; return [r*Math.cos(a),r*Math.sin(a)] })
// [height, how wide, how far its top leans in x and in z]
const HEAD = [[0,1,0,0],[.07,.80,0,0],[.18,.62,0,0],[.33,.475,0,0],[.49,.365,.01,0],[.63,.285,.04,.015],[.75,.222,.09,.035],[.85,.165,.15,.055],[.925,.11,.215,.075],[.975,.056,.27,.09],[1,.014,.295,.10]]
const SPUR = [[0,1,0,0],[.2,.78,0,0],[.45,.60,0,0],[.7,.45,0,0],[.88,.33,0,0],[1,.22,0,0]]
function pile(x,z,R,h,ring,shape) {
  const at = ([,,u,v]) => ({dx:-R*u,dz:R*v}), first = shape[0], strata = [{y0:WATER-1,y1:STREET,s:1,...at(first)}]
  for (let k = 0; k+1 < shape.length; k++) strata.push({y0:STREET+h*shape[k][0],y1:STREET+h*shape[k+1][0],s:shape[k][1],s1:shape[k+1][1],...at(shape[k]),to:at(shape[k+1])})
  return {x,z,R,ring:ring.map(([u,v]) => [u*R,v*R]),strata,line:46}
}
export function matterhorn() {
  const {x,z,r,h} = HORN, spur = (u,v,R,top,turn) => pile(x+u,z+v,R,top,star(turn,[1,.9,1,.84],.74),SPUR)
  return {x,z,r,h,seed:4478,kind:'fir',flora:'fir',stacks:[
    pile(x,z,r,h,star(.06,[1,.92,1,.96],.60),HEAD),
    // The shoulder the cabins go up to, and three lower ridges.
    spur(46,6,66,130,.3),spur(-56,-20,60,98,.9),spur(14,-62,52,70,.2),spur(-22,62,54,84,1.2)
  ]}
}
