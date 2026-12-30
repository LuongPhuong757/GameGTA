// Five in a room (../src/squad): their places, names and looks, who leads,
// what they settle together; and a line that is slow, on which what is only
// true for a moment is left out and nothing else.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRooms,pack,passing,unpack,GRACE,LATE,LATE_VOICE,ROOM,SAYS,SIZE} from '../src/squad/room.js'
import {frame,spoken,unframe,OPUS,SEATS} from '../src/squad/voice-wire.js'
import {MOST,NAMES} from '../src/squad/crew.js'
import {createLooks,settle,WEARS} from '../src/squad/looks.js'
import {createLink} from '../src/squad/link.js'
import {createDelta,FRESH,WHOLE} from '../src/squad/delta.js'
import {card} from '../src/squad/panel.js'
import {awaited,beside} from '../src/squad/index.js'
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
  const html = card({code:'ABCD',me:all[0],others:all.slice(1),lead:true,bases:['http://x/'],link:'x'})
  for (const l of all) assert.ok(html.includes(l.name))
  assert.match(card({code:null,me:all[0],others:[],bases:[]}),/2 đến 5 người/)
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
  // From here on it does, and then its line stands still.
  seats[1].receive(pack(ROOM,{got:slow.bytes}),t)
  const base = slow.bytes
  for (let k = 0; k < 100; k++) { seats[0].receive(fight,t += 20); if (k%5 === 0) seats[0].receive(tale,t); seats[0].receive(voice,t) }
  const held = count('fight')-60, heard = slow.got.filter(spoken).length
  assert.ok(held*fight.length <= LATE && held > 20 && held < 40,held+' of 100')
  assert.ok(heard < held && heard > 5)
  assert.equal(count('tale'),20,'the story is never left out')
  assert.ok(slow.bytes-base < LATE+20*tale.length+2000)
  seats[1].receive(pack(ROOM,{got:slow.bytes+5}),t)
  seats[0].receive(fight,t += 20)
  assert.equal(count('fight')-60,held,'more than was sent cannot have come')
  seats[1].receive(pack(ROOM,{got:slow.bytes}),t)
  seats[0].receive(fight,t += 20); seats[0].receive(voice,t)
  assert.equal(count('fight')-60,held+1)
  assert.ok(LATE_VOICE < LATE)
})

test('the room tells a page what has come of its words, and a page that is behind holds its tongue', () => {
  class Wire { static all = []; constructor(url) { this.url = url; this.readyState = 1; this.bufferedAmount = 0; this.sent = []; Wire.all.push(this) } send(b) { this.sent.push(b) } close() {} }
  const was = globalThis.WebSocket
  globalThis.WebSocket = Wire
  try {
    const link = createLink({code:'ABCD',mode:'4',key:key(1),place:{href:'http://127.0.0.1/'},on:{room:m => { heard = m },lost() {}}}), s = Wire.all[0]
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
    while (!link.behind && n < 99) { link.send(0,word); n++ }
    assert.ok(n*size > LATE && n*size < LATE+2*size)
    const voice = frame({kind:OPUS,body:new Uint8Array(100)})
    assert.equal(link.raw(voice,16384),false,'nor does it talk')
    come(0,{took:(60+n)*size})
    assert.ok(!link.behind && link.raw(voice,16384))
    s.bufferedAmount = 20000
    assert.ok(link.behind)
    s.bufferedAmount = 0
    // And it says itself how much has come, now and then.
    s.sent.length = 0
    let got = pack(0,{took:60*size}).length+pack(0,{took:(60+n)*size}).length
    for (let k = 0; k < 12; k++) { come(2,word); got += size }
    const said = s.sent.filter(b => b[0] === ROOM).map(b => unpack(b).data.got)
    assert.ok(said.length >= 2 && said.length <= 3 && said.at(-1) <= got && got-said.at(-1) < SAYS)
    link.close()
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
