// The boats' lamps by night: red on the left of the bow, green on its right,
// a white one at the stern, and, with someone at the helm, a pool of light
// on the water ahead. They are light drawn on the picture, all in one draw,
// and none by day: like the cars' lamps, they light nothing else.
import * as T from 'three'
import {surfaceOffset} from '../../render/offset.js'
import {WATER} from './hull.js'

const RED = [1,.10,.06], GREEN = [.10,1,.34], WHITE = [1,.92,.74]
// Where each is on the boat, and how wide it glows.
const LAMPS = {
  boat:[[.40,1.16,3.45,RED,.42],[-.40,1.16,3.45,GREEN,.42],[0,1.02,-3.05,WHITE,.50]],
  ski:[[.27,.50,1.22,RED,.28],[-.27,.50,1.22,GREEN,.28],[0,.46,-1.52,WHITE,.32]]
}
// The pool: how far ahead its middle is, half its length, half its width.
const POOL = {boat:[26,21,9],ski:[20,17.5,7.5]}

export function createLamps(ctx, most) {
  const {night} = ctx.u, MOST = most*4
  const geometry = new T.InstancedBufferGeometry(), quad = new T.PlaneGeometry(2,2)
  geometry.setAttribute('position',quad.getAttribute('position'))
  geometry.setIndex(quad.index)
  const field = name => { const a = new T.InstancedBufferAttribute(new Float32Array(MOST*4),4).setUsage(T.DynamicDrawUsage); geometry.setAttribute(name,a); return a }
  // Its middle and size; its colour and strength; the way a pool lies, its
  // width, and 1 for a pool.
  const spot = field('spot'), tone = field('tone'), way = field('way')
  geometry.instanceCount = 0
  const light = ctx.beam ? ctx.beam : m => Object.assign(m,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const material = light(new T.ShaderMaterial({name:'Boat lamps',side:T.DoubleSide,uniforms:{night},
    vertexShader:/* glsl */`
attribute vec4 spot,tone,way;
varying vec2 at_;
varying vec4 tone_;
varying float pool_;
void main(){
  at_=position.xy;
  tone_=tone;
  pool_=way.w;
  if(way.w>.5){
    vec2 a=way.xy*position.y*spot.w+vec2(way.y,-way.x)*position.x*way.z;
    gl_Position=projectionMatrix*viewMatrix*vec4(spot.x+a.x,spot.y,spot.z+a.y,1.);
  }else{
    vec4 v=viewMatrix*vec4(spot.xyz,1.);
    // Never less than a few points of the picture, so that it is seen far off.
    v.xy+=position.xy*max(spot.w,-v.z*.0045);
    v.z+=.12;
    gl_Position=projectionMatrix*v;
  }
}`,
    fragmentShader:/* glsl */`
uniform float night;
varying vec2 at_;
varying vec4 tone_;
varying float pool_;
void main(){
  float a;
  vec3 c=tone_.rgb;
  if(pool_>.5){
    // Narrow at the bow and wider ahead; brightest some way off, where the
    // boat itself does not hide it from the eye behind.
    float t=at_.y*.5+.5,side=abs(at_.x)/mix(.30,1.,t);
    a=.42*(1.-smoothstep(.1,1.,side))*smoothstep(0.,.32,t)*pow(max(0.,1.-t),1.3);
  }else{
    float r=length(at_);
    a=.55*pow(max(0.,1.-r),2.6);
    float bulb=1.-smoothstep(.09,.17,r);
    c=mix(c,vec3(1.),.55*bulb);
    a=max(a,bulb*.95);
  }
  a*=tone_.a*night;
  gl_FragColor=vec4(c*a,a);
}`}))
  Object.assign(material,surfaceOffset(ctx,2,6))
  const mesh = new T.Mesh(geometry,material)
  Object.assign(mesh,{name:'Boats · lamps',frustumCulled:false,visible:false,renderOrder:4})
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  const v = new T.Vector3()
  let n = 0
  return {
    mesh,
    begin() { n = 0 },
    // One boat, where `m` lays it.
    add(b, m) {
      if (night.value < .05 || b.sunk >= 0 || n+4 > MOST) return
      for (const [x,y,z,[r,g,l],wide] of LAMPS[b.kind]) {
        v.set(x,y,z).applyMatrix4(m)
        spot.setXYZW(n,v.x,v.y,v.z,wide); tone.setXYZW(n,r,g,l,1); way.setXYZW(n++,0,0,0,0)
      }
      if (b.seats[0] === null) return
      const [far,long,wide] = POOL[b.kind], dx = Math.sin(b.yaw), dz = Math.cos(b.yaw)
      spot.setXYZW(n,b.x+dx*far,WATER+.10,b.z+dz*far,long); tone.setXYZW(n,1,.93,.78,1); way.setXYZW(n++,dx,dz,wide,1)
    },
    end() {
      geometry.instanceCount = n
      mesh.visible = n > 0
      if (n) spot.needsUpdate = tone.needsUpdate = way.needsUpdate = true
    }
  }
}
