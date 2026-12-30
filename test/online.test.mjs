// The way in from outside: npm run online, and what the waiting room makes of it.
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {createTunnel} from '../scripts/online.mjs'
import {where} from '../scripts/squad.mjs'
import {createWhere} from '../src/squad/where.js'

const BASE = 'https://four-chance-words-here.trycloudflare.com'
const turn = () => new Promise(done => setImmediate(done))
function stage({names = () => true, missing = false, base = BASE} = {}) {
  let t = 0
  const runs = [], told = []
  const tunnel = createTunnel({port:4999,clock:() => t,patience:600e3,say:(what,now) => told.push([what,now.state,now.url]),
    run(...args) {
      const child = Object.assign(new EventEmitter(),{args,stderr:new EventEmitter(),killed:false,kill() { child.killed = true }})
      runs.push(child)
      if (missing) queueMicrotask(() => child.emit('error',Object.assign(new Error('x'),{code:'ENOENT'})))
      return child
    },
    find:async asked => async host => { assert.equal(host,new URL(base).hostname); assert.equal(asked,host); return names(t) },
    check:async () => true,
    wait:async ms => { t += ms; await turn() }})
  return {tunnel,runs,told,get t() { return t }}
}
const settle = async (s, state) => { for (let i = 0; i < 400 && s.tunnel.now.state !== state; i++) await turn() }

test('the link is given only once others can find its name', async () => {
  const s = stage({names:t => t >= 120e3})
  s.tunnel.open()
  assert.deepEqual(s.runs[0].args,['tunnel','--no-autoupdate','--protocol','http2','--url','http://127.0.0.1:4999'])
  s.runs[0].stderr.emit('data','INF |  '+BASE+'  |\n')
  await turn()
  assert.equal(s.told.length,0,'a name, but no line yet')
  s.runs[0].stderr.emit('data','INF Registered tunnel connection connIndex=0\n')
  assert.deepEqual(s.told[0],['named','opening',null])
  await settle(s,'open')
  assert.equal(s.tunnel.now.url,BASE)
  assert.ok(s.t >= 120e3)
  s.tunnel.close()
  assert.ok(s.runs[0].killed)
})
test('a name one step lower is taken whole, and the address of the service is no name', async () => {
  const base = 'https://four-chance-words-here.z1.trycloudflare.com', s = stage({base})
  s.tunnel.open()
  s.runs[0].stderr.emit('data','INF asked https://api.trycloudflare.com/tunnel\nINF |  '+base+'  |\nINF Registered tunnel connection connIndex=0\n')
  await settle(s,'open')
  assert.equal(s.tunnel.now.url,base)
  s.tunnel.close()
})
test('one that ends is opened anew; without cloudflared, or without a name, he is told', async () => {
  const s = stage()
  s.tunnel.open()
  s.runs[0].stderr.emit('data',BASE+' Registered tunnel connection')
  await settle(s,'open')
  s.runs[0].emit('exit',1)
  for (let i = 0; i < 20; i++) await turn()
  assert.equal(s.runs.length,2)
  assert.deepEqual(s.tunnel.now.state,'opening')
  assert.ok(s.told.some(([what]) => what === 'lost'))
  s.tunnel.close()
  s.runs[1].emit('exit',0)
  await turn()
  assert.equal(s.runs.length,2,'closed is closed')

  const none = stage({missing:true})
  await none.tunnel.open()
  assert.deepEqual(none.told,[['missing','failed',null]])
  assert.equal(none.runs.length,1)

  const nameless = stage({names:() => false}), all = nameless.tunnel.open()
  nameless.runs[0].stderr.emit('data',BASE+' Registered tunnel connection')
  await all
  assert.equal(nameless.told.at(-1)[0],'failed')
  assert.ok(nameless.runs[0].killed)
})
test('the server says how it stands, and the link of the waiting room follows', async () => {
  let now = {state:'opening',url:null,since:130}
  const route = where(4999,true,() => now), later = []
  let changes = 0
  const w = createWhere({ask:async () => route(new Request('http://localhost:4999/squad/where')),changed:() => changes++,later:f => later.push(f),place:new URL('http://localhost:4999/play?mode=4')})
  await w.ask()
  await w.ask()
  assert.equal(later.length,1,'one round of asking, however often the room opens')
  assert.match(w.line,/khoảng 5 phút \(đã 2 phút\)/)
  assert.ok(!w.base.includes('trycloudflare'))
  now = {state:'open',url:BASE,since:200}
  later.shift()()
  await turn(); await turn()
  assert.equal(w.base,BASE+'/play?mode=4')
  assert.equal(later.length,0)
  assert.equal(changes,3)
  now = {state:'failed',url:null,since:900}
  await w.ask()
  assert.match(w.line,/cùng wifi/)
})
test('a server for the wifi alone, for oneself alone, and one without rooms', async () => {
  const of = async (route, href) => { const w = createWhere({ask:async () => route ? route(new Request('http://x/squad/where')) : new Response('',{status:404}),place:new URL(href)}); await w.ask(); return w }
  const own = await of(where(4999,false),'http://localhost:4999/?a=1')
  assert.equal(own.base,'http://localhost:4999/?a=1')
  assert.match(own.line,/npm run online/)
  const none = await of(null,'https://some.where/')
  assert.equal(none.urls,false)
  assert.equal(none.line,'')
  assert.equal(none.base,'https://some.where/')
  assert.equal(JSON.parse(await readFile(new URL('../package.json',import.meta.url))).scripts.online,'node scripts/online.mjs')
})
