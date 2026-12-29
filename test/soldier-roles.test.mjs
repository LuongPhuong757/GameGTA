import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {KINDS,ROLES,AID,LEAD,NADE,SHOT,bite,dealt,savable} from '../src/soldier/roles.js'
import {REACH} from '../src/soldier/incoming.js'
import {lighten,readSoldier} from '../src/soldier/asset.js'
import {createFoes} from '../src/soldier/foes.js'
import {createBattle} from '../src/soldier/battle.js'
import {createGround} from '../src/soldier/ground.js'
import {forceFor} from '../src/soldier/story/director.js'
import {gradeOf} from '../src/soldier/growth.js'
import {WARN} from '../src/soldier/hunt.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'

const count = (list, kind) => list.filter(k => k === kind).length

test('no more than half of a team are of a kind, one of each but the runners, another lot each time', () => {
  for (const n of [1,2,3,4,6,8]) for (const shields of [0,1,2]) for (let k = 0; k < 200; k++) {
    const list = dealt(KINDS,n,shields)
    if (Math.min(n >> 1,n-shields) < 1) { assert.deepEqual(list,[]); continue }
    const odd = list.filter(Boolean)
    assert.equal(list.length,n)
    assert.ok(odd.length >= 1 && odd.length <= n >> 1)
    for (const kind of ['bomber','medic','captain']) assert.ok(count(list,kind) <= 1)
    assert.ok(list.slice(0,shields).every(r => r === null),'who has a shield is a rifleman')
  }
  const sign = list => list.filter(Boolean).sort().join(), seen = new Set()
  let last = null
  for (let k = 0; k < 60; k++) { const list = dealt(KINDS,4,0,last); assert.notEqual(sign(list),last && sign(last)); seen.add(sign(list)); last = list }
  assert.ok(seen.size > 6,'mixes seen: '+seen.size)
  // Only what is allowed; nothing without it, or for a word that is none.
  for (let k = 0; k < 50; k++) assert.deepEqual([...new Set(dealt(['medic'],8).filter(Boolean))],['medic'])
  for (const roles of [undefined,null,[],['chief'],'medic']) assert.deepEqual(dealt(roles,8),[])
  assert.deepEqual(forceFor({waves:1,shooters:1,skill:1,roles:['rush']}).roles,['rush'])
})

test('a shell is hard near by, harmless far off, and never kills one in full health', () => {
  assert.ok(bite(2) === SHOT.harm && bite(SHOT.none) === 0 && bite(60) === 0 && bite(12) < .6*SHOT.harm)
  const most = SHOT.n*SHOT.harm*(.85+.15*(1+LEAD.skill))
  assert.ok(most > 35 && most/(gradeOf(1).health/100) < 50,'in chapter 1 '+most/(gradeOf(1).health/100))
})

test('a medic can do nothing for some falls, nor for a guard', () => {
  assert.ok(savable({},'body') && savable({},'limb'))
  for (const part of ['head','blast','car','fire','plate',undefined]) assert.ok(!savable({},part))
  for (const of of [{home:{}},{high:9},{lord:true},{chief:true},{saved:true}]) assert.ok(!savable(of,'body'))
})

