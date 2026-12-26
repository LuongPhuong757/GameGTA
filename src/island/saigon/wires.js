// The power lines: concrete poles down one side of every street with the
// city's thick bundles of cable slung between them. Something to look at
// only: the poles are solid, the cables are not, so a swing down a street
// is never caught in them.
const EVERY = 31, POLE = {color:[.62,.6,.6],kind:'stone'}, CABLE = {color:[.09,.085,.11],kind:'cloth'}, ARM = {color:[.36,.37,.42],kind:'iron'}
// [height, out over the street, thickness, sag]
const LINES = [[8.9,.55,.05,.45],[8.9,-.45,.05,.5],[8.9,.05,.05,.4],[7.3,.12,.16,.75],[7,.2,.1,1],[6.7,.02,.2,.85],[6.4,.16,.07,1.25]]

// streets: rows of the plan with every point of the line; box: the tile's
// ground [x0, z0, x1, z1]. A span belongs to the tile its middle is in.
export function wires(layer,mid,streets,box,street,clear,shapes) {
  for (const s of streets) {
    if (!s) continue
    const p = s.points, at = [0]
    for (let k = 2; k < p.length; k += 2) at.push(at.at(-1)+Math.hypot(p[k]-p[k-2],p[k+1]-p[k-1]))
    const length = at.at(-1), n = Math.floor((length-8)/EVERY)
    if (n < 1) continue
    const off = s.width/2+.7, side = (Math.round(p[0])&1) ? 1 : -1, first = (length-n*EVERY)/2
    const pole = i => {
      const a = first+i*EVERY
      let k = 1
      while (k < at.length-1 && at[k] < a) k++
      const t = (a-at[k-1])/(at[k]-at[k-1] || 1), dx = p[2*k]-p[2*k-2], dz = p[2*k+1]-p[2*k-1], l = Math.hypot(dx,dz) || 1
      const nx = -dz/l*side, nz = dx/l*side
      return {x:p[2*k-2]+dx*t+nx*off,z:p[2*k-1]+dz*t+nz*off,nx:-nx,nz:-nz,ux:dx/l,uz:dz/l}
    }
    let a = pole(0)
    for (let i = 0; i <= n; i++) {
      const b = i < n ? pole(i+1) : null
      const own = (x,z) => x >= box[0] && x < box[2] && z >= box[1] && z < box[3]
      if (own(a.x,a.z) && clear(a.x,a.z,.3)) stand(a)
      if (b && own((a.x+b.x)/2,(a.z+b.z)/2)) span(a,b)
      a = b
    }
  }
  function post(L,x,z,ux,uz,hx,hz,y0,y1,style) {
    const P = (u,y,v) => [x+ux*u-uz*v,y,z+uz*u+ux*v]
    for (const [a,b,nu,nv] of [[[-hx,hz],[hx,hz],0,1],[[hx,hz],[hx,-hz],1,0],[[hx,-hz],[-hx,-hz],0,-1],[[-hx,-hz],[-hx,hz],-1,0]])
      L.quad(P(a[0],y0,a[1]),P(b[0],y0,b[1]),P(b[0],y1,b[1]),P(a[0],y1,a[1]),[ux*nu-uz*nv,0,uz*nu+ux*nv],style)
  }
  function stand(a) {
    post(layer,a.x,a.z,a.ux,a.uz,.13,.13,street,street+9.4,POLE)
    // The crossarm, and at some a transformer or a coil of spare cable.
    post(layer,a.x,a.z,a.nx,a.nz,.75,.05,street+8.75,street+8.88,ARM)
    const k = Math.abs(Math.round(a.x*7+a.z*3))
    if (k%7 === 0) { post(layer,a.x+a.nx*.5,a.z+a.nz*.5,a.nx,a.nz,.34,.42,street+6.9,street+8.1,{color:[.55,.58,.6],kind:'iron'}) }
    if (k%3 === 0) post(mid,a.x+a.nx*.24,a.z+a.nz*.24,a.ux,a.uz,.42,.1,street+5.7,street+6.5,CABLE)
    if (k%2 === 0) post(mid,a.x+a.nx*.2,a.z+a.nz*.2,a.ux,a.uz,.22,.12,street+4,street+4.7,{color:[.6,.62,.62],kind:'iron'})
    shapes.push([a.x,street+4.7,a.z,.3,9.4,.3,0,.18])
  }
  function span(a,b) {
    const S = 6
    for (const [h,o,r,sag] of LINES) {
      let q = null
      for (let k = 0; k <= S; k++) {
        const t = k/S, nx = a.nx+(b.nx-a.nx)*t, nz = a.nz+(b.nz-a.nz)*t
        const m = [a.x+(b.x-a.x)*t+nx*o,street+h-4*sag*t*(1-t),a.z+(b.z-a.z)*t+nz*o]
        if (q) {
          const w = r/2
          layer.quad([q[0],q[1]-w,q[2]],[m[0],m[1]-w,m[2]],[m[0],m[1]+w,m[2]],[q[0],q[1]+w,q[2]],[nx,0,nz],CABLE)
          if (r > .08) layer.quad([q[0]-nx*w,q[1],q[2]-nz*w],[m[0]-nx*w,m[1],m[2]-nz*w],[m[0]+nx*w,m[1],m[2]+nz*w],[q[0]+nx*w,q[1],q[2]+nz*w],[0,1,0],CABLE)
        }
        q = m
      }
    }
  }
}
