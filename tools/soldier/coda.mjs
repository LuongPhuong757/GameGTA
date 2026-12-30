// The ends of the chapters (src/soldier/story/closing.js) in the running game,
// without playing them: the story is said to be over, with whatever was settled.
//
//   npx vite build --mode trial
//   node tools/soldier/coda.mjs shots out/coda [--only door,car] [--w 1280 --h 720]   a picture of each in the middle of each line
//   node tools/soldier/coda.mjs time [--quality high]    frame times: play, a scene, the card after it; bytes fetched
//   node tools/soldier/coda.mjs room out/coda            three pages in one room, the third too late: together, skipped together
import {mkdirSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {chromium} from 'playwright-core'
import {serve} from '../../scripts/serve.mjs'
import {attach} from '../../scripts/squad.mjs'
import {open} from './play.mjs'

// Ways to have settled things that show every scene.
export const PASTS = [[1,{family:'saved'}],[1,{family:'lost'}],[3,{boatmen:'saved'}],[3,{boatmen:'lost'}],
  [5,{held:'lam',engineer:'radio',bombs:'clear',brother:'friend'}],[5,{held:'ha',engineer:'radio',bombs:'lost',brother:'dead'}],[5,{held:'lam',engineer:'power',bombs:'lost',brother:'bound'}],
  [6,{held:'lam',lam:'alive',khoi:'free'}],[6,{held:'ha',lam:'dead',ha:'alive',khoi:'free'}],[6,{held:'lam',lam:'dead',khoi:'hurt'}],[6,{held:'ha',lam:'dead',ha:'dead',khoi:'hurt'}],
  [7,{bus:'stay',folk:'saved'}],[7,{bus:'on',folk:'lost'}]]
const over = facts => { const {story} = __m.soldier, {now} = story; Object.assign(now,{facts:{...now.facts,...facts},line:null,queue:[],done:true,at:story.chapter.beats.length}) }
const there = () => { const c = __m.soldier.coda; return {on:c.on,t:c.t,scene:c.scene,long:c.score?.long,covered:c.covered,told:c.told} }
const loaded = () => [...document.querySelectorAll('.coda img')].every(i => i.complete && i.naturalWidth) && document.querySelectorAll('.coda img').length > 0
const {values:v,positionals:[how,dir = 'out/coda']} = parseArgs({allowPositionals:true,options:{only:{type:'string'},w:{type:'string',default:'1280'},h:{type:'string',default:'720'},quality:{type:'string',default:'low'}}}), w = +v.w, h = +v.h
const mid = (l, q) => { const s = [...l].sort((a,b) => a-b); return s[Math.min(s.length-1,Math.floor(s.length*q))] ?? 0 }

if (how === 'shots') {
  mkdirSync(dir,{recursive:true})
  const done = new Set(), server = await serve('trial',0,'127.0.0.1',{}), url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--mute-audio']})
  for (const chapter of new Set(PASTS.map(p => p[0]))) {
    let g = null
    for (const [n,facts] of PASTS) {
      if (n !== chapter) continue
      const {codaOf} = await import('../../src/soldier/story/coda.js'), c = codaOf(n,facts), want = c.scenes.filter(s => !done.has(s.id) && (!v.only || v.only.split(',').includes(s.id)))
      if (!want.length) continue
      const fresh = !g
      g ??= await open(`?chapter=${n}&thu&quality=low`,{w,h,url,browser})
      await g.ev(fresh ? over : f => { __m.soldier.coda.reset(); __m.soldier.coda.begin(f) },facts)
      await g.page.waitForFunction(loaded,null,{timeout:20000})
      for (const s of want) {
        done.add(s.id)
        for (const [k,l] of c.lines.filter(l => l.at >= s.at && l.at < s.end).entries()) { await g.ev(t => __m.soldier.coda.seek(t),(l.at+l.end)/2); await g.wait(350); await g.page.screenshot({path:`${dir}/${n}-${s.id}${k || ''}.jpg`,type:'jpeg',quality:86}) }
        if (s.b) { await g.ev(t => __m.soldier.coda.seek(t),s.end-.75); await g.wait(200); await g.page.screenshot({path:`${dir}/${n}-${s.id}-end.jpg`,type:'jpeg',quality:86}) }
        console.log(n,s.id,JSON.stringify(await g.ev(there)))
      }
    }
    if (g) { console.log('page errors:',g.errors.length,g.errors.slice(0,3)); await g.page.close() }
  }
  await browser.close(); server.close(); server.closeAllConnections?.()
}
if (how === 'time') {
  const g = await open(`?chapter=1&thu&quality=${v.quality}`,{w,h}), cdp = await g.page.context().newCDPSession(g.page), bytes = []
  g.page.on('response',async r => { if (r.url().includes('coda-')) bytes.push([r.url().split('/').at(-1).split('?')[0],+(await r.headerValue('content-length')) || (await r.body()).length]) })
  await cdp.send('Performance.enable')
  const task = async () => { const {metrics} = await cdp.send('Performance.getMetrics'); return metrics.find(m => m.name === 'TaskDuration').value }
  await g.ev(() => { const o = globalThis.__gaps = []; let last = 0; const f = t => { if (last) o.push(t-last); last = t; requestAnimationFrame(f) }; requestAnimationFrame(f) })
  async function part(name, ms) { await g.ev(() => { __gaps.length = 0 }); const a = await task(); await g.wait(ms); const l = await g.ev(() => [...__gaps]), b = await task(); console.log(name.padEnd(10),'frames',l.length,'median',mid(l,.5).toFixed(1),'p95',mid(l,.95).toFixed(1),'max',Math.max(...l).toFixed(1),'ms; main thread',((b-a)*1000/l.length).toFixed(2),'ms a frame') }
  await g.wait(6000); await part('play',8000)
  await g.ev(() => { __m.soldier.coda.ready({family:'saved'},9) }); await part('fetching',4000)
  await g.ev(over,{family:'saved'}); await part('scenes',14500)
  console.log(JSON.stringify(await g.ev(there))); await part('card',4000)
  console.log(bytes.map(b => b.join(' ')).join(', '),'together',(bytes.reduce((s,b) => s+b[1],0)/1024).toFixed(0),'KB; errors',g.errors.length,g.errors.slice(0,2))
  await g.close()
}
if (how === 'room') {
  mkdirSync(dir,{recursive:true})
  const server = await serve('trial',0,'127.0.0.1',{}); attach(server,{})
  const url = `http://127.0.0.1:${server.address().port}/`, seat = () => open('?chapter=1&thu&quality=low&phong=CODA',{w:960,h:540,url})
  const a = await seat(), b = await seat(), show = async (what, ...p) => console.log(what.padEnd(26),(await Promise.all(p.map(q => q.ev(there)))).map(s => JSON.stringify(s)).join('  ')), held = async (g, ms) => { await g.page.keyboard.down('Enter'); await g.wait(ms); await g.page.keyboard.up('Enter') }
  await a.wait(2500); await show('before',a,b)
  await a.ev(over,{family:'saved'}); await a.wait(3000); await show('3 s on',a,b)
  await Promise.all([a,b].map((g,k) => g.page.screenshot({path:`${dir}/room-${k}.jpg`,type:'jpeg',quality:80})))
  const c = await open('?chapter=1&thu&quality=low&phong=CODA',{w:960,h:540,url}); await c.wait(700); await show('a third has come',a,b,c); await c.page.screenshot({path:dir+'/room-late.jpg',type:'jpeg',quality:80})
  await a.page.waitForFunction(() => !__m.soldier.coda.on,null,{timeout:30000}); await a.wait(2500); await show('over',a,b,c)
  await Promise.all([a,b,c].map((g,k) => g.page.screenshot({path:`${dir}/room-card-${k}.jpg`,type:'jpeg',quality:80})))
  // Once more, and all have seen enough.
  await c.close(); await a.wait(1500)
  await Promise.all([a,b].map(g => g.ev(() => { __m.soldier.coda.reset(); __m.soldier.coda.begin({family:'saved'}) }))); await a.wait(2000)
  await held(b,900); await a.wait(400); await show('one has asked',a,b); await a.page.screenshot({path:dir+'/room-asked.jpg',type:'jpeg',quality:80})
  await held(a,700); await a.wait(500); await show('both have',a,b)
  await Promise.all([a,b].map(g => g.ev(() => { __m.soldier.coda.reset(); __m.soldier.coda.begin({family:'saved'}) }))); await a.wait(1500)
  await held(a,1900); await a.wait(500); await show('the lead insists',a,b)
  console.log('errors',a.errors.concat(b.errors).slice(0,4))
  await a.close(); await b.close(); server.close(); server.closeAllConnections?.()
}
process.exit()
