// Playing together: the rooms, what is shown of the others, and the help
// they give each other in a fight (src/squad).
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createRooms,pack,unpack,codeOf,tidy,GRACE,RATE,ROOM} from '../src/squad/room.js'
import {createCrew} from '../src/squad/crew.js'
import {createClock,createTrack,LATE,LATEST} from '../src/squad/track.js'
import {addressOf,lee,modeOf} from '../src/squad/index.js'
import {addresses,where} from '../scripts/squad.mjs'
import {createBattle,awayFor,BLEED,SPARE} from '../src/soldier/battle.js'
import {verdict} from '../src/soldier/story/director.js'

const page = () => { const got = []; return {got,shut:null,send(b) { got.push(unpack(b)) },close(code,why) { this.shut = why },last() { return got.at(-1) }} }
const key = n => 'key-number-'+n
function full(n, mode = '1') {
  const rooms = createRooms(), pages = Array.from({length:n},page)
  const seats = pages.map((p,k) => rooms.join(p,{code:'ABCD',key:key(k),mode},0))
  return {rooms,pages,seats}
}

test('a room holds five, told of each other, and turns the sixth away', () => {
  const {rooms,pages} = full(5)
  assert.deepEqual(pages[0].got[0].data,{welcome:1,host:1,mode:'1',begun:false,here:[1],order:[1]})
  assert.deepEqual(pages[4].got[0].data,{welcome:5,host:1,mode:'1',begun:false,here:[1,2,3,4,5],order:[1,2,3,4,5]})
  assert.deepEqual(pages[0].got.slice(1).map(m => m.data.joined),[2,3,4,5])
  const sixth = page()
  assert.equal(rooms.join(sixth,{code:'ABCD',key:key(9),mode:'1'},0),null)
  assert.equal(sixth.shut,'full')
  const odd = page()
  assert.equal(rooms.join(odd,{code:'AB',key:key(9),mode:'1'},0),null)
  assert.equal(odd.shut,'bad')
})

test('what is said goes to all the others or to one, under the name of who said it', () => {
  const {pages,seats} = full(3), before = pages.map(p => p.got.length)
  seats[1].receive(pack(0,{a:1}),0)
  seats[1].receive(pack(3,{b:2}),0)
  assert.deepEqual(pages.map((p,k) => p.got.length-before[k]),[1,0,2])
  assert.deepEqual(pages[2].last(),{who:2,data:{b:2}})
  for (let n = 0; n < RATE*2; n++) seats[1].receive(pack(0,{n}),10)
  assert.ok(pages[0].got.length-before[0] <= RATE,'no page floods the rest')
})

test('a page that comes back has its place; one gone for good gives up the lead', () => {
  const {rooms,pages,seats} = full(2)
  seats[0].receive(pack(ROOM,{mode:'2',begun:true}),0)
  seats[0].leave(0)
  assert.deepEqual(pages[1].last().data,{left:1,back:true})
  const again = page(), seat = rooms.join(again,{code:'ABCD',key:key(0),mode:'2'},5000)
  assert.equal(again.got[0].data.welcome,1)
  assert.equal(again.got[0].data.host,1)
  seat.leave(6000)
  // So long all load the chapter they have just gone on to.
  rooms.tend(GRACE-1)
  assert.notEqual(pages[1].last().data.host,2)
  rooms.tend(GRACE+1)
  assert.equal(pages[1].last().data.host,2)
  rooms.tend(6000+GRACE+1)
  seats[1].receive(pack(ROOM,{bye:1}),40000)
  seats[1].leave(40000)
  assert.equal(rooms.rooms.size,0)
})

