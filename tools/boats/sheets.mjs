// The boats' two sheets for the game, from what pack.py baked and from the
// jet ski's own: every name, number, badge and label on it is painted over,
// and what is teal on either is left grey for the game to give a colour (how
// much of the boat's coat a texel takes is in the alpha: 255 none, 128 all).
// usage: node tools/boats/sheets.mjs jetski.glb folder-with-boat.png data/street
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import sharp from 'sharp'
const [,,source,baked,out] = process.argv

async function read(input, size) {
  const {data} = await sharp(input).resize(size,size,{fit:'fill'}).toColourspace('srgb').removeAlpha().raw().toBuffer({resolveWithObject:true})
  return {size,px:Float32Array.from(data)}
}
const inside = (shape, x, y) => {
  let is = false
  for (let i = 0, j = shape.length-1; i < shape.length; j = i++) {
    const [ax,ay] = shape[i], [bx,by] = shape[j]
    if (ay > y !== by > y && x < (bx-ax)*(y-ay)/(by-ay)+ax) is = !is
  }
  return is
}
// Fills a shape with what is round it, drawn smoothly across.
function cover({size,px}, shape) {
  const all = [], xs = shape.map(p => p[0]), ys = shape.map(p => p[1])
  for (let y = Math.min(...ys)|0; y <= Math.max(...ys); y++) for (let x = Math.min(...xs)|0; x <= Math.max(...xs); x++) if (inside(shape,x+.5,y+.5)) all.push(y*size+x)
  const hole = new Set(all), rim = [0,0,0]
  let n = 0
  for (const i of all) for (const j of [i-1,i+1,i-size,i+size]) if (!hole.has(j)) { n++; for (let c = 0; c < 3; c++) rim[c] += px[j*3+c] }
  for (const i of all) for (let c = 0; c < 3; c++) px[i*3+c] = rim[c]/n
  for (let turn = 0; turn < 900; turn++) for (const i of all) for (let c = 0; c < 3; c++) {
    const mean = (px[(i-1)*3+c]+px[(i+1)*3+c]+px[(i-size)*3+c]+px[(i+size)*3+c])/4
    px[i*3+c] += (mean-px[i*3+c])*1.8
  }
}
async function write(name, {size,px}, quality) {
  const o = Buffer.alloc(size*size*4)
  for (let i = 0; i < size*size; i++) {
    let [r,g,b] = [px[i*3],px[i*3+1],px[i*3+2]].map(v => Math.max(0,Math.min(255,v)))
    const most = Math.max(r,g,b), least = Math.min(r,g,b), full = most ? (most-least)/most : 0
    const hue = most === least ? 0 : most === g ? 120+60*(b-r)/(most-least) : most === b ? 240+60*(r-g)/(most-least) : 0
    const teal = hue > 150 && hue < 212 && most > 14 ? Math.max(0,Math.min(1,(full-.28)/.24)) : 0
    // Grey as light as it was, against the full teal.
    const grey = Math.min(255,most*1.16)
    o.set([r+(grey-r)*teal,g+(grey-g)*teal,b+(grey-b)*teal,255-127*teal].map(Math.round),i*4)
  }
  await sharp(o,{raw:{width:size,height:size,channels:4}}).webp({quality,alphaQuality:90,effort:6}).toFile(out+'/'+name)
}

await write('boat.webp',await read(baked+'/boat.png',2048),84)

const b = readFileSync(source), n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20,20+n)), bin = b.subarray(28+n)
const view = g.bufferViews[g.images[g.textures[g.materials[0].pbrMetallicRoughness.baseColorTexture.index].source].bufferView]
const ski = await read(bin.subarray(view.byteOffset ?? 0,(view.byteOffset ?? 0)+view.byteLength),1024)
const stripe = [0,1,2].map(c => ski.px[(188*1024+425)*3+c])
for (const shape of [
  // the hood: a name on either side and the badge
  [[54,506],[67,512],[39,581],[18,573]],[[178,509],[192,511],[217,575],[203,583]],
  Array.from({length:16},(_,k) => [118+13*Math.cos(k*Math.PI/8),482+13*Math.sin(k*Math.PI/8)]),
  // the flank, the bars, the rail
  [[681,692],[736,675],[741,689],[685,706]],[[722,937],[800,939],[800,960],[722,957]],[[659,426],[769,436],[769,450],[659,449]],
  // the model's number by the seat, and the labels
  [[52,156],[70,175],[92,196],[101,208],[98,217],[108,219],[116,243],[100,252],[84,241],[75,248],[45,219],[35,194]],
  [[75,351],[110,360],[89,395],[79,408],[68,413],[51,408],[32,396],[47,364],[60,367],[66,359]],
  [[78,257],[122,283],[122,311],[101,321],[99,335],[88,331],[78,329]],[[423,890],[468,878],[469,903],[423,903]],
  // a mat for the feet, and the side of the hull
  [[192,313],[244,311],[244,341],[194,344]],[[430,184],[546,184],[546,217],[430,217]]
]) cover(ski,shape)
// The hull's long stripe goes on through where the name stood.
for (let x = 430; x < 547; x++) for (let y = 182; y < 208; y++) if (y >= 183.4+(x-430)*.068 && y <= 204.5-(x-430)*.062) for (let c = 0; c < 3; c++) ski.px[(y*1024+x)*3+c] = stripe[c]
await write('ski.webp',ski,86)
copyFileSync(baked+'/boats.bin',out+'/boats.bin')
