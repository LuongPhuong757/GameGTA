// The films: that what is said holds whatever was settled before, that they
// are as long as they are to be, and when one is seen of itself.
import {registerHooks} from 'node:module'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {BETWEEN,BRIDGES,OPENING} from '../src/soldier/film/script.js'
import {BRIDGE,cutAt,ways} from '../src/soldier/film/bridges.js'
import {between,due,partAt,plan} from '../src/soldier/film/plan.js'
import {met} from '../src/soldier/story/director.js'
import {gone,marks,RIVER,ROAD} from '../src/soldier/film/taken.js'

const NUMBERS = [2,3,4,5,6,7,8,9,10], bridge = (n, facts = {}, length) => plan([{id:'cau',...BRIDGE,lines:BRIDGES[n]}],facts,length)
const told = (n, facts) => bridge(n,facts).lines.map(l => l.text)
// All that may have been settled before a chapter, each fact by itself and
// with whichever of the two was held.
const FACTS = {family:['saved','lost'],route:['river','road'],canal:['open','shut'],barge:['saved','lost'],book:['read','lost'],brother:['friend','bound','dead'],bombs:['clear','lost'],engineer:['radio','power'],folk:['saved','lost'],bus:['stay','on'],tape:['kept','lost'],deal:['real','fake','refused'],grid:['lit','dark'],fallen:['tin','ha','nguyet'],order:['got','lost'],ally:['brother','boatmen','folk','alone']}
const HELD = [{},{held:'lam'},{held:'lam',lam:'alive'},{held:'lam',lam:'dead'},{held:'ha',lam:'dead'},{held:'ha',lam:'dead',ha:'alive'},{held:'ha',lam:'dead',ha:'dead'}]
const every = HELD.flatMap(h => [h,...Object.entries(FACTS).flatMap(([k,of]) => of.map(v => ({...h,[k]:v})))])

test('lines are short, plain data', () => {
  for (const [who,text,when,how] of [...OPENING.flatMap(p => p.lines),...Object.values(BRIDGES).flat()]) {
    assert.equal(typeof who,'string')
    assert.ok(text.length <= 97,text)
    assert.ok(when === undefined || when === null || typeof when === 'object')
    assert.ok(how === undefined || Object.keys(how).every(k => ['wait','as','there'].includes(k)))
  }
})
test('the opening is about a minute and a half', () => {
  const p = plan(OPENING)
  assert.ok(p.long > 80 && p.long < 105,String(p.long))
  assert.deepEqual(plan(OPENING),p)
  for (const l of p.lines) { const part = p.parts[partAt(p,l.at)]; assert.ok(l.end <= part.end+1e-6,l.text) }
  for (let k = 1; k < p.lines.length; k++) assert.ok(p.lines[k].at >= p.lines[k-1].end)
})
test('nobody is named in the opening but the squad and the company', () => {
  const text = OPENING.flatMap(p => p.lines).map(l => l[1]).join(' ')
  for (const name of ['Lâm','Vy','Khôi','Út','Hà','Kền','Vạc','Nhạn']) assert.ok(!new RegExp(`(^|[^\\p{L}])${name}([^\\p{L}]|$)`,'u').test(text),name)
})
test('every bridge has two or three lines at the most, and 10 to 16 seconds', () => {
  for (const n of NUMBERS) for (const facts of every) {
    const p = bridge(n,facts)
    assert.ok(p.lines.length >= 1 && p.lines.length <= 4,`${n} ${JSON.stringify(facts)} ${p.lines.length}`)
    assert.ok(p.long >= 10 && p.long <= 16.5,`${n} ${JSON.stringify(facts)} ${p.long}`)
    const cut = cutAt(p)
    assert.ok(cut >= 4 && p.long-cut >= 5,`${n} ${cut} ${p.long}`)
    assert.ok(ways[n].from && ways[n].to)
  }
})
test('of the dead nothing is said as of the living, and nothing for who begins in the middle', () => {
  const [ALIVE,DEAD] = [{held:'lam',lam:'alive'},{held:'ha',lam:'dead'}]
  assert.ok(told(3,ALIVE).some(t => /Lâm/.test(t)))
  assert.ok(told(3,DEAD).some(t => /đắp áo/.test(t)))
  assert.ok(!told(3,ALIVE).some(t => /đắp áo/.test(t)))
  assert.ok(told(4,DEAD).every(t => !/cần Lâm sống/.test(t)))
  assert.ok(told(4,ALIVE).every(t => !/cần Hà sống/.test(t)))
  // Who lives was told at the end of 6 (story/coda.js): not a word of him here.
  for (const [facts,yes,no] of [[{...DEAD,ha:'dead'},/dưới tay Hà/,/Lâm/],[{...DEAD,ha:'alive'},/Thầy tôi/,/Lâm|Hà/],[{held:'lam',lam:'dead'},/vào tay Lâm/,/Hà/],[ALIVE,/Thầy tôi/,/Lâm|Hà/]]) {
    const all = told(7,facts).join(' ')
    assert.match(all,yes)
    assert.doesNotMatch(all,no)
  }
  assert.ok(told(7,{}).every(t => !/Lâm|Hà/.test(t)))
  assert.ok(told(9,{grid:'dark',fallen:'ha'}).some(t => /Kỹ sư Hà/.test(t)))
  assert.ok(told(9,{}).every(t => !/Kỹ sư/.test(t)))
})
test('who is with the enemy is not told before it is known', () => {
  for (const n of [2,3,4]) for (const [,text] of BRIDGES[n]) assert.doesNotMatch(text,/em trai|Út/i)
  for (const n of [2,3,4,5,6]) for (const [,text] of BRIDGES[n]) assert.doesNotMatch(text,/Khôi|thầy tôi/i)
})
test('it begins of itself for whoever begins the chapter, and is offered in the middle of it', () => {
  assert.equal(due({begun:false}),'play')
  assert.equal(due({begun:true}),'offer')
  assert.equal(due({begun:true,asked:'1'}),'play')
  assert.equal(due({begun:false,asked:'0'}),null)
})

