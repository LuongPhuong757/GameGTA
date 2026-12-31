// Chapters 4 to 10: what tells the story waits till no one is after the squad
// (story/director.js, `hush`), as in 1 to 3 (soldier-fond.test.mjs): nothing of
// it is lost, nothing hangs, and what helps just then is said at once.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createDirector,unwiped} from '../src/soldier/story/director.js'
import {four} from '../src/soldier/story/four.js'
import {five} from '../src/soldier/story/five.js'
import {six} from '../src/soldier/story/six.js'
import {seven} from '../src/soldier/story/seven.js'
import {eight} from '../src/soldier/story/eight.js'
import {nine} from '../src/soldier/story/nine.js'
import {ten} from '../src/soldier/story/ten.js'

const CHAPTERS = {four,five,six,seven,eight,nine,ten}
// What was settled before, three ways through the story.
const PASTS = [
  {radio:'heard',family:'saved',held:'lam',lam:'alive',barge:'saved',boatmen:'saved',arms:'loose',canal:'open',ken:'spared',book:'read',kyoto:'quiet',brother:'friend',bombs:'clear',engineer:'radio',safe:'open',vac:'asked',court:'stay',khoi:'free',bus:'stay',folk:'saved',tape:'lost',grid:'lit',deal:'fake',nhan:'home',signal:'strong',proof:6},
  {radio:'lost',family:'lost',held:'ha',lam:'dead',ha:'alive',barge:'lost',boatmen:'lost',arms:'sunk',canal:'shut',ken:'dead',book:'lost',kyoto:'loud',brother:'dead',bombs:'lost',engineer:'power',safe:'shut',court:'go',khoi:'hurt',bus:'on',folk:'lost',tape:'kept',grid:'dark',deal:'real',nhan:'lost',signal:'weak',proof:1},
  {held:'lam',brother:'bound',bombs:'clear',engineer:'power'}]
const ROLLS = [...new Set(Object.values(CHAPTERS).flatMap(c => c.beats.flatMap(b => b.roll ? [b.roll[0]] : [])))]
// Men are about in it from its first moment on.
export const about = b => !!b && !['talk','boss','choose'].includes(b.kind) && !!(b.force || b.captors || b.groups || b.patrol || b.sides || b.bar || b.visit)

/* One run by him who hears out what helps, then does it. `hunted`: they are after
   him all through every beat that has any of them. */
export function play(chapter, facts, {roll = 0, pick = 0, dull = false, hunted = false} = {}) {
  const said = [], rolls = Object.fromEntries(ROLLS.map(r => [r,Math.min(roll,Math.max(...chapter.beats.filter(b => b.roll?.[0] === r).map(b => b.roll[1]),0))]))
  const still = () => !d.now.line && d.now.queue.every(l => l[2]?.hush)
  const d = createDirector(chapter,{pick:b => ({x:b.on?.[0] ?? 0,y:b.on?.[2] ?? 0,z:b.on?.[1] ?? 0}),fight() {},won:() => still(),cleared:() => still(),held:() => still(),taken:() => 1,progress:() => ({beaten:9,share:1}),boss:() => 1,quarry:() => ({share:1,caught:still()}),
    failed() {},late() {},hunted:() => false,quiet:() => !(hunted && about(d?.beat)),saga:() => facts,run:of => of ?? {seed:5,rolls},spot:() => ({position:[0,0,0],yaw:0})})
  for (let k = 0; k < 12000 && !d.now.done; k++) {
    const b = d.beat, next = b && ['wipe','hide'].includes(b.kind) ? unwiped(b,d.now)[0]?.on : null, p = next ? {x:next[0],y:next[2],z:next[1]} : d.place, off = still() ? 0 : 900
    if (b?.kind === 'choose' && still()) d.vote(0,b.options[pick%b.options.length].id)
    if (b?.kind === 'solve' && still()) { if (dull && b.fail) d.now.riddle.misses = 9; else d.act(0,d.hint()) }
    if (b?.kind === 'break' && still()) for (const id of [b.what].flat()) d.now.broken[id] = 1
    d.step(.25,[{id:0,x:(p?.x ?? 0)+off,y:p?.y ?? 0,z:p?.z ?? 0,down:false}])
    const l = d.now.line
    if (l && said.at(-1)?.id !== l.id) said.push({...l,at:d.now.at,beat:d.beat,clock:d.now.clock})
  }
  assert.ok(d.now.done,chapter.title+' stops at '+d.now.at+' '+d.beat?.kind)
  return {said,facts:d.now.facts}
}
const every = f => { for (const [name,c] of Object.entries(CHAPTERS)) for (const [n,facts] of PASTS.entries()) for (const roll of [0,1,2]) for (const pick of [0,1]) for (const dull of [false,true]) f(c,facts,{roll,pick,dull},[name,n,roll,pick,dull].join(' ')) }
const words = run => run.said.map(l => l.text).filter(Boolean).sort()

test('hunted from end to end, each chapter still comes to its end, and all of the story is told', () => {
  every((c,facts,how,name) => {
    const calm = play(c,facts,how), hunted = play(c,facts,{...how,hunted:true})
    assert.deepEqual(words(hunted),words(calm),name)
    assert.deepEqual(hunted.facts,calm.facts,name)
  })
})
test('while men are after them no line that tells the story is said', () => {
  let held = 0
  every((c,facts,how,name) => { for (const l of play(c,facts,{...how,hunted:true}).said) { if (l.hush) held++; assert.ok(!(l.hush && about(l.beat)),name+': '+l.text) } })
  assert.ok(held > 100,'and there are some: '+held)
})
