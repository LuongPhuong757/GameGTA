// The duels with the three of the old squad (src/soldier/story/rival.js, ken.js,
// vac.js, nhan.js): what they can take, what is open when, that each can be won
// and can hurt, that the others see the same; and that no one of them is spoken
// of, or speaks, otherwise than he stands.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Object3D,Quaternion,Skeleton,Vector3} from 'three'
import {BLAST,ROUND,TOUGH,behind,createRival,toughOf,worn} from '../src/soldier/story/rival.js'
import {FAN,LOB,SWING,TURN,kenSpec} from '../src/soldier/story/ken.js'
import {SAYS,nearest,pick,vacSpec} from '../src/soldier/story/vac.js'
import {nhanSpec} from '../src/soldier/story/nhan.js'
import {createDanger,inside} from '../src/soldier/danger.js'
import {KEN} from '../src/soldier/story/marina.js'
import {HOME,OVER,SKIFF,VAC} from '../src/soldier/story/castle.js'
import {createCourt} from '../src/soldier/story/court.js'
import {NHAN} from '../src/soldier/story/dark.js'
import {met} from '../src/soldier/story/director.js'
import {chapterOf} from '../src/soldier/story/chapters.js'
import {fates} from '../src/soldier/story/ten.js'

// No bodies are fetched here.
console.warn = () => {}
const context = () => ({u:{night:{value:0},sun:{value:new Vector3(0,1,0)}},scene:{add() {}},camera:{position:new Vector3(0,-17,0),quaternion:new Quaternion()}})
/* An open plain, `players` of them standing where they were put. */
function field(make, data, players = 1, following = false) {
  const ctx = context(), log = {fired:0,hurt:0,smoke:0,news:[],drops:[]}, y = data.first[2] ?? -19.2
  const men = Array.from({length:3},(_,name) => ({name,gen:0,on:false,dead:false,hp:100,flinch:0,daze:0,seen:true,away:15,way:null,low:0,yaw:0,arms:{slow:1,kick:0},pose:{},march:{position:new Vector3(),velocity:new Vector3(),action:{},runSpeed:0,yaw:0},
    figure:{body:Object.assign(new Object3D(),{material:null,skeleton:new Skeleton([])}),gun:Object.assign(new Object3D(),{matrixWorld:new Matrix4()}),root:new Object3D(),wear() {}}}))
  const list = Array.from({length:players},(_,k) => ({me:!k,down:false,away:false,position:new Vector3(data.first[0]+k*2,y,data.first[1]+14),velocity:new Vector3(),struck(h) { log.hurt += h }}))
  const near = (x,z) => list.reduce((a,b) => Math.hypot(a.position.x-x,a.position.z-z) <= Math.hypot(b.position.x-x,b.position.z-z) ? a : b)
  const crew = {list,idle:false,up:() => list.filter(c => !c.down),nearest:near,off:(x,z) => Math.hypot(near(x,z).position.x-x,near(x,z).position.z-z)}
  const foes = {men,following,told:null,
    enlist({x,z},skill) { const m = men.find(m => !m.on); Object.assign(m,{on:true,dead:false,hp:100,gen:m.gen+1,skill,prey:list[0]}); m.march.position.set(x,y,z); return m },
    dismiss(m) { m.on = false },wound({man}) { man.hp = 0; man.dead = true; return true },fire(man,away,aim) { log.fired++; if (aim.harm) near(man.march.position.x,man.march.position.z).struck(aim.harm*(aim.wide < .02 ? 1 : .2)) }}
  const ground = {ready:true,settle:(x,z) => [Math.floor(x),Math.floor(z)],route:(a,b,x,z) => [x,z],height:() => y}
  const env = {ctx,kit:{},motor:{position:list[0].position,velocity:new Vector3(),geo:{cast:(p,q) => p.distanceTo(q)}},player:{down:false},ground,foes,crew,battle:{health:100},blaze:{puff() { log.smoke++ }},far() {},loud() {},marks:{hit() {},trace() {}},wrecks:{burst() {}},loot:{add:kind => log.drops.push(kind)},fired:[]}
  const r = createRival(env,make(ctx,data)), now = {at:0,facts:{},queue:[]}, story = {now,beat:{kind:'talk',rival:'wait'}}
  const step = (s, each) => { for (let k = 0; k < s*60; k++) {
    each?.()
    r.step(1/60,now,story); r.show(1/60)
    const m = r.man
    m.daze = Math.max(0,m.daze-1/60)
    // As his feet carry him (foes.js); or as he is led by the hand.
    if (m.aboard) m.aboard(m)
    else if (m.way) { const p = m.march.position, l = Math.hypot(m.way[0]-p.x,m.way[1]-p.z), by = 5/60; if (l < by) m.way = null; else { p.x += (m.way[0]-p.x)/l*by; p.z += (m.way[1]-p.z)/l*by } }
    if (m.turn !== null && m.turn !== undefined) m.yaw = m.turn
  } }
  const beat = (b, at = now.at+1) => { now.at = at; story.beat = b }
  // A good shot's round every eighth of a second, whenever something goes through.
  let clock = 0
  const shoot = (part = () => 1) => { clock += 1/60; const m = r.man; if (clock < .13 || !m.on || m.dead || !m.mail) return; clock = 0; const p = near(m.march.position.x,m.march.position.z).position, k = m.mail('body',new Vector3(p.x-m.march.position.x,0,p.z-m.march.position.z).normalize(),null); m.hp -= 45*k*part() }
  return {r,man:r.man,boss:r.boss,now,story,log,list,foes,step,beat,shoot,env}
}
const WHO = [['Kền',kenSpec,KEN],['Vạc',vacSpec,VAC],['Nhạn',nhanSpec,NHAN]]

