// The room before the game and beside it (src/squad/hall.js): several pages,
// each with its own hall, in one real room (room.js); a page by a line that
// can be cut. No browser, no city.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRooms,pack,passing,unpack,GRACE,ROOM,WAITS} from '../src/squad/room.js'
import {createHall,addressOf,inviteOf,modeOf} from '../src/squad/hall.js'
import {createLooks} from '../src/squad/looks.js'
import {TITLES,nameOf,wordsFor} from '../src/squad/lobby-words.js'
import {chapters} from '../src/soldier/story/chapters.js'
import {nook} from '../src/squad/index.js'
import {strength} from '../src/squad/crew.js'
import {createDirector} from '../src/soldier/story/director.js'

const shelf = () => { const all = new Map(); return {read:k => all.get(k) ?? null,write:(k,v) => all.set(k,v)} }
function world() {
  const rooms = createRooms(), w = {now:0,rooms,pages:[]}
  w.wait = ms => { for (const end = w.now+ms; w.now < end; w.now += 1000) rooms.tend(w.now+1000); rooms.tend(w.now) }
  // `asked`: the address he comes by; `tab`: what his window keeps.
  w.page = (key, {mode = '1',tab = {code:null},name = ''} = {}) => {
    const p = {key,went:null,heard:[],tab}
    p.load = m => {
      const place = {href:'http://x/?chapter='+parseInt(m),search:'?phong=ABCD',replace(u) { p.went = u }}
      Object.defineProperty(place,'href',{get:() => 'http://x/?chapter='+parseInt(m),set(u) { p.went = u }})
      let seat = null
      const link = ({code,mode,on}) => {
        const l = {inbox:[],open:true,sent:[],
          send(who, data) { if (l.open) { l.sent.push([who,data]); seat?.receive(pack(who,data),w.now) } },raw:() => false,close() { l.open = false; seat?.receive(pack(ROOM,{bye:1}),w.now); seat?.leave(w.now) }}
        const conn = {send(b) { const {who,data} = unpack(b); if ('took' in data) return; queueMicrotask(() => { if (seat?.conn !== undefined || true) who === 0 ? on.room(data) : on.word({who,data}) || l.inbox.push({who,data}) }) },close(code, why) { l.open = false; on.lost({full:'Phòng đã đủ 5 người'}[why] ?? '') }}
        p.dial = () => { l.open = true; seat = rooms.join(conn,{code,key:'key-number-'+key,mode},w.now) }
        p.cut = () => { l.open = false; seat.leave(w.now); on.lost(null) }
        p.line = l
        p.dial()
        return l
      }
      const voice = {room() {},lost() {},leave() {},hear() {},mates:new Map(),watch:new Set()}
      const looks = createLooks({send:(...a) => p.hall?.send(...a),keep:shelf(),stay:shelf()})
      if (name) looks.choose({name})
      p.hall = createHall({mode:m,link,looks,voice,place,stay:{read:() => tab.code,write:c => { tab.code = c }},address() {}})
      p.hall.join('ABCD')
      return p
    }
    // The game: what it is told, in order.
    p.game = () => { p.heard = []; const h = p.heard, note = what => (...a) => { h.push([what,...a]) }; p.hall.attach({adorn() {},named() {},welcome:note('welcome'),joined:note('joined'),ready:note('ready'),gone:note('gone'),led:note('led'),lost:note('lost'),left:note('left'),begin:note('begin'),word(who, d) { h.push(['word',who,d]); return false }}); p.hall.done() }
    w.pages.push(p)
    return p.load(mode)
  }
  return w
}
const calm = () => new Promise(done => setTimeout(done,2)), kinds = p => p.heard.map(h => h[0])

test('whoever makes a room or comes to it waits, and sees how far each has loaded', async () => {
  const w = world(), a = w.page('a',{name:'Tuấn'}), b = w.page('b')
  await calm()
  assert.ok(a.hall.waiting && b.hall.waiting)
  assert.ok(a.hall.leading && !b.hall.leading)
  a.hall.load(.31); a.hall.load(.33)
  await calm()
  assert.equal(b.hall.seats.get(1).p,31,'not each step is told')
  assert.equal(a.hall.begin(),false,'not before his own city is there')
  a.game()
  await calm()
  assert.equal(b.hall.seats.get(1).p,100)
  assert.deepEqual(a.hall.slow,[2])
  assert.equal(b.hall.begin(),false,'the lead’s word alone')
  assert.ok(a.hall.waiting)
  b.game()
  await calm()
  assert.deepEqual(a.hall.slow,[])
  assert.deepEqual(kinds(a).filter(k => k === 'ready'),['ready'])
})

