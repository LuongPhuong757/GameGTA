// How much of the sky each place in the streets sees, and what the sunlit
// ground and walls round it throw back. A plan of the heights round the
// player is drawn from straight above, and from it a small volume of the air
// between the buildings is worked out, a slice a frame, then shown whole.
// The shared paint (wash.frag, OPEN_AIR) reads it, so shade lies deep in an
// alley and under a roof, and is light and warm beside a wall in the sun.
import * as T from 'three'

// Metres across, cells a side, slices of height; TALL: how high they reach.
export const SIZE = 640, SIDE = 256, SLICES = 12, TALL = 180, FOOT = -19.2
const BEND = 6, CEILING = 480, FLOOR = -40, PLAN = 1024
// Moved this far from its middle, it is made again.
export const STRAY = 120
export const heightOf = i => .5+BEND*(Math.exp(i/(SLICES-1)*Math.log(1+TALL/BEND))-1)

export const airCode = /* glsl */`
uniform highp sampler3D openAir;
uniform vec4 airBox;
// sky: which way the open sky lies, how much of it a floor sees, and how
// much there is. back: the sunlit ground, the sunlit walls and their side.
void airAt(vec3 q,out vec4 sky,out vec4 back){
  sky=vec4(0.,1.,0.,1.);back=vec4(.8,0.,0.,0.);
  vec2 a=(q.xz-airBox.xy)*airBox.z;
  float out1=max(abs(a.x),abs(a.y));
  float keep=airBox.w*(1.-smoothstep(.40,.485,out1));
  if(keep<=0.)return;
  float h=log(1.+max(0.,q.y-(${(FOOT+.5).toFixed(2)}))/${BEND.toFixed(1)})/${Math.log(1+TALL/BEND).toFixed(6)};
  float z=(clamp(h,0.,1.)*${(SLICES-1).toFixed(1)}+.5)/${(2*SLICES).toFixed(1)};
  vec4 s=texture(openAir,vec3(a+.5,z)),b=texture(openAir,vec3(a+.5,z+.5));
  sky=mix(sky,vec4(s.r*2.-1.,s.b,s.g*2.-1.,s.a),keep);
  back=mix(back,vec4(b.rg,b.ba*2.-1.),keep);
}
// Light of an even sky on a face turned to n.
float skyOn(vec4 sky,vec3 n){return max(0.,.5*sky.w+.5*dot(n,sky.xyz));}
`

const quad = 'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}'
const work = /* glsl */`
varying vec2 at;
uniform highp sampler2D plan;
uniform vec2 middle;
uniform vec3 sun,shed;
uniform float height;
uniform bool second;
const int AROUND=12;
float top(vec2 q){
  vec2 a=(q-middle)/${SIZE.toFixed(1)}+.5;
  if(any(greaterThan(abs(a-.5),vec2(.499))))return ${FLOOR.toFixed(1)};
  return ${CEILING.toFixed(1)}-texture2D(plan,vec2(a.x,1.-a.y)).r*${(CEILING-FLOOR).toFixed(1)};
}
float sunny(vec2 q,float y){
  vec2 way=shed.xz/max(.05,length(shed.xz));
  float rise=shed.y/max(.05,length(shed.xz)),d=2.4,open=1.;
  for(int i=0;i<8;i++){
    open=min(open,1.-smoothstep(0.,2.5,top(q+way*d)-y-rise*d));
    d*=1.62;
  }
  return open;
}
void main(){
  vec2 q=middle+(at-.5)*${SIZE.toFixed(1)};
  float up=0.,whole=0.,ground=0.,walls=0.;
  vec2 lean=vec2(0.),side=vec2(0.);
  for(int i=0;i<AROUND;i++){
    float turn=(float(i)+.5)*${(Math.PI/6).toFixed(6)};
    vec2 way=vec2(cos(turn),sin(turn));
    float s=0.,far=0.,tall=0.,d=1.7;
    for(int k=0;k<11;k++){
      float h=top(q+way*d)-height;
      if(h>0.){float t=h*inversesqrt(h*h+d*d);if(t>s){s=t;far=d;tall=h;}}
      d*=1.46;
    }
    if(!second){
      up+=1.-s*s;whole+=1.-s;
      lean+=way*(acos(s)-s*sqrt(1.-s*s));
    }else{
      if(s>.05){
        vec2 face=q+way*max(0.,far-2.);
        float lit=max(0.,-dot(way,sun.xz))*sunny(face,height+min(tall*.5,far*.6))*s;
        walls+=lit;side+=way*lit;
      }
      vec2 g=q+way*(3.5+.45*max(0.,height-(${FOOT.toFixed(1)})));
      float low=top(g);
      if(low<height+1.)ground+=sunny(g,low+.4)*exp(-max(0.,height-low)*.012);
    }
  }
  const float n=1./float(AROUND);
  // A half sky open to one side leans half its light that way.
  if(!second)gl_FragColor=vec4(lean*n+.5,up*n,whole*n);
  else gl_FragColor=vec4(ground*n,min(1.,walls*n*2.),side/max(.001,walls)*.5+.5);
}
`