test('Vạc lies where he is found: he has stood there first, unseen, or there would be nothing of him to lie', () => {
  const {man,beat,step} = field(vacSpec,VAC)
  man.on = false
  beat({kind:'go',rival:'laid'}); step(.2)
  assert.ok(man.on && !man.dead && !man.figure.root.visible)
  step(3)
  assert.ok(man.on && man.dead && man.figure.root.visible)
  assert.ok(Math.hypot(man.march.position.x-VAC.grave[0],man.march.position.z-VAC.grave[1]) < 1.5)
})
test('what they can take grows with those who play, and no tick takes them past a step', () => {
  assert.deepEqual([0,1,2,3,4,5,9].map(toughOf),[1,...TOUGH,TOUGH.at(-1)])
  assert.ok(TOUGH.every((v,k) => !k || v > TOUGH[k-1] && v < k+1))
  assert.equal(worn(900,9999,900,3),900-BLAST)
  assert.equal(worn(900,100,900,3),900-ROUND)
  assert.equal(worn(610,9999,900,3),600,'to the end of the step and no further')
  assert.equal(worn(600,30,900,3),570)
  assert.equal(worn(20,50,900,3),0)
  assert.ok(behind(0,new Vector3(0,0,1)) < .01 && Math.abs(behind(0,new Vector3(0,0,-1))-Math.PI) < .01)
})
test('the red ground: who stands in it, and the same on the other machines', () => {
  const fan = {kind:'fan',x:0,z:0,yaw:0,long:30,wide:.23}, strip = {kind:'strip',x:0,z:0,yaw:0,long:12,wide:.8}
  assert.deepEqual([[0,-10],[0,10],[8,-10],[0,-31]].map(p => inside(fan,...p)),[true,false,false,false])
  assert.deepEqual([[0,-10],[.7,-5],[1.2,-5],[0,-13],[0,2]].map(p => inside(strip,...p)),[true,true,false,false,false])
  const one = createDanger(context()), two = createDanger(context())
  one.put(0,{...fan,y:-19.2,near:.5})
  assert.equal(two.watch(one.pack()),true)
  assert.equal(two.watch(one.pack()),false,'told of once')
  assert.deepEqual(two.list,one.list)
  one.off(); two.watch(one.pack())
  assert.equal(two.list.length,0)
  for (const bad of [null,[[9,1,1,1,1,1,1,1]],[[0,NaN]],'x']) two.watch(bad)
  assert.equal(two.list.length,0)
})
for (const [name,make,data] of WHO) {
  test(name+': spoken to first, beaten in two parts, on his knees, and gone; five have about as much to do as one', () => {
    const took = [1,5].map(players => {
      const f = field(make,data,players), {r,man,boss,beat,step,shoot} = f
      step(1)
      assert.ok(man.on && !boss.on && man.safe && man === f.foes.men.at(-1),'he stands there')
      const times = []
      for (const phase of [1,2]) {
        beat({kind:'boss',phase,calls:{}})
        step(.1)
        assert.ok(boss.on && boss.phase === phase && boss.share === 0 && !man.safe)
        // A blast like no other takes no more than there is of a step.
        man.hp -= 9999; step(.05)
        assert.ok(boss.share <= 1/r.spec.parts[phase-1].steps+1e-6)
        let t = 0
        for (; t < 400 && boss.share < 1; t += .5) step(.5,() => { for (let k = 0; k < players*.62; k++) shoot(() => .25) })
        assert.ok(boss.share >= 1,name+' '+phase+' is never beaten')
        times.push(t)
      }
      assert.ok(f.log.drops.includes('ammo'))
      assert.ok(f.log.hurt > 0,'he does hurt')
      beat({kind:'talk',rival:'down'}); step(1)
      assert.ok(man.on && man.safe && man.lowly === 1 && !boss.on)
      beat({kind:'talk',rival:'gone'}); step(25)
      assert.ok(!man.on)
      beat({kind:'go'}); step(.2)
      return times[0]+times[1]
    })
    assert.ok(took[0] > 20,'over in '+took[0])
    assert.ok(took[1] < took[0]*2.2 && took[1] > took[0]*.45,took.join(' '))
  })
  test(name+': the others see the same bar, part and warning, and take nothing amiss', () => {
    const a = field(make,data), b = field(make,data,1,true)
    a.beat({kind:'boss',phase:1,calls:{}})
    b.r.man.on = true
    let red = 0
    a.step(12,() => { const told = JSON.parse(JSON.stringify(a.r.pack())); b.r.watch(1/60,told); red = Math.max(red,b.r.danger.list.length); assert.deepEqual(b.r.danger.list,a.r.danger.list.map(o => b.r.danger.list.find(p => p.kind === o.kind) && {...b.r.danger.list[a.r.danger.list.indexOf(o)]})) })
    assert.deepEqual([b.boss.on,b.boss.phase,b.boss.mode],[true,1,a.boss.mode])
    assert.ok(name === 'Vạc' || red > 0,'warned')
    for (const bad of [null,0,[],[1],[1,1,.5,1,'fire',0,'x',{}]]) b.r.watch(1/60,bad)
  })
  test(name+': a squad that falls begins the part again, and he has not gone', () => {
    const f = field(make,data)
    f.beat({kind:'boss',phase:1,calls:{}})
    f.step(6,f.shoot)
    f.r.reset()
    assert.ok(!f.man.on && !f.boss.on)
    f.step(.2)
    assert.ok(f.man.on && f.boss.on && f.boss.share === 0)
  })
}
test('Kền: his plate stops what comes from before him, not from behind; a stun has him open; the box beside him goes up', () => {
  const f = field(kenSpec,KEN), {r,man} = f, way = (x,z) => new Vector3(x,0,z)
  f.beat({kind:'boss',phase:1}); f.step(1)
  const s = Math.sin(man.yaw), c = Math.cos(man.yaw)
  // `way` is where the round comes from as he is hit: -(sin, cos) is before him.
  const [front,back] = [man.mail('body',way(s,c),null),man.mail('body',way(-s,-c),null)]
  assert.ok(front < .2 && back > 1,`${front} ${back}`)
  man.daze = 2; f.step(.1)
  assert.ok(r.mode === 'hot' && man.mail('body',way(s,c),null) === 1 && !r.danger.list.length)
  f.beat({kind:'boss',phase:2})
  f.step(8,() => { if (r.mode === 'aim' && r.aimed === undefined) r.aimed = 1 })
  let shut = 0
  for (let k = 0; k < 600 && r.mode !== 'hot'; k++) { f.step(1/60); const at = r.spec.aimAt(r); if (at && ++shut < 30 && (r.mode === 'aim' || r.mode === 'fire')) for (const hit of f.env.fired) hit(at.clone(),f.list[0].position.clone()) }
  assert.ok(r.opened,'choked by his own rounds')
})
test('Kền: he is ahead of one who goes on round him, and turns sooner than one runs so far off', () => {
  assert.ok(TURN > 9/12,'a run round him at twelve metres does not leave him behind')
  const f = field(kenSpec,KEN), {r,man} = f, me = f.list[0]
  let on = 0, all = 0
  f.beat({kind:'boss',phase:1})
  f.step(24,() => {
    const m = man.march.position, turn = Math.atan2(me.position.x-m.x,me.position.z-m.z)+5.2/12/60, was = me.position.clone()
    me.position.set(m.x+Math.sin(turn)*12,me.position.y,m.z+Math.cos(turn)*12)
    me.velocity.subVectors(me.position,was).multiplyScalar(60)
    if (r.mode === 'fire' && r.t > .3) { all++; const red = r.danger.list[0], by = r.toward(me.position)-r.yaw; if (inside(red,me.position.x,me.position.z) && Math.abs(Math.atan2(Math.sin(by),Math.cos(by))) < .06) on++ }
  })
  assert.ok(all > 100 && on/all > .95,on+' of '+all)
  assert.ok(FAN.wide < .2)
})
test('Kền: his back is no place to stay: warned of, he swings round; who steps away is not struck', () => {
  for (const stays of [true,false]) {
    const f = field(kenSpec,KEN), {r,man} = f, me = f.list[0]
    let red = 0, struck = 0, swung = 0, last = ''
    me.struck = h => { if (h === SWING.harm) struck++ }
    f.beat({kind:'boss',phase:1})
    f.step(.1)
    f.step(14,() => {
      const m = man.march.position, l = r.mode === 'swing' && !stays ? 5 : 2
      if (r.mode === 'swing' && last !== 'swing') swung++
      if (r.mode === 'swing' && r.danger.list.length === 2) red++
      if (r.mode !== 'swing' || !stays) me.position.set(m.x+Math.sin(r.yaw)*l,me.position.y,m.z+Math.cos(r.yaw)*l)
      last = r.mode
    })
    assert.ok(swung > 0 && red > 20,swung+' '+red)
    assert.equal(struck > 0,stays)
  }
})
test('Kền: whoever keeps to one place gets a grenade there, with its ring; the others see it; who moves about gets none', () => {
  for (const moves of [false,true]) {
    const bursts = [], hall = {rifle:{trace:(o, d, most) => { const t = (KEN.first[2] ?? -19.2)-o.y; return d.y < 0 && t/d.y <= most ? {d:t/d.y,n:new Vector3(0,1,0)} : null }},wrecks:{burst:(...o) => bursts.push(o)}}
    const make = (ctx, data) => kenSpec(ctx,data,hall), f = field(make,KEN), b = field(make,KEN,1,true), me = f.list[0], from = me.position.clone()
    b.man.on = true
    let ring = 0, same = 0, t = 0
    f.beat({kind:'boss',phase:1})
    f.step(26,() => { t += 1/60; if (moves) me.position.x = from.x+Math.sin(t)*7; b.r.watch(1/60,JSON.parse(JSON.stringify(f.r.pack()))); if (f.r.spec.nade.ring.visible) { ring++; if (b.r.spec.nade.ring.visible) same++ } })
    assert.equal(bursts.length > 0,!moves)
    if (moves) continue
    assert.ok(ring > (LOB.warn+.5)*60 && same > ring-6,'seen for long enough, by all: '+ring+' '+same)
    const [at,,,foe] = bursts[0]
    assert.ok(Math.hypot(at.x-from.x,at.z-from.z) < 2.5 && foe === LOB.harm,'there, and it hurts the squad alone')
    f.r.reset()
    assert.ok(!f.r.spec.nade.ring.visible && !f.r.spec.nade.flying)
  }
})
test('Vạc says how far it is, truly, and goes on up the street', () => {
  assert.deepEqual([12,29,31,55,71,94,170].map(nearest),[20,20,40,60,80,100,100])
  assert.deepEqual(Object.keys(chapterOf(6).beats.find(b => b.calls).calls).map(Number),SAYS)
  const list = [30,58,60,120].map(d => ({d,seen:true}))
  assert.ok([1,2].includes(pick(list,-1,58,() => 0)) && pick(list,1,58,() => 0) === 2)
  assert.equal(pick([{d:58,seen:false},{d:80,seen:true}],-1,58,() => 0),1)
  const f = field(vacSpec,VAC), calls = chapterOf(6).beats.find(b => b.calls).calls
  f.list[0].position.set(4109.5,-19,-243)
  f.beat({kind:'boss',phase:1,calls}); f.step(.2)
  const {x, z} = f.man.march.position, d = Math.hypot(x-4109.5,z+243)
  assert.deepEqual(f.now.queue,[calls[nearest(d)]])
  assert.ok(f.man.march.position.y > -14 && f.man.high)
  f.step(20,() => f.shoot(() => .3))
  assert.ok(f.boss.step > 0 && f.log.fired > 0)
  // In the street from before him little goes through; from the side all.
  f.beat({kind:'boss',phase:2,calls}); f.step(5)
  f.list[0].position.set(f.man.march.position.x,-19,f.man.march.position.z+30)
  f.r.yaw = f.man.yaw = 0
  if (f.r.mode !== 'run') { assert.ok(f.man.mail('body',new Vector3(0,0,1),null) < .3); assert.ok(f.man.mail('body',new Vector3(1,0,0),null) >= .7) }
})
test('Nhạn: not to be hit while she is not there, open once she has rushed past', () => {
  const f = field(nhanSpec,NHAN), {r,man} = f, seen = new Set(), way = new Vector3(0,0,1)
  f.beat({kind:'boss',phase:1})
  f.step(14,() => { if (r.mode) seen.add(r.mode); if (r.mode === 'away' && r.t > .05 && man.mail) assert.ok(man.mail('body',way,null) === 0 && man.march.position.y < -50); if (r.opened) assert.equal(man.mail('body',way,null),1) })
  assert.deepEqual([...seen].sort(),['away','dash','open','poise'])
  // One who keeps out of the strip is never struck.
  const g = field(nhanSpec,NHAN)
  g.beat({kind:'boss',phase:1})
  g.step(20,() => { const at = g.r.danger.list[0]; if (at && inside(at,g.list[0].position.x,g.list[0].position.z,.6)) { g.list[0].position.x += Math.cos(at.yaw)*.12; g.list[0].position.z -= Math.sin(at.yaw)*.12 } })
  assert.equal(g.log.hurt,0)
})

