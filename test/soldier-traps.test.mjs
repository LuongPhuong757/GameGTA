// The enemy's traps in every chapter (src/soldier/story/traps.js and
// trap-zones.js): how many for so many players, what each kind does, that they
// are fair, and that nothing of them appears before anyone's eyes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {createTraps,charge,keyOf,laid,lastOf,many,placesOf,sprung,SHARE} from '../src/soldier/story/traps.js'
import {ZONES} from '../src/soldier/story/trap-zones.js'
import {seeded} from '../src/soldier/story/director.js'
import {chapterOf} from '../src/soldier/story/chapters.js'
import {harm} from '../src/soldier/wrecks.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {keeps,prove} from '../tools/soldier/traps.mjs'

const numbers = Object.keys(ZONES).map(Number), total = (n, squad, rolls) => ZONES[n].filter(z => !z.roll || rolls[z.roll[0]] === z.roll[1]).reduce((s,z) => s+many(z,squad),0)
// Every way the dice of a chapter's zones may fall.
const falls = n => ZONES[n].filter(z => z.roll).reduce((all,z) => all.flatMap(o => z.roll[0] in o ? [o] : [...new Set(ZONES[n].filter(q => q.roll?.[0] === z.roll[0]).map(q => q.roll[1]))].map(k => ({...o,[z.roll[0]]:k}))),[{}])

test('one player meets what the dice leave, each more some besides, and none is ever taken away', () => {
  for (const n of numbers) for (const zone of ZONES[n]) for (let seed = 1; seed < 40; seed++) {
    let was = laid(zone,seed,1)
    assert.equal(was.length,zone.n,zone.name)
    assert.deepEqual(laid(zone,seed),was)
    for (let squad = 2; squad <= 5; squad++) {
      const now = laid(zone,seed,squad), ids = new Set(now.map(t => t.id))
      assert.equal(now.length,Math.max(zone.n,many(zone,squad)))
      assert.equal(ids.size,now.length)
      for (const t of was) assert.ok(ids.has(t.id),`${n} ${zone.name}: ${t.id} gone for ${squad}`)
      was = now
    }
  }
})
test('no place is written down that five would never meet', () => {
  for (const [n,zones] of Object.entries(ZONES)) for (const zone of zones) {
    const met = new Set()
    for (let seed = 0; seed < 400; seed++) for (const t of laid(zone,seed,5)) met.add(t.id)
    assert.equal(met.size,placesOf(zone).length,n+' '+zone.name)
  }
})

