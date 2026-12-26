// The coral island in the Hudson's mouth: its ground, what one walks on
// there, its lagoon, and the way in for boats.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {isle,sands,onIsle} from '../src/coast/isle/index.js'
import {houses} from '../src/coast/isle/houses.js'
import {corals} from '../src/coast/isle/sand.js'
import {grove,trunks} from '../src/coast/isle/palms.js'
import {LINES,KINDS,readPalm} from '../src/coast/palm.js'
import {PLACE,WATER,DECK,JETTY,CHANNEL,WALK,HUTS,SHORE,TOP,world,local,inland,lagoon,slope,ground,villas,moorings} from '../src/coast/isle/layout.js'
import {LANES} from '../src/island/water/boats.js'
import {createMarch} from '../src/soldier/march.js'

const piece = isle(true), solids = piece.solids
// The highest thing to stand on at a point, at or under `from`.
function stood(x,z,from = 1e4) {
  let best = null
  for (const s of solids) {
    const dx = x-s.x, dz = z-s.z, c = Math.cos(s.yaw || 0), k = Math.sin(s.yaw || 0), u = dx*c-dz*k, v = dx*k+dz*c
    if (Math.abs(u) > s.w/2 || Math.abs(v) > s.d/2 || s.tag !== 'pier') continue
    const y = s.y+s.h/2+(s.slope || 0)*v
    if (y <= from && (best === null || y > best)) best = y
  }
  return best
}

test('the ground is solid where it is drawn, from the palms to the wading depth',() => {
  let most = 0, n = 0, rough = 0, worst
  for (let u = -150; u <= 130; u += 2.7) for (let v = -80; v <= 90; v += 2.9) {
    const d = inland(u,v)
    if (d < -16) continue
    const [x,z] = world(u,v), y = WATER+ground(u,v), on = stood(x,z,y+.45)
    assert.ok(on !== null,`a hole at ${u.toFixed(1)}, ${v.toFixed(1)}, ${d.toFixed(1)} m inland`)
    const off = Math.abs(on-y); if (off > most) { most = off; worst = [u,v,d] } n++; rough += off > .2
  }
  assert.ok(n > 2000)
  assert.ok(most < .5 && rough < n*.01,`out by ${most.toFixed(2)} at ${worst}, ${rough} of ${n}`)
})

test('levels: a low island, a deck over the water, a bed that goes down',() => {
  assert.ok(TOP > 1 && TOP < 3 && DECK > 1.5 && DECK < 2.5)
  assert.ok(Math.abs(slope(0)) < 1e-9 && slope(-17) > -1.05 && slope(-17) < -.85)
  for (const [u,v] of WALK) { const [x,z] = world(u,v); assert.ok(Math.abs(stood(x,z)-(WATER+DECK)) < .02) }
  for (const q of villas()) { const [x,z] = world(q.u,q.v); assert.ok(lagoon(q.u,q.v) > 15 && inland(q.u,q.v) < -8); assert.ok(Math.abs(stood(x,z,WATER+DECK+.1)-(WATER+DECK)) < .02) }
  for (const [u,v] of HUTS) assert.ok(inland(u,v) > 8)
})

test('a channel through the reef, wide and deep enough, with nothing in it',() => {
  assert.ok(CHANNEL.width >= 25)
  for (let v = JETTY.to+9; v <= CHANNEL.to; v += 3) for (let a = -12.5; a <= 12.5; a += 2.5) {
    const [x,z] = world(CHANNEL.u+a,v)
    assert.ok(ground(CHANNEL.u+a,v) < -2.4,`shallow at ${a}, ${v}: ${ground(CHANNEL.u+a,v)}`)
    assert.equal(stood(x,z),null,`something in the way at ${a}, ${v}`)
  }
})

test('no coral stands in the boats\' way',() => {
  const p = corals().getAttribute('position')
  for (let i = 0; i < p.count; i++) { const [u,v] = local(p.getX(i),p.getZ(i)); assert.ok(v < 90 || Math.abs(u-CHANNEL.u) > 12.5,`at ${u}, ${v}`) }
})