test('at the lead’s word all begin, with how many and their names; he who still loads comes in as he is there', async () => {
  const w = world(), a = w.page('a',{name:'Tuấn'}), b = w.page('b',{name:'Mai'}), c = w.page('c')
  await calm()
  a.game(); b.game()
  await calm()
  // What is of the game is not for him who waits.
  a.hall.send(0,{fight:{e:1}}); a.hall.send(0,{me:{}})
  await calm()
  assert.ok(!kinds(b).includes('word'))
  assert.equal(b.line.inbox.length,0)
  assert.equal(a.hall.begin(false),true)
  await calm()
  for (const p of [a,b,c]) { assert.ok(p.hall.begun && !p.hall.waiting); assert.equal(p.tab.code,'ABCD') }
  assert.deepEqual(b.heard.find(h => h[0] === 'begin'),['begin',false])
  assert.deepEqual(a.line.sent.find(s => s[1].begin)[1].begin,{n:3,names:['Tuấn','Mai','Én'],anew:false})
  assert.deepEqual(a.hall.company(),b.hall.company())
  assert.equal(a.hall.begin(),false,'once')
  c.game()
  await calm()
  assert.ok(a.heard.some(h => h[0] === 'ready' && h[1] === 3))
  assert.equal(c.hall.newcomer,false,'he was there at the beginning')
})

test('into a room that plays: no waiting, a newcomer once, and what has happened', async () => {
  const w = world(), a = w.page('a')
  await calm()
  a.game(); a.hall.begin()
  await calm()
  const b = w.page('b')
  await calm()
  assert.ok(!b.hall.waiting && b.hall.newcomer)
  assert.ok(a.heard.some(h => h[0] === 'joined'))
  a.hall.send(2,{recap:['Một.',7,'Hai.','','Ba.','Bốn.','Năm.']})
  await calm()
  assert.deepEqual(b.hall.recap,['Một.','Hai.','Ba.','Bốn.'])
  a.hall.send(0,{tale:{}})
  await calm()
  assert.equal(b.line.inbox.length,0,'nothing is kept for a page without its city')
  b.game(); b.hall.settle()
  a.hall.send(0,{tale:{}})
  await calm()
  assert.equal(b.line.inbox.length,1)
  // The same window again, or another chapter: he is one of them.
  b.cut(); b.load('1')
  await calm()
  assert.ok(!b.hall.newcomer && b.hall.begun)
  // Nor does another than the lead say anything of the story.
  b.hall.send(1,{recap:['Sai.']}); b.hall.send(1,{begin:{n:9}}); b.hall.send(1,{go:'5'})
  await calm()
  assert.equal(a.hall.recap,null)
  assert.equal(a.went,null)
})

test('the lead chooses the chapter while they wait: all load it, and wait on', async () => {
  const w = world(), a = w.page('a'), b = w.page('b')
  await calm()
  assert.equal(a.hall.go('4'),'http://x/?chapter=4&phong=ABCD')
  await calm()
  assert.equal(b.went,'http://x/?chapter=4&phong=ABCD')
  assert.equal(b.tab.code,null,'it has not begun for him')
  a.cut(); b.cut()
  // Longer than one who only drops out is kept, for all load anew.
  w.wait(WAITS+2000)
  b.load('4'); a.load('4')
  await calm()
  assert.equal(a.hall.host,1)
  assert.ok(a.hall.waiting && b.hall.waiting)
  // By an old link, into the chapter that is chosen now.
  const c = w.page('c')
  await calm()
  assert.equal(c.went,'http://x/?chapter=4&phong=ABCD')
})

test('one who drops out while they wait is off the list in seconds; the next is lead', async () => {
  const w = world(), a = w.page('a'), b = w.page('b'), c = w.page('c')
  await calm()
  for (const p of [a,b,c]) p.game()
  await calm()
  c.cut()
  await calm()
  assert.deepEqual(a.hall.here,[1,2],'at once he is not counted')
  a.cut()
  w.wait(WAITS+2000)
  await calm()
  assert.ok(b.hall.leading)
  assert.deepEqual([...b.hall.seats.keys()],[2])
  assert.ok(kinds(b).includes('led'))
  assert.equal(b.hall.begin(),true)
  // Once it has begun a place is kept as long as ever.
  const d = w.page('d')
  await calm()
  d.cut()
  w.wait(GRACE-3000)
  assert.ok(w.rooms.rooms.get('ABCD').seats.some(s => s?.key === 'key-number-d'))
  w.wait(5000)
  assert.ok(!w.rooms.rooms.get('ABCD').seats.some(s => s?.key === 'key-number-d'))
})

