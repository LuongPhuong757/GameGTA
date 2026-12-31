// The opening film, sent in the parts a player asks for. The asset host has no
// answer for a part (it sends the whole file, 200), so nobody could go to the
// middle of the film: in a room the second one stood at its first picture, and
// Safari plays no film at all from such a host. So the Worker holds the file,
// under ten megabytes, for as long as it lives, and cuts from it.
const held=new Map()

// What `Range` asks of `size` bytes: [first, last], null for the whole file
// (none asked, or a kind nobody needs), false if there is nothing of it here.
export function rangeOf(header,size){
  const m=/^bytes=(\d*)-(\d*)$/.exec(header?.trim()??'')
  if(!m||!m[1]&&!m[2])return null
  if(!m[1])return +m[2]?[Math.max(0,size-m[2]),size-1]:false
  if(m[2]&&+m[2]<+m[1])return null
  return +m[1]<size?[+m[1],Math.min(m[2]?+m[2]:Infinity,size-1)]:false
}

export async function film(request,env,{source,type,cache}){
  let bytes=held.get(source)
  if(!bytes){
    const whole=await env.ASSETS.fetch(new Request(new URL(source,request.url)))
    if(!whole.ok)return new Response(null,{status:404})
    held.set(source,bytes=new Uint8Array(await whole.arrayBuffer()))
  }
  const size=bytes.length,range=rangeOf(request.headers.get('Range'),size)
  const headers={'Content-Type':type,'Cache-Control':cache,'Accept-Ranges':'bytes'}
  if(range===false)return new Response(null,{status:416,headers:{'Accept-Ranges':'bytes','Content-Range':'bytes */'+size}})
  const [from,to]=range??[0,size-1]
  if(range)headers['Content-Range']='bytes '+from+'-'+to+'/'+size
  headers['Content-Length']=String(to-from+1)
  return new Response(request.method==='HEAD'?null:bytes.subarray(from,to+1),{status:range?206:200,headers})
}
