// The files as one's own server sends them (scripts/shelf.mjs, serve.mjs) and
// how they give way to a game that is played (scripts/squad.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {get} from 'node:http'
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {brotliDecompressSync,gunzipSync} from 'node:zlib'
import {LEAST_RATE,PIECE,START,abroad,createLine,createShelf,reads,same,squeeze} from '../scripts/shelf.mjs'
import {serve} from '../scripts/serve.mjs'
import {giveWay} from '../scripts/squad.mjs'

const folder=t=>{const dir=mkdtempSync(join(tmpdir(),'shelf-'));t.after(()=>rmSync(dir,{recursive:true}));return [dir,pathToFileURL(dir+'/')]}

test('five who ask at once are given what was read once; one built anew is read anew',async t=>{
  const [dir,home]=folder(t)
  let reading=0
  const {readFile}=await import('node:fs/promises')
  const shelf=createShelf(home,{read:async at=>{reading++;return readFile(at)}})
  writeFileSync(dir+'/a.js','one'.repeat(500))
  const all=await Promise.all(Array.from({length:5},()=>shelf.take('./a.js')))
  assert.equal(reading,1)
  assert.ok(all.every(f=>f.bytes===all[0].bytes))
  writeFileSync(dir+'/a.js','three'.repeat(500))
  const next=await shelf.take('./a.js')
  assert.equal(next.bytes.length,2500)
  assert.notEqual(next.mark,all[0].mark)
  assert.equal(shelf.held,2500)
  await assert.rejects(shelf.take('./none.js'))
})
test('it keeps no more than it may',async t=>{
  const [dir,home]=folder(t),shelf=createShelf(home,{most:2500})
  for(const n of ['a','b','c']){writeFileSync(dir+'/'+n+'.bin',Buffer.alloc(1000));await shelf.take('./'+n+'.bin')}
  assert.ok(shelf.held<=2500)
})
test('squeezed for who reads it, whole for who does not, and never a stale one',async t=>{
  const [dir,home]=folder(t),text=Buffer.from('const a=1;'.repeat(400)),noise=Buffer.from(Array.from({length:3000},()=>Math.random()*256))
  writeFileSync(dir+'/a.js',text);writeFileSync(dir+'/b.bin',noise)
  const [before,after]=await squeeze([['a.js',text],['b.bin',noise],['c.webp',text]],home)
  assert.equal(before,text.length,'neither what does not gain nor a picture')
  assert.ok(after<before/10)
  const shelf=createShelf(home),a=await shelf.take('./a.js')
  const br=await shelf.best(a,'gzip, deflate, br, zstd'),gz=await shelf.best(a,'gzip, deflate'),plain=await shelf.best(a,undefined)
  assert.deepEqual([br.way,gz.way,plain.way],['br','gzip',null])
  assert.ok(brotliDecompressSync(br.bytes).equals(text)&&gunzipSync(gz.bytes).equals(text)&&plain.bytes.equals(text))
  assert.equal((await shelf.best(await shelf.take('./b.bin'),'br')).way,null)
  writeFileSync(dir+'/a.js','other'.repeat(400))
  assert.equal((await shelf.best(await shelf.take('./a.js'),'br')).way,null)
})
test('what a browser says it reads, and has',()=>{
  assert.deepEqual(reads('gzip, br'),['br','gzip'])
  assert.deepEqual(reads('br;q=0, gzip;q=0.5'),['gzip'])
  assert.deepEqual(reads(undefined),[])
  assert.ok(same('W/"x", "abc"','abc')&&same('W/"abc"','abc')&&!same('"ab"','abc')&&!same(undefined,'abc'))
})
test('who comes over the internet',()=>{
  const from=(remoteAddress,headers={})=>abroad({headers,socket:{remoteAddress}})
  for(const a of ['127.0.0.1','::1','::ffff:192.168.1.9','10.0.0.3','172.20.1.1','fe80::1'])assert.ok(!from(a),a)
  assert.ok(from('127.0.0.1',{'cf-ray':'x'})&&from('113.22.1.1')&&from('172.32.0.1'))
})

class Out extends EventEmitter{
  constructor(room=true){super();this.room=room;this.got=0;this.ended=false}
  write(b){this.got+=b.length;return this.room}
  end(b){if(b)this.got+=b.length;this.ended=true}
}
const clock=()=>{const c={t:0,due:[],now:()=>c.t,later:(fn,ms)=>c.due.push([c.t+ms,fn]),
  run(ms){const till=c.t+ms;for(;;){c.due.sort((a,b)=>a[0]-b[0]);if(!c.due.length||c.due[0][0]>till)break;const [at,fn]=c.due.shift();c.t=at;fn()}c.t=till}};return c}

