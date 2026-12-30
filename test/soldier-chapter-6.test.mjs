import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {swiss} from '../src/island/sights/swiss.js'
import {LAKE,ROCK} from '../src/island/sights/zones.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {createGround} from '../src/soldier/ground.js'
import {solids} from '../src/soldier/posts.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {createDirector,met,spoken} from '../src/soldier/story/director.js'
import {createSnipers,posts} from '../src/soldier/story/snipers.js'
import {charge,laid,passes,trips} from '../src/soldier/story/traps.js'
import {along,flee,fresh,road,wing,words} from '../src/soldier/quarry.js'
import {six} from '../src/soldier/story/six.js'
import {hunters} from '../src/soldier/story/six-scene.js'
import {BREAKS,BRIDGE,FLEES,HILLS,HOME,LOCK,NOOK,OVER,PASS,SAFE,SPAN,TRAPS,VILLAGE,WALLS,WORKS,VAC,YARD,castle} from '../src/soldier/story/castle.js'
import {createProps} from '../src/soldier/story/props.js'

const inside = (r,x,z) => { let k = false; for (let i = 0, j = r.length-2; i < r.length; j = i, i += 2) if ((r[i+1] > z) !== (r[j+1] > z) && x < (r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) k = !k; return k }
const water = (x,z) => inside(LAKE,x,z) && !inside(ROCK,x,z)
const town = swiss({plain:true}).solids, works = solids(WORKS)
const lay = more => { const geo = geometry({shapes:[...town,...works,...more]},new Vector3()), g = createGround(geo,body(geo,water),HILLS), [x,z] = castle(-8,0); for (let n = 0; n < 700; n++) g.step(new Vector3(x,0,z)); return g }
const wall = BREAKS.map(b => ({...b,y:b.y+b.h/2,tag:'break'}))
// Someone, or something, all across the main way.
const [px,pz] = castle(10,2), barred = {x:px,z:pz,y:-18,w:18,d:2,h:4,yaw:0,tag:'x'}

test('two ways lead into the inner court: the main one, and by TNT through the cracked wall', () => {
  const [a,b] = castle(-25,-19), [x,z] = castle(-1,14.4), way = more => lay(more).route(a,b,x,z,16000)
  assert.ok(way(wall),'the main way')
  assert.equal(way([...wall,barred]),null)
  assert.ok(way([barred]),'by the wall, once it is down')
  // One can come to the wall to set the charge.
  const [u,v] = castle(-12.5,6)
  assert.ok(lay([...wall,barred]).route(a,b,u,v,16000))
  assert.equal(six.breaks[0].kind,'wall')
  assert.equal(six.beats.find(b => b.place === 'court').gift.kind,'tnt')
})

for (const [where,bar] of [['main way',PASS],['western yard',YARD]]) test('those who bar the '+where+' stand where they can, and let him be once Khôi speaks', () => {
  const men = [], ground = lay(wall), [mx,mz] = castle(-25,-19), motor = {position:new Vector3(mx,-18.6,mz),velocity:new Vector3()}
  const foes = {men,hunters:0,enlist({x,z},skill,{home,plate}) { const m = {on:true,home,plate,calm:true,yaw:0,wait:0,seen:false,away:40,march:{position:new Vector3(x,-18.6,z)}}; men.push(m); return m },dismiss(m) { m.on = false },gate:() => null}
  const battle = {state:'calm'}, p = createPatrols({foes,ground,motor,battle,say() {}})
  const now = {at:3}, beat = {bar}
  for (let n = 0; n < 30; n++) p.step(1/30,now,beat,null)
  assert.equal(men.length,bar.n)
  assert.equal(men.filter(m => m.plate).length,1)
  for (const m of men) assert.ok(ground.open(Math.floor(m.march.position.x),Math.floor(m.march.position.z)))
  // Still there in the next beat, and no more of them.
  now.at = 4
  for (let n = 0; n < 60; n++) p.step(1/30,now,beat,null)
  assert.ok(men.length === bar.n && men.every(m => m.on))
  men[0].stung = true
  p.step(1/30,now,beat,null)
  assert.ok(p.engaged)
  men[0].seen = true
  p.release()
  p.step(1/30,now,{},null)
  assert.ok(!p.engaged && men.every(m => m.on && m.calm))
  men[0].seen = false
  p.step(1/30,now,{},null)
  assert.ok(men.every(m => !m.on))
})

// ---- the duel ---------------------------------------------------------------
const whole = () => { const geo = geometry({shapes:[...town,...works]},new Vector3()); return {geo,feet:body(geo,water)} }
const sees = (geo, a, b) => { const p = new Vector3(...a), q = new Vector3(...b), l = p.distanceTo(q); return geo.cast(p,q,.03,false) > l-.05 }
const eyeOf = (p, k = 0) => [p.x+p.hide[0]*k,-19.2+p.high+p.hide[1]*k+1.4,p.z+p.hide[2]*k]
test('every perch is stood on, sees where they have to pass, and hides him who has drawn back', () => {
  const {geo,feet} = whole()
  const lane = Array.from({length:22},(_,k) => [4109.5+(k%3-1)*2.4,-17.9,-246-k*9]), shore = [[4276,-17.9,-425],[4281,-17.9,-424],[4272,-17.9,-431],[4286,-17.9,-433]]
  const court = v => [-9,-4,1,6].flatMap(u => v.map(w => { const [x,z,y] = castle(u,w); return [x,y+1.2,z] }))
  for (const [name,perches,ways] of [['village',VILLAGE,lane],['bridge',BRIDGE,shore],['north',WALLS.north,court([-20,-15,-10])],['south',WALLS.south,court([13,17,21])]]) for (const [k,p] of perches.entries()) {
    const floor = feet.below(p.x,-19.2+p.high+.5,p.z,3)?.y
    assert.ok(Math.abs(floor+19.2-p.high) < .25,`${name} ${k}: stands at ${floor+19.2}`)
    const near = ways.filter(w => { const d = Math.hypot(w[0]-p.x,w[2]-p.z); return d > (name === 'south' ? 6 : 16) && d < 120 }), open = near.filter(w => sees(geo,eyeOf(p),w)).length, still = near.filter(w => sees(geo,eyeOf(p,1),w)).length
    assert.ok(open >= near.length*.25 && open > 0,`${name} ${k}: sees ${open} of ${near.length}`)
    assert.ok(still === 0,`${name} ${k}: seen ${still} times drawn back, ${open} up`)
  }
})
test('every marksman has a perch to himself, the same for the same dice, and enough of them for four players', () => {
  const dice = seed => { let n = seed; return () => (n = (n*16807+11)%2147483647)/2147483647 }
  const sets = new Set()
  for (let seed = 1; seed < 40; seed++) {
    const mine = posts(VILLAGE.length,6,dice(seed))
    assert.equal(new Set(mine).size,6)
    assert.deepEqual(posts(VILLAGE.length,6,dice(seed)),mine)
    // With more of them the first keep theirs.
    assert.deepEqual(posts(VILLAGE.length,7,dice(seed)).slice(0,6),mine)
    sets.add(mine.join())
  }
  assert.ok(sets.size > 30)
  const room = {village:VILLAGE,bridge:BRIDGE,...WALLS}
  for (const b of six.beats) if (b.duel) assert.ok(room[b.duel.at].length >= hunters(b.duel.men,4),b.duel.at)
})
const field = () => {
  const men = [], foes = {men,enlist({x,z},skill,more) { const m = {on:true,dead:false,gen:men.length,hp:150,mag:24,seen:true,yaw:0,x,z,...more,march:{position:new Vector3(x,0,z),velocity:new Vector3(),action:{}}}; men.push(m); return m },dismiss(m) { m.on = false }}
  return {men,foes,crew:{up:() => [{position:new Vector3(4109,-19,-360)}],list:[{}]}}
}
test('a marksman fires once, draws back, comes up at the same place as badly hurt as he was, and does not rise again', () => {
  const {men,foes,crew} = field(), now = {broken:{},run:{seed:7}}, left = [], told = [], s = createSnipers({foes,crew,tell:t => told.push(t)}), up = () => men.filter(m => m.on), go = t => { for (let k = 0; k < t*60; k++) { s.step(1/60); for (const m of men) if (m.on) m.aboard?.(m) } }
  s.begin({name:'village',perches:VILLAGE,men:2,after:1},now,n => left.push(n))
  go(.5)
  assert.equal(men.length,0)
  go(5)
  assert.equal(up().length,2)
  const [a] = up()
  assert.ok(!a.calm && Math.abs(a.march.position.y+19.2-6) < .01)
  a.hp = 90
  a.mag--
  go(2.2)
  assert.ok(!a.on,'gone from there')
  go(5)
  const b = up().find(m => m !== men[1] && m.gen > 1)
  assert.ok(b && b.hp === 90 && b.x === a.x && b.z === a.z)
  b.dead = true
  b.home.killed(b)
  assert.deepEqual([left,s.left,Object.keys(now.broken).length,b.aboard],[[1],1,1,null])
  // They fall, and the duel begins again: with the one who is left.
  s.reset(); s.end()
  s.begin({name:'village',perches:VILLAGE,men:2,after:1},now,n => left.push(n))
  assert.equal(s.left,1)
  go(9)
  assert.equal(up().filter(m => !m.dead).length,1)
  go(30)
  assert.ok(told.length && told.every(t => /^(Hắn|Ngẩng)/.test(t)))
})

test('no more than four are up at a time against one player, and he who is far off waits', () => {
  const {men,foes,crew} = field(), now = {broken:{},run:{seed:5}}, s = createSnipers({foes,crew})
  let most = 0
  s.begin({name:'bridge',perches:BRIDGE,men:5,after:1},now)
  const go = t => { for (let k = 0; k < t*60; k++) { s.step(1/60); most = Math.max(most,men.filter(m => m.on).length); for (const m of men) if (m.on && !m.calm && k%200 === 0) m.mag-- } }
  go(20)
  assert.equal(most,0,'nobody within reach')
  crew.up = () => [{position:new Vector3(4280,-19,-425)}]
  go(60)
  assert.equal(most,4)
  assert.equal(new Set(men.map(m => m.x+' '+m.z)).size,5,'each has his turn')
})

// ---- the traps ---------------------------------------------------------------
test('traps lie on the ground, the same in one run, and leave a way past', () => {
  const {geo,feet} = whole(), ground = createGround(geo,feet,HILLS)
  for (const zone of TRAPS) {
    const sets = new Set()
    for (let seed = 0; seed < 60; seed++) { const l = laid(zone,seed); assert.equal(l.length,zone.n); assert.deepEqual(laid(zone,seed),l); sets.add(l.map(t => t.id).join()) }
    assert.ok(sets.size >= 4,zone.name)
    for (const [k,t] of zone.spots.entries()) {
      const floor = feet.below(t.x,t.y+1,t.z,3)?.y, c = charge(t)
      assert.ok(Math.abs(floor-t.y) < .2,`${zone.name} ${k}: ${floor-t.y}`)
      assert.ok(feet.clear(c.x,t.y+.3,c.z) || zone.name === 'bridge',`${zone.name} ${k}: its charge is in a wall`)
      // Past it on one side or the other, across the way.
      const u = Math.cos(t.yaw), v = -Math.sin(t.yaw)
      ground.reset(); for (let n = 0; n < 60; n++) ground.step(new Vector3(t.x,0,t.z))
      const past = Array.from({length:56},(_,n) => (n-28)*.25).filter(d => { const p = {x:t.x+u*d,y:t.y,z:t.z+v*d}; return !trips(t,p) && ground.open(Math.floor(p.x),Math.floor(p.z)) && feet.clear(p.x,t.y+.4,p.z) && Math.abs((feet.below(p.x,t.y+1,p.z,2)?.y ?? 9)-t.y) < .3 })
      assert.ok(past.length >= 3,`${zone.name} ${k}: no way past`)
    }
  }
})
test('a wire is set off by whoever walks through it, not by one who jumps it or goes round', () => {
  const t = {kind:'wire',x:0,y:0,z:0,yaw:0,w:4,side:1}, at = (x, z, y = 0) => ({x,y,z})
  assert.ok(trips(t,at(1,-.4),at(1,.4)) && trips(t,at(-1.5,.1)))
  assert.ok(!trips(t,at(1,-.4,.6),at(1,.4,.6)) && !trips(t,at(2.3,-.4),at(2.3,.4)) && !trips(t,at(1,.9),at(1,1.4)))
  const across = {...t,yaw:Math.PI/2}
  assert.ok(trips(across,at(.4,1),at(-.4,1)) && !trips(across,at(1,.4),at(1,-.4)))
  const mine = {kind:'mine',x:5,y:0,z:5}
  assert.ok(trips(mine,at(5.5,5)) && !trips(mine,at(6,5)) && !trips(mine,at(5,5,.8)))
  assert.deepEqual(Object.values(charge(t)).map(v => +v.toFixed(3)),[2,.24,0])
  assert.ok(passes(at(0,0,1),at(10,0,1),at(5,.2,1))[0] < .21)
  assert.ok(passes(at(0,0,1),at(4,0,1),at(9,0,1))[0] === 5)
})

// ---- the safe, Khôi, and how it may go ---------------------------------------
test('the safe and its second lock can be come to, too far apart for one alone', () => {
  const g = lay(wall)
  for (const [x,z] of [SAFE,LOCK]) assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b]) => g.open(Math.floor(x+a),Math.floor(z+b)) && g.route(...castle(-25,-19).slice(0,2),x+a,z+b,16000)))
  assert.ok(Math.hypot(SAFE[0]-LOCK[0],SAFE[1]-LOCK[1]) > 7)
})
test('each way Khôi takes is open ground, and it is on the bridge that he can be had', () => {
  const {geo,feet} = whole(), ground = createGround(geo,feet,HILLS), chase = six.beats.filter(b => b.kind === 'chase')
  assert.equal(chase.length,FLEES.length)
  for (const [k,way] of FLEES.entries()) {
    const r = road(way)
    assert.ok(r.long > 220 && r.long < 300,'long: '+r.long)
    let y = way[0][2], from = null
    for (let s = 0; s <= r.long; s += .25) {
      const p = along(r,s)
      if (!from || Math.hypot(p.x-from.x,p.z-from.z) > 30) { from = p; ground.reset(); for (let n = 0; n < 400; n++) ground.step(new Vector3(p.x,0,p.z)) }
      const floor = feet.below(p.x,y+1,p.z,3.4)?.y, [u,v] = [p.x-4490,p.z+300]
      assert.ok(Math.abs(floor-y) < .45,`${k}: a step of ${floor-y} at ${s} m, ${u} ${v}`)
      assert.ok(feet.clear(p.x,floor+.3,p.z),`${k}: something in his way at ${s} m, ${u} ${v}`)
      // Off the bridge the ground map has to know it as well.
      if (u > -27) assert.ok(ground.open(Math.floor(p.x),Math.floor(p.z)),`${k}: shut at ${s} m, ${u} ${v}`)
      if (s >= r.long*chase[k].quarry.least) assert.ok(Math.abs(y+17.9) < .1,'not on the bridge at '+s)
      y = floor
    }
  }
})
test('Khôi falters when he is shot, and is had after three rounds or by hand', () => {
  const way = FLEES[0], r = road(way), q = fresh({who:'khoi',way,far:70,least:.62},r), far = [{x:q.x,z:q.z}]
  for (let k = 0; k < 60; k++) flee(q,r,1/60,far)
  const v = q.v
  wing(q)
  assert.ok(q.v < v*.5 && q.hits === 1)
  wing(q); wing(q)
  flee(q,r,1/60,far)
  assert.ok(!q.caught,'not before the bridge')
  while (!q.caught && q.s < r.long-1) flee(q,r,1/60,[{x:q.x+20,z:q.z}])
  assert.ok(q.caught && Math.abs(q.s-r.long*.62) < 1)
  // Let alone at the end of his way he is off.
  const w = fresh({who:'khoi',way,far:70,least:.62},r)
  for (let k = 0; k < 60*90 && !w.end; k++) flee(w,r,1/60,[{x:w.x+20,z:w.z}])
  for (let k = 0; k < 60*5; k++) flee(w,r,1/60,[{x:w.x+20,z:w.z}])
  assert.ok(!w.lost && /nhảy xuống hồ/.test(words(w)))
  for (let k = 0; k < 60*2; k++) flee(w,r,1/60,[{x:w.x+20,z:w.z}])
  assert.ok(w.lost && !w.caught)
  assert.match(words({...q,caught:false,away:0,far:70,d:20},20),/Trúng 3\/3 viên/)
})
test('Lâm lives if they stay, and dies if they go; Vy falls silent', () => {
  const run = (facts, pick, rolls, solve = true) => {
    let ran = 0
    const story = createDirector(six,{pick:b => ({x:b.on[0],y:b.on[2],z:b.on[1]}),spot:() => ({position:[0,0,0],yaw:0}),fight() {},won:() => true,cleared:() => true,held:() => true,progress:() => ({beaten:1,share:1}),quarry:() => ({share:Math.min(1,ran += .001),caught:ran > .62}),saga:() => facts,run:of => of ? undefined : {seed:5,rolls}},() => .4)
    const said = [], played = []
    for (let k = 0; k < 60*900 && !story.now.done; k++) {
      const b = six.beats[story.now.at], p = story.place
      if (b && b !== played.at(-1)) played.push(b)
      if (b?.kind === 'choose') story.vote(1,pick)
      if (b?.kind === 'solve' && story.now.riddle) { if (solve) story.act(1,story.hint()); else story.now.riddle.misses = 3 }
      story.step(1/30,[{id:1,x:p?.x ?? 0,z:p?.z ?? 0,down:false}])
      if (story.now.line && said.at(-1) !== story.now.line.text) said.push(story.now.line.text)
    }
    assert.ok(story.now.done)
    return {facts:story.now.facts,said:said.join('\n'),played}
  }
  for (const way of [0,1]) for (const pick of ['stay','go']) for (const facts of [{},{family:'saved',barge:'saved',boatmen:'saved',brother:'friend',engineer:'power',book:'read',proof:2},{book:'lost',brother:'dead',engineer:'radio',barge:'lost',boatmen:'lost',family:'lost'}]) for (const solved of [true,false]) {
    const out = run(facts,pick,{way,flee:way},solved)
    assert.ok(out.played.length >= 15 && out.played.length <= 31,'beats: '+out.played.length)
    assert.deepEqual([out.facts.lam,out.facts.khoi,out.facts.safe],[...pick === 'stay' ? ['alive','free'] : ['dead','hurt'],solved ? 'open' : 'shut'])
    assert.equal(out.facts.proof ?? 0,(facts.proof ?? 0)+(solved ? 1 : 0))
    assert.match(out.said,/cô gái đọc tin/i)
    assert.match(out.said,/nếu tôi mất sóng\.\.\.( phong bì của Út\.\.\.)?$/i)
    assert.equal(/Ăn sáng\.\.\. chưa\.\.\./.test(out.said),pick === 'go')
    // Turn 2: picked up in both, and read once: one player or several.
    assert.equal((out.said.match(/chữ trượt/g) ?? []).length,1)
    assert.ok(out.said.indexOf('chữ trượt') < out.said.indexOf(solved ? 'Tại sao?"' : 'Theo lệnh'))
    // One riddle, one decision, and nothing is taken only to be held.
    assert.deepEqual(['solve','choose','post','hold'].map(k => out.played.filter(b => b.kind === k).length),[1,1,0,0])
    assert.ok(out.played.filter(b => b.kind === 'fight' && b.limit).length >= 1)
    assert.ok(out.played.every(b => !b.limit || Math.min(...[b.limit].flat()) >= 150),'no clock under two minutes and a half')
    assert.equal(out.played.filter(b => b.kind === 'clear' && b.place === 'court')[0].bar,way ? YARD : PASS)
  }
  assert.equal(six.beats.find(b => b.scene === 'khoi').lines[0][1],'Bên phải trước, Cắt. Cậu vẫn đi đúng lối tôi để trống.')
  // One man alone in the village, in two parts; he asks why only where the paper was found.
  assert.deepEqual(six.beats.filter(b => b.kind === 'boss').map(b => b.phase),[1,2])
  assert.deepEqual([run({},'stay',{},true).facts.vac,run({},'stay',{},false).facts.vac],['asked','obeyed'])
})
test('turn 2: the thing by the bridge is there to be picked up, and gone once it is', () => {
  const scene = new Scene(), props = createProps({u:{night:{value:1},sun:{value:new Vector3(0,1,0)}},scene}), at = six.beats.findIndex(b => b.kind === 'use' && b.place === 'grave')
  const seen = k => { props.step(1/60,six.beats,{at:k,places:{grave:{x:1,y:0,z:1}}},{x:1,y:0,z:1}); return props.meshes.notebook.visible }
  assert.deepEqual([at-1,at,at+1,at+3].map(seen),[true,true,false,false])
  assert.equal(six.beats[at-1].place,'grave')
  // On open ground, and to be come to from where he stands and from the bridge.
  const {geo,feet} = whole(), ground = createGround(geo,feet,HILLS), {on:[x,z,y]} = six.beats[at-1], back = six.beats.find(b => b.place === 'back').on
  for (let n = 0; n < 200; n++) ground.step(new Vector3(x,0,z))
  assert.ok(Math.abs(feet.below(x,y+1,z,3).y-y) < .15,'lies on the ground: '+feet.below(x,y+1,z,3).y)
  for (const from of [back,[4284,-431]]) assert.ok(ground.route(from[0],from[1],x,z,16000),'way from '+from)
  assert.ok(Math.hypot(six.beats[at-1].on[0]-VAC.grave[0],six.beats[at-1].on[1]-VAC.grave[1]) < 1.6)
})
test('what was settled before is felt in the castle: a warned one has a wave more, and those who were helped bring what they have', () => {
  const at = (facts, f) => six.beats.filter(b => met(b.when,facts) && f(b)), waves = bombs => at({bombs},b => b.duel?.at === 'north').map(b => [b.force.waves,b.force.size])
  assert.deepEqual([waves(null),waves('clear'),waves('lost')],[[[2,5]],[[2,5]],[[3,5]]])
  // Never more of them at once, longer to do it in, and he is told why.
  const [few,many] = ['clear','lost'].map(bombs => at({bombs},b => b.duel?.at === 'north')[0])
  assert.ok(many.limit[0] >= few.limit[0]+30 && spoken(many.lines,{bombs:'lost'}).some(l => /ngoài đảo/.test(l[1])))
  const boxes = facts => at(facts,b => b.kind === 'talk' && b.gift).map(b => b.gift.kind)
  assert.deepEqual([boxes({}),boxes({bombs:'lost',barge:'lost'}),boxes({bombs:'clear',barge:'saved'})],[[],[],['rocket','medkit']])
  // One thing alone may be lost here, and it says what hangs on it.
  assert.deepEqual(six.beats.filter(b => b.fail || b.stake).map(b => [b.kind,b.fail.facts.safe,b.facts.safe]),[['solve','shut','open']])
})
test('Khôi speaks while Lâm is cut loose, and Lâm is seen lying there or gone, as it went', () => {
  const {beats,friend} = six, at = f => beats.findIndex(f), last = f => beats.findLastIndex(f)
  assert.equal(beats[at(b => b.scene === 'khoi')].kind,'use')
  assert.equal(friend.hurt,at(b => b.scene === 'shot'))
  // He is not simply gone: a boat takes him (six-scene.js), or he lies there.
  assert.ok(friend.gone === undefined && last(b => b.kind === 'fight') < at(b => b.place === 'back'))
})
test('half-way over the bridge some stand in the way, and there is a way past them', () => {
  const men = [], ground = lay(wall), [x,z,y] = SPAN.at, motor = {position:new Vector3(4330,-17.9,-421),velocity:new Vector3()}
  ground.reset(); for (let n = 0; n < 700; n++) ground.step(new Vector3(x,0,z))
  assert.ok(ground.open(Math.floor(x),Math.floor(z)) && Math.abs(ground.height(x,z)-y) < .3,'on the bridge: '+ground.height(x,z))
  const foes = {men,hunters:0,enlist({x,z},skill,{home,plate}) { const m = {on:true,home,plate,calm:true,yaw:0,wait:0,seen:false,away:40,march:{position:new Vector3(x,-18,z)}}; men.push(m); return m },dismiss(m) { m.on = false },gate:() => null}
  const p = createPatrols({foes,ground,motor,battle:{state:'calm'},say() {}})
  for (let n = 0; n < 30; n++) p.step(1/30,{at:3},{bar:SPAN},null)
  assert.equal(men.length,SPAN.n)
  for (const m of men) assert.ok(ground.open(Math.floor(m.march.position.x),Math.floor(m.march.position.z)))
})

