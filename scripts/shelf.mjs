// The files of a build as one's own server sends them (scripts/serve.mjs): the
// friends load all of it over the room maker's home line, so as few bytes as
// can be, and never in the way of a game that is being played.
//
// - Read from disk once, however many ask for it at a time, and kept.
// - Squeezed: the build leaves each file that gains by it a second time, as
//   out/<build>/_sent/<its hash>.br and .gz (squeeze, below), and whoever can
//   read that gets it. It goes by what is in the file: a stale one is never
//   sent. Not there, the file goes as it is.
// - With a mark (ETag) by what is in it, so that a second visit asks and is
//   told "the same" in place of the whole file.
// - While a room plays, all files together go no faster than its messages
//   allow (createLine).
import {createHash} from 'node:crypto'
import {mkdir,readFile,stat,writeFile} from 'node:fs/promises'
import {promisify} from 'node:util'
import {brotliCompress,constants,gzip} from 'node:zlib'

const SENT='_sent/'
export const hashOf=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,20)

// What may be smaller squeezed. Pictures, sound and type are already.
export const gains=name=>/\.(?:js|css|html|json|bin|webmanifest|ico)$/.test(name)
const LEAST=512

// For the build: `files` as [name, bytes], written beside it. A file that
// hardly gains is left out. Hands back [before, after] in bytes.
export async function squeeze(files,home){
  const br=promisify(brotliCompress),gz=promisify(gzip),sum=[0,0]
  await mkdir(new URL(SENT,home),{recursive:true})
  await Promise.all(files.map(async([name,bytes])=>{
    if(!gains(name)||bytes.length<LEAST)return
    const made=await Promise.all([
      br(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:11,[constants.BROTLI_PARAM_LGWIN]:24,[constants.BROTLI_PARAM_SIZE_HINT]:bytes.length}}),
      gz(bytes,{level:9})])
    if(made[0].length>.97*bytes.length)return
    sum[0]+=bytes.length;sum[1]+=made[0].length
    const at=SENT+hashOf(bytes)
    await Promise.all([writeFile(new URL(at+'.br',home),made[0]),writeFile(new URL(at+'.gz',home),made[1])])
  }))
  return sum
}

// Which of the two a browser reads (Accept-Encoding), the better one first.
// Over plain http, as on a home's wifi, browsers offer gzip alone.
export function reads(accept){
  const no=new Set(),yes=new Set()
  for(const part of String(accept??'').toLowerCase().split(',')){
    const [name,...how]=part.trim().split(';')
    ;(how.some(h=>/^\s*q=0(?:\.0*)?\s*$/.test(h))?no:yes).add(name.trim())
  }
  return ['br','gzip'].filter(n=>yes.has(n)&&!no.has(n))
}

// `home`: the build's folder. `most`: bytes kept.
export function createShelf(home,{most=96e6,read=readFile,look=stat}={}){
  const kept=new Map()
  let held=0
  function drop(key){
    const one=kept.get(key)
    if(one){held-=one.size;kept.delete(key)}
  }
  // Those who ask while it is being read wait for the same reading.
  function once(key,make){
    const had=kept.get(key)
    if(had){kept.delete(key);kept.set(key,had);return had.what}
    const one={size:0,what:null}
    one.what=make().then(what=>{
      one.size=what?.bytes?.length??0
      if(kept.get(key)===one)held+=one.size
      for(const old of kept.keys()){if(held<=most||old===key)break;drop(old)}
      return what
    },error=>{if(kept.get(key)===one)kept.delete(key);throw error})
    kept.set(key,one)
    return one.what
  }
  const names=new Map()
  return {
    get held(){return held},
    // {bytes, mark}, or a failure where there is no such file. One built anew
    // while the server runs is read anew.
    async take(name){
      const at=new URL(name,home),{mtimeMs,size}=await look(at),key=name+' '+mtimeMs+' '+size
      if(names.get(name)!==key){drop(names.get(name));names.set(name,key)}
      return once(key,async()=>{const bytes=await read(at);return {bytes,mark:hashOf(bytes)}})
    },
    // The same for one who reads `accept`: {bytes, mark, way}.
    async best(file,accept){
      for(const way of reads(accept)){
        const at=SENT+file.mark+(way==='br'?'.br':'.gz')
        const squeezed=await once(at,async()=>{try{return {bytes:await read(new URL(at,home))}}catch{return null}})
        if(squeezed)return {...file,bytes:squeezed.bytes,way}
      }
      return {...file,way:null}
    }
  }
}