// ---- the true men, on open ground, and the true count of them --------------
const file = name => { const f = readFileSync('data/street/'+name); return f.buffer.slice(f.byteOffset,f.byteOffset+f.length) }
const kit = lighten(readSoldier(file('soldier.bin')),file('soldier-light.bin'))
const FLOOR = -19.2
function stage({following = false, walls = []} = {}) {
  const u = {night:{value:0},sun:{value:new T.Vector3(.3,.9,.2)},lantern:{value:[]},flare:{value:[]},lightCount:{value:0},mains:{value:1}}
  const ctx = {scene:new T.Scene(),camera:new T.PerspectiveCamera(),u,shapes:walls}
  const geo = geometry(ctx,new T.Vector3()), feet = body(geo), position = new T.Vector3(0,FLOOR,0), velocity = new T.Vector3()
  const motor = {position,velocity,geo,feet,street:feet.street}, player = {motor,down:false,struck:(...o) => { hits.push(o); battle.struck(...o) }}
  const ground = createGround(geo,feet), hits = [], bursts = [], heard = [], news = []
  for (let k = 0; k < 500; k++) ground.step(position)
  const marks = {flare:() => ({show() {},step() {},off() {}}),trace() {},hit() {}}
  const foes = createFoes(ctx,kit,{ground,player,marks,say:name => heard.push(name)})
  const battle = createBattle({ctx,motor,lens:{kick() {}},foes,ground,kits:{list:[],carried:1,add() {},clear() {}},player,say() {},story:true})
  battle.told = o => news.push(o)
  battle.tough = 3
  foes.following = battle.following = following
  // What stands in for the city: the ground, and nothing else.
  const trace = (o, d, most) => { const t = (FLOOR-o.y)/d.y; return d.y < 0 && t >= -1e-6 && t <= most ? {d:Math.max(0,t),n:new T.Vector3(0,1,0)} : null }
  foes.arm({trace,burst:(...o) => bursts.push([o[0].clone(),...o.slice(1)])})
  ctx.camera.position.set(0,FLOOR+1.7,0)
  let t = 0
  const run = (s, each = null) => { for (let k = 0; k < Math.round(s*30); k++) { battle.health = Math.max(battle.health,60); battle.step(t += 1/30,1/30,{}); if (each?.() === true) return true } return false }
  const shoot = (man, part = 'body', damage = 1e4) => { const prey = {man,part,damage,at:man.march.position.clone().setY(man.march.position.y+1.2)}; const dead = foes.wound(prey,new T.Vector3(0,0,1)); battle.hit(prey,dead); return dead }
  const put = (role, x, z, skill = 1) => foes.enlist({x,z},skill,{role})
  const alive = () => foes.men.filter(m => m.on && !m.dead)
  // As if a team had come to where they stand, a moment ago.
  const begin = (...list) => { const men = list.map(o => put(...o)); battle.state = 'fight'; battle.part = battle.parts = 1; battle.left = men.length; run(.1); return men }
  return {ctx,foes,battle,ground,player,position,hits,bursts,heard,news,run,shoot,put,alive,begin}
}

test('without kinds a wave is of riflemen, with them they come and are put down like any', () => {
  const s = stage()
  s.battle.call({waves:1,team:4,shooters:2,skill:1})
  s.run(WARN+25,() => s.alive().length === 4)
  assert.equal(s.alive().length,4)
  assert.ok(s.alive().every(m => !m.role && m.hp === 100*s.foes.hardy && m.figure.worn === 'rifle' && !m.cloth))
  for (const m of s.alive()) s.shoot(m,'head')
  s.run(.2)
  assert.equal(s.battle.state,'calm')
  s.battle.call({waves:1,team:8,shooters:2,skill:1,roles:KINDS,shields:2})
  // One player has four of them at a time; as one falls the next comes.
  const men = []
  for (let n = 0; n < 12 && men.length < 8; n++) {
    s.run(WARN+30,() => s.alive().length === Math.min(4,8-men.length))
    const m = s.alive()[0]
    men.push({role:m.role,plate:m.plate})
    assert.ok(s.shoot(m,'head',110),'one in the head is enough for '+m.role)
  }
  const odd = men.filter(m => m.role)
  assert.equal(men.length,8)
  assert.ok(odd.length >= 2 && odd.length <= 4)
  assert.ok(odd.every(m => !(m.plate > 0)) && men.filter(m => m.plate > 0).length === 2)
  s.run(.2)
  assert.deepEqual([s.battle.state,s.battle.left],['calm',0])
})

test('a team is there also when no way at all leads to the player, out in the street', () => {
  const wall = (x, z, w, d) => ({x,y:-17,z,w,h:5,d,tag:'building'}), R = 6
  const s = stage({walls:[wall(0,R,2*R+1,1),wall(0,-R,2*R+1,1),wall(R,0,1,2*R+1),wall(-R,0,1,2*R+1)]})
  assert.equal(s.ground.route(.5,.5,40.5,.5,60000),null)
  s.battle.call({waves:1,team:4,shooters:2,skill:1})
  let stranded = false
  s.run(60,() => { stranded ||= s.battle.stranded; return s.alive().length === 4 })
  assert.equal(s.alive().length,4)
  assert.ok(stranded && !s.battle.stranded)
  // Not shut in themselves, nor right upon him.
  for (const m of s.alive()) { const p = m.march.position; assert.ok(Math.hypot(p.x,p.z) > 30 && s.ground.route(p.x,p.z,p.x > 0 ? p.x-20 : p.x+20,p.z+1,14000)) }
})

