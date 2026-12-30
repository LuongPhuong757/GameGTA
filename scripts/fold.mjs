// Folds the models' files for the way to the page (src/render/fold.js tells the
// form and undoes it): the build does it, data/street keeps them as tools/ made
// them. For each column the way is taken that ends up smallest.
import {brotliCompressSync,constants} from 'node:zlib'
import {MARK} from '../src/render/fold.js'

const size=bytes=>brotliCompressSync(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:5,[constants.BROTLI_PARAM_LGWIN]:22}}).length

// One column, `width` bytes at `first` in every row of a run.
function column(bytes,at,rows,stride,first,width,how){
  const out=new Uint8Array(rows*width)
  let k=0
  if(how===0)for(let i=0;i<rows;i++)for(let b=0;b<width;b++)out[k++]=bytes[at+i*stride+first+b]
  else if(how===1)for(let b=0;b<width;b++){let was=0;for(let i=0;i<rows;i++){const v=bytes[at+i*stride+first+b];out[k++]=v-was;was=v}}
  else{
    let was=0
    for(let i=0;i<rows;i++){
      const o=at+i*stride+first,v=bytes[o]|bytes[o+1]<<8,d=(v-was)<<16>>16,z=(d<<1^d>>15)&65535
      out[i]=z;out[rows+i]=z>>8;was=v
    }
  }
  return out
}

// `parts`: {at, rows, widths}, where such lists lie in the file; the rest goes as it is.
export function fold(bytes,parts){
  const layouts=[],names=new Map(),runs=[]
  let at=0
  const plain=till=>{if(till>at)runs.push({k:0,at,rows:till-at});at=till}
  layouts.push(null)
  for(const p of [...parts].filter(p=>p.rows).sort((a,b)=>a.at-b.at)){
    if(p.at<at)throw Error('These lists overlap')
    plain(p.at)
    const name=p.widths.join()
    if(!names.has(name)){names.set(name,layouts.length);layouts.push(p.widths)}
    runs.push({k:names.get(name),at,rows:p.rows})
    at+=p.rows*p.widths.reduce((a,b)=>a+b,0)
  }
  if(at>bytes.length)throw Error('A list past the end')
  plain(bytes.length)
  const made=layouts.map((widths,k)=>{
    if(!widths)return null
    const mine=runs.filter(r=>r.k===k),stride=widths.reduce((a,b)=>a+b,0)
    let first=0
    return widths.map(width=>{
      const [best]=[0,1,2].filter(how=>how<2||width===2).map(how=>[how,size(Buffer.concat(mine.map(r=>column(bytes,r.at,r.rows,stride,first,width,how))))])
        .sort((a,b)=>a[1]-b[1]||a[0]-b[0])
      first+=width
      return [width,best[0]]
    })
  })
  const body=runs.flatMap(r=>{
    if(!made[r.k])return [bytes.subarray(r.at,r.at+r.rows)]
    const stride=layouts[r.k].reduce((a,b)=>a+b,0)
    let first=0
    return made[r.k].map(([width,how])=>{const c=column(bytes,r.at,r.rows,stride,first,width,how);first+=width;return c})
  })
  const list=Buffer.from(JSON.stringify({size:bytes.length,layouts:made,runs:runs.map(r=>[r.k,r.rows])})),head=Buffer.alloc(8)
  head.writeUInt32LE(MARK,0);head.writeUInt32LE(list.length,4)
  return Buffer.concat([head,list,...body])
}

// ---- where the lists lie, by whose file it is ------------------------------------
const open=bytes=>{const n=bytes.readUInt32LE(0);return [4+n,JSON.parse(bytes.toString('utf8',4,4+n))]}
// render/kit.js, readKit: a vertex of 24 bytes, and the triangles.
const VERTEX=[2,2,2,2,2,1,1,1,1,1,1,1,1,6]
const kit=bytes=>{const [base,{meshes}]=open(bytes);return Object.values(meshes).flatMap(m=>m.lods).flatMap(([at,rows,first,count])=>[{at:base+at,rows,widths:VERTEX},{at:base+first,rows:count,widths:[2]}])}
// soldier/asset.js and afloat/models.js: lists by name, [where, how many numbers].
const LISTS={pos:[12,3],nor:[4,4],uv:[4,2],joints:[4,4],weights:[4,4],kind:[1,1],index:[2,1]},COLUMNS={pos:[12],nor:[1,1,1,1],uv:[2,2],joints:[1,1,1,1],weights:[1,1,1,1],kind:[1],index:[2]}
function lists(bytes){
  const [base,meta]=open(bytes),out=[]
  const walk=o=>{
    if(!o||typeof o!=='object')return
    if(o.pos&&o.index)for(const [name,[,wide]] of Object.entries(LISTS)){if(o[name])out.push({at:base+o[name][0],rows:o[name][1]/wide,widths:COLUMNS[name]})}
    else Object.values(o).forEach(walk)
  }
  walk(meta)
  return out
}
// soldier/asset.js, lighten: three counts, and the triangles.
const light=bytes=>{let at=12;return [0,4,8].map(k=>{const rows=bytes.readUInt32LE(k),p={at,rows,widths:[2]};at+=2*rows;return p})}
const way=name=>/^(?:kit|newyork|rare|walkers)\.bin$/.test(name)?kit:/^(?:soldier|boats|cast-[\w-]+)\.bin$/.test(name)?lists:name==='soldier-light.bin'?light:null
export const folded=(name,bytes)=>{const lie=way(name);return lie?fold(bytes,lie(bytes)):bytes}

// The people on foot alone, out of kit.bin: all of it that a city with cars of
// its own draws (render/kit.js, streetKit). The rest is the bikes and riders.
export function walkers(bytes){
  const [base,{white,meshes}]=open(bytes),blocks=[]
  let long=0
  const put=(at,n)=>{const here=long,b=Buffer.alloc(n+3&~3);bytes.copy(b,0,base+at,base+at+n);blocks.push(b);long+=b.length;return here}
  const own=Object.fromEntries(Object.entries(meshes).filter(([name])=>name.startsWith('w-'))
    .map(([name,m])=>[name,{...m,lods:m.lods.map(([at,n,first,count])=>[put(at,24*n),n,put(first,2*count),count])}]))
  let list=Buffer.from(JSON.stringify({white,meshes:own}))
  list=Buffer.concat([list,Buffer.alloc(-list.length&3,32)])
  const head=Buffer.alloc(4)
  head.writeUInt32LE(list.length)
  return Buffer.concat([head,list,...blocks])
}