test('the chapter, which has no line of its own yet, silences neither the film nor its end', () => {
  const src = readFileSync(new URL('../src/soldier/index.js',import.meta.url),'utf8')
  assert.match(src,/!now\.line && speech\.busy && !film\?\.on && !coda\?\.on && !last\?\.on\) speech\.stop\(\)/)
})

test('what is seen between the two pictures: once for either way, under half a minute, and the two halves lose nothing', () => {
  const of = (n, facts) => BETWEEN[n]?.filter(o => met(o.when,facts)) ?? []
  for (const facts of every) for (const n of NUMBERS) assert.ok(of(n,facts).length <= 1,`${n} ${JSON.stringify(facts)}`)
  const base = {held:'lam'}
  assert.deepEqual([{...base,route:'river'},{...base,route:'road'},{},{held:'ha',lam:'dead',route:'river'},{held:'ha',lam:'dead',route:'road'}].map(f => of(3,f)[0]?.id ?? null),['thuyen','xe','thuyen',null,null])
  for (const route of ['river','road']) {
    const facts = {...base,route}, whole = bridge(3,facts), cut = cutAt(whole), p = between(whole,cut,of(3,facts)[0],facts)
    assert.ok(p.by >= 10 && p.by < 30,`${route} ${p.by}`)
    assert.equal(p.parts.length,3)
    assert.ok(Math.abs(p.long-whole.long-p.by) < 1e-9)
    assert.equal(p.lines.length,whole.lines.length+of(3,facts)[0].lines.length)
    for (const l of p.lines) { const part = p.parts[partAt(p,l.at)]; assert.ok(l.end <= part.end+1e-6,`${l.text}: over the cut`) }
    for (let k = 1; k < p.lines.length; k++) assert.ok(p.lines[k].at >= p.lines[k-1].end)
    // The light finds them after the first word, one goes after the last, and the picture lasts till both are seen.
    const inner = p.lines.filter(l => l.at >= cut && l.end <= cut+p.by), m = marks(inner.map(l => ({at:l.at-cut,end:l.end-cut})))
    assert.ok(m.on < m.speaks && m.speaks < m.jump && m.jump+2 < p.by,JSON.stringify(m))
  }
  // Nothing in between: the film as it was.
  const whole = bridge(3), as = between(whole,cutAt(whole),null)
  assert.equal(as.long,whole.long)
  assert.equal(as.by,0)
})
test('what is stopped slows down and never goes back', () => {
  for (const way of [RIVER,ROAD]) {
    let last = 0
    for (let t = .1; t < 20; t += .1) { const d = gone(way,t,4); assert.ok(d >= last && d-last <= way.v*.1+1e-6,`${t}`); last = d }
    assert.ok(last < way.v*(4+way.glide)+1e-6)
  }
})

