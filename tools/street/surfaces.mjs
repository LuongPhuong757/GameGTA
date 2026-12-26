// The photographed surfaces of the clear cities (render/photo.js): each
// one's colour, height and roughness maps from Poly Haven (CC0), cut to 512
// texels and told as the painted plates are (render/swatches.js): tone,
// warmth, relief and gloss, 128 neutral. Laid out as grey planes in one
// picture, eight across.
//   node tools/street/surfaces.mjs <folder of <id>_{d.jpg,h.png,r.jpg}>
import sharp from 'sharp'
import {photos,PLANE,ACROSS} from '../../src/render/photo.js'

const from = process.argv[2], n = PLANE*PLANE, half = PLANE/2
const clamp = v => Math.max(0,Math.min(255,Math.round(v)))
const read = async (file,channels) => {
  const image = sharp(file).resize(PLANE,PLANE,{fit:'fill',kernel:'lanczos3'})
  return channels === 1 ? image.greyscale().extractChannel(0).raw().toBuffer() : image.removeAlpha().toColourspace('srgb').raw().toBuffer()
}
// A plate repeats, so it is blurred as if laid beside itself.
const soften = async (grey,sigma) => {
  const wide = await sharp(grey,{raw:{width:PLANE,height:PLANE,channels:1}})
    .extend({top:half,bottom:half,left:half,right:half,extendWith:'repeat'}).raw().toBuffer({resolveWithObject:true})
  const blurred = await sharp(wide.data,{raw:wide.info}).blur(sigma).raw().toBuffer({resolveWithObject:true})
  return sharp(blurred.data,{raw:blurred.info}).extract({left:half,top:half,width:PLANE,height:PLANE}).extractChannel(0).raw().toBuffer()
}
const mean = a => a.reduce((s,v) => s+v,0)/a.length

const rows = Math.ceil(photos.length*4/ACROSS), planes = []
for (const {id,even} of photos) {
  const rgb = await read(`${from}/${id}_d.jpg`,3), high = await read(`${from}/${id}_h.png`,1), rough = await read(`${from}/${id}_r.jpg`,1)
  const grey = Buffer.alloc(n), warm = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const [r,g,b] = [rgb[3*i],rgb[3*i+1],rgb[3*i+2]], l = .3*r+.59*g+.11*b
    grey[i] = clamp(l); warm[i] = (r-b)/Math.max(24,l)
  }
  const broad = await soften(grey,70), m = mean(grey), w = mean(warm), r0 = mean(rough)
  const sorted = Uint8Array.from(high).sort(), lo = sorted[Math.floor(n*.01)], hi = Math.max(lo+1,sorted[Math.floor(n*.99)])
  const out = [0,1,2,3].map(() => Buffer.alloc(n))
  for (let i = 0; i < n; i++) {
    // even: how far its broad stains are taken out, so it does not show its repeat.
    out[0][i] = clamp(127.5*grey[i]/(broad[i]**even*m**(1-even)))
    out[1][i] = clamp(127.5+127.5*(warm[i]-w))
    out[2][i] = clamp(255*(high[i]-lo)/(hi-lo))
    out[3][i] = clamp(127.5+(r0-rough[i]))
  }
  planes.push(...out)
}
const file = 'data/street/surfaces.webp'
await sharp({create:{width:ACROSS*PLANE,height:rows*PLANE,channels:3,background:'#808080'}})
  .composite(planes.map((input,i) => ({input,raw:{width:PLANE,height:PLANE,channels:1},left:i%ACROSS*PLANE,top:Math.floor(i/ACROSS)*PLANE})))
  .greyscale().webp({quality:88,effort:6}).toFile(file)
console.log(file,photos.length,'surfaces',(await sharp(file).metadata()).width)
