// Five in a room (../src/squad): their places, names and looks, who leads,
// what they settle together; and a line that is slow, on which what is only
// true for a moment is left out and nothing else.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRooms,pack,passing,unpack,ASKS,BEAT,GRACE,HEAVY,LEAD,LOADS,QUIET,ROOM,SIZE} from '../src/squad/room.js'
import {createTeller,createWay,LATE,LATE_VOICE,TOLD} from '../src/squad/way.js'
import {frame,spoken,unframe,OPUS,SEATS} from '../src/squad/voice-wire.js'
import {MOST,NAMES} from '../src/squad/crew.js'
import {createLooks,settle,WEARS} from '../src/squad/looks.js'
import {createLink} from '../src/squad/link.js'
import {heldFor} from '../src/squad/lobby-words.js'
import {createDelta,FRESH,WHOLE} from '../src/squad/delta.js'
import {card} from '../src/squad/panel.js'
import {asked,awaited,beside} from '../src/squad/index.js'
import {verdict} from '../src/soldier/story/director.js'
import {appoint,part} from '../src/soldier/riddle/roles.js'
import {seats} from '../src/soldier/drive.js'

const page = () => { const got = []; return {got,bytes:0,shut:null,send(b) { got.push(b.slice()); this.bytes += b.length },close(code,why) { this.shut = why },
  words:() => got.filter(b => !spoken(b)).map(b => unpack(b)).filter(m => !('took' in m.data))} }
const key = n => 'key-number-'+n
function full(n = 5) {
  const rooms = createRooms(), pages = Array.from({length:n},page)
  return {rooms,pages,seats:pages.map((p,k) => rooms.join(p,{code:'ABCD',key:key(k),mode:'4'},0))}
}

test('one number says how many: seats, names, voices; the fifth is somebody of his own', () => {
  assert.equal(SIZE,5); assert.equal(SEATS,SIZE); assert.equal(MOST,SIZE)
  assert.equal(new Set(NAMES).size,5)
  const looks = createLooks({keep:{read:() => null,write() {}},stay:{read:() => null,write() {}}})
  looks.enter('ABCD',1,[1,2,3,4,5])
  const all = [1,2,3,4,5].map(id => looks.look(id))
  for (const what of ['name','who','hue','head']) assert.equal(new Set(all.map(l => l[what])).size,5,what)
  for (const l of all) for (const slot of Object.keys(WEARS)) assert.ok(WEARS[slot][l[slot]] !== undefined,slot+' '+l[slot])
  assert.equal(new Set(settle([1,2,3,4,5].map(id => ({id,colour:2}))).values()).size,5,'all ask for one colour')
  const html = card({code:'ABCD',me:all[0],others:all.slice(1),lead:true,where:{urls:['http://x/']},link:'x'})
  for (const l of all) assert.ok(html.includes(l.name))
  assert.match(card({code:null,me:all[0],others:[],where:{urls:[]}}),/2 đến 5 người/)
  assert.equal(seats('sedan',[1.9,1.4,4.6]).length,5)
})

test('the fifth is spoken to by his own number, and heard under it, voice as well', () => {
  const {pages,seats} = full()
  const had = pages.map(p => p.got.length)
  seats[0].receive(pack(5,{x:1}),0)
  assert.deepEqual(pages.map((p,k) => p.got.length-had[k]),[0,0,0,0,1])
  seats[4].receive(pack(0,{y:1}),0)
  assert.ok(pages.slice(0,4).every(p => { const m = unpack(p.got.at(-1)); return m.who === 5 && m.data.y === 1 }))
  seats[4].receive(frame({kind:OPUS,seq:3,body:new Uint8Array(60)}),0)
  assert.ok(pages.slice(0,4).every(p => unframe(p.got.at(-1))?.who === 5))
  assert.equal(unframe(frame({to:6,kind:OPUS,body:new Uint8Array(6)})),null)
})

test('the maker goes: the next in his place leads, whoever came later; the fifth at last, and the room is gone with him', () => {
  const {rooms,pages,seats} = full()
  let t = 0
  for (let k = 0; k < 4; k++) {
    seats[k].receive(pack(ROOM,{bye:1}),t); seats[k].leave(t)
    assert.equal(pages[4].words().findLast(m => m.data.host).data.host,k+2)
  }
  // His page loads the next chapter: his place, and the lead, are kept.
  seats[4].leave(t)
  const again = page()
  assert.ok(rooms.join(again,{code:'ABCD',key:key(4),mode:'5'},t += GRACE-1))
  assert.deepEqual([again.words()[0].data.welcome,again.words()[0].data.host],[5,5])
  assert.equal(rooms.rooms.size,1)
})

