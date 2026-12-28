// The squad's talk (src/squad/voice.js) in real browsers: two or three pages
// in one room on a server of their own, a wav for a microphone, and what the
// others hear of it: how loud, how late, and whether the game's own messages
// keep their pace.
//
//   npx vite build --mode trial
//   node tools/soldier/voice.mjs --wav voice.wav [--shots out/shots/voice] [--plain] [--three]
//
// `--plain`: the second page comes by a plain http address, as over wifi: it
// has no microphone, no WebCodecs and no audio thread, and still hears.
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {parseArgs} from 'node:util'
import {chromium} from 'playwright-core'
import {serve} from '../../scripts/serve.mjs'
import {attach,where} from '../../scripts/squad.mjs'

const {values:{wav,shots,plain,three}} = parseArgs({options:{wav:{type:'string'},shots:{type:'string'},plain:{type:'boolean'},three:{type:'boolean'}}})
if (shots) mkdirSync(shots,{recursive:true})
const server = await serve('trial',0,'127.0.0.1',{},(request, assets) => where(server.address().port,true)(request,assets)), {port} = server.address()
attach(server)
const b = await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows',
  '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',...wav ? ['--use-file-for-fake-audio-capture='+resolve(wav)] : [],'--host-resolver-rules=MAP game.test 127.0.0.1']})
const errors = [], lines = []
const note = (...all) => { const line = all.map(a => typeof a === 'string' ? a : JSON.stringify(a)).join(' '); lines.push(line); console.log(line) }