test('in chapter 6 one player has the very traps he always had', () => {
  const before = (zone, seed) => { const roll = seeded(seed+zone.name.length*7717+zone.name.charCodeAt(0)*131), left = zone.spots.map((_,k) => k); while (left.length > zone.n) left.splice(Math.floor(roll()*left.length),1); return left.map(k => 'bay-'+zone.name+'-'+k) }
  for (const zone of ZONES[6]) for (let seed = 0; seed < 80; seed++) assert.deepEqual(laid(zone,seed).map(t => t.id),before(zone,seed))
  assert.deepEqual(ZONES[6].map(z => z.n),[4,6,3])
})
test('none in the first chapter, one kind to learn from in the second, and more as the story goes', () => {
  assert.ok(!ZONES[1])
  const mean = n => { const all = falls(n); return all.reduce((s,r) => s+total(n,1,r),0)/all.length }
  assert.ok(ZONES[2][0].spots.length === 1 && ZONES[2][0].spots[0].kind === 'wire' && mean(2) <= 3)
  assert.ok(mean(2) < mean(3) && mean(3) <= mean(5) && mean(5) < mean(8) && mean(7) < mean(9))
  for (const n of numbers) for (const rolls of falls(n)) {
    const [one,,,,five] = SHARE.map((_,k) => total(n,k+1,rolls))
    assert.ok(five >= one*1.6 && five <= one*2.5,`${n}: ${one} and ${five}`)
    // All of them together stay one small thing to draw.
    assert.ok(five <= 32,`${n}: ${five}`)
  }
})
test('each zone is said by what the story has: its dice, its places, its own name', () => {
  for (const n of numbers) {
    const chapter = chapterOf(n), rolls = new Map()
    for (const b of chapter.beats) if (b.roll) rolls.set(b.roll[0],new Set([...rolls.get(b.roll[0]) ?? [],b.roll[1]].flat()))
    assert.equal(new Set(ZONES[n].map(keyOf)).size,ZONES[n].length)
    for (const zone of ZONES[n]) {
      if (zone.roll) assert.ok(rolls.get(zone.roll[0])?.has(zone.roll[1]),`${n} ${zone.name}: no dice ${zone.roll}`)
      assert.ok(lastOf(chapter.beats,zone.till) >= 0,`${n} ${zone.name}: no beat ${zone.till}`)
      for (const t of placesOf(zone)) {
        assert.ok(['mine','wire','bell','flash'].includes(t.kind))
        assert.ok([t.x,t.z,t.y,t.yaw].every(Number.isFinite),`${n} ${zone.name}`)
        if (t.kind !== 'mine') assert.ok(t.w >= 2 && t.w <= 7 && Math.abs(t.side) === 1)
      }
    }
  }
})
for (const n of numbers) test('those of chapter '+n+' keep off from where people start, come back, are led and go in', () => {
  // Chapter 6 was laid by hand, about the very places of its fights.
  if (n === 6) return
  for (const zone of ZONES[n]) for (const [k,t] of placesOf(zone).entries()) assert.deepEqual(keeps(n,zone,t),[],`${zone.name} ${k}`)
})
for (const n of numbers) test('those of chapter '+n+' stand on the ground, can be gone round, and are seen in time', () => {
  const strict = n !== 6
  for (const {zone,spots,faults} of prove(n)) {
    assert.deepEqual(faults,[],zone)
    if (strict) for (const {k,was} of spots) assert.deepEqual(was,[],`${zone} ${k}`)
  }
})

// ---- what they do ---------------------------------------------------------
const man = (id, x = 0, z = 0, more) => ({id,me:!id,position:new Vector3(x,0,z),velocity:new Vector3(),down:false,away:false,car:false,low:{stance:0},...more})
function field(spots, squad = [man(0)], zone = {}) {
  const said = [], burst = [], poured = [], stirred = [], here = {name:'z',n:spots.length,spots:spots.map(t => ({yaw:0,y:0,x:0,z:0,...t})),...zone}
  const crew = {list:squad,self:squad[0]}, marks = {shot() {},trace() {}}, wrecks = {felt:null,burst:(...o) => burst.push(o.map(v => v?.toArray?.() ?? v))}
  const battle = {tough:2.4,prowl:{stir:(...o) => stirred.push(o)},news:null}, foes = {hunters:0,following:false}
  const ctx = {u:{night:{value:0},sun:{value:new Vector3(0,1,0)}},camera:{position:new Vector3(0,2,0),matrixWorld:new Matrix4()},scene:{add() {},remove() {}}}
  const now = {at:0,broken:{},run:{seed:3,rolls:{}}}, traps = createTraps(ctx,{zones:[here],beats:[{place:'a'},{place:'b'}],crew,marks,wrecks,battle,foes,say:(...o) => said.push(o),gear:() => ({pouredBy:o => poured.push(o),poured:o => poured.push(o)})})
  return {traps,now,crew,marks,wrecks,battle,said,burst,poured,stirred,ctx,zone:here,go(t = .5, lead = true) { for (let k = 0; k < Math.round(t*60); k++) traps.step(1/60,now,lead) }}
}
const id = (f, k = 0) => keyOf(f.zone)+'-'+k

