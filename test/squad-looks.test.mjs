// Who is who among those who play together: names, colours and what they
// wear (src/squad/looks.js), and how they are written on page and maps.
import test from 'node:test'
import assert from 'node:assert/strict'
import {COLOURS,LONGEST,WEARS,cleanName,createLooks,readLook,settle} from '../src/squad/looks.js'
import {createRooms,pack,unpack,GRACE,ROOM} from '../src/squad/room.js'
import {card} from '../src/squad/panel.js'
import {beside,called} from '../src/game/routes/minimap.js'
import {ROLES} from '../src/soldier/roles.js'

const shelf = (box = {}) => ({box,read:key => box[key] === undefined ? null : JSON.parse(box[key]),write(key,value) { box[key] = JSON.stringify(value) }})

test('a name keeps its Vietnamese letters and nothing that could do harm', () => {
  assert.equal(cleanName('  Nguyễn   Hằng '),'Nguyễn Hằng')
  // Typed as letters and marks apart, it is made whole before it is cut.
  assert.equal(cleanName('Đặng Thuỳ Trâm'.normalize('NFD')),'Đặng Thuỳ Tr')
  assert.equal(cleanName('<img src=x onerror=1>'),'img srcx one')
  assert.equal(cleanName('a\u202Eb\u200Bc\u0000d\ne'),'abcd e')
  assert.equal(cleanName('Z\u0335\u0321\u0322a'),'Za')
  assert.equal(cleanName('🦅🦅'),'')
  for (const odd of [null,undefined,7,{},[],() => 1,'   ']) assert.equal(cleanName(odd),'')
  assert.equal([...cleanName('ư'.repeat(5000))].length,LONGEST)
})

test('what others say of themselves is taken only where it is sound', () => {
  const none = {name:'',colour:null,who:null,head:null,face:null,back:null}
  for (const odd of [undefined,null,5,'x',[],{n:{},c:'1',h:-1,f:99,b:1.5},{c:COLOURS.length,h:NaN,f:Infinity,b:'__proto__'}]) assert.deepEqual(readLook(odd),none)
  assert.deepEqual(readLook({n:'Én',c:2,h:1,f:0,b:2}),{name:'Én',colour:2,who:null,head:1,face:0,back:2})
})

test('no colour is that of one of the enemy’s own', () => {
  const hue = ([r,g,b]) => { const most = Math.max(r,g,b), d = most-Math.min(r,g,b); return d < .15 ? null : ((most === r ? (g-b)/d : most === g ? 2+(b-r)/d : 4+(r-g)/d)*60+360)%360 }
  const theirs = Object.values(ROLES).map(r => hue(r.cap)).filter(h => h !== null)
  for (const {name,hue:h} of COLOURS) {
    const own = hue([1,3,5].map(k => parseInt(h.slice(k,k+2),16)/255))
    for (const t of theirs) assert.ok(Math.abs((own-t+540)%360-180) > 22,name+' '+own.toFixed()+' against '+t.toFixed())
  }
})

test('the first who came keeps his colour, and no two are ever alike', () => {
  const all = [null,0,1,2,3,7]
  for (const a of all) for (const b of all) for (const c of all) for (const d of all) {
    const list = [3,1,4,2].map((id,k) => ({id,colour:[a,b,c,d][k]})), got = settle(list)
    assert.equal(new Set(got.values()).size,4)
    list.forEach((p,k) => { if (p.colour !== null && !list.slice(0,k).some(q => q.colour === p.colour)) assert.equal(got.get(p.id),p.colour) })
    // Taking what one was given for one's own moves nobody.
    assert.deepEqual([...settle(list.map(p => ({id:p.id,colour:got.get(p.id)})))].sort(),[...got].sort())
  }
})

/* Pages in one room, over the real rooms, each message held back as chance has
   it but in the order it was sent. */
