// The sand of a beach (layout.js): one smooth mesh, the sloping bodies it is
// walked on down into the water, the paint that wets it, and the shallows in
// front of it with the waves that run in and break.
import * as T from 'three'
import {STREET,WATER} from '../../island/water/kit.js'
import {islandAir} from '../../island/water/index.js'
import {ripples} from '../../world/river/water.js'
import {surfaceOffset} from '../../render/offset.js'
import {surfaces} from '../../island/real/paint.js'
import {dyed} from '../../island/real/layers.js'
import {world,brink,reach,waterline,level} from './layout.js'

// What the sand is walked on: a row of slabs falling into the river, each
// four metres of the shore. (On the level the ground itself is stood on.)
export function slabs(b) {
  const out = [], n = Math.ceil(b.L/4), w = b.L/n, d = reach(b)
  for (let k = 0; k < n; k++) {
    const u = (k+.5)*w-b.L/2, v = brink(b,u), [x,z] = world(b,u,v+d/2-.3)
    // Its top meets the level at the brink; it starts a little inland of it.
    out.push({x,y:STREET-(d/2-.3)*b.fall-.5,z,w:w+.3,h:1,d:d+.6,yaw:b.yaw,slope:-b.fall,r:0,tag:'pier',grip:false,roof:true,camera:true})
  }
  return out
}

// A cheap smooth noise, for the lie of the sand.
const lump = (x,z) => Math.sin(x*.31+1.3*Math.sin(z*.17))*Math.sin(z*.27+1.1*Math.sin(x*.13))*.5+Math.sin(x*.83+z*.41)*Math.sin(z*.71-x*.23)*.3
// How high the sand is drawn: a shade over where it is walked on, so a boot
// stands in it, rounded at the brink and never quite flat.
export function drawn(b,u,v) {
  const d = v-brink(b,u), soft = 2.5
  const drop = d < -soft ? 0 : d < soft ? (d+soft)**2/(4*soft)*b.fall : d*b.fall
  const [x,z] = world(b,u,v), dry = Math.max(0,Math.min(1,(4-d)/12))
  return STREET+.045+lump(x,z)*.035*dry-drop+(d > -soft && d < soft ? .02 : 0)
}

export function sandGeometry(b,low = false) {
  const du = low ? 4 : 2, n = Math.round(b.L/du), rows = [], end = b.flat+Math.max(0,b.bow,b.spit?.[1] ?? 0)+reach(b)+6
  for (let v = b.back; v < end; v += (low ? 3 : 1.5)) rows.push(v)
  rows.push(end)
  const m = rows.length, position = new Float32Array((n+1)*m*3), normal = new Float32Array((n+1)*m*3), color = new Float32Array((n+1)*m*3), surface = new Float32Array((n+1)*m*3), uv = new Float32Array((n+1)*m*2), index = []
  const stones = dyed('gravel',0x9d988d), tint = b.pebble ? [stones.color>>16&255,stones.color>>8&255,stones.color&255].map(v => v/255) : [.835,.785,.685], kind = b.pebble ? stones.kind : 13
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) {
    const u = b.L*(i/n-.5), v = rows[j], k = i*m+j, [x,z] = world(b,u,v), y = drawn(b,u,v), e = .7
    position.set([x,y,z],3*k)
    // Its slope in the beach's frame, turned into the world's.
    const gu = (drawn(b,u+e,v)-drawn(b,u-e,v))/(2*e), gv = (drawn(b,u,v+e)-drawn(b,u,v-e))/(2*e), l = 1/Math.hypot(gu,gv,1)
    normal.set([(-gu*b.c-gv*b.s)*l,l,(gu*b.s-gv*b.c)*l],3*k)
    color.set(tint,3*k); surface.set([kind,0,1],3*k)
    if (i < n && j+1 < m) index.push(k,k+1,k+m+1,k,k+m+1,k+m)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(position,3)); g.setAttribute('normal',new T.BufferAttribute(normal,3))
  g.setAttribute('color',new T.BufferAttribute(color,3)); g.setAttribute('surface',new T.BufferAttribute(surface,3)); g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setIndex(index)
  return g
}

