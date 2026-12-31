import test from 'node:test'
import assert from 'node:assert/strict'
import worker from '../worker/index.js'
import {rangeOf} from '../worker/film.js'

const bytes = Uint8Array.from({length:1000},(_,i) => i%251)
let asked = 0
const env = {ASSETS:{fetch:async r => { asked++; return new URL(r.url).pathname === '/film/a.mp4' ? new Response(bytes) : new Response(null,{status:404}) }}}
const get = (path, range, method = 'GET') => worker.fetch(new Request('https://game.test'+path,{method,headers:range ? {Range:range} : {}}),env,{})

test('what a player asks of the film', () => {
  assert.deepEqual(rangeOf('bytes=0-',10),[0,9])
  assert.deepEqual(rangeOf('bytes=3-5',10),[3,5])
  assert.deepEqual(rangeOf('bytes=3-99',10),[3,9])
  assert.deepEqual(rangeOf('bytes=-4',10),[6,9])
  assert.deepEqual(rangeOf('bytes=-40',10),[0,9])
  for (const none of [null,'','bytes=-','bytes=5-3','bytes=0-1,4-5','lines=1-2']) assert.equal(rangeOf(none,10),null)
  assert.equal(rangeOf('bytes=10-',10),false)
  assert.equal(rangeOf('bytes=-0',10),false)
})

test('the film goes out in parts, and the file is fetched once', async () => {
  const part = await get('/film/a.mp4','bytes=500-599')
  assert.equal(part.status,206)
  assert.equal(part.headers.get('Content-Range'),'bytes 500-599/1000')
  assert.equal(part.headers.get('Content-Length'),'100')
  assert.equal(part.headers.get('Content-Type'),'video/mp4')
  assert.equal(part.headers.get('X-Frame-Options'),'DENY')
  assert.deepEqual(new Uint8Array(await part.arrayBuffer()),bytes.slice(500,600))
  const whole = await get('/film/a.mp4')
  assert.equal(whole.status,200)
  assert.equal(whole.headers.get('Accept-Ranges'),'bytes')
  assert.equal((await whole.arrayBuffer()).byteLength,1000)
  const head = await get('/film/a.mp4','bytes=0-1','HEAD')
  assert.equal(head.status,206)
  assert.equal((await head.arrayBuffer()).byteLength,0)
  assert.equal((await get('/film/a.mp4','bytes=1000-')).status,416)
  assert.equal(asked,1)
  assert.equal((await get('/film/none.mp4')).status,404)
})