function world(seed) {
  let n = seed
  const chance = () => (n = n*16807%2147483647)/2147483647
  const rooms = createRooms(), pages = []
  let time = 0
  function page(key, wish) {
    const p = {key,keep:shelf(wish === null ? {} : {'squad-look':JSON.stringify({name:key,colour:wish})}),stay:shelf(),changes:[]}
    p.load = () => {
      const post = p.post = []
      p.on = true
      p.looks = createLooks({keep:p.keep,stay:p.stay,send:(who,data) => p.seat?.receive(pack(who,data),time),changed:id => p.changes.push(id)})
      p.looks.sort()
      const conn = {send:b => post.push(unpack(b)),close() {}}
      p.seat = null
      p.seat = rooms.join(conn,{code:'ABCD',key:'page-'+key+'-00',mode:'1'},time)
    }
    p.hear = () => {
      const m = p.post.shift(), d = m.data
      if (m.who) { if (d.look) p.looks.heard(m.who,d.look); return }
      if (d.welcome) { p.id = d.welcome; p.looks.enter('ABCD',d.welcome,d.order) }
      if (d.joined) p.looks.came(d.joined,d.order)
      if (d.left) p.looks.left(d.left,d.back)
    }
    p.quit = bye => { if (bye) p.seat.receive(pack(ROOM,{bye:1}),time); p.on = false; p.seat.leave(time) }
    pages.push(p)
    return p
  }
  const on = () => pages.filter(p => p.on)
  return {rooms,pages,page,chance,on,wait:ms => { time += ms; rooms.tend(time) },
    some() { const l = on().filter(p => p.post.length); if (l.length) l[Math.floor(chance()*l.length)].hear(); return l.length > 0 },
    calm() { let k = 0; while (this.some()) assert.ok(++k < 3000,'it never settles') },
    agree(what = '') {
      const seen = on().map(p => on().map(q => p.looks.look(q.id).colour).join())
      assert.equal(new Set(seen).size,1,what+' '+seen.join(' | '))
      assert.equal(new Set(seen[0].split(',')).size,on().length,what+' '+seen[0])
    }}
}

test('all machines come to the same colours in whatever order the words arrive', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const w = world(seed*7919), wish = () => { const c = Math.floor(w.chance()*5); return c === 4 ? null : c%3 }
    const all = ['a','b','c','d'].map(k => w.page(k,wish()))
    for (const p of all) { p.load(); for (let k = 0; k < w.chance()*6; k++) w.some() }
    w.calm()
    w.agree('seed '+seed)
    // He who came first has what he asked for.
    const first = all[0].keep.read('squad-look')?.colour
    if (first !== undefined) assert.equal(all[0].looks.look().colour,first)
    // They choose at the same time, and one leaves for good and comes again.
    for (const p of all) p.looks.choose({colour:Math.floor(w.chance()*COLOURS.length)})
    w.calm()
    w.agree('chosen, seed '+seed)
    const gone = all[Math.floor(w.chance()*4)]
    gone.quit(true)
    w.calm()
    w.agree('left, seed '+seed)
    gone.load()
    w.calm()
    w.agree('back, seed '+seed)
  }
})

test('the next chapter loads for all, one after the other, and each keeps his colour', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const w = world(seed*104729), all = ['a','b','c'].map(k => w.page(k,1))
    for (const p of all) p.load()
    w.calm()
    const before = all.map(p => p.looks.look().colour)
    assert.equal(before[0],1)
    for (const p of all) { p.quit(false); for (let k = 0; k < w.chance()*4; k++) w.some() }
    for (const p of [...all].sort(() => w.chance()-.5)) { p.load(); for (let k = 0; k < w.chance()*4; k++) w.some() }
    w.calm()
    w.agree('seed '+seed)
    assert.deepEqual(all.map(p => p.looks.look().colour),before)
  }
})

test('one who leaves frees his colour, but not while his page only loads', () => {
  const w = world(3), a = w.page('a',0), b = w.page('b',0)
  a.load(); w.calm(); b.load(); w.calm()
  const got = b.looks.look().colour
  assert.notEqual(got,0)
  assert.ok(b.looks.taken(0))
  a.quit(false); w.calm()
  assert.ok(b.looks.taken(0),'kept for him')
  b.looks.choose({colour:0})
  assert.equal(b.looks.look().colour,got)
  w.wait(GRACE+1); w.calm()
  assert.ok(!b.looks.taken(0))
  assert.equal(b.looks.look().colour,got,'nobody’s colour changes by itself')
  b.looks.choose({colour:0})
  assert.equal(b.looks.look().colour,0)
})

