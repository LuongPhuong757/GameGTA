// The material of the detailed places: the shared paint (render/wash.frag),
// reading its colour, relief and gloss from the photographed layers
// (layers.js), and the pictures themselves, fetched as the player nears a
// place that shows them and let go behind.
import {DataArrayTexture,LinearFilter,LinearMipmapLinearFilter,NoColorSpace,RepeatWrapping,Vector4} from 'three'
import {streetFile} from '../../render/kit.js'
import {again} from '../../again.js'
import {feed,feeds} from '../../render/feed.js'
import {LAYERS,WIDTH,RELIEF,WORLD,UV,KIND} from './layers.js'
import {UNDER,ABOUT} from '../../coast/isle/sea.js'

const list = (type,values) => `${type}[${LAYERS.length}](${values.join(',')})`, fixed = v => Number(v).toFixed(4)
const DECL = /* glsl */`
uniform highp sampler2DArray pictures, reliefs;
uniform vec4 pictured;
const int realKind[${LAYERS.length}]=${list('int',LAYERS.map(l => l.kind))};
const float realSize[${LAYERS.length}]=${list('float',LAYERS.map(l => fixed(l.size)))};
const vec3 realMean[${LAYERS.length}]=${list('vec3',LAYERS.map(l => `vec3(${l.mean.map(v => fixed(v/255)).join(',')})`))};
const int realCut=${LAYERS.findIndex(l => l.cut)};
`
// Towns out over the water (Hallstatt, Santorini, the statue's fort) have no
// streets of lamps round them: their own light lies on them after dark, in
// warm pools, up from below.
const LAMPLIT = 'if(p.x>10480.||p.x<-7900.||'+ABOUT+'){float poolA=.5+.5*sin(p.x*.21+1.7*sin(p.z*.13)+p.y*.17)*sin(p.z*.19+1.3*sin(p.x*.09)-p.y*.23),poolB=.5+.5*sin(p.x*.53+p.y*.41)*sin(p.z*.47-p.y*.31);dim+=vec3(.300,.170,.072)*(.22+1.6*smoothstep(.38,.90,poolA*.7+poolB*.3))*(1.-.55*max(0.,n.y));}'
// The patches, each on a line of the shared paint that must be there.
const PATCHES = [
  ['void main(){',DECL+'void main(){'],
  ['int k=clamp(int(vSurface.x+.5),0,15);',`
  int told=int(vSurface.x+.5),layer=-1;
  float toldGlow=vSurface.y,toldGrip=vSurface.z;
  if(told>=${UV}){toldGlow*=4.;toldGrip*=4.;}
  if(told>=${KIND})told-=${KIND};
  else if(told>=${WORLD})layer=told>=${UV}?told-${UV}:told-${WORLD};
  int k=layer<0?clamp(told,0,15):realKind[layer];`],
  ['bool real=photoDepth[plate]>0.;','bool real=layer<0&&photoDepth[plate]>0.;'],
  ['vec4 b=texture2D(strokeSheet,page*vec2(.203,.174));',`
  if(layer>=0){
    base=min(vTint*2.,vec3(2.));
    vec2 at=vSurface.x>${UV-.5}?vCard*16.:vec2(page.x,(an.y>max(an.x,an.z))?page.y:-page.y)/realSize[layer];
    vec2 ax=dFdx(at),ay=dFdy(at);
    vec4 pic=mix(vec4(realMean[layer],1.),textureGrad(pictures,vec3(at,float(layer)),ax,ay),pictured.x);
    if(layer>=realCut){
      if(!gl_FrontFacing||pictured.x<.5||pic.a<.42)discard;
      w=vec4(.5,.5,.5,.3);
    }else{
      vec3 rel=mix(vec3(.5,.5,.8),textureGrad(reliefs,vec3(at,float(layer)),ax,ay).rgb,pictured.x);
      vec2 lean=(rel.xy*2.-1.)*(1.-smoothstep(60.,140.,dist));
      vec3 px=dFdx(p),py=dFdy(p),tx=cross(py,N),ty=cross(N,px);
      vec3 along=tx*ax.x+ty*ay.x,down=tx*ax.y+ty*ay.y;
      float even=inversesqrt(max(dot(along,along),dot(down,down))+1e-14);
      N=normalize(N*sqrt(max(.05,1.-dot(lean,lean)))+(along*lean.x+down*lean.y)*even*1.15);
      w=vec4(.5,.5,.5,1.-rel.z);
    }
    // Broad weather over it, so its repeat does not show.
    float broad=texture2D(strokeSheet,vBoard.xz*.017+vBoard.y*.011).r;
    base*=pic.rgb*(1.+(broad-.5)*.30);
  }
  vec4 b=texture2D(strokeSheet,page*vec2(.203,.174));`],
  ['float wash = (','float wash = (layer>=0?.35:1.)*('],
  ['float grip=vSurface.z;','float grip=toldGrip;'],
  ['float glow=vSurface.y;',`float glow=toldGlow;
  // The Eiffel Tower's lamps stand inside it: gold, brightest from below.
  if(layer<0&&k==4&&glow<-.5&&abs(p.x+556.)<110.&&abs(p.z-1277.)<110.)base*=mix(vec3(1.),vec3(1.80,1.40,.86)*(.42+.42*max(0.,-N.y)+.34*abs(N.x)+.55*texture2D(strokeSheet,vec2(p.x+p.z,p.y)*.021).r),night);`],
  // The shade under eaves dims the sky's light, and leaves the sun its own.
  ['vec3 sum=fill*(1.-night)+dim*night+key*facing;','if(layer>=0){fill*=1.22;dim*=1.25;'+LAMPLIT+'}\n  if(vSurface.x>'+(UV-.5)+'){fill*=grip;dim*=mix(grip,1.,.3)*1.7;key*=mix(1.,smoothstep(.0,.55,grip),.5);grip=1.;}\n  vec3 sum=fill*(1.-night)+dim*night+key*facing;']
]

