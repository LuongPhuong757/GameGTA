// The photographed surfaces of the detailed places (src/island/real/layers.js):
// each one's colour with its own shade, and its relief (slope along and down
// the picture, roughness), from Poly Haven (CC0).
//   node tools/street/places.mjs <folder of <id>/{d,n,r}.jpg, and flora.png>
import sharp from 'sharp'
import {LAYERS,WIDTH,RELIEF} from '../../src/island/real/layers.js'

const from = process.argv[2]
const raw = (f,n) => sharp(f).resize(n,n,{fit:'fill',kernel:'lanczos3'}).removeAlpha().toColourspace('srgb').raw().toBuffer()
const linear = v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4, coded = v => v <= .0031308 ? v*12.92 : 1.055*v**(1/2.4)-.055
const byte = v => Math.max(0,Math.min(255,Math.round(v)))
let total = 0
await Promise.all(LAYERS.map(async ({name,id,tint,cut}) => {
  const out = `data/street/place-${name}`
  if (cut) {
    const all = await sharp(`${from}/${id}.png`).resize(WIDTH,WIDTH).ensureAlpha().raw().toBuffer(), sum = [0,0,0]
    let n = 0
    for (let i = 0; i < all.length; i += 4) if (all[i+3] > 128) { n++; for (let c = 0; c < 3; c++) sum[c] += all[i+c] }
    console.log(name,sum.map(v => byte(v/n)))
    const S = (await sharp(all,{raw:{width:WIDTH,height:WIDTH,channels:4}}).webp({quality:84,alphaQuality:80,effort:6}).toFile(out+'.webp')).size
    total += S
    return
  }
  const d = await raw(`${from}/${id}/d.jpg`,WIDTH), r = await raw(`${from}/${id}/r.jpg`,WIDTH), sum = [0,0,0]
  for (let i = 0; i < d.length; i += 3) for (let c = 0; c < 3; c++) sum[c] += d[i+c] = byte(255*coded(Math.min(1,linear(d[i+c]/255)*tint[c]*(.35+.65*r[i]/255))))
  console.log(name,sum.map(v => byte(v/(d.length/3))))
  const a = (await sharp(d,{raw:{width:WIDTH,height:WIDTH,channels:3}}).webp({quality:78,effort:6}).toFile(out+'.webp')).size
  const n = await raw(`${from}/${id}/n.jpg`,RELIEF), r2 = await raw(`${from}/${id}/r.jpg`,RELIEF)
  for (let i = 0; i < n.length; i += 3) { n[i+1] = 255-n[i+1]; n[i+2] = r2[i+1] }
  const b = (await sharp(n,{raw:{width:RELIEF,height:RELIEF,channels:3}}).webp({quality:82,effort:6,smartSubsample:true}).toFile(out+'-n.webp')).size
  total += a+b
}))
console.log((total/1e6).toFixed(2),'MB')
