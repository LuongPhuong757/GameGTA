// Coconut palms for any beach. grow(ctx, spots) is all a beach calls: it
// plants one where each spot says, fine near by and plain from afar, moved
// by the wind and casting its shade. The model is photographed and comes as
// files (tools/coast/palm.mjs), asked for once, after the world stands;
// until then nothing is drawn. trunks(spots) is what of them is solid, known
// at once.
//   spot: {x, y, z: its foot, kind: 0..3, tall: metres to its heart,
//          yaw: which way it leans, (sin yaw, cos yaw), tint: [r, g, b]}
//   kind: 0 upright, 1 tall and slender, 2 leaning, 3 far over the water
import {BufferAttribute,BufferGeometry,DataArrayTexture,DoubleSide,InstancedMesh,LinearFilter,LinearMipmapLinearFilter,Matrix4,MeshDepthMaterial,NoColorSpace,Quaternion,RepeatWrapping,ShaderMaterial,Texture,Vector3} from 'three'
import {streetFile} from '../render/kit.js'
import {stand} from './stand.js'

export const KINDS = 4
// The middle of each kind's trunk from foot to heart, [x, y, z], 10 m tall
// and leaning along +z. Printed by tools/coast/palm.mjs.
export const LINES = [[[0,0,0],[0,1.72,0.05],[0,3.22,0.17],[0,5.2,0.46],[0,6.57,0.72],[0,8.32,1.04],[0,10,1.15]],[[0,0,0],[0,1.72,0.16],[0,3.22,0.35],[0,5.2,0.68],[0,6.57,0.93],[0,8.32,1.21],[0,10,1.31]],[[0,0,0],[0,1.88,0.27],[0,3.51,0.79],[0,5,1.63],[0,6.53,2.86],[0,8.43,4.04],[0,9.89,4.35]],[[0,0,0],[0,1.88,0.85],[0,3.51,1.79],[0,5,2.9],[0,6.53,4.27],[0,8.43,5.53],[0,9.89,5.86]]]

const UP = new Vector3(0,1,0), Q = new Quaternion(), P = new Vector3(), B = new Vector3()
const matrix = ({x,y,z,tall,yaw}) => new Matrix4().compose(P.set(x,y,z),Q.setFromAxisAngle(UP,yaw),B.setScalar(tall/10))

// What of a palm stops a man: its trunk, in short posts along its lean.
export function trunks(spots) {
  return spots.flatMap(({x,y,z,kind,tall,yaw}) => LINES[kind].slice(1).map((b,i) => {
    const a = LINES[kind][i], k = tall/10, s = Math.sin(yaw), q = Math.cos(yaw), u = (a[0]+b[0])/2, v = (a[2]+b[2])/2
    return {x:x+(u*q+v*s)*k,y:y+(a[1]+b[1])/2*k,z:z+(v*q-u*s)*k,w:.44,h:(b[1]-a[1])*k+.05,d:.44,yaw:0,r:.22,slope:0,tag:'building',grip:true,roof:true,camera:false}
  }))
}