test('while no one plays a file goes as fast as it is taken; to the same wifi always',()=>{
  const line=createLine(),big=Buffer.alloc(3e6),a=new Out(),b=new Out(false)
  line.send(a,big,true)
  assert.equal(a.got,3e6);assert.ok(a.ended)
  // One who takes a piece at a time is given a piece at a time.
  line.send(b,big,true)
  assert.equal(b.got,PIECE)
  b.emit('drain')
  assert.equal(b.got,2*PIECE)
  b.emit('close')
  assert.equal(line.waiting,0)
  line.playing=()=>true
  const c=new Out()
  line.send(c,big,false)
  assert.equal(c.got,3e6)
})
test('while a room plays all files share one allowance, the nearly done first; slower when words come late',()=>{
  const c=clock(),line=createLine({playing:()=>true,now:c.now,later:c.later}),a=new Out(),b=new Out()
  line.send(a,Buffer.alloc(5e6),true)
  line.send(b,Buffer.alloc(1e5),true)
  c.run(1000)
  assert.ok(b.ended,'the small one is over')
  assert.ok(Math.abs(a.got+b.got-START)<.15*START,a.got+b.got)
  for(let k=0;k<20;k++)line.late(400)
  assert.equal(line.rate,LEAST_RATE)
  const was=a.got
  c.run(2000)
  assert.ok(a.got-was<=2*LEAST_RATE+2*PIECE&&a.got>was)
  for(let k=0;k<20;k++)line.late(10)
  assert.ok(line.rate>LEAST_RATE*3)
  // Near where it was too much it goes by small steps, and yet past it at last.
  const near=line.rate;line.late(10)
  assert.ok(line.rate<near*1.06)
  for(let k=0;k<100;k++)line.late(10)
  assert.ok(line.rate>START*3)
})
test('it is the home\'s line if all are late, and one\'s own if he alone is',()=>{
  const told=[],line={late:ms=>told.push(ms)},c={t:0}
  let tick
  const conn=delay=>({far:true,delay,ping(){this.sent=c.t}}),a=conn(50),b=conn(200),near={far:false,ping(){throw Error('asked')}}
  const seats=[{conn:near},{conn:a},{conn:b},null,{conn:conn(1),idle:true}],rooms=new Map([['A',{begun:true,seats}]])
  giveWay(line,{rooms},{now:()=>c.t,every:fn=>tick=fn})
  assert.equal(line.playing(),true)
  const second=()=>{tick();const t=c.t;for(const p of [a,b].sort((x,y)=>x.delay-y.delay))if(p.sent===t){c.t=t+p.delay;p.onPong()}c.t=t+1000}
  second();second();second()
  assert.ok(told.at(-1)<5)
  b.delay=900;second();second()
  assert.ok(told.at(-1)<5,'his own line')
  a.delay=700;second();second()
  assert.ok(told.at(-1)>600)
  // One who answers no more holds nobody up.
  a.onPong=b.onPong=()=>{}
  for(let k=0;k<12;k++){tick();c.t+=1000}
  assert.equal(line.playing(),false)
  a.way.asked=0
  assert.equal(line.playing(),true)
  rooms.get('A').begun=false
  assert.equal(line.playing(),false)
})
test('the server: squeezed, marked, told "the same", and long awake',async t=>{
  const dir=new URL('../out/_shelf-test/',import.meta.url),text='export const a=1;\n'.repeat(200)
  mkdirSync(new URL('assets/',dir),{recursive:true})
  writeFileSync(new URL('index.html',dir),'<!doctype html>'+'x'.repeat(900));writeFileSync(new URL('assets/a-1.js',dir),text)
  await squeeze([['a-1.js',Buffer.from(text)]],dir)
  const server=await serve('_shelf-test',0),{port}=server.address()
  t.after(()=>{server.close();server.closeAllConnections();rmSync(dir,{recursive:true})})
  const ask=(path,headers={},method='GET')=>new Promise((done,no)=>get({port,path,headers,method,host:'127.0.0.1'},res=>{const all=[];res.on('data',d=>all.push(d)).on('end',()=>done({status:res.statusCode,headers:res.headers,body:Buffer.concat(all)}))}).on('error',no))
  const a=await ask('/assets/a-1.js',{'Accept-Encoding':'gzip, br'})
  assert.equal(a.headers['content-encoding'],'br')
  assert.equal(brotliDecompressSync(a.body).toString(),text)
  assert.equal(a.headers['cache-control'],'public,max-age=31536000,immutable')
  assert.equal(a.headers['x-own-file'],undefined)
  assert.equal(Number(a.headers['content-length']),a.body.length)
  const plain=await ask('/assets/a-1.js')
  assert.equal(plain.headers['content-encoding'],undefined)
  assert.equal(plain.body.toString(),text)
  const again=await ask('/assets/a-1.js',{'If-None-Match':a.headers.etag})
  assert.equal(again.status,304);assert.equal(again.body.length,0)
  const page=await ask('/')
  assert.ok(page.headers.etag);assert.equal(page.headers['cache-control'],'no-cache')
  assert.equal((await ask('/_sent/x.br')).status,404)
  assert.equal((await ask('/assets/none-1.js')).status,404)
  assert.equal((await ask('/assets/a-1.js',{},'HEAD')).body.length,0)
  assert.ok(server.keepAliveTimeout>90e3)
})
