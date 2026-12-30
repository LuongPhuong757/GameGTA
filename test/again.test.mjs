// Files that did not come are asked for again (src/again.js), the models' files
// come through their folding unhurt (src/render/fold.js), and a builder whose
// script did not come is started again (src/island/pool.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {again,picture,tries,WAITS} from '../src/again.js'
import {unfold} from '../src/render/fold.js'
import {readKit} from '../src/render/kit.js'
import {fold,folded,walkers} from '../scripts/fold.mjs'
import {pool} from '../src/island/pool.js'

const waits=()=>{const list=[];return [list,async ms=>{list.push(ms)}]}
test('a line that failed and a 502 are tried again, further apart; a 404 is not',async()=>{
  const [list,rest]=waits(),turns=[()=>{throw TypeError('gone')},()=>new Response('',{status:502}),()=>({ok:true,status:200,headers:new Headers(),arrayBuffer:async()=>{throw TypeError('cut off')}}),()=>new Response('all of it',{headers:{'Content-Type':'image/webp'}})]
  const got=await again('x',{priority:'low'},{get:async(url,how)=>{assert.equal(how.priority,'low');return turns.shift()()},rest})
  assert.equal(await got.text(),'all of it');assert.equal(got.headers.get('content-type'),'image/webp')
  assert.deepEqual(list,WAITS)
  let n=0
  assert.equal((await again('x',undefined,{get:async()=>{n++;return new Response('',{status:404})},rest})).status,404)
  assert.equal(n,1)
  n=0
  assert.equal((await again('x',undefined,{get:async()=>{n++;return new Response('',{status:502})},rest})).status,502)
  assert.equal(n,WAITS.length+1)
  await assert.rejects(again('x',undefined,{get:async()=>{throw TypeError('gone')},rest}),/gone/)
})
test('a part of the game too',async()=>{
  const [list,rest]=waits()
  let n=0
  assert.equal(await tries(async()=>{if(++n<3)throw Error('no');return 7},rest),7)
  assert.equal(list.length,2)
  await assert.rejects(tries(async()=>{throw Error('no')},rest),/no/)
})
const sliced=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length),at=name=>new URL('../data/street/'+name,import.meta.url)
test('every model file is itself again after the fold, to the last bit',async()=>{
  for(const name of readdirSync(at('')).filter(f=>f.endsWith('.bin'))){
    const was=readFileSync(at(name)),way=folded(name,was)
    assert.ok(Buffer.from(await unfold(sliced(way))).equals(was),name)
    if(name!=='palm.bin')assert.notEqual(way,was,name+' is folded')
    // One not folded, as the tools and the tests have it.
    assert.equal(await unfold(was.buffer),was.buffer)
  }
})
test('odd lengths, gaps, and numbers that go round',async()=>{
  const b=Buffer.from([1,2,3,255,255,0,0,1,128,254,127,9,9,9]),way=fold(b,[{at:3,rows:4,widths:[2]}])
  assert.ok(Buffer.from(await unfold(sliced(way))).equals(b))
  assert.throws(()=>fold(b,[{at:0,rows:4,widths:[2]},{at:6,rows:1,widths:[2]}]))
  // It stops for others.
  let rests=0,t=0
  await unfold(sliced(folded('newyork.bin',readFileSync(at('newyork.bin')))),()=>t+=6,async()=>{rests++})
  assert.ok(rests>20)
})
// A list in the head of a file is text, where -0 is 0.
const even=m=>({...m,...m.skull&&{skull:m.skull.map(v=>v+0)}})
test('those on foot by themselves are the same as among the rest',()=>{
  const all=readFileSync(at('kit.bin')),some=walkers(all),a=readKit(sliced(all)),b=readKit(sliced(some))
  assert.ok(some.length<all.length/2.5)
  assert.deepEqual(Object.keys(b.meshes),Object.keys(a.meshes).filter(n=>n.startsWith('w-')))
  for(const [name,mesh] of Object.entries(b.meshes))assert.deepEqual(even(mesh),even(a.meshes[name]),name)
})
test('a builder whose script did not come is started again, with its work',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const made=[]
  const shop=pool(1,1,()=>{const w={sent:[],postMessage(m){w.sent.push(m)},terminate(){w.gone=true}};made.push(w);return w})
  const done=shop.run({kind:'tile'})
  made[0].onerror({})
  t.mock.timers.tick(WAITS[0])
  assert.equal(made.length,2);assert.ok(made[0].gone)
  const [asked]=made[1].sent
  assert.equal(asked.kind,'tile')
  made[1].onmessage({data:{ready:true}});made[1].onmessage({data:{id:asked.id,all:1}})
  assert.equal((await done).all,1)
  // A fault in it is told as ever.
  const bad=shop.run({kind:'tile'})
  made[1].onerror({message:'broken'})
  await assert.rejects(bad,/broken/)
})
test('a picture that did not come is asked for again, and in the end left be',async()=>{
  const asked=[],image={set src(v){if(v)asked.push(v)}}
  assert.equal(picture(image,'a.webp',async()=>{}),image)
  for(let k=0;k<6;k++)await image.onerror()
  assert.deepEqual(asked,Array(1+WAITS.length).fill('a.webp'))
})
test('the page asks again for its sheet of styles, in its own place',()=>{
  const code=readFileSync(new URL('../vite.config.js',import.meta.url),'utf8').match(/const sheets=`<script>\n([\s\S]*?)<\/script>/)[1]
  let hear,timers=[]
  new Function('addEventListener','setTimeout',code)((kind,f)=>{hear=f},(f,ms)=>timers.push([f,ms]))
  const sheet=(tried,put=[])=>({tagName:'LINK',rel:'stylesheet',dataset:tried?{tried}:{},put,cloneNode:()=>sheet(tried,put),replaceWith(l){put.push(l)}})
  const first=sheet();hear({target:first});hear({target:{tagName:'IMG'}});hear({target:null})
  assert.deepEqual(timers.map(t=>t[1]),[WAITS[0]]);timers[0][0]()
  assert.equal(first.put[0].dataset.tried,1)
  hear({target:sheet('3')});assert.equal(timers.length,1)
})
