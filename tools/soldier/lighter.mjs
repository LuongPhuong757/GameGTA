// The soldier with far fewer triangles, for the enemies: only new indices
// into the same vertices (data/street/soldier.bin), so the skin, the sheets
// and the kinds stay as they are. node tools/soldier/lighter.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {MeshoptSimplifier as S} from 'meshoptimizer'

const at = new URL('../../data/street/',import.meta.url)
const file = readFileSync(new URL('soldier.bin',at)), size = file.readUInt32LE(0), base = 4+size
const meta = JSON.parse(file.subarray(4,base))
const take = (Kind,[from,n]) => new Kind(file.buffer.slice(file.byteOffset+base+from,file.byteOffset+base+from+n*Kind.BYTES_PER_ELEMENT))
await S.ready
// [part, triangles wanted, how far a surface may move, in shares of its size]
const parts = [['body',14000,.012],['gun',3600,.03],['mag',300,.05]].map(([name,want,error]) => {
  const part = meta[name], pos = take(Float32Array,part.pos), n = pos.length/3
  const nor = take(Int8Array,part.nor), uv = take(Uint16Array,part.uv), index = Uint32Array.from(take(Uint16Array,part.index))
  const extra = new Float32Array(n*5)
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) extra[i*5+k] = nor[i*4+k]/127
    extra[i*5+3] = uv[i*2]/65535
    extra[i*5+4] = uv[i*2+1]/65535
  }
  const [light,gone] = S.simplifyWithAttributes(index,pos,3,extra,5,[.35,.35,.35,6,6],null,want*3,error,['Permissive'])
  console.log(name,index.length/3,'->',light.length/3,'error',gone.toFixed(4))
  return Uint16Array.from(light)
})
// Three counts, then the three lists.
const head = Uint32Array.from(parts,p => p.length)
writeFileSync(new URL('soldier-light.bin',at),Buffer.concat([head,...parts].map(a => Buffer.from(a.buffer,a.byteOffset,a.byteLength))))
