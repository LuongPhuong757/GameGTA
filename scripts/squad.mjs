// The rooms of those who play together (src/squad/room.js) on a server of
// one's own: /squad for the pages' sockets, and /squad/where for the
// addresses at which others on the same network find this computer. All that
// is said stays between the pages; nothing is kept.
import {networkInterfaces} from 'node:os'
import {createRooms,LONGEST} from '../src/squad/room.js'
import {upgrade} from '../tools/crowd/socket.mjs'
import {abroad} from './shelf.mjs'

// This computer's own addresses on its networks, a home's first.
export function addresses(nets=networkInterfaces()){
  const rank=a=>a.startsWith('192.168.')?0:a.startsWith('10.')?1:/^172\.(1[6-9]|2\d|3[01])\./.test(a)?2:3
  return Object.values(nets).flat().filter(n=>n&&n.family==='IPv4'&&!n.internal).map(n=>n.address)
    .filter(a=>rank(a)<3).sort((a,b)=>rank(a)-rank(b))
}
// `open`: whether the others can reach it, and not this computer alone.
// Such a page also asks for its scene blocks in plain (src/delivery.js).
// `online`: how the way in from outside stands (online.mjs), if one is opened.
export const where=(port,open,online=null)=>(request,assets)=>{
  const {pathname}=new URL(request.url)
  if(pathname==='/squad/where')return Response.json({urls:open?addresses().map(a=>'http://'+a+':'+port+'/'):[],...online&&{online:online()}},{headers:{'Cache-Control':'no-store'}})
  return open&&request.method==='GET'&&/^\/scene\/[0-9a-f]{16}-\d+$/.test(pathname)?assets.fetch(request):null
}

// `most`: how many rooms at a time.
export function attach(server,{most}={}){
  const rooms=createRooms({most})
  server.on('upgrade',(req,socket)=>{
    socket.on('error',()=>{})
    const url=new URL(req.url,'http://x')
    let host=null
    try{host=req.headers.origin&&new URL(req.headers.origin).host}catch{}
    // Only this server's own pages.
    if(url.pathname!=='/squad'||host!==req.headers.host){
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
      return
    }
    const conn=upgrade(req,socket,{most:LONGEST,backlog:1024*1024})
    if(!conn)return
    conn.far=abroad(req)
    const ask=Object.fromEntries(['code','key','mode'].map(k=>[k,url.searchParams.get(k)??'']))
    const seat=rooms.join(conn,ask,Date.now())
    if(!seat)return
    conn.onMessage=bytes=>seat.receive(bytes,Date.now())
    conn.onClose=()=>seat.leave(Date.now())
  })
  setInterval(()=>rooms.tend(Date.now()),1000).unref()
  if(server.line)giveWay(server.line,rooms)
  return rooms
}

// While a room plays, the files give way to what its pages say to each other
// (shelf.mjs, createLine). Every second each page over the internet that plays is
// asked for a sign, which its browser gives by itself. What the least delayed
// of them waits longer than at his best is the home's own line, for all come by
// it; the others may be on a poor line of their own.
//
// While they wait and load, every page is asked ten times a second, and behind every
// small part of the files (line.ask), as long as files wait: by that the line knows
// how much of them has arrived (shelf.mjs, heard).
const SILENT=10e3,DEAF=20e3
export function giveWay(line,{rooms},{now=()=>performance.now(),every=(fn,ms)=>setInterval(fn,ms).unref()}={}){
  // Not one who has been silent for long: he is gone, though his line does not know it.
  const gone=c=>!!c.way?.asked&&now()-c.way.asked>SILENT
  const players=()=>[...rooms.values()].filter(r=>r.begun).flatMap(r=>r.seats).filter(s=>s?.conn?.far&&!s.idle&&!gone(s.conn)).map(s=>s.conn)
  line.playing=()=>players().length>0
  const wayOf=c=>{
    c.onPong??=note=>{
      const w=c.way,t=now()
      if(note?.length){
        const [asked,mark]=String(note).split(' ').map(Number)
        w.dumb=0
        w.best=Math.min(w.best,t-asked)
        return line.heard(mark,t-asked)
      }
      if(!w.asked)return
      w.took=t-w.asked;w.asked=0;w.best=Math.min(w.best*1.01,w.took)
    }
    // `dumb`: since when he has not answered while files waited; `quick`: when last asked so.
    return c.way??={asked:0,best:Infinity,took:null,dumb:0,quick:-Infinity}
  }
  line.ask=()=>{
    const t=now()
    let any=false
    for(const s of [...rooms.values()].flatMap(r=>r.seats)){
      const c=s?.conn
      if(!c?.far)continue
      const w=wayOf(c)
      // He was not asked for a while: that is no silence.
      if(t-w.quick>2000)w.dumb=0
      const deaf=w.dumb&&t-w.dumb>DEAF
      any||=!deaf
      if(deaf&&t-w.quick<1000)continue
      w.dumb||=t
      w.quick=t
      c.ping(t+' '+line.mark())
    }
    return any
  }
  every(()=>{
    if(!line.waiting||line.playing())return
    if(!line.ask())line.alone()
    line.again()
  },100)
  every(()=>{
    let least=Infinity
    for(const c of players()){
      const w=wayOf(c)
      // One whose answers never came tells nothing.
      if(w.took!==null)least=Math.min(least,Math.max(w.took,w.asked?now()-w.asked:0)-w.best)
      if(!w.asked){w.asked=now();c.ping()}
    }
    if(least<Infinity)line.late(least)
  },1000)
}