test('codes and links are easy to read out', () => {
  for (let n = 0; n < 50; n++) assert.match(codeOf(),/^[A-HJKMNP-Z2-9]{4}$/)
  assert.equal(tidy(' ab-c2 '),'ABC2')
  assert.equal(modeOf({endless:false,chapter:3,trial:true}),'3t')
  assert.equal(addressOf('http://192.168.1.9:4180/?chapter=1&phong=ABCD','2','ABCD'),'http://192.168.1.9:4180/?chapter=2&phong=ABCD')
  assert.equal(modeOf({endless:false,chapter:10,trial:true}),'10t')
  assert.equal(addressOf('http://a.b/?chapter=8&thu','10t',null),'http://a.b/?chapter=10&thu')
  assert.equal(addressOf('http://a.b/?endless&phong=ABCD','1',null),'http://a.b/?chapter=1')
})

test('scene blocks go out in plain to the home network alone', async () => {
  const block = 'http://192.168.1.9:4180/scene/0123456789abcdef-0', assets = {fetch:async () => new Response('block')}
  assert.equal(await (await where(4180,true)(new Request(block),assets)).text(),'block')
  assert.equal(where(4180,false)(new Request(block),assets),null)
  assert.equal(where(4180,true)(new Request('http://192.168.1.9:4180/index.html'),assets),null)
  const nets = {a:[{family:'IPv4',internal:true,address:'127.0.0.1'}],b:[{family:'IPv4',internal:false,address:'10.0.0.4'},{family:'IPv4',internal:false,address:'192.168.1.9'},{family:'IPv4',internal:false,address:'100.64.0.3'}]}
  assert.deepEqual(addresses(nets),['192.168.1.9','10.0.0.4'])
})

test('another is shown between his last two words, and turns the short way', () => {
  const clock = createClock(), track = createTrack([3])
  for (let k = 0; k < 10; k++) { clock.hear(100+k*.08,5+k*.08+(k%2)*.02); track.push(100+k*.08,[k,0,0,k < 5 ? 3.1 : -3.1]) }
  assert.ok(Math.abs(clock.at(5.72)-(100.72-LATE)) < .02)
  const mid = track.at(100+4.5*.08)
  assert.ok(Math.abs(mid[0]-4.5) < 1e-6)
  assert.ok(Math.abs(Math.abs(mid[3])-Math.PI) < .05,'not all the way round')
})

test('on a poor line the others are shown later, so that they never stop and leap', () => {
  // Reports a twelfth of a second apart, each kept back by up to `poor`.
  const play = poor => {
    const clock = createClock(), track = createTrack(), post = [], steps = []
    let seed = 7, was = null, last = 0
    const chance = () => (seed = seed*16807%2147483647)/2147483647
    for (let t = 0; t < 20; t += 1/12) post.push({sent:t,at:last = Math.max(last,t+.02+chance()*poor)})
    for (let now = 0; now < 19; now += 1/60) {
      while (post.length && post[0].at <= now) { const {sent} = post.shift(); clock.hear(sent,now); track.push(sent,[sent*5,0,0]) }
      const at = clock.at(now), x = at === null ? null : track.at(at)?.[0]
      if (was !== null && now > 4) steps.push((x-was)*60/5)
      was = x ?? null
    }
    return {late:clock.late,least:Math.min(...steps),most:Math.max(...steps)}
  }
  const good = play(.01), poor = play(.16)
  assert.ok(good.late <= LATE+.01,'late '+good.late)
  assert.ok(poor.late > .2 && poor.late <= LATEST,'late '+poor.late)
  for (const r of [good,poor]) assert.ok(r.least > .4 && r.most < 1.6,JSON.stringify(r))
})

function pair() {
  const motor = {position:new Vector3(),velocity:new Vector3()}, player = {down:false}, men = []
  const crew = createCrew({motor,player}), mate = crew.add({id:2,position:new Vector3(3,0,0),velocity:new Vector3(),down:false,away:false,out:false,help:0,struck() {}})
  crew.self.id = 1
  const foes = {men,clear() { men.length = 0 },strayed:() => 0,get hunters() { return men.filter(m => !m.dead).length },gate:() => ({x:40,z:0}),
    enlist(at) { const m = {on:true,dead:false,bearing:0,range:10,floor:0,march:{position:new Vector3(at.x,0,at.z)}}; men.push(m); return m },step() {}}
  const ground = {ready:true,reset() {},step() {},settle:(x,z) => [Math.floor(x),Math.floor(z)],open:() => false,height:() => 0}
  const battle = createBattle({ctx:{camera:{}},motor,lens:{kick() {}},foes,ground,kits:{list:[],add() {},clear() {},step:() => false},player,say() {},story:true,crew})
  const run = s => { for (let t = 0; t < s; t += .05) battle.step(t,.05,{x:1}) }
  battle.call({waves:1,shooters:1,skill:1})
  run(5)
  const fall = () => battle.struck(1e4,{march:{position:new Vector3(5,0,0)}})
  return {battle,player,crew,mate,men,run,fall}
}

