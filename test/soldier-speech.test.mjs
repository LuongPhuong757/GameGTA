import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {films,linesOf} from '../scripts/films.mjs'
import {ALIAS,OPEN,createSpeech,filmFile,hereOf,keyOf,lengthOf,readPack} from '../src/soldier/speech.js'
import {PACKS} from '../src/soldier/speech-table.js'
import {lasts,span} from '../src/soldier/story/director.js'
import {collect} from '../tools/voices/lines.mjs'
import {CAST,LESS,MOODS,SAME,voiceOf} from '../tools/voices/cast.mjs'
import {number,spoken} from '../tools/voices/spoken.mjs'

const {lines,odd} = await collect(), keys = new Set(lines.map(l => l.key))
const data = new URL('../data/voices/',import.meta.url), src = new URL('../src/soldier/',import.meta.url)

test('What is only there to be read is not said',() => {
  assert.deepEqual(spoken('♪ ♪ ♪'),[])
  assert.deepEqual(spoken('(Cộc. Cộc.)'),[])
  assert.deepEqual(spoken(''),[])
  assert.deepEqual(spoken('(thở dốc) Tới nhanh đi.'),['Tới nhanh đi.'])
  for (const l of lines) for (const s of l.say) assert.doesNotMatch(s,/[()♪\d"“”:;—–]|\.\.|^[^\p{L}\[]/u,l.text)
})
test('Numbers and signs are said as one says them',() => {
  assert.deepEqual([0,5,10,15,21,25,58,101,115,812,1000,2005].map(number),['không','năm','mười','mười lăm','hai mươi mốt','hai mươi lăm','năm mươi tám','một trăm linh một','một trăm mười lăm','tám trăm mười hai','một nghìn','hai nghìn không trăm linh năm'])
  assert.deepEqual(spoken('Chỉ 3,5 giây.'),['Chỉ ba phẩy năm giây.'])
  assert.deepEqual(spoken('Khối TNT ở Chốt B: 8 người.'),['Khối tê en tê ở Chốt bê, tám người.'])
  assert.deepEqual(spoken('Tôi ra rồi... ...Ăn sáng chưa, Vy?'),['Tôi ra rồi.','Ăn sáng chưa, Vy?'])
})
test('Everyone who speaks has a voice, and the five of the user\'s choice are nobody else\'s',() => {
  assert.deepEqual(odd,[])
  for (const l of lines) assert.ok(l.voice,l.who)
  const own = ['Ngọc Huyền','Quốc Tuấn','Thiện Minh','Xuân Vĩnh','Hải Đăng']
  for (const v of own) assert.equal(Object.values(CAST).filter(o => o === v).length,1,v)
  for (const [other,who] of Object.entries(SAME)) assert.equal(voiceOf(other),CAST[who])
  for (const [other,who] of Object.entries(ALIAS)) assert.equal(keyOf(other,'a'),keyOf(who,'a'))
  for (const m of [...Object.values(MOODS),...Object.values(LESS).flatMap(Object.values)]) { assert.ok((m.tempo ?? 1) <= 1.2 && (m.tempo ?? 1) >= .8); assert.ok(Math.abs(m.pitch ?? 0) <= 1.2) }
})
// Whatever is written as ['Somebody','something'] anywhere in the soldier's
// game is a line someone says: nothing may be there that the tool does not see.
test('No line is missed',() => {
  const names = Object.keys({...CAST,...SAME,...ALIAS}).sort((a,b) => b.length-a.length).join('|'), missing = []
  const walk = dir => { for (const f of readdirSync(dir,{withFileTypes:true})) {
    const at = new URL(f.name+(f.isDirectory() ? '/' : ''),dir)
    if (f.isDirectory()) { walk(at); continue }
    if (!f.name.endsWith('.js')) continue
    for (const [,who,,text] of readFileSync(at,'utf8').matchAll(new RegExp(`\\['(${names})',\\s*(['"\`])((?:\\\\.|(?!\\2).)*)\\2`,'g'))) {
      if (text.includes('${') || !spoken(text).length) continue
      if (!keys.has(keyOf(who,text.replace(/\\(.)/g,'$1')))) missing.push(f.name+' '+who+': '+text)
    }
  } }
  walk(src)
  assert.deepEqual(missing,[])
})

// The packs that lie in the game are those of the table.
test('Every line of the table is in its pack, and every pack in the table',() => {
  const files = readdirSync(data).filter(f => f.endsWith('.bin') && !f.startsWith('nhac-')).sort()
  assert.deepEqual(files,Object.values(PACKS).map(p => p.file).sort())
  for (const [name,{file,lines:all}] of Object.entries(PACKS)) {
    const b = readFileSync(new URL(file,data)), {base,list} = readPack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
    assert.deepEqual(Object.keys(list).sort(),Object.keys(all).sort(),name)
    const end = Math.max(...Object.values(list).map(([from,n]) => from+n))
    assert.equal(base+end,b.length,name)
    for (const [key,[from,n]] of Object.entries(list)) {
      assert.equal(b[base+from],0xff,name+' '+key)
      // 16 to 40 kbit/s of what its length says, the silence after it aside.
      const long = Math.abs(all[key])/100
      assert.ok(n > (long-1.2)*1500 && n < long*6000+600,`${name} ${key}: ${n} bytes for ${long} s`)
    }
  }
})
test('A line stands till it is read and said, and one that breaks off ends with its sound',() => {
  assert.equal(lasts('Vy','Không ai nói câu này.',null),span('Không ai nói câu này.'))
  assert.equal(lasts(null,'',{for:3}),3)
  for (const l of lines) {
    const long = lengthOf(l.who,l.text)
    if (!long) continue
    assert.ok(lasts(l.who,l.text,null) >= long)
    if (l.text.endsWith('—')) assert.equal(lasts(l.who,l.text,{for:3.2}),long)
  }
})

// ---- in play ------------------------------------------------------------------
const node = () => ({connect(o) { return o },disconnect() {},gain:{value:1,setTargetAtTime(v) { this.value = v }},frequency:{},Q:{}})
function stage() {
  const bell = {state:'running',currentTime:0,destination:{},started:[],createGain:node,createBiquadFilter:node,
    createBufferSource() { const s = {...node(),to:null,connect(o) { s.to = o; return o },start(at, from) { bell.started.push({s,at,from}) },stop() { s.stopped = true }}; return s },
    decodeAudioData:async b => ({duration:3,size:b.byteLength})}
  const kept = new Map(), asked = []
  const env = {performance:{now:() => bell.currentTime*1000},localStorage:{getItem:k => kept.get(k) ?? null,setItem:(k,v) => kept.set(k,String(v)),removeItem:k => kept.delete(k)}}
  const get = async file => { asked.push(file); const b = readFileSync(new URL(file,data)); return {ok:true,arrayBuffer:async () => b.buffer.slice(b.byteOffset,b.byteOffset+b.length)} }
  return {bell,kept,asked,env,make:more => createSpeech({ctx:() => bell,get,url:f => f,env,...more})}
}
const settle = () => new Promise(done => setTimeout(done,20))
const some = lines.filter(l => lengthOf(l.who,l.text) && l.chapters[0] === 1)
test('A line is fetched with its chapter, decoded in its turn, and cut off by the next',{skip:!some.length},async () => {
  const {bell,asked,make} = stage(), speech = make(), [a,b] = some
  await speech.fetch(['c1','all'])
  const once = asked.length
  assert.ok(speech.say(a.who,a.text) > OPEN)
  assert.ok(speech.busy)
  await settle()
  assert.equal(bell.started.length,1)
  speech.say(b.who,b.text)
  assert.ok(bell.started[0].s.stopped)
  await settle()
  assert.equal(bell.started.length,2)
  bell.started[1].s.onended()
  assert.ok(!speech.busy)
  assert.equal(speech.say('Vy','Không ai nói câu này.'),0)
  assert.equal(asked.length,once)
})
test('A pause holds it, and it goes on from there; off is kept, and says nothing',{skip:!some.length},async () => {
  const {bell,kept,make} = stage(), speech = make(), [a] = some
  speech.say(a.who,a.text)
  await settle(); await settle()
  bell.currentTime = 1; speech.hold(true)
  assert.ok(bell.started[0].s.stopped)
  bell.currentTime = 9; speech.hold(false)
  assert.ok(Math.abs(bell.started[1].from-(1-OPEN-.15)) < .06,String(bell.started[1].from))
  speech.switch(false)
  assert.equal(kept.get('speech'),'off')
  assert.equal(speech.say(a.who,a.text),0)
  assert.ok(!make().on)
  speech.switch(true); speech.louder(9)
  assert.equal(make().volume,1.5)
})
test('Who stands there is not heard by radio',{skip:!some.length},() => {
  for (const l of lines) if (lengthOf(l.who,l.text)) assert.equal(hereOf(l.who,l.text),!!l.there,l.who+': '+l.text)
})
test('The films\' voices go to the page a chapter to a file: every line of its film, the same bytes, and a small part of the whole',() => {
  const {file,lines:all} = PACKS.film, whole = readFileSync(new URL(file,data)), {base,list} = readPack(whole.buffer.slice(whole.byteOffset,whole.byteOffset+whole.length)), left = new Set(Object.keys(all))
  for (const [k,[name,b]] of films(file,whole).entries()) {
    const n = k+1, p = readPack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
    assert.equal(name,filmFile(file,n))
    for (const [who,text] of linesOf(n)) { const key = keyOf(who,text); if (!all[key]) continue
      const [from,long] = p.list[key], [first,same] = list[key]
      assert.equal(long,same)
      assert.ok(b.subarray(p.base+from,p.base+from+long).equals(whole.subarray(base+first,base+first+long)),text)
      left.delete(key) }
    assert.ok(b.length < 2e5,name+' '+b.length)
  }
  // What is left was spoken for a line that is no longer in the story.
  const said = new Set(lines.map(l => keyOf(l.who,l.text)))
  assert.deepEqual([...left].filter(k => said.has(k)),[])
})
test('What is not among this chapter\'s own is had from the whole',async () => {
  const {bell,make} = stage(), {file} = PACKS.film, asked = [], [[who,text]] = linesOf(3), small = new Map(films(file,readFileSync(new URL(file,data))))
  const speech = make({film:1,get:async f => { asked.push(f); const b = small.get(f) ?? readFileSync(new URL(f,data)); return {ok:true,arrayBuffer:async () => b.buffer.slice(b.byteOffset,b.byteOffset+b.length)} }})
  const [mine,his] = linesOf(1)[0]
  assert.ok(speech.say(mine,his) > OPEN); await settle()
  assert.deepEqual(asked,[filmFile(file,1)]); assert.equal(bell.started.length,1)
  assert.ok(speech.say(who,text) > OPEN); await settle()
  assert.deepEqual(asked,[filmFile(file,1),file]); assert.equal(bell.started.length,2)
})
test('A film whose own file is not there, as with the dev server, is not mute: the whole is fetched',async () => {
  const {bell,make} = stage(), {file} = PACKS.film, asked = [], [who,text] = linesOf(1)[0]
  const speech = make({film:1,get:async f => { asked.push(f); if (f !== file) return {ok:false}; const b = readFileSync(new URL(f,data)); return {ok:true,arrayBuffer:async () => b.buffer.slice(b.byteOffset,b.byteOffset+b.length)} }})
  assert.ok(speech.say(who,text) > OPEN); await settle()
  assert.deepEqual(asked,[filmFile(file,1),file]); assert.equal(bell.started.length,1)
})