test('a look is told when it changes or somebody comes, and never else', () => {
  const sent = [], looks = createLooks({keep:shelf(),stay:shelf(),send:(who,data) => sent.push([who,data])})
  looks.sort()
  looks.choose({name:'Tuấn'})
  assert.equal(sent.length,0,'alone there is nobody to tell')
  looks.enter('ABCD',1,[1])
  assert.deepEqual(sent.map(s => s[0]),[0])
  looks.came(2,[1,2])
  assert.deepEqual(sent.map(s => s[0]),[0,2])
  looks.heard(2,{n:'Mai',c:4,h:0,f:0,b:0})
  looks.sort()
  looks.choose({name:'Tuấn'})
  assert.equal(sent.length,2)
  looks.choose({head:0})
  assert.equal(sent.length,3)
  assert.deepEqual(sent[2][1],{look:{n:'Tuấn',c:0,p:0,h:0,f:0,b:1}})
  assert.ok(JSON.stringify(sent[2][1]).length < 80)
  // Unsound words of others are no news either, and leave a player to be seen.
  for (const odd of [null,7,{n:'<b>',c:'red'}]) looks.heard(2,odd)
  const l = looks.look(2)
  assert.equal(l.name,'b')
  assert.match(l.hue,/^#[0-9a-f]{6}$/)
  assert.ok(l.head < WEARS.head.length)
})

test('name and look are kept on the machine; without a name it is the seat’s', () => {
  const keep = shelf(), one = createLooks({keep,stay:shelf()})
  assert.equal(one.nameOf(0),'Cắt')
  one.choose({name:' Lan Anh  ',colour:5,back:2})
  const two = createLooks({keep,stay:shelf()})
  assert.deepEqual([two.nameOf(0),two.look().colour,two.look().back],['Lan Anh',5,2])
  two.choose({name:''})
  two.enter('ABCD',3,[1,2,3])
  assert.deepEqual([1,2,3].map(two.nameOf),['Cắt','Ưng','Én'])
  assert.equal(new Set([1,2,3].map(id => two.look(id).head)).size,3,'who has chosen nothing differs from the others too')
  // A store with rubbish in it, or none at all.
  assert.equal(createLooks({keep:shelf({'squad-look':'{"name":{},"colour":"x"}'}),stay:shelf()}).nameOf(0),'Cắt')
  assert.equal(createLooks({keep:{read:() => null,write() {}},stay:{read:() => null,write() {}}}).look().colour,0)
})

test('the page writes a name as text', () => {
  const evil = {id:2,name:'<img src=x>&"',hue:'#1fd9c4'}, me = {id:1,name:'Én',hue:'#e8249c'}
  for (const asks of [false,true]) {
    const html = card({code:'ABCD',me,others:[evil],lead:true,note:'',bases:[],link:'http://x/?a=1&b=2',said:'',from:'menu',asks})
    assert.ok(!html.includes('<img'),html)
    assert.ok(html.includes('&#60;img src=x&#62;&#38;&#34;'))
  }
  assert.match(card({code:null,me,others:[],bases:null}),/class="dress"/)
  assert.match(card({code:'ABCD',me,others:[],asks:true,bases:null}),/Vào chơi/)
})

test('on the maps those near by stand beside each other, and names never run together', () => {
  const at = []
  for (let k = 0; k < 3; k++) at.push(beside(.4*k,.2,6,17,80,at))
  for (const [k,[x,y]] of at.entries()) {
    assert.ok(Math.hypot(x,y) > 16.9)
    for (const [u,w] of at.slice(0,k)) assert.ok(Math.hypot(x-u,y-w) > 9)
  }
  const [x,y] = beside(300,400,6,17,80,[])
  assert.ok(Math.abs(Math.hypot(x,y)-80) < 1e-9 && Math.abs(y/x-4/3) < 1e-9,'on the edge, the way he is')
  const said = [], c = {measureText:t => ({width:t.length*6}),strokeText() {},fillText:(...a) => said.push(a)}
  const list = [0,1,2].map(k => [{id:k+2,name:'Nguyễn Hằng '+k,hue:'#1fd9c4'},50+k*30,50,6])
  called(c,list,10,[],x => x)
  assert.ok(said.length >= 2)
  assert.ok(said.some(([t]) => t.length === 1),'only a number where it is crowded')
})
