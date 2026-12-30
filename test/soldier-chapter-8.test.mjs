// Chapter 8 (src/soldier/story/eight.js, dark.js) and its night without
// power (blackout.js, story/stealth.js): what is lit when, what a torch and
// the dark do for him who looks, and the ground it is fought on.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {eight} from '../src/soldier/story/eight.js'
import {DEAL,JAMMER,KHOI,LAMPS,LEVERS,LIST,MANNED,TENTS,WORKS} from '../src/soldier/story/dark.js'
import {SITES,out,solids,stations} from '../src/soldier/posts.js'
import {MISSES,createDirector,unwiped} from '../src/soldier/story/director.js'
import {FLARE,FLASH,createBlackout,flareAt,powered} from '../src/soldier/blackout.js'
import {DEEP,WIDE,quarter,quarterCode} from '../src/render/quarter.js'
import {PANEL} from '../src/soldier/riddle/roles.js'
import {BEAM,DIM,SIGHT,notice,veiled} from '../src/soldier/story/stealth.js'
import {spies} from '../src/soldier/hunt.js'
import {chiefOf} from '../src/soldier/tasks.js'
import {gap} from '../src/soldier/slots.js'

const D = {...SITES[4],...MANNED.d}

test('in the dark a man sees what is near, and what his torch falls on', () => {
  const man = {x:0,z:0,yaw:0}, him = (x, z, more) => ({x,z,speed:3,stance:0,...more})
  assert.equal(veiled(man,him(0,-20)),1)
  assert.equal(veiled(man,him(0,-20,{dark:1})),1,'in the beam')
  assert.equal(veiled(man,him(12,-16,{dark:1})),DIM,'beside it')
  assert.ok(spies(man,him(20,-22)) && !spies(man,him(20,-26,{dark:1})) && spies(man,him(0,-26,{dark:1})))
  // Out of the light he is lost again sooner.
  assert.ok(spies(man,him(20,-40),true) && !spies(man,him(20,-40,{dark:1}),true))
  assert.ok(notice(man,him(9,-12),true) > 4*notice(man,him(9,-12,{dark:1}),true))
  assert.equal(notice(man,him(9,-SIGHT/DIM,{dark:1}),true),0)
  assert.ok(notice(man,him(1,-BEAM[0]/2,{dark:1}),true) > .3)
  // The dark does nothing for one who runs close by.
  assert.equal(notice(man,him(6,8,{dark:1,speed:9}),true),notice(man,him(6,8,{speed:9}),true))
})

function night(more = {}) {
  const men = [], ctx = {u:{},scene:new T.Scene(),camera:new T.PerspectiveCamera()}, told = [], lit = {}, fired = [], sounds = []
  const self = {id:1,me:true,position:new T.Vector3(900,-19.2,900),low:{stance:0},shots:0,down:false,away:false,torch:false}, crew = {self,list:[self]}
  const marks = {trace() {}}, foes = {men}, b = createBlackout(ctx,eight.power,{sites:SITES,foes,crew,fired,marks,light:(id,v) => { lit[id] = v },tell:head => told.push(head),loud:name => sounds.push(name),...more})
  return {ctx,men,foes,told,lit,b,self,crew,fired,marks,sounds,run(now, secs = 2, beat = null) { for (let k = 0; k < secs*60; k++) b.step(1/60,now,beat) }}
}
const NOW = more => ({at:2,said:9,clock:0,broken:{},facts:{},...more})