test('five vote, and who has helped most up settles it', () => {
  assert.equal(verdict({1:'a',2:'b',3:'b',4:'a',5:'a'}),'a')
  assert.equal(verdict({1:'a',2:'b',3:'b',4:'a',5:'c'},{3:2,1:1}),'b')
})

test('a riddle has one at the device, however many they are; the other four have a piece of the sheet each', () => {
  const bomb = () => ({kind:'bomb',seed:3,level:3,hand:null,state:{cut:[],of:0}}), now = {places:{dev:{x:0,z:0}},riddle:bomb()}, beat = {place:'dev'}, story = {now,beat}
  const squad = [1,2,3,4,5].map(id => ({id,x:id === 5 ? 1 : 10+id,z:0,down:false}))
  appoint(story,squad)
  assert.equal(now.riddle.hand,5)
  const parts = squad.map(p => part(story,squad,p.id))
  assert.deepEqual(parts.map(p => p.hand),[false,false,false,false,true])
  assert.deepEqual(parts.map(p => p.sheet),[true,true,true,true,false])
  assert.deepEqual(parts.map(p => p.mine.length),[1,1,1,1,0])
  // Two devices at once: two are at them, the other three help.
  Object.assign(now,{places:{a:{x:0,z:0},b:{x:30,z:0}},riddle:bomb(),twin:bomb()})
  const two = {now,beat:{place:'a',twin:{place:'b'}}}, five = [0,30,12,14,16].map((x,k) => ({id:k+1,x,z:0,down:false}))
  appoint(two,five)
  assert.deepEqual([now.riddle.hand,now.twin.hand],[1,2])
  assert.ok([3,4,5].every(id => { const p = part(two,five,id); return !p.hand && p.sheet && p.toward }))
})

test('five start beside one another, no two on one spot', () => {
  const motor = {feet:{below:() => ({y:0}),clear:() => true},geo:{cast:() => 99}}
  const at = [0,1,2,3,4,5].map(k => beside(motor,{position:[0,0,0]},k).position)
  for (const [i,p] of at.entries()) for (const q of at.slice(i+1)) assert.ok(Math.hypot(p[0]-q[0],p[2]-q[2]) > .6)
})

test('over a slow line what is of the moment is left out, a voice sooner, and nothing else ever; once it has come all goes on', () => {
  const {pages,seats} = full(2), [,slow] = pages, count = what => slow.words().filter(m => what in m.data).length
  const fight = pack(0,{fight:{f:'x'.repeat(900)}}), tale = pack(0,{tale:{s:'x'.repeat(200)}}), voice = frame({kind:OPUS,body:new Uint8Array(120)})
  assert.ok(passing(fight) && passing(pack(0,{me:{}})) && !passing(tale) && !passing(pack(0,{fell:[1,2]})))
  // A page that says nothing of what has come (an older one) gets it all.
  let t = 0
  for (let k = 0; k < 60; k++) seats[0].receive(fight,t += 20)
  assert.equal(count('fight'),60)
  // From here on it does, 200 ms after it was sent; and then its line stands still.
  const beat = (n, late) => { for (let k = 0; k < n; k++) { const upTo = slow.bytes; seats[0].receive(fight,t += 20); seats[1].receive(pack(ROOM,{got:late ? upTo : slow.bytes}),t += late) } }
  beat(3,200)
  const had = count('fight'), base = t
  for (let k = 0; k < 100; k++) { seats[0].receive(fight,t += 20); if (k%5 === 0) seats[0].receive(tale,t); seats[0].receive(voice,t) }
  const held = count('fight')-had, heard = slow.got.filter(spoken).length
  // For half a second longer than the line's best, whatever that is in bytes.
  assert.ok(held*20 > LATE && held*20 <= LATE+400,held+' of 100')
  assert.ok(heard < held && heard*20 > LATE_VOICE)
  assert.equal(count('tale'),20,'the story is never left out')
  seats[1].receive(pack(ROOM,{got:slow.bytes+500}),t)
  seats[0].receive(fight,t += 20)
  assert.equal(count('fight')-had,held,'more than was sent cannot have come')
  seats[1].receive(pack(ROOM,{got:slow.bytes}),t)
  seats[0].receive(fight,t += 20); seats[0].receive(voice,t)
  assert.equal(count('fight')-had,held+1)
})

