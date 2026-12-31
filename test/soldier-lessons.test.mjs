import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {createRecall} from '../src/soldier/recall.js'
import {LESSONS,REST,SHOWN,createLessons} from '../src/soldier/lessons.js'

const CALM = {taken:false,talk:false,time:0,foot:true,speed:0,still:0,running:false,away:0,fight:false,hit:false,sneak:false,armed:true,rounds:30,size:30,left:60,loading:false,sights:false,fired:false,swapped:false,
  spare:-1,stance:0,lean:false,wall:false,foes:0,close:0,bunch:false,health:100,bandage:1,medkit:0,aid:null,nades:2,throwing:false,dark:false,torch:false,use:false,share:0,fallen:'',helping:false,map:false,blade:false}
function school(kept = null) {
  const shelf = {text:kept,read:() => shelf.text,write:t => { shelf.text = t }}, l = createLessons({store:shelf}), e = {...CALM}, shown = []
  const run = (s, more = {}) => { Object.assign(e,more); for (let t = 0; t < s; t += .05) { l.step(.05,() => e); if (l.now && !l.now.hidden && shown.at(-1) !== l.now.id) shown.push(l.now.id) } return l.now }
  return {l,e,run,shown,shelf}
}

test('a key is told as its moment comes, and goes once he has done it', () => {
  const {l,run,shown,shelf} = school()
  run(20)
  assert.equal(l.now,null,'nothing is told for nothing')
  const now = run(1,{fight:true,rounds:6})
  assert.deepEqual([now.id,now.keys,now.text],['reload',['R'],'Nạp đạn'])
  assert.ok(run(.3,{loading:true}).well,'he is told he has it')
  assert.equal(run(2,{loading:false,rounds:30}),null)
  run(60,{rounds:5})
  assert.deepEqual(shown,['reload'])
  assert.deepEqual(JSON.parse(shelf.text),['reload'])
  // Nor when he comes back another day.
  const again = school(shelf.text)
  again.run(60,{fight:true,rounds:5})
  assert.deepEqual(again.shown,[])
})

test('one at a time, no longer than it takes, and with a rest between', () => {
  const {l,run} = school()
  run(3,{rounds:5,health:50,fallen:'Lan',fight:true})
  assert.equal(l.now.id,'reload')
  run(SHOWN)
  assert.equal(l.now,null)
  assert.ok(l.known.has('reload'),'told is told')
  run(REST-1)
  assert.equal(l.now,null)
  assert.equal(run(2).id,'bandage')
})

test('it waits while anything else is told there, and none begins under it', () => {
  const {l,run} = school()
  run(10,{taken:true,rounds:5})
  assert.equal(l.now,null)
  run(1,{taken:false})
  assert.equal(l.now.hidden,false)
  // Half a minute of other news takes nothing of its time.
  assert.equal(run(30,{taken:true}).hidden,true)
  assert.equal(run(1,{taken:false}).hidden,false)
  // What is not for a fight waits for the talk and the fight to be over.
  const calm = school()
  calm.run(10,{talk:true,still:5,away:80})
  assert.equal(calm.l.now,null)
  calm.run(10,{talk:false,fight:true})
  assert.equal(calm.l.now,null)
  assert.equal(calm.run(1,{fight:false}).id,'walk')
})

test('a moment gone takes its hint along, which may come again', () => {
  const {l,run} = school()
  run(3)
  run(1,{fight:true,hit:true})
  assert.equal(l.now.id,'crouch')
  run(2,{hit:false})
  assert.equal(l.now,null)
  assert.ok(!l.known.has('crouch'))
  assert.equal(run(REST+1,{hit:true}).id,'crouch')
})

test('what he does unasked he needs no telling; nor who plays with no keys', () => {
  const {l,run} = school()
  run(1,{stance:1})
  run(1,{stance:0,hit:true})
  assert.ok(l.known.has('crouch') && l.now === null)
  const pad = school()
  pad.l.wanted = () => false
  pad.run(10,{rounds:5})
  assert.equal(pad.l.now,null)
})

test('each lesson has its moment, its words in few, and the key the game has', () => {
  const at = {reload:{rounds:4},bandage:{health:40},medkit:{health:30,bandage:0,medkit:1},help:{fallen:'Lan'},crouch:{hit:true},dagger:{sneak:true},aim:{fight:true,foes:1},swap:{fight:true,loading:true,close:1,spare:2},grenade:{fight:true,bunch:true},
    lean:{fight:true,wall:true},torch:{dark:true},walk:{still:4,away:90},use:{use:true,speed:1},run:{speed:2,away:90},map:{away:300,time:40},recall:{told:5}}
  assert.deepEqual(Object.keys(at).sort(),LESSONS.map(l => l.id).sort())
  const code = {R:'KeyR',5:'Digit5',6:'Digit6',C:'KeyC',M:'KeyM',N:'KeyN',X:'KeyX',3:'Digit3'}
  const keys = readFileSync(new URL('../src/game/controls.js',import.meta.url),'utf8')+readFileSync(new URL('../src/soldier/torch.js',import.meta.url),'utf8')+readFileSync(new URL('../src/soldier/recall.js',import.meta.url),'utf8')+readFileSync(new URL('../src/squad/index.js',import.meta.url),'utf8')
  for (const l of LESSONS) {
    const e = {...CALM,...at[l.id]}, text = typeof l.text === 'function' ? l.text(e) : l.text, list = typeof l.keys === 'function' ? l.keys(e) : l.keys
    assert.ok(l.when(e) && !l.done(e),l.id)
    assert.ok(!l.when(CALM),l.id+' is told for nothing')
    assert.ok(text.split(' ').length <= 10 && !/undefined/.test(text),text)
    for (const k of list) if (code[k]) assert.ok(keys.includes(code[k]),k)
  }
  assert.match(keys,/KeyR:'reload'/); assert.match(keys,/Digit5:'bandage',Digit6:'medkit'/); assert.match(keys,/KeyC:'crouch'/); assert.match(keys,/NADES = \['KeyG'/)
})

test('the strip of all the keys at once is gone for the soldier', () => {
  const js = readFileSync(new URL('../src/game/input/overlay.js',import.meta.url),'utf8')
  assert.match(js,/options\.soldier \? '' : `<div class="cue">/)
})

test('the last five lines can be read again, each once, and the silent ones not', () => {
  const r = createRecall()
  for (let id = 1; id <= 7; id++) for (let k = 0; k < 3; k++) r.hear({line:{who:'Vy',text:'câu '+id,id}})
  r.hear({line:{who:null,text:'',id:8}})
  r.hear({line:null})
  assert.deepEqual(r.lines.map(l => l[1]),['câu 3','câu 4','câu 5','câu 6','câu 7'])
})
