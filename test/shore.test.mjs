// The beaches and the harbour on the Hudson (src/coast/shore): sand that can
// be walked down into the water, a quay and pontoons to stand on, a clear way
// in for a car, and boats that lie in open water.
import test from 'node:test'
import assert from 'node:assert/strict'
import {STREET,WATER} from '../src/island/water/kit.js'
import {FERRIES,LANES} from '../src/island/water/boats.js'
import {inside} from '../src/island/polygon.js'
import {shore,outlines} from '../src/coast/shore/index.js'
import {drawn} from '../src/coast/shore/sand.js'
import {WEST,BEACHES,QUAY,MOLE,LIGHT,PIERS,HEAD,FINGER,AFLOAT,JETTY,SUNSET,YARD,MOORINGS,SHOWCARS,SHELVES,world,local,brink,reach,waterline,level,cleared,kept} from '../src/coast/shore/layout.js'

const pieces = shore(true), solids = pieces.flatMap(p => p.solids)
const over = (s,x,z,r = 0) => {
  const dx = x-s.x, dz = z-s.z
  if (s.r) return Math.hypot(dx,dz) < s.r+r
  const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0)
  return Math.abs(dx*c-dz*n) < s.w/2+r && Math.abs(dx*n+dz*c) < s.d/2+r
}
const top = (s,x,z) => s.y+s.h/2+(s.slope ? ((x-s.x)*Math.sin(s.yaw || 0)+(z-s.z)*Math.cos(s.yaw || 0))*s.slope : 0)
const land = (x,z) => Object.values(SHELVES).flat().some(r => inside([r],x,z))
// What is stood on at a point: the highest thing not above `from`.
const floor = (x,z,from) => Math.max(land(x,z) ? STREET : -99,...solids.filter(s => over(s,x,z)).map(s => top(s,x,z)).filter(y => y <= from))
// Whether a body of radius r, from its shins to its head, is stopped there.
const stopped = (x,z,y,r) => solids.filter(s => over(s,x,z,r) && top(s,x,z) > y+.5 && s.y-s.h/2 < y+1.6)