test('what waits on a line is told in time, not in bytes: little on a slow one is late, much on a quick one is not', () => {
  const slow = createWay(), quick = createWay()
  for (let t = 0; t < 2000; t += 100) { quick.put(60000,t); quick.told(quick.sent,t+40); slow.put(300,t); slow.told(slow.sent,t+90) }
  quick.put(60000,2000); slow.put(300,2000)
  assert.ok(!quick.late(2300) && !slow.late(2500) && slow.late(2700))
  slow.told(slow.sent,2700)
  assert.ok(!slow.late(9999),'nothing is on its way')
  // A crowded line does not become the usual one.
  for (let t = 1e4; t < 2e4; t += 100) { slow.put(300,t); slow.told(slow.sent,t+3000) }
  assert.ok(slow.best < 300,'best '+slow.best)
  // What only says what has come waits for no answer.
  slow.put(20,3e4,true)
  assert.equal(slow.age(4e4),0)
})

test('what has come is said soon after the last of it, and never in answer to the same from the other end', () => {
  const said = [], due = []
  let t = 0
  const ear = createTeller(n => said.push(n),{now:() => t,later:(fn, ms) => due.push([fn,ms])})
  ear.hear(100); t = 10; ear.hear(100); ear.hear(100)
  assert.deepEqual(said,[])
  assert.equal(due.length,1)
  t = TOLD+10; due[0][0]()
  assert.deepEqual(said,[300])
  t = 1000; ear.hear(30,true)
  assert.equal(said.length,1); assert.equal(due.length,1)
  ear.hear(100)
  assert.deepEqual(said,[300,430])
})

test('the room tells a page what has come of its words, and a page that is behind holds its tongue', () => {
  class Wire { static all = []; constructor(url) { this.url = url; this.readyState = 1; this.bufferedAmount = 0; this.sent = []; Wire.all.push(this) } send(b) { this.sent.push(b) } close() {} }
  const was = globalThis.WebSocket
  globalThis.WebSocket = Wire
  try {
    let t = 0
    const link = createLink({code:'ABCD',mode:'4',key:key(1),place:{href:'http://127.0.0.1/'},on:{room:m => { heard = m },lost() {}},now:() => t,every:() => () => {}}), s = Wire.all[0]
    let heard = null
    const come = (who, data) => s.onmessage({data:pack(who,data).buffer})
    assert.equal(link.behind,false)
    s.onopen()
    const word = {fight:'x'.repeat(996)}, size = pack(0,word).length
    for (let k = 0; k < 60; k++) link.send(0,word)
    assert.equal(link.behind,false,'the server says nothing of it: an older one')
    come(0,{took:60*size})
    assert.equal(heard,null)
    let n = 0
    while (!link.behind && n < 99) { link.send(0,word); n++; t += 30 }
    assert.ok(n*30 > LATE && n*30 < LATE+90,n+' words')
    const voice = frame({kind:OPUS,body:new Uint8Array(100)})
    assert.equal(link.raw(voice,16384),false,'nor does it talk')
    come(0,{took:(60+n)*size})
    assert.ok(!link.behind && link.raw(voice,16384))
    s.bufferedAmount = 20000
    assert.ok(link.behind)
    s.bufferedAmount = 0
    // And it says itself how much has come, now and then.
    s.sent.length = 0
    for (let k = 0; k < 12; k++) { come(2,word); t += 50 }
    const said = s.sent.map(b => unpack(b).data.got)
    assert.ok(said.length >= 4 && said.length <= 7,said.length+' times')
    assert.ok(said.every((v,k) => !k || v > said[k-1]))
  } finally { globalThis.WebSocket = was }
})

test('of the story only what has changed is told, all of it now and then, and for a while after someone came', () => {
  const d = createDelta(), now = {at:1,clock:0,facts:{a:1},save:{at:1}}, far = {}
  Object.assign(far,d.tell(now,.2))
  assert.deepEqual(far,now)
  now.clock = .2
  assert.deepEqual(d.tell(now,.2),{clock:.2})
  assert.equal(d.tell(now,.2),null)
  now.facts.a = 2
  assert.deepEqual(d.tell(now,.2),{facts:{a:2}})
  let whole = 0
  for (let k = 0; k < 50; k++) if (Object.keys(d.tell(now,.2) ?? {}).length === 4) whole++
  assert.ok(whole >= 4 && whole <= 5+1/WHOLE)
  d.renew()
  for (let t = .2; t < FRESH; t += .2) assert.equal(Object.keys(d.tell(now,.2)).length,4)
})

