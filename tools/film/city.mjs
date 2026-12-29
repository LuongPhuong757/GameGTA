// Takes the city as it stands round a place out of the running game, for the opening film
// (tools/film/): every solid, told in metres, with its colour and what it is made of, by the
// name of its paint; and where the trees of the avenues are.
// It wants a build that keeps its arrays once they are on the card (render/release.js and its
// like left out by hand), in out/whole.
//   node tools/film/city.mjs OUT [x z near far]
import {mkdirSync,writeFileSync} from 'node:fs'
import {open} from '../soldier/play.mjs'
const [out,x = 60,z = -10,near = 420,far = 3600] = process.argv.slice(2)
mkdirSync(out,{recursive:true})
const {page,ev,wait,close,errors} = await open('?chapter=1&phim=0',{w:1280,h:720,build:'whole'})
await wait(1500)
await ev(([x,z]) => { const m = __m.soldier.motor; m.reset(m.position.clone().set(x-28,-18.9,z),0) },[+x,+z])
await wait(9000)
page.on('console',m => { if (/^left/.test(m.text())) console.log(m.text()) })
const names = await ev(([X,Z,near,far]) => {
  const {ctx} = __m, bag = {}, skip = /shade|light|glow|steam|Sky|Soldier|Foe|Rifle|Gun|Outfit|Character|checkpoint|Tire|Lagoon|rivers|haze|beacon|cables|Drums|post|Post|Ordnance|Hero|Friend|Film|Palm|traffic|Friend|Clear/i, V = ctx.camera.position.constructor, v = new V()
  const half = (() => { const f = new Float32Array(1), u = new Uint32Array(f.buffer); return h => { const s = h>>15&1, e = h>>10&31, m = h&1023; return (s ? -1 : 1)*(e === 0 ? m*2**-24 : e === 31 ? NaN : (1+m/1024)*2**(e-15)) } })()
  const get = (a, i, c) => !a ? 0 : a.isFloat16BufferAttribute ? half(a.array[i*a.itemSize+c]) : a.isInterleavedBufferAttribute ? [a.getX,a.getY,a.getZ,a.getW][c].call(a,i) : a.getComponent(i,c)
  const tell0 = g => (r => r?.isTexture ? r.image.data?.length : r?.length)(g.userData.records)
  const put = (name) => bag[name] ??= {pos:[],nor:[],tint:[],surf:[],uv:[],wall:[],index:[]}
  ctx.scene.updateMatrixWorld()
  const trees = []
  ctx.scene.traverseVisible(m => {
    if (!m.isMesh || m.isSkinnedMesh) return
    const mat = [m.material].flat()[0], name = mat.name || m.name, g = m.geometry
    if (!mat.uniforms || skip.test(name) || skip.test(m.name) && !/props/.test(m.name)) return
    if (/^Avenue trees . wood/.test(m.name)) for (let i = 0; i < m.count; i++) { const e = m.instanceMatrix.array.slice(i*16,i*16+16); trees.push(Array.from(e)) }
    if (/Avenue trees|elevations/.test(m.name)) return
    const rec = mat.defines?.RECORDS !== undefined, A = g.attributes
    if (g.isInstancedBufferGeometry || !rec && (!A.position || !A.normal)) return
    if (rec ? !tell0(g) : !(A.position.array ?? A.position.data)?.length && !A.position.data?.array?.length) { console.log('left',m.name); return }
    const reach = /far/i.test(name+m.name) ? far : near
    const tell = (r => r?.isTexture ? r.image : r && {data:r,width:768})(g.userData.records), mask = mat.uniforms.nearMask?.value?.image, seen = rec || mask ? c => !(mask && mask.data[c*(mask.data.length/(mask.width*mask.height))] > 127) : null
    const u32 = tell && new Uint32Array(tell.data.buffer,tell.data.byteOffset,tell.data.byteLength/4)
    const idx = g.index?.array, first = g.drawRange.start, end = Math.min(first+g.drawRange.count,idx ? idx.length : rec ? g.drawRange.count : A.position.count), b = put(name), folded = mat.defines?.FOLDED_CELL !== undefined
    if (!Number.isFinite(end)) return
    const groups = g.groups.length && Array.isArray(m.material) ? g.groups : [{start:first,count:end-first}]
    const M = m.matrixWorld.clone(), I = M.clone(), N = M.clone(), n = m.isInstancedMesh ? m.count : 1
    for (let k = 0; k < n; k++) {
      I.copy(M); if (m.isInstancedMesh) { m.getMatrixAt(k,N); I.multiply(N) }
      if (n > 1 && Math.hypot(I.elements[12]-X,I.elements[14]-Z) > reach*.8) continue
      N.copy(I).invert().transpose()
      const map = new Map(), dyed = m.instanceColor ? [0,1,2].map(c => m.instanceColor.array[3*k+c]) : [1,1,1]
      const point = i => {
        if (map.has(i)) return map.get(i)
        let p,no,c,s,uv,w = [0,0,0,0,0,0,0,0,0,0,0,0,0,0], cell = -1
        if (rec) {
          const face = i>>2, W = tell.width, at = (6*(face&127)+W*(face>>7))*4, o = at+4*(i&3), l = at+16, q = at+20, f = new Float32Array(u32.buffer,u32.byteOffset+o*4,3), sg = (x, s) => Math.max(-1,((x>>>s&255)<<24>>24)/127)
          p = [f[0],f[1],f[2]]; uv = [half(u32[o+3]&65535),half(u32[o+3]>>>16)]; no = [sg(u32[l],0),sg(u32[l],8),sg(u32[l],16)]; c = [0,8,16].map(s => (u32[l+1]>>>s&255)/255); s = [u32[l+1]>>>24,half(u32[l+2]&65535),half(u32[l+2]>>>16)]; cell = u32[l+3]
          const h = [0,1,2,3].flatMap(j => [half(u32[q+j]&65535),half(u32[q+j]>>>16)]); w = [...h,0,0,0,0,0,0]
        } else {
          p = [0,1,2].map(c => get(A.position,i,c)); no = [0,1,2].map(c => get(A.normal,i,c)); c = A.color ? [0,1,2].map(c => get(A.color,i,c)) : [1,1,1]; uv = [get(A.uv,i,0),get(A.uv,i,1)]
          if (A.surface) s = [0,1,2].map(c => get(A.surface,i,c))
          else { let f = Math.floor(get(A.color,i,3)*255+.5); if (folded) { f += 256*Math.floor(get(A.bearing,i,3)*127+.5); cell = f>>4; f &= 15 } s = [f,get(A.shine,i,0),get(A.shine,i,1)] }
          if (A.bay) w = [...[0,1,2,3].map(c => get(A.bay,i,c)),...[0,1,2,3].map(c => get(A.house,i,c)),...[0,1,2,3].map(c => get(A.coat,i,c)),get(A.family,i,0),get(A.family,i,1)]
        }
        if (cell >= 0 && seen && !seen(cell)) { map.set(i,-1); return -1 }
        v.set(...p).applyMatrix4(I); const at = b.pos.length/3
        if (![v.x,v.y,v.z].every(Number.isFinite)) { map.set(i,-1); return -1 }
        b.pos.push(v.x,v.y,v.z); v.set(...no).transformDirection(N); b.nor.push(v.x,v.y,v.z)
        for (let j = 0; j < 3; j++) b.tint.push(c[j]*dyed[j]); b.surf.push(...s); b.uv.push(...uv); b.wall.push(...w)
        map.set(i,at); return at
      }
      for (const {start,count} of groups) for (let i = start; i+2 < Math.min(start+count,end); i += 3) {
        const t = [0,1,2].map(c => idx ? idx[i+c] : i+c), q = t.map(point)
        if (q.some(x => x < 0)) continue
        if (!q.some(o => Math.hypot(b.pos[3*o]-X,b.pos[3*o+2]-Z) < reach)) continue
        b.index.push(...q)
      }
    }
  })
  globalThis.__bag = {}
  const o = {}
  for (const [name,b] of Object.entries(bag)) {
    if (!b.index.length) continue
    const wide = b.wall.some(x => x)
    __bag[name] = {pos:new Float32Array(b.pos),nor:new Float32Array(b.nor),tint:new Float32Array(b.tint),surf:new Float32Array(b.surf),uv:new Float32Array(b.uv),...wide ? {wall:new Float32Array(b.wall)} : {},index:new Uint32Array(b.index)}
    o[name] = {fields:Object.keys(__bag[name]),points:b.pos.length/3,triangles:b.index.length/3}
  }
  // The painted sheets some of them wear.
  const sheets = {}
  ctx.scene.traverse(m => { const mat = [m.material].flat()[0], im = mat?.uniforms?.card?.value?.image; if (im && o[mat.name] && !sheets[mat.name]) { try { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im,0,0); sheets[mat.name] = c.toDataURL('image/png'); __bag['sheet '+mat.name] = sheets[mat.name] } catch (e) { sheets[mat.name] = 'no '+e } } })
  return {o,trees,sheets:Object.fromEntries(Object.entries(sheets).map(([k,s]) => [k,s.length > 60 ? 1 : s]))}
},[+x,+z,+near,+far])
const safe = n => n.replace(/[^\w]+/g,'_')
for (const [name,{fields}] of Object.entries(names.o)) for (const f of fields) {
  const parts = await ev(([n,f]) => { const a = __bag[n][f], u = new Uint8Array(a.buffer); let r = []; for (let i = 0; i < u.length; i += 6e6) { let s = ''; const q = u.subarray(i,i+6e6); for (let j = 0; j < q.length; j += 32768) s += String.fromCharCode(...q.subarray(j,j+32768)); r.push(btoa(s)) } return r },[name,f])
  writeFileSync(`${out}/${safe(name)}.${f}.bin`,Buffer.concat(parts.map(p => Buffer.from(p,'base64'))))
}
for (const [name,ok] of Object.entries(names.sheets)) if (ok === 1) writeFileSync(`${out}/${safe(name)}.png`,Buffer.from((await ev(n => __bag['sheet '+n],name)).split(',')[1],'base64'))
writeFileSync(out+'/city.json',JSON.stringify({x:+x,z:+z,names:Object.fromEntries(Object.entries(names.o).map(([k,v]) => [k,{...v,file:safe(k)}])),trees:names.trees}))
for (const [k,v] of Object.entries(names.o)) console.log(k,v.points,v.triangles)
console.log('trees',names.trees.length,names.sheets,errors.slice(0,3))
await close(); process.exit()