export function openAir(ctx,draw) {
  const {renderer,u} = ctx
  const make = () => {
    const t = new T.WebGL3DRenderTarget(SIDE,SIDE,2*SLICES,{depthBuffer:false})
    t.texture.name = 'Open air'
    t.texture.magFilter = t.texture.minFilter = T.LinearFilter
    t.texture.generateMipmaps = false
    return t
  }
  const depth = new T.DepthTexture(PLAN,PLAN,T.UnsignedIntType)
  depth.name = 'Heights from above'
  depth.minFilter = depth.magFilter = T.NearestFilter
  const plan = new T.WebGLRenderTarget(PLAN,PLAN,{depthTexture:depth,format:T.RedFormat})
  const above = new T.OrthographicCamera(-SIZE/2,SIZE/2,SIZE/2,-SIZE/2,0,CEILING-FLOOR)
  above.up.set(0,0,-1)
  u.openAir = {value:null}
  u.airBox = {value:new T.Vector4(0,0,1/SIZE,0)}
  const middle = new T.Vector2(), height = {value:0}, second = {value:false}
  const material = new T.ShaderMaterial({vertexShader:quad,fragmentShader:work,depthTest:false,depthWrite:false,
    uniforms:{plan:{value:depth},middle:{value:middle},sun:u.sun,shed:u.shadowSun ?? u.sun,height,second}})
  const plane = new T.Mesh(new T.PlaneGeometry(2,2),material), lens = new T.OrthographicCamera(-1,1,1,-1,0,1)
  plane.frustumCulled = false
  let shown = null, next = null, slice = -1, due = false
  function part() {
    const active = renderer.getRenderTarget(), k = slice++
    second.value = k >= SLICES
    height.value = FOOT+heightOf(k%SLICES)
    try { renderer.setRenderTarget(next,k); renderer.render(plane,lens) } finally { renderer.setRenderTarget(active) }
    if (slice < 2*SLICES) return
    slice = -1
    ;[shown,next] = [next,shown]
    u.openAir.value = shown.texture
    u.airBox.value.set(middle.x,middle.y,1/SIZE,1)
  }
  return {
    get busy() { return slice >= 0 },
    get middle() { return middle },
    // Again, round (x,z). at once: all of it in this frame, for the load.
    begin(x,z,atOnce = !shown) {
      if (slice >= 0) { due = true; return }
      material.uniforms.shed = u.shadowSun ?? u.sun
      const cell = SIZE/SIDE
      middle.set(Math.round(x/cell)*cell,Math.round(z/cell)*cell)
      above.position.set(middle.x,CEILING,middle.y)
      above.lookAt(middle.x,0,middle.y)
      above.updateMatrixWorld()
      draw(plan,above)
      next ??= make()
      slice = 0
      if (atOnce) while (slice >= 0) part()
    },
    step(p) {
      if (slice >= 0) { part(); return }
      if (due || p && Math.hypot(p.x-middle.x,p.z-middle.y) > STRAY) { due = false; if (p) this.begin(p.x,p.z) }
    }
  }
}
