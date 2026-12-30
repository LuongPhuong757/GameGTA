// The voices of the films (tools/voices) as they go to the page: those of one
// chapter's film to a file. They lie in one pack, of which a page needs a fifth at
// the most, and that before anything else is said: the film is what begins.
// film-<hash>-3.bin is a pack like the others (src/soldier/speech.js, readPack).
// Nothing is coded anew.
import {BETWEEN,BRIDGES,OPENING} from '../src/soldier/film/script.js'
import {filmFile,keyOf,readPack} from '../src/soldier/speech.js'

export const linesOf=n=>[...n===1?OPENING:[],...BETWEEN[n]??[]].flatMap(o=>o.lines??[]).concat(BRIDGES[n]??[])
export function films(file,bytes){
  const {base,list}=readPack(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)),out=[]
  for(const n of new Set([1,...Object.keys(BRIDGES).map(Number)])){
    const mine={},parts=[];let at=0
    for(const key of new Set(linesOf(n).map(([who,text])=>keyOf(who,text)))){
      if(!list[key])continue
      const [from,long]=list[key]
      mine[key]=[at,long];at+=long
      parts.push(bytes.subarray(base+from,base+from+long))
    }
    let head=Buffer.from(JSON.stringify(mine))
    head=Buffer.concat([Buffer.alloc(4),head,Buffer.alloc(-head.length&3,32)])
    head.writeUInt32LE(head.length-4)
    out.push([filmFile(file,n),Buffer.concat([head,...parts])])
  }
  return out
}