test('the opening film from a file: its words lie in it, one after another, and it gives way when it can not be had',async () => {
  const {LONG,WORDS} = await import('../src/soldier/film/reel-lines.js'), {createReel,reelScore} = await import('../src/soldier/film/reel.js'), {partOf} = await import('../scripts/serve.mjs')
  let was = 0
  for (const [from,to,who,text] of WORDS) { assert.ok(from >= was && to > from && to < LONG && who && text,text); was = to }
  assert.equal(reelScore().long,LONG)
  const heard = {}, film = {paused:true,muted:false,readyState:4,currentTime:0,addEventListener:(n,f) => { heard[n] = f },play() { film.paused = false; return Promise.resolve() },pause() { film.paused = true }}
  let now = 0, tick = null
  const reel = createReel({prepend() {}},{make:() => film,url:'x',clock:() => now,every:f => { tick = f }})
  reel.play(null,true)
  assert.ok(!film.paused && !film.muted && reel.ready)
  now = 1000; tick()
  assert.ok(film.paused,'it stands still with the game')
  reel.play(20,false)
  assert.ok(film.currentTime === 20 && film.muted)
  heard.error()
  assert.ok(reel.failed && !reel.ready)
  assert.deepEqual([partOf('bytes=0-',10),partOf('bytes=2-4',10),partOf('bytes=-3',10),partOf(undefined,10),partOf('bytes=12-',10)],[[0,9],[2,4],[7,9],null,null])
})
test('the film asked for while the city loads: once, with its words, and left when he says so or at its end', async () => {
  // The film's own screen comes with its stylesheet, which only the build reads.
  registerHooks({load:(url, context, next) => url.endsWith('.css') ? {format:'module',source:'',shortCircuit:true} : next(url,context)})
  const {createEarly} = await import('../src/soldier/film/early.js'), {LONG} = await import('../src/soldier/film/reel-lines.js')
  const node = () => { const on = {}; return {on,classList:{add() {}},children:[],append(c) { this.children.push(c) },prepend() {},remove() { this.gone = true },addEventListener(k, f) { on[k] = f },contains:() => false} }
  const make = () => {
    const frames = [], keys = {}, said = [], shown = [], button = node(), screen = {root:node(),leave:node(),show:v => shown.push(v),say:l => said.push(l?.text ?? null),skip() {},gate:w => { screen.words = w }}
    const reel = {film:{ended:false,pause() {}},at:0,failed:false,stalled:false,plays:0,play() { reel.plays++ },stop() { reel.stopped = true }}
    let now = 1000
    const page = {document:{hidden:false,createElement:() => button},addEventListener:(k, f) => { keys[k] = f },removeEventListener:k => { delete keys[k] }}
    const early = createEarly(node(),{screenOf:() => screen,reelOf:() => reel,frame:f => frames.push(f),clock:() => now,page})
    return {early,reel,button,screen,said,shown,keys,step(ms = 16) { now += ms; for (const f of frames.splice(0)) f() }}
  }
  const a = make()
  assert.equal(a.early.on,false)
  a.early.stage('Đang tải thành phố…',.5)
  a.button.on.click()
  assert.ok(a.early.on && a.button.gone && a.reel.steady)
  a.reel.at = 2; a.step()
  assert.match(a.said.at(-1),/^Chim Cắt/)
  assert.equal(a.screen.words,'Đang tải thành phố · 50%')
  a.reel.at = LONG; a.step()
  assert.deepEqual([a.early.on,a.early.seen,a.early.whole,a.reel.stopped,a.shown.at(-1),Object.keys(a.keys).length],[false,true,true,true,false,0])
  a.button.on.click()
  assert.equal(a.early.on,false,'not a second time')
  const b = make()
  b.button.on.click()
  b.keys.keydown({code:'Space',stopImmediatePropagation() {},preventDefault() {}})
  b.step(300); assert.ok(b.early.on)
  b.step(400)
  assert.deepEqual([b.early.on,b.early.seen,b.early.whole],[false,true,false])
})