test('one who is down can be helped up for half a minute, and is out of it after', () => {
  const {battle,player,mate,men,run,fall} = pair()
  fall()
  assert.ok(player.down)
  assert.equal(battle.state,'fight')
  run(BLEED-10)
  mate.help = 1
  run(20)
  assert.ok(!battle.out,'no blood is lost while he is seen to')
  battle.rise()
  assert.ok(!player.down && battle.health > 0)
  mate.help = 0
  fall()
  run(BLEED+1)
  assert.ok(battle.out && battle.state === 'fight')
  // The fight won without him, he is back at his teammate's side.
  let back = 0
  battle.back = () => back++
  for (const m of men) { m.dead = true; battle.hit({part:'body',man:m},true) }
  run(8)
  assert.equal(back,1)
  assert.ok(!player.down && !battle.out)
})

test('not helped, he comes back by himself in the midst of any fight, the later the oftener', () => {
  const {battle,player,mate,run,fall} = pair()
  let back = 0
  battle.back = () => { back++; assert.ok(!player.down,'on his feet as he is put there') }
  // The fight goes on all the while; so it does in a house, and with who duels them.
  battle.duel = battle.indoors = true
  for (const [n,after] of [45,60,75,90,90].entries()) {
    assert.equal(awayFor(n+1),after)
    fall()
    run(BLEED+.5)
    assert.ok(battle.out && Math.abs(battle.due-(after-BLEED-.5)) < .3,'he is told how long: '+battle.due)
    run(after-BLEED-2)
    assert.ok(player.down && back === n)
    run(2.5)
    assert.ok(!player.down && !battle.out && back === n+1 && battle.state === 'fight')
    assert.equal(battle.health,SPARE)
  }
  // The next task begins with a clean sheet (soldier/index.js).
  battle.falls = 0
  fall()
  run(46)
  assert.ok(!player.down)
  // With nobody up to come back to he waits, and it is not his time that saves them.
  fall()
  run(BLEED+5)
  mate.away = true
  run(1)
  assert.equal(battle.state,'lost')
  run(60)
  assert.ok(player.down)
})

test('he is put by the other where nobody sees him, with nothing between the two', () => {
  const wall = 1.5, motor = {feet:{below:(x,y,z) => ({y:0}),clear:() => true},geo:{cast:(a,b) => { const d = a.distanceTo(b); return a.x < wall && b.x > wall ? 0 : d }}}
  const at = lee(motor,[0,0,0],2,p => p.z > 1)
  assert.ok(at && at[2] > 1 && at[0] < wall && Math.hypot(at[0],at[2]) < 5)
  assert.equal(lee(motor,[0,0,0],2,() => false),null)
  assert.equal(lee({...motor,feet:{...motor.feet,clear:() => false}},[0,0,0],2,() => true),null)
})

test('only when all are down is the fight lost', () => {
  const {battle,mate,run,fall} = pair()
  fall()
  run(1)
  assert.equal(battle.state,'fight')
  mate.down = true
  run(1)
  assert.equal(battle.state,'lost')
})

test('level votes go to whoever helped most up', () => {
  assert.equal(verdict({1:'truth',2:'silence'},{2:1}),'silence')
  assert.equal(verdict({1:'truth',2:'silence'},{}),'truth')
  assert.equal(verdict({1:'truth',2:'silence',3:'truth'},{2:9}),'truth')
})
