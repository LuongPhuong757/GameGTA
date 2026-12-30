// The game for friends anywhere: npm run online [-- --port 4180] [--build build] [--rooms n]
// Starts the server as `npm run lan` does and opens a quick tunnel of
// Cloudflare's to it, under a chance name and without an account. The waiting
// room shows that address as soon as others can find it, and it is closed with
// this program.
import {spawn,spawnSync} from 'node:child_process'
import {Resolver,resolve4,resolveNs} from 'node:dns/promises'
import {connect} from 'node:net'
import {parseArgs} from 'node:util'
import {serve} from './serve.mjs'
import {attach,where} from './squad.mjs'

// Some names stand one step lower: four-chance-words-here.z1.trycloudflare.com
const NAME=/https:\/\/(?!api\.)[a-z0-9-]+(?:\.[a-z0-9-]+)*\.trycloudflare\.com/
const sleep=ms=>new Promise(done=>setTimeout(done,ms))
export const MISSING=`Máy này chưa có cloudflared, chương trình mở đường ra ngoài.
Cài một lần: brew install cloudflared
Rồi chạy lại: npm run online
(Chơi cùng wifi thì không cần: npm run lan)`

// The name is looked up at the name servers it is kept on. Asked for at one's
// own before it is there, "no such name" would be kept for half an hour.
// Those of z1.trycloudflare.com are kept on others than those of the zone above.
async function lookup(host){
  const names=new Resolver({timeout:4000,tries:2})
  const at=(await Promise.all((await resolveNs(host.slice(host.indexOf('.')+1))).slice(0,2).map(n=>resolve4(n)))).flat()
  names.setServers(at)
  return host=>names.resolve4(host).then(a=>a.length>0,()=>false)
}
const answers=url=>fetch(new URL('favicon.ico',url),{method:'HEAD',signal:AbortSignal.timeout(8000)}).then(r=>r.status<500,()=>false)

// One tunnel to `port`. `now`: {state: opening | open | failed, url, since};
// `say(what, now)`: told each time it changes. The rest is for the tests.
export function createTunnel({port,say=()=>{},run=(...a)=>spawn('cloudflared',a,{stdio:['ignore','ignore','pipe']}),find=lookup,check=answers,wait=sleep,clock=Date.now,patience=16*60e3}){
  let child=null,closed=false,began=clock(),state='opening',url=null
  const tunnel={get now(){return {state,url:state==='open'?url:null,since:Math.round((clock()-began)/1000)}},
    // HTTP/2, one line for all: it gets through where a network lets no UDP out.
    async open(){
      for(let go=0;go<3&&!closed;go++){
        began=clock();state='opening';url=null
        const how=await once()
        if(closed)return
        if(how==='missing'){state='failed';say('missing',tunnel.now);return}
        if(how==='slow')break
        // It ended by itself, open or not: another one, under another name.
        if(state==='open'){go=-1;state='opening';began=clock();say('lost',tunnel.now)}
        if(go<2)await wait(5000)
      }
      if(closed)return
      state='failed';url=null;child?.kill();say('failed',tunnel.now)
    },
    close(){closed=true;child?.kill()}}
  // Till it ends; 'slow': its name has not been found in all that time.
  function once(){
    return new Promise(done=>{
      let said='',over=false
      const end=how=>{if(!over){over=true;done(how)}}
      child=run('tunnel','--no-autoupdate','--protocol','http2','--url','http://127.0.0.1:'+port)
      child.on('error',e=>end(e.code==='ENOENT'?'missing':'ended'))
      child.on('exit',()=>end('ended'))
      child.stderr.on('data',d=>{
        if(url)return
        said=(said+d).slice(-1e5)
        const at=NAME.exec(said)
        if(!at||!/Registered tunnel connection/.test(said))return
        url=at[0]
        say('named',tunnel.now)
        ready(()=>over).then(ok=>{if(over||closed)return;if(!ok)return end('slow');state='open';say('open',tunnel.now)},()=>end('ended'))
      })
    })
  }
  async function ready(gone){
    let found=null
    const host=new URL(url).hostname
    const till=clock()+patience
    while(!gone()&&!closed&&clock()<till){
      found??=await find(host).catch(()=>null)
      if(await found?.(host)&&await check(url))return true
      await wait(10000)
      if(!gone()&&!closed)say('waiting',tunnel.now)
    }
    return false
  }
  return tunnel
}

if(import.meta.main){
  const {values:{build,port,rooms}}=parseArgs({options:{build:{type:'string',default:'build'},port:{type:'string',default:'4180'},rooms:{type:'string'}}})
  const door=Number(port),home='http://localhost:'+door+'/'
  if(spawnSync('cloudflared',['--version']).error?.code==='ENOENT'){console.log(MISSING);process.exit(1)}
  // One that listens on this computer alone would not be in the way, and would
  // get all that comes by the tunnel.
  if(await new Promise(done=>{const c=connect(door,'127.0.0.1',()=>{c.destroy();done(true)});c.on('error',()=>done(false))}))taken()
  let told=0
  const tunnel=createTunnel({port:door,say(what,{url,since}){
    if(what==='missing'){console.log('\n'+MISSING);return stop(1)}
    if(what==='named')console.log('Đường đã có tên, đang đợi mạng ngoài biết tên đó...')
    if(what==='waiting'&&since-told>=60){told=since;console.log(`Vẫn đang đợi, đã ${Math.floor(since/60)} phút...`)}
    if(what==='open')console.log(`\nXONG, bạn bè ở đâu cũng vào được.\n  1. Bạn mở:  ${home}\n  2. Tạo phòng, bấm "Sao chép link" rồi gửi link đó cho bạn bè.\n(Địa chỉ ngoài: ${url}/)\nĐể nguyên cửa sổ này khi chơi. Chơi xong bấm Ctrl+C để đóng đường.\n`)
    if(what==='lost'){told=0;console.log('\nĐường ra ngoài vừa đứt, đang mở đường mới. Bạn bè sẽ cần link mới.')}
    if(what==='failed')console.log('\nChưa mở được đường ra ngoài. Xem lại mạng rồi bấm Ctrl+C và chạy lại npm run online.\nCùng wifi thì vẫn chơi được bình thường.')
  }})
  function taken(){console.log(`Cổng ${door} đang có máy chủ khác chạy (có lẽ là npm run lan). Tắt nó đi rồi chạy lại npm run online.`);process.exit(1)}
  const stop=code=>{tunnel.close();if(!code)console.log('\nĐã đóng đường ra ngoài và tắt máy chủ.');process.exit(code)}
  for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>stop(0))
  try{
    attach(await serve(build,door,'0.0.0.0',{},where(door,true,()=>tunnel.now)),{most:rooms?Number(rooms):undefined})
  }catch(e){
    if(e.code==='EADDRINUSE')taken()
    console.log(e.code==='ENOENT'?'Chưa có bản game để chạy. Chạy trước: npm run build':String(e))
    process.exit(1)
  }
  console.log(`Game đang chạy trên máy này: ${home}\nĐang mở đường ra ngoài, mất khoảng 5 phút. Bạn cứ vào phòng chờ trước, link sẽ tự đổi khi xong.`)
  tunnel.open()
}
