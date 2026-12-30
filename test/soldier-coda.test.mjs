// The end of a chapter: which places are shown for what was settled, what is
// said there and how long it takes (story/coda.js), and how it is gone through
// alone and in a room (story/closing.js), as far as that can be told without a page.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as module from 'node:module'
import {existsSync,statSync} from 'node:fs'
import {EDGE,MOST,SCENES,codaOf,picturesOf,scenesOf} from '../src/soldier/story/coda.js'
import {FACES} from '../src/soldier/faces.js'
import {cues} from '../src/soldier/film/sounds.js'

module.registerHooks?.({load:(url, context, next) => url.endsWith('.css') ? {format:'module',source:'',shortCircuit:true} : next(url,context)})
const closing = module.registerHooks ? await import('../src/soldier/story/closing.js') : null, page = {skip:!closing && 'needs a newer node'}

const OPEN = {held:['lam','ha',null],family:['saved','lost',null],boatmen:['saved','lost',null],bombs:['clear','lost',null],engineer:['power','radio','dead',null],brother:['friend','bound','dead',null],
  khoi:['free','hurt',null],lam:['alive','dead',null],ha:['alive','dead',null],bus:['stay','on',null],folk:['saved','lost',null]}
// Of each chapter every mixture of what its scenes hang on.
const HANGS = {1:['family'],3:['boatmen'],5:['held','engineer','bombs','brother'],6:['held','lam','ha','khoi'],7:['bus','folk']}
function* mixtures(keys, f = {}) { if (!keys.length) { yield f; return } for (const v of OPEN[keys[0]]) yield* mixtures(keys.slice(1),v === null ? f : {...f,[keys[0]]:v}) }
const all = Object.entries(HANGS).flatMap(([n,keys]) => [...mixtures(keys)].map(f => [+n,f]))
const texts = (n, f) => codaOf(n,f)?.lines.map(l => l.text).join(' ') ?? null, ids = (n, f) => scenesOf(n,f).map(s => s.id)

test('for every mixture there is at most one place for who was saved and one for who was not, in this order', () => {
  for (const [n,f] of all) {
    const s = scenesOf(n,f), why = n+JSON.stringify(f)
    assert.ok(s.length <= 2 && s.filter(o => o.warm).length <= 1 && s.filter(o => !o.warm).length <= 1,why)
    if (s.length === 2) assert.ok(s[0].warm && !s[1].warm,why)
  }
})
test('together they take no more than sixteen seconds', () => {
  for (const [n,f] of all) {
    const c = codaOf(n,f), why = n+JSON.stringify(f)
    if (!c) continue
    assert.ok(c.scenes.at(-1).end-c.scenes[0].at <= MOST,why+(c.scenes.at(-1).end-c.scenes[0].at))
    assert.equal(c.scenes[0].at,EDGE.first)
    for (const [k,s] of c.scenes.entries()) {
      const said = c.lines.filter(l => l.at >= s.at && l.at < s.end)
      assert.ok(said.length >= 1 && said.length <= 2 && said.every(l => l.end < s.end),why+s.id)
      if (k) assert.ok(s.at > c.scenes[k-1].end,why)
    }
  }
})
test('every line is short, by someone who is known, and she is silent where she cannot speak', () => {
  for (const [n,list] of Object.entries(SCENES)) for (const s of list) for (const [who,text] of s.lines) {
    assert.ok(text.length <= 90,text)
    assert.ok(who === 'Cắt' || FACES[who],who)
    if (n >= 6) assert.equal(who,'Cắt',text)
  }
  for (const f of mixtures(HANGS[5])) for (const l of codaOf(5,f)?.lines ?? []) assert.equal(l.who,f.brother === 'dead' ? 'Cắt' : 'Vy')
})
test('what is not settled is not told, and the other chapters have none', () => {
  for (const n of [1,2,3,4,5,6,7,8,9,10,undefined]) assert.equal(codaOf(n,{}),null)
  for (const n of [2,4,8,9,10]) assert.equal(SCENES[n],undefined)
  assert.deepEqual(ids(5,{engineer:'dead',bombs:'clear'}),[])
  assert.deepEqual(ids(7,{bus:'stay',folk:'lost'}),[])
})
test('it says of each of them what became of him', () => {
  assert.deepEqual([ids(1,{family:'saved'}),ids(1,{family:'lost'})],[['supper','door'],['chairs']])
  assert.deepEqual([ids(3,{boatmen:'saved'}),ids(3,{boatmen:'lost'})],[['mooring','boat'],['oars']])
  assert.deepEqual(ids(5,{engineer:'power',bombs:'clear'}),['bench-tin','cell-open'])
  for (const [held,her,other] of [['lam','Kỹ sư Hà','ô kỹ sư sóng'],[null,'Kỹ sư Hà','ô kỹ sư sóng'],['ha','ô kỹ sư sóng','Hà']]) for (const bombs of ['clear','lost']) for (const [engineer,got,left] of [['radio',her,'ỹ sư điện'],['power','ỹ sư điện',her]]) {
    const t = texts(5,{...held && {held},engineer,bombs})
    assert.ok(t.includes(got+' an toàn') && (bombs === 'clear' ? new RegExp('Ca nô chở .*'+left,'i').test(t) : t.includes(left+' bị bắn')) && !t.includes(other),t)
  }
  assert.deepEqual(ids(6,{held:'lam',lam:'alive',khoi:'free'}),['cot-lam','car'])
  assert.deepEqual(ids(6,{held:'ha',lam:'dead',ha:'alive',khoi:'free'}),['cot-ha','car'])
  assert.deepEqual([ids(6,{held:'lam',lam:'dead',khoi:'hurt'}),ids(6,{held:'ha',lam:'dead',ha:'dead',khoi:'hurt'})],[['phone'],['slate']])
  assert.deepEqual([ids(7,{bus:'stay',folk:'saved'}),ids(7,{bus:'on',folk:'lost'})],[['seven','shelf'],['bus']])
  // Of those whom nobody has found it is not said that they are dead (8, 10 and the card).
  for (const t of [texts(1,{family:'lost'}),texts(5,{engineer:'radio',bombs:'clear'})]) assert.ok(!/(?<!đi )mất rồi|chết|bắn/.test(t),t)
})
test('every picture is there, small enough, and whatever is drawn or heard of it is known', page, () => {
  for (const s of Object.values(SCENES).flat()) {
    for (const name of picturesOf([s])) { const file = new URL(`../data/street/coda-${name}.webp`,import.meta.url); assert.ok(existsSync(file),name); assert.ok(statSync(file).size < 250e3,name) }
    assert.ok(cues[s.sound],s.id)
    assert.equal(!!s.b,!!s.light,s.id)
    if (s.light) for (let t = 0; t <= 11; t += .1) { const v = closing.LIGHTS[s.light](t,11); assert.ok(v >= 0 && v <= 1,s.light+t) }
  }
})

