// Where it is about to hurt, painted red on the ground before it does: a fan
// before a great gun, a strip along which someone is about to come or a knife
// to fly. It fills from its near end as the time runs out. The rivals'
// (story/rival.js); the other machines are told of each as a row of numbers.
import * as T from 'three'

const KINDS = ['fan','strip']
const r2 = v => Math.round(v*100)/100

// Whether someone at (x, z) stands in one of them: `at` {kind, x, z, yaw, long,
// wide}, ahead being (-sin yaw, -cos yaw); `wide` half a fan's angle, or half a
// strip's width. `more`: metres of a man's own.
export function inside({kind, x:X, z:Z, yaw, long, wide}, x, z, more = 0) {
  const dx = x-X, dz = z-Z, along = -dx*Math.sin(yaw)-dz*Math.cos(yaw), side = dx*Math.cos(yaw)-dz*Math.sin(yaw)
  if (kind === 'strip') return along > -more && along < long+more && Math.abs(side) < wide+more
  const l = Math.hypot(dx,dz)
  return l < long+more && (l < more || Math.abs(Math.atan2(side,along)) < wide+more/l)
}

export function createDanger(ctx, most = 4) {
  const flat = new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const all = Array.from({length:most},() => {
    const uniforms = {fan:{value:0},size:{value:new T.Vector2(1,1)},near:{value:0}}
    const mesh = new T.Mesh(flat,(ctx.mark ?? (m => Object.assign(m,{transparent:true,depthWrite:false})))(new T.ShaderMaterial({name:'Danger',side:T.DoubleSide,uniforms,
      vertexShader:'uniform vec2 size; varying vec2 at_; void main(){ vec2 p=vec2(position.x*size.x,(-position.z+.5)*size.y); at_=p; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p.x,0.,-p.y,1.); }',
      fragmentShader:`uniform float fan,near; uniform vec2 size; varying vec2 at_;
void main(){ float r=fan>0.?length(at_)/size.y:at_.y/size.y, side, edge=max(.02,fwidth(at_.x)*1.5);
  if(fan>0.){ if(r>1.)discard; side=(fan-abs(atan(at_.x,max(.001,at_.y))))*max(.4,length(at_)); } else side=size.x*.5-abs(at_.x);
  if(side<0.)discard;
  float line=1.-smoothstep(edge,edge*2.6,side), front=1.-smoothstep(.0,.035,abs(r-near));
  float a=.85*line+.55*front+(r<near?.30:.12);
  a*=smoothstep(.0,.05,r)*(1.-.35*r);
  gl_FragColor=vec4(1.,.10,.05,min(.95,a)); }`})))
    Object.assign(mesh,{name:'Danger',visible:false,frustumCulled:false,renderOrder:4})
    mesh.material.depthTest = false
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
    return {mesh,uniforms,at:null}
  })
  function draw(o) {
    const {at,mesh,uniforms} = o
    if (!(mesh.visible = !!at)) return
    mesh.position.set(at.x,at.y+.06,at.z)
    mesh.rotation.y = at.yaw
    uniforms.fan.value = at.kind === 'fan' ? at.wide : 0
    uniforms.size.value.set(at.kind === 'fan' ? 2*at.long*Math.sin(Math.min(1.5,at.wide)) : 2*at.wide,at.long)
    uniforms.near.value = Math.min(1,at.near ?? 0)
  }
  return {all,
    get list() { return all.filter(o => o.at).map(o => o.at) },
    // One of them, by its number: as `inside` has it, with `y` and `near`, how
    // much of the warning has gone; or null.
    put(k, at) { all[k].at = at; draw(all[k]) },
    off() { for (const o of all) { o.at = null; draw(o) } },
    pack:() => all.filter(o => o.at).map(({at}) => [KINDS.indexOf(at.kind),...[at.x,at.y,at.z,at.yaw,at.long,at.wide,at.near ?? 0].map(r2)]),
    // Whether there is one that was not there before.
    watch(list) {
      let fresh = false
      for (const [k,o] of all.entries()) {
        const row = list?.[k], good = Array.isArray(row) && row.length === 8 && row.every(Number.isFinite) && KINDS[row[0]]
        if (good && !o.at) fresh = true
        o.at = good ? {kind:KINDS[row[0]],x:row[1],y:row[2],z:row[3],yaw:row[4],long:row[5],wide:row[6],near:row[7]} : null
        draw(o)
      }
      return fresh
    }}
}
