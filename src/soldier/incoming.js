// A grenade thrown at the squad and the warning it comes with: a ring on the
// ground, there before it is even thrown, that closes in on the middle as the
// time runs out. The colonel's (story/boss.js), and those of the men who throw
// (roles.js). The other machines are told where both are, and draw them.
import * as T from 'three'
import {toss,lob,fly,STEP} from '../ordnance/flight.js'
import {grenade,paint} from '../ordnance/models.js'

// How far from the ring's middle its edge is.
export const REACH = 5.5
const FLIGHT = 2
const r2 = v => Math.round(v*100)/100
const point = (o, n) => Array.isArray(o) && o.length === n && o.every(Number.isFinite)

/* `trace(o, way, most)`: what a line meets in the city (rifle.js); `burst(at)`:
   it goes off there; `name`: whose it is. */
export function createIncoming(ctx, {name, trace, burst}) {
  const target = new T.Vector3()
  const shell = new T.Mesh(grenade().scale(1.5,1.5,1.5),paint(ctx))
  const ring = new T.Mesh(new T.PlaneGeometry(2*REACH,2*REACH).rotateX(-Math.PI/2),(ctx.mark ?? (m => Object.assign(m,{transparent:true,depthWrite:false})))(new T.ShaderMaterial({name:'Incoming',
    uniforms:{near:{value:0}},vertexShader:'varying vec2 at_; void main(){ at_=position.xz; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    // It closes in on the middle as the time runs out.
    fragmentShader:`uniform float near; varying vec2 at_;
void main(){ float r=length(at_)/${REACH.toFixed(1)},w=max(.012,fwidth(r)*1.5);
  float a=.95*(1.-smoothstep(w,w*2.,abs(r-.96)))+.8*(1.-smoothstep(w,w*2.,abs(r-.96*(1.-near))))+(r<.96?.16+.14*near:0.);
  if(a<.01)discard; gl_FragColor=vec4(1.,.10,.05,min(1.,a)); }`})))
  for (const [mesh,title] of [[shell,name],[ring,'Incoming']]) {
    Object.assign(mesh,{name:title,visible:false,frustumCulled:false})
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
  }
  ring.renderOrder = 4
  ring.material.depthTest = false
  const {near} = ring.material.uniforms
  let bomb = null, rest = 0
  // `wound`: how much of the warning before the throw has gone, 0 to 1, or null.
  function step(dt, wound = null) {
    ring.visible = wound !== null || !!bomb
    shell.visible = !!bomb
    if (wound !== null) { ring.position.copy(target).y += .05; near.value = .4*wound }
    if (!bomb) { rest = 0; return }
    rest = Math.min(rest+dt,STEP*4)
    while (rest >= STEP-1e-6 && bomb) {
      rest -= STEP
      fly(bomb,trace)
      if (bomb.bounced) { ring.position.x = bomb.p.x; ring.position.z = bomb.p.z }
      if (bomb.over) { const at = bomb.p.clone(); bomb = null; burst(at.setY(at.y+.25)) }
    }
    if (!bomb) { shell.visible = ring.visible = false; return }
    shell.position.copy(bomb.p)
    shell.rotation.set(bomb.t*9,bomb.t*5,0)
    near.value = Math.min(1,.4+.6*bomb.t/FLIGHT)
  }
  return {target,ring,shell,step,
    get flying() { return !!bomb },
    toss(from) { bomb = toss(from,lob(from,target,'quick'),'quick') },
    off() { bomb = null; shell.visible = ring.visible = false },
    // [the ring, the grenade], each a few numbers, or 0 if it is not there.
    pack:() => [ring.visible ? [...ring.position.toArray().map(r2),r2(near.value)] : 0,shell.visible ? shell.position.toArray().map(r2) : 0],
    // As told by the other machine; whether the ring has just come up.
    watch(dt, red, ball) {
      const fresh = point(red,4) && !ring.visible
      if (ring.visible = point(red,4)) { ring.position.set(red[0],red[1],red[2]); near.value = red[3] }
      if (shell.visible = point(ball,3)) { shell.position.set(...ball); shell.rotation.x += 9*dt; shell.rotation.y += 5*dt }
      return fresh
    }}
}
