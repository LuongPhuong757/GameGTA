// Serve a build from out/ through the same Worker handler as the deployment.
// node scripts/serve.mjs [--build build|test|capture|edge] [--port 4173] [--board] [--lan] [--rooms n]
// --lan lets others on the same wifi in, to play together (scripts/squad.mjs);
// --rooms: how many rooms of five at a time, 1 for one's own friends alone.
// --board adds a leaderboard and play counts kept in memory until the server stops.
import {once} from 'node:events'
import {createServer} from 'node:http'
import {access} from 'node:fs/promises'
import {extname} from 'node:path'
import {parseArgs} from 'node:util'
import worker from '../worker/index.js'
import {addresses,attach,where} from './squad.mjs'
import {abroad,createLine,createShelf,rankOf,same} from './shelf.mjs'

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
  '.woff2':'font/woff2','.woff':'font/woff','.mp3':'audio/mpeg','.ico':'image/x-icon','.png':'image/png',
  '.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.webmanifest':'application/manifest+json'}

const OWN='x-own-file'
// 'bytes=a-b' of `long` bytes: [first, last], or null for all of it.
export function partOf(asked,long){
  const [,a,b]=/^bytes=(\d*)-(\d*)$/.exec(asked??'')??[]
  if(!a&&!b)return null
  const from=a?+a:Math.max(0,long-b),to=a&&b?Math.min(+b,long-1):long-1
  return from<=to&&from<long?[from,to]:null
}

// `route(request, assets)`, if given, may answer a request before the Worker does,
// with a Response, or leave it to the Worker with nothing.
export async function serve(build,port,host='127.0.0.1',bindings={},route=null){
  const home=new URL('../out/'+build+'/',import.meta.url)
  await access(new URL('index.html',home))
  const shelf=createShelf(home),line=createLine()
  const ASSETS={
    async fetch(input){
      const {pathname}=new URL(input.url||input)
      // Like the asset host, serve page.html for /page.
      const name=pathname==='/'?'index.html':'.'+pathname+(/^\/[\w-]+$/.test(pathname)?'.html':'')
      const file=new URL(name,home)
      if(!file.href.startsWith(home.href))return new Response(null,{status:404})
      try{
        const {bytes}=await shelf.take(name)
        const type=types[extname(file.pathname)]||'application/octet-stream'
        // Under what name it lies here, for the answer below.
        return new Response(bytes,{headers:{'Content-Type':type,[OWN]:encodeURIComponent(name)}})
      }catch{return new Response(null,{status:404})}
    }
  }

  const server=createServer(async(req,res)=>{
    try{
      const host=req.headers.host
      const protocol=/^(localhost|127\.0\.0\.1)(:|$)/.test(host)?'http':'https'
      const headers={}
      for(const key of ['origin','content-length','content-type'])if(req.headers[key])headers[key]=req.headers[key]
      const init={method:req.method,headers}
      if(req.method==='POST'&&Number(headers['content-length'])<=4096){
        const chunks=[]
        for await(const part of req)chunks.push(part)
        init.body=Buffer.concat(chunks)
      }
      const request=new Request(protocol+'://'+host+req.url,init)
      const result=await route?.(request,ASSETS)??await worker.fetch(request,{ASSETS,...bindings})
      const told=Object.fromEntries(result.headers),own=told[OWN]
      delete told[OWN]
      let body=null
      if(own&&result.status===200){
        // One of the build's files, as it lies here: squeezed for who reads
        // that, and not at all for who has it.
        const file=await shelf.best(await shelf.take(decodeURIComponent(own)),req.headers['accept-encoding'])
        Object.assign(told,{ETag:'W/"'+file.mark+'"',Vary:'Accept-Encoding'})
        if(same(req.headers['if-none-match'],file.mark)){
          result.body?.cancel()
          res.writeHead(304,told)
          return void res.end()
        }
        if(file.way)told['Content-Encoding']=file.way
        body=file.bytes
        result.body?.cancel()
        // A part of a film, for who goes to a place in it: Safari plays none without.
        if(told['Content-Type']==='video/mp4'||told['content-type']==='video/mp4'){
          told['Accept-Ranges']='bytes'
          const part=partOf(req.headers.range,body.length)
          if(part){
            told['Content-Range']='bytes '+part[0]+'-'+part[1]+'/'+body.length
            told['Content-Length']=part[1]-part[0]+1
            res.writeHead(206,told)
            if(req.method==='HEAD')return void res.end()
            return void line.send(res,body.subarray(part[0],part[1]+1),abroad(req),rankOf(new URL(req.url,'http://x').pathname,req.headers))
          }
        }
      }else body=Buffer.from(await result.arrayBuffer())
      told['Content-Length']=body.length
      res.writeHead(result.status,told)
      if(req.method==='HEAD')return void res.end()
      line.send(res,body,abroad(req),rankOf(new URL(req.url,'http://x').pathname,req.headers))
    }catch{
      if(!res.headersSent)res.writeHead(400)
      res.end()
    }
  })
  // Longer than a tunnel keeps a line to here that is not in use (cloudflared:
  // 90 s). With Node's own 5 s it now and then sends a request down one that
  // is just being shut, and the page is told 502.
  server.keepAliveTimeout=120e3
  server.headersTimeout=125e3
  server.line=line
  server.listen(port,host)
  await once(server,'listening')
  return server
}

if(import.meta.main){
  const {values:{build,port,board,lan,rooms}}=parseArgs({options:{build:{type:'string',default:'build'},port:{type:'string'},
    board:{type:'boolean'},lan:{type:'boolean'},rooms:{type:'string'}}})
  const host=process.env.HOST||(lan?'0.0.0.0':'127.0.0.1')
  const bindings=board?{PLAY:(await import('../test/d1.mjs')).database().db}:{}
  const door=Number(port||process.env.PORT||4173),open=host==='0.0.0.0'
  const server=await serve(build,door,host,bindings,where(door,open))
  attach(server,{most:rooms?Number(rooms):undefined})
  // The board's scheduled recount, as the Worker config runs it when deployed.
  if(board){
    const recount=()=>worker.scheduled({},bindings,{waitUntil:work=>work.catch(()=>{})})
    recount()
    setInterval(recount,600000).unref()
  }
  console.log('Serving out/'+build+' on http://'+(open?'localhost':host)+':'+server.address().port+'/')
  if(open)for(const a of addresses())console.log('Cùng wifi: http://'+a+':'+door+'/')
}
