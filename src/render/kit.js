// The streets' detailed models for a city in plain light (Saigon): cars,
// motorbikes, their riders and the people on foot, drawn near the player in
// place of the city's own light ones. Made by tools/street (pack.py tells
// the format); where each comes from is in data/street/CREDITS.md.
import {BufferAttribute,BufferGeometry,DynamicDrawUsage,FrontSide,InstancedBufferAttribute,InstancedMesh,LinearMipmapLinearFilter,Texture} from 'three'
import {again} from '../again.js'
import {unfold} from './fold.js'

export const STAMP = typeof __STREET__ === 'undefined' ? '' : '?v='+__STREET__
export const streetFile = name => new URL('street/'+name+STAMP,location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,''))

// The packed file, read: {white, meshes:{name:{lods:[{pos,uv,nor,extra,index}], ...}}}.
export function readKit(buffer) {
  const size = new DataView(buffer).getUint32(0,true), base = 4+size
  const kit = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
  for (const mesh of Object.values(kit.meshes)) mesh.lods = mesh.lods.map(([at,n,first,count]) => {
    const pos = new Float32Array(3*n), uv = new Uint16Array(2*n), nor = new Int8Array(4*n), extra = new Uint8Array(5*n)
    const s = new Int16Array(buffer,base+at,12*n), u = new Uint16Array(buffer,base+at,12*n), b = new Int8Array(buffer,base+at,24*n), e = new Uint8Array(buffer,base+at,24*n)
    for (let k = 0; k < n; k++) {
      for (let c = 0; c < 3; c++) { pos[3*k+c] = s[12*k+c]/2000; nor[4*k+c] = b[24*k+10+c] }
      uv[2*k] = u[12*k+3]; uv[2*k+1] = u[12*k+4]
      for (let c = 0; c < 5; c++) extra[5*k+c] = e[24*k+13+c]
    }
    return {pos,uv,nor,extra,index:new Uint16Array(buffer,base+first,count).slice()}
  })
  return kit
}