// ---- those who speak are seen, and what is told of is there ---------------------
const LIES = castle(15.6,8.6)
test('from the wall Vạc and his neighbour look down on the one who is cut loose, and are seen from there; drawn back they are not', () => {
  const {geo} = whole(), [x,z,y] = LIES
  for (const p of OVER) {
    assert.ok(sees(geo,eyeOf(p),[x,y+1,z]) && !sees(geo,eyeOf(p,1),[x,y+1,z]))
    const about = Array.from({length:8},(_,k) => [x+2.2*Math.cos(k*Math.PI/4),y+1.5,z+2.2*Math.sin(k*Math.PI/4)])
    assert.ok(about.filter(a => sees(geo,eyeOf(p),a)).length >= 7)
  }
  // He says how far it is, and truly.
  assert.ok(Math.abs(Math.hypot(OVER[0].x-x,OVER[0].z-z)-25) < 2 && /Hai mươi lăm mét/.test(JSON.stringify(six.beats.filter(b => b.scene === 'order'))))
  for (const b of six.beats) if (['khoi','order','shot'].includes(b.scene) || b.id === 'court') assert.equal(b.rival,'wait')
})
test('he who comes for the wounded waits out of sight of where that one lies; his boat has open water all the way, and is seen from the bridge', () => {
  const {geo} = whole(), g = lay(wall), [x,z,y] = NOOK, [u,v,w] = LIES
  assert.ok(g.open(Math.floor(x),Math.floor(z)) && Math.abs(g.height(x,z)-y) < .3 && g.route(x,z,u-1,v+1,16000))
  assert.ok(!sees(geo,[u,w+1.5,v],[x,y+1.1,z]))
  const r = road(HOME), {WALK} = {WALK:FLEES[0].slice(-7)}
  for (let s = 0; s <= r.long; s += 2) { const p = along(r,s); for (let k = 0; k < 8; k++) { const a = p.x+4*Math.cos(k*Math.PI/4), b = p.z+4*Math.sin(k*Math.PI/4); assert.ok(water(a,b),'aground at '+s); assert.ok(!geo.query(a-.4,b-.4,a+.4,b+.4,[],-23,-19).length,'in something at '+s) } }
  // Some way of it lies open to whoever goes back over the bridge meanwhile.
  let open = 0
  for (let s = 30; s < r.long; s += 10) { const p = along(r,s); if (WALK.some(([a,b]) => Math.hypot(a-p.x,b-p.z) < 110 && sees(geo,[a,-16.3,b],[p.x,-21.2,p.z]))) open++ }
  assert.ok(open >= 8,'seen '+open+' times')
})
test('whoever speaks in it without being by radio has a body', () => {
  const radio = ['Vy','Ông cụ lái đò','Em trai Vy','Người mẹ','Người đánh cá','Cắt',null], there = {'Lâm':'lam','Hà':'ha','Người lái thuyền':'oar'}, all = [six.friend,...six.friends]
  for (const b of six.beats) {
    for (const [who] of [...b.lines ?? [],...(b.at ?? []).map(a => a[1]),...b.fail?.lines ?? []]) {
      if (who === 'Vạc') { assert.ok(b.kind === 'boss' || b.rival,b.goal); continue }
      if (['Khôi','Giọng lạ'].includes(who)) continue
      assert.ok(radio.includes(who) || all.some(f => f.place === there[who]),who)
    }
    assert.ok(!b.goal || b.goal.length <= 46,b.goal)
  }
})
