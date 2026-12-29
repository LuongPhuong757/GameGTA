// The sheets of the other characters, from cast.py's raw pictures.
// usage: node tools/soldier/cast.mjs RAW_DIR data/street
import {readdirSync,copyFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'
const [,,from,out] = process.argv, raw = {raw:{width:3072,height:2048,channels:4}}
await Promise.all(readdirSync(from).filter(f => /^cast-.*\.(raw|bin)$/.test(f)).map(async f => {
  if (f.endsWith('.bin')) return copyFileSync(from+'/'+f,out+'/'+f)
  await sharp(await readFile(from+'/'+f),raw).webp({quality:f.includes('-n') ? 84 : 86,alphaQuality:80,exact:true}).toFile(out+'/'+f.replace('.raw','.webp'))
}))