test('two boats and three scooters lie at the jetty, afloat, clear of it',() => {
  const list = moorings()
  assert.deepEqual([list.filter(m => m.kind === 'boat').length,list.filter(m => m.kind === 'ski').length],[2,3])
  for (const m of list) {
    const long = m.kind === 'boat' ? 4.25 : 1.7, wide = m.kind === 'boat' ? 1.3 : .6, c = Math.cos(m.yaw), s = Math.sin(m.yaw)
    for (const a of [-1,0,1]) for (const b of [-1,0,1]) {
      const x = m.x+s*long*a+c*wide*b, z = m.z+c*long*a-s*wide*b, [u,v] = local(x,z)
      assert.equal(stood(x,z),null); assert.ok(ground(u,v) < -1.6,'too shallow for '+m.kind)
    }
    // Near enough to step aboard: its middle from the jetty's edge.
    const [u,v] = local(m.x,m.z), [w,d] = JETTY.head, off = Math.max(Math.abs(u-JETTY.u)-w/2,Math.abs(v-JETTY.to)-d/2)
    assert.ok(m.kind === 'boat' ? off >= 1.5 && off <= 2 : off >= 1 && off <= 1.5,m.kind+' '+off)
  }
})

test('no ship comes over the reef, and the map can set one down on land only',() => {
  for (const [name,lane] of Object.entries(LANES)) for (let i = 1; i < lane.length; i++) for (let t = 0; t <= 60; t++) {
    const x = lane[i-1][0]+(lane[i][0]-lane[i-1][0])*t/60, z = lane[i-1][1]+(lane[i][1]-lane[i-1][1])*t/60
    assert.ok(Math.hypot(x-PLACE.x,z-PLACE.z) > 380,name)
  }
  assert.ok(onIsle(PLACE.x,PLACE.z) && !onIsle(...world(CHANNEL.u,200)))
})

test('the full model is made of whole numbers, and is the piece the harbour asks for',() => {
  const full = houses()
  assert.equal(full.name,piece.name)
  assert.ok(full.solids.length > 50)
  for (const s of solids) assert.ok([s.x,s.y,s.z,s.w,s.h,s.d,s.yaw ?? 0,s.slope ?? 0].every(Number.isFinite) && s.w > 0 && s.h > 0 && s.d > 0)
  const g = full.near.geometry(), p = g.getAttribute('position')
  for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) assert.fail('corner '+i)
  assert.ok(g.index.count/3 < 200000)
})