test('one who is hidden beside his place and loses it, his leader being down, does not stop the game', () => {
  const s = stage(), [man] = s.begin([null,0,-30])
  s.run(.1,() => { Object.assign(man,{hid:true,spot:null}) })
  assert.ok(man.on && !man.dead)
})

test('he who runs at the player gets to him, fires only near by, and can be stopped on the way', () => {
  const s = stage(), [man] = s.begin(['rush',0,-40])
  assert.equal(man.figure.worn,'shotgun')
  assert.ok(man.hp > 100*s.foes.hardy)
  let far = 0, was = man.march.position.clone(), leap = 0, least = 99
  s.run(16,() => {
    const p = man.march.position
    leap = Math.max(leap,p.distanceTo(was)); was.copy(p)
    least = Math.min(least,man.away)
    if (s.heard.includes('scatter') && !far) far = man.away
  })
  assert.ok(far > 0 && far <= SHOT.reach+.5,'first fired at '+far)
  assert.ok(least < 6,'came as near as '+least)
  assert.ok(leap < .5,'no leap: '+leap)
  assert.ok(s.hits.length > 1)
  assert.ok(s.hits.every(([n]) => n <= SHOT.n*SHOT.harm*1.2))
  // Rounds slow him: hit all the way he does not get there.
  const o = stage(), [run] = o.begin(['rush',0,-40])
  let shots = 0, tick = 0
  o.run(6,() => { if (++tick%8 === 0 && !run.dead && run.seen) { shots++; o.shoot(run,'body',36) } return run.dead })
  assert.ok(run.dead && run.away > SHOT.reach,`down after ${shots} rounds at ${run.away}`)
  assert.equal(o.hits.length,0)
})

test('a grenade comes only for one who stays, with a ring long before, and not among their own', () => {
  const s = stage(), [man] = s.begin(['bomber',0,-24])
  const {nade} = s.foes.special
  let up = 0, t = 0
  const wait = (secs, stop) => s.run(secs,() => { t += 1/30; if (nade.ring.visible && !up) up = t; return stop?.() })
  // On the move he is left alone.
  s.run(14,() => { s.position.x = 6*Math.sin((t += 1/30)*.8); return nade.ring.visible })
  assert.ok(!nade.ring.visible && !s.bursts.length)
  t = 0
  wait(20,() => s.bursts.length > 0)
  assert.equal(s.bursts.length,1)
  assert.ok(up > 0 && t-up > 2,'warned for '+(t-up))
  const [at,size,chain,harm] = s.bursts[0]
  assert.ok(Math.hypot(at.x-s.position.x,at.z-s.position.z) < 3)
  assert.deepEqual([size,chain,harm],[.75,3,NADE.harm])
  assert.ok(s.heard.includes('pin') && s.heard.includes('beep'))
  // The next a good while after.
  const first = t; up = 0
  wait(40,() => s.bursts.length > 1)
  assert.ok(t-first >= NADE.pause,'after '+(t-first))
  // Shot down with the ring there, he throws nothing.
  s.run(40,() => nade.ring.visible && !nade.flying)
  assert.ok(man.doing > 0)
  s.shoot(man); s.run(4)
  assert.ok(!nade.ring.visible && s.bursts.length === 2)
  // One of his own by the player: none at all. Nor too near, nor too far.
  for (const [z,mate] of [[-24,true],[-5,false],[-60,false]]) {
    const o = stage(), men = o.begin(['bomber',0,z],...mate ? [[null,2,2]] : [])
    o.run(14,() => { men.forEach((m,k) => { m.halt = true; m.march.position.set(k ? 2 : 0,m.march.position.y,k ? 2 : z) }) })
    assert.equal(o.bursts.length,0,'from '+z)
  }
})