// The wind: slow in the trunk, quick at the tips of the leaves, each leaf in
// its own time.
const WIND = /* glsl */`
  {
    float far1=sway.x*sway.x*1.1,phase=sway.y*6.283+m[3].x*.7+m[3].z*.9;
    float gust=.65+.35*sin(time*.37+m[3].x*.05+m[3].z*.03);
    wp.xz+=(far1*(vec2(.42,.26)+vec2(.34,.46)*sin(time*vec2(1.15,.93)+phase)))*gust*wind;
    wp.y+=far1*gust*wind*.40*sin(time*2.1+phase*1.7);
  }
`
// Its colour, relief and the leaves' cut out of the photographs. The code in
// surface.x is the paint's own kind + 16 * layer.
const PATCHES = [
  ['void main(){','uniform highp sampler2DArray palmPictures,palmReliefs;\nvoid main(){'],
  ['int k=clamp(int(vSurface.x+.5),0,15);','int told=int(vSurface.x+.5),layer=told>>4,k=told&15;'],
  ['vec4 w=vec4(.5);',`vec4 w=vec4(.5);
  {
    vec2 ax=dFdx(vCard),ay=dFdy(vCard);
    vec4 pic=textureGrad(palmPictures,vec3(vCard,float(layer)),ax,ay);
    if(layer==2){
      // Leaflets grow thinner in each smaller picture: thicken them again.
      vec2 a1=ax*float(textureSize(palmPictures,0).x),a2=ay*float(textureSize(palmPictures,0).x);
      float mip=max(0.,.5*log2(max(dot(a1,a1),dot(a2,a2))+1e-9));
      if(pic.a*(1.+mip*.30)<.46)discard;
    }
    base*=pic.rgb*(k==10?vec3(1.02,1.30,1.55):vec3(1.12));
    if(dist<90.){
      vec2 lean=textureGrad(palmReliefs,vec3(vCard,float(layer)),ax,ay).rg*2.-1.;
      lean*=1.-smoothstep(45.,90.,dist);
      vec3 px=dFdx(p),py=dFdy(p),tx=cross(py,N),ty=cross(N,px),along=tx*ax.x+ty*ay.x,down=tx*ax.y+ty*ay.y;
      float even=inversesqrt(max(dot(along,along),dot(down,down))+1e-14);
      N=normalize(N*sqrt(max(.05,1.-dot(lean,lean)))+(along*lean.x+down*lean.y)*even);
    }
  }`]
]
function paint(ctx,aerial,pictures,reliefs) {
  const material = ctx.material({name:'Coconut palms',aerial,side:DoubleSide,bendDecl:'attribute vec2 sway;',bend:WIND,uniforms:{palmPictures:{value:pictures},palmReliefs:{value:reliefs}}})
  for (const [from,to] of PATCHES) {
    if (!material.fragmentShader.includes(from)) throw Error('Coconut palms: the shared paint has changed: '+from)
    material.fragmentShader = material.fragmentShader.replace(from,() => to)
  }
  return material
}

// {kinds: [{line, levels: [geometry], leaves, wood: what casts shade}]}.
export function readPalm(buffer) {
  const size = new DataView(buffer).getUint32(0,true), base = 4+size, meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
  const take = (Kind,[at,n]) => new Kind(buffer,base+at,n)
  return {kinds:meta.kinds.map(kind => {
    const levels = kind.levels.map(l => {
      const g = new BufferGeometry(), steps = take(Int16Array,l.pos), pos = new Float32Array(steps.length), code = take(Uint8Array,l.code), surface = new Float32Array(3*l.n)
      for (let i = 0; i < pos.length; i++) pos[i] = steps[i]/2000
      for (let i = 0; i < l.n; i++) { surface[3*i] = code[i]; surface[3*i+2] = 1 }
      const grey = take(Uint8Array,l.col), color = new Uint8Array(3*l.n)
      for (let i = 0; i < color.length; i++) color[i] = grey[Math.floor(i/3)]
      g.setAttribute('position',new BufferAttribute(pos,3)); g.setAttribute('normal',new BufferAttribute(take(Int8Array,l.nor),4,true))
      g.setAttribute('uv',new BufferAttribute(take(Float32Array,l.uv),2)); g.setAttribute('sway',new BufferAttribute(take(Uint8Array,l.sway),2,true))
      g.setAttribute('color',new BufferAttribute(color,3,true)); g.setAttribute('surface',new BufferAttribute(surface,3))
      g.setIndex(new BufferAttribute(take(Uint16Array,l.index),1))
      return g
    })
    const part = ([from,to]) => { const g = new BufferGeometry(), whole = levels[1]; for (const k of ['position','uv']) g.setAttribute(k,whole.getAttribute(k)); g.setIndex(new BufferAttribute(whole.index.array.slice(from,to),1)); return g }
    return {line:kind.line,levels,leaves:part(kind.levels[1].leaf),wood:part([0,kind.levels[1].trunk])}
  })}
}

