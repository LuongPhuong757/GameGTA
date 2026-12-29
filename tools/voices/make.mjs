// The voices of the game, made beforehand. `bash tools/voices/make.sh` does all
// of it: this file says what is still to be made (`plan`), and packs what is
// done (`pack`). Only lines that are new, or whose words, voice, mood or recipe
// are not those of data/voices/made.json, are made; the rest are kept as they are.
//   node tools/voices/make.mjs plan [round]   → out/voices/todo.json
//   node tools/voices/make.mjs pack           → data/voices, src/soldier/speech-table.js
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {collect,recipeOf} from './lines.mjs'
import {spoken,syllables} from './spoken.mjs'

const at = path => fileURLToPath(new URL('../../'+path,import.meta.url))
const OUT = at('out/voices'), RAW = OUT+'/raw', DATA = at('data/voices'), MADE = DATA+'/made.json', TABLE = at('src/soldier/speech-table.js')
const RATE = 48000
// So many takes of one piece at most, till one of them is good.
const TAKES = 5
const hash = (...of) => createHash('sha256').update(JSON.stringify(of)).digest('hex').slice(0,14)
const json = path => existsSync(path) ? JSON.parse(readFileSync(path,'utf8')) : null

// ---- was it said as it is written? --------------------------------------------
// Sounds that half the country does not tell apart, and spellings of one sound.
const plain = s => s.toLowerCase().normalize('NFC').replace(/^(gi|d|r|v)(?=\p{L})/u,'z').replace(/^x/,'s').replace(/^tr/,'ch').replace(/^qu/,'kw').replace(/^(c|q)/,'k').replace(/^ngh/,'ng').replace(/^gh/,'g').replace(/y/g,'i').replace(/ý/g,'í').replace(/ỳ/g,'ì').replace(/ỷ|ỉ|ỹ|ĩ/g,'ĩ').replace(/ủ/g,'ũ').replace(/ả/g,'ã').replace(/ẻ/g,'ẽ').replace(/ỏ/g,'õ').replace(/ể/g,'ễ').replace(/ổ/g,'ỗ').replace(/ở/g,'ỡ').replace(/ử/g,'ữ').replace(/ẩ/g,'ẫ').replace(/ẳ/g,'ẵ')
const bare = s => s.normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d')
const split = s => (s.replace(/\[[^\]]*\]/g,' ').match(/[\p{L}\p{M}]+/gu) ?? []).map(plain)
// → how much of it was heard otherwise, 0 to 1; a wrong tone counts for less.
export function wrong(text, heard) {
  // A sigh is heard as a word: it does not count.
  const a = split(text), sigh = /^\[/.test(text) ? 1 : 0, b = split(spoken(heard.replace(/…|\.\.\./g,',').replace(/cano/gi,'ca nô').replace(/(\d) ?km\b/g,'$1 cây số')).join(' ')).slice(sigh), row = b.map((_,k) => k+1); let last = b.length
  a.forEach((w,i) => { let diag = i, left = i+1; b.forEach((v,k) => { const up = row[k], same = w === v ? 0 : bare(w) === bare(v) ? .35 : 1; const now = Math.min(diag+same,up+1,left+1); diag = up; left = row[k] = now }); last = b.length ? row.at(-1) : i+1 })
  return last/Math.max(1,a.length)
}

/* A take: how good it is (0 is best), and what is wrong with it. */
function judge(id, take, text) {
  const base = RAW+'/'+id+'-'+take, facts = json(base+'.json')
  if (!facts) return null
  const n = syllables(text), faults = []; let bad = 0
  if (facts.bad) return {take,bad:9,faults:['câm'],facts}
  const pace = n/facts.voiced
  // One word alone takes longer than one among others.
  if (pace > 9.5 || pace < (n < 4 ? 1 : 2.6)) { faults.push(`nhịp ${pace.toFixed(1)} âm tiết/giây`); bad += .4 }
  if (facts.gap > 1.1) { faults.push('lặng giữa câu '+facts.gap+' s'); bad += .3 }
  if (facts.flat > .02) { faults.push('méo tiếng'); bad += .4 }
  if (existsSync(base+'.txt')) {
    const heard = readFileSync(base+'.txt','utf8').trim(), w = wrong(text,heard); bad += w
    // Of a word or two the listener is no good judge.
    if (w > (n < 4 ? .5 : .18)) faults.push('nghe thành "'+heard+'"')
    return {take,bad,faults,facts,heard}
  }
  return {take,bad:bad+.05,faults,facts}
}
function pieceOf(line, text) { const {heat} = recipeOf(line.who,line.mood); return hash(line.voice,text,heat) }
function takesOf(id, text) { const out = []; for (let k = 0; k < TAKES; k++) { const j = judge(id,k,text); if (j) out.push(j) } return out }
// The best of them: the cleanest, or of the clean ones the liveliest.
function best(takes, pick) {
  const by = [...takes].sort((a,b) => a.bad-b.bad)
  if (!pick) return by[0]
  const clean = by.filter(t => t.bad <= by[0].bad+.08)
  return clean.sort((a,b) => b.facts.top-a.facts.top)[0]
}
const finish = 3
// All that makes it sound as it does. `finish`: up by one if this file does it otherwise.
const sigOf = line => { const {after:_,...r} = recipeOf(line.who,line.mood); return hash(line.voice,line.say,r,line.cut ?? 0,line.there,finish) }

// ---- what is still to be said ----------------------------------------------------
async function plan(round) {
  mkdirSync(RAW,{recursive:true})
  const {lines,odd} = await collect(), made = json(MADE) ?? {}, todo = new Map(); let old = 0
  if (odd.length) console.warn('Not known who says it:',odd)
  for (const line of lines) {
    if (made[line.key]?.sig === sigOf(line)) { old++; continue }
    const {heat,pick = 1} = recipeOf(line.who,line.mood)
    for (const text of line.say) {
      const id = pieceOf(line,text), takes = takesOf(id,text), good = takes.some(t => !t.faults.length)
      const want = takes.length < pick ? pick : good || takes.length >= Math.min(TAKES,round+1) ? 0 : takes.length+1
      for (let k = takes.length; k < want; k++) todo.set(id+'-'+k,{id,take:k,voice:line.voice,text,heat})
    }
  }
  writeFileSync(OUT+'/todo.json',JSON.stringify([...todo.values()]))
  console.log(`${lines.length} lines, ${old} as they were; takes to be made: ${todo.size}`)
}

// ---- from the takes to the packs ---------------------------------------------------
function run(name, args, input) { const r = spawnSync(name,args,{input,maxBuffer:1<<28}); if (r.status !== 0) throw Error(name+' '+args.join(' ')+'\n'+r.stderr); return r.stdout }
const encoder = () => /aac_at/.test(run('ffmpeg',['-hide_banner','-encoders']).toString()) ? ['-c:a','aac_at'] : ['-c:a','aac']
let coder
/* → {clip: the small file, long: its seconds, doubts} */
function finished(line) {
  const r = recipeOf(line.who,line.mood), doubts = [], args = [], chain = [], ratio = 2**(r.pitch/12); let raw = 0
  line.say.forEach((text,k) => {
    const id = pieceOf(line,text), take = best(takesOf(id,text),r.pick > 1)
    if (!take) throw Error('Not said yet: '+line.who+': '+text)
    if (take.faults.length) doubts.push(...take.faults)
    const cut = k === line.say.length-1 && line.cut || 0, long = take.facts.long-cut
    args.push('-i',RAW+'/'+id+'-'+take.take+'.flac')
    raw += long
    // Pitch by playing it faster, and the pace put right after it.
    chain.push(`[${k}]${cut ? `atrim=end=${long},afade=t=out:st=${(long-.006).toFixed(3)}:d=0.006,` : ''}asetrate=${Math.round(RATE*ratio)},aresample=${RATE},atempo=${(r.tempo/ratio).toFixed(4)}${k < line.say.length-1 ? `,apad=pad_dur=${r.rest}` : ''}[p${k}]`)
  })
  const n = line.say.length, wave = run('ffmpeg',['-loglevel','error',...args,'-filter_complex',chain.join(';')+`;${line.say.map((_,k) => `[p${k}]`).join('')}concat=n=${n}:v=0:a=1,highpass=f=70,volume=${r.gain}dB,alimiter=limit=0.9:level=0`,'-ac','1','-f','s16le','-ar','48000','-'])
  const long = wave.length/2/RATE, due = raw/r.tempo+(n-1)*r.rest
  // Every clip against its pieces: a join that has lost one does not pass.
  if (Math.abs(long-due) > .06+.02*due) throw Error(`${line.who}: ${line.text}: ${long.toFixed(2)} s long, and should be ${due.toFixed(2)}`)
  // The radio lets nothing through above 4 kHz: the others get what it saves.
  const clip = run('ffmpeg',['-loglevel','error','-f','s16le','-ar','48000','-ac','1','-i','-',...(line.there ? ['-ar','24000','-b:a','32k'] : ['-ar','16000','-b:a','24k']),...coder ??= encoder(),'-f','adts','-'],wave)
  return {clip,long,doubts}
}
export function readClips(dir = DATA) {
  const clips = new Map()
  for (const f of existsSync(dir) ? readdirSync(dir) : []) if (f.endsWith('.bin') && !f.startsWith('nhac-')) {
    const b = readFileSync(dir+'/'+f), size = b.readUInt32LE(0), list = JSON.parse(b.subarray(4,4+size))
    for (const [key,[from,n]] of Object.entries(list)) clips.set(key,Buffer.from(b.subarray(4+size+from,4+size+from+n)))
  }
  return clips
}
async function pack() {
  const {lines} = await collect(), made = json(MADE) ?? {}, had = readClips(), clips = new Map(), next = {}, packs = {}; let fresh = 0
  for (const line of lines) {
    const {key} = line, sig = sigOf(line), old = made[key], {after} = recipeOf(line.who,line.mood)
    if (old?.sig === sig && had.has(key)) { clips.set(key,had.get(key)); next[key] = {...old,mood:line.mood,after} }
    else {
      const {clip,long,doubts} = finished(line)
      clips.set(key,clip); fresh++
      next[key] = {sig,who:line.who,text:line.text,voice:line.voice,mood:line.mood,long:+long.toFixed(2),after,...line.there && {there:1},...doubts.length && {doubts}}
      if (fresh%100 === 0) console.log(fresh,'made')
    }
    // Said in several chapters: in a pack of its own that all of them fetch.
    const name = line.chapters.length > 1 ? 'all' : line.chapters[0] ? 'c'+line.chapters[0] : 'film'
    ;(packs[name] ??= []).push(line)
  }
  mkdirSync(DATA,{recursive:true})
  for (const f of readdirSync(DATA)) if (f.endsWith('.bin') && !f.startsWith('nhac-')) rmSync(DATA+'/'+f)
  const table = [], sizes = []
  for (const name of Object.keys(packs).sort((a,b) => a.localeCompare(b,'en',{numeric:true}))) {
    let from = 0; const list = {}, all = []
    for (const {key} of packs[name]) { const c = clips.get(key); list[key] = [from,c.length]; from += c.length; all.push(c) }
    const head = Buffer.from(JSON.stringify(list)), size = Buffer.alloc(4); size.writeUInt32LE(head.length)
    const body = Buffer.concat([size,head,...all]), file = name+'-'+createHash('sha256').update(body).digest('hex').slice(0,10)+'.bin'
    writeFileSync(DATA+'/'+file,body); sizes.push([name,packs[name].length,body.length])
    // Below 0: he stands there, and is not heard by radio.
    table.push(`  '${name}':{file:'${file}',lines:{${packs[name].map(({key,there}) => `'${key}':${(there ? -1 : 1)*Math.round((next[key].long+next[key].after)*100)}`).join(',')}}}`)
  }
  writeFileSync(TABLE,`// Written by tools/voices/make.mjs; not by hand. How long every spoken line\n// takes, in hundredths of a second with the silence it leaves behind it, by its\n// key (speech.js), and in which pack it lies. Below 0: said by one who stands there.\nexport const PACKS = {\n${table.join(',\n')}\n}\n`)
  writeFileSync(MADE,'{\n'+Object.entries(next).map(([k,v]) => JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n')
  for (const [name,n,bytes] of sizes) console.log(`${name}: ${n} lines, ${(bytes/1e6).toFixed(2)} MB`)
  const doubtful = Object.values(next).filter(l => l.doubts)
  console.log(`${lines.length} lines (${fresh} made now), ${(Object.values(next).reduce((n,l) => n+l.long,0)/60).toFixed(1)} minutes, ${(sizes.reduce((n,s) => n+s[2],0)/1e6).toFixed(1)} MB. To be listened to: ${doubtful.length}`)
  for (const l of doubtful) console.log(`  ${l.who}: ${l.text}  [${l.doubts.join('; ')}]`)
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await ({plan:() => plan(Number(process.argv[3] ?? 0)),pack}[process.argv[2]] ?? (() => { throw Error('plan or pack') }))()