// A strip of water along the beach, from just up the sand to where the
// river is itself again; uv: metres out from the still waterline.
const OUT = [-4,-1,0,1.5,4,8,14,24,40]
export function shallowsGeometry(b) {
  const n = Math.round(b.L/3), m = OUT.length, position = new Float32Array((n+1)*m*3), uv = new Float32Array((n+1)*m*2), index = []
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) {
    const u = b.L*(i/n-.5), k = i*m+j, [x,z] = world(b,u,waterline(b,u)+OUT[j])
    position.set([x,WATER+.085,z],3*k); uv.set([Math.min(1,Math.min(i,n-i)/4),OUT[j]],2*k)
    if (i < n && j+1 < m) index.push(k,k+1,k+m+1,k,k+m+1,k+m)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(position,3)); g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setIndex(index)
  return g
}

// The waves, told once for the sand and for the water: how far through its
// run each is at a place along the shore, and how high it washes up.
const WAVES = /* glsl */`
float waveAt(float u){ return time*.115+.33*sin(u*.023)+.21*sin(u*.061+1.7)+.05*sin(u*.19+.6); }
float washAt(float u,float c){ float n=floor(c); c=fract(c); return (.10+.075*sin(n*2.4+u*.031)+.05*sin(u*.11+n))*2.6*smoothstep(0.,.20,c)*(1.-smoothstep(.22,1.02,c)); }
`
const fixed = v => Number(v).toFixed(4)

