// How well the game runs with so many in one room, measured on one machine:
// one real page and the rest bots, small programs that join by the real
// protocol and say what a player's page says, as often as it does.
//
//   npx vite build --mode trial          (--sourcemap --outDir out/maps: a profile with names, see profile.mjs)
//   node tools/soldier/five.mjs --fight hill --players 5 [--as host|mate]
//     [--build trial[,before]] [--turns 2] [--secs 15] [--quiet] [--profile out/hill.cpuprofile] [--shot out/hill.png]
//     [--seen near|all] [--down 4] [--most 4] [--w 1440 --h 900 --dpr 2] [--url '&quality=high'] [--net] [--line wifi|web|poor]
//
// Fights: well (chapter 2, houses full of guards about it), quay and boxes (3, the duel), barge (3, the six and the bomb), pier (3, the officer runs), prison (5, room by room), gate and hill (4), lane and market (6, the duel), yard (6), smoke and blades (8, the duel), square (7), staff (9), cage
// and lawn (10). `--as mate`: the real page is a follower, and the room's
// maker another one, as small and light as a page can be. `--build a,b`:
// several builds (out/a, out/b), by turns, so that what else the machine does
// meets them alike. `--down 4`: one of them is felled every four seconds, so
// that others come; without it they stand whatever they are hit with.
// `--most 4`: no more than so many of them at a time, whatever growth.js says.
// `--quiet`: no one talks. `--line`: the way between the server and all but
// the room's maker, who is where the server is: 5 ms, 60 +- 20, or 150 +- 60
// with a stall of 300 now and then; in order, as TCP has it. `--line cloud`:
// the real way over the internet and back, through a Cloudflare tunnel that is
// open, to anyone who has its chance name, for as long as this runs.
//
// Milliseconds are the main thread's in one drawn frame: the game's own
// work (its paint, and what comes in over the line). "task" is all the main
// thread did, a frame's share, the browser's part with it. Bytes are counted
// at the server, with the frames' heads.
import {spawn} from 'node:child_process'
import {Resolver,resolve4,resolveNs} from 'node:dns/promises'
import {connect,createServer as gateway} from 'node:net'
import {loadavg} from 'node:os'
import {writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {chromium} from 'playwright-core'
import {serve} from '../../scripts/serve.mjs'
import {createRooms,pack,unpack,LONGEST,ROOM} from '../../src/squad/room.js'
import {SAYS,TOLD} from '../../src/squad/way.js'
import {frame,spoken,OPUS,STATE,MIC,EAR,CAN} from '../../src/squad/voice-wire.js'
import {ABOUT} from '../../src/soldier/growth.js'
import {GATE} from '../../src/soldier/story/isle.js'
import {upgrade} from '../crowd/socket.mjs'

const CODE = 'BOTS'
// `find`: the beat; `at`, where they stand; `wait`, seconds till all of the
// enemy are there.
export const FIGHTS = {
  well:{chapter:2,rolls:{},facts:{},find:b => b.kind === 'clear' && b.place === 'well',at:[-1178,-19,1218],wait:20},
  quay:{chapter:3,rolls:{},facts:{barge:'saved'},find:b => b.kind === 'boss' && b.phase === 1,at:[78,-19,-1958],wait:8},
  boxes:{chapter:3,rolls:{},facts:{barge:'saved'},find:b => b.kind === 'boss' && b.phase === 2,at:[78,-19,-1958],wait:6},
  barge:{chapter:3,rolls:{},facts:{},find:b => b.kind === 'go' && b.folk === 'aboard',at:[61,-19,-1976],wait:16},
  pier:{chapter:3,rolls:{},facts:{barge:'saved'},find:b => b.officer === 'runs',at:[78,-19,-1984],wait:4},
  prison:{chapter:5,rolls:{},facts:{},find:b => b.kind === 'break' && b.unless === 'prison-clear',at:[GATE[0],GATE[2]+.1,GATE[1]],wait:16},
  gate:{chapter:4,rolls:{out:1},facts:{brother:'bound',kyoto:'loud',below:8},find:b => b.kind === 'clear' && b.top === 1,at:[-509,-19.1,-1052],wait:34},
  hill:{chapter:4,rolls:{out:0},facts:{brother:'bound',kyoto:'loud',below:8},find:b => b.kind === 'clear' && b.top === 0,at:[-416,4.9,-944],wait:34},
  lane:{chapter:6,rolls:{},facts:{brother:'dead'},find:b => b.kind === 'boss' && b.phase === 1,at:[4109.5,-19,-262],wait:8},
  market:{chapter:6,rolls:{},facts:{brother:'dead'},find:b => b.kind === 'boss' && b.phase === 2,at:[4110,-19,-340],wait:6},
  yard:{chapter:6,rolls:{},facts:{engineer:null},find:b => b.duel?.at === 'north',at:[4489,-18.6,-285.6],wait:22},
  smoke:{chapter:8,rolls:{},facts:{grid:'lit'},find:b => b.kind === 'boss' && b.phase === 1,at:[-318,-19.1,-93],wait:6},
  blades:{chapter:8,rolls:{},facts:{grid:'dark'},find:b => b.kind === 'boss' && b.phase === 2,at:[-318,-19.1,-93],wait:6},
  doors:{chapter:8,rolls:{night:0},facts:{folk:'saved'},find:b => b.kind === 'wipe',at:[-187.4,-19,-81],wait:12},
  square:{chapter:7,rolls:{tank:0},facts:{khoi:'free',arms:'loose'},find:b => b.kind === 'break' && b.when?.arms === 'loose',at:[-40,-19.1,-60],wait:22},
  staff:{chapter:9,rolls:{},facts:{ally:'alone'},find:b => b.kind === 'post' && b.post === 'h',at:null,post:'h',wait:14},
  cage:{chapter:10,rolls:{cell:0},facts:{},find:b => b.kind === 'clear' && b.place === 'vy',at:[-570,56.9,1252],wait:12},
  lawn:{chapter:10,rolls:{lawn:0},facts:{arms:'loose'},find:b => b.kind === 'fight' && b.when?.arms === 'loose',at:[-360,-19.1,1279],wait:20}
}
// One way, in milliseconds; and how often a second it stalls.
export const LINES = {wifi:{ms:5,by:2},web:{ms:60,by:20},poor:{ms:150,by:60,stall:300,often:.15}}
const FLAGS = ['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--mute-audio','--enable-precise-memory-info','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']
const sleep = ms => new Promise(done => setTimeout(done,ms))

// The build, with rooms in it, and every byte counted by whose it is.
export async function house(build) {
  const server = await serve(build,0,'127.0.0.1',{}), rooms = createRooms(), seats = new Map()
  server.on('upgrade',(req, socket) => {
    socket.on('error',() => {})
    const conn = upgrade(req,socket,{most:LONGEST,backlog:1024*1024})
    if (!conn) return
    const ask = Object.fromEntries(new URL(req.url,'http://x').searchParams), send = conn.send, count = {up:0,down:0,voiceUp:0,voiceDown:0,n:0,kinds:{},waits:0}
    conn.send = (bytes, full) => { const was = conn.written, sent = send(bytes,full); count.down += conn.written-was; if (spoken(bytes)) count.voiceDown += conn.written-was; count.waits = Math.max(count.waits,socket.writableLength); return sent }
    const seat = rooms.join(conn,ask,Date.now())
    if (!seat) return
    count.conn = conn
    seats.set(seat.id,count)
    conn.onMessage = bytes => {
      const size = bytes.length+(bytes.length < 126 ? 6 : 8)
      count.up += size; count.n++
      if (spoken(bytes)) count.voiceUp += size
      else { const kind = /^\{"(\w+)"/.exec(new TextDecoder().decode(bytes.subarray(1,40)))?.[1] ?? '?'; count.kinds[kind] = (count.kinds[kind] ?? 0)+size }
      seat.receive(bytes,Date.now())
    }
    conn.onClose = () => seat.leave(Date.now())
  })
  return {server,rooms,seats,port:server.address().port,close() { server.close(); server.closeAllConnections() }}
}
// A line to it that takes its time: only the room's own socket is held back.
export async function wire(port, {ms, by = 0, stall = 0, often = 0}) {
  // No more than so much is on its way at once; the rest waits at the sender.
  const WINDOW = 65536
  const server = gateway(near => {
    const far = connect(port,'127.0.0.1'), t0 = {}
    let slow = null
    near.setNoDelay(true); far.setNoDelay(true)
    const way = (from, to, key) => {
      // One after the other: timers of their own could change places by a
      // millisecond, and what TCP brings is never out of order.
      let due = 0, flying = 0, timer = null
      const under = [], pump = () => {
        timer = null
        while (under.length && under[0].due <= performance.now()) {
          const {chunk} = under.shift()
          flying -= chunk.length
          if (!to.destroyed) to.write(chunk)
        }
        if (flying < WINDOW) from.resume()
        if (under.length) timer = setTimeout(pump,Math.max(1,under[0].due-performance.now()))
        else if (from.destroyed) to.end()
      }
      from.on('data',chunk => {
        if (slow === null && key === 'up') slow = chunk.subarray(0,12).toString().startsWith('GET /squad')
        if (!slow) { if (!to.write(chunk)) { from.pause(); to.once('drain',() => from.resume()) } return }
        const now = performance.now(), late = ms+(Math.random()*2-1)*by+(Math.random() < often/20 ? stall : 0)
        due = Math.max(due,now+late)
        if ((flying += chunk.length) > WINDOW) from.pause()
        under.push({chunk,due})
        timer ??= setTimeout(pump,Math.max(1,due-now))
      })
      from.on('close',() => { if (!under.length) to.destroy() }); from.on('error',() => to.destroy())
    }
    way(near,far,'up'); way(far,near,'down')
  })
  await new Promise(done => server.listen(0,'127.0.0.1',done))
  return {port:server.address().port,close:() => server.close()}
}

// A tunnel to it, by a name of chance, and how long there and back takes.
export async function tunnel(port) {
  const run = spawn('cloudflared',['tunnel','--no-autoupdate','--url',`http://127.0.0.1:${port}`],{stdio:['ignore','ignore','pipe']})
  const close = () => run.kill()
  process.once('exit',close)
  let said = ''
  const base = await new Promise((done, no) => { run.on('error',no); run.on('exit',() => no(new Error('cloudflared: '+said.slice(-400)))); run.stderr.on('data',d => { said += d; const at = /https:\/\/(?!api\.)[a-z0-9-]+(?:\.[a-z0-9-]+)*\.trycloudflare\.com/.exec(said); if (at && /Registered tunnel connection/.test(said)) done(at[0]) }); setTimeout(() => no(new Error('no tunnel')),40000).unref() })
  // Asked for too soon, a name is remembered as unknown for minutes: only who
  // hands the names out is asked till it is there, some ten seconds.
  const names = new Resolver()
  names.setServers((await Promise.all((await resolveNs(new URL(base).hostname.replace(/^[^.]+\./,''))).slice(0,2).map(n => resolve4(n)))).flat())
  for (let k = 0; k < 20 && !await names.resolve4(new URL(base).hostname).catch(() => null); k++) await sleep(2000)
  await sleep(1500)
  const there = []
  for (let k = 0; k < 40 && there.length < 12; k++) { const t = performance.now(); try { const r = await fetch(base+'/favicon.ico?'+k,{method:'HEAD'}); if (r.status < 500) there.push(performance.now()-t); else await sleep(1000) } catch { await sleep(1500) } }
  if (there.length < 12) { close(); throw new Error('the tunnel does not answer') }
  return {base,there:there.slice(2),place:/location=(\w+)/.exec(said)?.[1],close}
}

// One who plays as far as the others can tell. `spot` {x, y, z}: about where.
export function bot(base, mode, k, {talks = true} = {}) {
  const ws = new WebSocket(`${base.replace('http','ws')}/squad?code=${CODE}&key=bot-number-${k}&mode=${mode}`,{headers:{origin:base}})
  ws.binaryType = 'arraybuffer'
  const me = {id:0,host:1,men:[],spot:null,shots:0,close:() => { me.over = true; clearInterval(own); clearInterval(voice); ws.close() }}
  const send = (who, data) => ws.readyState === 1 && ws.send(pack(who,data)), t0 = performance.now(), cut = v => Math.round(v*100)/100
  let got = 0, told = 0, tells = 0
  ws.onclose = e => { if (!me.over) console.log(`   bot ${k} is gone: ${e.code} ${e.reason}`) }
  ws.onmessage = e => {
    const bytes = new Uint8Array(e.data)
    if ((got += bytes.length)-told >= SAYS || performance.now()-tells >= TOLD) { told = got; tells = performance.now(); send(ROOM,{got}) }
    if (spoken(bytes)) return
    const m = unpack(bytes)
    if (m?.data.welcome) { me.id = m.data.welcome; me.host = m.data.host; send(0,{look:{n:'Bot '+me.id,c:null}}); if (talks) ws.send(frame({kind:STATE,body:[MIC|EAR|CAN]})) }
    if (m?.data.fight) me.men = m.data.fight.f
  }
  let due = 0, seq = 0, words = 0
  // As a page does: about 15 times a second, a round every tenth of a second
  // while he fires, which he does some of the time, and now and then a hit.
  const own = setInterval(() => {
    const t = (performance.now()-t0)/1000, {spot} = me
    if (!spot || !me.id) return
    const x = spot.x+1.4*Math.sin(t*.7+k), z = spot.z+1.4*Math.cos(t*.5+k), foe = me.men[(Math.floor(t/3)+k)%(me.men.length || 1)]
    const yaw = foe ? Math.atan2(-(foe[3]-x),-(foe[5]-z)) : t%6, fires = (t+k*1.7)%4 < 1.6 && !!foe, at = foe ? [foe[3],foe[4]+1.2,foe[5]] : [x-20*Math.sin(yaw),spot.y+1,z-20*Math.cos(yaw)]
    const o = {t:cut(performance.now()/1000),p:[x,spot.y,z,yaw+Math.PI,yaw,.03,1.2,0,.4,1.3,.2,0].map(cut),f:foe ? 1 : 0,m:0,h:.8,n:me.shots,v:5,o:at.map(cut)}
    if (fires && (due += .066) > .1) { due = 0; me.shots++; o.r = [at.map(v => cut(v+Math.random()-.5))]; if (me.shots%4 === 0) send(me.host,{hit:[foe[0],foe[1]],d:17,p:at.map(cut),w:[cut(-Math.sin(yaw)),0,cut(-Math.cos(yaw))],b:'body'}) }
    send(0,{me:o})
  },1000/15)
  // Speech at 24 kbit/s, 25 packets a second, two seconds in five.
  const voice = setInterval(() => { if (!talks || !me.id || (performance.now()/1000+k*2)%5 > 2) return; words++; ws.send(frame({kind:OPUS,seq:seq++&65535,fresh:words === 1,body:crypto.getRandomValues(new Uint8Array(110+Math.floor(Math.random()*20)))})) },40)
  return me
}

// In the page, before anything of it: what each drawn frame costs, and how
// evenly the others move: the greatest step any of them takes in a frame,
// against what his pace allows.
function meter() {
  const m = globalThis.__five = {on:false,ms:[],gaps:[],line:0,heap:0,tall:[],leaps:0,stands:0,still:0,seen:0,queue:0,why:[]}
  let last = 0, memory = 0
  const raf = requestAnimationFrame.bind(window), was = new Map(), socket = {it:null}
  // What came of each man last, and the moment of the maker's that is shown.
  const heard = track => {
    if (track.heard) return track.heard
    const {push,at} = track, h = track.heard = {t:0,p:null,q:null,gap:0,now:0}
    track.push = (t, v) => { if (t > h.t) { h.gap = t-h.t; h.q = h.p; h.p = v; h.t = t } push(t,v) }
    track.at = t => { h.now = t; return at(t) }
    return h
  }
  // Why it was so: at a leap or a stop, his way in the maker's own words.
  const told = (what, key, h, d, v, p) => { if (m.why.length < 60) m.why.push({what,key,at:Math.round(performance.now()),d:+d.toFixed(2),v:+v.toFixed(1),
    late:h && +(h.now-h.t).toFixed(2),gap:h && +h.gap.toFixed(2),off:h?.p && +Math.hypot(h.p[0]-p.x,h.p[2]-p.z).toFixed(2),pace:h?.q && +(Math.hypot(h.p[0]-h.q[0],h.p[2]-h.q[2])/h.gap).toFixed(1)}) }
  function watch(dt) {
    const s = globalThis.__m?.soldier
    if (!s) return
    const all = [...s.squad.mates.map(o => ['m'+o.id,o.position,!o.known || o.away || o.down]),...s.foes.men.map(o => ['f'+o.name+':'+o.gen,o.march.position,!o.on || o.dead || !!o.aboard,s.squad.following && o.track ? heard(o.track) : null])]
    for (const [key,p,off,h] of all) {
      const q = was.get(key)
      if (off) { was.delete(key); continue }
      if (q) {
        const d = Math.hypot(p.x-q.x,p.z-q.z), v = d/dt
        m.seen++
        // Faster than anyone runs; and a dead stop from a run, then on again.
        if (v > 13 && d > .12) { m.leaps++; told('leap',key,h,d,v,p) }
        // `still`: he has simply come to where the maker has him stand.
        if (q.v > 1.5 && d === 0) { if (h?.p && Math.hypot(h.p[0]-p.x,h.p[2]-p.z) < .02) m.still++; else { m.stands++; if (!q.n++) told('stop',key,h,d,q.v,p) } } else q.n = 0
        q.x = p.x; q.z = p.z; if (d > 0) q.v = v
      } else was.set(key,{x:p.x,z:p.z,v:0,n:0})
    }
  }
  window.requestAnimationFrame = f => raf(t => {
    const a = performance.now()
    f(t)
    const b = performance.now()
    if (b-a < .4 && f !== m.f) return
    m.f = f
    if (m.on) { m.ms.push(b-a+m.line); if (last) { m.gaps.push(a-last); watch((a-last)/1000) } const now = performance.memory.usedJSHeapSize; if (now > memory && memory) m.heap += now-memory; memory = now; if (b-a > 20) m.tall.push([+(b-a).toFixed(0),Math.round(a)]); m.queue = Math.max(m.queue,socket.it?.bufferedAmount ?? 0) }
    m.line = 0
    last = a
  })
  const {set,get} = Object.getOwnPropertyDescriptor(WebSocket.prototype,'onmessage')
  Object.defineProperty(WebSocket.prototype,'onmessage',{get,set(f) { socket.it = this; set.call(this,e => { const a = performance.now(); f.call(this,e); m.line += performance.now()-a }) }})
}
async function page(browser, url, {w, h, dpr}, errors, metered) {
  const p = await (await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr})).newPage()
  p.on('pageerror',e => errors.push((e.stack ?? String(e)).slice(0,500)))
  if (metered) await p.addInitScript(meter)
  await p.goto(url)
  await p.waitForSelector('#dawn.ready,#dawn.error',{timeout:90000,state:'attached'})
  await p.waitForFunction(() => globalThis.__m?.soldier,null,{timeout:30000})
  await p.mouse.click(w/2,h/2)
  return p
}
const median = (list, q = .5) => list.length ? [...list].sort((a,b) => a-b)[Math.min(list.length-1,Math.floor(list.length*q))] : 0