test('the city goes dark, comes back one quarter after another, and may be cut again; the headquarters goes with the station', () => {
  const {ctx,foes,told,lit,run,sounds} = night(), now = {...NOW(),at:0,said:1}, [x,z] = [SITES[4].x,SITES[4].z]
  run(now)
  assert.deepEqual([ctx.u.mains.value,lit.d,foes.gloom(0,0),told.length],[1,1,0,0])
  now.said = 3
  run(now)
  assert.deepEqual([ctx.u.mains.value,lit.d,foes.gloom(0,0),foes.gloom(x,z)],[0,1,1,0])
  Object.assign(now,{at:12,facts:{grid:'lit'}})
  sounds.length = 0
  run(now,6)
  // Half way some quarters have it and some have not.
  const places = Array.from({length:8},(_,k) => foes.gloom(k*210+5,600)), on = places.filter(v => v === 0).length
  assert.ok(on > 0 && on < 8,places.join())
  run(now,9)
  assert.deepEqual([ctx.u.mains.value,foes.gloom(0,0),told.length],[1,0,2])
  assert.ok(sounds.filter(s => s === 'clang').length >= 8,'each quarter is heard')
  now.broken['cat-lai'] = 1
  run(now)
  assert.deepEqual([ctx.u.mains.value,foes.gloom(0,0),lit.d],[0,1,1])
  // The other way: the station burnt out, and the headquarters with it. One
  // who comes in late finds it as it is, with nothing told.
  const late = night()
  late.run(NOW({at:14,facts:{grid:'dark'}}),1/60)
  assert.deepEqual([late.ctx.u.mains.value,late.lit.d,late.foes.gloom(x,z),late.told.length],[0,0,1,0])
  assert.deepEqual(powered(eight.power,NOW({at:7,said:2})),{city:false,post:true})
})

test('the quarters: none lit without power, all with it, the same for the shader and for the rest', () => {
  for (let x = -2000; x < 2000; x += 137) for (let z = -2000; z < 2000; z += 151) {
    assert.equal(quarter(x,z,0),0)
    assert.equal(quarter(x,z,1),1)
  }
  // The figures in the text of the one are those of the other.
  assert.ok(quarterCode.includes(`${WIDE}.,${DEEP}.`) && quarterCode.includes('.1125') && quarterCode.includes('c.x*3.+c.y*5.,8.'))
})

test('those in the dark carry torches, those in the light and the fallen none', () => {
  const s = night(), man = (x, z, more) => ({on:true,dead:false,name:s.men.length,yaw:0,march:{position:new T.Vector3(x,-19.2,z)},...more})
  s.men.push(man(0,0),man(4,0),man(8,0,{dead:true}),man(12,0,{high:1}),man(SITES[4].x,SITES[4].z))
  s.run(NOW())
  const beams = s.ctx.scene.children.find(o => o.name === 'Torch beam')
  assert.equal(beams.count,2)
  s.run(NOW({at:6,facts:{grid:'dark'}}))
  assert.equal(beams.count,3)
  // Lamps that do not burn are nowhere near: they take no one's place among the nearest.
  for (const l of s.ctx.lamps) assert.ok(l.intensity > .01 || l.p.y < -1000)
})

test('his torch, a shot, a floodlight and a flare each show him; the floodlight till it is shot out', () => {
  const s = night(), {self,foes,b} = s, now = NOW(), [one,two] = LAMPS, here = () => foes.gloom(self.position.x,self.position.z)
  s.run(now)
  assert.equal(here(),1)
  self.torch = true
  s.run(now,.1)
  assert.deepEqual([here(),foes.gloom(self.position.x+6,self.position.z)],[0,1],'him, not one beside him')
  assert.equal(s.ctx.lamps.filter(l => l.intensity > .35 && l.p.distanceTo(self.position) < 20).length,2,'his own light, near and far')
  self.torch = false
  self.shots = 1
  s.run(now,.1)
  assert.equal(here(),0)
  s.run(now,FLASH+.1)
  assert.equal(here(),1)
  // Rounds past the lamp do nothing; one through its head puts it out, his own or a teammate's.
  const head = o => new T.Vector3(o.x,b.masts.find(m => m.id === o.id).l.home.y,o.z), from = new T.Vector3(one.x+20,-17.8,one.z)
  assert.equal(foes.gloom(one.x,one.z),0)
  s.fired[0](head(one).add(new T.Vector3(-20,9,0)),from)
  assert.deepEqual(now.broken,{})
  s.fired[0](from.clone().lerp(head(one),1.6),from)
  assert.deepEqual(now.broken,{'den-1':1})
  s.run(now,.1)
  assert.ok(foes.gloom(one.x,one.z) === 1 && s.sounds.includes('shatter'))
  const mate = {id:2,me:false,position:new T.Vector3(two.x+15,-19.2,two.z),shots:0}, gun = mate.position.clone().setY(-17.8)
  s.marks.trace(gun,gun.clone().lerp(head(two),1.5))
  assert.equal(now.broken['den-2'],undefined,'an enemy’s round is no one’s')
  s.crew.list.push(mate)
  s.marks.trace(gun,gun.clone().lerp(head(two),1.5))
  assert.equal(now.broken['den-2'],1)
  // The flare: over the squad, for a while, then dark again.
  const beat = {flares:15}
  Object.assign(now,{clock:FLARE.first+1})
  s.run(now,1/60,beat)
  assert.deepEqual([here(),foes.gloom(self.position.x+80,self.position.z)],[0,1])
  now.clock = FLARE.first+FLARE.burns+1
  s.run(now,1/60,beat)
  assert.equal(here(),1)
  assert.deepEqual([flareAt(15,1),flareAt(15,FLARE.first+16),flareAt(undefined,50)],[null,{n:1,t:1},null])
})