// ---- what is said of them --------------------------------------------------
const NAMES = {ken:['Kền','Giọng cười'],vac:['Vạc','Giọng trầm'],nhan:['Nhạn','Giọng con gái']}
// All ten chapters on paper, with those three facts settled as these say.
function said(set, more = {}) {
  const out = []
  for (let n = 1; n <= 10; n++) for (const b of chapterOf(n).beats) {
    const facts = {barge:set.ken === 'spared' ? 'saved' : 'lost',safe:set.vac === 'asked' ? 'open' : 'shut',grid:set.nhan === 'home' ? 'lit' : 'dark',held:'lam',...more}
    // Each is settled in his own chapter.
    if (n > 3 || b.facts?.ken) facts.ken = set.ken
    if (n > 6 || n === 6 && b.rival === 'laid') facts.vac = set.vac
    if (n > 8) facts.nhan = set.nhan
    if (!met(b.when,facts)) continue
    for (const l of [...Array.isArray(b.lines) ? b.lines : [],...(b.at ?? []).map(a => a[1])]) if (l && met(l[2],facts)) out.push({n,b,who:l[0],text:l[1]})
  }
  return out
}
test('the dead of the three do not speak, and are not spoken of as living', () => {
  for (const ken of ['spared','dead']) for (const vac of ['asked','obeyed']) for (const nhan of ['home','lost']) {
    const all = said({ken,vac,nhan}), of = who => all.filter(l => NAMES[who].includes(l.who)).map(l => l.n)
    assert.deepEqual([...new Set(of('ken'))],ken === 'spared' ? [3,10] : [3])
    assert.ok(of('vac').every(n => n === 5 || n === 6))
    assert.deepEqual([...new Set(of('nhan'))],nhan === 'home' ? [8,9,10] : [8])
    const later = f => all.filter(l => l.n > 3 && f.test(l.text)).map(l => l.text)
    if (ken === 'dead') assert.ok(!later(/chèo giúp|chèo đò|nửa ổ/i).length,later(/chèo giúp|chèo đò|nửa ổ/i).join())
    // No number of pupils, cups or caps is named: it hangs on who plays.
    for (const l of all) assert.ok(!/bốn (đứa|cái mũ|cái cốc|học trò|người chúng)/i.test(l.text),l.text)
    assert.ok(!all.some(l => /lính mới|người mới/i.test(l.text)))
  }
})
test('a chapter begun by itself, with none of it settled, has no word of what came of them', () => {
  for (const [n,key] of [[4,'ken'],[5,'ken'],[7,'vac'],[9,'vac'],[9,'nhan'],[10,'ken'],[10,'vac'],[10,'nhan']]) for (const b of chapterOf(n).beats) {
    const own = b.when?.[key], lines = [...Array.isArray(b.lines) ? b.lines : [],...(b.at ?? []).map(a => a[1])]
    assert.ok(own === undefined || !met({[key]:own},{}),`${n}: ${JSON.stringify(b.when)}`)
    // What is said in their stead to one who never met them does not name them.
    if (own === undefined) for (const l of lines) if (l?.[2]?.[key] && met({[key]:l[2][key]},{})) assert.ok(!/Kền|Vạc|Nhạn/.test(l[0]+l[1]),l[1])
  }
})
test('they are on the last card, on the side where they came to be; one who was never met is not', () => {
  const on = f => { const {home,gone} = fates(f); return ['Kền','Vạc','Nhạn'].map(n => home.includes(n) ? 1 : gone.includes(n) ? -1 : 0) }
  assert.deepEqual(on({}),[0,0,0])
  assert.deepEqual(on({ken:'spared',vac:'asked',nhan:'home'}),[1,-1,1])
  assert.deepEqual(on({ken:'dead',vac:'obeyed',nhan:'lost'}),[-1,-1,-1])
})

