// Packs the coconut palm for the beaches (src/coast/palm.js reads it):
//   node tools/coast/palm.mjs coconut_palm.glb data/street
// The model is two trees grown from one foot. Each is taken alone, stood on
// its own foot, turned to lean along +z and made 10 m tall to its heart; two
// more are drawn out from them, one taller, one leaning far over. Each comes
// at three weights. Prints the trunks' middles, which palm.js holds too, for
// a trunk must be solid before any file has come.
// "Coconut Palm" by evolveduk, CC BY 4.0 (data/street/CREDITS.md).
import {readFileSync,writeFileSync,statSync} from 'node:fs'
import sharp from 'sharp'
import {MeshoptSimplifier as simple} from 'meshoptimizer/simplifier'

const [from,out] = process.argv.slice(2), file = readFileSync(from), head = file.readUInt32LE(12)
const gltf = JSON.parse(file.subarray(20,20+head)), base = 28+head
await simple.ready
function read(i) {
  const a = gltf.accessors[i], v = gltf.bufferViews[a.bufferView], wide = {SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type], Kind = {5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType]
  const size = Kind.BYTES_PER_ELEMENT, step = (v.byteStride || wide*size)/size, at = file.byteOffset+base+(v.byteOffset || 0)+(a.byteOffset || 0)
  const src = new Kind(file.buffer.slice(at,at+((a.count-1)*step+wide)*size))
  return Array.from({length:a.count},(_,k) => Array.from({length:wide},(_,c) => src[k*step+c]))
}
// What each of its five materials is: trunk, boot of old leaves, leaf, leaf
// stem, nuts. The last two share a layer, side by side.
const WHAT = ['trunk','boot','leaf','stem','nut'], LAYER = [0,1,2,3,3], WOOD = 6, LEAF = 10
const parts = []
for (const m of gltf.meshes) for (const p of m.primitives) {
  const P = read(p.attributes.POSITION), N = read(p.attributes.NORMAL), U = read(p.attributes.TEXCOORD_0), I = read(p.indices).flat()
  const at = new Map(), join = P.map((v,i) => { const k = v.map(c => c.toFixed(2)).join(); if (!at.has(k)) at.set(k,i); return at.get(k) }), root = P.map((_,i) => i)
  const find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i }
  for (let i = 0; i < I.length; i += 3) for (const e of [1,2]) root[find(join[I[i]])] = find(join[I[i+e]])
  const own = new Map()
  for (let i = 0; i < I.length; i += 3) { const r = find(join[I[i]]); if (!own.has(r)) own.set(r,[]); own.get(r).push(I[i],I[i+1],I[i+2]) }
  for (const list of own.values()) {
    const used = [...new Set(list)], to = new Map(used.map((v,i) => [v,i]))
    parts.push({what:WHAT[p.material],m:p.material,P:used.map(i => P[i].map(v => v/100)),N:used.map(i => N[i]),U:used.map(i => U[i]),I:list.map(i => to.get(i))})
  }
}
const mean = L => L[0].map((_,c) => L.reduce((s,p) => s+p[c],0)/L.length)
const trunks = parts.filter(p => p.what === 'trunk').map(p => { const top = Math.max(...p.P.map(q => q[1])); return {p,top,heart:mean(p.P.filter(q => q[1] > top-.12))} })
const trees = trunks.map(({p,heart}) => ({trunk:p,heart,rest:[]}))
for (const p of parts) if (p.what !== 'trunk') { const c = mean(p.P), near = t => Math.hypot(...t.heart.map((v,i) => (v-c[i])*(i === 1 ? .3 : 1))); trees.sort((a,b) => near(a)-near(b))[0].rest.push(p) }
trees.sort((a,b) => b.heart[1]-a.heart[1])