test('the palms: four kinds, their trunks solid where they are drawn',() => {
  const b = readFileSync(new URL('../data/street/palm.bin',import.meta.url)), kit = readPalm(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
  assert.equal(kit.kinds.length,KINDS)
  kit.kinds.forEach((k,i) => {
    assert.deepEqual(k.line,LINES[i],'run tools/coast/palm.mjs and copy its lines')
    assert.ok(k.levels[0].index.count > k.levels[1].index.count && k.levels[1].index.count > k.levels[2].index.count)
    assert.ok(k.levels[2].index.count/3 < 300)
  })
  assert.equal(trunks().length,grove().length*6)
})

// A man who goes from one point of the island to the next, in a straight line
// each time. Returns how he was on the way, or where he stuck.
function man() {
  const motor = createMarch({shapes:solids,crossing:true,edges:[],waterAt:() => true},{ready:false,sights:false}), modes = new Set(), p = motor.position
  let t = 0
  const go = (u,v,near = 1.2,input = {}) => {
    const [x,z] = world(u,v)
    for (let left = 90*60; left; left--) {
      if (Math.hypot(x-p.x,z-p.z) < near) return true
      motor.step(t += 1/60,1/60,{y:1,...input},Math.atan2(x-p.x,z-p.z)+Math.PI)
      modes.add(motor.action.mode)
    }
    return false
  }
  const at = (u,v,y) => { const [x,z] = world(u,v); motor.reset([x,WATER+y,z],0); modes.clear() }
  const where = () => local(p.x,p.z).map(n => +n.toFixed(1))+' at '+(p.y-WATER).toFixed(2)+' '+motor.action.mode
  return {motor,p,go,at,where,modes}
}
test('a man swims in from anywhere, stands up in the shallows and walks ashore',() => {
  const m = man()
  let tried = 0
  for (let i = 0; i < SHORE.length; i += 9) {
    const [u,v] = SHORE[i], e = .5, gu = inland(u+e,v)-inland(u-e,v), gv = inland(u,v+e)-inland(u,v-e), l = Math.hypot(gu,gv) || 1
    const out = [u-gu/l*34,v-gv/l*34], home = [u+gu/l*4,v+gv/l*4]
    if (inland(...out) > -25 || Math.min(...villas().map(q => Math.hypot(q.u-u,q.v-v)),...WALK.map(q => Math.hypot(q[0]-u,q[1]-v))) < 16) continue
    m.at(...out,-.72)
    assert.equal(m.motor.action.mode,'swim')
    assert.ok(m.go(...home),'stuck: '+m.where())
    assert.ok(m.p.y > WATER && m.motor.action.mode !== 'swim',m.where())
    assert.ok(m.go(...out),'cannot leave: '+m.where())
    assert.equal(m.motor.action.mode,'swim',m.where())
    tried++
  }
  assert.ok(tried > 12,String(tried))
})
test('he wades: with his feet on the bottom he stands',() => {
  const m = man(), [u,v] = SHORE.find(([u,v]) => inland(u,v-8) < -7.5 && Math.abs(inland(u,v+8)-8) < .5)
  m.at(u,v-9,slope(-9)+.02)
  m.motor.step(1,1/60,{},0); m.motor.step(2,1/60,{},0)
  assert.equal(m.motor.action.mode,'ground',m.where())
  assert.ok(Math.abs(m.p.y-WATER-slope(-9)) < .15,m.where())
})
test('he walks from the sand to the end of the boardwalk, and out on the jetty',() => {
  const m = man(), [a,b] = WALK, l = Math.hypot(a[0]-b[0],a[1]-b[1]), start = [a[0]+(a[0]-b[0])/l*8,a[1]+(a[1]-b[1])/l*8]
  m.at(...start,slope(inland(...start))+.05)
  for (let i = 0; i < WALK.length; i += 3) assert.ok(m.go(...WALK[i],.8),'walk '+i+': '+m.where())
  assert.ok(Math.abs(m.p.y-WATER-DECK) < .05 && !m.modes.has('swim'))
  m.at(JETTY.u,JETTY.from-9,slope(inland(JETTY.u,JETTY.from-9))+.05)
  assert.ok(m.go(JETTY.u,JETTY.to) && !m.modes.has('swim'),m.where())
  assert.ok(Math.abs(m.p.y-WATER-DECK) < .05,m.where())
})
test('from the water he climbs the steps of every villa, and of the jetty',() => {
  const m = man()
  villas().forEach((q,k) => {
    const x0 = k%2 ? 2.6 : -.2, at = z => [q.u+Math.cos(q.yaw)*x0+Math.sin(q.yaw)*z,q.v-Math.sin(q.yaw)*x0+Math.cos(q.yaw)*z]
    m.at(...at(16),-.72)
    assert.ok(m.go(...at(6.6),.6),`villa ${k}: `+m.where())
    assert.ok(Math.abs(m.p.y-WATER-DECK) < .06,`villa ${k}: `+m.where())
    // And from there to the boardwalk, round the house.
    const side = s => [q.u+Math.cos(q.yaw)*5.6*s,q.v-Math.sin(q.yaw)*5.6*s], to = (s,z) => [side(s)[0]+Math.sin(q.yaw)*z,side(s)[1]+Math.cos(q.yaw)*z]
    assert.ok([1,-1].some(s => { m.at(...at(6.6),DECK+.05); return m.go(...to(s,6.4),.5) && m.go(...to(s,-6.5),.4) && m.go(q.u-Math.sin(q.yaw)*6.5,q.v-Math.cos(q.yaw)*6.5,.4) && m.go(...q.walk,1.2) && !m.modes.has('swim') }),`villa ${k} is cut off: `+m.where())
  })
  m.at(JETTY.u+13,JETTY.from+47,-.72)
  assert.ok(m.go(JETTY.u,JETTY.from+47,.8) && Math.abs(m.p.y-WATER-DECK) < .06,m.where())
})