test('a blast by one costs most of a sound man, never all; two of them do', () => {
  const f = field([{kind:'wire',z:-3,w:4,side:1}],[man(0,0,-2)])
  f.go()
  f.crew.self.position.z = -3.4; f.go(.05)
  assert.equal(f.now.broken[id(f)],1)
  const [[at,size,chain,foe,trap]] = f.burst, chest = Math.hypot(at[0],at[1]-1.1,at[2]+3.4)
  const lost = harm(chest,size)*trap/f.battle.tough
  assert.ok(lost > 50 && lost < 85 && 2*lost > 100,String(lost))
  // No parked car catches from it, and it is told apart from a tank's shell.
  assert.ok(chain >= 3 && !foe)
  // At the far end of a wide wire too he is hurt as badly.
  const p = sprung({kind:'wire',x:0,y:0,z:0,yaw:0,w:7,side:1},{x:-3,y:0,z:0})
  assert.ok(Math.hypot(p.x+3,p.y+.2-1.1,p.z) < 1.51)
})
test('whoever plays at another machine leaps a wire as well, and pays for a mine as much', () => {
  // His leap as it is heard of: its top cut off, and he is a pace on already.
  const leap = (who, top) => { const f = field([{kind:'wire',z:-3,w:4,side:1}],[man(0,30),man(3,0,-1)].slice(0,who+1)), c = f.crew.list[who]; c.position.set(0,0,-1); f.go()
    for (let k = 0; k <= 30; k++) { c.position.set(0,top*Math.sin(Math.PI*k/30),-1-4*k/30); f.go(1/60) }
    return f }
  assert.equal(leap(1,.34).now.broken['bay-z-0'],undefined)
  const walked = leap(1,0)
  assert.equal(walked.now.broken['bay-z-0'],1)
  assert.equal(walked.burst[0][5],3,'and it is said who it was')
  const own = field([{kind:'mine',z:-3}],[man(0,0,-3)]); own.go()
  assert.equal(own.burst[0][5],0)
})