// Whether the page already has it (If-None-Match).
export const same=(asked,mark)=>String(asked??'').split(',').some(m=>m.trim().replace(/^W\//,'')==='"'+mark+'"')

// ---- the line ------------------------------------------------------------------
// A piece at a time. While a room plays (`playing()`), all files to those who
// come over the internet share one allowance, in bytes a second. It begins at
// START and follows how much longer than usual a word to the players' pages and
// back takes (late(ms), scripts/squad.mjs): by more than SLOW, and the files
// give way at once; not, and they get a little more. Nobody telling, it stays.
// Only what is made use of grows: a line on which nothing went says nothing of how
// much it bears, and after REST ms of that the next files begin at START again, not
// all at once in the middle of a fight.
// By rank (rankOf): what the game cannot go on without, and the voices of the
// film it begins with; the voices of the chapter
// that runs, for their line may be the next; the music that is due and what
// is only prettier (people, the pictures of an end); and last what a page lays in ahead
// (src/soldier/larder.js says so of it). Whoever waits rises by a rank every
// RISE ms, as far as HIGHEST: so a friend who loads the whole game does not
// keep the others without voices, nor, after them, without music. And none, of whatever rank,
// goes without a sip for longer than DRY: what comes through a tunnel is broken off
// (524) when nothing of it has come for 100 seconds. As long as voices wait the rate does not go under
// what brings them within SOON seconds, up to NEED, unless the line has shown
// that it does not bear that: three quarters of where the words came late, and
// less again as long as they still do.
//
// While nobody plays yet, the room waits and the friends load: the line is to be full,
// but no fuller. A tunnel takes in megabytes that it has not yet sent, and when the
// game begins its words would stand behind them. So there is never more on its
// way than the line bears in ROOM ms and there and back. How much has
// arrived the friends' sockets tell: ask() is to send them a sign, mark() is what
// went out before it, heard(mark, took) that it has come back; what came in SPAN ms is what the
// line bears, the most of the last KEPT ms. With no answer for longer than that it goes
// on at LEAST_RATE: it is the line that is full, or he who is gone. alone(): there is nobody to ask, and
// the files go as fast as they are taken. What was found is what the pace of the
// game begins with.
export const PIECE=32768,START=5e5,LEAST_RATE=12e4,MOST_RATE=3e6,SLOW=80,REST=5000,SOON=12,NEED=4e5
export const AHEAD='x-ahead',RISE=3000,HIGHEST=[0,-1,-.5,2],VOICE=1,DRY=8000,SIP=4096
export const ROOM=250,FAR=250,FEW=65536,SPAN=1000,KEPT=5000
export const rankOf=(path,heads={})=>heads[AHEAD]?3:/^\/voices\/(?!film)/.test(path)?VOICE:/^\/(?:music|coda|film)\/|^\/street\/cast-/.test(path)?2:0
export function createLine({playing=()=>false,now=()=>performance.now(),later=setTimeout}={}){
  let rate=START,top=Infinity,full=false,had=0,at=now(),timed=false,was=false,tight=false,used=-Infinity
  let out=0,came=0,marked=0,told=false,asked=0,word=0,near=Infinity,bears=0,proven=0,held=-Infinity,marks=[],speeds=[]
  const waiting=new Set()
  const line={send,ask:null,mark(){const t=now();if(!told||t-asked>SPAN)word=t;told=true;asked=t;marked=out;return out},heard,again:turn,alone(){told=false},get bears(){return proven},get out(){return out-came},playing,get rate(){return rate},get waiting(){return waiting.size},
    // Where it was too much last time it goes on by small steps.
    late(ms){
      // Still, though it is only the voices' least that goes: that is too much as well.
      if(ms>SLOW){const flow=pace(now());if(!full)top=flow;else if(flow>rate)top=Math.min(top,flow);rate=Math.max(LEAST_RATE,rate*.6)}
      else if(tight)rate=Math.min(MOST_RATE,rate*(rate>.75*top?1.05:1.12))
      full=ms>SLOW
      tight=false
    }}
  // What it is just now, with what the voices need.
  function pace(t){
    let left=0,since=t
    for(const o of waiting)if(o.rank===VOICE){left+=o.left;since=Math.min(since,o.since)}
    if(!left)return rate
    return Math.max(rate,Math.min(NEED,.75*top,1000*left/Math.max(1000,SOON*1000-(t-since))))
  }
  function heard(mark,took){
    const t=now()
    word=t
    near=Math.min(near,took)
    came=Math.max(came,mark)
    // Nothing went for a while: it is counted from here.
    if(marks.length&&t-marks.at(-1)[0]>SPAN)marks=[]
    marks.push([t,came])
    while(marks.length>1&&t-marks[1][0]>=SPAN)marks.shift()
    const [since,had]=marks[0]
    if(t-since>=SPAN){
      // Only where more was held back does it say what the line bears; else that
      // it bears as much at the least.
      const speed=1000*(came-had)/(t-since),full=held>=since
      if(full||speed>bears)speeds.push([t,speed,full])
      while(speeds.length>1&&t-speeds[0][0]>KEPT)speeds.shift()
      bears=Math.max(0,...speeds.map(s=>s[1]))
      proven=Math.max(0,...speeds.filter(s=>s[2]).map(s=>s[1]))||proven
    }
    turn()
  }
  // How much may be on its way while nobody plays.
  const most=()=>told?(bears?Math.max(FEW,bears*(ROOM+Math.min(near,FAR))/1000):8*FEW)+Math.max(0,now()-word-SPAN)*LEAST_RATE/1000:Infinity
  function turn(){
    const slow=line.playing(),t=now()
    if(slow&&!was){rate=proven?Math.max(LEAST_RATE,Math.min(START,.75*proven)):START;top=proven||Infinity;full=false;had=0;at=t}
    was=slow
    if(t-used>REST)rate=Math.min(rate,START)
    if(waiting.size)used=t
    const flow=pace(t)
    had=Math.min(Math.max(PIECE,flow*.1),had+flow*(t-at)/1000)
    at=t
    for(;;){
      // Of those that matter alike what is nearly over goes first: a small file
      // is not behind a large one.
      let next=null,sip=false
      let best=Infinity
      for(const o of waiting){
        if(o.full)continue
        if(t-o.last>=DRY){if(!sip||o.last<next.last)next=o;sip=true}
        if(sip)continue
        const rank=Math.max(HIGHEST[o.rank],o.rank-Math.floor((t-o.since)/RISE))
        if(rank<best||rank===best&&o.left<next.left){next=o;best=rank}
      }
      if(!next)return
      const n=Math.min(sip?SIP:PIECE,next.left)
      if(slow&&had<n){
        tight=true
        if(!timed){timed=true;later(()=>{timed=false;turn()},Math.max(5,1000*(n-had)/flow))}
        return
      }
      if(!slow&&!sip&&out-came>=most()){held=t;return}
      had-=slow?n:0
      out+=n
      const from=next.bytes.length-next.left,room=next.res.write(next.bytes.subarray(from,from+n))
      // A sign behind every small part of it, so that word of it comes steadily.
      if(!slow&&told&&out-marked>=Math.max(PIECE,most()/8))line.ask?.()
      next.left-=n
      next.last=t
      if(!next.left){waiting.delete(next);next.res.end()}
      else if(!room)wait(next)
    }
  }
  function wait(o){o.full=true;o.res.once('drain',()=>{o.full=false;turn()})}
  // `far`: over the internet, and not this computer or the same wifi.
  function send(res,bytes,far,rank=0){
    if(!far||!bytes.length)return void res.end(bytes)
    const o={res,bytes,left:bytes.length,full:false,rank,since:now(),last:now()}
    // That it is on its way is told at once, before the first of it.
    res.flushHeaders?.()
    waiting.add(o)
    res.once('close',()=>waiting.delete(o))
    turn()
  }
  return line
}

// Whether a request came over the internet: through a tunnel, which says so,
// or from an address that is not a home's.
export function abroad(req){
  if(['cf-ray','cf-connecting-ip','x-forwarded-for'].some(h=>req.headers[h]))return true
  const a=String(req.socket?.remoteAddress??'').replace(/^::ffff:/,'')
  return !/^(?:127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.|::1$|f[cde])/i.test(a)&&a!==''
}