test('the main beach is long and deep enough, and falls gently under the water', () => {
  assert.ok(WEST.L >= 180)
  for (const b of BEACHES) for (let u = -b.L/2+4; u <= b.L/2-4; u += 4) {
    assert.ok(waterline(b,u)-b.back >= 35,b.name+' is '+(waterline(b,u)-b.back))
    let y = STREET
    for (let v = brink(b,u); v < brink(b,u)+reach(b)-1; v += .5) {
      const [x,z] = world(b,u,v), now = Math.max(...solids.filter(s => s.slope && s.tag === 'pier' && over(s,x,z)).map(s => top(s,x,z)),v < brink(b,u)+.6 ? STREET : -99)
      assert.ok(Math.abs(now-level(b,u,v)) < .3,`${b.name} ${u} ${v}: ${now} ${level(b,u,v)}`)
      assert.ok(Math.abs(now-y) < .3,`${b.name}: a step of ${now-y} at ${u}, ${v}`)
      assert.ok(Math.abs(drawn(b,u,v)-now) < .35,'a boot stands in the sand it is drawn on')
      y = now
    }
    assert.ok(y < WATER-.6 && y > WATER-1.3,`${b.name} at ${u}: ${y}`)
  }
})
test('a frame of the beach turns there and back', () => {
  for (const b of BEACHES) { const [u,v] = local(b,...world(b,17,9)); assert.ok(Math.abs(u-17) < 1e-9 && Math.abs(v-9) < 1e-9) }
})
test('a car drives in at the gate, onto the quay and along the promenade', () => {
  const ways = [[48,-1900,48,-1984],[-330,-1906,168,-1906],[48,-1964,120,-1966]]
  for (const [x0,z0,x1,z1] of ways) for (let t = 0; t <= 1; t += .002) {
    const x = x0+(x1-x0)*t, z = z0+(z1-z0)*t, hit = stopped(x,z,STREET,1.6)
    assert.equal(hit.length,0,`${x.toFixed(1)}, ${z.toFixed(1)}: ${JSON.stringify(hit[0])}`)
  }
  for (const c of SHOWCARS) for (const v of [-2,0,2]) assert.equal(stopped(c.x,c.z+v,STREET,1.1).length,0,c.kind+' has its bay')
  assert.deepEqual(SHOWCARS.map(c => c.kind),['g','nine','bull','grand'])
})
test('the quay, the pontoons, the breakwater and the pier are stood on', () => {
  for (const [x,z] of [[QUAY.x0+3,QUAY.z0+4],[QUAY.x1-4,QUAY.z0+3],[48,-1950],[YARD[0]+20,YARD[1]+25]]) assert.equal(floor(x,z,STREET+.2),STREET)
  const deck = WATER+AFLOAT
  for (const p of PIERS) {
    for (let z = p.z0-3; z >= p.z1; z -= 2) assert.ok(Math.abs(floor(p.x,z,deck+.3)-deck) < .05,'walkway '+z)
    for (const z of p.rows) for (const s of [1,-1]) assert.ok(Math.abs(floor(p.x+s*(1.5+FINGER-1),z,deck+.3)-deck) < .05,'finger')
    // Down the gangway, never a step.
    let y = STREET
    for (let z = QUAY.z0+2; z > p.z0-2; z -= .25) { const now = floor(p.x,z,y+.4); assert.ok(Math.abs(now-y) < .4,`gangway ${p.x}, ${z}: ${y} ${now}`); y = now }
    assert.ok(Math.abs(y-deck) < .1)
  }
  for (const [x,z] of [MOLE.path[1],[LIGHT.x-5,LIGHT.z]]) assert.equal(floor(x,z,STREET+.2),STREET)
  for (let v = JETTY.from+1; v < JETTY.to+10; v += 2) { const [x,z] = world(SUNSET,JETTY.u,v); assert.ok(Math.abs(floor(x,z,STREET+.6)-STREET-.34) < .05,'pier '+v) }
  // And down from the pier to its landing.
  let y = STREET+.34
  for (let v = JETTY.to-12.8; v > JETTY.to-28; v -= .25) { const [x,z] = world(SUNSET,-JETTY.half-.9,v), now = floor(x,z,y+.4); assert.ok(Math.abs(now-y) < .4,`landing ${v}: ${y} ${now}`); y = now }
  assert.ok(Math.abs(y-WATER-.5) < .05)
})
test('the boats lie in deep open water by their pontoons, with a clear way out', () => {
  assert.ok(MOORINGS.filter(m => m.kind === 'boat').length >= 4 && MOORINGS.filter(m => m.kind === 'ski').length >= 4)
  for (const m of MOORINGS) {
    const [l,w] = m.kind === 'boat' ? [8.5,2.6] : [3.4,1.2], s = Math.sin(m.yaw), c = Math.cos(m.yaw), at = (u,v) => [m.x+s*v+c*u,m.z+c*v-s*u]
    const wet = (x,z) => !land(x,z) && !solids.some(o => over(o,x,z) && top(o,x,z) > WATER-(m.kind === 'ski' ? .35 : .62) && o.y-o.h/2 < WATER+1.5)
    for (let u = -w/2; u <= w/2; u += .2) for (let v = -l/2; v <= l/2+(m.x > 2000 ? 18 : 40); v += .25) assert.ok(wet(...at(u,v)),`${m.kind} ${m.x}, ${m.z} at ${u}, ${v}`)
    // Near enough to step into from where one stands: within two metres.
    const near = []
    for (let a = 0; a < 6.28; a += .05) for (const r of [1.6,2.05]) { const y = floor(m.x+r*Math.cos(a),m.z+r*Math.sin(a),WATER+1); if (y > WATER-1) near.push(y) }
    assert.ok(near.length,`${m.kind} ${m.x}, ${m.z} is out of reach`)
  }
})
test('no ship\'s way runs through the harbour or a beach', () => {
  const things = [[QUAY.x0-12,-2140,QUAY.x1,QUAY.z1],...BEACHES.map(b => { const p = [[-b.L/2,-10],[b.L/2,-10],[-b.L/2,100],[b.L/2,100]].map(([u,v]) => world(b,u,v)); return [Math.min(...p.map(q => q[0])),Math.min(...p.map(q => q[1])),Math.max(...p.map(q => q[0])),Math.max(...p.map(q => q[1]))] })]
  for (const lane of [...Object.values(LANES),...FERRIES.map(f => f.lane)]) for (let i = 0; i+1 < lane.length; i++) for (let t = 0; t <= 1; t += .01) {
    const x = lane[i][0]+(lane[i+1][0]-lane[i][0])*t, z = lane[i][1]+(lane[i+1][1]-lane[i][1])*t
    for (const [x0,z0,x1,z1] of things) assert.ok(x < x0-25 || x > x1+25 || z < z0-25 || z > z1+25,`${x}, ${z}`)
  }
})
test('the city\'s own river walk is left as it was everywhere else', () => {
  assert.deepEqual(kept(0,900,300,900),[[0,300]])
  assert.deepEqual(kept(-900,-1900,-600,-1900),[[0,300]])
  const cut = kept(-500,-1933,-100,-1933)
  assert.equal(cut.length,1)
  assert.ok(cut[0][0] === 0 && cut[0][1] < 175)
  assert.ok(cleared(48,-1950) && !cleared(48,-1800) && !cleared(600,-1950))
})
test('its full models are sound and its outlines closed', () => {
  for (const p of shore(false)) {
    const g = p.near.geometry(), n = g.attributes.position.count
    assert.ok(g.attributes.position.array.every(Number.isFinite) && g.index.array.every(i => i < n),p.name)
    assert.ok(g.index.count/3 < 130000,p.name+' '+g.index.count/3)
    for (const s of p.solids) assert.ok([s.x,s.y,s.z,s.w,s.h,s.d].every(Number.isFinite) && Math.hypot(s.x-p.centre[0],s.z-p.centre[2]) < 260 && s.y > WATER-6 && s.y < STREET+25,p.name+' has a body out of place')
    // Each lamp hangs where it is drawn, not in the sky.
    for (const s of p.strokes) assert.ok(s.a[1] > WATER-1 && s.a[1] < STREET+24 && Math.hypot(s.a[0]-p.centre[0],s.a[2]-p.centre[2]) < 260,p.name+' has a light out of place')
  }
  assert.ok(outlines().length >= 4)
})
