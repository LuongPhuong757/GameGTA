// The story played together where the game is deployed (worker/squad.js), and
// what it says there of where it comes from (scripts/credits.mjs, ours.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {SquadRoom,squad} from '../worker/squad.js'
import {ROOM,pack,unpack} from '../src/squad/room.js'
import {credits,html} from '../scripts/credits.mjs'
import {credit} from '../src/soldier/ours.js'

const made = []
globalThis.WebSocketPair = class { constructor() {
  const side = {got:[],shut:null,on:{},accept() {},send(b) { side.got.push(unpack(new Uint8Array(b))) },close(code, reason) { side.shut ??= [code,reason] },addEventListener(k, f) { side.on[k] = f }}
  made.push(side)
  return {0:{},1:side}
} }
const Plain = globalThis.Response
globalThis.Response = class extends Plain { constructor(body, init) { super(body,init?.status === 101 ? {...init,status:200} : init); if (init?.status === 101) Object.defineProperty(this,'status',{value:101}) } }
globalThis.Response.json = (data, init) => new globalThis.Response(JSON.stringify(data),init)

const here = 'https://game.example', ask = (path, headers = {}) => { const url = new URL(path,here); return [new Request(url,{headers:{Origin:here,Upgrade:'websocket',...headers}}),url] }
const asked = (path, headers) => { const [r,url] = ask(path,headers); return {url:r.url,headers:{get:k => ({Origin:here,Upgrade:'websocket',...headers})[k] ?? null},address:url} }
function site() {
  const rooms = new Map()
  return {rooms,SQUAD_ROOM:{idFromName:n => n,get:n => { if (!rooms.has(n)) rooms.set(n,new SquadRoom()); return rooms.get(n) }}}
}
const go = (env, path, headers) => { const r = asked(path,headers); return squad(r,env,r.address) }

test('each code is a room of its own; two of one room hear each other, and one of another does not', async t => {
  const env = site()
  t.after(() => { for (const r of env.rooms.values()) clearInterval(r.timer) })
  made.length = 0
  for (const [code,key] of [['ABCD','one-one-one'],['ABCD','two-two-two'],['WXYZ','three-three']]) assert.equal((await go(env,`/squad?code=${code}&key=${key}&mode=1`)).status,101)
  const [a,b,c] = made
  assert.equal(env.rooms.size,2)
  assert.equal(b.got[0].data.welcome,2)
  assert.equal(b.got[0].data.host,1)
  assert.equal(c.got[0].data.welcome,1)
  const word = pack(0,{hello:1})
  a.on.message({data:word.buffer})
  assert.ok(b.got.some(m => m.who === 1 && m.data.hello === 1))
  assert.ok(!c.got.some(m => m.data.hello))
  // Gone for good, the last one: nothing runs on.
  c.on.message({data:pack(ROOM,{bye:1}).buffer})
  c.on.close()
  env.rooms.get('WXYZ').tend()
  assert.equal(env.rooms.get('WXYZ').timer,null)
  assert.notEqual(env.rooms.get('ABCD').timer,null)
})
test('only this game\'s own pages, and a real code; without rooms the page hears that there are none', async () => {
  const env = site()
  assert.equal((await go(env,'/squad?code=ABCD&key=one-one-one&mode=1',{Origin:'https://other.example'})).status,403)
  made.length = 0
  await go(env,'/squad?code=no&key=one-one-one&mode=1')
  assert.deepEqual(made[0].shut,[1008,'bad'])
  assert.equal((await go({},'/squad/where',{Upgrade:null})).status,404)
  const said = await (await go(env,'/squad/where',{Upgrade:null})).json()
  assert.deepEqual(said,{urls:[here+'/'],online:{state:'open',url:here}})
})
test('all whose work is in the game are named on its page, and the menu leads there and to the game it is built on', () => {
  const page = credits()
  for (const file of ['data/music/CREDITS.md','data/street/CREDITS.md']) for (const [,url] of readFileSync(new URL('../'+file,import.meta.url),'utf8').matchAll(/(https:\/\/(?:sketchfab|www\.scottbuckley)[^\s)|]+)/g)) assert.ok(page.includes(`href="${url}"`),url)
  assert.match(page,/Copyright \(c\) 2026 Thompson Labs LLC/)
  assert.match(page,/OpenStreetMap/)
  assert.equal(html('a <b> [x](https://y.z/) and [here](data/q.md)'),'<p>a &lt;b&gt; <a href="https://y.z/">x</a> and here</p>')
  assert.match(credit,/github\.com\/earthtojake\/swingverse[^]*href="\.\/ghi-cong"/)
})
test('the deployed entry hands out the Worker and classes alone: the runtime takes nothing else', async () => {
  const entry = await import('../worker/entry.js')
  assert.equal(typeof entry.default.fetch,'function')
  for (const [name,value] of Object.entries(entry)) if (name !== 'default') assert.equal(typeof value,'function',name)
})