test('two yards of four, all standing clear, the commander in the last', () => {
  assert.deepEqual(D.teams.map(t => t.length),[4,4])
  const own = solids([D]), all = stations(D)
  for (const [x,z,up] of all) { const p = out(D,x,z); if (!up) assert.ok(own.every(s => gap(s,p.x,p.z) > .3),`${x} ${z}`) }
  const c = chiefOf(D)
  assert.deepEqual([all[c][3],all[c][2]],[1,0])
  assert.ok(D.tasks.length === 1 && D.tasks[0].kind === 'card','no flag to be held')
  // Others play it as it was.
  assert.ok(SITES[4].teams.length === 5 && !SITES[4].drawn)
})

test('the ground: the places can be got at, with cover near, away from the guards', () => {
  const near = (x, z) => solids(WORKS).map(s => gap(s,x,z)).sort((a,b) => a-b), guards = stations(D).map(([x,z]) => out(D,x,z))
  assert.ok(near(JAMMER.x,JAMMER.z)[0] > 2 && near(JAMMER.x,JAMMER.z)[4] < 14)
  for (const {x,z} of LAMPS) assert.ok(near(x,z)[0] > 1 && Math.hypot(x-JAMMER.x,z-JAMMER.z) < 26)
  for (const [x,z] of [LEVERS,LIST,DEAL,[KHOI.x,KHOI.z]]) assert.ok(near(x,z)[0] > .4,x+' '+z)
  // The list is to be read by another than the one at the levers.
  assert.ok(Math.hypot(LIST[0]-LEVERS[0],LIST[1]-LEVERS[1]) > PANEL+12)
  const away = Math.hypot(KHOI.x-DEAL[0],KHOI.z-DEAL[1])
  assert.ok(away > 9 && away < 16 && KHOI.door < KHOI.z-15)
  // But for the two tents: that camp is given up by then (eight-scene.js, deal).
  for (const b of eight.beats) if (b.on && b.spots !== TENTS) assert.ok(guards.every(g => Math.hypot(g.x-b.on[0],g.z-b.on[1]) >= 42),b.goal)
})

