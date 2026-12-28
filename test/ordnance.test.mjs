import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createPouch,leaves,parcel,gunOf,armourOf,roundsOf,knownOf,MOST,BOX,AID} from '../src/ordnance/supply.js'
import {COMMON,GUNS,RARE,createRack,found} from '../src/ordnance/guns.js'
import {one as ONE} from '../src/soldier/story/one.js'
import {gradeOf,hardyOf} from '../src/soldier/growth.js'
import {trialOf} from '../src/soldier/trial.js'
import {toss,lob,FAR,launch,fly,arc,FUSE,DOWN,STEP} from '../src/ordnance/flight.js'

const V = (x,y,z) => new Vector3(x,y,z)
// A floor at 0 and a wall at z = -12.
const planes = [[V(0,1,0),0],[V(0,0,1),-12]]
const meet = (o, d, most) => {
  let best = null
  for (const [n,c] of planes) {
    const into = d.dot(n), t = (c-o.dot(n))/into
    if (into < 0 && t >= -1e-9 && t <= most && (!best || t < best.d)) best = {d:Math.max(0,t),n}
  }
  return best
}
const run = o => { while (!o.over) { fly(o,meet); assert.ok(o.p.y > 0 && o.p.z > -12,'it went through') } return o }

test('no more is carried than there is room for, and the fallen lose what blows up but not what heals', () => {
  const p = createPouch()
  assert.equal(p.spend('grenade'),false)
  assert.equal(p.take('grenade',3),3)
  assert.equal(p.take('grenade',4),2)
  assert.equal(p.take('rocket',9),MOST.rocket)
  assert.ok(p.spend('rocket') && p.now.rocket === 3)
  p.take('fire',2); p.take('medkit'); p.spend('bandage')
  p.empty()
  assert.deepEqual(p.now,{grenade:0,fire:0,smoke:0,flash:0,rocket:0,tnt:0,cover:AID.cover,bandage:AID.bandage,medkit:2})
  // Later chapters give him room for more.
  p.most.grenade = 9
  assert.equal(p.take('grenade',12),9)
})

test('one man in four leaves something, and only what the story has come to', () => {
  const n = 1000, all = Array.from({length:n},(_,i) => leaves((i+.5)/n)), of = k => all.filter(x => x === k).length
  assert.ok(all.filter(Boolean).length > 220 && all.filter(Boolean).length < 300)
  assert.ok(of('grenade') > of('fire') && of('fire') > of('rocket') && of('rocket') > 10 && of('gun') > 30)
  assert.ok(of('armour') > 40)
  // Before the first grenades only guns and armour.
  const early = new Set(Array.from({length:n},(_,i) => leaves((i+.5)/n,[])))
  assert.deepEqual([...early].sort(),['armour','cover','gun',null].sort())
  assert.deepEqual(knownOf([]),[])
  assert.deepEqual(knownOf(['grenade']),['grenade','fire','smoke','flash'])
})

test('there are always rounds enough to go on with, for good shots and bad, whatever the gun', () => {
  assert.equal(roundsOf(0),1)
  assert.ok(roundsOf(5) === 1 && roundsOf(30) < .15)
  let seed = 11
  const chance = () => (seed = seed*16807%2147483647)/2147483647
  // The share of rounds that strike, and the harm it takes to bring one down.
  for (const chapter of [1,4,7,10]) for (const strikes of [.12,.2,.35]) for (const id of ['pistol','rifle','ak','smg','shotgun','kar']) {
    const r = createRack(), g = GUNS[id]
    r.hardy = hardyOf(chapter)
    r.grade(gradeOf(chapter).rounds)
    if (id !== 'pistol') r.take(found(id))
    let out = 0, low = 0
    for (let man = 0; man < 400; man++) {
      let health = 100*r.hardy
      if (r.men < 3) low++
      while (health > 0) {
        // The gun in hand first, then whatever has rounds.
        const s = r.slots.filter(s => s && s.rounds+s.left > 0).sort((a,b) => (b.id === id)-(a.id === id))[0]
        if (!s) { out++; break }
        if (s.rounds > 0) s.rounds--; else s.left--
        const gun = GUNS[s.id]
        for (let k = 0; k < (gun.pellets ?? 1); k++) if (chance() < strikes*(gun.scope ? 2 : 1)) health -= 36*gun.power
      }
      if (r.short && chance() < roundsOf(r.men)) r.refill(1)
      if (r.men < 1) r.refill(1)
    }
    if (process.env.SHOW) console.log(chapter,id,strikes,'out',out,'low',low,'left',r.slots.map(s => s && s.rounds+s.left).join('/'))
    // One who hits next to nothing with only the pistol does run out.
    assert.ok(id === 'pistol' && strikes < .15 || out <= (strikes < .15 ? 12 : 2),chapter+': '+id+' at '+strikes+': out '+out+' times in 400')
  }
})

