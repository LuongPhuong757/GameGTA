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
import {AHEAD,LEAST_RATE,NEED,PIECE,START,abroad,createLine,createShelf,rankOf,reads,same,squeeze} from '../scripts/shelf.mjs'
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
  line.send(a,Buffer.alloc(4e7),true)
  line.send(b,Buffer.alloc(1e5),true)
  c.run(1000)
  assert.ok(b.ended,'the small one is over')
  assert.ok(Math.abs(a.got+b.got-START)<.15*START,a.got+b.got)
  for(let k=0;k<20;k++)line.late(400)
  assert.equal(line.rate,LEAST_RATE)
  const was=a.got
  c.run(2000)
  assert.ok(a.got-was<=2*LEAST_RATE+2*PIECE&&a.got>was)
  const well=n=>{for(let k=0;k<n;k++){c.run(300);line.late(10)}}
  well(20)
  assert.ok(line.rate>LEAST_RATE*3)
  // Near where it was too much it goes by small steps, and yet past it at last.
  const near=line.rate;well(1)
  assert.ok(line.rate<near*1.06)
  well(30)
  assert.ok(line.rate>START*2)
})
test('what the game needs goes first, then the voices, the music, and what is laid in ahead',()=>{
  assert.deepEqual([rankOf('/voices/film-a-1.bin'),rankOf('/street/a.webp'),rankOf('/voices/c7-1.bin'),rankOf('/music/a-0.bin'),rankOf('/street/cast-vac.webp'),rankOf('/voices/c8-1.bin',{[AHEAD]:'1'})],[0,0,1,2,2,3])
  const c=clock(),line=createLine({playing:()=>true,now:c.now,later:c.later}),all=[4e5,3e5,2e5,1e5].map(size=>({out:new Out(),size})),ended=[]
  for(const [k,{out,size}] of [...all.entries()].reverse())line.send(out,Buffer.alloc(size),true,k)
  for(let t=0;t<4000;t+=50){c.run(50);for(const [k,{out}] of all.entries())if(out.ended&&!ended.includes(k))ended.push(k)}
  assert.deepEqual(ended,[0,1,2,3],'the largest first, and the least last')
})
// As it was measured with five over the internet: 70 files of music went
// before one player's voices, which took a minute and a half.
test('four friends have their voices within fifteen seconds, whatever music comes in meanwhile, and one loads the game',()=>{
  for(const joins of [false,true]){
    const c=clock(),line=createLine({playing:()=>true,now:c.now,later:c.later}),voices=[0,1,2,3].map(()=>new Out()),music=[]
    // What the home's line bears: words are late when more than that goes out.
    const bears=15e5
    for(const o of voices)line.send(o,Buffer.alloc(125e4),true,1)
    let t=0
    for(;t<40000&&voices.some(o=>!o.ended);t+=250){
      if(t%1000===0){line.late(line.rate>bears?300:5);for(let k=0;k<2;k++){const o=new Out();music.push(o);line.send(o,Buffer.alloc(4e5),true,2)}}
      if(joins)line.send(new Out(),Buffer.alloc(1e5),true,0)
      c.run(250)
    }
    assert.ok(t<=(joins?20000:15000),joins+' '+t)
    // And the music, asked for over twenty seconds ahead, is there in time.
    assert.ok(t<20500);c.run(20500-t);assert.ok(music[0].ended&&music[1].ended,'music '+joins)
  }
})
test('five megabytes of voices are over in fifteen seconds on a line that was slow, if the line bears it, and not at the cost of the words if not',()=>{
  for(const wide of [true,false]){
    const c=clock(),line=createLine({playing:()=>true,now:c.now,later:c.later}),game=new Out(),all=[0,1,2,3].map(()=>new Out())
    line.send(game,Buffer.alloc(4e7),true,3)
    // The line has borne much before the words came late, or too little.
    if(wide)for(let k=0;k<30;k++){c.run(300);line.late(5)}
    else{line.late(400);for(let k=0;k<30;k++){c.run(300);line.late(5)};for(let k=0;k<3;k++)line.late(400)}
    for(let k=0;k<20;k++)line.late(400)
    assert.equal(line.rate,LEAST_RATE)
    for(const o of all)line.send(o,Buffer.alloc(12e5),true,1)
    let t=0;while(all.some(o=>!o.ended)&&t<60000){c.run(500);t+=500}
    if(wide)assert.ok(t<=15000,t)
    assert.ok(48e5/t<=1.1*NEED/1000,'no more than NEED')
    // And then it is slow again.
    game.got=0;c.run(4000)
    assert.ok(game.got<=5*LEAST_RATE,game.got)
  }
  // Where the words came late at the very beginning: three quarters of that.
  const c=clock(),line=createLine({playing:()=>true,now:c.now,later:c.later}),o=new Out()
  line.send(new Out(),Buffer.alloc(4e7),true,3);c.run(100)
  for(let k=0;k<20;k++)line.late(400)
  line.send(o,Buffer.alloc(9e6),true,1);c.run(4000)
  assert.ok(o.got<=.8*START*4&&o.got>LEAST_RATE*6,o.got)
})
test('none goes without for ten seconds, whatever its rank and whoever is before it',()=>{
  const c=clock(),line=createLine({playing:()=>true,now:c.now,later:c.later}),low=Array.from({length:40},()=>new Out()),last=low.map(()=>0),had=low.map(()=>0)
  for(const o of low){let told=0;o.flushHeaders=()=>told++;line.send(o,Buffer.alloc(2e6),true,3);assert.equal(told,1)}
  line.send(new Out(),Buffer.alloc(1e8),true,0);line.send(new Out(),Buffer.alloc(1e8),true,1)
  // And on the slowest line there is.
  for(let t=0;t<120000;t+=250){
    if(t%1000===0)line.late(400)
    c.run(250)
    for(const [k,o] of low.entries()){if(o.got>had[k]){had[k]=o.got;last[k]=t}assert.ok(t-last[k]<10000,k+' at '+t)}
  }
  // It is a sip and no more: the others have nearly all of it.
  assert.ok(low.reduce((n,o)=>n+o.got,0)<.2*120*LEAST_RATE)
})
test('what was not used does not grow, and after a rest the files begin slowly again',()=>{
  const c=clock(),line=createLine({playing:()=>true,now:c.now,later:c.later}),a=new Out(),b=new Out()
  // A quiet minute, every word in time: it says nothing of the line.
  for(let k=0;k<60;k++){c.run(1000);line.late(5)}
  assert.equal(line.rate,START)
  line.send(a,Buffer.alloc(2e7),true)
  for(let k=0;k<14;k++){c.run(1000);line.late(5)}
  assert.ok(line.rate>START*2&&!a.ended)
  c.run(60000);assert.ok(a.ended)
  line.send(b,Buffer.alloc(5e6),true)
  c.run(1000)
  assert.ok(b.got<1.2*START,b.got)
})
test('it is the home\'s line if all are late, and one\'s own if he alone is',()=>{
  const told=[],line={late:ms=>told.push(ms)},c={t:0}
  let tick
  const conn=delay=>({far:true,delay,ping(){this.sent=c.t}}),a=conn(50),b=conn(200),near={far:false,ping(){throw Error('asked')}}
  const seats=[{conn:near},{conn:a},{conn:b},null,{conn:conn(1),idle:true}],rooms=new Map([['A',{begun:true,seats}]])
  giveWay(line,{rooms},{now:()=>c.t,every:(fn,ms)=>{if(ms===1000)tick=fn}})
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
// A home's line behind a tunnel: it takes in four megabytes before it says that it
// is full, and lets out `bears` bytes a second, first come first served; the files,
// the signs and the words of the game, all in one queue. Then `way` ms there and back.
function home({bears,way=80,friends=4,asked=true,files=8,size=1e6,begins=Infinity,voices=0,again=false}){
  const c=clock(),queue=[],timers=[],words=[],loads=[]
  let held=0,free=0
  const put=(n,then)=>{held+=n;free=Math.max(free,c.t)+1000*n/bears;const at=free;queue.push([at,n,then])}
  const step=()=>{while(queue.length&&queue[0][0]<=c.t){const [at,n,then]=queue.shift();held-=n;then?.(at)}if(held<2e6)for(const o of full.splice(0))o.emit('drain')}
  const full=[]
  class Far extends Out{
    constructor(done){super();this.done=done}
    write(b){super.write(b);put(b.length);if(held>4e6)full.push(this);return held<=4e6}
    end(b){super.end(b);put(1,at=>this.done?.(at))}
  }
  const line=createLine({now:c.now,later:c.later})
  const conn=()=>({far:true,ping(note=''){put(note.length+2,at=>c.due.push([at+way,()=>this.onPong?.(Buffer.from(note))]))}})
  // `again`: the room has begun long ago, and its pages load the next chapter.
  const room={begun:again,seats:[{conn:{far:false}},...Array.from({length:friends},()=>({conn:conn(),idle:again}))]}
  giveWay(line,{rooms:new Map([['A',room]])},{now:c.now,every:(fn,ms)=>{if(ms===1000||asked)timers.push([ms,fn])}})
  let left=friends*files
  for(let k=0;k<friends;k++){
    // As a browser does: so many at a time, and the next when one is over.
    let n=0;const next=()=>{if(n++<files)line.send(new Far(at=>{loads.push(at);left--;next()}),Buffer.alloc(size),true)}
    for(let i=0;i<4;i++)next()
  }
  for(let t=0;t<120000&&(left||t<begins+30000);t+=20){
    if(t===begins){room.begun=true;for(const s of room.seats)s.idle=false;for(let k=0;k<friends&&voices;k++)line.send(new Far(),Buffer.alloc(voices),true,1)}
    for(const [ms,fn] of timers)if(t%ms===0)fn()
    if(t>=begins&&t%100===0){const at=c.t;put(700,out=>words.push([at-begins,out-at]))}
    c.run(20);step()
    if(begins===Infinity&&!left)break
  }
  return {line,words,last:Math.max(...loads),worst:(from,to)=>Math.max(...words.filter(w=>w[0]>=from&&w[0]<to).map(w=>w[1]))}
}
test('while the room waits the line is full and no fuller: the load takes no longer, and the first word of the game is in time',()=>{
  for(const bears of [25e4,1e6,3e6])for(const way of [40,250]){
    const all={bears,way,files:4,size:bears*2.5},old=home({...all,asked:false}),now=home(all),name=bears+' '+way
    assert.ok(now.last<old.last*1.03,'load '+name+': '+now.last+' against '+old.last)
    // It begins in the midst of the loading, and the voices of the chapter are asked for as well.
    const begins=20000,was=home({...all,asked:false,begins,voices:1e6}),is=home({...all,begins,voices:1e6})
    assert.ok(was.worst(0,2000)>800,'before '+name+': '+was.worst(0,2000))
    assert.ok(is.worst(0,2000)<600,'first words '+name+': '+is.worst(0,2000)+' against '+was.worst(0,2000))
    const later=home({...all,begins,voices:1e6,again:true})
    assert.ok(later.worst(0,2000)<600,'at the next chapter '+name+': '+later.worst(0,2000))
    assert.ok(is.worst(3000,30000)<600,'then '+name+': '+is.worst(3000,30000)+' against '+was.worst(3000,30000))
  }
})
test('one whose socket is dead does not stop the others\' files, nor does an empty room',()=>{
  const c=clock(),timers=[],line=createLine({now:c.now,later:c.later}),rooms=new Map([['A',{begun:false,seats:[{conn:{far:true,ping(){}}}]}]])
  giveWay(line,{rooms},{now:c.now,every:(fn,ms)=>timers.push([ms,fn])})
  const pass=ms=>{for(let k=0;k<ms;k+=100){for(const [m,fn] of timers)if(c.t%m===0)fn();c.run(100)}}
  const a=new Out(),b=new Out(false)
  // Something waits, so the dead one is asked; then a friend's file.
  line.send(b,Buffer.alloc(1e5),true);pass(200)
  line.send(a,Buffer.alloc(3e6),true);pass(11000)
  assert.ok(a.got>LEAST_RATE*10,a.got)
  pass(12000);assert.ok(a.ended,'after twenty seconds he is not asked any more')
  rooms.clear();const d=new Out();line.send(d,Buffer.alloc(3e6),true);pass(200);assert.ok(d.ended)
})
test('a sign comes back with what was written on it',async t=>{
  const {createServer}=await import('node:http'),{upgrade}=await import('../tools/crowd/socket.mjs'),server=createServer()
  const back=new Promise(done=>server.on('upgrade',(req,socket)=>{const conn=upgrade(req,socket);conn.onPong=note=>done(String(note));conn.ping('12.5 1048576')}))
  await new Promise(done=>server.listen(0,'127.0.0.1',done))
  const page=new WebSocket('ws://127.0.0.1:'+server.address().port)
  t.after(()=>{page.close();server.close();server.closeAllConnections()})
  assert.equal(await back,'12.5 1048576')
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
