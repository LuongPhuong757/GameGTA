// The houses one can walk into (src/soldier/rooms, src/island/rooms.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {BoxGeometry,Vector3} from 'three'
import {hollow,lifted,ROOMS,within} from '../src/island/rooms.js'
import {cleared} from '../src/island/clearings.js'
import {decodeTile} from '../src/island/format.js'
import {buildTile} from '../src/island/build.js'
import {doors,lagoon,openings,parts,rooms} from '../src/soldier/rooms/plans.js'
import {BOATHOUSE} from '../src/soldier/story/marina.js'
import {LAMPS,HOLES} from '../src/soldier/rooms/index.js'
import {createGarrisons} from '../src/soldier/rooms/garrison.js'

const dir = new URL('../data/island/',import.meta.url)
const tile = ([i,j]) => { const u = gunzipSync(readFileSync(new URL(readdirSync(dir).find(n => n.startsWith(`t${i}_${j}-`)),dir))); return decodeTile(u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength)) }

test('every open house is a real one that still stands, with its own plan', () => {
  for (const r of rooms) {
    const t = tile(r.tile), k = [...t.id].indexOf(r.id)
    assert.ok(k >= 0,r.plan)
    const ring = t.rings[k][0], xs = ring.filter((_,i) => i%2 === 0), zs = ring.filter((_,i) => i%2)
    for (const [a,b] of [[Math.min(...xs),r.box[0]],[Math.min(...zs),r.box[1]],[Math.max(...xs),r.box[2]],[Math.max(...zs),r.box[3]]]) assert.ok(Math.abs(a-b) < 1.6,r.plan+' '+a+' '+b)
    assert.ok(!cleared(r.middle.x,r.middle.z),r.plan+' was put away for a park')
    assert.ok(doors(r).length >= 2,r.plan+': two ways in at least')
    assert.ok(r.lamps.length <= LAMPS && openings(r).length <= HOLES,r.plan)
    for (const team of r.watch) assert.ok(team.length <= 3)
  }
  assert.equal(new Set(rooms.map(r => r.plan)).size,rooms.length)
})
test('from any door the men find every other, their own places and the box', () => {
  for (const r of [...rooms,BOATHOUSE,...lagoon]) {
    const list = parts(r).filter(p => p[6] !== 6), [x0,z0] = r.box
    // As the map of squares sees it (soldier/ground.js): a metre each.
    const shut = (i, j) => { const x = i+.5-x0, z = j+.5-z0; return list.some(([a,b,w,d,h,y]) => y+.13 < 1.75 && y+h+.13 > .25 && Math.abs(x-a) < w/2+.42 && Math.abs(z-b) < d/2+.42) }
    const near = (x, z, set, far = 1.3) => { for (const k of set) { const [i,j] = k.split(',').map(Number); if (Math.hypot(i+.5-x0-x,j+.5-z0-z) < far) return true } return false }
    const seen = new Set(), queue = []
    const first = doors(r)[0], i0 = Math.floor(x0+first.x), j0 = Math.floor(z0+first.z)
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) queue.push([i0+a,j0+b])
    while (queue.length) {
      const [i,j] = queue.pop(), k = i+','+j
      // No way round out of doors: within the walls only.
      if (seen.has(k) || i+.5 < x0-.6 || j+.5 < z0-.6 || i+.5 > r.box[2]+.6 || j+.5 > r.box[3]+.6 || shut(i,j)) continue
      seen.add(k)
      for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        // Along the outside of the front is no way.
        const x = i+a+.5, z = j+b+.5
        if ((x < x0 || z < z0 || x > r.box[2] || z > r.box[3]) && !doors(r).some(o => Math.abs(o.x+x0-x) < 1.6 && Math.abs(o.z+z0-z) < 1.6)) continue
        queue.push([i+a,j+b])
      }
    }
    for (const o of doors(r)) assert.ok(near(o.x,o.z,seen),r.plan+': door '+o.side+' '+o.x+','+o.z)
    for (const [x,z] of r.watch.flat()) assert.ok(near(x,z,seen,.8),r.plan+': watch '+x+','+z)
    assert.ok(near(...r.stash,seen),r.plan+': box')
    // The rooms for those held in there: all can be walked to, each has its
    // walls or its own corner, and at least two of them a place to sit.
    assert.ok(r.cells.length >= 4 && r.cells.filter(c => c.hold).length >= 2,r.plan)
    for (const [k,{box:[a,b,c,d],walk,hold}] of r.cells.entries()) {
      for (const [x,z] of walk) { assert.ok(near(x,z,seen,1),r.plan+' '+k+': walk '+x+','+z); assert.ok(x > a && x < c && z > b && z < d,r.plan+' '+k+': '+x+','+z) }
      if (!hold) continue
      const [x,z,yaw] = hold
      assert.ok(near(x,z,seen,2.4),r.plan+' '+k+': hold')
      // Three abreast, clear of the walls and of what stands about, and none
      // of them before a door.
      for (const u of [-1.4,0,1.4]) {
        const px = x+u*Math.cos(yaw), pz = z-u*Math.sin(yaw)
        assert.ok(!list.some(([a,b,w,d,h,y]) => y < 1 && Math.abs(px-a) < w/2+.2 && Math.abs(pz-b) < d/2+.2),r.plan+' '+k+': '+u)
        assert.ok(doors(r).every(o => Math.hypot(o.x-px,o.z-pz) > 2.6),r.plan+' '+k+': by the door')
      }
    }
    assert.ok(!list.some(([a,b,w,d,h,y]) => y < 1 && Math.abs(r.stash[0]-a) < w/2+.35 && Math.abs(r.stash[1]-b) < d/2+.35),r.plan+': the box stands free')
    for (const p of list) assert.ok(p[0]-p[2]/2 > -.01 && p[0]+p[2]/2 < r.w+.01 && p[1]-p[3]/2 > -.01 && p[1]+p[3]/2 < r.d+.01,r.plan+': '+p)
  }
})
test('the open floor is cut out of a house and nothing over it or beside it', () => {
  for (const room of ROOMS) {
    const [a,b,c,d] = room.box, x = (a+c)/2, z = (b+d)/2
    const wall = new BoxGeometry(c-a,60,d-b).translate(x,room.top-4.9+30,z), cut = hollow(wall,room), p = cut.attributes.position
    let low = Infinity
    // (What lies flat on the ground stays: the pavement.)
    for (let k = 0, t = cut.index.array; k < t.length; k += 3) { const y = [0,1,2].map(n => p.getY(t[k+n])); if (Math.max(...y) > -19) low = Math.min(low,...y) }
    assert.ok(Math.abs(low-room.top) < .01,'starts at '+low)
    const other = new BoxGeometry(5,20,5).translate(a-12,-10,z)
    assert.equal(hollow(other,room),other)
    const s = {x,y:0,z,w:c-a,h:44.4,d:d-b,r:0}, up = lifted(room,s)
    assert.ok(Math.abs(up.y-up.h/2-room.top) < 1e-6 && Math.abs(up.y+up.h/2-22.2) < 1e-6)
    assert.ok(!within(room,x,room.reach[1] < 1 ? b-1 : b-3))
  }
})
test('a tile leaves the floor open for the soldier and as it was for the swinger', () => {
  const room = ROOMS.find(r => r.plan === 'chemist'), [a,b,c,d] = room.box, t = tile(room.tile), bands = JSON.parse(readFileSync(new URL('index.json',dir))).bands
  const stops = shut => { const {shapes} = buildTile(t,bands,{detail:'base',low:true,shut}), all = []
    for (let k = 0; k < shapes.length; k += 8) all.push(shapes.subarray(k,k+8))
    return all.filter(([x,y,z,w,h]) => Math.abs(x-(a+c)/2) < 6 && Math.abs(z-(b+d)/2) < 4 && y-h/2 < room.top-1 && y+h/2 > -18 && w > 5) }
  assert.equal(stops(false).length,0)
  assert.ok(stops(true).length > 0)
})