test('the rare guns and the best armour lie only in the boxes of a post, and no man leaves one', () => {
  let seed = 7
  const chance = () => (seed = seed*16807%2147483647)/2147483647
  const some = place => Array.from({length:3000},() => parcel(place,undefined,chance))
  for (const place of ['street','house']) assert.ok(some(place).every(b => !b.gun || COMMON.includes(b.gun)))
  const post = some('post').map(b => b.gun)
  for (const id of RARE) assert.ok(post.filter(g => g === id).length > 400)
  for (let k = 0; k <= 10; k++) assert.ok(COMMON.includes(gunOf(k/10)))
  assert.equal(gunOf(.1,true),'kar')
  for (const place of ['street','house']) assert.ok(some(place).every(b => !b.armour || b.armour[1] < 3))
  assert.ok(some('house').every(b => b.armour) && some('post').filter(b => b.armour[1] === 3).length > 800)
  for (let k = 0; k <= 10; k++) for (let n = 0; n <= 10; n++) assert.ok(armourOf(k/10,n/10)[1] < 3)
  assert.ok(some('street').every(b => b.holds.ammo === 1))
  assert.ok(Array.from({length:300},() => parcel('post',[],chance)).every(b => !['grenade','fire','smoke','flash','rocket'].some(k => b.holds[k])))
})

test('a grenade bounces off wall and floor, goes through neither, and goes off when its fuse is out', () => {
  for (const pitch of [-.8,-.2,0,.4,1]) {
    const o = run(toss(V(0,1.5,0),V(0,Math.sin(pitch),-Math.cos(pitch)).multiplyScalar(17)))
    assert.ok(o.bounced > 0 && o.bounced < 12 && Math.abs(o.t-FUSE) < STEP)
    // The colonel's does not lie about, and the one that stuns is quicker yet.
    const quick = run(toss(V(0,1.5,0),V(0,3,-9),'quick')), flash = run(toss(V(0,1.5,0),V(0,3,-9),'flash'))
    assert.ok(Math.abs(quick.t-Math.min(FUSE,quick.down+DOWN)) < STEP && flash.t < FUSE-1 && flash.t >= flash.down)
  }
})

test('the arc shown is the way it goes', () => {
  const at = V(0,1.5,0), v = lob(at,V(6,0,-10))
  const shown = arc(at,v,meet), o = toss(at,v)
  for (let k = 1; k < shown.length-1; k++) {
    for (let n = 0; n < 3; n++) fly(o,meet)
    assert.ok(o.p.distanceTo(shown[k]) < 1e-9)
  }
})

test('a grenade goes off where it was meant to, near or far, and clears a car', () => {
  const floor = (o, d, most) => { const t = -o.y/d.y; return d.y < 0 && t <= most ? {d:Math.max(0,t),n:V(0,1,0)} : null }
  for (const kind of ['grenade','flash','smoke','fire']) for (const far of [3,8,15,25,40,FAR]) {
    const at = V(0,2,0), points = arc(at,lob(at,V(0,0,-far),kind),floor,1,kind)
    assert.ok(points.at(-1).distanceTo(V(0,.06,-far)) < 1,kind+' '+far+' m: '+points.at(-1).z)
    if (far > 7) assert.ok(points.filter(p => p.z < -far*.4 && p.z > -far*.6).every(p => p.y > 1.5))
  }
})

test('a rocket goes off where it strikes, or at the end of its burn', () => {
  const o = run(launch(V(0,1.5,0),V(0,0,-1)))
  assert.ok(Math.abs(o.p.z+12) < .1 && o.t < .3 && o.n.z === 1)
  const free = launch(V(0,900,0),V(0,0,1))
  while (!free.over) fly(free,() => null)
  assert.ok(free.t < 5.02 && free.p.z > 250)
})

test('chapter 1 hands out grenades first and rockets only from the mast on, each before its line', () => {
  const gifts = ONE.beats.map((b,i) => b.gift && {i,...b.gift}).filter(Boolean)
  const first = kind => gifts.find(g => g.kind === kind).i
  const fight = ONE.beats.findIndex(b => b.kind === 'fight')
  assert.ok(fight < first('grenade') && first('grenade') < first('rocket'))
  assert.equal(ONE.beats[first('rocket')].place,'mast')
  assert.ok(ONE.beats.findIndex(b => b.kind === 'use' && b.place === 'mast') > first('rocket'))
  for (const g of gifts) assert.ok(BOX[g.kind][g.kind] > 0)
})

test('a trial pouch starts with what the address asks for, and has it again after a fall', () => {
  const p = createPouch(10)
  const full = {grenade:10,fire:10,smoke:10,flash:10,rocket:10,tnt:10,cover:10,bandage:10,medkit:10}
  assert.deepEqual(p.now,full)
  assert.equal(p.room('grenade'),0)
  assert.equal(p.take('grenade',2),0)
  p.spend('rocket'); p.empty()
  assert.deepEqual(p.now,full)
  assert.deepEqual(createPouch().now,{grenade:0,fire:0,smoke:0,flash:0,rocket:0,tnt:0,...AID})
})

test('the trial is only for an address that asks for it', () => {
  assert.deepEqual(trialOf(''),{on:false,tough:1,endless:false,at:null,stock:0})
  assert.deepEqual(trialOf('?chapter=3'),{on:false,tough:1,endless:false,at:null,stock:0})
  assert.deepEqual(trialOf('?chapter=3&thu'),{on:true,tough:10,endless:true,at:null,stock:10})
  assert.deepEqual(trialOf('?endless&do=10'),{on:false,tough:1,endless:false,at:null,stock:10})
  assert.ok(trialOf('?noi=ben').at.position && trialOf('?noi=dao').at.position && !trialOf('?noi=dao').on)
})