test('the lead takes nobody away from the end while it can last, and waits for no one who is gone or done', () => {
  const mates = [2,3,4,5].map(id => ({id,known:true,away:false})), all = new Set([2,3,4,5])
  assert.equal(awaited(40,mates,new Set()),true)
  assert.equal(awaited(40,mates,new Set([2,3,4])),true)
  assert.equal(awaited(40,mates,all),false)
  assert.equal(awaited(0,mates,new Set()),false)
  assert.equal(awaited(40,mates.map(m => ({...m,away:true})),new Set()),false)
  assert.equal(awaited(40,[],new Set()),false)
})

test('a line that stands still is asked for a sign, then taken as cut; he comes back to his own place', () => {
  const rooms = createRooms(), lines = [0,1,2].map(() => ({...page(),heard:0,asked:0,ping() { this.asked++ }}))
  const seats = lines.map((p,k) => rooms.join(p,{code:'ABCD',key:key(k),mode:'4'},0))
  let t = 0
  const pass = (ms, still) => { for (const end = t+ms; t < end;) { t += 1000; for (const p of lines) if (p !== still) p.heard = t; rooms.tend(t) } }
  pass(4000)
  assert.ok(lines.every(p => p.asked === 0))
  assert.ok(lines.every(p => p.got.filter(b => unpack(b).data.beat).length >= 1),'each hears of the room, though nobody speaks')
  pass(ASKS+1000,lines[1])
  assert.ok(lines[1].asked > 0 && lines[1].shut === null)
  pass(QUIET-ASKS,lines[1])
  assert.equal(lines[1].shut,'quiet')
  assert.deepEqual(unpack(lines[0].got.filter(b => unpack(b).data.left).at(-1)).data,{left:2,back:true})
  const again = {...page(),heard:t}
  assert.equal(rooms.join(again,{code:'ABCD',key:key(1),mode:'4'},t).id,2)
  assert.ok(seats[0])
})

test('the maker silent, another leads within ten seconds of his last word; he comes back as one of them', () => {
  const rooms = createRooms(), lines = [0,1,2].map(() => ({...page(),heard:0,ping() {}}))
  const seats = lines.map((p,k) => rooms.join(p,{code:'ABCD',key:key(k),mode:'4'},0)), host = () => rooms.rooms.get('ABCD').host
  seats[0].receive(pack(ROOM,{begun:true}),0)
  // The first of the others has no city yet.
  seats[1].receive(pack(ROOM,{idle:1}),0)
  let t = 0, at = 0
  while (t < 20000 && !at) { t += 1000; lines[1].heard = lines[2].heard = t; rooms.tend(t); if (host() !== 1) at = t }
  assert.equal(host(),3)
  assert.ok(at > LEAD && at <= 10000,'after '+at)
  const back = {...page(),heard:t}
  rooms.join(back,{code:'ABCD',key:key(0),mode:'4'},t)
  assert.deepEqual([back.words()[0].data.welcome,back.words()[0].data.host],[1,3])
})

test('his page closed, they wait as long; loaded anew, no longer than that; but all wait for him where all load the next chapter', () => {
  const begun = () => { const f = full(2); f.seats[0].receive(pack(ROOM,{begun:true}),0); return {...f,host:() => f.rooms.rooms.get('ABCD').host} }
  const a = begun()
  a.seats[0].leave(1000)
  a.rooms.tend(1000+LEAD); assert.equal(a.host(),1)
  a.rooms.tend(1001+LEAD); assert.equal(a.host(),2)
  const b = begun(), load = (f, t) => f.rooms.join(page(),{code:'ABCD',key:key(0),mode:'4'},t).receive(pack(ROOM,{idle:1}),t+50)
  b.seats[0].leave(1000); load(b,3000)
  b.rooms.tend(LEAD+900); assert.equal(b.host(),1)
  b.rooms.tend(LEAD+1100); assert.equal(b.host(),2,'from when he went, not from when he came back')
  const c = begun()
  c.seats[0].receive(pack(ROOM,{mode:'5'}),1000); c.seats[0].leave(1100); load(c,1100+GRACE-1000)
  c.rooms.tend(60000); assert.equal(c.host(),1)
  c.rooms.tend(1100+LOADS); assert.equal(c.host(),2)
})