const rot = ([x,y,z],a) => [x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)]
const buffers = [], meta = {kinds:[]}
let size = 0
const put = a => { const pad = (4-size%4)%4; if (pad) { buffers.push(Buffer.alloc(pad)); size += pad } const b = Buffer.from(a.buffer,a.byteOffset,a.byteLength), at = size; buffers.push(b); size += b.length; return [at,a.length] }

// which tree, how much longer its trunk, how far it leans more (in metres of
// the finished tree), its crown turned.
for (const [which,longer,more,spin] of [[0,1,0,0],[0,1.42,.5,2.2],[1,1.08,.3,1.1],[1,1.30,2.5,4.0]]) {
  const t = trees[which], foot = mean(t.trunk.P.filter(q => q[1] < .05)), way = Math.atan2(t.heart[0]-foot[0],t.heart[2]-foot[2])
  const local = q => rot([q[0]-foot[0],q[1],q[2]-foot[2]],-way), heart = local(t.heart), k = 10/(heart[1]*longer), top = heart[1]
  // The trunk drawn out and bent; the crown goes along whole.
  const bend = h => more*(1.5*h-.5*h*h*h)
  const stem = q => { const [x,y,z] = local(q), h = Math.min(1.1,Math.max(0,y/top)); return [x*k,y*longer*k,z*k+bend(h)] }
  const hub = [heart[0]*k,10,heart[2]*k+bend(1)], tip = more*.045
  const crown = q => { let v = local(q).map((c,i) => c-heart[i]); v = rot(v,spin); return [hub[0]+v[0]*k,hub[1]+(v[1]*Math.cos(tip)-v[2]*Math.sin(tip))*k,hub[2]+(v[2]*Math.cos(tip)+v[1]*Math.sin(tip))*k] }
  const kind = {levels:[]}, line = []
  for (let i = 0; i <= 6; i++) { const y = i/6*top, near = t.trunk.P.filter(q => Math.abs(q[1]-y) < .16); line.push(mean(near.map(stem))) }
  kind.line = line.map(p => p.map(v => +v.toFixed(2)))
  for (const level of [0,1,2]) {
    const pos = [], nor = [], uv = [], sway = [], col = [], code = [], index = [], split = {}
    const all = [t.trunk,...t.rest].sort((a,b) => a.m-b.m)
    all.forEach((p,n) => {
      if (level === 2 && (p.what === 'stem' || p.what === 'nut' && n%4)) return
      let I = new Uint32Array(p.I)
      const flat = new Float32Array(p.P.flat()), extra = new Float32Array(p.U.flatMap((u,i) => [...u,...p.N[i]]))
      const share = {trunk:[1,.22,.05],boot:[1,.4,.2],leaf:[1,.36,.12],stem:[1,.5,0],nut:[1,.3,.12]}[p.what][level]
      if (share < 1) [I] = simple.simplifyWithAttributes(I,flat,3,extra,5,[p.what === 'leaf' ? .6 : .15,p.what === 'leaf' ? .6 : .02,.05,.05,.05],null,Math.max(6,Math.round(I.length*share/3)*3),1,[])
      if (!I.length) return
      const used = [...new Set(I)], to = new Map(used.map((v,i) => [v,pos.length/3+i])), leafy = p.what === 'leaf' || p.what === 'stem', wood = p.what === 'trunk'
      const phase = Math.round(((n*.61803)%1)*255)
      for (const i of used) {
        const q = (wood ? stem : crown)(p.P[i]), far = Math.hypot(...q.map((v,c) => v-hub[c]))
        let m = rot(p.N[i],-way); if (!wood) m = rot(m,spin)
        // Leaves take a little of the light their whole crown does.
        if (leafy) { m = m.map((v,c) => v+(q[c]-hub[c])/Math.max(1,far)*.30*Math.sign(m[1] || 1)); }
        const l = Math.hypot(...m) || 1
        pos.push(...q); nor.push(...m.map(v => Math.round(v/l*127)),0)
        const u = p.U[i]
        uv.push(p.what === 'stem' ? .52+.46*u[0] : p.what === 'nut' ? .02+.46*u[0] : u[0],u[1])
        // How far the wind takes it, of the crown's breadth, and when.
        const h = Math.min(1,q[1]/10); sway.push(Math.round(255*(wood ? .10*h*h : leafy ? Math.min(1,.10+.9*(far/5.6)**2) : .11)),wood ? 0 : phase)
        const shade = wood ? .72+.28*Math.min(1,Math.max(0,(9.2-q[1])/2)) : leafy ? .58+.42*Math.min(1,far/2.4) : .74
        col.push(Math.round(255*shade)); code.push(16*LAYER[p.m]+(leafy ? LEAF : WOOD))
      }
      for (const i of I) index.push(to.get(i))
      split[p.what === 'leaf' ? 'leafEnd' : wood ? 'trunkEnd' : 'end'] = index.length
      if (p.what === 'leaf') split.leafFrom ??= index.length-I.length
    })
    // Places in steps of 1/2000 m from -16.
    kind.levels.push({n:pos.length/3,pos:put(new Int16Array(pos.map(v => Math.round(v*2000)))),nor:put(new Int8Array(nor)),uv:put(new Float32Array(uv)),sway:put(new Uint8Array(sway)),col:put(new Uint8Array(col)),code:put(new Uint8Array(code)),index:put(new Uint16Array(index)),leaf:[split.leafFrom,split.leafEnd],trunk:split.trunkEnd})
    console.log('kind',meta.kinds.length,'level',level,index.length/3,'triangles',pos.length/3,'corners, widest',Math.max(...pos.map(Math.abs)).toFixed(1))
  }
  meta.kinds.push(kind)
}
const text = Buffer.from(JSON.stringify(meta)), pad = (4-(4+text.length)%4)%4, top = Buffer.alloc(4)
top.writeUInt32LE(text.length+pad)
writeFileSync(out+'/palm.bin',Buffer.concat([top,text,Buffer.alloc(pad,32),...buffers]))
console.log('LINES = '+JSON.stringify(meta.kinds.map(k => k.line)))