test('the bell brings those who are about, and nobody new; its box can be shot in silence', () => {
  const f = field([{kind:'bell',z:-3,w:4,side:1},{kind:'bell',z:-9,w:4,side:1}])
  f.go()
  f.crew.self.position.z = -3; f.go(1)
  assert.equal(f.now.broken[id(f)],1)
  assert.equal(f.stirred.length,1)
  assert.equal(f.burst.length,0)
  assert.ok(f.said.some(([name]) => name === 'alarm'))
  const c = charge(f.traps.all[1])
  f.marks.shot(new Vector3(0,1.5,0),new Vector3(c.x,c.y,c.z))
  f.go(.4)
  assert.equal(f.now.broken[id(f,1)],3)
  assert.equal(f.stirred.length,1)
})
test('the flash trap blinds as the grenade does, here and at the others', () => {
  const f = field([{kind:'flash',z:-2,w:4,side:-1}])
  f.go()
  f.crew.self.position.z = -2; f.go(.1)
  assert.equal(f.poured.length,2)
  assert.ok(f.poured.every(o => o.kind === 'flash' && o.p.length === 3 && o.p.every(Number.isFinite)))
  assert.equal(f.burst.length,0)
})
test('crouching by it disarms it, two in half the time, and nothing goes off', () => {
  const time = squad => { const f = field([{kind:'mine',z:-3}],squad); f.go(.4); for (const c of squad) { c.position.set(c.id ? 1.2 : -1.2,0,-3); c.low.stance = 1 } let t = 0; while (!f.now.broken[id(f)] && t < 9) { f.go(1/60); t += 1/60 } assert.equal(f.now.broken[id(f)],2); assert.equal(f.burst.length,0); return t }
  const one = time([man(0)]), two = time([man(0),man(1)])
  assert.ok(one > 1.4 && one < 1.7 && Math.abs(two-one/2) < .1,`${one} ${two}`)
})
test('a round or a grenade by it sets it off from afar; one of the wrecks\' own blasts by a trap does not run on', () => {
  const f = field([{kind:'mine',z:-9},{kind:'mine',z:-30}])
  f.go()
  f.marks.trace(new Vector3(0,1.5,0),new Vector3(0,.08,-9))
  assert.equal(f.now.broken[id(f)],1)
  f.wrecks.felt(new Vector3(.8,.3,-30),.6,0)
  f.go(.3)
  assert.equal(f.now.broken[id(f,1)],1)
  const g = field([{kind:'mine',z:-30}])
  g.go(); g.wrecks.felt(new Vector3(.8,.3,-30),.6,1.5); g.go(.3)
  assert.ok(!g.now.broken[id(g)])
})
test('nothing appears when one more joins: how many there are is settled from afar', () => {
  const spots = Array.from({length:5},(_,k) => ({kind:'mine',z:-4*k})), more = Array.from({length:5},(_,k) => ({kind:'mine',x:4,y:0,yaw:0,z:-4*k}))
  const f = field(spots,[man(0,0,400)],{n:4,more})
  f.go()
  assert.equal(f.traps.all.length,0)
  assert.deepEqual(f.now.broken,{})
  f.crew.self.position.z = 60; f.ctx.camera.position.z = 60; f.go()
  assert.equal(f.traps.all.length,4)
  for (let k = 1; k < 5; k++) f.crew.list.push(man(k,0,60))
  f.go()
  assert.equal(f.traps.all.length,4,'before their eyes')
  // The next squad of five that comes that way.
  const g = field(spots,[0,1,2,3,4].map(k => man(k,0,60)),{n:4,more})
  g.go()
  assert.equal(g.traps.all.length,9)
  // The others have it from the one who minds them, and never settle it.
  const h = field(spots,[man(0,0,60)],{n:4,more})
  h.go(.5,false)
  assert.equal(h.traps.all.length,0)
  h.now.broken[keyOf(h.zone)] = 5; h.go(.5,false)
  assert.equal(h.traps.all.length,9)
})
test('all in one mesh, of which only those near are drawn', () => {
  const f = field([{kind:'mine',z:-10},{kind:'wire',z:-200,w:4,side:1},{kind:'bell',z:-240,w:4,side:1}],[man(0)],{})
  f.go()
  assert.ok(f.traps.mesh.visible)
  const near = f.traps.mesh.geometry.drawRange.count
  f.ctx.camera.position.z = -240; f.crew.self.position.z = -220; f.go()
  assert.notEqual(f.traps.mesh.geometry.drawRange.count,near)
  f.ctx.camera.position.z = 900; f.go()
  assert.ok(!f.traps.mesh.visible)
  assert.ok(f.traps.mesh.geometry.boundingSphere.radius < 120)
})
test('what the squad has come by is on its map until it is gone', () => {
  const f = field([{kind:'mine',z:-9},{kind:'mine',z:-60}])
  f.go()
  assert.deepEqual(f.traps.marks().map(m => [m.kind,m.z]),[['trap',-9]])
  f.now.broken[id(f)] = 2; f.go()
  assert.deepEqual(f.traps.marks(),[])
})
test('whoever is about hears it and comes; who has the squad already, or keeps a place, does not leave it', () => {
  const at = (x, z) => ({on:true,dead:false,march:{position:new Vector3(x,0,z)},way:[1,1],wait:0})
  const team = (more, ...men) => { const t = {men,mode:'walk',t:0,doubt:new Map(),home:{x:0,z:0,r:13},...more}; for (const m of men) m.home = t.home; return t }
  const motor = {position:new Vector3(),velocity:new Vector3()}, p = createPatrols({foes:{men:[],watched:null},ground:{ready:false},motor,battle:{state:'calm'},say() {}})
  const near = team({},at(20,0)), far = team({},at(200,0)), busy = team({mode:'chase'},at(10,0)), keeper = team({place:'held'},at(15,0))
  p.teams.push(near,far,busy,keeper)
  p.stir(5,5,65)
  assert.equal(near.mode,'search')
  assert.deepEqual([near.home.x,near.home.z],[5,5])
  assert.equal(far.mode,'walk')
  assert.equal(busy.mode,'chase')
  assert.equal(keeper.mode,'walk')
  assert.deepEqual([keeper.home.x,[...keeper.doubt.values()][0].last.x],[0,5])
  assert.equal(p.teams.length,4)
})
