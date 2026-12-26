// The soldier's two sheets, on the plan pack.py cuts the model to: colours with what glows in
// their alpha, and the surface's turn with how rough and how metal it is. The colours of the
// game's own soldier are mixed here: charcoal cloth, darker armour, a dark red scarf, and
// the squad's own badge in place of the model's.
// usage: node tools/soldier/sheets.mjs SWAT.glb data/street
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
const [,,source,out] = process.argv
const b = readFileSync(source), n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20,20+n)), bin = b.subarray(28+n)
const plan = JSON.parse(readFileSync(new URL('./plan.json',import.meta.url)))
const W = 4096, H = 2048
const image = i => { const v = g.bufferViews[g.images[i].bufferView]; return bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength) }
const pixels = async (input,s) => sharp(input).resize(s,s,{kernel:'lanczos3',fit:'fill'}).toColourspace('srgb').removeAlpha().raw().toBuffer()
const material = name => g.materials.find(m => m.name === name)
const from = {uniform:'uniform',helmet:'helmet',pouch:'pouch',lambert:'lambert1.003',rail:'material_12',receiver:'material',stock:'material_11',sight:'material_13',
  boots:'boots',gloves:'gloves',mask:'mask',night_vis_goggles:'night_vis_goggles',face:'face',eyes:'eyes'}
// gain on the light, the tint, how much of the picture's own colour stays, and the least rough it is.
const mix = {uniform:[.92,[.93,.99,1.08],.2,.72],helmet:[.95,[.95,1,1.06],.15,.42],pouch:[.42,[.95,1,1.05],.2,.68],lambert:[.8,[1,1,1],1,.35],
  rail:[1,[1,1,1],.6,.3],receiver:[1,[1,1,1],.6,.3],stock:[1,[1,1,1],.6,.35],sight:[1,[1,1,1],1,.2],boots:[.55,[1,1,1],.3,.5],gloves:[1.35,[1,1,1.02],.5,.5],
  mask:[1.15,[1.9,.22,.24],0,.82],night_vis_goggles:[1.5,[1,1,1],.4,.35],face:[.07,[1,1,1.05],.1,.9],eyes:[.5,[1,1,1],1,.2]}
const lin = v => (v/255)**2.2, enc = v => Math.max(0,Math.min(255,Math.round(255*Math.max(0,v)**(1/2.2))))
const colour = Buffer.alloc(W*H*4), detail = Buffer.alloc(W*H*4)
for (let i = 0; i < W*H; i++) { colour.set([40,42,45,0],i*4); detail.set([128,128,200,0],i*4) }
const put = (sheet,x,y,s,at) => { for (let r = 0; r < s; r++) for (let c = 0; c < s; c++) sheet.set(at(r*s+c),((y+r)*W+x+c)*4) }
for (const [slot,name] of Object.entries(from)) {
  const [x,y,s] = plan[slot], m = material(name), p = m.pbrMetallicRoughness ?? {}, tex = t => t ? g.textures[t.index].source : null
  const [col,mr,nor,glow] = await Promise.all([tex(p.baseColorTexture),tex(p.metallicRoughnessTexture),tex(m.normalTexture),tex(m.emissiveTexture)].map(i => i === null ? null : pixels(image(i),s)))
  const f = p.baseColorFactor ?? [1,1,1], [gain,tint,keep,least] = mix[slot]
  put(colour,x,y,s,k => {
    // Cloth keeps its whole light: the model's own factor made it all but black.
    const c = [0,1,2].map(q => lin(col[k*3+q])*(slot === 'uniform' || slot === 'pouch' || slot === 'boots' ? 1 : f[q])), l = c[0]*.3+c[1]*.59+c[2]*.11
    const lit = glow ? Math.max(glow[k*3],glow[k*3+1],glow[k*3+2]) : 0
    const paint = lit > 40 ? [.9,.03,.02] : c.map((v,q) => (l+(v-l)*keep)*gain*tint[q])
    return [...paint.map(enc),lit > 40 ? lit : 0]
  })
  put(detail,x,y,s,k => [nor ? nor[k*3] : 128,nor ? nor[k*3+1] : 128,
    Math.max(least*255,mr ? mr[k*3+1]*(p.roughnessFactor ?? 1) : 255*(p.roughnessFactor ?? .8)),mr ? mr[k*3+2]*(p.metallicFactor ?? 1) : 0].map(Math.round))
}
// The badge: a falcon stooping on a blade, dark red on black.
const wing = 'M0,-8 C10,-30 34,-40 62,-44 C52,-34 50,-30 47,-24 C54,-26 58,-26 63,-25 C51,-15 45,-11 39,-6 C45,-6 48,-5 52,-3 C38,7 24,8 13,8 L5,22 L0,14 Z'
const falcon = `<g fill="#b3202a"><path d="${wing}"/><path d="${wing}" transform="scale(-1,1)"/><path d="M-5,18 L0,62 L5,18 L0,10 Z" fill="#d8d3cc"/><circle cx="0" cy="-12" r="7" fill="#b3202a"/><path d="M-3,-8 L0,1 L3,-8 Z" fill="#d8d3cc"/></g>`
const art = {
  badge_arm:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-80 -80 160 160"><rect x="-80" y="-80" width="160" height="160" fill="#101113"/><circle r="76" fill="#17181b" stroke="#7c1a20" stroke-width="7"/><circle r="66" fill="none" stroke="#55575c" stroke-width="1.6" stroke-dasharray="4 3"/>${falcon}</svg>`,
  // Drawn as wide as it is sewn, then pressed into its square.
  badge_back:`<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="400" viewBox="-140 -50 280 100" preserveAspectRatio="none"><rect x="-140" y="-50" width="280" height="100" fill="#101113"/><rect x="-134" y="-44" width="268" height="88" rx="8" fill="#17181b" stroke="#7c1a20" stroke-width="5"/><g transform="translate(0,-4) scale(.78)">${falcon}</g><g fill="#8d1d25"><path d="M-122,-18 h56 l8,8 h-64 z M-122,-2 h50 l8,8 h-58 z M-122,14 h44 l8,8 h-52 z"/><path transform="scale(-1,1)" d="M-122,-18 h56 l8,8 h-64 z M-122,-2 h50 l8,8 h-58 z M-122,14 h44 l8,8 h-52 z"/></g></svg>`}
for (const [slot,svg] of Object.entries(art)) {
  const [x,y,s] = plan[slot], c = await pixels(Buffer.from(svg),s)
  put(colour,x,y,s,k => [c[k*3],c[k*3+1],c[k*3+2],0])
  put(detail,x,y,s,() => [128,128,215,0])
}
const raw = {raw:{width:W,height:H,channels:4}}
await sharp(colour,raw).webp({quality:90,alphaQuality:90,exact:true}).toFile(out+'/soldier.webp')
await sharp(detail,raw).webp({quality:88,alphaQuality:90,exact:true}).toFile(out+'/soldier-n.webp')