// The shared paint, wet where the river has been.
function sandPaint(ctx,b) {
  // Pebbles are the detailed places' own gravel, their pictures shared.
  const shared = b.pebble && ctx.photo && ctx.detailPaint, material = shared ? surfaces(ctx,islandAir) : ctx.material({name:'Shore sand',aerial:islandAir})
  if (shared) { material.name = 'Shore pebbles'; for (const k of ['pictures','reliefs','pictured']) material.uniforms[k] = ctx.detailPaint.uniforms[k] }
  if (!ctx.photo) return material
  const swap = (from,to) => {
    if (!material.fragmentShader.includes(from)) throw Error('Shore sand: the shared paint has changed: '+from)
    material.fragmentShader = material.fragmentShader.replace(from,() => to)
  }
  swap('void main(){',WAVES+'void main(){')
  // Its picture is of a shore strewn with weed: kept for its grain, not its
  // stains, which would come round again every five metres.
  swap('base*=mix(1.,2.*w.r,.92)*(1.+(broad.r-.5)*.34);','base*=mix(1.,2.*clamp(w.r,.30,.75),.62)*(1.+(broad.r-.5)*.16);')
  swap('base*=mix(.80,1.,smoothstep(.0,.45,w.b));','base*=mix(.94,1.,smoothstep(.0,.45,w.b));')
  swap('photoDepth[plate]/(e*size)','photoDepth[plate]*.55/(e*size)')
  swap('base*=1.+(w.g-.5)*vec3(1.1,.1,-1.1);','base*=1.+(w.g-.5)*vec3(.12,.0,-.12);')
  swap('vec4 b=texture2D(strokeSheet,page*vec2(.203,.174));',`
  float alongS=dot(p.xz,vec2(${fixed(b.c)},${fixed(-b.s)})), rise=p.y-(${fixed(WATER+.04)});
  float cycle=waveAt(alongS), wash1=washAt(alongS,cycle);
  float ragged=(texture2D(strokeSheet,p.xz*.043).r-.5)*.16+(texture2D(strokeSheet,p.xz*.31).g-.5)*.05;
  float lead=rise-wash1+ragged*smoothstep(.0,.05,wash1);
  float film=1.-smoothstep(-.012,.012,lead);
  float damp1=1.-smoothstep(.30,.92,rise+ragged*2.2);
  // What the last high water left: a dark, broken line of weed and shell.
  float drift1=smoothstep(.16,.0,abs(rise-1.12+ragged*2.6))*smoothstep(.44,.70,texture2D(strokeSheet,p.xz*.19).b);
  // Trodden and blown: soft dints, each lit on one side.
  float dry1=(1.-damp1)*(1.-smoothstep(25.,90.,dist));
  vec2 dint=vec2(texture2D(strokeSheet,p.xz*.115).r-texture2D(strokeSheet,p.xz*.115+vec2(.012,0.)).r,texture2D(strokeSheet,p.xz*.115).r-texture2D(strokeSheet,p.xz*.115+vec2(0.,.012)).r);
  dint+=.6*vec2(texture2D(strokeSheet,p.xz*.37).g-texture2D(strokeSheet,p.xz*.37+vec2(.015,0.)).g,texture2D(strokeSheet,p.xz*.37).g-texture2D(strokeSheet,p.xz*.37+vec2(0.,.015)).g);
  N=normalize(N+vec3(dint.x,0.,dint.y)*${b.pebble ? '.4' : '.45'}*dry1);
  base*=1.+(texture2D(strokeSheet,p.xz*.0091).r-.5)*.22;
  base=mix(base,base*vec3(.60,.54,.46),drift1*.55);
  base*=mix(vec3(1.),${b.pebble ? 'vec3(.50,.51,.53)' : 'vec3(.56,.51,.46)'},damp1);
  w.a=mix(w.a,.88,damp1*damp1);
  N=normalize(mix(N,normalize(vForm),.75*damp1));
  // The sheet of water run up it, clear, with its lace of foam in front.
  float bubble=texture2D(strokeSheet,p.xz*.42+cycle*.05).r*.55+texture2D(strokeSheet,p.xz*1.31).g*.45;
  float lace=film*smoothstep(-.19,-.01,lead)*smoothstep(.42,.55,bubble+.22*smoothstep(-.05,0.,lead));
  float spent=damp1*(1.-film)*smoothstep(.05,.0,lead)*smoothstep(.54,.64,bubble)*.5;
  base=mix(base,base*vec3(.80,.93,.92),film);
  w.a=mix(w.a,1.,film);
  base=mix(base,vec3(.93,.95,.94),min(1.,lace*.92+spent));
  w.a=mix(w.a,.25,lace);
  vec4 b=texture2D(strokeSheet,page*vec2(.203,.174));`)
  return material
}