// The pictures: four layers one under another, colour and relief, and the
// leaf's cut by itself, for a canvas would lose the colour under it.
const picture = i => { const im = gltf.images[gltf.textures[i].source], v = gltf.bufferViews[im.bufferView], at = base+(v.byteOffset || 0); return sharp(file.subarray(at,at+v.byteLength)) }
const slot = (m,name) => (name === 'color' ? gltf.materials[m].pbrMetallicRoughness.baseColorTexture : gltf.materials[m].normalTexture).index
async function strip(name,n) {
  const one = async m => (await picture(slot(m,name)).removeAlpha().resize(n,n,{fit:'fill'}).png().toBuffer())
  const half = async m => (await picture(slot(m,name)).removeAlpha().resize(n/2,n,{fit:'fill'}).png().toBuffer())
  return sharp({create:{width:n,height:4*n,channels:3,background:'#000'}}).composite([{input:await one(0),left:0,top:0},{input:await one(1),left:0,top:n},{input:await one(2),left:0,top:2*n},{input:await half(4),left:0,top:3*n},{input:await half(3),left:n/2,top:3*n}]).png().toBuffer()
}
await sharp(await strip('color',1024)).webp({quality:80,effort:6}).toFile(out+'/palm.webp')
await sharp(await strip('normal',512)).webp({quality:80,effort:6,smartSubsample:true}).toFile(out+'/palm-n.webp')
await sharp(await picture(slot(2,'color')).ensureAlpha().extractChannel(3).toBuffer()).webp({quality:86,effort:6}).toFile(out+'/palm-cut.webp')
for (const f of ['palm.bin','palm.webp','palm-n.webp','palm-cut.webp']) console.log(f,(statSync(out+'/'+f).size/1024).toFixed(0)+' KB')
