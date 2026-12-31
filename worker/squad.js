// The rooms of those who play the story together (src/squad/room.js), each a
// Durable Object of its own by its four letters, as scripts/squad.mjs has them
// all on a computer of one's own. This file only carries bytes in and out.
//
// Off unless the Worker config binds SQUAD_ROOM (wrangler.jsonc): the page then
// hears that this server has no rooms, and one plays alone.
//
// A room takes time by the clock only while somebody is in it: the last one
// gone, it is kept for as long as his place is, and then nothing runs.
import {createRooms} from '../src/squad/room.js'

const CODE=/^[A-Z2-9]{4}$/,TEND=1000

export async function squad(request,env,url){
  if(!env.SQUAD_ROOM)return new Response(null,{status:404})
  // Where the others find this game: here, from anywhere (src/squad/where.js).
  if(url.pathname==='/squad/where')
    return Response.json({urls:[url.origin+'/'],online:{state:'open',url:url.origin}},{headers:{'Cache-Control':'no-store'}})
  if(url.pathname!=='/squad'||request.headers.get('Upgrade')!=='websocket')return new Response(null,{status:404})
  // Only this game's own pages.
  if(request.headers.get('Origin')!==url.origin)return new Response(null,{status:403})
  const code=url.searchParams.get('code')??''
  if(!CODE.test(code))return shut(1008,'bad')
  return env.SQUAD_ROOM.get(env.SQUAD_ROOM.idFromName(code)).fetch(request)
}

function pair(){
  const [client,server]=Object.values(new WebSocketPair())
  server.accept()
  // Newer runtimes hand binary messages over as Blobs unless asked.
  server.binaryType='arraybuffer'
  return {server,answer:()=>new Response(null,{status:101,webSocket:client})}
}
function shut(code,reason){
  const {server,answer}=pair()
  server.close(code,reason)
  return answer()
}

export class SquadRoom{
  constructor(){
    this.rooms=createRooms({most:1})
    this.timer=null
  }
  async fetch(request){
    const url=new URL(request.url),ask=Object.fromEntries(['code','key','mode'].map(k=>[k,url.searchParams.get(k)??'']))
    const {server,answer}=pair()
    const conn={heard:Date.now(),
      send(bytes){try{server.send(bytes)}catch{return false}},
      close(code,reason){try{server.close(code,reason)}catch{}}}
    const seat=this.rooms.join(conn,ask,Date.now())
    if(!seat)return answer()
    server.addEventListener('message',event=>{
      conn.heard=Date.now()
      if(event.data instanceof ArrayBuffer)seat.receive(new Uint8Array(event.data),conn.heard)
    })
    const gone=()=>{conn.close(1000,'');seat.leave(Date.now())}
    server.addEventListener('close',gone)
    server.addEventListener('error',gone)
    this.timer??=setInterval(()=>this.tend(),TEND)
    return answer()
  }
  tend(){
    this.rooms.tend(Date.now())
    if(this.rooms.rooms.size)return
    clearInterval(this.timer)
    this.timer=null
  }
}