export function surfaces(ctx,aerial) {
  const material = ctx.material({name:'Detailed places',aerial,finish:`if(${ABOUT}){if(k==8&&glow>.2)lit=mix(lit,vec3(1.02,.66,.33)*(.72+.28*b.r),night*.9);${UNDER}}`,uniforms:{pictures:{value:null},reliefs:{value:null},pictured:{value:new Vector4()}}})
  for (const [from,to] of PATCHES) {
    if (!material.fragmentShader.includes(from)) {
      // Cities without photographed surfaces have no plates to tell apart.
      throw Error('Detailed places: the shared paint has changed: '+from)
    }
    material.fragmentShader = material.fragmentShader.replace(from,() => to)
  }
  return material
}

const blank = (side,name) => {
  const t = new DataArrayTexture(new Uint8Array(4*LAYERS.length*side*side),side,side,LAYERS.length)
  t.name = name; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter
  t.colorSpace = NoColorSpace; t.generateMipmaps = true; t.anisotropy = side > 512 ? 8 : 4
  return t
}
// The pictures come within `near` metres of a place and go past `far`.
export function pictures(ctx,material,places,{near = 1300,far = 1700} = {}) {
  const u = material.uniforms, one = blank(1,'Detailed places · none')
  one.needsUpdate = true
  u.pictures.value = u.reliefs.value = one
  if (typeof fetch !== 'function' || typeof createImageBitmap !== 'function' || typeof location === 'undefined') return {}
  const side = ctx.low ? [WIDTH/2,RELIEF/2] : [WIDTH,RELIEF]
  let state = 'none', turn = 0, held = [], again = 0
  async function bytes(name,n) {
    const answer = await again(streetFile(name))
    if (!answer.ok) throw Error(name)
    const image = await createImageBitmap(await answer.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none',resizeWidth:n,resizeHeight:n,resizeQuality:'medium'})
    const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(n,n) : Object.assign(document.createElement('canvas'),{width:n,height:n})
    const c = canvas.getContext('2d',{willReadFrequently:true})
    c.drawImage(image,0,0); image.close?.()
    return c.getImageData(0,0,n,n).data
  }
  async function load() {
    const mine = ++turn, [a,b] = side, color = blank(a,'Detailed places · colour'), relief = blank(b,'Detailed places · relief')
    state = 'asked'
    try {
      for (const [i,l] of LAYERS.entries()) {
        const [c,r] = await Promise.all([bytes(`place-${l.name}.webp`,a),l.cut ? null : bytes(`place-${l.name}-n.webp`,b)])
        if (turn !== mine) return
        color.image.data.set(c,i*4*a*a); if (r) relief.image.data.set(r,i*4*b*b)
      }
    } catch { if (turn === mine) { state = 'none'; again = performance.now()+20000 } return }
    // To the card a few rows a frame (render/feed.js).
    state = 'sending'; held = [relief,color]
  }
  function drop() { turn++; k = 0; sending = null; state = 'none'; for (const t of held) t.dispose(); held = []; u.pictures.value = u.reliefs.value = one; u.pictured.value.x = 0 }
  let k = 0, sending = null
  ctx.tick((t,dt,camera) => {
    if (!camera) return
    if (state === 'sending') {
      const next = held[k]
      if (sending || next) {
        if (sending) { if (sending.step()) sending = null }
        else if (feeds(ctx.renderer)) { sending = feed(ctx.renderer,next); k++ }
        else { next.needsUpdate = true; ctx.renderer?.initTexture(next); k++ }
        return
      }
      k = 0; [u.reliefs.value,u.pictures.value] = held; state = 'up'
      for (const h of held) h.image = {...h.image,data:null}
      for (const h of held) h.source.dataReady = false
    }
    if (state === 'up' && u.pictured.value.x < 1) u.pictured.value.x = Math.min(1,u.pictured.value.x+(dt || .02)*1.6)
    const d = Math.min(...places.map(([x,z]) => Math.hypot(camera.position.x-x,camera.position.z-z)))
    if (state === 'none' && d < near && performance.now() > again) load()
    else if (state !== 'none' && d > far) drop()
  })
  return {get state() { return state }}
}