// ---- the inner court of chapter 6 (court.js) ---------------------------------
const six = chapterOf(6), beatOf = f => six.beats.findIndex(f)
function court(facts, following = false) {
  const f = field(vacSpec,VAC,1,following), id = 'skiff', skiff = {id,kind:'boat',home:[SKIFF.x,SKIFF.z,SKIFF.yaw],sunk:-1,seats:[null,null,null,null,null]}, log = []
  Object.assign(f.env,{drive:{boats:{fleet:[skiff]}},say() {},marks:{hit() {},trace:(a,b) => log.push([a.clone(),b.clone()])}})
  // Walls stand between all there is, or nothing does.
  const look = {shut:true}
  f.env.motor.geo.cast = (a,b) => a.distanceTo(b)*(look.shut ? .5 : 1)
  f.list[0].position.set(4500,-18.6,-290)
  const c = createCourt(f.env,f.r), now = {at:0,facts,places:{},queue:[],broken:{}}, story = {beat:null,chapter:six,now}
  const go = (k, s) => { now.at = k; story.beat = six.beats[k]; for (let t = 0; t < s; t += 1/30) { if (!following) c.step(1/30,now,story); c.row(1/30,now); for (const m of f.env.foes.men) m.on && !m.dead && m.aboard?.(m) } }
  return {...f,c,go,now,skiff,look,log}
}
test('chapter 6, on the wall: Vạc stands over the court, his line on him, from the time that one is cut loose; he who fires in his stead is felled by him; then he is gone', () => {
  for (const safe of ['open','shut']) {
    const f = court({safe}), {go,man,c} = f, [p,q] = OVER, off = (m,p) => Math.hypot(m.march.position.x-p.x,m.march.position.z-p.z)
    go(beatOf(b => b.scene === 'khoi'),2)
    assert.ok(man.on && man.safe && man.aim && man.mark > 0 && off(man,p) < .1 && Math.abs(man.march.position.y+19.2-p.high) < .1)
    assert.equal(!!c.mate,safe === 'open')
    go(beatOf(b => b.scene === 'order'),1)
    if (c.mate) assert.ok(c.mate.safe && c.mate.led && c.mate.calm && off(c.mate,q) < .1)
    const mate = c.mate
    go(beatOf(b => b.scene === 'shot'),3)
    assert.ok(man.on && !man.dead)
    if (mate) assert.ok(mate.dead && !mate.aboard && f.log.length === 1 && !c.mate)
    else assert.equal(f.log.length,0)
    go(beatOf(b => b.id === 'court'),1)
    assert.ok(man.march.position.y < -19.2+p.high-2,'drawn back')
    go(beatOf(b => b.id === 'court')+2,.2)
    assert.ok(!man.on)
    // He stands in the village again if it is begun anew.
    assert.equal(f.r.spec.first,VAC.first)
  }
})
test('chapter 6, the boat: he comes while they fight, waits with the wounded till no one looks, and then both are in it, on every machine', () => {
  for (const held of [undefined,'ha']) for (const boatmen of ['saved','lost']) {
    const f = court({held,boatmen,court:'stay'}), who = held ?? 'lam', oar = boatmen === 'saved' ? 'oar' : 'oar-2', {now,skiff,look,go} = f, back = beatOf(b => b.place === 'back')
    now.places[who] = {x:1,y:-19,z:1}
    go(beatOf(b => b.court === undefined && b.kind === 'fight' && b.when?.court === 'stay'),1)
    assert.ok(now.places[oar].x && skiff.sunk === 99 && six.friends.some(f => f.place === oar))
    look.shut = false; go(back,2)
    assert.ok(now.places[who].x === 1 && now.places[oar].x,'before his eyes nobody goes')
    look.shut = true; go(back,.2)
    assert.deepEqual([now.places[who],now.places[oar]],[{boat:'skiff',seat:3},{boat:'skiff',seat:0}])
    go(back,20)
    const at = skiff.x
    assert.ok(skiff.sunk === -1 && Math.hypot(skiff.x-SKIFF.x,skiff.z-SKIFF.z) > 40)
    go(back+1,90)
    assert.ok(skiff.x < at && Math.hypot(skiff.x-HOME.at(-1)[0],skiff.z-HOME.at(-1)[1]) < 1)
  }
  // Who goes after Khôi leaves that one there, and no boat comes.
  const f = court({court:'go',boatmen:'saved'})
  f.now.places.lam = {x:1,y:-19,z:1}
  f.go(beatOf(b => b.kind === 'fight' && b.when?.court === 'go'),1); f.go(beatOf(b => b.place === 'grave'),1)
  assert.ok(f.now.places.lam.x === 1 && !f.now.places.oar && f.skiff.sunk === 99)
})
