// Vịnh Mây: the fourth city, made for this game alone (tools/bay). Its files,
// its old town, its rocks, its boats and its race. In a file of its own: the
// island's modules read which city they build once, as they load.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
process.env.SWING_CITY='bay'
const {fileOf}=await import('../worker/files.js')
const {decodeTile}=await import('../src/island/format.js')
const {groundAt}=await import('../src/island/landmarks/kit.js')
const {rocks,clear,at,find,LAGOON,SPAN,ISLE,LIGHT,EDGES,STREET}=await import('../src/island/bay/layout.js')
// The landmarks first: the bay's entry and theirs ask for each other.
await import('../src/island/landmarks/index.js')
const {LANES}=await import('../src/island/bay/index.js')
const {span,TOP}=await import('../src/island/bay/span.js')
const {lighthouse}=await import('../src/island/bay/light.js')
const {moored,OVER}=await import('../src/island/bay/sky.js')
const {height,slopes}=await import('../src/island/bay/range.js')
const {plan}=await import('../src/island/sights/lagoon.js')
const bay=await import('../src/game/routes/bay.js')
const island=await import('../src/game/routes/manhattan.js')

const data=new URL('../data/bay/',import.meta.url)
const index=JSON.parse(readFileSync(new URL('index.json',data)))
const lines=JSON.parse(readFileSync(new URL('centreline.json',data))).rows
const REACH=120

test('every file the bay lists is there, reads back, and is served as the island\'s are',()=>{
  const files=new Set(readdirSync(data))
  for(const name of Object.values(index.files))assert.ok(files.has(name),name)
  let count=0
  for(const [,,name] of index.tiles){
    const bytes=gunzipSync(readFileSync(new URL(name,data)))
    count+=decodeTile(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)).count
  }
  assert.equal(count,index.counts.buildings)
  for(const file of ['index.json','plan.json',index.tiles[0][2]])assert.deepEqual(fileOf('/bay/'+file).type,fileOf('/island/'+file).type,file)
})

test('the belts go round the lagoon: a place on them is found again',()=>{
  for(const t of [100,500,700,1100,1500,1900])for(const d of [40,200,500]){
    const [x,z]=at(t,d),[t1,d1]=find(x,z)
    assert.ok(Math.abs(t-t1)<1&&Math.abs(d-d1)<1,[t,d,t1,d1].join())
  }
})

test('no house of the old town stands in a street',()=>{
  const bad=[]
  const {houses}=plan()
  for(const h of houses){
    const x=LAGOON.x0+h.u,z=LAGOON.z0+h.v
    for(const [name,,,width,points] of lines){
      const p=points.map(v=>v/10)
      for(let i=0;i+3<p.length;i+=2){
        const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],k=Math.max(0,Math.min(1,((x-p[i])*dx+(z-p[i+1])*dz)/(dx*dx+dz*dz)))
        if(Math.hypot(x-p[i]-k*dx,z-p[i+1]-k*dz)<width/2+Math.min(h.w,h.d)/2)bad.push([name,Math.round(x),Math.round(z)].join())
      }
    }
  }
  assert.ok(houses.length>1400,String(houses.length))
  assert.deepEqual(bad,[])
})

test('the rocks keep off the town, the bridge and every boat\'s way',()=>{
  const all=rocks().rocks
  assert.ok(all.length>120,String(all.length))
  for(const lane of Object.values(LANES))for(let i=0;i+1<lane.length;i++){
    const [a,b]=[lane[i],lane[i+1]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/10)
    for(let k=0;k<=n;k++){
      const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n
      for(const r of all)assert.ok(Math.hypot(x-r.x,z-r.z)>r.r+8,`${Math.round(x)},${Math.round(z)} by the rock at ${Math.round(r.x)},${Math.round(r.z)}`)
    }
  }
  // Those on the light's isle are its own.
  for(const r of all)if(Math.hypot(r.x-ISLE.x,r.z-ISLE.z)>ISLE.r+30&&r.kind!=='arch')assert.ok(clear(r.x,r.z,r.r-14),[r.x,r.z].map(Math.round).join())
})

test('a line reaches from the bridge or the shore to a rock, and on to the next',()=>{
  const wet=rocks().rocks.filter(r=>r.z>380),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)-a.r-b.r
  const bridge={x:SPAN.x,r:0},near=r=>Math.hypot(r.x-bridge.x,Math.max(0,r.z-ISLE.z))-r.r<REACH-30||r.z-r.r<345+REACH-30
  const got=new Set(wet.filter(near)),next=[...got]
  while(next.length){const a=next.pop();for(const b of wet)if(!got.has(b)&&gap(a,b)<REACH-30){got.add(b);next.push(b)}}
  assert.deepEqual(wet.filter(r=>!got.has(r)).map(r=>[r.x,r.z].map(Math.round)),[])
})

test('over the low roofs a balloon is always in reach, and clear of the race',()=>{
  const all=moored()
  for(const [x0,z0,x1,z1] of OVER)for(let x=x0;x<=x1;x+=12)for(let z=z0;z<=z1;z+=12){
    // From 25 m over the street to a balloon's flank.
    const least=Math.min(...all.map(([a,b,c])=>Math.hypot(Math.max(0,Math.hypot(x-a,z-c)-8),b+10-STREET-25)))
    assert.ok(least<REACH-5,[x,z,least].map(Math.round).join())
  }
  for(const [x,y,z] of all)for(const [a,b,c,r] of bay.rings)assert.ok(Math.hypot(x-a,z-c)>r+10||y-7>b+r||y+23<b-r)
})

test('the bridge and the light can be stood on and hung from, and the start is the bridge\'s top',()=>{
  const {x,y,z}=bay.start,deck=span().solids,light=lighthouse().solids
  assert.ok(Math.abs(TOP-y)<1.5,TOP+' '+y)
  assert.ok(Math.abs(groundAt(deck,x,z)-TOP)<.6,String(groundAt(deck,x,z)))
  for(const list of [deck,light])assert.ok(list.some(s=>s.camera)&&list.every(s=>[s.x,s.y,s.z].every(Number.isFinite)))
  assert.ok(groundAt(light,...LIGHT)>STREET+30)
})

test('mountains close the land side, with slopes under what is drawn',()=>{
  const [x0,z0,x1]=EDGES
  for(let x=x0+200;x<x1-200;x+=100)assert.ok(height(x,z0)>STREET+40,x+' '+height(x,z0))
  assert.ok(slopes(EDGES).flat().every(v=>v===undefined||typeof v==='boolean'||Number.isFinite(v)))
})

test('the race has a key of its own and rings clear of the ground',()=>{
  assert.deepEqual(Object.keys(bay).sort(),Object.keys(island).sort())
  assert.notEqual(bay.version.split('-')[0],island.version.split('-')[0])
  assert.equal(bay.legs.at(-1).end,bay.rings.length-1)
  for(const [i,r] of bay.rings.entries()){
    assert.ok(Math.abs(Math.hypot(...bay.facing(i))-1)<1e-9)
    assert.ok(r[1]-r[3]>STREET,String(i))
  }
})