let tide = null
const vertexShader = /* glsl */`
varying vec3 at; varying vec2 lay;
void main(){ at=(modelMatrix*vec4(position,1.)).xyz; lay=uv; gl_Position=projectionMatrix*viewMatrix*vec4(at,1.); }`
const shallows = b => /* glsl */`
varying vec3 at; varying vec2 lay;
uniform vec3 sun;
uniform float time, night;
uniform sampler2D tide;
${islandAir}
${WAVES}
void main(){
  float u=dot(at.xz,vec2(${fixed(b.c)},${fixed(-b.s)})), d=lay.y;
  vec3 look=normalize(at-cameraPosition);
  float dist=distance(at,cameraPosition);
  vec2 r=texture2D(tide,at.xz*.037-time*.011).rg-.5, v=texture2D(tide,at.zx*vec2(.13,-.11)+time*.021).rg-.5, q=texture2D(tide,at.xz*.41+time*.03).rg-.5;
  float cycle=waveAt(u), c=fract(cycle);
  d+=r.x*1.5+v.x*.5;
  // Sand seen through a hand of water, then green, then the river's own.
  float deep=clamp(d/36.,0.,1.);
  vec3 bed=${b.pebble ? 'vec3(.300,.320,.300)' : 'vec3(.560,.545,.430)'};
  vec3 body=mix(bed,vec3(.235,.420,.385),smoothstep(.0,.34,deep));
  // The light the ripples gather on the bed.
  float net=smoothstep(.10,.0,abs(v.x+q.y*.35))*(1.-smoothstep(.05,.45,deep));
  body*=1.+.30*net*(1.-night);
  float alpha=(1.-smoothstep(.10,1.,deep))*.90*lay.x;
  // Each wave stands up as it comes in, and breaks.
  float foam=0., stand=0.;
  for(int j=0;j<3;j++){
    float n=floor(cycle)+float(-j), front=9.5*(float(j)+1.-c)-.3, s=d-front, big=.75+.25*sin(n*2.4+u*.05);
    // It is spent as it reaches the sand, before the next is counted first.
    float near1=(1.-smoothstep(6.,21.*big,front))*smoothstep(-.3,1.6,front);
    float torn=v.y*.9+q.x*.8+r.y;
    foam+=near1*smoothstep(-.22,.02,s)*exp(-max(0.,s)*(.42+front*.05))*smoothstep(-.34+.30*smoothstep(0.,2.4,s),.10+.30*smoothstep(0.,2.4,s),torn+.24);
    stand+=(1.-smoothstep(8.,19.,front))*smoothstep(-.3,1.6,front)*exp(-(s+.5)*(s+.5)*1.1);
  }
  foam+=smoothstep(.9,.1,abs(d))*smoothstep(-.05,.20,v.y+q.x*.7)*.6;
  vec3 N=normalize(vec3((r.x+.6*v.x+.4*q.x)*.30,1.,(r.y+.6*v.y+.4*q.y)*.30)+vec3(${fixed(-b.s)},0.,${fixed(-b.c)})*stand*.22);
  vec3 back=reflect(look,N); back.y=abs(back.y);
  float turn=1.-max(0.,dot(-look,N)), fresnel=.03+.72*turn*turn*turn*turn;
  vec3 col=body*mix(1.,.085,night)*(1.-.22*stand);
#ifdef CLEAR
  col=mix(col,clearSky(back),fresnel*.85);
#endif
  float shine=max(0.,dot(back,sun));
  col+=(1.-night)*vec3(1.,.93,.80)*(.8*pow(shine,240.)+.10*pow(shine,18.));
  foam=clamp(foam,0.,1.)*lay.x;
  col=mix(col,mix(vec3(.90,.93,.92),vec3(.13,.15,.18),night),foam*.92);
  alpha=max(alpha,foam*.95);
  // Far off it is the river's again: the two lie too close to tell apart.
  alpha*=1.-smoothstep(420.,800.,dist);
  if(alpha<.004)discard;
  gl_FragColor=vec4(max(air(col,at),vec3(.002)),alpha);
}`

// The two meshes of a beach. far: how near it is drawn (its far blocks
// stand beyond, main.js and the rest).
export function sand(ctx,b,far) {
  const u = ctx.u, out = []
  const bed = new T.Mesh(sandGeometry(b,ctx.low),sandPaint(ctx,b))
  bed.name = b.name+' · sand'
  const water = new T.Mesh(shallowsGeometry(b),new T.ShaderMaterial({name:b.name+' · shallows',vertexShader,fragmentShader:shallows(b),transparent:true,depthWrite:false,side:T.DoubleSide,
    ...surfaceOffset(ctx,1,8),
    uniforms:{sun:u?.sun,night:u?.night,time:u?.time,...u?.mist ? {mist:u.mist} : {},tide:{value:tide ??= ripples()}}}))
  water.name = b.name+' · shallows'
  for (const m of [bed,water]) { m.matrixAutoUpdate = false; m.castShadow = false; m.userData.dynamic = false; out.push(m) }
  bed.receiveShadow = true
  ctx.tick?.((t,dt,camera) => { if (camera) { const on = Math.hypot(camera.position.x-b.x,camera.position.z-b.z) < far; bed.visible = water.visible = on } })
  return out
}
export {level}
