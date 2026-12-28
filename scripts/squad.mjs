// The rooms of those who play together (src/squad/room.js) on a server of
// one's own: /squad for the pages' sockets, and /squad/where for the
// addresses at which others on the same network find this computer. All that
// is said stays between the pages; nothing is kept.
import {networkInterfaces} from 'node:os'
import {createRooms,LONGEST} from '../src/squad/room.js'
import {upgrade} from '../tools/crowd/socket.mjs'

// This computer's own addresses on its networks, a home's first.
export function addresses(nets=networkInterfaces()){
  const rank=a=>a.startsWith('192.168.')?0:a.startsWith('10.')?1:/^172\.(1[6-9]|2\d|3[01])\./.test(a)?2:3
  return Object.values(nets).flat().filter(n=>n&&n.family==='IPv4'&&!n.internal).map(n=>n.address)
    .filter(a=>rank(a)<3).sort((a,b)=>rank(a)-rank(b))
}
// `open`: whether the others can reach it, and not this computer alone.
// Such a page also asks for its scene blocks in plain (src/delivery.js).
export const where=(port,open)=>(request,assets)=>{
  const {pathname}=new URL(request.url)
  if(pathname==='/squad/where')return Response.json({urls:open?addresses().map(a=>'http://'+a+':'+port+'/'):[]},{headers:{'Cache-Control':'no-store'}})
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
    const ask=Object.fromEntries(['code','key','mode'].map(k=>[k,url.searchParams.get(k)??'']))
    const seat=rooms.join(conn,ask,Date.now())
    if(!seat)return
    conn.onMessage=bytes=>seat.receive(bytes,Date.now())
    conn.onClose=()=>seat.leave(Date.now())
  })
  setInterval(()=>rooms.tend(Date.now()),2000).unref()
  return rooms
}
