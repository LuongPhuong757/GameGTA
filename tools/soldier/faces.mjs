// The faces of all who speak, put into one picture (src/soldier/faces.js), from
// those faces.py has taken: DIR/<tile>-face.png. Two are drawn here: a voice no
// one can put a face to, and the radio station.
// usage: node tools/soldier/faces.mjs DIR data/street/faces.webp
import sharp from 'sharp'
import {TILES,WIDE,TALL} from '../../src/soldier/faces.js'
const [,,from,out] = process.argv, S = 224
const svg = body => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 224 224">${body}</svg>`)
const stranger = async () => {
  const shape = await sharp(from+'/dan-face.png').resize(S,S).ensureAlpha().extractChannel(3).toBuffer()
  const dark = await sharp({create:{width:S,height:S,channels:3,background:'#0d1014'}}).joinChannel(shape).png().toBuffer()
  return sharp(dark).composite([{input:svg('<text x="112" y="128" text-anchor="middle" font-family="Arial" font-weight="700" font-size="84" fill="#ff8a7d" fill-opacity=".85">?</text>')}]).png().toBuffer()
}
const station = () => svg(`<g fill="none" stroke="#8fd6ff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M112 92 76 206M112 92l36 114M88 168h48M98 134h28M88 168l38-34M136 168l-38-34"/><path d="M82 112a42 42 0 0 1 0-56M142 112a42 42 0 0 0 0-56M58 130a72 72 0 0 1 0-92M166 130a72 72 0 0 0 0-92" stroke-opacity=".75"/></g><circle cx="112" cy="84" r="13" fill="#8fd6ff"/>`)
const parts = await Promise.all(TILES.map(async (id,k) => ({left:k%WIDE*S,top:Math.floor(k/WIDE)*S,
  input:id === 'la' ? await stranger() : id === 'dai' ? await sharp(station()).png().toBuffer() : await sharp(from+'/'+id+'-face.png').resize(S,S).png().toBuffer()})))
const done = await sharp({create:{width:WIDE*S,height:TALL*S,channels:4,background:'#0000'}}).composite(parts).webp({quality:84,alphaQuality:90}).toFile(out)
console.log(out,done.width+'x'+done.height,done.size)
