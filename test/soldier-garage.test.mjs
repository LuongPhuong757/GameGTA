import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {GARAGE,RARE,nameOf} from '../src/soldier/garage.js'
import {make,roll,advance,rounds,inside} from '../src/soldier/body.js'
import {createWrecks} from '../src/soldier/wrecks.js'
import {SPECS,PAINTS,BAKED,refitRare} from '../src/island/manhattan/rare.js'
import {rare} from '../src/world/street/motors/rare.js'
import {Batch} from '../src/world/batch.js'
import {envelope} from '../src/world/street/fleet.js'
import {readKit,vehicleGeometry} from '../src/render/kit.js'
import {readPlan} from '../src/island/plan.js'
import {traffic} from '../src/island/traffic/routes.js'
import {repaint} from '../src/island/manhattan/fleet.js'
import {desert} from '../src/island/traffic/deserted.js'
import {showroom,ONE_IN,KIND,ANY,SPOTS} from '../src/island/traffic/showroom.js'
import {RARES} from '../src/island/traffic/scarce.js'

const car = (type, vz = 0) => ({x:0,z:0,dx:0,dz:1,type,loose:{vx:0,vz,spin:0,steer:0,f:vz,travel:0,size:SPECS[type]?.size ?? [1.88,1.46,4.6]}})
const go = (c, s, ask) => { for (let t = 0; t < s; t += 1/120) { roll(c,1/120,ask); advance(c,1/120) } return c }
const best = f => RARE.reduce((a, b) => f(b) > f(a) ? b : a), least = f => best(t => -f(t))

test('an ordinary car drives as it always has', () => {
  for (const type of ['sedan','hatch','wagon','no such car']) {
    const m = make(type)
    assert.deepEqual([m.brake,m.grip,m.hold,m.turn,m.ram,m.armour,m.rev],[19,12,8,1,1,1,1],type)
  }
  assert.deepEqual([make('no such car').top,make('no such car').pull,make('no such car').mass],[31,9,1])
  assert.equal(make('sedan'),make('sedan'),'nothing is made anew at each step')
  assert.equal(nameOf('sedan'),'')
})
test('each rare car is the best at its own', () => {
  const reach = t => { const c = car(t); let s = 0; while (c.loose.f < 27.8 && s < 20) { go(c,.05,{y:1}); s += .05 } return s }
  const stop = t => { const c = car(t,27); go(c,3,{y:0}); const z0 = 0; const d = car(t,27); let s = 0; while (d.loose.f > .5 && s < 6) { go(d,.02,{y:-1}); s += .02 } return d.z-z0 }
  const bend = t => { const c = car(t,18); go(c,1,{y:.4,x:1}); return Math.abs(Math.atan2(c.dx,c.dz)) }
  assert.equal(least(reach),'bull')
  assert.equal(best(t => GARAGE[t].top),'bull')
  assert.equal(least(t => GARAGE[t].armour),'bull')
  assert.equal(least(stop),'nine')
  assert.equal(best(bend),'nine')
  assert.equal(best(t => GARAGE[t].armour),'grand')
  assert.equal(best(t => GARAGE[t].mass),'grand')
  assert.equal(least(bend),'grand')
  assert.equal(best(t => GARAGE[t].ram),'g')
  // The long saloon: quicker than a plain car, and tougher and heavier.
  const plain = make('sedan'), s = make('saloon')
  assert.ok(s.top > plain.top && s.mass > 1.5 && s.armour > 1.3)
  for (const t of RARE) { const c = go(car(t),12,{y:1}); assert.ok(c.loose.f <= GARAGE[t].top+.6 && c.loose.f > GARAGE[t].top*.85,t+c.loose.f) }
})
test('each has a name of its own, short, and no maker\'s', () => {
  const names = RARE.map(nameOf)
  assert.equal(new Set(names).size,5)
  for (const n of names) assert.ok(n.length >= 5 && n.length <= 10 && n === n.normalize('NFC'),n)
  assert.deepEqual(Object.keys(SPECS).sort(),[...RARE].sort())
  assert.deepEqual(Object.keys(rare).sort(),[...RARE].sort())
  for (const t of RARE) assert.ok(PAINTS[t].length >= 2,t)
})
test('the big ones take more rounds, the fast one fewer', t => {
  // Every round alike: a middling one.
  t.mock.method(Math,'random',() => .5)
  const need = type => {
    const c = {x:0,z:0,dx:0,dz:1,type}
    const at = new Vector3(40,-19.2,0)
    const wrecks = createWrecks({ctx:{mapTraffic:{parked:[c],models:SPECS},camera:{position:at,quaternion:{x:0,y:0,z:0,w:1}}},
      motor:{position:at,geo:{cast:(p, q) => p.distanceTo(q),query:() => []}},lens:{yaw:0,kick() {}},foes:{men:[],wound:() => false},player:{struck() {}},
      drums:{list:[],step() {},struck:() => null,lose() {},reset() {}},blaze:{boom() {},burn() {},draw() {},clear() {}},hit() {},say() {}})
    let n = 0
    while (wrecks.book.get(c)?.state !== 'fire') { wrecks.struck(new Vector3(0,-18.6,.3)); assert.ok(++n < 60,type) }
    return n
  }
  const plain = need('sedan')
  assert.ok(need('bull') < plain && need('nine') === plain && need('g') > plain && need('saloon') > plain && need('grand') > 2*plain-1)
})