test('a page that hears nothing of the room, though it is wont to, calls anew; so it does where nobody answers', () => {
  class Wire { static all = []; constructor() { this.readyState = 0; this.bufferedAmount = 0; Wire.all.push(this) } send() {} close() { this.closed = true } }
  const was = globalThis.WebSocket, timer = globalThis.setTimeout
  globalThis.WebSocket = Wire
  globalThis.setTimeout = fn => { again = fn; return 0 }
  let t = 0, tick = null, again = null, lost = 0
  try {
    const link = createLink({code:'ABCD',mode:'4',key:key(1),place:{href:'http://127.0.0.1/'},on:{room() {},lost() { lost++ }},now:() => t,every:fn => { tick = fn; return () => {} }})
    const pass = s => { for (let k = 0; k < s; k++) { t += 1000; tick() } }, first = Wire.all[0]
    first.readyState = 1; first.onopen()
    pass(30)
    assert.equal(lost,0,'an older server has no such habit')
    first.onmessage({data:pack(0,{beat:1}).buffer})
    pass(8); assert.equal(lost,0)
    pass(3); assert.equal(lost,1); assert.ok(first.closed && !link.open)
    again()
    pass(11)
    assert.equal(lost,2,'nobody answers the second')
    // A page that stood still itself has its turn first.
    again()
    const third = Wire.all[2]
    third.readyState = 1; third.onopen(); third.onmessage({data:pack(0,{beat:1}).buffer})
    t += 60000; tick(); third.onmessage({data:pack(0,{beat:1}).buffer}); tick()
    assert.equal(lost,2)
  } finally { globalThis.WebSocket = was; globalThis.setTimeout = timer }
})

test('those who stand still read why, and for how long yet', () => {
  assert.equal(heldFor({leader:'Tuấn',gone:2.4}),'Tuấn (chủ phòng) bị rớt mạng. Đợi 6 giây nữa.')
  assert.match(heldFor({leader:'Tuấn',gone:9}),/Đang chọn chủ phòng khác/)
  assert.match(heldFor({leader:'Tuấn',loads:40}),/đang tải lại, 40%/)
  assert.match(heldFor({leader:'Tuấn',paused:true}),/tạm vắng/)
  for (const m of [{gone:0},{loads:0},{paused:true},{}]) assert.ok(heldFor({leader:'Một cái tên dài',...m}).length < 90)
})

test('a chapter that is over is played anew by all only if the lead says so twice', () => {
  const end = {done:true,over:true,lead:true,mates:4,sure:false}
  assert.equal(asked(end),'sure')
  assert.equal(asked({...end,sure:true}),'yes')
  assert.equal(asked({...end,mates:0}),'yes','alone it is his own affair')
  assert.equal(asked({...end,lead:false}),'only')
  // A task that is lost any of them may begin again, as before.
  const lost = {done:false,over:true,lead:false,mates:4,sure:false}
  assert.equal(asked(lost),'please')
  assert.equal(asked({...lost,lead:true}),'yes')
  assert.equal(asked({...lost,over:false}),'')
})

test('before the beginning, one whose city is loading may be silent for long: he keeps his place and the lead', () => {
  const make = () => {
    const rooms = createRooms(), lines = [0,1].map(() => ({...page(),heard:0,ping() {}}))
    const seats = lines.map((p,k) => rooms.join(p,{code:'ABCD',key:key(k),mode:'1'},0)), room = rooms.rooms.get('ABCD')
    const till = (from, to) => { for (let t = from+1000; t <= to; t += 1000) { lines[1].heard = t; rooms.tend(t) } }
    return {rooms,lines,seats,room,till}
  }
  const a = make()
  a.seats[0].receive(pack(ROOM,{idle:1}),0)
  a.till(0,HEAVY)
  assert.deepEqual([a.lines[0].shut,a.room.host],[null,1])
  // Cut all the same, and back in time: nothing was taken from him.
  a.seats[0].leave(HEAVY); a.till(HEAVY,HEAVY*2-1000)
  assert.equal(a.room.host,1)
  const back = {...page(),heard:HEAVY*2-1000}
  a.rooms.join(back,{code:'ABCD',key:key(0),mode:'1'},HEAVY*2-1000)
  assert.deepEqual([back.words()[0].data.welcome,back.words()[0].data.host],[1,1])
  // Not for ever; and not where he had loaded already.
  const b = make(); b.seats[0].receive(pack(ROOM,{idle:1}),0); b.seats[0].leave(1000); b.till(1000,HEAVY+3000)
  assert.deepEqual([b.room.host,b.room.seats[0]],[2,null])
  const c = make(); c.till(0,QUIET+LEAD)
  assert.equal(c.room.host,2)
})