// In every page: what comes over the line is counted, and what a microphone
// or the loudspeaker gives is recorded as loudness, 5 ms at a time.
function watch() {
  const w = globalThis.__w = {game:0,voice:0,bytes:0,fight:0,me:0,streams:[]}
  const Socket = WebSocket
  globalThis.WebSocket = class extends Socket { constructor(...a) { super(...a); this.addEventListener('message',e => { const u = new Uint8Array(e.data); if (u[1] === 1) { w.voice++; w.bytes += u.length } else { w.game++; const t = new TextDecoder().decode(u.subarray(1,9)); if (t.startsWith('{"fight"')) w.fight++; if (t.startsWith('{"me"')) w.me++ } }) } }
  const media = navigator.mediaDevices
  if (media) { const get = media.getUserMedia.bind(media); media.getUserMedia = async o => { const s = await get(o); w.streams.push(s); return s } }
  w.tap = (what, seconds) => new Promise(done => {
    const v = __m.soldier.squad.voice, ctx = v.context, node = ctx.createScriptProcessor(256,1,1), all = []
    const from = what === 'mic' ? ctx.createMediaStreamSource(w.streams.at(-1)) : v.out
    let skew = Infinity
    node.onaudioprocess = e => { skew = Math.min(skew,performance.timeOrigin+performance.now()-ctx.currentTime*1000); const d = e.inputBuffer.getChannelData(0); let s = 0; for (const x of d) s += x*x; all.push([e.playbackTime*1000,Math.sqrt(s/d.length)]) }
    from.connect(node).connect(ctx.destination)
    setTimeout(() => { from.disconnect(node); node.disconnect(); done({at:all.map(([t,l]) => [t+skew,l]),out:(ctx.baseLatency+(ctx.outputLatency || 0))*1000}) },seconds*1000)
  })
}
async function open(host, query, w = 960, h = 540) {
  const page = await (await b.newContext({viewport:{width:w,height:h}})).newPage()
  page.on('pageerror',e => errors.push(String(e.stack ?? e).slice(0,400)))
  page.on('console',m => { if (m.type() === 'error' || /squad|voice|audio/i.test(m.text()) && !/ScriptProcessor/.test(m.text())) errors.push(m.text().slice(0,300)) })
  await page.addInitScript(watch)
  await page.goto(`http://${host}:${port}/${query}`)
  await ready(page)
  await page.mouse.click(w/2,h/2)
  return page
}
async function ready(page) {
  await page.waitForSelector('#dawn.ready,#dawn.error',{timeout:90000,state:'attached'})
  await page.waitForFunction(() => globalThis.__m?.soldier,null,{timeout:30000})
}
const state = p => p.evaluate(() => { const v = __m.soldier.squad.voice; return {id:__m.soldier.squad.id,state:v.state,mic:v.mic,ear:v.ear,talking:v.talking,sent:v.sent,left:v.left,got:v.got,ctx:v.context?.state ?? null,rate:v.context?.sampleRate,mates:[...v.mates].map(([id,m]) => [id,m.mic,m.ear,m.opus]),live:__w.streams.flatMap(s => s.getTracks()).filter(t => t.readyState === 'live').length} })
const loud = tap => { const l = tap.at.map(a => a[1]); return {rms:+Math.sqrt(l.reduce((s,v) => s+v*v,0)/l.length).toFixed(4),peak:+Math.max(...l).toFixed(3)} }
// How much later the second is than the first: where their loudness agrees best.
function lag(a, z) {
  const start = Math.max(a.at[0][0],z.at[0][0]), end = Math.min(a.at.at(-1)[0],z.at.at(-1)[0]), step = 5
  const row = t => { const out = []; let k = 0; for (let x = start; x < end; x += step) { while (k < t.length-1 && t[k+1][0] <= x) k++; out.push(Math.sqrt(t[k][1])) } const m = out.reduce((s,v) => s+v,0)/out.length; return out.map(v => v-m) }
  const p = row(a.at), q = row(z.at)
  let best = [-1,0]
  for (let d = 0; d < 160; d++) { let s = 0, u = 0, v = 0; for (let i = 0; i+d < p.length; i++) { s += p[i]*q[i+d]; u += p[i]**2; v += q[i+d]**2 } const c = s/Math.sqrt(u*v || 1); if (c > best[0]) best = [c,d*step] }
  return {ms:best[1],match:+best[0].toFixed(3)}
}
async function pace(p, seconds = 5) {
  const a = await p.evaluate(() => ({...__w,streams:0,t:performance.now()}))
  await p.waitForTimeout(seconds*1000)
  const z = await p.evaluate(() => ({...__w,streams:0,t:performance.now()})), s = (z.t-a.t)/1000
  return Object.fromEntries(['game','me','fight','voice','bytes'].map(k => [k,+((z[k]-a[k])/s).toFixed(1)]))
}
const shot = (p, name) => shots && p.screenshot({path:shots+'/'+name+'.png'})