function scene() {
  const men = Array.from({length:8},() => ({on:false,dead:false})), motor = {position:new Vector3(0,-19.2,0)}
  const loot = {list:[],add(kind,p,id) { const l = {kind,p,id,holds:{}}; loot.list.push(l); return l }}, battle = {state:'calm'}, said = []
  const foes = {men,enlist(at,skill,o) { const m = men.find(m => !m.on); if (m) Object.assign(m,{on:true,dead:false,calm:true,stung:false,...o}); return m ?? null },dismiss(m) { m.on = false }}
  const g = createGarrisons({foes,motor,ground:{ready:true},gear:{loot},battle,say:n => said.push(n)})
  const go = (r,x,z) => { motor.position.set(r.box[0]+x,-19.07,r.box[1]+z); for (let k = 0; k < 6; k++) g.step() }
  const shoot = m => { m.dead = true; m.home.killed(m) }
  return {men,motor,loot,battle,said,foes,g,go,shoot,on:() => men.filter(m => m.on && !m.dead)}
}
test('its men leave him be till he comes in, come a team at a time, and are not back', () => {
  const s = scene(), bank = rooms.find(r => r.plan === 'bank'), home = s.g.list.find(h => h.room === bank)
  s.go(bank,bank.w/2,bank.d+6)
  assert.equal(s.on().filter(m => m.home === home).length,5)
  assert.ok(s.on().every(m => m.calm) && !s.battle.indoors)
  s.go(bank,7.6,bank.d-1)
  assert.equal(s.on().filter(m => !m.calm).length,3)
  assert.ok(s.battle.indoors)
  s.on().filter(m => !m.calm).forEach(s.shoot)
  s.g.step()
  assert.equal(s.on().filter(m => !m.calm).length,2)
  s.on().forEach(s.shoot)
  s.go(bank,7.6,bank.d-1)
  assert.ok(home.done && !s.battle.indoors && s.battle.news.head.includes('ngân hàng'))
  s.go(bank,bank.w/2,bank.d+6)
  assert.equal(s.on().filter(m => m.home === home).length,0)
  s.g.reset(); s.go(bank,bank.w/2,bank.d+6)
  assert.equal(s.on().filter(m => m.home === home).length,0,'a fall does not bring them back')
  s.men.forEach(m => { m.on = false }); s.g.reset(true); s.go(bank,bank.w/2,bank.d+6)
  assert.equal(s.on().filter(m => m.home === home).length,5)
})
test('a fight of the story has the men, and a box taken is gone', () => {
  const s = scene(), r = rooms.find(r => r.plan === 'chemist'), home = s.g.list.find(h => h.room === r)
  s.go(r,r.w+17,7)
  assert.equal(s.on().filter(m => m.home === home).length,3)
  s.battle.state = 'fight'; s.g.step()
  assert.equal(s.on().filter(m => m.home === home).length,0)
  s.battle.state = 'calm'; s.go(r,r.w+17,7)
  assert.equal(s.loot.list.filter(l => l.id === home.id).length,1)
  s.loot.list.splice(s.loot.list.findIndex(l => l.id === home.id),1)
  s.go(r,r.w+17,7)
  assert.ok(home.emptied && !s.loot.list.some(l => l.id === home.id))
})