test('a medic gets one who fell back up, once, and the count stays right to the end', () => {
  const s = stage(), [medic,man,other] = s.begin(['medic',8,-26],[null,0,-26],[null,-6,-28])
  // He only stands by, so that it can be told what comes of the medic.
  assert.ok(s.shoot(man))
  assert.equal(s.battle.left,2)
  const gen = man.gen
  let began = 0, t = 0
  assert.ok(s.run(16,() => { t += 1/30; if (medic.doing > 0 && !began) began = t; return !man.dead }),'he is up again')
  assert.ok(t-began > AID.time-.2,'it takes a while: '+(t-began))
  assert.ok(man.on && man.gen > gen && man.saved)
  assert.equal(man.hp,100*s.foes.hardy*AID.part)
  assert.equal(s.battle.left,3)
  assert.equal(s.battle.state,'fight')
  assert.ok(s.news.some(o => o.news?.head.includes('cứu thương')))
  // Put down again he stays down.
  s.run(2)
  assert.ok(s.shoot(man))
  assert.equal(s.battle.left,2)
  s.run(8)
  assert.ok(!man.on || man.dead)
  s.shoot(medic); s.shoot(other); s.run(.2)
  assert.deepEqual([s.battle.left,s.battle.state],[0,'calm'])
})

test('hit, he lets go; shot down on the way, the fight ends without the other', () => {
  const s = stage(), [medic,man] = s.begin(['medic',5,-26],[null,0,-26])
  s.shoot(man)
  assert.ok(s.run(12,() => medic.doing > .5))
  s.shoot(medic,'limb',10)
  assert.ok(!medic.patient && medic.doing === 0 && medic.balk > 0)
  s.run(1)
  assert.ok(man.dead && !medic.patient)
  // Left in peace he comes back to it.
  assert.ok(s.run(12,() => medic.doing > .5) && man.dead)
  s.shoot(medic)
  s.run(.2)
  assert.deepEqual([s.battle.left,s.battle.state],[0,'calm'])
  s.run(8)
  assert.ok(man.dead || !man.on)
  assert.equal(s.battle.left,0)
})

test('neither one shot in the head nor one blown up gets up; nor a third', () => {
  const s = stage(), [medic,...men] = s.begin(['medic',0,-30],[null,4,-30],[null,-4,-30],[null,0,-35],[null,6,-34],[null,-6,-34])
  s.shoot(men[0],'head'); s.shoot(men[1],'blast')
  s.run(9)
  assert.ok(men.slice(0,2).every(m => m.dead || !m.on))
  assert.equal(s.battle.left,4)
  for (const [k,m] of [[1,men[2]],[2,men[3]]]) { s.shoot(m); assert.ok(s.run(14,() => !m.dead),'number '+k); assert.equal(medic.cures,k) }
  s.shoot(men[4])
  s.run(10)
  assert.ok(men[4].dead || !men[4].on)
  assert.equal(s.battle.left,s.alive().length)
})

test('whoever falls and whoever gets up, the count is of those who stand, and every fight ends', () => {
  let up = 0
  // With few about at a time it is one fight in three that a medic gets to someone in.
  for (let n = 0; n < 8 || !up && n < 40; n++) {
    const s = stage()
    s.battle.call({waves:2,team:6,shooters:2,skill:1,roles:KINDS})
    let next = 4
    s.foes.news = (news => (what, man) => { if (what === 'risen') up++; news(what,man) })(s.foes.special.news)
    const over = s.run(200,() => {
      const men = s.alive()
      if (s.battle.state === 'fight') assert.ok(s.battle.left >= men.length,`left ${s.battle.left}, ${men.length} stand`)
      // The medic last of all, the rest one by one in no order.
      if ((next -= 1/30) < 0 && men.length) { next = .6+Math.random()*2.6; const rest = men.filter(m => m.role !== 'medic'); s.shoot((rest.length ? rest : men)[Math.floor(Math.random()*(rest.length || men.length))],Math.random() < .85 ? 'body' : 'head') }
      return s.battle.state === 'calm'
    })
    assert.ok(over,'still '+s.battle.state+', '+s.battle.left+' left, '+s.alive().length+' stand')
    assert.equal(s.alive().length,0)
  }
  assert.ok(up > 0,'got up in all: '+up)
})

