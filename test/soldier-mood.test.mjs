// What the music is to feel like, from what goes on (src/soldier/mood.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {APART,MOODS,STAY,AFTER,bridgeTone,createKeeper,createWatch,moodOf,toneOf,wordsOf} from '../src/soldier/mood.js'
import {chapterOf} from '../src/soldier/story/chapters.js'

test('one mood for each thing that goes on', () => {
  const is = (want, s) => assert.equal(moodOf(s),want,JSON.stringify(s))
  is('walk',{}); is('tense',{near:true}); is('fight',{near:true,hot:true}); is('fight',{kind:'chase'})
  is('film',{film:'film',hot:true}); is(null,{lost:true,hot:true}); is('boss',{kind:'boss',hot:true})
  is('riddle',{kind:'solve'}); is('riddle',{kind:'choose'}); is('tense',{kind:'solve',near:true}); is('riddle',{kind:'solve',near:true,open:true}); is('fight',{kind:'solve',hot:true,open:true})
  is('tender',{kind:'talk',tone:'tender',near:true}); is('sorrow',{kind:'talk',tone:'sorrow',hot:true})
  is('rise',{done:true,last:'tender'}); is('sorrow',{done:true,last:'sorrow'}); is('tense',{done:true,last:'tense'})
})
test('how a talk sounds: who speaks, who does not, and what for', () => {
  const talk = (lines, when) => toneOf({kind:'talk',lines,when},0)
  assert.equal(talk([['Vy','a']]),'tender')
  assert.equal(talk([['Vy','a']],{family:'saved'}),'rise')
  assert.equal(talk([['Khôi','a'],['Cắt','b']]),'tense')
  assert.equal(talk([['Vy','a'],[null,''],['Vy','b'],[null,'']]),'sorrow')
  assert.equal(talk([['Vy','a']],{lam:['dead',null]}),'tender','one of several is no word of it')
  assert.equal(talk([['Vy','a']],{lam:'dead'}),'sorrow')
  assert.equal(toneOf({kind:'go',mood:'rise'},1),'rise')
  assert.equal(toneOf({kind:'go'},1),null)
  assert.equal(bridgeTone([['Cắt','a',{x:'lost'}]]),'sorrow')
  assert.equal(bridgeTone([['Cắt','a',{x:'saved'}],['Cắt','b']]),'walk')
})
test('every exception is still said in its chapter, and every tone is a mood', () => {
  for (const [n,words,mood] of APART) assert.ok(MOODS.includes(mood) && chapterOf(n).beats.some(b => words.test(wordsOf(b))),n+' '+words)
  for (let n = 1; n <= 10; n++) for (const b of chapterOf(n).beats) { const t = toneOf(b,n); assert.ok(t === null ? b.kind !== 'talk' : t === 'still' || MOODS.includes(t)) }
})
test('no nervous changes; a fight comes soon and goes late, a death at once', () => {
  const keep = createKeeper(), run = (want, s) => { let m; for (let t = 0; t < s; t += .1) m = keep(.1,want); return m }
  assert.equal(keep(.1,'walk'),'walk')
  assert.equal(keep(.1,'tender'),'tender','at the start at once')
  assert.equal(keep(.1,'walk'),'walk')
  run('walk',3)
  assert.equal(run('tense',2),'walk','it has only just begun')
  assert.equal(run('tense',STAY),'tense')
  assert.equal(run('fight',.3),'tense')
  assert.equal(run('fight',.6),'fight')
  assert.equal(run('walk',AFTER.fight-1),'fight')
  assert.equal(run('fight',.2),'fight')
  assert.equal(run('walk',AFTER.fight-1),'fight','counted anew')
  assert.equal(run('walk',2),'walk')
  // To and fro every second for a minute.
  let n = 0, was = 'walk'
  for (let i = 0; i < 600; i++) { const m = keep(.1,i%20 < 10 ? 'walk' : 'tense'); if (m !== was) { n++; was = m } }
  assert.ok(n <= 1,n+' changes')
  assert.equal(keep(.1,'sorrow'),'sorrow')
  assert.equal(run('walk',15),'sorrow')
  assert.equal(run('walk',4),'walk')
  assert.equal(keep(.1,null),null)
  assert.equal(keep(.1,'walk'),'walk')
})
test('read from the game: who is about, and what beat it is', () => {
  const men = [{on:true,calm:true,away:80}], beats = [{kind:'go',lines:[]},{kind:'talk',lines:[['Vy','a']]}]
  const now = {at:0,done:false,limit:0}, story = {now,get beat() { return beats[now.at] }}, battle = {state:'calm',raid:null}
  const watch = createWatch({battle,camps:null,patrols:{engaged:false},guests:null,foes:{men},story,chapter:0}), mood = () => moodOf(watch(.3))
  assert.equal(mood(),'walk')
  men[0].away = 30; assert.equal(mood(),'tense')
  Object.assign(men[0],{calm:false,seen:true}); assert.equal(mood(),'fight')
  men[0].dead = true; assert.equal(mood(),'walk')
  // One team is down, the next on its way.
  men[0].dead = false; battle.state = 'fight'; assert.equal(mood(),'fight')
  men[0].dead = true; battle.state = 'gap'; assert.equal(mood(),'fight')
  battle.state = 'calm'; assert.equal(mood(),'walk')
  battle.raid = {left:5}; assert.equal(mood(),'tense')
  battle.raid = null; now.at = 1; assert.equal(mood(),'tender')
  now.at = 2; now.done = true; assert.equal(mood(),'rise')
  battle.state = 'lost'; assert.equal(mood(),null)
})
