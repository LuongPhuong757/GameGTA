// The mountains behind the city on the bay: one ground of ridges and
// valleys, from the hills' feet to past the horizon, in the rock's own
// material (../halong/scenery.js colours it: fir low, stone, then snow).
// Its near slopes, as far as the world's end, can be stood on.
import {BufferAttribute,BufferGeometry,Mesh} from 'three'
import {noise} from '../halong/karst.js'
import {STREET} from '../water/kit.js'

export const MIDDLE = [0,-100], FOOT = 1290, OUT = 7200, SWEEP = [-Math.PI-.62,.62]
const smooth = (a,b,v) => { const t = Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t) }
// Ridges: noise folded at its middle, finer ones only on the high ground.
function ridged(x,z) {
  let sum = 0, amp = .5, weight = 1, f = 1/900
  for (let k = 0; k < 6; k++) {
    let n = 1-Math.abs(noise(x*f+17.3*k,k*7.7+.5,z*f-9.1*k))
    n = n*n*n
    sum += n*amp*weight
    weight = Math.min(1,n*1.9); amp *= .52; f *= 2.05
  }
  return sum
}
// The ground's height over the street there; 0 or under where there is none.
export function height(x,z) {
  const dx = x-MIDDLE[0], dz = z-MIDDLE[1], l = Math.hypot(dx,dz)
  // They come down to the sea at the bay's two sides.
  const a = Math.atan2(dz,dx), side = Math.min(smooth(.60,-.05,a > Math.PI/2 ? -1 : a),smooth(-Math.PI-.60,-Math.PI+.05,a > Math.PI/2 ? a-2*Math.PI : a))
  const rise = smooth(FOOT,2300,l)*430+smooth(2000,4600,l)*620, bend = 170*noise(x/700,3.3,z/700)
  return (rise*(.22+1.28*ridged(x+bend,z-bend))+smooth(FOOT,1500,l)*26*(1+noise(x/160,8.8,z/160)))*side-3.2
}

export function geometry(low = false) {
  const around = low ? 360 : 760, out = low ? 74 : 150, n = (around+1)*(out+1), P = new Float32Array(3*n), N = new Int8Array(4*n), C = new Uint8Array(3*n), S = new Float32Array(3*n), I = new Uint32Array(6*around*out)
  let v = 0
  for (let j = 0; j <= out; j++) {
    const q = j/out, r = FOOT+(OUT-FOOT)*q**2.1
    for (let i = 0; i <= around; i++, v++) {
      const a = SWEEP[0]+(SWEEP[1]-SWEEP[0])*i/around, x = MIDDLE[0]+Math.cos(a)*r, z = MIDDLE[1]+Math.sin(a)*r, h = height(x,z), e = 9+r*.004
      const gx = (height(x+e,z)-height(x-e,z))/(2*e), gz = (height(x,z+e)-height(x,z-e))/(2*e), l = Math.hypot(gx,1,gz)
      P.set([x,STREET+h,z],3*v); N.set([-gx/l*127,127/l,-gz/l*127,0],4*v)
      const c = 150+18*noise(x*.02,h*.02,z*.02); C.set([c,c*.985,c*.93],3*v); S.set([2,0,1],3*v)
    }
  }
  let k = 0
  for (let j = 0; j < out; j++) for (let i = 0; i < around; i++) { const a = j*(around+1)+i, b = a+around+1; I.set([a,a+1,b,b,a+1,b+1],k); k += 6 }
  const g = new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(P,3)); g.setAttribute('normal',new BufferAttribute(N,4,true)); g.setAttribute('color',new BufferAttribute(C,3,true)); g.setAttribute('surface',new BufferAttribute(S,3))
  g.setAttribute('uv',new BufferAttribute(new Uint8Array(2*n),2)); g.setIndex(new BufferAttribute(I,1))
  return g
}
export function range(ctx,material) {
  const mesh = new Mesh(geometry(!!ctx.low),material)
  mesh.name = 'The mountains'
  mesh.matrixAutoUpdate = false
  mesh.userData.dynamic = true
  mesh.castShadow = false
  return mesh
}

// What of it is stood on: sloping blocks, [x, y, z, w, h, d, yaw, r, slope],
// inside the world's edges.
export function slopes([x0,z0,x1,z1],cell = 44) {
  const out = []
  for (let x = x0; x <= x1; x += cell) for (let z = z0; z <= z1; z += cell) {
    if (Math.hypot(x-MIDDLE[0],z-MIDDLE[1]) < FOOT+10) continue
    const h = height(x,z), e = cell/2, gx = (height(x+e,z)-height(x-e,z))/cell, gz = (height(x,z+e)-height(x,z-e))/cell, steep = Math.hypot(gx,gz)
    if (h+steep*e < 2) continue
    const yaw = Math.atan2(gx,gz), wide = cell*(Math.abs(Math.cos(yaw))+Math.abs(Math.sin(yaw)))
    out.push([x,STREET+h-15,z,wide,30,wide,yaw,0,steep])
  }
  return out
}