const LAYERS = 4
async function pixels(name,w,h) {
  const answer = await fetch(streetFile(name))
  if (!answer.ok) throw Error(name)
  const image = await createImageBitmap(await answer.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none',resizeWidth:w,resizeHeight:h,resizeQuality:'medium'})
  const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w,h) : Object.assign(document.createElement('canvas'),{width:w,height:h}), c = canvas.getContext('2d',{willReadFrequently:true})
  c.drawImage(image,0,0); image.close?.()
  return c.getImageData(0,0,w,h).data
}
function sheets(data,side,name) {
  const t = new DataArrayTexture(new Uint8Array(data.buffer),side,side,LAYERS)
  t.name = 'Coconut palm · '+name; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter
  t.colorSpace = NoColorSpace; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true
  return t
}
async function fetched(ctx) {
  const side = ctx.low ? 512 : 1024
  const [kit,colour,relief,cut] = await Promise.all([fetch(streetFile('palm.bin')).then(r => { if (!r.ok) throw Error('palm.bin'); return r.arrayBuffer() }).then(readPalm),
    pixels('palm.webp',side,side*LAYERS),pixels('palm-n.webp',side/2,side/2*LAYERS),pixels('palm-cut.webp',side,side)])
  for (let i = 0; i < side*side; i++) colour[(2*side*side+i)*4+3] = cut[4*i]
  // The shade needs only the cut, small.
  const small = 256, step = side/small, mask = new Uint8ClampedArray(4*small*small)
  for (let y = 0; y < small; y++) for (let x = 0; x < small; x++) { let s = 0; for (let j = 0; j < step; j++) for (let i = 0; i < step; i++) s += cut[4*((y*step+j)*side+x*step+i)]; mask.fill(s/step/step,4*(y*small+x),4*(y*small+x)+4) }
  const map = new Texture(await createImageBitmap(new ImageData(mask,small,small),{premultiplyAlpha:'none'}))
  map.wrapS = map.wrapT = RepeatWrapping; map.flipY = false; map.generateMipmaps = false; map.minFilter = LinearFilter; map.needsUpdate = true
  return {...kit,map,colour:sheets(colour,side,'colour'),relief:sheets(relief,side/2,'relief')}
}

const unseen = new ShaderMaterial({name:'Palm shade'})
unseen.visible = false
// One set of files and one paint serve every beach.
const kits = new WeakMap()
export function grow(ctx,spots,{name = 'Palms',aerial,parent = ctx.scene,far = 2800} = {}) {
  if (typeof fetch !== 'function' || typeof createImageBitmap !== 'function' || typeof location === 'undefined') return
  const items = spots.map(s => ({...s,tint:s.tint ?? [1,1,1],matrix:matrix(s)}))
  let asked = false
  ctx.tick(() => {
    if (asked) return
    asked = true
    if (!kits.has(ctx)) kits.set(ctx,fetched(ctx).then(kit => Object.assign(kit,{paint:paint(ctx,aerial,kit.colour,kit.relief)})))
    kits.get(ctx).then(kit => {
      stand(ctx,name,items,(ctx.low ? [[26,0],[120,1],[far,2]] : [[70,0],[260,1],[far,2]]).map(([until,level]) => ({until,geometry:kind => kit.kinds[kind].levels[level]})),kit.paint)
      // Their shade is cast by a set that stands still (render/shadows.js).
      const cut = new MeshDepthMaterial({side:DoubleSide,colorWrite:false,polygonOffset:true,polygonOffsetFactor:1.52,polygonOffsetUnits:3,map:kit.map,alphaTest:.34})
      for (const kind of new Set(items.map(i => i.kind))) for (const part of ['wood','leaves']) {
        const all = items.filter(i => i.kind === kind), m = new InstancedMesh(kit.kinds[kind][part],unseen,all.length)
        all.forEach((i,k) => m.setMatrixAt(k,i.matrix))
        m.name = name+' · shade · '+kind+' · '+part
        m.castShadow = true; m.userData.dynamic = false
        if (part === 'leaves') m.customDepthMaterial = cut
        m.computeBoundingSphere()
        parent.add(m)
      }
    }).catch(error => console.warn('Coconut palms: '+error.message))
  })
}