test('a line that drops and comes again: loaded is said anew, and which beginning he knows', async () => {
  const w = world(), a = w.page('a'), b = w.page('b')
  await calm()
  a.game(); b.game()
  await calm()
  a.hall.begin()
  b.hall.tell(77)
  await calm()
  b.cut()
  await calm()
  a.heard.length = 0; b.heard.length = 0
  b.dial()
  await calm()
  assert.deepEqual(a.heard.filter(h => h[0] === 'ready'),[['ready',2,77]])
  assert.deepEqual(b.heard.filter(h => h[0] === 'ready'),[['ready',1,null]])
  assert.ok(b.hall.begun)
  b.hall.leave()
  assert.ok(!b.hall.waiting && !b.hall.begun && b.hall.code === null)
  assert.equal(b.tab.code,null)
})

test('where chapters are tried out no one waits; to a page still loading no word of the moment goes', async () => {
  const w = world(), a = w.page('a',{mode:'4t'}), b = w.page('b',{mode:'4t'})
  await calm()
  assert.ok(!a.hall.waiting && !b.hall.waiting)
  a.game()
  const got = []
  b.hall.attach({adorn() {},named() {},welcome() {},joined() {},ready() {},gone() {},led() {},lost() {},left() {},begin() {},word(who, d) { got.push(Object.keys(d)[0]); return true }})
  a.hall.send(0,{me:{}}); a.hall.send(0,{tale:{}})
  await calm()
  assert.deepEqual(got,['tale'])
  b.hall.done()
  a.hall.send(0,{me:{}})
  await calm()
  assert.deepEqual(got,['tale','me'])
  assert.ok(passing(pack(0,{me:{}})) && !passing(pack(0,{hall:{p:3}})) && !passing(pack(0,{place:{}})))
})

test('the chapters’ names on the page are the chapters’ own; one not come to is a number', () => {
  assert.deepEqual(TITLES,chapters.map(c => c.title))
  assert.equal(nameOf(7,false),'Chương 7')
  assert.equal(nameOf(2,true),'Chương 2: Nước đứng')
  assert.equal(modeOf({endless:false,chapter:3,trial:true}),'3t')
  assert.equal(addressOf('http://x/?thu&chapter=2','5','ABCD'),'http://x/?chapter=5&phong=ABCD')
  // How well his own machine draws is not for those he asks in.
  assert.equal(inviteOf('http://x/?quality=low&chapter=2&phim=0','2','ABCD'),'http://x/?chapter=2&phong=ABCD')
})

test('what stands by the button: at a glance who is waited for', () => {
  assert.deepEqual(wordsFor({lead:false,leader:'Tuấn',mine:100,many:2}).wait,'Đợi Tuấn bấm Bắt đầu')
  assert.ok(wordsFor({lead:true,leader:'Tuấn',mine:40,many:1}).off)
  const first = wordsFor({lead:true,mine:100,slow:['Mai'],many:2}), again = wordsFor({lead:true,mine:100,slow:['Mai'],many:2,asked:true})
  assert.equal(first.button,'Bắt đầu')
  assert.match(first.line,/Mai/)
  assert.equal(again.button,'Vẫn bắt đầu')
  assert.match(again.line,/Mai chưa tải xong.*Mai sẽ vào sau/)
  assert.match(wordsFor({lead:true,mine:100,slow:['Mai','Én'],many:3,asked:true}).line,/Mai và Én.*họ sẽ vào sau/)
  assert.equal(wordsFor({on:false}).button,null)
})

test('whoever comes in the middle counts from the next team on, and no vote waits for him', () => {
  assert.equal(strength({list:[{},{fresh:true},{fresh:false}]}),2)
  const d = createDirector({beats:[{kind:'choose',id:'way',options:[{id:'a'},{id:'b'}]},{kind:'talk',lines:[['Vy','Ừ.']]}]},{spot:() => null,saga:() => ({}),run:o => o})
  const squad = [{id:1,x:0,z:0},{id:2,x:0,z:0,fresh:true}]
  d.step(.1,squad); d.vote(1,'a')
  for (let k = 0; k < 40; k++) d.step(.1,squad)
  assert.equal(d.now.facts.way,'a')
})

test('where all stand in the open, whoever comes late is put behind something near', () => {
  // A wall along x = 8; east of it nobody sees him; south of it no way round.
  const ground = {settle:(x,z) => [Math.floor(x),Math.floor(z)],height:() => 0,route:(a,b,x,z) => z > 0 ? [x,z] : null}
  const to = nook(ground,{x:0,y:0,z:0},p => p.x > 8)
  assert.ok(to[0] > 8 && to[2] > 0 && Math.hypot(to[0],to[2]) < 14)
  assert.equal(nook(ground,{x:0,y:0,z:0},() => false),null)
  assert.equal(nook({...ground,height:() => 9},{x:0,y:0,z:0},() => true),null)
})
