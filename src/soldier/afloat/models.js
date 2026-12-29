// What the boats look like: one function for each kind, and nothing else in
// the game knows how they are drawn. Each hands back
//   {near, far, glass, paint, coats, seats}
// near, far, glass: geometries in the boat's own frame (metres, the bow to
// +Z, +X to its left, y 0 at the waterline), glass may be null; paint: the
// material of the first two; coats: the colours one can come in;
// seats: where each one aboard sits, the helm first (see SEATS).
// The models themselves are made by tools/boats (CREDITS.md tells whose).
import {BufferAttribute,BufferGeometry,DoubleSide,LinearMipmapLinearFilter,Texture} from 'three'
import {streetFile} from '../../render/kit.js'

// at: the floor under him; hip, feet, hands: from there, as he faces the bow
// (hands null: on his rifle). lean: how far his back leans to the bow.
// stand: he gets up to shoot; else he turns where he sits.
const wheel = {at:[.48,.23,.60],hip:[0,.46,-.22],feet:[[.13,.10,.34],[-.13,.10,.38]],hands:[[.17,.68,.42],[-.17,.68,.42]],grip:[-.55,.25],lean:.02}
const sit = (x, z, hip, reach) => ({at:[x,.23,z],hip:[0,hip,-.22],feet:[[.14,.10,reach],[-.14,.10,reach+.03]],hands:null,lean:.02,stand:true})
const astride = (z, hip, back, feet, hands) => ({at:[0,.22,z],hip:[0,hip,back],feet:[[.30,.10,feet],[-.30,.10,feet]],hands,grip:[-.35,1.15],lean:hands ? .26 : .08,spread:.5,stand:false})
export const SEATS = {
  boat:[wheel,sit(-.46,.60,.46,.32),sit(.42,-.18,.38,.14),sit(-.42,-.18,.38,.14),sit(0,-1.15,.62,.14)],
  ski:[astride(-.30,.48,-.14,.10,[[.35,.75,.22],[-.35,.75,.22]]),astride(-.78,.61,-.06,.22,null)]
}

// The packed file, read (tools/boats/pack.py tells the format).
export function readBoats(buffer) {
  const size = new DataView(buffer).getUint32(0,true), base = 4+size
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
  const take = (Kind,[at,n]) => new Kind(buffer.slice(base+at,base+at+n*Kind.BYTES_PER_ELEMENT))
  const shape = (part, tint) => {
    const g = new BufferGeometry(), kind = take(Uint8Array,part.kind), n = kind.length
    const surface = new Float32Array(3*n), color = new Float32Array(3*n).fill(1)
    for (let k = 0; k < n; k++) {
      surface.set([tint ? GLASS : kind[k],0,1],3*k)
      if (tint) color.set(tint[kind[k]],3*k)
    }
    g.setAttribute('position',new BufferAttribute(take(Float32Array,part.pos),3))
    g.setAttribute('normal',new BufferAttribute(take(Int8Array,part.nor),4,true))
    g.setAttribute('uv',new BufferAttribute(take(Uint16Array,part.uv),2,true))
    g.setAttribute('surface',new BufferAttribute(surface,3))
    g.setAttribute('color',new BufferAttribute(color,3))
    g.setIndex(new BufferAttribute(take(Uint16Array,part.index),1))
    g.computeBoundingSphere()
    return g
  }
  const {boat,ski} = meta
  return {boat:{near:shape(boat.near),far:shape(boat.far),glass:shape(boat.glass,PANES)},ski:{near:shape(ski.near),far:shape(ski.far),glass:null}}
}
// The windscreen, and the two blue sun visors over it.
const GLASS = 8, PANES = [[.62,.72,.76],[.20,.42,.74]]

async function sheet(name) {
  const answer = await fetch(streetFile(name))
  if (!answer.ok) throw Error(name)
  const image = await createImageBitmap(await answer.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'})
  const map = new Texture(image)
  map.flipY = false; map.minFilter = LinearMipmapLinearFilter; map.anisotropy = 8; map.name = 'Boats · '+name
  map.needsUpdate = true
  return map
}
export async function boatKit() {
  const bytes = fetch(streetFile('boats.bin')).then(r => { if (!r.ok) throw Error('boats.bin'); return r.arrayBuffer() })
  const [buffer,boat,ski] = await Promise.all([bytes,sheet('boat.webp'),sheet('ski.webp')])
  return {...readBoats(buffer),sheets:{boat,ski}}
}

// The shared paint with a sheet's own colours: its alpha says how much of the
// boat's coat a texel takes (255 none, 128 all of it).
function paint(ctx, name, map) {
  const material = ctx.material({name,map,side:DoubleSide,dynamic:true,alphaTest:0,bendDecl:'attribute vec3 coat;',bend:'pigment=coat;',finish:`
  // Out on the water there is no lamp: enough of a moon to tell it by.
  lit+=base*vec3(.10,.115,.15)*night;
  #ifdef CLEAR
  if(k==5){
    // Chrome is all mirror: the sky over it, the dark water under.
    vec3 back=reflect(-eye,N);
    vec3 over=clearSky(vec3(back.x,max(back.y,.03),back.z));
    over=mix(vec3(gray(over)),over,.4);
    vec3 under=mix(vec3(.10,.13,.15),vec3(.012,.016,.024),night);
    lit=mix(lit,mix(under,over*1.05,smoothstep(-.10,.10,back.y+(w.r-.5)*.05)),.72);
    lit+=key*pow(max(0.,dot(back,sun)),60.)*1.6;
  }
  #endif`})
  const swap = (a, b) => {
    if (!material.fragmentShader.includes(a)) throw Error('Boats: the shared paint has changed: '+a)
    material.fragmentShader = material.fragmentShader.replace(a,() => b)
  }
  swap('if(mark.a<cutoff)discard;','')
  swap('base*=mark.rgb;','base=mark.rgb*mix(vec3(1.),vTint,clamp((1.-mark.a)*2.008,0.,1.));')
  swap('if(k<=3||k==6||k==12)w=vec4(.5);','w=vec4(.5);')
  return material
}

// A varnished runabout, 8.5 m: two seats before a bench, chrome round her deck.
export const runabout = (ctx, kit) => ({...kit.boat,paint:paint(ctx,'Boats · runabout',kit.sheets.boat),seats:SEATS.boat,
  coats:[[.16,.55,.62],[.80,.74,.60],[.52,.07,.06],[.07,.16,.32]]})
// A jet ski for two, 3.4 m.
export const jetski = (ctx, kit) => ({...kit.ski,paint:paint(ctx,'Boats · jet ski',kit.sheets.ski),seats:SEATS.ski,
  coats:[[.10,.72,.76],[.86,.13,.08],[.95,.52,.05],[.88,.89,.90]]})
export const MODELS = {boat:runabout,ski:jetski}