export async function run({fight, players = 5, as = 'host', build = 'trial', secs = 15, down = 0, talks = true, w = 1440, h = 900, dpr = 2, profile = null, shot = null, url = '', seen = 'near', way = null, most = 0, probe = null}) {
  const plan = FIGHTS[fight], errors = [], place = await house(build), slow = way === 'cloud' ? await tunnel(place.port) : way ? await wire(place.port,LINES[way]) : null, flags = {headless:true,channel:'chrome',args:FLAGS}
  const browsers = [await chromium.launch(flags)], bots = [], door = base => `${base}/?chapter=${plan.chapter}&thu`+(players > 1 ? '&phong='+CODE : ''), home = `http://127.0.0.1:${place.port}`, out = slow?.base ?? (slow ? `http://127.0.0.1:${slow.port}` : home)
  if (slow?.there) console.log(`   ${slow.base} (${slow.place}): there and back ${median(slow.there).toFixed(0)} ms, at most ${Math.max(...slow.there).toFixed(0)}`)
  try {
    const mate = as === 'mate'
    if (mate) browsers.push(await chromium.launch(flags))
    const host = await page(mate ? browsers[1] : browsers[0],door(home)+(mate ? '&quality=low' : url),mate ? {w:320,h:200,dpr:1} : {w,h,dpr},errors,!mate)
    const real = mate ? await page(browsers[0],door(out)+url,{w,h,dpr},errors,true) : host
    for (let k = mate ? 2 : 1; k < players; k++) { bots.push(bot(out,plan.chapter+'t',k,{talks})); await sleep(120) }
    await sleep(1500)
    const fewer = most ? ABOUT[Math.min(ABOUT.length,players)-1]-most : 0
    await host.evaluate(([plan,find,players,fewer]) => {
      const s = __m.soldier, {story,battle,foes,motor,camps} = s, {now} = story, f = (0,eval)('('+find+')')
      Object.assign(now.run.rolls,plan.rolls)
      Object.assign(now.facts,plan.facts)
      const k = story.chapter.beats.findIndex(b => f(b) && (!b.roll || now.run.rolls[b.roll[0]] === b.roll[1])), c = camps?.list.find(c => c.id === plan.post)
      const at = plan.at ?? [c.x-14,-19.1,c.z-14]
      now.save = {at:k,spot:{position:at,yaw:0,pitch:.04},facts:{...now.facts}}
      story.back(players,false)
      motor.reset(motor.position.clone().set(...at),0)
      __m.five = {at,down:0}
      // Held there: the game sets it anew with every team.
      if (fewer) Object.defineProperty(foes,'fewer',{get:() => fewer,set() {}})
      setInterval(() => { battle.health = 100; if (now.limit > 0) now.limit = 200; if (now.line) now.line.left = Math.min(now.line.left,.3); if (!__m.five.free) for (const m of foes.men) if (m.on && !m.dead) m.hp = Math.max(m.hp,900) },100)
    },[{...plan,find:null},String(plan.find),players,fewer])
    await sleep(2500)
    // About the maker, a few metres apart, where one can stand.
    const spots = await host.evaluate(() => { const {ground,motor} = __m.soldier, p = motor.position, out = []; for (let k = 0; k < 40 && out.length < 4; k++) { const a = k*2.4, r = 3+k*.25, s = ground.settle(p.x+Math.cos(a)*r,p.z+Math.sin(a)*r); if (s && out.every(o => Math.hypot(o.x-s[0]-.5,o.z-s[1]-.5) > 2) && Math.abs(ground.height(s[0]+.5,s[1]+.5)-p.y) < 2) out.push({x:s[0]+.5,y:ground.height(s[0]+.5,s[1]+.5),z:s[1]+.5}) } while (out.length < 4) out.push({x:p.x+out.length+1,y:p.y,z:p.z}); return out })
    bots.forEach((b,k) => { b.spot = spots[mate ? k+1 : k] })
    if (mate) await real.evaluate(([at]) => { const s = __m.soldier; s.motor.reset(s.motor.position.clone().set(at.x,at.y+.1,at.z),0); setInterval(() => { s.battle.health = 100 },100) },[spots[0]])
    // He looks at the nearest, or at one after the other, and fires.
    await real.evaluate(seen => {
      const s = __m.soldier; let k = 0
      setInterval(() => { const p = s.motor.position, men = s.foes.men.filter(m => m.on && !m.dead); if (!men.length) return; const m = seen === 'near' ? men.reduce((a,b) => a.march.position.distanceTo(p) < b.march.position.distanceTo(p) ? a : b) : men[Math.floor(k++/60)%men.length], q = m.march.position, to = Math.atan2(-(q.x-p.x),-(q.z-p.z)), off = Math.atan2(Math.sin(to-s.lens.yaw),Math.cos(to-s.lens.yaw)); s.lens.yaw += off*.12; s.lens.pitch += (Math.atan2(q.y-p.y,Math.hypot(q.x-p.x,q.z-p.z))-s.lens.pitch)*.12 },50)
      const pull = on => document.querySelector('canvas').dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup',{button:0,buttons:on ? 1 : 0,bubbles:true}))
      setInterval(() => { pull(true); setTimeout(() => pull(false),900) },2200)
    },seen)
    await sleep(plan.wait*1000)
    // `probe`: something more to be done or noted there, for other tools; what
    // it leaves in __five.note is handed back.
    if (probe) await host.evaluate(probe)
    if (down) await host.evaluate(every => { const s = __m.soldier; __m.five.free = true; setInterval(() => { const m = s.foes.men.find(m => m.on && !m.dead && !m.safe); if (m) { const prey = {man:m,damage:9999,at:m.march.position.clone().setY(m.march.position.y+1.2),part:'body'}; s.battle.hit(prey,s.foes.wound(prey,s.motor.position.clone().set(0,0,-1))) } },every*1000) },down)
    const cdp = await real.context().newCDPSession(real)
    await cdp.send('Performance.enable')
    if (profile) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval',{interval:200}); await cdp.send('Profiler.start') }
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name,m.value])), a = await metrics(), copy = c => ({...c,conn:null,kinds:{...c.kinds}}), before = new Map([...place.seats].map(([id,c]) => [id,copy(c)])), began = performance.now()
    for (const c of place.seats.values()) c.waits = 0
    await real.evaluate(() => { const m = __five; Object.assign(m,{ms:[],gaps:[],heap:0,tall:[],leaps:0,stands:0,still:0,seen:0,queue:0,why:[],on:true}); m.men = []; m.count = setInterval(() => m.men.push(__m.soldier.foes.men.filter(x => x.on && !x.dead).length),250) })
    await sleep(secs*1000)
    const got = await real.evaluate(() => { const m = __five; m.on = false; clearInterval(m.count); return {ms:m.ms,gaps:m.gaps,heap:m.heap,tall:m.tall,men:m.men,leaps:m.leaps,stands:m.stands,still:m.still,why:m.why,seen:m.seen,queue:m.queue,mates:__m.soldier.squad.mates.length,at:__m.soldier.story.now.at} })
    const note = probe ? await host.evaluate(() => __m.five.note) : null
    const b = await metrics(), span = (performance.now()-began)/1000
    if (profile) writeFileSync(profile,JSON.stringify((await cdp.send('Profiler.stop')).profile))
    if (shot) await real.screenshot({path:shot})
    const net = [...place.seats].map(([id,c]) => { const o = before.get(id), per = k => (c[k]-o[k])/span/1000; return {id,up:per('up'),down:per('down'),voiceUp:per('voiceUp'),voiceDown:per('voiceDown'),n:(c.n-o.n)/span,waits:c.waits,dropped:c.conn.dropped,kinds:Object.fromEntries(Object.entries(c.kinds).map(([k,v]) => [k,+((v-(o.kinds[k] ?? 0))/span/1000).toFixed(2)]))} })
    return {build,fight,players,as,way,frames:got.ms.length,fps:got.ms.length/span,median:median(got.ms),p95:median(got.ms,.95),p99:median(got.ms,.99),worst:Math.max(...got.ms),late:got.gaps.filter(g => g > 33.5).length,over:got.ms.filter(m => m > 33).length,task:(b.TaskDuration-a.TaskDuration)*1000/got.ms.length,heap:got.heap/span/1e6,men:got.men.reduce((n,m) => n+m,0)/(got.men.length || 1),most:Math.max(...got.men),mates:got.mates,at:got.at,leaps:got.leaps,stands:got.stands,still:got.still,why:got.why,seen:got.seen,queue:got.queue,tall:got.tall,net,errors,note}
  } finally { for (const b of bots) b.close(); for (const b of browsers) await b.close(); slow?.close(); place.close() }
}

