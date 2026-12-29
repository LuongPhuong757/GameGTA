// The soldier's model and its two sheets (tools/soldier/pack.py tells the
// format): the body with its bones, the rifle, and the rifle's magazine.
import {BufferAttribute,BufferGeometry,LinearMipmapLinearFilter,Texture} from 'three'
import {streetFile} from '../render/kit.js'
import {boatKit} from './afloat/models.js'

// One part of such a file, by its lists.
function opened(buffer) {
  const size = new DataView(buffer).getUint32(0,true), base = 4+size
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
  const take = (Kind,[at,n]) => new Kind(buffer.slice(base+at,base+at+n*Kind.BYTES_PER_ELEMENT))
  const shape = part => {
    const g = new BufferGeometry()
    const put = (name,Kind,field,wide,normalized = false) =>
      part[field] && g.setAttribute(name,new BufferAttribute(take(Kind,part[field]),wide,normalized))
    put('position',Float32Array,'pos',3)
    put('normal',Int8Array,'nor',4,true)
    put('uv',Uint16Array,'uv',2,true)
    put('skinIndex',Uint8Array,'joints',4)
    put('skinWeight',Uint8Array,'weights',4,true)
    put('kind',Uint8Array,'kind',1)
    g.setIndex(new BufferAttribute(take(Uint16Array,part.index),1))
    g.computeBoundingSphere()
    return g
  }
  return {meta,shape}
}
// {body, gun, mag: geometries, bones: [{name, parent, rest}], grip, ease}.
export function readSoldier(buffer) {
  const {meta,shape} = opened(buffer)
  return {body:shape(meta.body),gun:shape(meta.gun),mag:shape(meta.mag),bones:meta.bones,grip:meta.grip,ease:meta.ease}
}
// Another character's body (tools/soldier/cast.py), on the same bones.
// `mask`: from which corner on it is a mask, if the character has one to take off.
export const readCast = buffer => { const {meta,shape} = opened(buffer), body = shape(meta.body); if (meta.mask) body.userData.mask = meta.mask; return body }

// The same three shapes with far fewer triangles (tools/soldier/lighter.mjs):
// lists of their own into the same vertices.
export function lighten(kit, buffer) {
  const counts = new Uint32Array(buffer,0,3), light = {}
  let at = 12
  for (const [k,name] of ['body','gun','mag'].entries()) {
    const g = light[name] = new BufferGeometry()
    for (const [key,attribute] of Object.entries(kit[name].attributes)) g.setAttribute(key,attribute)
    g.setIndex(new BufferAttribute(new Uint16Array(buffer.slice(at,at+counts[k]*2)),1))
    g.boundingSphere = kit[name].boundingSphere
    at += counts[k]*2
  }
  return Object.assign(kit,{light})
}

export async function sheet(name) {
  const answer = await fetch(streetFile(name))
  if (!answer.ok) throw Error(name)
  const image = await createImageBitmap(await answer.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'})
  const map = new Texture(image)
  map.flipY = false
  map.minFilter = LinearMipmapLinearFilter
  map.anisotropy = 8
  map.name = 'Soldier · '+name
  map.needsUpdate = true
  return map
}

export async function soldierKit() {
  const bytes = name => fetch(streetFile(name)).then(r => { if (!r.ok) throw Error(name); return r.arrayBuffer() })
  const [buffer,light,colour,detail,boats] = await Promise.all([bytes('soldier.bin'),bytes('soldier-light.bin'),
    sheet('soldier.webp'),sheet('soldier-n.webp'),boatKit()])
  return Object.assign(lighten(readSoldier(buffer),light),{colour,detail,boats})
}
