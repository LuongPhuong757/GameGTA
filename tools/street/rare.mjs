// Packs the rare cars, made by rare_strip.py and bake.py, into rare.bin
// (the meshes, laid out as city.py tells) and rare.webp (their one sheet).
//   node tools/street/rare.mjs <folder of bakes> <out folder>
import {readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const [from,out] = process.argv.slice(2), TYPES = ['g','nine','bull','saloon','grand'], W = 3072, H = 2048, C = 1024
const page = Buffer.alloc(4*W*H,255), blobs = [], meshes = {}
let size = 0
const push = b => { const at = size, pad = Buffer.alloc((4-b.length%4)%4); blobs.push(b,pad); size += b.length+pad.length; return at }
for (const [i,type] of TYPES.entries()) {
  const x = i%3*C, y = Math.floor(i/3)*C, J = JSON.parse(readFileSync(`${from}/${type}.json`))
  const colour = await sharp(`${from}/${type}.png`).removeAlpha().resize(C,C).raw().toBuffer()
  const mask = await sharp(`${from}/${type}.mask.png`).removeAlpha().greyscale().resize(C,C).raw().toBuffer()
  // Alpha: 255 keeps its own colour, 128 takes all of the car's.
  for (let k = 0; k < C*C; k++) { const p = 4*((y+Math.floor(k/C))*W+x+k%C); colour.copy(page,p,3*k,3*k+3); page[p+3] = 255-Math.round(mask[k]*127/255) }
  const lods = [0,1].map(lod => {
    const f = readFileSync(`${from}/${type}.${lod}.raw`), nv = f.readUInt32LE(0), ni = f.readUInt32LE(4), v = Buffer.alloc(24*nv), ix = Buffer.alloc(2*ni)
    if (nv >= 65536) throw Error(`${type} has too many points: ${nv}`)
    for (let k = 0; k < nv; k++) {
      const a = 8+15*k, b = 24*k, n = [0,1,2].map(j => f.readInt8(a+6+j)), l = Math.max(1,Math.hypot(...n)), role = J.roles[f[a+13]]
      f.copy(v,b,a,a+6)
      v.writeUInt16LE(Math.round((x+1+f.readUInt16LE(a+9)/16383*(C-2))/W*65535),b+6)
      v.writeUInt16LE(Math.round((y+1+(1-f.readUInt16LE(a+11)/16383)*(C-2))/H*65535),b+8)
      for (let j = 0; j < 3; j++) v.writeInt8(Math.round(n[j]/l*127),b+10+j)
      v[b+13] = role[0]; v[b+14] = Math.round(role[2]*100); v[b+15] = f[a+14]
    }
    // The thinning can throw a point under the ground: its faces are left out.
    let m = 0
    for (let k = 0; k < ni; k += 3) {
      const t = [0,1,2].map(j => f.readUInt32LE(8+15*nv+4*(k+j)))
      if (t.every(p => f.readInt16LE(10+15*p) > -40)) for (const p of t) ix.writeUInt16LE(p,2*m++)
    }
    const at = push(v); return [at,nv,push(ix.subarray(0,2*m)),m]
  })
  const r = q => Number(q.toFixed(4))
  meshes[type] = {lods,axles:J.axles.map(a => a.map(r)),size:J.size.map(r)}
  console.log(type,lods.map(l => l[3]/3),meshes[type].size,meshes[type].axles)
}
let head = Buffer.from(JSON.stringify({white:[Math.round((2*C+64)/W*65535),Math.round((C+64)/H*65535)],meshes}))
head = Buffer.concat([head,Buffer.alloc((4-head.length%4)%4,' ')])
const long = Buffer.alloc(4); long.writeUInt32LE(head.length)
writeFileSync(`${out}/rare.bin`,Buffer.concat([long,head,...blobs]))
await sharp(page,{raw:{width:W,height:H,channels:4}}).webp({quality:82,alphaQuality:80,effort:6}).toFile(`${out}/rare.webp`)
