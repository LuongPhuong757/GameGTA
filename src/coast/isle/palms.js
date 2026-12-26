// Where the island's palms stand and how big each is; what they look like is
// told in ../palm.js. And the wind in the shrubs under them.
import {islandAir} from '../../island/water/index.js'
import {trunks as posts} from '../palm.js'
import {PLACE,WATER,world,palms} from './layout.js'

export function grove() {
  return palms().map((p,i) => {
    const [x,z] = world(p.u,p.v)
    return {x,y:WATER+p.y-.12,z,kind:p.lean > .45 ? 3 : p.kind%3,tall:p.tall,yaw:p.yaw+PLACE.yaw,tint:[.90+.18*((i*7)%10)/10,.93+.13*((i*3)%10)/10,.90+.12*((i*9)%10)/10]}
  })
}
export const trunks = () => posts(grove())

const WIND = /* glsl */`
  {
    float far1=uv.x*.55,phase=uv.y+m[3].x*.7+m[3].z*.9;
    float gust=.65+.35*sin(time*.37+m[3].x*.05+m[3].z*.03);
    wp.xz+=far1*gust*wind*(vec2(.45,.28)+vec2(.42,.55)*sin(time*vec2(1.15,.93)+phase));
    wp.y+=far1*gust*wind*.42*sin(time*2.3+phase*1.7);
  }
`
export const leafPaint = ctx => ctx.material({name:'Sea lettuce',aerial:islandAir,bend:WIND})
