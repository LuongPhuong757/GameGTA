// Photographed surfaces for a city in plain light (Saigon). They take the
// place of the painted plates of the same kinds in the shared weave
// (swatches.js), told the same way, and add a few of their own after the
// sixteen kinds: old stained plaster, pavement tiles, cracked asphalt and
// corrugated iron. Made by tools/street/surfaces.mjs from Poly Haven (CC0).
import {streetFile} from './kit.js'
import {again} from '../again.js'

export const PLANE = 512, ACROSS = 8
// layer: its place in the weave. size: metres across. even: tools/street.
export const photos = [
  {id:'plastered_wall_03',layer:0,size:4,even:.6},
  {id:'brick_wall_001',layer:1,size:3,even:.8},
  {id:'concrete_wall_008',layer:2,size:2.7,even:.6},
  {id:'painted_plaster_wall',layer:3,size:2,even:.7},
  {id:'wood_planks',layer:6,size:1.5,even:.4},
  {id:'asphalt_04',layer:12,size:4,even:.85},
  {id:'concrete_wall_003',layer:16,size:3,even:0},
  {id:'square_brick_paving',layer:17,size:2.1,even:.9},
  {id:'asphalt_02',layer:18,size:3,even:.7},
  {id:'corrugated_iron_02',layer:19,size:2.7,even:.7},
  // The bay's cliffs, their jungle and its sand (island/halong).
  {id:'marble_cliff_05',layer:20,size:20,even:.35},
  {id:'aerial_grass_rock',layer:21,size:9,even:.7},
  {id:'coast_sand_01',layer:22,size:5,even:.8}
]
export const LAYERS = 23

// The grey planes of the picture, put into the weave's bytes (RGBA plates of
// `width` texels a side), each cut down to it.
export function lay(plates,width,grey,across) {
  const step = PLANE/width, area = step*step
  photos.forEach(({layer},i) => {
    for (let c = 0; c < 4; c++) {
      const k = 4*i+c, x0 = k%ACROSS*PLANE, y0 = Math.floor(k/ACROSS)*PLANE
      let o = layer*width*width*4+c
      for (let y = 0; y < width; y++) for (let x = 0; x < width; x++, o += 4) {
        let sum = 0
        for (let b = 0; b < step; b++) for (let a = 0; a < step; a++) sum += grey[((y0+y*step+b)*across+x0+x*step+a)*4]
        plates[o] = sum/area
      }
    }
  })
}

// Fetched and decoded beside the rest of the load. Without it (offline, an
// old browser) the painted plates stay.
export async function photographs(map) {
  try {
    const answer = await again(streetFile('surfaces.webp'))
    if (!answer.ok) return false
    const image = await createImageBitmap(await answer.blob(),{colorSpaceConversion:'none'})
    const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(image.width,image.height) :
      Object.assign(document.createElement('canvas'),{width:image.width,height:image.height})
    const c = canvas.getContext('2d',{willReadFrequently:true})
    c.drawImage(image,0,0)
    const {data,width} = c.getImageData(0,0,image.width,image.height)
    image.close?.()
    // The plates may have gone to the card, and their bytes with them.
    if (!map.image?.data) return false
    lay(map.image.data,map.image.width,data,width)
    map.needsUpdate = true
    return true
  } catch { return false }
}