try {
  const query = n => `?chapter=${n}&thu&quality=low&phong=ABCD`
  const host = await open('127.0.0.1',query(1)), join = await open(plain ? 'game.test' : '127.0.0.1',query(1)), third = three ? await open('127.0.0.1',query(1),480,270) : null
  await join.waitForTimeout(2500)
  note('host',await state(host))
  note('join',await state(join))
  note('no microphone asked for:',(await state(host)).live === 0)
  const quiet = await pace(join)
  note('pace at the second page, mic off',quiet)
  await shot(host,'hud-off')
  await host.keyboard.press('KeyY')
  const pressed = Date.now()
  while ((await state(host)).state === 'asking' && Date.now()-pressed < 20000) await host.waitForTimeout(100)
  note('host, mic on after',Date.now()-pressed,await state(host))
  await host.waitForTimeout(1500)
  const [said,heard,rate,also] = await Promise.all([host.evaluate(() => __w.tap('mic',9)),join.evaluate(() => __w.tap('ear',9)),pace(join,8),third?.evaluate(() => __w.tap('ear',9))])
  note('at the microphone',loud(said),'· heard',loud(heard),also ? '· by the third '+JSON.stringify(loud(also)) : '')
  const part = (tap, k) => { const t = Math.max(said.at[0][0],heard.at[0][0])+k*3000; return {at:tap.at.filter(a => a[0] >= t && a[0] < t+3000+(tap === heard ? 800 : 0))} }
  note('latency, microphone to loudspeaker graph',lag(said,heard),'· by thirds',[0,1,2].map(k => lag(part(said,k),part(heard,k))),'· plus the outputs\' own',+heard.out.toFixed(1))
  note('pace at the second page, mic on',rate)
  if (third) {
    for (const p of [join,third]) await p.evaluate(() => __m.soldier.squad.voice.flipMic(true))
    await host.waitForTimeout(3000)
    note('pace at the first page, all three talking',await pace(host,8),(await state(host)).left,'left out')
    for (const p of [join,third]) await p.evaluate(() => __m.soldier.squad.voice.flipMic(false))
  }
  for (let k = 0; k < 60 && !(await state(host)).talking; k++) await host.waitForTimeout(100)
  await host.waitForTimeout(250)
  await Promise.all([shot(join,'hud-hears'),shot(host,'hud-talks')])
  await join.evaluate(() => { __m.soldier.squad.voice.flipEar(false) })
  await join.waitForTimeout(400)
  note('speaker off',loud(await join.evaluate(() => __w.tap('ear',4)).catch(() => ({at:[[0,0]]}))),await state(join))
  await join.evaluate(() => { __m.soldier.squad.voice.flipEar(true) })
  if (plain) { await join.keyboard.press('KeyY'); await join.waitForTimeout(500); note('second page asks for a mic',await state(join)); await shot(join,'hud-insecure') }
  // Paused, one still hears; and the page of the menu.
  for (const [p,name] of [[host,'panel-host'],[join,'panel-join']]) {
    await p.keyboard.press('KeyP')
    await p.waitForTimeout(500)
    await p.locator('.ink-controls dialog button:visible',{hasText:/Chơi chung|Multiplayer/i}).first().click({timeout:4000}).catch(e => note('no way to the panel',String(e).slice(0,200)))
    await p.waitForTimeout(700)
    await shot(p,name)
    await p.locator('.voice').scrollIntoViewIfNeeded({timeout:2000}).catch(() => {})
    await shot(p,name+'-voice')
  }
  note('heard while paused',loud(await join.evaluate(() => __w.tap('ear',5))))
  for (const p of [host,join]) { await p.keyboard.press('KeyP'); await p.waitForTimeout(200); if (await p.evaluate(() => __m.game.state.paused)) await p.keyboard.press('KeyP') }
  // The next chapter: a new page for both, and nobody presses anything.
  const url = await host.evaluate(() => __m.soldier.squad.go('2t'))
  await Promise.all([host.goto(url,{waitUntil:'commit'}).catch(() => {}),join.waitForNavigation({waitUntil:'commit',timeout:15000}).catch(() => {})])
  await Promise.all([ready(host),ready(join)])
  await host.waitForTimeout(3000)
  note('after the chapter, untouched: host',await state(host),'join',await state(join))
  if ((await state(join)).ctx !== 'running') { await join.mouse.click(300,200); await host.mouse.click(300,200); await join.waitForTimeout(3000) }
  note('heard in the next chapter',loud(await join.evaluate(() => __w.tap('ear',8))),await join.evaluate(() => location.search))
  await host.keyboard.press('KeyY')
  await host.waitForTimeout(900)
  const before = (await state(join)).got
  note('mic off: live tracks',(await state(host)).live,'· heard',loud(await join.evaluate(() => __w.tap('ear',6))),'· packets',(await state(join)).got-before)
  await host.keyboard.press('KeyY')
  await host.waitForTimeout(1500)
  await host.evaluate(() => __m.soldier.squad.leave())
  await host.waitForTimeout(500)
  note('out of the room',await state(host))
} catch (e) { note('STOPPED',String(e.stack ?? e).slice(0,800)) }
note('errors',errors.length,errors.slice(0,6))
if (shots) writeFileSync(shots+'/voice.txt',lines.join('\n')+'\n')
await b.close()
server.close()
server.closeAllConnections?.()
process.exit()