export const line = r => `${r.build.padEnd(7)} ${r.fight.padEnd(8)} ${r.players} ${r.as.padEnd(4)}${r.way ? ' '+r.way : ''} men ${r.men.toFixed(1)} (most ${r.most})  median ${r.median.toFixed(1)}  p95 ${r.p95.toFixed(1)}  p99 ${r.p99.toFixed(1)}  worst ${r.worst.toFixed(0)}  over 33: ${r.over}  gaps ${r.late}/${r.frames}  fps ${r.fps.toFixed(0)}  task ${r.task.toFixed(1)}  garbage ${r.heap.toFixed(1)} MB/s  leaps ${r.leaps} stands ${r.stands} (and come to rest ${r.still}) of ${r.seen}  load ${loadavg()[0].toFixed(0)}${r.errors.length ? '  ERRORS '+r.errors.length+' '+r.errors[0] : ''}`

if (import.meta.main) {
  const {values:v} = parseArgs({options:{fight:{type:'string',default:'hill'},players:{type:'string',default:'5'},as:{type:'string',default:'host'},build:{type:'string',default:'trial'},turns:{type:'string',default:'1'},secs:{type:'string',default:'15'},quiet:{type:'boolean',default:false},profile:{type:'string'},shot:{type:'string'},down:{type:'string',default:'0'},seen:{type:'string',default:'near'},w:{type:'string',default:'1440'},h:{type:'string',default:'900'},dpr:{type:'string',default:'2'},url:{type:'string',default:''},net:{type:'boolean',default:false},why:{type:'boolean',default:false},line:{type:'string'},most:{type:'string',default:'0'}}})
  const all = [], name = r => [r.build,r.fight,r.players,r.as,r.way ?? ''].join(' ')
  for (let k = 0; k < +v.turns; k++) for (const fight of v.fight.split(',')) for (const players of v.players.split(',')) for (const way of (v.line ?? '').split(',')) for (const build of k%2 ? v.build.split(',').reverse() : v.build.split(',')) {
    const r = await run({fight,players:+players,as:v.as,build,secs:+v.secs,down:+v.down,talks:!v.quiet,w:+v.w,h:+v.h,dpr:+v.dpr,profile:v.profile,shot:v.shot,url:v.url,seen:v.seen,way:way || null,most:+v.most})
    all.push(r)
    console.log(line(r))
    if (r.tall.length) console.log('   tall frames, [ms, at]:',JSON.stringify(r.tall.slice(0,12)))
    if (v.why) for (const w of r.why) console.log('  ',JSON.stringify(w))
    if (v.net) for (const s of r.net) console.log(`   seat ${s.id} up ${s.up.toFixed(1)} (voice ${s.voiceUp.toFixed(1)}) down ${s.down.toFixed(1)} (voice ${s.voiceDown.toFixed(1)}) kB/s, ${s.n.toFixed(0)} said a second, waited ${s.waits} B, dropped ${s.dropped}`,JSON.stringify(s.kinds))
  }
  if (+v.turns > 1) for (const key of new Set(all.map(name))) { const own = all.filter(r => name(r) === key), mid = k => median(own.map(r => r[k])); console.log('=',key,'median',mid('median').toFixed(1),'p95',mid('p95').toFixed(1),'worst',Math.max(...own.map(r => r.worst)).toFixed(0),'task',mid('task').toFixed(1),'men',mid('men').toFixed(1)) }
  process.exit()
}