const plan = readPlan(JSON.parse(readFileSync('data/island/plan.json','utf8')))
const city = (ctx = {}) => { const m = traffic(plan); repaint(m); desert({},m); return showroom(ctx,m) }
const made = city(), found = made.parked.filter(c => SPECS[c.type])

test('about one parked car in fifteen is a rare one, every kind alike', () => {
  const all = made.parked.filter(c => c.type !== 'bus' && c.type !== 'truck').length, share = all/found.length
  assert.ok(share > ONE_IN*.85 && share < ONE_IN*1.2,share+'')
  for (const t of RARE) { const n = found.filter(c => c.type === t).length; assert.ok(Math.abs(n/found.length-.2) < .03,t+n) }
})
test('they are the same ones every time', () => {
  const pick = m => m.parked.filter(c => SPECS[c.type]).map(c => [c.type,c.x,c.z,c.paint])
  assert.deepEqual(pick(city()),pick(made))
})
test('two of a kind never stand near each other, and each fits its place', () => {
  const size = c => made.models[c.type]?.size ?? envelope[c.type], cells = new Map(), key = (x, z) => Math.floor(x/128)*65536+Math.floor(z/128)
  for (const c of made.parked) { const k = key(c.x,c.z); cells.has(k) ? cells.get(k).push(c) : cells.set(k,[c]) }
  for (const c of found) {
    const own = rounds(c,size(c))
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of cells.get(key(c.x+128*i,c.z+128*j)) ?? []) {
      if (o === c) continue
      const d = Math.hypot(o.x-c.x,o.z-c.z)
      if (SPECS[o.type] && !(c.show && o.show)) { assert.ok(d >= ANY); if (o.type === c.type) assert.ok(d >= KIND,c.type+d) }
      if (d < 9) for (const [x,z,w] of own) assert.ok(!inside(o,size(o),x,z,w),`${c.type} in ${o.type} at ${c.x} ${c.z}`)
    }
  }
})
test('one of each always stands about the start, well apart and no more than one near, and where the map asks', () => {
  assert.deepEqual(SPOTS.map(s => s.kind).sort(),[...RARE].sort())
  const off = s => Math.hypot(s.x-32,s.z-22)
  for (const s of SPOTS) assert.ok(made.parked.some(c => c.type === s.kind && c.x === s.x && c.z === s.z) && off(s) < 260,s.kind)
  assert.equal(SPOTS.filter(s => off(s) < 150).length,1)
  for (const a of SPOTS) for (const b of SPOTS) if (a !== b) assert.ok(Math.hypot(a.x-b.x,a.z-b.z) >= RARES,a.kind+b.kind)
  const own = city({showcars:[{x:-900,z:40,yaw:1,kind:'nine'},{x:0,z:0,yaw:0,kind:'nonsense'}]}).parked
  const c = own.find(c => c.x === -900 && c.z === 40)
  assert.ok(c?.type === 'nine' && Math.abs(Math.atan2(c.dx,c.dz)-1) < 1e-9)
  assert.ok(!own.some(c => c.type === 'nonsense'))
})
test('the simple shapes are the size told, on the ground, lighter with distance', () => {
  for (const t of RARE) {
    let last = Infinity
    for (let lod = 0; lod < 4; lod++) {
      const b = new Batch(); rare[t](b,lod)
      const g = b.geometry(); g.computeBoundingBox()
      const {min,max} = g.boundingBox, [,h,l] = SPECS[t].size, n = g.index.count/3
      assert.ok(Math.abs(min.y) < .03 && Math.abs(max.y-h) < .08 && Math.abs(max.z-min.z-l) < .25,t+lod)
      assert.ok(n <= last && n < 3800 && (lod < 2 || n < 800),t+lod+' '+n)
      last = n
    }
  }
})
test('the detailed models are whole and match what the game holds of them', () => {
  const f = readFileSync('data/street/rare.bin'), kit = readKit(f.buffer.slice(f.byteOffset,f.byteOffset+f.length))
  assert.deepEqual([...BAKED].sort(),Object.keys(kit.meshes).sort())
  for (const t of BAKED) {
    const [w,h,l] = SPECS[t].size
    for (const lod of [0,1]) {
      const g = vehicleGeometry(kit,t,lod), n = g.attributes.position.count
      assert.ok(g.index.array.every(i => i < n),t)
      assert.ok(g.index.count/3 < (lod ? 9000 : 27000),t)
      g.computeBoundingBox()
      const {min,max} = g.boundingBox
      assert.ok(Math.abs(max.y-h) < .1 && Math.abs(max.z-min.z-l) < .1 && max.x-min.x > w-.1 && max.x-min.x < w+.4,t)
      // Four wheels that turn, about hubs a wheel's half height up.
      const spin = g.attributes.spin.array, hubs = new Set()
      for (let k = 0; k < n; k++) if (spin[3*k+2]) hubs.add(spin[3*k+1].toFixed(2))
      assert.equal(hubs.size,2,t)
      for (const z of hubs) assert.ok(Math.abs(Math.abs(+z)-SPECS[t].axle) < .2,t+z)
      const lit = g.attributes.surface.array
      assert.ok([0,1].every(end => { for (let k = 0; k < n; k++) if (lit[3*k] === 15 && (g.attributes.position.array[3*k+2] > 0) === !!end) return true }),t+' has lamps at both ends')
    }
  }
})
test('without its files the city keeps the simple shapes', async () => {
  const was = globalThis.fetch, drawn = {}
  globalThis.fetch = async () => ({ok:false})
  try { await refitRare({},null,drawn,[]) } finally { globalThis.fetch = was }
  assert.deepEqual(drawn,{})
})