// ---- gone through ---------------------------------------------------------------
globalThis.addEventListener ??= () => {}
const node = () => { const o = {style:{},className:'',children:[],classList:{add() {},toggle() {}},append(...c) { o.children.push(...c) },replaceChildren(...c) { o.children = c },after() {},addEventListener() {},querySelector:() => node(),decode:async () => {}}; return o }
globalThis.location ??= {href:'http://x/'}
// No canvas here: the clouds are left out.
const flat = () => ({...node(),getContext:() => ({createImageData:(w, h) => ({data:new Uint8ClampedArray(w*h*4)}),putImageData() {}}),toDataURL:() => ''})
globalThis.document ??= {createElement:how => how === 'canvas' ? flat() : node(),body:node()}
function seat({id = 1, host = 1, room = null} = {}) {
  const sent = [], said = [], words = [], list = room ?? [{id,away:false}]
  const screen = {root:node(),leave:node(),button:node(),show(on) { screen.on = on },dark(v) { screen.shade = v },say(l) { if (l) words.push(l.text) },skip(v, w) { screen.words = w },offer() {},gate() {}}
  const squad = {id,on:!!room,following:id !== host,held:false,film:d => sent.push(d)}
  const coda = closing.createClosing({chapter:1,squad,crew:{list},speech:{stop() {},say:(who, text) => said.push(text)}},{screenOf:() => screen,imageOf:() => ({...node(),src:''})})
  return {coda,squad,sent,said,words,screen,run(s) { for (let k = 0; k < s*60; k++) coda.tick(1/60) }}
}
const SAVED = {family:'saved'}

test('alone it runs to its end, each line said once, and the city is not drawn meanwhile', page, () => {
  const a = seat()
  assert.ok(a.coda.begin(SAVED) && a.coda.on && !a.coda.covered)
  a.run(1)
  assert.ok(a.coda.covered)
  a.run(20)
  assert.ok(!a.coda.on && !a.coda.covered && a.coda.told && !a.screen.on)
  assert.deepEqual(a.said,codaOf(1,SAVED).lines.map(l => l.text))
  a.coda.reset()
  assert.ok(!a.coda.told)
  assert.ok(!seat().coda.begin({}) && !seat().coda.begin(SAVED,{late:true}))
})
test('in a room all see the same: the lead says how far it is, and it ends when all have asked', page, () => {
  const room = [{id:1},{id:2}], a = seat({id:1,room}), b = seat({id:2,room})
  const pass = () => { for (const m of a.sent.splice(0)) b.coda.hear(1,m,true); for (const m of b.sent.splice(0)) a.coda.hear(2,m,false) }
  a.coda.begin(SAVED); a.run(3); a.sent.length = 0
  b.coda.begin(SAVED); a.run(.4); pass()
  assert.ok(Math.abs(a.coda.t-b.coda.t) < .4,a.coda.t+' '+b.coda.t)
  a.coda.hear(2,{coda:1,ask:1},false); a.run(.4)
  assert.ok(a.coda.on && a.screen.words.includes('1/2'))
  a.coda.hear(1,{coda:1,ask:1},false); a.run(.1); pass()
  assert.ok(!a.coda.on && !b.coda.on && b.coda.told)
})
test('who comes late sees the rest of it, or, if it is over, the card', page, () => {
  const room = [{id:1},{id:2}], b = seat({id:2,room}), c = seat({id:2,room})
  assert.ok(b.coda.begin(SAVED,{late:true}))
  b.coda.hear(1,{coda:1,t:7,a:0},true); b.run(.1)
  assert.ok(b.coda.covered && Math.abs(b.coda.t-7.1) < .05)
  b.run(20)
  assert.ok(!b.coda.on)
  c.coda.begin(SAVED,{late:true}); c.run(1); assert.ok(c.coda.on && !c.coda.covered)
  c.run(1); assert.ok(!c.coda.on && !c.said.length)
})
