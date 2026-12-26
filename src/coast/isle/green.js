// The low green under the palms: sea lettuce, a shrub of the beaches, all
// thick spoon-shaped leaves in rosettes. Real leaves near and fewer, larger
// ones from afar.
import {BufferAttribute,BufferGeometry,Matrix4,Quaternion,Vector3} from 'three'
import {rng} from '../../world/batch.js'
import {PLACE,WATER,world,shrubs} from './layout.js'
import {stand} from '../stand.js'

function shrub(kind,level) {
  const pos = [], nor = [], col = [], sur = [], uv = [], index = [], rnd = rng(90+kind)
  const add = (p,n,c,sway,phase) => { const l = Math.hypot(...n) || 1; pos.push(...p); nor.push(...n.map(v => Math.round(v/l*127)),0); col.push(...c.map(v => Math.min(255,Math.round(v)))); sur.push(10,0,1); uv.push(sway,phase); return pos.length/3-1 }
  const heads = level ? 9 : 24, leaves = level ? 6 : 13
  for (let h = 0; h < heads; h++) {
    // Rosettes over a low dome.
    const a = h*2.39996, r = Math.sqrt((h+.5)/heads), q = [Math.sin(a)*r*.95,(.82-.62*r*r)*(.85+rnd()*.3),Math.cos(a)*r*.95], lean = [Math.sin(a)*r*.75,1,Math.cos(a)*r*.75], phase = rnd()*6
    for (let k = 0; k < leaves; k++) {
      const b = k*2.39996+rnd()*.4, out = k/leaves, up = 1.15-1.05*out, long = (level ? .40 : .21+.12*out)*(.85+rnd()*.3), wide = long*(level ? .55 : .36)
      const d = [Math.sin(b)*Math.cos(up)+lean[0]*.3,Math.sin(up),Math.cos(b)*Math.cos(up)+lean[2]*.3], s = [Math.cos(b),0,-Math.sin(b)]
      const n = [lean[0]*.7-d[0]*.4,1.1,lean[2]*.7-d[2]*.4], tone = (.72+.36*out)*(.9+rnd()*.2), c = [62,112,66].map((v,i) => v*tone*(i === 0 && kind === 1 ? 1.22 : 1))
      const at = (t,w,y = 0) => [q[0]+d[0]*long*t+s[0]*wide*w,q[1]+d[1]*long*t+y,q[2]+d[2]*long*t+s[2]*wide*w]
      const o = add(at(0,0),n,c.map(v => v*.62),.05,phase), l = add(at(.66,.5,.015),n,c,.09,phase), m = add(at(.66,-.5,.015),n,c,.09,phase), e = add(at(1,0,-.02),n,c.map(v => v*1.12),.12,phase), i = add(at(.66,0,-.02),n,c.map(v => v*.94),.08,phase)
      index.push(o,l,i,o,i,m,l,e,i,i,e,m)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3)); g.setAttribute('normal',new BufferAttribute(new Int8Array(nor),4,true))
  g.setAttribute('color',new BufferAttribute(new Uint8Array(col),3,true)); g.setAttribute('surface',new BufferAttribute(new Float32Array(sur),3)); g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2))
  g.setIndex(index)
  return g
}

const UP = new Vector3(0,1,0)
export function undergrowth(ctx,paint) {
  const items = shrubs().map(([u,v,y,yaw,size,hue],i) => {
    const [x,z] = world(u,v), s = size*1.25
    return {x,z,kind:i%2,matrix:new Matrix4().compose(new Vector3(x,WATER+y-.05,z),new Quaternion().setFromAxisAngle(UP,yaw+PLACE.yaw),new Vector3(s,s*(.8+hue*.4),s)),tint:[.84+hue*.36,.90+hue*.18,.85]}
  })
  stand(ctx,'Sea lettuce',items,(ctx.low ? [[0,0],[300,1]] : [[62,0],[1300,1]]).map(([until,level]) => ({until,geometry:kind => shrub(kind,level)})),paint)
}