export async function sheet(name,low) {
  const answer = await again(streetFile(name))
  if (!answer.ok) throw Error(name)
  const image = await createImageBitmap(await answer.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'})
  const map = new Texture(image)
  map.flipY = false; map.minFilter = LinearMipmapLinearFilter; map.anisotropy = 4; map.name = 'Street kit · '+name
  map.needsUpdate = true
  return map
}
// Fetched beside the rest of the load. Null without it: the light models stay.
// city: one with vehicles and street props of its own (tools/street/city.py),
// drawn from its sheets in place of the shared vehicles'. Of the shared models
// it has the people on foot alone (scripts/fold.mjs, walkers), not the bikes,
// which only Saigon has, nor their riders.
// A model's file, as tools/ made it (it comes folded: fold.js).
export const packed = name => again(streetFile(name)).then(r => { if (!r.ok) throw Error(name); return r.arrayBuffer() }).then(b => unfold(b))
export async function streetKit(city) {
  try {
    const [buffer,vehicles,people,own,props] = await Promise.all([packed(city ? 'walkers.bin' : 'kit.bin'),sheet((city ?? 'kit')+'.webp'),sheet('people.webp'),
      city ? packed(city+'.bin') : null,city ? sheet(city+'-props.webp') : null])
    const kit = readKit(buffer)
    if (own) { const mine = readKit(own); kit.white = mine.white; Object.assign(kit.meshes,mine.meshes) }
    return Object.assign(kit,{vehicles,people,props})
  } catch { return null }
}

function put(g,name,array,size,normalized = false) { g.setAttribute(name,new BufferAttribute(array,size,normalized)) }
// One drawing of a vehicle. boxes: plain blocks added to it, [x, y, z, w, h,
// d, kind, glow, painted] (a taxi's sign, a rider's delivery box).
export function vehicleGeometry(kit,name,lod,boxes = []) {
  const mesh = kit.meshes[name], m = mesh.lods[Math.min(lod,mesh.lods.length-1)], n = m.pos.length/3, N = n+24*boxes.length
  const pos = new Float32Array(3*N), uv = new Uint16Array(2*N), nor = new Int8Array(4*N), surface = new Float32Array(3*N), spin = new Float32Array(3*N)
  pos.set(m.pos); uv.set(m.uv); nor.set(m.nor)
  for (let k = 0; k < n; k++) {
    surface.set([m.extra[5*k],m.extra[5*k+1]/100,1],3*k)
    const axle = mesh.axles[m.extra[5*k+2]-1]
    if (axle) spin.set([axle[1],axle[0],axle[1]],3*k)
  }
  const index = [...m.index]
  let v = n
  for (const [x,y,z,w,h,d,kind,glow = 0,painted = false] of boxes) for (let f = 0; f < 6; f++) {
    const axis = f >> 1, s = f&1 ? -1 : 1, first = v
    for (const [p,q] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const c = [0,0,0]
      c[axis] = s; c[(axis+1)%3] = p*s; c[(axis+2)%3] = q
      pos.set([x+c[0]*w/2,y+c[1]*h/2,z+c[2]*d/2],3*v)
      nor[4*v+axis] = 127*s
      uv.set([kit.white[0]+(painted ? 2048 : 0),kit.white[1]],2*v)
      surface.set([kind,glow,1],3*v++)
    }
    index.push(first,first+1,first+2,first,first+2,first+3)
  }
  const g = new BufferGeometry()
  put(g,'position',pos,3); put(g,'normal',nor,4,true); put(g,'uv',uv,2,true); put(g,'surface',surface,3); put(g,'spin',spin,3)
  put(g,'color',new Float32Array(3*N).fill(1),3)
  g.setIndex(new BufferAttribute(new Uint16Array(index),1))
  return g
}
// One drawing of a person: stitch holds the two joints each point hangs from
// and how much of the second; surface's kind is 9 for clothes, 11 for skin.
export function personGeometry(kit,name,lod) {
  const mesh = kit.meshes[name], m = mesh.lods[Math.min(lod,mesh.lods.length-1)], n = m.pos.length/3
  const surface = new Float32Array(3*n), stitch = new Float32Array(3*n)
  for (let k = 0; k < n; k++) {
    const e = m.extra.subarray(5*k,5*k+5)
    // Hair is told by its shade, a hair under one: it alone is cut out.
    surface.set([e[0] === 0 ? 9 : 11,0,e[0] === 2 ? .98 : 1],3*k)
    stitch.set([e[1],e[2],e[3]/255],3*k)
  }
  const g = new BufferGeometry()
  put(g,'position',m.pos,3); put(g,'normal',m.nor,4,true); put(g,'uv',m.uv,2,true); put(g,'surface',surface,3); put(g,'stitch',stitch,3)
  put(g,'color',new Float32Array(3*n).fill(1),3)
  g.setIndex(new BufferAttribute(m.index,1))
  return g
}

// The shared paint with a sheet's own colours: its alpha says how much of
// the instance's colour a texel takes (255 none, 128 all of it).
function painted(material,lift = 1) {
  const swap = (a,b) => {
    if (!material.fragmentShader.includes(a)) throw Error('Street kit: the shared paint has changed: '+a)
    material.fragmentShader = material.fragmentShader.replace(a,() => b)
  }
  swap('if(mark.a<cutoff)discard;','bool strand=vSurface.z<.99; if(strand&&mark.a<.45)discard;')
  swap('base*=mark.rgb;','base=k==15?mark.rgb*vTint:pow(mark.rgb,vec3('+lift.toFixed(2)+'))*mix(vec3(1.),vTint,strand?0.:clamp((1.-mark.a)*2.008,0.,1.));')
  // The picture has its own grain.
  swap('if(k<=3||k==6||k==12)w=vec4(.5);','w=vec4(.5);')
  return material
}
export function vehiclePaint(ctx,kit) {
  return painted(ctx.material({name:'Detailed vehicles',map:kit.vehicles,dynamic:true,alphaTest:0,
    bendDecl:'attribute vec4 coat; attribute float travel; attribute vec3 movement, spin;',
    bend:`
      pigment=coat.rgb;
      if(surface.x==15.&&coat.w<.05)pigment=vec3(.03);
      else if(surface.x==15.){
        // Lamps: white ahead, red behind and brighter on the brake.
        bool ahead=position.z>0.;
        pigment=coat.w<.5?vec3(.55):(ahead?vec3(1.,.95,.82)*(1.+1.3*night):vec3(1.,.72,.72)*(.8+.9*night+1.2*movement.x));
        if(position.y>1.3)pigment=vec3(1.,.95,.80)*(.9+.5*night);
        else if(uv.y>.5&&uv.x>.75&&!ahead)pigment=vec3(1.,.10,.08)*(coat.w<.5?.5:.75+.5*night);
      }
      if(spin.z>0.){
        vec2 offset=position.yz-spin.xy;
        float a=travel/spin.z;
        vec2 moved=mat2(cos(a),sin(a),-sin(a),cos(a))*offset;
        wp+=mat3(m)*vec3(0.,moved-offset);
      }`}))
}
export function riderPaint(ctx,kit) {
  return painted(ctx.material({name:'Detailed riders',map:kit.people,dynamic:true,alphaTest:0,bendDecl:'attribute vec4 coat;',bend:'pigment=coat.rgb;'}),.74)
}
export function walkerPaint(ctx,kit,bend,bendDecl,finish,uniforms) {
  return painted(ctx.material({name:'Detailed walkers',map:kit.people,dynamic:true,alphaTest:0,bendDecl,bend,finish,uniforms}),.74)
}

// A street prop on its city's own sheet, stood along the pavements by the
// island's dressing (island/dress/kit.js): the plain paint, still.
export function propGeometry(kit,name,lod = 0) {
  const g = vehicleGeometry(kit,name,lod)
  g.deleteAttribute('spin')
  return g
}
export const propPaint = kit => (ctx,{aerial} = {}) => kit.propPaint ??= ctx.material({name:'Street props',map:kit.props,side:FrontSide,alphaTest:0,aerial})

// `capacity` copies of a drawing with the numbers each needs: names of
// four (coat), one (travel) and three (movement).
const widths = {coat:4,travel:1,movement:3}
export function copies(ctx,name,geometry,material,capacity,fields = ['coat']) {
  const m = new InstancedMesh(geometry,material,capacity)
  for (const f of fields) geometry.setAttribute(f,new InstancedBufferAttribute(new Float32Array(widths[f]*capacity),widths[f]).setUsage(DynamicDrawUsage))
  m.instanceMatrix.setUsage(DynamicDrawUsage)
  m.name = name; m.frustumCulled = false; m.userData.dynamic = true; m.count = 0; m.visible = false
  ctx.scene.add(m)
  return m
}
export function sendCopies(m,fields = ['coat']) {
  m.visible = m.count > 0
  if (!m.visible) return
  for (const a of [m.instanceMatrix,...fields.map(f => m.geometry.attributes[f])]) {
    a.clearUpdateRanges(); a.addUpdateRange(0,a.itemSize*m.count); a.needsUpdate = true
  }
}
