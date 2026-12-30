// A piece of music (tools/music/cut.py) as it goes to the page: EACH of its parts to
// a file, half a minute, for most moods are over long before their music is.
// name-0.bin is the head of the whole, with `each` in it, and the first parts;
// name-1.bin the parts after them, and so on (src/soldier/score.js, pieceFile).
// Nothing is coded anew: these are the same bytes.
import {pieceFile} from '../src/soldier/score.js'

export const EACH=4
export function pieces(file,bytes,each=EACH){
  const n=bytes.readUInt32LE(0),list=JSON.parse(bytes.toString('utf8',4,4+n)),data=bytes.subarray(4+n),out=[]
  for(let k=0;k*each<list.parts.length;k++){
    const mine=list.parts.slice(k*each,(k+1)*each),[last,long]=mine.at(-1)
    out.push([pieceFile(file,k),data.subarray(mine[0][0],last+long)])
  }
  let head=Buffer.from(JSON.stringify({...list,each}))
  head=Buffer.concat([Buffer.alloc(4),head,Buffer.alloc(-head.length&3,32)])
  head.writeUInt32LE(head.length-4)
  out[0][1]=Buffer.concat([head,out[0][1]])
  return out
}