test('a leader makes them a little better; without him they run and hold their fire for a while', () => {
  const s = stage(), [boss,...men] = s.begin(['captain',0,-28],[null,5,-26],[null,-5,-26],['rush',9,-28])
  s.run(1)
  for (const m of men) assert.ok(Math.abs(m.skill-1-LEAD.skill) < 1e-9)
  assert.ok(s.run(12,() => s.heard.includes('distant') || s.heard.includes('scatter')),'they were at it')
  s.shoot(boss)
  assert.ok(men.every(m => m.shaken > 5))
  s.heard.length = 0
  s.run(LEAD.shaken*.85)
  assert.ok(!s.heard.includes('distant') && !s.heard.includes('scatter'),'not a round meanwhile')
  s.run(2)
  assert.ok(men.every(m => m.shaken === 0 && m.skill === 1))
  assert.ok(s.run(20,() => s.heard.includes('distant') || s.heard.includes('scatter')),'then they are at it again')
  assert.equal(s.battle.left,3)
})

test('the other machines show what each is, the ring, and one who got up', () => {
  const lead = stage(), other = stage({following:true})
  let t = 0
  const tell = () => { t += 1/12; other.battle.follow(JSON.parse(JSON.stringify(lead.battle.pack()))); other.foes.follow(JSON.parse(JSON.stringify(lead.foes.pack())),t); other.foes.special.watch(JSON.parse(JSON.stringify(lead.foes.special.pack()))); other.foes.now(t-.1) }
  let beat = 0
  const run = (secs, stop) => lead.run(secs,() => { if (++beat%2 === 0) { tell(); other.run(1/15) } return stop?.() })
  lead.foes.told = {shot() {},hit() {},fell:(man, at, way) => other.foes.fell(other.foes.men[man.name],at.clone(),way.clone())}
  const [medic,man,bomber] = lead.begin(['medic',6,-26],[null,0,-26],['bomber',-9,-24]), there = m => other.foes.men[m.name]
  run(1)
  assert.deepEqual([there(medic).role,there(man).role,there(bomber).role],['medic',null,'bomber'])
  assert.equal(lead.foes.pack().find(r => r[0] === man.name).length,18,'nothing more is told of a rifleman')
  lead.shoot(man)
  assert.ok(there(man).dead)
  assert.ok(run(10,() => there(medic).doing > .3))
  assert.ok(there(man).on)
  assert.ok(run(10,() => !man.dead))
  run(.3)
  assert.ok(!there(man).dead && there(man).on && there(man).rising > 0 && there(man).told === man.gen)
  assert.equal(other.battle.left,3)
  assert.ok(run(30,() => other.foes.special.nade.ring.visible),'the ring is shown there too')
  assert.ok(other.heard.includes('pin'))
  const a = lead.foes.special.nade.ring.position, b = other.foes.special.nade.ring.position
  assert.ok(a.distanceTo(b) < .1)
  assert.ok(run(8,() => lead.bursts.length > 0))
  run(.3)
  assert.ok(!other.foes.special.nade.ring.visible && !other.bursts.length)
  // What makes no sense is passed over.
  other.foes.special.watch([[1,2,'x',4],[1]]); other.run(.1)
  assert.ok(!other.foes.special.nade.ring.visible && !other.foes.special.nade.shell.visible)
  const row = lead.foes.pack()[0].slice(0,18)
  other.foes.follow([[...row,99,'a',null,1e9]],t+=1/12); other.run(.1)
  assert.ok(there({name:row[0]}).doing === 0 && there({name:row[0]}).rising === 0)
})

test('every kind has a name, a colour and a sign of its own', () => {
  assert.equal(new Set(KINDS.map(k => ROLES[k].name)).size,4)
  assert.equal(new Set(KINDS.map(k => ROLES[k].icon)).size,4)
  assert.ok(REACH > 0)
})