// All there is of what came before, and what is chosen.
const world = facts => ({pick:b => ({x:b.on?.[0] ?? 0,y:-19.2,z:b.on?.[1] ?? 0}),fight() {},won:() => true,progress:() => ({beaten:1,share:1}),spot:() => null,cleared:() => true,held:() => true,saga:() => facts})
// Where one has to be now: where a beat has several places, at the next of them.
const standing = d => { const s = unwiped(d.beat,d.now)[0]; return s ? {x:s.on[0],z:s.on[1],y:s.on[2]} : d.place }
function play(facts, wish, dull, dice) {
  const d = createDirector(eight,world(facts),() => dice), been = [], heard = []
  for (let k = 0; k < 60*60*20 && !d.now.done; k++) {
    const b = d.beat, r = d.now.riddle, at = standing(d) ?? {x:0,z:0}
    if (b && been.at(-1) !== b) been.push(b)
    if (b?.kind === 'choose') d.vote(1,wish)
    if (b?.kind === 'break') for (const id of [b.what].flat()) d.now.broken[id] = 1
    if (r && !r.done) { if (dull) r.misses = MISSES; else d.act(1,d.hint()) }
    d.step(.1,[{id:1,x:at.x,z:at.z,down:false}])
    if (d.now.line?.text && heard.at(-1)?.id !== d.now.line.id) heard.push({...d.now.line})
  }
  assert.ok(d.now.done,'stops at '+d.now.at)
  return {been,now:d.now,told:heard.map(l => l.who+': '+l.text).join('\n')}
}
test('whatever came before and whatever is chosen: one riddle, one choice, each its own scene, and Vy still to be freed', () => {
  const kept = {folk:'saved',tape:'kept',brother:'friend',lam:'alive',khoi:'hurt',engineer:'power',family:'saved',book:'read',proof:3}, lost = {folk:'lost',tape:'lost',brother:'dead',lam:'dead',khoi:'free',engineer:'radio',family:'lost',book:'lost',proof:0}
  const seen = {}
  for (const facts of [{},kept,lost]) for (const wish of ['real','fake','refused']) for (const dull of [false,true]) for (const dice of [.1,.9]) {
    const {been,now,told} = play(facts,wish,dull,dice), n = f => been.filter(f).length
    assert.ok(been.length >= 11 && been.length <= 30,been.length+' beats')
    assert.deepEqual([n(b => b.kind === 'solve'),n(b => b.kind === 'choose'),n(b => b.kind === 'hold'),n(b => b.kind === 'post')],[1,1,0,+(wish === 'refused')])
    assert.deepEqual([now.facts.deal,now.facts.grid],[wish,dull ? 'dark' : 'lit'])
    assert.equal(now.facts.proof ?? 0,Math.max(0,(facts.proof ?? 0)+(dull ? 0 : 1)-(wish === 'real' && facts.book !== 'lost' ? 1 : 0)),'half of it was no proof, and costs none')
    // Who gave it finds the camp open; after that he is looked for like anyone.
    const after = been.slice(been.findIndex(b => b.kind === 'choose')+1).filter(b => b.scene !== 'khoi' && b.kind !== 'talk' && b.place !== 'so'), quiet = after.slice(after.findIndex(b => b.spots))
    if (wish === 'real') assert.ok(quiet[0].spots === TENTS && quiet.slice(0,2).every(b => !b.force && !b.patrol && !b.limit && !b.sides && !b.flares && !b.visit),quiet.map(b => b.goal).join())
    // He is looked for, and hides behind their doors; here he has put those down (`world`), and the last team comes.
    assert.deepEqual([after.filter(b => b.spots && b.spots !== TENTS).map(b => b.kind),after.filter(b => b.visit).length,after.filter(b => b.kind === 'fight' && b.loud).length],[['hide'],2,1])
    // On to the general headquarters in every one of them.
    assert.ok(/Tổng hành dinh/.test(been.at(-1).goal) && /đưa lên tháp Eiffel, qua ngả Tổng hành dinh/.test(told))
    assert.equal(n(b => b.kind === 'fight' && b.when?.deal === 'fake'),+(wish === 'fake'))
    assert.equal(/Lâm:/.test(told),wish === 'fake' && facts.lam === 'alive')
    assert.equal(/Kỹ sư điện:/.test(told),facts.engineer === 'power')
    assert.equal(been.find(b => b.kind === 'solve').level,facts.engineer === 'power' ? 1 : 2)
    if (facts.book === 'lost') assert.ok(been.find(b => b.kind === 'choose').options[0].title.includes('nửa'))
    seen[wish] = (seen[wish] ?? new Set()).add(been.map(b => eight.beats.indexOf(b)).join())
  }
  assert.ok(Object.values(seen).every(s => s.size >= 8),'they are seldom the same')
})
test('on record: a piece of evidence may be lost again, but never below none', () => {
  const beat = facts => ({beats:[{kind:'talk',lines:[],facts}]}), end = (had, facts) => { const d = createDirector(beat(facts),world(had)); for (let k = 0; k < 9; k++) d.step(.1,[{x:0,z:0}]); return d.now.facts.proof }
  assert.deepEqual([end({proof:3},{proof:'-1'}),end({},{proof:'-1'}),end({proof:1},{proof:'+1'})],[2,0,2])
})
